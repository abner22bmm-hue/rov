// 4 Reels 1080x1920: 3 clipes Kling 4.0 (5 s, crossfade 0,5 s) + cartão final de 3 s, legendas queimadas,
// marca no topo, trilha de áudio silenciosa (sem música). Saída: instagram/posts/<pasta>/reel.mp4 e capa.jpg.
// Uso: node compose-reels.mjs [r1 r2 ...]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { render, fechar, abrir, FONTS_CSS, logoSVG, archSVG, C, ROOT } from './render.mjs';
import { POSTS, REELS, FIM } from './conteudo.mjs';

const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const VID = path.join(ROOT, 'midia-originais/video');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rov-reel-'));
const nw = (t) => t.replace('(34) 99997-3777', '<span style="white-space:nowrap">(34) 99997-3777</span>');

const CLIP = 5, XF = 0.5, FIMD = 3;
const T_FIM = 3 * CLIP - 2 * XF - XF; // início do crossfade para o cartão final (13,5 s)
const TOTAL = T_FIM + FIMD; // 16,5 s
// janelas das 4 legendas, dentro dos 13,5 s de vídeo
const JANELAS = [[0.3, 3.6], [3.8, 7.3], [7.5, 10.4], [10.6, 13.4]];

// Zona segura dos Reels (interface do Instagram): livres o topo (220 px), a base (420 px) e 60 px de cada lado.
const SEGURA = { top: 220, bottom: 1920 - 420, left: 60, right: 1080 - 60 };
const legendaCSS = `.w{position:absolute;left:0;right:0;bottom:460px;display:flex;justify-content:center}
.p{max-width:900px;background:rgba(23,20,15,.78);color:${C.off};font-family:'Instrument Sans';font-weight:600;font-size:56px;line-height:1.3;text-align:center;padding:26px 40px;border-radius:22px;text-wrap:balance}`;
const MARCA_POS = 'left:64px;top:240px';

// Confere no Chrome, antes de renderizar: legenda e marca dentro da zona segura e nenhuma linha final com uma palavra só.
async function conferir(id, legendas) {
  const page = await (await abrir()).newPage();
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  const erros = [];
  for (const t of legendas) {
    const palavras = t.split(' ').map((w) => `<span>${w}</span>`).join(' ');
    // arquivo local (não setContent): a página about:blank não carrega as fontes file:// e mediria com a fonte errada
    const f = path.join(tmp, `${id}-medida.html`);
    fs.writeFileSync(f, `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${FONTS_CSS}${legendaCSS}</style></head><body><div class="w"><div class="p">${palavras}</div></div></body></html>`);
    await page.goto(pathToFileURL(f).href, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    if (!(await page.evaluate(() => document.fonts.check("600 56px 'Instrument Sans'")))) erros.push('fonte Instrument Sans não carregou na medição');
    const m = await page.evaluate(() => {
      const r = document.querySelector('.p').getBoundingClientRect();
      const linhas = new Map();
      for (const s of document.querySelectorAll('.p span')) { const y = Math.round(s.getBoundingClientRect().top); linhas.set(y, (linhas.get(y) || 0) + 1); }
      const ys = [...linhas.keys()].sort((a, b) => a - b);
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, linhas: ys.map((y) => linhas.get(y)) };
    });
    if (m.top < SEGURA.top || m.bottom > SEGURA.bottom || m.left < SEGURA.left || m.right > SEGURA.right) erros.push(`fora da zona segura: "${t}" ${JSON.stringify(m)}`);
    if (m.linhas.length > 1 && m.linhas.at(-1) < 2) erros.push(`palavra órfã na última linha: "${t}" (${m.linhas.join('+')})`);
    console.log(`  ${id} ${m.linhas.length} linha(s) [${m.linhas.join('+')}] y ${Math.round(m.top)}–${Math.round(m.bottom)}: ${t}`);
  }
  await page.close();
  if (erros.length) throw new Error(erros.join(' | '));
}

const reelsPedidos = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(REELS);
for (const id of reelsPedidos) {
  const r = REELS[id];
  const post = POSTS.find((p) => p.reel === id);
  const dir = path.join(ROOT, 'instagram/posts', `${post.id}-reel-${slug(post.titulo)}`);
  fs.mkdirSync(dir, { recursive: true });

  await conferir(id, r.legendas);
  // PNGs: legendas, marca, cartão final
  const leg = [];
  for (const [i, t] of r.legendas.entries()) {
    leg.push(await render({ w: 1080, h: 1920, transparent: true, css: legendaCSS, body: `<div class="w"><div class="p">${t}</div></div>`, out: path.join(tmp, `${id}-leg${i}.png`) }));
  }
  // marca sobre chip grafite liso (mesmo tom das legendas): legível em qualquer frame, inclusive cenas claras
  const marca = await render({ w: 1080, h: 1920, transparent: true, body: `<div style="position:absolute;${MARCA_POS};padding:20px 22px;line-height:0;background:rgba(23,20,15,.78);border-radius:18px">${logoSVG(C.off, 46).replace('<svg ', '<svg style="display:block" ')}</div>`, out: path.join(tmp, `${id}-marca.png`) });
  const fim = await render({ w: 1080, h: 1920, out: path.join(tmp, `${id}-fim.png`), body: `<div style="position:relative;width:1080px;height:1920px;background:${C.graphite};color:${C.off}">
      <div style="position:absolute;left:96px;top:240px">${logoSVG(C.off, 64)}</div>
      <div style="position:absolute;left:96px;right:96px;top:560px;font-family:Fraunces;font-weight:500;font-size:84px;line-height:1.08">${FIM.h}</div>
      <div style="position:absolute;left:96px;right:96px;top:940px;font-family:'Instrument Sans';font-size:46px;line-height:1.4;color:${C.muted}">${nw(FIM.b)}</div>
      <div style="position:absolute;right:120px;bottom:0">${archSVG(300, 520)}</div></div>` });

  // ffmpeg
  const inputs = [];
  const TESTE = process.env.REEL_TESTE; // substitui os clipes por cor lisa para conferir legendas sem inspecionar o vídeo gerado
  for (const c of r.clipes) TESTE ? inputs.push('-f', 'lavfi', '-t', '5.04', '-i', 'color=c=0x6E6458:s=720x1280:r=24') : inputs.push('-i', path.join(VID, `${c}.mp4`));
  inputs.push('-loop', '1', '-framerate', '24', '-t', String(FIMD), '-i', fim);
  inputs.push('-loop', '1', '-framerate', '24', '-t', String(T_FIM), '-i', marca);
  for (const [i, f] of leg.entries()) {
    const [a, b] = JANELAS[i];
    inputs.push('-loop', '1', '-framerate', '24', '-t', String((b - a).toFixed(2)), '-i', f);
  }
  inputs.push('-f', 'lavfi', '-t', String(TOTAL), '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000');
  const nClip = r.clipes.length;
  let g = '';
  for (let i = 0; i < nClip; i++) g += `[${i}:v]scale=1080:1920:flags=lanczos,setsar=1,fps=24,trim=duration=${CLIP},setpts=PTS-STARTPTS,format=yuv420p[v${i}];`;
  g += `[${nClip}:v]scale=1080:1920,setsar=1,fps=24,format=yuv420p[vf];`;
  g += `[v0][v1]xfade=transition=fade:duration=${XF}:offset=${CLIP - XF}[x1];`;
  g += `[x1][v2]xfade=transition=fade:duration=${XF}:offset=${2 * CLIP - 2 * XF}[x2];`;
  g += `[x2][vf]xfade=transition=fade:duration=${XF}:offset=${T_FIM}[x3];`;
  g += `[${nClip + 1}:v]format=rgba,fade=out:st=${T_FIM - 0.4}:d=0.4:alpha=1[mk];[x3][mk]overlay=0:0:eof_action=pass[y0];`;
  let last = 'y0';
  JANELAS.forEach(([a, b], i) => {
    const d = b - a;
    const inp = nClip + 2 + i;
    g += `[${inp}:v]format=rgba,fade=in:st=0:d=0.25:alpha=1,fade=out:st=${(d - 0.25).toFixed(2)}:d=0.25:alpha=1,setpts=PTS-STARTPTS+${a}/TB[l${i}];`;
    g += `[${last}][l${i}]overlay=0:0:eof_action=pass:enable='between(t,${a},${b})'[y${i + 1}];`;
    last = `y${i + 1}`;
  });
  g += `[${last}]format=yuv420p[out]`;
  const audioIdx = nClip + 2 + JANELAS.length;
  const out = TESTE ? path.join(tmp, `${id}-teste.mp4`) : path.join(dir, 'reel.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', g, '-map', '[out]', '-map', `${audioIdx}:a`,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-r', '24', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-t', String(TOTAL), '-movflags', '+faststart', out], { stdio: 'inherit' });

  if (TESTE) { console.log('teste', out); continue; }
  // capa: frame do 1º clipe (ou de r.capa) em t=1,5 s + título
  const frame = path.join(tmp, `${id}-frame.png`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '1.5', '-i', path.join(VID, `${r.capa || r.clipes[0]}.mp4`), '-frames:v', '1', '-vf', 'scale=1080:1920:flags=lanczos', frame]);
  await render({ w: 1080, h: 1920, out: path.join(dir, 'capa.jpg'), body: `<div style="position:relative;width:1080px;height:1920px;background:${C.graphite};color:${C.off}">
      <img src="${pathToFileURL(frame).href}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">
      <div style="position:absolute;left:0;right:0;top:0;height:780px;background:rgba(23,20,15,.80)"></div>
      <div style="position:absolute;left:96px;top:260px">${logoSVG(C.off, 52)}</div>
      <div style="position:absolute;left:96px;right:96px;top:370px;font-family:Fraunces;font-weight:500;font-size:96px;line-height:1.04">${r.titulo}</div>
      <div style="position:absolute;left:96px;top:640px;font-family:'Instrument Sans';font-weight:600;font-size:30px;letter-spacing:.14em;text-transform:uppercase;color:${C.amber}">Reel</div></div>` });
  console.log(id, '->', path.relative(ROOT, out));
}
await fechar();
