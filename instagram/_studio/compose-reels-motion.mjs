// Reels em motion design, 1080x1920 a 24 fps: vinheta do logo (o arco acende, as letras sobem), tipografia cinética
// (Fraunces + Instrument Sans, uma ideia por cena), transições de marca (porta em arco e painel grafite) e push-in lento
// sobre os clipes Kling 4.0. Cada quadro é desenhado no Chrome headless por motion/cena.js (função do tempo t),
// capturado em PNG e enviado direto ao ffmpeg (H.264 High, yuv420p, faststart, faixa AAC estéreo silenciosa).
// Saída: instagram/posts/<pasta>/reel-motion.mp4 e capa-motion.jpg (não mexe em reel.mp4 nem capa.jpg).
// Uso: node compose-reels-motion.mjs [r1 r2 ...] [--folha] [--plano] [--quadros=t1,t2,...]
//   --plano  só imprime a linha do tempo e confere os textos (sem renderizar)
//   --folha  grava folhas de contato (1 quadro a cada 0,5 s, zona segura em vermelho) em %TEMP%/rov-motion-folhas
//   --quadros=1.5,2.25  só grava esses instantes em PNG (rov-motion-folhas/<id>-<t>.png), sem codificar o vídeo
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { abrir, fechar, render, FONTS_CSS, logoSVG, C, ROOT } from './render.mjs';
import { POSTS } from './conteudo.mjs';
import { ROTEIROS, CTA } from './motion/roteiros.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const VID = path.join(ROOT, 'midia-originais/video');
const QUADROS = path.join(os.tmpdir(), 'rov-motion-quadros');
const FOLHAS = path.join(os.tmpdir(), 'rov-motion-folhas');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rov-motion-'));
const args = process.argv.slice(2);
const FOLHA = args.includes('--folha'), PLANO = args.includes('--plano');
const pedidos = args.filter((a) => !a.startsWith('--'));
const QUADROS_T = (args.find((a) => a.startsWith('--quadros=')) || '').slice(10).split(',').filter(Boolean).map(Number);

// ---------- linha do tempo ----------
const FPS = 24;
const q = (x) => Math.round(x * FPS) / FPS; // tudo alinhado a quadros: 1 quadro de clipe = 1 quadro de saída
const TR = { 'porta-logo': 0.85, porta: 0.75, painel: 0.8 }; // duração das transições (s)
const CLIPE_MAX = 5.0; // clipes Kling: 121 quadros a 24 fps
const VINHETA = 1.0; // o logo se monta em ~1 s
const FIM_DUR = 4.0; // do início da porta do cartão final até o último quadro
const TXT_DEPOIS = 0.5; // o texto entra quando a porta está ~3/4 aberta
const SAI_ANTES = 0.05; // o texto começa a sair um pouco antes da próxima transição (some em ~0,3 s, sem resíduo sobre a cena nova)
// Reels com pergunta/título (roteiro.titulo): ele entra no topo durante a vinheta e fica como cabeçalho do 1º clipe;
// a porta do logo abre em PORTA_TITULO e o 1º item entra em PORTA_TITULO + TXT_DEPOIS (~2,3 s)
const TOPO_INI = 0.5, PORTA_TITULO = 1.75;
const chars = (b) => [b.k, b.h, b.b].filter(Boolean).join(' ').length;
// janela de leitura (do início da entrada até o início da saída): 17 caracteres/s + 0,6 s de entrada, mínimo 2,2 s
const leitura = (b) => Math.max(2.2, 0.6 + chars(b) / 17);

export function linhaDoTempo(rot) {
  const cenas = [{ tipo: 'card', papel: 'abertura', ini: 0, entrada: null }];
  const beats = [];
  let a = rot.titulo ? PORTA_TITULO : VINHETA;
  const tipoDe = (i) => (i === 0 ? 'porta-logo' : rot.cenas[i].transicao || (i % 2 ? 'painel' : 'porta'));
  rot.cenas.forEach((c, i) => {
    const tipo = tipoDe(i);
    const prox = i + 1 < rot.cenas.length ? tipoDe(i + 1) : 'porta';
    const R0 = leitura(c.beat);
    const D = q(Math.min(R0 + TXT_DEPOIS + SAI_ANTES, CLIPE_MAX - TR[prox])); // até a próxima transição
    const ini = q(a + TXT_DEPOIS), sai = q(a + D - SAI_ANTES);
    cenas.push({ tipo: 'clipe', clipe: c.clipe, foco: c.foco, ini: a, entrada: { tipo, ini: a, dur: TR[tipo] } });
    beats.push({ lugar: 'chip', ini, sai, ...c.beat, janela: sai - ini, cps: chars(c.beat) / (sai - ini) });
    a = q(a + D);
  });
  if (rot.titulo) {
    // cabeçalho: do meio da vinheta até a saída do 1º item (lido junto com ele)
    const b1 = beats[0], ini = q(TOPO_INI), n = chars(rot.titulo) + chars(b1);
    beats.unshift({ lugar: 'topo', ini, sai: b1.sai, ...rot.titulo, janela: b1.sai - ini, cps: n / (b1.sai - ini) });
  }
  cenas.push({ tipo: 'card', papel: 'fim', ini: a, entrada: { tipo: 'porta', ini: a, dur: TR.porta } });
  beats.push({ lugar: 'fim', ini: q(a + 0.95), sai: 999, b: CTA.b, fone: CTA.fone });
  const total = q(a + FIM_DUR);
  cenas.forEach((c, i) => { c.fim = i + 1 < cenas.length ? q(cenas[i + 1].ini + cenas[i + 1].entrada.dur) : total; });
  const erros = [];
  for (const c of cenas) if (c.tipo === 'clipe' && c.fim - c.ini > CLIPE_MAX + 1e-6) erros.push(`${c.clipe}: ${(c.fim - c.ini).toFixed(2)} s > ${CLIPE_MAX} s`);
  // velocidade de leitura: cada texto e, no cabeçalho, cabeçalho + 1º item juntos (até 20 car/s, janela mínima 2,2 s)
  for (const b of beats) if (b.lugar !== 'fim' && (b.janela < 2.2 - 1e-6 || b.cps > 20)) erros.push(`leitura curta: "${b.h || b.b}" ${b.janela.toFixed(2)} s, ${b.cps.toFixed(1)} car/s`);
  if (total < 15 || total > 30) erros.push(`duração ${total} s fora de 15-30 s`);
  const primeiro = beats.find((b) => b.lugar === 'chip').ini;
  return { cenas, beats, total, primeiro, erros };
}

// ---------- logo: arco do símbolo + letras R, O, V separadas (para a revelação letra a letra) ----------
const svgLogo = fs.readFileSync(path.join(ROOT, 'public/media/brand/rov-logo-on-dark.svg'), 'utf8');
const ds = [...svgLogo.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
const letras = [[], [], []];
for (const s of ds[1].split(/(?=M)/)) { const x = parseFloat(s.slice(1)); letras[x < 62 ? 0 : x < 95 ? 1 : 2].push(s); }
const LOGO = { arco: ds[0], letras: letras.map((l) => l.join('')) };

// ---------- quadros dos clipes (1080x1920 lanczos, JPEG q2), em cache no %TEMP% ----------
function quadros(clipe) {
  const dir = path.join(QUADROS, clipe);
  const n = () => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).length : 0);
  if (n() < 121) {
    fs.mkdirSync(dir, { recursive: true });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(VID, `${clipe}.mp4`), '-vf', 'scale=1080:1920:flags=lanczos', '-q:v', '2', path.join(dir, '%04d.jpg')]);
  }
  return { dir, n: n() };
}

const CSS = `
#palco{position:relative;width:1080px;height:1920px;overflow:hidden;background:${C.graphite}}
.beat{position:absolute;visibility:hidden}
.beat.chip,.beat.topo{left:72px;max-width:936px;width:max-content;padding:38px 56px 42px}
.beat .bg{position:absolute;inset:0;background:rgba(23,20,15,.9);border-radius:22px}
.beat.fim{left:90px;width:900px;text-align:center}
.tx{position:relative}
.k{font-family:'Instrument Sans';font-weight:700;font-size:38px;line-height:1.2;letter-spacing:.12em;text-transform:uppercase;color:${C.amber};margin-bottom:14px}
.h{font-family:Fraunces;font-weight:500;font-size:88px;line-height:1.06;color:${C.off}}
.hq{font-size:72px;line-height:1.1}
.b{font-family:'Instrument Sans';font-weight:600;font-size:54px;line-height:1.28;color:${C.off}}
.bs{font-weight:500;font-size:48px;color:${C.muted};margin-top:18px}
.fim .b{font-weight:500;font-size:48px}
.f{font-family:Fraunces;font-weight:500;font-size:96px;line-height:1.1;color:${C.amber};margin-top:20px}
.k,.h,.b,.f{text-wrap:balance}
.ln{overflow:hidden;padding:.08em 0 .18em;margin:-.08em 0 -.18em}
.ln>span{display:inline-block;white-space:nowrap}
`;

async function renderReel(id) {
  const rot = ROTEIROS[id];
  const post = POSTS.find((p) => p.id === rot.post);
  const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const dir = path.join(ROOT, 'instagram/posts', `${post.id}-reel-${slug(post.titulo)}`);
  const tl = linhaDoTempo(rot);
  console.log(`${id} (${post.id}) ${tl.total.toFixed(2)} s, 1º item em ${tl.primeiro.toFixed(2)} s`);
  for (const c of tl.cenas) console.log(`  cena ${c.tipo === 'clipe' ? c.clipe : c.papel} ${c.ini.toFixed(2)}–${c.fim.toFixed(2)}${c.entrada ? ` entra por ${c.entrada.tipo}` : ''}`);
  for (const b of tl.beats) if (b.lugar !== 'fim') console.log(`  ${b.lugar} ${b.ini.toFixed(2)}–${b.sai.toFixed(2)} (${b.janela.toFixed(2)} s, ${b.cps.toFixed(1)} car/s${b.lugar === 'topo' ? ' com o 1º item' : ''}): ${[b.k, b.h, b.b].filter(Boolean).join(' | ')}`);
  if (tl.erros.length) throw new Error(tl.erros.join(' | '));

  const cenas = tl.cenas.map((c) => {
    if (c.tipo !== 'clipe') return c;
    const fr = quadros(c.clipe);
    return { ...c, base: `${pathToFileURL(fr.dir).href}/`, n: fr.n };
  });
  const spec = { fps: FPS, total: tl.total, logo: LOGO, cenas, beats: tl.beats };
  const page = await (await abrir()).newPage();
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  const f = path.join(tmp, `${id}.html`);
  const is700 = pathToFileURL(path.join(here, 'node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-700-normal.woff2')).href;
  fs.writeFileSync(f, `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${FONTS_CSS}@font-face{font-family:'Instrument Sans';font-weight:700;src:url(${is700}) format('woff2')}html,body{width:1080px;height:1920px;overflow:hidden;background:${C.graphite}}${CSS}</style></head><body><div id="palco"></div><script src="${pathToFileURL(path.join(here, 'motion/cena.js')).href}"></script></body></html>`);
  await page.goto(pathToFileURL(f).href, { waitUntil: 'load' });
  const rel = await page.evaluate((s) => window.ROV.init(s), spec);
  rel.beats.forEach((b, i) => console.log(`  linhas beat ${i}: ${b}`));
  if (rel.fontes.includes(false)) throw new Error(`fonte da marca não carregou: ${rel.fontes}`);
  if (rel.erros.length) throw new Error(rel.erros.join(' | '));
  if (PLANO) { await page.close(); return; }
  if (QUADROS_T.length) {
    fs.mkdirSync(FOLHAS, { recursive: true });
    for (const t of QUADROS_T) {
      await page.evaluate((x) => window.ROV.seek(x), t);
      const f = path.join(FOLHAS, `${id}-${t.toFixed(2)}.png`);
      await page.screenshot({ path: f, type: 'png', clip: { x: 0, y: 0, width: 1080, height: 1920 } });
      console.log(`  quadro ${f}`);
    }
    await page.close(); return;
  }

  const out = path.join(dir, 'reel-motion.mp4');
  const ff = spawn('ffmpeg', ['-v', 'error', '-y',
    '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000',
    '-filter_complex', '[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]', '-map', '[v]', '-map', '1:a',
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '19', '-r', String(FPS), '-g', String(2 * FPS),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:a', 'aac', '-b:a', '96k', '-t', String(tl.total), '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const fim = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg saiu com ${c}`)))));
  const N = Math.round(tl.total * FPS);
  const t0 = Date.now();
  for (let n = 0; n < N; n++) {
    await page.evaluate((t) => window.ROV.seek(t), n / FPS);
    const buf = await page.screenshot({ type: 'png', optimizeForSpeed: true, clip: { x: 0, y: 0, width: 1080, height: 1920 } });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await fim;
  await page.close();
  console.log(`  ${N} quadros em ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${path.relative(ROOT, out)} (${fs.statSync(out).size} B)`);

  // contraste dos rótulos (1 de 3, Etapa N) medido no vídeo final, no meio da janela de leitura:
  // cor do texto = média dos 10% de pixels mais âmbar da caixa do rótulo; fundo = pixel mais claro do chip ao lado do rótulo
  const lum = (r, g, b) => [r, g, b].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const crop = (t, x, y, w, h) => execFileSync('ffmpeg', ['-v', 'error', '-ss', t.toFixed(3), '-i', out, '-frames:v', '1', '-vf', `crop=${w}:${h}:${x}:${y}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 64 << 20 });
  tl.beats.forEach((b, i) => {
    const g = rel.geo[i]; if (!g) return;
    const t = (b.ini + 0.9 + b.sai) / 2;
    const px = (buf) => { const a = []; for (let j = 0; j + 2 < buf.length; j += 3) a.push([buf[j], buf[j + 1], buf[j + 2]]); return a; };
    const tx = px(crop(t, g.k.x, g.k.y, g.k.w, g.k.h)).sort((p1, p2) => (p2[0] - p2[2]) - (p1[0] - p1[2]));
    const top = tx.slice(0, Math.max(1, Math.round(tx.length * 0.1)));
    const cor = [0, 1, 2].map((c) => top.reduce((s, p) => s + p[c], 0) / top.length);
    const fx = g.k.x + g.k.w + 24, fw = g.bg.x + g.bg.w - 24 - fx;
    const fundo = px(crop(t, fx, g.k.y, fw, g.k.h)).map((p) => lum(...p)).sort((a, c) => c - a)[0];
    const cr = (lum(...cor) + 0.05) / (fundo + 0.05);
    console.log(`  contraste rótulo "${b.k}" em ${t.toFixed(2)} s: ${cr.toFixed(2)}:1 (texto rgb ${cor.map((v) => v.toFixed(0)).join(',')}, fundo mais claro L ${fundo.toFixed(4)})`);
    if (cr < 4.5) throw new Error(`contraste do rótulo "${b.k}" ${cr.toFixed(2)}:1 < 4,5:1`);
  });

  // capa 1080x1920 que também funciona no recorte 3:4 da grade (240 px cortados em cima e embaixo):
  // janela em arco com o quadro do clipe e borda âmbar, título em Fraunces, tudo entre y 300 e 1600
  const fr = quadros(rot.capa.clipe);
  const img = pathToFileURL(path.join(fr.dir, `${String(Math.round(rot.capa.t * FPS) + 1).padStart(4, '0')}.jpg`)).href;
  const arco = (cx, base, w, h) => { const r = w / 2; return `path('M ${cx - r} ${base} L ${cx - r} ${base - h + r} A ${r} ${r} 0 0 1 ${cx + r} ${base - h + r} L ${cx + r} ${base} Z')`; };
  await render({ w: 1080, h: 1920, out: path.join(dir, 'capa-motion.jpg'), body: `<div style="position:relative;width:1080px;height:1920px;background:${C.graphite};color:${C.off}">
      <div style="position:absolute;left:0;right:0;top:300px;display:flex;justify-content:center">${logoSVG(C.off, 52)}</div>
      <div style="position:absolute;inset:0;background:${C.amber};clip-path:${arco(540, 1250, 728, 864)}"></div>
      <div style="position:absolute;inset:0;clip-path:${arco(540, 1250, 700, 850)}"><img src="${img}" style="position:absolute;left:190px;top:400px;width:700px;height:850px;object-fit:cover"></div>
      <div style="position:absolute;left:0;right:0;top:1300px;text-align:center;font-family:'Instrument Sans';font-weight:600;font-size:30px;letter-spacing:.16em;text-transform:uppercase;color:${C.amber}">Reel</div>
      <div style="position:absolute;left:110px;right:110px;top:1352px;text-align:center;font-family:Fraunces;font-weight:500;font-size:92px;line-height:1.04;text-wrap:balance">${rot.titulo_reel.replace(/ ([^ ]+)$/, '&nbsp;$1')}</div></div>` });

  if (FOLHA) {
    fs.mkdirSync(FOLHAS, { recursive: true });
    const linhas = Math.ceil((tl.total * 2) / 8);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', out, '-vf', `fps=2,drawbox=x=60:y=220:w=960:h=1280:color=red@0.8:t=6,scale=135:240,tile=8x${linhas}`, '-frames:v', '1', path.join(FOLHAS, `${id}.png`)]);
    console.log(`  folha: ${path.join(FOLHAS, `${id}.png`)}`);
  }
}

for (const id of pedidos.length ? pedidos : Object.keys(ROTEIROS)) await renderReel(id);
await fechar();
