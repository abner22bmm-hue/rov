#!/usr/bin/env node
// Verificação no navegador da página de teste /teste-3d/robo-rematricula/ (robô da Rematrícula em
// 3D guiado pela rolagem), a 1440x900, 768x1024 e 375x812, em Chrome headless com perfil temporário criado e
// apagado aqui (nunca o perfil do usuário), falando DevTools Protocol direto por WebSocket.
// Sem dependências. O Chrome sobe com SwiftShader (WebGL por software) para a cena rodar sem GPU;
// por isso o lançador é próprio (o de scripts/lib/navegador.mjs usa --disable-gpu sem SwiftShader).
// Cenários, em cada tamanho:
//  1. caminho 3D: sem erro no console nem exceção; o GLB e o chunk da cena são pedidos;
//     data-robo-rematricula chega a "pronto"; canvas presente; h1 visível; sem rolagem horizontal;
//     capturas em p 0, 0,5 e 1; voltar de p 1 para p 0,5 redesenha o mesmo quadro (rolagem
//     reversível); enquadramento pelas posições que a cena publica no canvas (robô inteiro no
//     quadro em p 0; viseira e tablet no quadro em p 0,5 e 1); sondas de pixel nas capturas
//     (âmbar na viseira e no arco do peito, branco do peitoral, tela do tablet acesa em p 1), para
//     um quadro quebrado (preto, sem textura, sem emissivo) reprovar;
//  2. caminhos estáticos: movimento reduzido emulado e JavaScript desligado nunca pedem o GLB nem o
//     chunk da cena (nem o Three.js), o h1 aparece e não há rolagem horizontal;
//  3. GLB bloqueado: a seção cai em "falhou" (palco estático) sem exceção e o h1 aparece.
// Em cada captura do caminho 3D (e na do movimento reduzido): contraste do texto contra o fundo
// atrás dele. Uma segunda captura sai com o texto transparente (o véu fica); nas caixas de linha de
// cada texto pega a luminância mais escura e a mais clara do fundo e calcula o pior contraste WCAG
// com a cor do texto: >= 4,5:1 para o rótulo e as linhas, >= 3:1 para o título (texto grande).
// Uma vez, a 1440x900: movimento reduzido ligado logo depois do DOMContentLoaded, antes da carga
// agendada (requestIdleCallback atrasado 1 s por um script injetado, para a corrida ser
// determinística): o chunk da cena e o GLB nunca são pedidos e a carga pendente é cancelada.
// Uma vez, a 1440x900: três ciclos de montar, carregar e descartar a cena num palco à parte; a
// memória do renderer volta à linha de base depois de cada descarte (zero geometria; das texturas,
// todas as da cena saem e sobra só a LUT DFG interna do three.js), o contexto WebGL é perdido de
// propósito e nenhum canvas sobra.
// Também confere o noindex no HTML e lê o GLB de dist/: bytes, triângulos, texturas (tipo e
// tamanho em pixels) e extensões, contra o orçamento (3 MB, cerca de 60 mil triângulos, 2048 px).
// Saída: resumo JSON no stdout; capturas numa pasta do diretório temporário do sistema (caminhos
// no JSON). Sai com código 1 em qualquer falha. Nunca escreve dentro do repositório.
// Pré-requisito: "npm run build". Uso: node scripts/check-robo-rematricula3d.mjs
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { inflateSync } from 'node:zlib';
import { dist } from './lib/navegador.mjs';

const PAGINA = '/teste-3d/robo-rematricula/';
const GLB = '/media/3d/robo-rematricula.glb';
const TELAS = [
  { largura: 1440, altura: 900 },
  { largura: 768, altura: 1024 },
  { largura: 375, altura: 812 },
];
// Sondas de pixel: o raio da caixa é uma fração da distância viseira-arco na tela (escala do robô
// no quadro, igual em qualquer tamanho de janela); os mínimos são frações de pixels na caixa.
const SONDA = { raio: 0.4, viseiraMin: 0.015, arcoMin: 0.004, brancoMin: 0.1, telaMin: 0.006 };
// Contraste mínimo (WCAG 2.2, 1.4.3): título grande 3:1; rótulo e linhas 4,5:1.
const CONTRASTE = { titulo: 3, texto: 4.5 };
// Atrasa a carga ociosa da página em 1 s (e mantém o cancelamento funcionando) para o cenário de
// movimento reduzido ligado antes da carga.
const ATRASAR_OCIOSO = `(() => {
  const ric = window.requestIdleCallback && window.requestIdleCallback.bind(window);
  const cic = window.cancelIdleCallback && window.cancelIdleCallback.bind(window);
  if (!ric) return;
  const fila = new Map();
  let seq = 0;
  window.__ocioso = { agendados: 0, cancelados: 0, executados: 0 };
  window.requestIdleCallback = (cb, op) => {
    const id = ++seq;
    window.__ocioso.agendados++;
    fila.set(id, { t: setTimeout(() => { fila.set(id, { real: ric((d) => { fila.delete(id); window.__ocioso.executados++; cb(d); }, op) }); }, 1000) });
    return id;
  };
  window.cancelIdleCallback = (id) => {
    const e = fila.get(id);
    if (!e) return;
    window.__ocioso.cancelados++;
    clearTimeout(e.t);
    if (e.real) cic(e.real);
    fila.delete(id);
  };
})();`;
const CHUNK_CENA = /\/_astro\/robo-rematricula3d\.[\w-]+\.js(\?|$)/;
const PEDIDO_GLB = /\/media\/3d\/robo-rematricula\.glb(\?|$)/;
const ORCAMENTO = { bytes: 3 * 1024 * 1024, triangulos: 66000, pixels: 2048 };

const htmlPagina = join(dist, 'teste-3d', 'robo-rematricula', 'index.html');
const arquivoGlb = join(dist, ...GLB.split('/').filter(Boolean));
if (!existsSync(htmlPagina) || !existsSync(arquivoGlb)) {
  console.error('dist/ sem a página ou o GLB do robô da Rematrícula. Rode "npm run build" antes.');
  process.exit(1);
}

// ---------- leitura do GLB (só o JSON e os cabeçalhos das imagens; a malha comprimida não é decodificada) ----------
function lerGlb(caminho) {
  const dados = readFileSync(caminho);
  if (dados.readUInt32LE(0) !== 0x46546c67) throw new Error('GLB inválido');
  let pos = 12;
  let json = null;
  let bin = null;
  while (pos < dados.length) {
    const tam = dados.readUInt32LE(pos);
    const tipo = dados.readUInt32LE(pos + 4);
    const corpo = dados.subarray(pos + 8, pos + 8 + tam);
    if (tipo === 0x4e4f534a) json = JSON.parse(corpo.toString('utf8'));
    if (tipo === 0x004e4942) bin = corpo;
    pos += 8 + tam;
  }
  // Largura e altura pelo cabeçalho: PNG (IHDR), WebP (VP8, VP8L, VP8X) ou JPEG (SOFn).
  const medida = (b, tipo) => {
    if (tipo === 'image/png') return [b.readUInt32BE(16), b.readUInt32BE(20)];
    if (tipo === 'image/webp') {
      const bloco = b.toString('ascii', 12, 16);
      if (bloco === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
      if (bloco === 'VP8L') {
        const v = b.readUInt32LE(21);
        return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)];
      }
      return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    }
    for (let i = 2; i < b.length - 9; ) {
      const marca = b[i + 1];
      if (marca >= 0xc0 && marca <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marca)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
    return [null, null];
  };
  const slots = {};
  for (const m of json.materials ?? []) {
    const marcar = (t, nome) => t && (slots[t.index] = [...(slots[t.index] ?? []), nome]);
    marcar(m.pbrMetallicRoughness?.baseColorTexture, 'baseColor');
    marcar(m.pbrMetallicRoughness?.metallicRoughnessTexture, 'metallicRoughness');
    marcar(m.normalTexture, 'normal');
    marcar(m.emissiveTexture, 'emissive');
    marcar(m.occlusionTexture, 'occlusion');
  }
  const texturas = (json.textures ?? []).map((t, i) => {
    const fonte = t.extensions?.EXT_texture_webp?.source ?? t.source;
    const img = json.images[fonte];
    const bv = json.bufferViews[img.bufferView];
    const b = bin.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength);
    const [largura, altura] = medida(b, img.mimeType);
    return { slots: slots[i] ?? [], tipo: img.mimeType, largura, altura, bytes: bv.byteLength };
  });
  let triangulos = 0;
  for (const malha of json.meshes ?? [])
    for (const pr of malha.primitives) {
      const ac = json.accessors[pr.indices ?? pr.attributes.POSITION];
      if ((pr.mode ?? 4) === 4) triangulos += ac.count / 3;
    }
  const mat = json.materials?.[0] ?? {};
  return {
    bytes: dados.length,
    triangulos,
    texturas,
    materiais: (json.materials ?? []).length,
    juntas: json.skins?.[0]?.joints.length ?? 0,
    animacoes: (json.animations ?? []).length,
    emissiveFactor: mat.emissiveFactor ?? null,
    extensoes: json.extensionsUsed ?? [],
  };
}

// ---------- capturas: PNG decodificado aqui (8 bits, RGB ou RGBA) para as sondas de pixel ----------
function lerPng(buf) {
  let pos = 8;
  let w = 0;
  let h = 0;
  let bpp = 0;
  const idat = [];
  while (pos < buf.length) {
    const tam = buf.readUInt32BE(pos);
    const nome = buf.toString('ascii', pos + 4, pos + 8);
    const corpo = buf.subarray(pos + 8, pos + 8 + tam);
    if (nome === 'IHDR') {
      w = corpo.readUInt32BE(0);
      h = corpo.readUInt32BE(4);
      if (corpo[8] !== 8 || corpo[12] !== 0) throw new Error('PNG fora do formato esperado');
      bpp = { 2: 3, 6: 4 }[corpo[9]];
      if (!bpp) throw new Error(`PNG com tipo de cor ${corpo[9]}`);
    } else if (nome === 'IDAT') idat.push(corpo);
    else if (nome === 'IEND') break;
    pos += 12 + tam;
  }
  const cru = inflateSync(Buffer.concat(idat));
  const linha = w * bpp;
  const px = Buffer.alloc(h * linha);
  for (let y = 0; y < h; y++) {
    const filtro = cru[y * (linha + 1)];
    const ent = y * (linha + 1) + 1;
    const sai = y * linha;
    for (let i = 0; i < linha; i++) {
      const a = i >= bpp ? px[sai + i - bpp] : 0;
      const b = y ? px[sai - linha + i] : 0;
      const c = i >= bpp && y ? px[sai - linha + i - bpp] : 0;
      let pred = 0;
      if (filtro === 1) pred = a;
      else if (filtro === 2) pred = b;
      else if (filtro === 3) pred = (a + b) >> 1;
      else if (filtro === 4) {
        const q = a + b - c;
        const pa = Math.abs(q - a);
        const pb = Math.abs(q - b);
        const pc = Math.abs(q - c);
        pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      px[sai + i] = (cru[ent + i] + pred) & 255;
    }
  }
  return { w, h, bpp, px };
}

// Âmbar aceso (viseira, arco, tela): laranja saturado e claro. Branco: peitoral e ombreiras.
const ehAmbar = (r, g, b) => r >= 150 && r - b >= 90 && g >= 0.4 * r && g <= 0.93 * r;
const ehBranco = (r, g, b) => r >= 185 && g >= 180 && b >= 170 && Math.max(r, g, b) - Math.min(r, g, b) <= 30;

/** Fração de pixels âmbar e brancos numa caixa de meio lado `r` px em volta de (fx, fy), sem os retângulos de texto. */
function sondar(img, fx, fy, r, excluir) {
  const cx = Math.round(fx * img.w);
  const cy = Math.round(fy * img.h);
  let total = 0;
  let ambar = 0;
  let branco = 0;
  for (let y = Math.max(0, cy - r); y < Math.min(img.h, cy + r); y++)
    for (let x = Math.max(0, cx - r); x < Math.min(img.w, cx + r); x++) {
      if (excluir.some((e) => x >= e.x0 && x <= e.x1 && y >= e.y0 && y <= e.y1)) continue;
      const i = (y * img.w + x) * img.bpp;
      total++;
      if (ehAmbar(img.px[i], img.px[i + 1], img.px[i + 2])) ambar++;
      else if (ehBranco(img.px[i], img.px[i + 1], img.px[i + 2])) branco++;
    }
  const fr = (n) => (total ? Math.round((n / total) * 10000) / 10000 : 0);
  return { ambar: fr(ambar), branco: fr(branco), pixels: total };
}

// Luminância relativa WCAG de um canal sRGB 0-255.
const linear = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminancia = (r, g, b) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
const razao = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** Pior contraste da cor do texto contra o fundo mais escuro e o mais claro sob as caixas de linha. */
function contrasteTexto(img, item) {
  let min = Infinity;
  let max = -Infinity;
  let pixels = 0;
  for (const q of item.linhas)
    for (let y = Math.max(0, Math.floor(q.y0)); y < Math.min(img.h, Math.ceil(q.y1)); y++)
      for (let x = Math.max(0, Math.floor(q.x0)); x < Math.min(img.w, Math.ceil(q.x1)); x++) {
        const i = (y * img.w + x) * img.bpp;
        const l = luminancia(img.px[i], img.px[i + 1], img.px[i + 2]);
        if (l < min) min = l;
        if (l > max) max = l;
        pixels++;
      }
  const lt = luminancia(...item.cor);
  const pior = lt >= min && lt <= max ? 1 : Math.min(razao(lt, min), razao(lt, max));
  const r2 = (n) => Math.round(n * 100) / 100;
  const r4 = (n) => Math.round(n * 10000) / 10000;
  return {
    pixels,
    corTexto: item.cor,
    luminanciaTexto: r4(lt),
    fundoMaisEscuro: r4(min),
    fundoMaisClaro: r4(max),
    contrastePior: r2(pior),
    contrasteContraEscuro: r2(razao(lt, min)),
    contrasteContraClaro: r2(razao(lt, max)),
  };
}

/** Hash só da cena: os pixels fora dos retângulos de texto (com o véu de degradê). */
function hashCena(img, excluir) {
  const h = createHash('sha1');
  const linha = Buffer.alloc(img.w * img.bpp);
  for (let y = 0; y < img.h; y++) {
    img.px.copy(linha, 0, y * img.w * img.bpp, (y + 1) * img.w * img.bpp);
    for (const e of excluir) if (y >= e.y0 && y <= e.y1) linha.fill(0, Math.max(0, e.x0) * img.bpp, Math.min(img.w, e.x1 + 1) * img.bpp);
    h.update(linha);
  }
  return h.digest('hex').slice(0, 12);
}

// ---------- servidor estático de dist/ ----------
const tipos = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml', '.txt': 'text/plain', '.mp4': 'video/mp4', '.glb': 'model/gltf-binary',
};
const servidor = createServer((req, res) => {
  let caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (caminho.endsWith('/')) caminho += 'index.html';
  const arquivo = normalize(join(dist, caminho));
  if (!arquivo.startsWith(dist) || !existsSync(arquivo) || statSync(arquivo).isDirectory()) {
    res.writeHead(404, { 'content-type': tipos['.html'] });
    res.end(existsSync(join(dist, '404.html')) ? readFileSync(join(dist, '404.html')) : 'not found');
    return;
  }
  res.writeHead(200, { 'content-type': tipos[extname(arquivo)] ?? 'application/octet-stream' });
  res.end(readFileSync(arquivo));
});
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${servidor.address().port}`;

// ---------- Chrome headless com perfil temporário e SwiftShader ----------
const chrome = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((c) => c && existsSync(c));
if (!chrome) {
  servidor.close();
  console.error('Chrome não encontrado. Defina CHROME_PATH.');
  process.exit(1);
}
const perfil = mkdtempSync(join(tmpdir(), 'rov-rematricula3d-perfil-'));
const capturas = mkdtempSync(join(tmpdir(), 'rov-rematricula3d-capturas-'));
const proc = spawn(
  chrome,
  ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--hide-scrollbars',
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader', 'about:blank'],
  { stdio: 'ignore' },
);

let ws;
const limpar = async () => {
  try { ws?.close(); } catch {}
  // Espera o Chrome sair de verdade antes de apagar o perfil (no Windows ele segura os arquivos).
  const saiu = proc.exitCode !== null ? Promise.resolve() : new Promise((ok) => proc.once('exit', ok));
  proc.kill();
  servidor.close();
  await Promise.race([saiu, new Promise((ok) => setTimeout(ok, 5000))]);
  await new Promise((ok) => setTimeout(ok, 300));
  try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch {}
};

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const resumo = { pagina: PAGINA, chrome, capturas, glb: null, noindex: null, telas: {}, falhas: [] };
const conferir = (onde, cond, msg) => {
  if (!cond) resumo.falhas.push(`${onde}: ${msg}`);
  return Boolean(cond);
};

try {
  // ---------- GLB e noindex (arquivos de dist/) ----------
  const g = lerGlb(arquivoGlb);
  resumo.glb = { arquivo: GLB, ...g, orcamento: ORCAMENTO };
  conferir('GLB', g.bytes <= ORCAMENTO.bytes, `${g.bytes} bytes > ${ORCAMENTO.bytes}`);
  conferir('GLB', g.triangulos > 0 && g.triangulos <= ORCAMENTO.triangulos, `${g.triangulos} triângulos`);
  conferir('GLB', g.texturas.every((t) => t.largura && t.largura <= ORCAMENTO.pixels && t.altura <= ORCAMENTO.pixels), 'textura acima de 2048 px ou ilegível');
  conferir('GLB', g.texturas.some((t) => t.slots.includes('emissive')) && g.emissiveFactor?.some((v) => v > 0), 'sem máscara emissiva ou emissiveFactor zerado');
  conferir('GLB', g.juntas > 0, 'sem esqueleto');
  const html = readFileSync(htmlPagina, 'utf8');
  resumo.noindex = /<meta name="robots" content="noindex"/.test(html);
  conferir('HTML', resumo.noindex, 'sem <meta name="robots" content="noindex">');
  conferir('HTML', !/rel="modulepreload"[^>]*robo-rematricula3d/.test(html), 'modulepreload do chunk da cena no HTML');

  // O Chrome escreve a porta em DevToolsActivePort; o arquivo pode existir ainda travado ou vazio.
  const arqPorta = join(perfil, 'DevToolsActivePort');
  let porta, caminhoWs;
  for (let i = 0; i < 150 && !caminhoWs; i++) {
    await espera(100);
    try { [porta, caminhoWs] = readFileSync(arqPorta, 'utf8').trim().split('\n'); } catch {}
  }
  if (!caminhoWs) throw new Error('Chrome não abriu a porta de depuração.');
  ws = new WebSocket(`ws://127.0.0.1:${porta}${caminhoWs}`);
  await new Promise((ok, erro) => { ws.onopen = ok; ws.onerror = erro; });

  let seq = 0;
  const pendentes = new Map();
  const ouvintes = new Set();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pendentes.has(msg.id)) {
      const { ok, erro } = pendentes.get(msg.id);
      pendentes.delete(msg.id);
      msg.error ? erro(new Error(`${msg.error.message} (${msg.error.code})`)) : ok(msg.result);
    } else for (const f of ouvintes) f(msg);
  };
  const cdp = (method, params = {}, sessionId) =>
    new Promise((ok, erro) => {
      const id = ++seq;
      pendentes.set(id, { ok, erro });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });

  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  const c = (m, p) => cdp(m, p, s);

  // Registro por cenário: erros de console, exceções e pedidos do GLB, do chunk da cena e do Three.js.
  let erros = [];
  let errosDeRede = [];
  let pedidos = { glb: [], cena: [] };
  ouvintes.add((m) => {
    if (m.sessionId !== s) return;
    if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'assert'))
      erros.push(`console.${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (m.method === 'Runtime.exceptionThrown')
      erros.push(`exceção: ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error')
      (m.params.entry.source === 'network' ? errosDeRede : erros).push(`log: ${m.params.entry.text} ${m.params.entry.url ?? ''}`.trim());
    if (m.method === 'Network.requestWillBeSent') {
      const u = m.params.request.url;
      if (PEDIDO_GLB.test(u)) pedidos.glb.push(u);
      if (CHUNK_CENA.test(u)) pedidos.cena.push(u);
    }
  });
  await c('Page.enable');
  await c('Runtime.enable');
  await c('Log.enable');
  await c('Network.enable');
  await c('Network.setCacheDisabled', { cacheDisabled: true });

  const avaliar = async (expressao) => {
    const { result, exceptionDetails } = await c('Runtime.evaluate', { expression: expressao, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const ir = async ({ comJs = true } = {}) => {
    erros = [];
    errosDeRede = [];
    pedidos = { glb: [], cena: [] };
    const carregou = new Promise((ok, erro) => {
      const t = setTimeout(() => { ouvintes.delete(f); erro(new Error('tempo esgotado: Page.loadEventFired')); }, 30000);
      const f = (m) => { if (m.sessionId === s && m.method === 'Page.loadEventFired') { clearTimeout(t); ouvintes.delete(f); ok(); } };
      ouvintes.add(f);
    });
    await c('Page.navigate', { url: base + PAGINA });
    await carregou;
    if (comJs) await avaliar('document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))');
  };
  const foto = async (nome) => {
    const { data } = await c('Page.captureScreenshot', { format: 'png' });
    const arquivo = join(capturas, `${nome}.png`);
    const bytes = Buffer.from(data, 'base64');
    writeFileSync(arquivo, bytes);
    return { arquivo, bytes, hash: createHash('sha1').update(bytes).digest('hex').slice(0, 12) };
  };
  const estado = () => avaliar(`(() => {
    const secao = document.querySelector('[data-robo-rematricula]');
    const h1 = secao.querySelector('h1');
    const r = h1.getBoundingClientRect();
    const cs = getComputedStyle(h1);
    let o = 1; for (let n = h1; n && n.nodeType === 1; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
    const alvo = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + Math.min(r.width, 40) / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)));
    const tela = secao.querySelector('canvas');
    const d = tela ? tela.dataset : {};
    const num = (v) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
    const pts = (v) => (v ? v.split(' ').map(Number) : null);
    const doc = document.documentElement;
    return {
      estado: secao.dataset.roboRematricula,
      p: secao.style.getPropertyValue('--p'),
      canvas: Boolean(tela),
      canvasAriaHidden: tela ? tela.getAttribute('aria-hidden') : null,
      chamadas: num(d.chamadas),
      triangulos: num(d.triangulos),
      memoria: { geometrias: num(d.geometrias), texturas: num(d.texturas) },
      quadro: { caixa: pts(d.caixa), viseira: pts(d.viseira), arco: pts(d.arco), tablet: pts(d.tablet) },
      rolagemHorizontal: { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth },
      // Retângulos do texto (px da janela): as sondas de pixel não contam o que está sob eles.
      texto: [...secao.querySelectorAll('.rematricula__texto > *')].map((el) => {
        const b = el.getBoundingClientRect();
        return { x0: Math.floor(b.left), y0: Math.floor(b.top), x1: Math.ceil(b.right), y1: Math.ceil(b.bottom) };
      }),
      // Bloco de texto inteiro com o véu de degradê (4rem acima): fora do hash da cena.
      blocoTexto: (() => {
        const el = secao.querySelector('.rematricula__texto');
        const b = el.getBoundingClientRect();
        const veu = getComputedStyle(el, '::before').display === 'none' ? 0 : 4 * parseFloat(getComputedStyle(document.documentElement).fontSize);
        return [{ x0: Math.floor(b.left), y0: Math.floor(b.top - veu), x1: Math.ceil(b.right), y1: Math.ceil(b.bottom) }];
      })(),
      h1: {
        texto: h1.textContent.trim(),
        visivel: cs.display !== 'none' && cs.visibility === 'visible' && o > 0.99 && r.width > 2 && r.height > 2,
        naJanela: r.top >= 0 && r.bottom <= innerHeight + 0.5 && r.left >= 0 && r.right <= innerWidth + 0.5,
        descoberto: Boolean(alvo) && (alvo === h1 || h1.contains(alvo)),
      },
      alturaSecao: Math.round(secao.getBoundingClientRect().height),
      scrollY: Math.round(scrollY),
    };
  })()`);
  const h1Ok = (e) => e.h1.visivel && e.h1.naJanela && e.h1.descoberto && e.h1.texto === 'Rematrícula';
  // Contraste: caixas de linha e cor de cada texto; captura com o texto transparente (o véu fica);
  // pior contraste contra o fundo de cada linha. Volta o texto ao normal no fim.
  const medirContraste = async (onde, nome) => {
    const itens = await avaliar(`(() => {
      const secao = document.querySelector('[data-robo-rematricula]');
      const pares = [['rotulo', '.rematricula__rotulo', 'texto'], ['titulo', 'h1', 'titulo'], ['linha', '.rematricula__linha:not(.rematricula__linha--suave)', 'texto'], ['linhaSuave', '.rematricula__linha--suave', 'texto']];
      return pares.map(([nome, sel, tipo]) => {
        const el = secao.querySelector(sel);
        const intervalo = document.createRange();
        intervalo.selectNodeContents(el);
        const linhas = [...intervalo.getClientRects()].filter((q) => q.width > 1 && q.height > 1).map((q) => ({ x0: q.left, y0: q.top, x1: q.right, y1: q.bottom }));
        const cor = getComputedStyle(el).color.match(/[\\d.]+/g).slice(0, 3).map(Number);
        return { nome, tipo, linhas, cor };
      });
    })()`);
    await avaliar(`(() => {
      const st = document.createElement('style');
      st.id = 'verificacao-sem-texto';
      st.textContent = '.rematricula__texto, .rematricula__texto * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; }';
      document.head.append(st);
      return new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    })()`);
    const fundo = await foto(`${nome}-fundo`);
    await avaliar(`(document.getElementById('verificacao-sem-texto').remove(), new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))))`);
    const img = lerPng(fundo.bytes);
    const resultado = { capturaDoFundo: fundo.arquivo };
    for (const item of itens) {
      const m = contrasteTexto(img, item);
      const minimo = CONTRASTE[item.tipo];
      resultado[item.nome] = { ...m, minimo };
      conferir(onde, m.pixels > 0 && m.contrastePior >= minimo, `contraste de ${item.nome} ${m.contrastePior}:1 < ${minimo}:1 (${nome})`);
    }
    return resultado;
  };
  // Rola até o progresso p (mesma conta da página: altura da seção menos a do palco preso).
  const rolarPara = async (p) => {
    await avaliar(`(() => {
      const secao = document.querySelector('[data-robo-rematricula]');
      const fixo = secao.querySelector('.rematricula__fixo');
      const r = secao.getBoundingClientRect();
      scrollTo({ top: Math.ceil(r.top + scrollY + ${p} * (r.height - fixo.offsetHeight)), behavior: 'instant' });
      return new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(ok))));
    })()`);
    await espera(400);
  };
  const esperarEstado = async (alvos, ms = 90000) => {
    for (let t = 0; t < ms; t += 200) {
      const v = await avaliar(`document.querySelector('[data-robo-rematricula]').dataset.roboRematricula`);
      if (alvos.includes(v)) return v;
      await espera(200);
    }
    return null;
  };

  for (const { largura, altura } of TELAS) {
    const tela = `${largura}x${altura}`;
    const r = (resumo.telas[tela] = { capturas: {} });
    await c('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: largura < 768 });

    // ---------- 1. caminho 3D ----------
    {
      const onde = `${tela} 3D`;
      await ir();
      const fim = await esperarEstado(['pronto', 'falhou']);
      await espera(800); // troca do arco pela cena (0,6 s)
      conferir(onde, fim === 'pronto', `data-robo-rematricula = ${fim}`);
      const quadros = {};
      const dentro = (pt, folga = 0) => Boolean(pt) && pt[0] >= -folga && pt[0] <= 1 + folga && pt[1] >= -folga && pt[1] <= 1 + folga;
      for (const p of [0, 0.5, 1]) {
        await rolarPara(p);
        const e = await estado();
        const f = await foto(`${largura}-3d-p${String(p).replace('.', '')}`);
        r.capturas[`p${p}`] = f.arquivo;
        conferir(onde, e.canvas && e.canvasAriaHidden === 'true', `canvas ausente ou sem aria-hidden em p ${p}`);
        conferir(onde, Math.abs(Number(e.p) - p) < 0.002, `progresso ${e.p} em vez de ${p}`);
        conferir(onde, h1Ok(e), `h1 invisível ou coberto em p ${p} (${JSON.stringify(e.h1)})`);
        conferir(onde, e.rolagemHorizontal.scrollWidth <= e.rolagemHorizontal.clientWidth, `rolagem horizontal em p ${p} (${JSON.stringify(e.rolagemHorizontal)})`);
        // Enquadramento: em p 0 o robô inteiro (cabeça aos pés) cabe no quadro e ocupa boa parte da
        // altura; em p 0,5 e 1 (câmera mais perto) a viseira, o arco e o tablet ficam no quadro.
        const { caixa, viseira, arco, tablet } = e.quadro;
        if (p === 0) {
          conferir(onde, caixa && dentro([caixa[0], caixa[1]]) && dentro([caixa[2], caixa[3]]), `robô fora do quadro em p 0 (caixa ${caixa})`);
          conferir(onde, caixa && caixa[3] - caixa[1] >= 0.5, `robô pequeno demais em p 0 (altura ${caixa && (caixa[3] - caixa[1]).toFixed(2)})`);
        }
        for (const [nome, pt] of Object.entries({ viseira, arco, tablet }))
          conferir(onde, dentro(pt, -0.02), `${nome} fora do quadro em p ${p} (${pt})`);
        // Sondas de pixel na captura (sem o texto por cima).
        const img = lerPng(f.bytes);
        const escala = Math.hypot((viseira[0] - arco[0]) * img.w, (viseira[1] - arco[1]) * img.h);
        const raio = Math.max(8, Math.round(SONDA.raio * escala));
        const sondas = {
          raioPx: raio,
          viseira: sondar(img, viseira[0], viseira[1], raio, e.texto),
          arco: sondar(img, arco[0], arco[1], Math.round(raio * 1.4), e.texto),
          tablet: sondar(img, tablet[0], tablet[1], Math.round(raio * 1.4), e.texto),
        };
        conferir(onde, sondas.viseira.ambar >= SONDA.viseiraMin, `viseira sem âmbar em p ${p} (${sondas.viseira.ambar})`);
        conferir(onde, sondas.arco.ambar >= SONDA.arcoMin, `arco do peito sem âmbar em p ${p} (${sondas.arco.ambar})`);
        conferir(onde, sondas.arco.branco >= SONDA.brancoMin, `peitoral branco ausente em p ${p} (${sondas.arco.branco})`);
        if (p === 1) conferir(onde, sondas.tablet.ambar >= SONDA.telaMin, `tela do tablet apagada em p 1 (${sondas.tablet.ambar})`);
        const contraste = await medirContraste(onde, `${largura}-3d-p${String(p).replace('.', '')}`);
        quadros[p] = { ...e, hash: hashCena(img, e.blocoTexto), sondas, contraste };
      }
      // Rolagem reversível: de volta a p 0,5, a cena (pixels fora do texto e posições publicadas)
      // é a mesma da ida. O texto fica de fora: a rolagem pode deixá-lo meio pixel deslocado.
      await rolarPara(0.5);
      const eVolta = await estado();
      const volta = await foto(`${largura}-3d-p05-volta`);
      r.capturas['p0.5-volta'] = volta.arquivo;
      const hashVolta = hashCena(lerPng(volta.bytes), eVolta.blocoTexto);
      const reversivel = hashVolta === quadros[0.5].hash && JSON.stringify(eVolta.quadro) === JSON.stringify(quadros[0.5].quadro);
      conferir(onde, reversivel, `a cena em p 0,5 depois de voltar de p 1 difere da ida (${hashVolta} x ${quadros[0.5].hash})`);
      conferir(onde, quadros[0].hash !== quadros[1].hash, 'p 0 e p 1 renderizam o mesmo quadro');
      conferir(onde, pedidos.glb.length > 0, 'o GLB não foi pedido');
      conferir(onde, pedidos.cena.length > 0, 'o chunk da cena não foi pedido');
      conferir(onde, erros.length === 0 && errosDeRede.length === 0, `erros no console: ${[...erros, ...errosDeRede].join(' | ')}`);
      r['3d'] = {
        estado: fim,
        glbPedido: pedidos.glb.length,
        chunkCena: pedidos.cena.map((u) => u.replace(base, '')),
        chamadasDeDesenho: quadros[1].chamadas,
        triangulosNoQuadro: quadros[1].triangulos,
        memoriaNaGpu: quadros[1].memoria,
        p: Object.fromEntries(
          Object.entries(quadros).map(([k, v]) => [k, { p: v.p, hash: v.hash, h1: v.h1, rolagemHorizontal: v.rolagemHorizontal, quadro: v.quadro, sondas: v.sondas, contraste: v.contraste }]),
        ),
        reversivel,
        erros: [...erros, ...errosDeRede],
      };

      // ---------- 4. montar, carregar e descartar três vezes (só no primeiro tamanho) ----------
      if (largura === TELAS[0].largura && pedidos.cena.length) {
        const ondeC = `${tela} ciclos`;
        erros = [];
        const ciclos = await avaliar(`(async () => {
          const { montarRoboRematricula } = await import(${JSON.stringify(pedidos.cena[0])});
          const palco = document.createElement('div');
          palco.style.cssText = 'position:fixed;left:0;top:0;width:480px;height:480px;z-index:50';
          document.body.append(palco);
          const quadro = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
          const lista = [];
          for (let i = 0; i < 3; i++) {
            const t0 = performance.now();
            const cena = montarRoboRematricula(palco, { aoFalhar: (e) => console.error('aoFalhar no ciclo', String(e)) });
            await cena.pronto;
            await quadro();
            const tela = palco.querySelector('canvas');
            const gl = tela.getContext('webgl2');
            const comModelo = { geometrias: Number(tela.dataset.geometrias), texturas: Number(tela.dataset.texturas), chamadas: Number(tela.dataset.chamadas) };
            cena.descartar();
            await quadro();
            lista.push({
              comModelo,
              texturasDaCena: Number(tela.dataset.texturasProprias),
              depoisDeDescartar: { geometrias: Number(tela.dataset.geometrias), texturas: Number(tela.dataset.texturas) },
              contextoPerdido: gl.isContextLost(),
              canvasNoPalco: palco.querySelectorAll('canvas').length,
              ms: Math.round(performance.now() - t0),
            });
          }
          palco.remove();
          return {
            linhaDeBase: { geometrias: 0, texturas: 1, nota: 'a textura é a LUT DFG interna do three.js (16x16, compartilhada entre renderers), que sai com o contexto' },
            ciclos: lista,
            canvasNoDocumento: document.querySelectorAll('canvas').length,
          };
        })()`);
        ciclos.ciclos.forEach((cic, i) => {
          conferir(ondeC, cic.comModelo.geometrias > 0 && cic.comModelo.texturas > 0, `ciclo ${i + 1} sem nada na GPU (${JSON.stringify(cic.comModelo)})`);
          // Toda textura da cena sai; sobra no máximo a LUT DFG do three.js, liberada com o contexto.
          conferir(ondeC, cic.depoisDeDescartar.geometrias === 0, `ciclo ${i + 1}: geometrias na GPU depois de descartar (${cic.depoisDeDescartar.geometrias})`);
          conferir(ondeC, cic.depoisDeDescartar.texturas === cic.comModelo.texturas - cic.texturasDaCena && cic.depoisDeDescartar.texturas <= ciclos.linhaDeBase.texturas,
            `ciclo ${i + 1}: texturas na GPU depois de descartar ${cic.depoisDeDescartar.texturas} (com modelo ${cic.comModelo.texturas}, da cena ${cic.texturasDaCena})`);
          conferir(ondeC, cic.contextoPerdido, `ciclo ${i + 1}: contexto WebGL não foi liberado`);
          conferir(ondeC, cic.canvasNoPalco === 0, `ciclo ${i + 1}: ${cic.canvasNoPalco} canvas sobrando`);
          conferir(ondeC, JSON.stringify(cic.comModelo) === JSON.stringify(ciclos.ciclos[0].comModelo), `ciclo ${i + 1} com memória diferente do primeiro (acúmulo?)`);
        });
        conferir(ondeC, ciclos.canvasNoDocumento === 1, `${ciclos.canvasNoDocumento} canvas no documento (esperado: só o da página)`);
        conferir(ondeC, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
        resumo.ciclos = { ...ciclos, erros: [...erros] };
      }
    }

    // ---------- 2. caminhos estáticos ----------
    for (const modo of ['movimento reduzido', 'sem JavaScript']) {
      const onde = `${tela} ${modo}`;
      const semJs = modo === 'sem JavaScript';
      if (semJs) await c('Emulation.setScriptExecutionDisabled', { value: true });
      else await c('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await ir({ comJs: !semJs });
      await espera(2500); // passa do timeout de 1,5 s do carregamento ocioso: nada pode chegar
      const e = await estado();
      const f = await foto(`${largura}-${semJs ? 'sem-js' : 'reduzido'}`);
      r.capturas[semJs ? 'semJs' : 'reduzido'] = f.arquivo;
      // Sem JS o menu do celular fica aberto e empurra a seção: o h1 conta depois de rolado até ele.
      const primeiraTela = e.h1;
      await avaliar(`document.querySelector('[data-robo-rematricula] h1').scrollIntoView({ block: 'center', behavior: 'instant' })`);
      e.h1 = (await estado()).h1;
      const contraste = semJs ? null : await medirContraste(onde, `${largura}-reduzido`);
      conferir(onde, pedidos.glb.length === 0, `GLB pedido: ${pedidos.glb.join(', ')}`);
      conferir(onde, pedidos.cena.length === 0, `chunk da cena pedido: ${pedidos.cena.join(', ')}`);
      conferir(onde, !e.canvas, 'canvas presente no caminho estático');
      conferir(onde, e.estado === 'estatico', `data-robo-rematricula = ${e.estado}`);
      conferir(onde, h1Ok(e), `h1 invisível ou coberto (${JSON.stringify(e.h1)})`);
      conferir(onde, e.rolagemHorizontal.scrollWidth <= e.rolagemHorizontal.clientWidth, `rolagem horizontal (${JSON.stringify(e.rolagemHorizontal)})`);
      conferir(onde, erros.length === 0 && errosDeRede.length === 0, `erros no console: ${[...erros, ...errosDeRede].join(' | ')}`);
      r[semJs ? 'semJs' : 'reduzido'] = { estado: e.estado, glbPedido: pedidos.glb.length, chunkCena: pedidos.cena.length, h1NaPrimeiraTela: primeiraTela, h1: e.h1, rolagemHorizontal: e.rolagemHorizontal, alturaSecao: e.alturaSecao, ...(contraste ? { contraste } : {}), erros: [...erros, ...errosDeRede] };
      if (semJs) await c('Emulation.setScriptExecutionDisabled', { value: false });
      else await c('Emulation.setEmulatedMedia', { features: [] });
    }

    // ---------- 2b. movimento reduzido ligado antes da carga agendada (só no primeiro tamanho) ----------
    if (largura === TELAS[0].largura) {
      const onde = `${tela} movimento reduzido antes da carga`;
      const { identifier } = await c('Page.addScriptToEvaluateOnNewDocument', { source: ATRASAR_OCIOSO });
      erros = [];
      errosDeRede = [];
      pedidos = { glb: [], cena: [] };
      const pronto = (nome) => new Promise((ok, erro) => {
        const t = setTimeout(() => { ouvintes.delete(f); erro(new Error(`tempo esgotado: ${nome}`)); }, 30000);
        const f = (m) => { if (m.sessionId === s && m.method === nome) { clearTimeout(t); ouvintes.delete(f); ok(); } };
        ouvintes.add(f);
      });
      const dcl = pronto('Page.domContentEventFired');
      const carregou = pronto('Page.loadEventFired');
      await c('Page.navigate', { url: base + PAGINA });
      await dcl;
      const antes = await avaliar(`({ estado: document.querySelector('[data-robo-rematricula]').dataset.roboRematricula, ocioso: { ...window.__ocioso } })`);
      await c('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await carregou;
      await espera(3500); // passa do atraso de 1 s e do timeout de 1,5 s da carga ociosa
      const e = await estado();
      const ocioso = await avaliar('({ ...window.__ocioso })');
      conferir(onde, antes.estado === 'carregando' && antes.ocioso.agendados >= 1, `a carga não estava agendada no DOMContentLoaded (${JSON.stringify(antes)})`);
      conferir(onde, pedidos.cena.length === 0, `chunk da cena pedido: ${pedidos.cena.join(', ')}`);
      conferir(onde, pedidos.glb.length === 0, `GLB pedido: ${pedidos.glb.join(', ')}`);
      conferir(onde, ocioso.cancelados >= 1 && ocioso.executados === 0, `a carga agendada não foi cancelada (${JSON.stringify(ocioso)})`);
      conferir(onde, e.estado === 'estatico' && !e.canvas, `estado ${e.estado}, canvas ${e.canvas}`);
      conferir(onde, h1Ok(e), `h1 invisível ou coberto (${JSON.stringify(e.h1)})`);
      conferir(onde, erros.length === 0 && errosDeRede.length === 0, `erros no console: ${[...erros, ...errosDeRede].join(' | ')}`);
      resumo.reduzidoAntesDaCarga = { antesDaTroca: antes, depois: { estado: e.estado, canvas: e.canvas, ocioso }, chunkCena: pedidos.cena.length, glbPedido: pedidos.glb.length, h1: e.h1, erros: [...erros, ...errosDeRede] };
      await c('Page.removeScriptToEvaluateOnNewDocument', { identifier });
      await c('Emulation.setEmulatedMedia', { features: [] });
    }

    // ---------- 3. GLB bloqueado: cai no palco estático ----------
    {
      const onde = `${tela} GLB bloqueado`;
      await c('Network.setBlockedURLs', { urls: ['*robo-rematricula.glb*'] });
      await ir();
      const fim = await esperarEstado(['pronto', 'falhou'], 30000);
      await espera(300);
      const e = await estado();
      const f = await foto(`${largura}-glb-bloqueado`);
      r.capturas.glbBloqueado = f.arquivo;
      conferir(onde, fim === 'falhou', `data-robo-rematricula = ${fim}`);
      conferir(onde, !e.canvas, 'canvas continua na página');
      conferir(onde, h1Ok(e), `h1 invisível ou coberto (${JSON.stringify(e.h1)})`);
      conferir(onde, e.rolagemHorizontal.scrollWidth <= e.rolagemHorizontal.clientWidth, `rolagem horizontal (${JSON.stringify(e.rolagemHorizontal)})`);
      // O bloqueio gera um erro de rede esperado; exceção ou console.error não.
      conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
      r.glbBloqueado = { estado: fim, h1: e.h1, rolagemHorizontal: e.rolagemHorizontal, errosDeRedeEsperados: errosDeRede.length, erros: [...erros] };
      await c('Network.setBlockedURLs', { urls: [] });
    }
  }
} catch (e) {
  resumo.falhas.push(`exceção no verificador: ${e?.stack ?? e}`);
} finally {
  await limpar();
}

resumo.ok = resumo.falhas.length === 0;
console.log(JSON.stringify(resumo, null, 2));
process.exitCode = resumo.ok ? 0 : 1;
