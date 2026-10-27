#!/usr/bin/env node
// Verificação do robô 3D do módulo Pagamento em Dia (/teste-3d/robo-pagamento/), no estilo de
// check-overflow: servidor estático próprio de dist/ e Chrome headless com perfil temporário (criado e
// apagado aqui; nunca o perfil do usuário), falando DevTools Protocol direto. WebGL por SwiftShader.
// Cobre, a 1440x900, 768x1024 e 375x812: caminho 3D (sem erros no console, GLB e chunk da cena pedidos,
// estado "pronto", canvas, título visível, sem rolagem horizontal, capturas em p = 0, 0,5 e 1 com
// inspeção automática dos pixels, chamadas de desenho por quadro, render só sob demanda e perda de
// contexto); caminhos estáticos (movimento reduzido e sem JavaScript: nada de GLB nem chunk), GLB
// bloqueado (cai no estático sem exceção) e descartar() depois do pronto e com o GLB ainda na rede
// (cada ImageBitmap do modelo fechado exatamente uma vez, nada desenhado depois). Lê o GLB de dist/ para bytes, triângulos e texturas.
// Toda espera tem prazo; se o Chrome ou o socket caírem, a verificação falha, limpa tudo (Chrome,
// perfil, servidor) e ainda imprime o resumo JSON. Capturas vão para a pasta temporária do sistema;
// nada é escrito no repositório.
// Pré-requisito: "npm run build". Uso: node scripts/check-robo-pagamento3d.mjs
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { inflateSync } from 'node:zlib';
import { dist } from './lib/navegador.mjs';

const PAGINA = '/teste-3d/robo-pagamento/';
const GLB = '/media/3d/robo-pagamento.glb';
const CHUNK = /\/_astro\/robo-pagamento3d\.[\w-]+\.js$/;
const TELAS = [[1440, 900], [768, 1024], [375, 812]];
const ORCAMENTO = { bytes: 3 * 1024 * 1024, triangulos: 66000, textura: 2048 };
const PRAZO = { chamada: 30000, carga: 30000, pronto: 45000, total: 9 * 60000 };
// Mínimos da inspeção automática das capturas 3D (fração dos pixels fora do texto e do cabeçalho).
const MINIMO = { robo: 0.02, ambar: 0.0004 };

const falhas = [];
const exigir = (ok, msg) => { if (!ok) falhas.push(msg); return ok; };
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
const resumo = { pagina: PAGINA, chrome: null, capturas: null, glb: null, telas: {}, reduzido: {}, semJs: {}, glbBloqueado: {}, descarte: {}, inspecaoVisual: {} };

// ---------- GLB: bytes, triângulos e texturas (WebP lido pelo cabeçalho) ----------
function lerGlb(arquivo) {
  const b = readFileSync(arquivo);
  const tamJson = b.readUInt32LE(12);
  const js = JSON.parse(b.subarray(20, 20 + tamJson).toString('utf8'));
  const bin = b.subarray(20 + tamJson + 8);
  let triangulos = 0;
  for (const m of js.meshes ?? []) {
    for (const p of m.primitives) {
      if ((p.mode ?? 4) !== 4) continue;
      triangulos += (p.indices !== undefined ? js.accessors[p.indices].count : js.accessors[p.attributes.POSITION].count) / 3;
    }
  }
  const dimensoes = (d) => {
    const tipo = d.toString('ascii', 12, 16);
    if (tipo === 'VP8 ') return [d.readUInt16LE(26) & 0x3fff, d.readUInt16LE(28) & 0x3fff];
    if (tipo === 'VP8L') {
      const v = d.readUInt32LE(21);
      return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1];
    }
    if (tipo === 'VP8X') return [d.readUIntLE(24, 3) + 1, d.readUIntLE(27, 3) + 1];
    if (d.readUInt32BE(0) === 0x89504e47) return [d.readUInt32BE(16), d.readUInt32BE(20)];
    return [null, null];
  };
  const usos = new Map();
  for (const mat of js.materials ?? []) {
    const slots = { baseColorTexture: mat.pbrMetallicRoughness?.baseColorTexture, metallicRoughnessTexture: mat.pbrMetallicRoughness?.metallicRoughnessTexture,
      normalTexture: mat.normalTexture, occlusionTexture: mat.occlusionTexture, emissiveTexture: mat.emissiveTexture };
    for (const [slot, ref] of Object.entries(slots)) {
      if (!ref) continue;
      const t = js.textures[ref.index];
      const fonte = t.extensions?.EXT_texture_webp?.source ?? t.source;
      usos.set(fonte, [...(usos.get(fonte) ?? []), slot]);
    }
  }
  const texturas = (js.images ?? []).map((img, i) => {
    const bv = js.bufferViews[img.bufferView];
    const dados = bin.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength);
    const [largura, altura] = dimensoes(dados);
    return { nome: img.name, slots: usos.get(i) ?? [], tipo: img.mimeType, largura, altura, bytes: bv.byteLength };
  });
  const material = js.materials?.[0] ?? {};
  return {
    bytes: b.length,
    triangulos,
    vertices: js.meshes?.reduce((s, m) => s + m.primitives.reduce((t, p) => t + js.accessors[p.attributes.POSITION].count, 0), 0),
    ossos: js.skins?.[0]?.joints.length ?? 0,
    extensoes: js.extensionsUsed ?? [],
    emissiveFactor: material.emissiveFactor ?? null,
    texturas,
  };
}

// ---------- PNG da captura (8 bits, RGB ou RGBA, sem entrelaçamento) e métricas de pixels ----------
function lerPng(buf) {
  let o = 8;
  let w, h, bpp;
  const idat = [];
  while (o < buf.length) {
    const tam = buf.readUInt32BE(o);
    const tipo = buf.toString('ascii', o + 4, o + 8);
    const d = buf.subarray(o + 8, o + 8 + tam);
    if (tipo === 'IHDR') {
      w = d.readUInt32BE(0);
      h = d.readUInt32BE(4);
      if (d[8] !== 8 || d[12] !== 0 || (d[9] !== 2 && d[9] !== 6)) throw new Error('PNG fora do formato esperado');
      bpp = d[9] === 6 ? 4 : 3;
    } else if (tipo === 'IDAT') idat.push(d);
    else if (tipo === 'IEND') break;
    o += 12 + tam;
  }
  const cru = inflateSync(Buffer.concat(idat));
  const linha = w * bpp;
  const px = Buffer.alloc(h * linha);
  for (let y = 0; y < h; y++) {
    const filtro = cru[y * (linha + 1)];
    const de = y * (linha + 1) + 1;
    const para = y * linha;
    for (let x = 0; x < linha; x++) {
      const a = x >= bpp ? px[para + x - bpp] : 0;
      const b = y > 0 ? px[para - linha + x] : 0;
      const c = x >= bpp && y > 0 ? px[para - linha + x - bpp] : 0;
      let v = cru[de + x];
      if (filtro === 1) v += a;
      else if (filtro === 2) v += b;
      else if (filtro === 3) v += (a + b) >> 1;
      else if (filtro === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      px[para + x] = v & 255;
    }
  }
  return { w, h, bpp, px };
}

/** Fração de pixels do robô (diferentes do grafite do fundo) e de âmbar aceso, fora das caixas excluídas. */
function medirPixels(arquivo, excluir) {
  const { w, h, bpp, px } = lerPng(readFileSync(arquivo));
  const fora = (x, y) => !excluir.some(([ex, ey, ew, eh]) => x >= ex && x < ex + ew && y >= ey && y < ey + eh);
  let total = 0, robo = 0, ambar = 0;
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      if (!fora(x, y)) continue;
      const i = (y * w + x) * bpp;
      const r = px[i], g = px[i + 1], b = px[i + 2];
      total++;
      if (Math.max(Math.abs(r - 0x17), Math.abs(g - 0x14), Math.abs(b - 0x0f)) > 14) robo++;
      if (r >= 150 && r - b >= 80 && g >= 0.4 * r && g <= 0.93 * r) ambar++;
    }
  }
  const f = (n) => Number((n / Math.max(total, 1)).toFixed(5));
  return { robo: f(robo), ambar: f(ambar) };
}

// ---------- recursos que a limpeza precisa fechar ----------
let servidor = null;
let proc = null;
let ws = null;
let perfil = null;
let encerrando = false;
let motivoQueda = null;
let rejeitarQueda;
const queda = new Promise((_, rejeitar) => { rejeitarQueda = rejeitar; });
queda.catch(() => {});
const pendentes = new Map();

/** Derruba a verificação: rejeita toda chamada pendente e toda espera em curso. */
function abortar(erro) {
  if (motivoQueda || encerrando) return;
  motivoQueda = erro;
  rejeitarQueda(erro);
  for (const [id, { erro: falhar }] of pendentes) {
    pendentes.delete(id);
    falhar(erro);
  }
}
const vigia = setTimeout(() => abortar(new Error(`tempo total esgotado (${PRAZO.total / 60000} min)`)), PRAZO.total);

/** Espera a promessa com prazo; cai junto se o Chrome ou o socket caírem. */
function comPrazo(promessa, ms, rotulo) {
  let t;
  const tempo = new Promise((_, rejeitar) => { t = setTimeout(() => rejeitar(new Error(`tempo esgotado: ${rotulo}`)), ms); });
  return Promise.race([promessa, queda, tempo]).finally(() => clearTimeout(t));
}

async function limpar() {
  encerrando = true;
  clearTimeout(vigia);
  try { ws?.close(); } catch {}
  const limpeza = (resumo.limpeza = { chromePid: proc?.pid ?? null });
  if (proc && proc.exitCode === null && proc.signalCode === null) {
    const saiu = new Promise((ok) => proc.once('exit', ok));
    try { proc.kill(); } catch {}
    await Promise.race([saiu, dormir(5000)]);
    if (proc.exitCode === null && proc.signalCode === null) try { proc.kill('SIGKILL'); } catch {}
  }
  if (servidor) {
    servidor.closeAllConnections?.();
    await Promise.race([new Promise((ok) => servidor.close(() => ok())), dormir(2000)]);
  }
  // Os processos filhos do Chrome soltam o perfil um pouco depois do principal.
  let erroRm = null;
  for (let i = 0; perfil && i < 30 && existsSync(perfil); i++) {
    await dormir(300);
    try { rmSync(perfil, { recursive: true, force: true }); } catch (e) { erroRm = e.code ?? e.message; }
  }
  limpeza.chromeEncerrado = !proc || proc.exitCode !== null || proc.signalCode !== null;
  limpeza.perfilRemovido = !perfil || !existsSync(perfil);
  if (!limpeza.perfilRemovido) falhas.push(`perfil temporário não foi apagado (${erroRm}): ${perfil}`);
  if (!limpeza.chromeEncerrado) falhas.push(`o Chrome (pid ${proc.pid}) não encerrou`);
}

// Instalado antes do script da página: conta chamadas de desenho do WebGL2 e, para cada ImageBitmap
// criado (o GLTFLoader cria um por textura do GLB no Chrome), quantas vezes close() foi chamado.
const CONTADOR = `(() => {
  window.__desenhos = 0;
  const p = WebGL2RenderingContext.prototype;
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
    const f = p[n];
    if (f) p[n] = function (...a) { window.__desenhos++; return f.apply(this, a); };
  }
  const criados = [];
  const fechamentos = new Map();
  window.__bitmaps = { criados, fechamentos };
  const criar = window.createImageBitmap;
  window.createImageBitmap = function (...a) {
    return criar.apply(this, a).then((b) => { criados.push(b); fechamentos.set(b, 0); return b; });
  };
  const fechar = ImageBitmap.prototype.close;
  ImageBitmap.prototype.close = function () {
    fechamentos.set(this, (fechamentos.get(this) ?? 0) + 1);
    return fechar.call(this);
  };
})();`;
// Contagem por bitmap: criados, fechados exatamente uma vez, nunca fechados e fechados mais de uma vez.
const BITMAPS = `(() => {
  const { criados, fechamentos } = window.__bitmaps;
  const n = criados.map((b) => fechamentos.get(b));
  return { criados: n.length, fechadosUmaVez: n.filter((v) => v === 1).length, abertos: n.filter((v) => v === 0).length,
    fechadosMaisDeUmaVez: n.filter((v) => v > 1).length };
})()`;

/** Todo bitmap criado para o modelo (um por textura do GLB) fechado exatamente uma vez. */
function exigirBitmaps(b, onde) {
  const esperados = resumo.glb?.texturas.length ?? 1;
  exigir(b.criados >= esperados && b.fechadosUmaVez === b.criados && b.abertos === 0 && b.fechadosMaisDeUmaVez === 0,
    `${onde}: ImageBitmap não fechados exatamente uma vez (${JSON.stringify(b)})`);
}

async function principal() {
  if (!existsSync(join(dist, 'teste-3d/robo-pagamento/index.html'))) throw new Error('dist/teste-3d/robo-pagamento/ não existe. Rode "npm run build" antes.');

  const glb = (resumo.glb = lerGlb(join(dist, GLB)));
  exigir(glb.bytes <= ORCAMENTO.bytes, `GLB com ${glb.bytes} bytes (teto ${ORCAMENTO.bytes})`);
  exigir(glb.triangulos <= ORCAMENTO.triangulos, `GLB com ${glb.triangulos} triângulos (teto ${ORCAMENTO.triangulos})`);
  for (const t of glb.texturas) exigir(t.largura && t.largura <= ORCAMENTO.textura && t.altura <= ORCAMENTO.textura, `textura ${t.nome} com ${t.largura}x${t.altura}`);
  exigir(glb.ossos > 0, 'GLB sem esqueleto');
  exigir(glb.texturas.some((t) => t.slots.includes('emissiveTexture')) && glb.emissiveFactor?.some((v) => v > 0), 'GLB sem máscara emissiva');

  // ---------- servidor estático de dist/ ----------
  const tipos = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
    '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon',
    '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
    '.xml': 'application/xml', '.txt': 'text/plain', '.mp4': 'video/mp4', '.glb': 'model/gltf-binary',
  };
  servidor = createServer((req, res) => {
    let caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (caminho.endsWith('/')) caminho += 'index.html';
    const arquivo = normalize(join(dist, caminho));
    if (!arquivo.startsWith(dist) || !existsSync(arquivo) || statSync(arquivo).isDirectory()) {
      res.writeHead(404, { 'content-type': tipos['.html'] });
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': tipos[extname(arquivo)] ?? 'application/octet-stream' });
    res.end(readFileSync(arquivo));
  });
  await comPrazo(new Promise((ok) => servidor.listen(0, '127.0.0.1', ok)), 5000, 'servidor');
  const base = `http://127.0.0.1:${servidor.address().port}`;

  // ---------- Chrome headless com perfil temporário e WebGL por SwiftShader ----------
  const chrome = (resumo.chrome = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find((c) => c && existsSync(c)) ?? null);
  if (!chrome) throw new Error('Chrome não encontrado. Defina CHROME_PATH.');
  perfil = mkdtempSync(join(tmpdir(), 'rov-robo-pagamento-perfil-'));
  const capturas = (resumo.capturas = mkdtempSync(join(tmpdir(), 'rov-robo-pagamento-capturas-')));
  proc = spawn(
    chrome,
    ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run',
      '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--enable-unsafe-swiftshader',
      '--use-angle=swiftshader', '--ignore-gpu-blocklist', 'about:blank'],
    { stdio: 'ignore' },
  );
  proc.on('error', (e) => abortar(new Error(`Chrome não iniciou: ${e.message}`)));
  proc.on('exit', (codigo, sinal) => abortar(new Error(`Chrome encerrou no meio da verificação (código ${codigo}, sinal ${sinal})`)));

  // O Chrome escreve a porta em DevToolsActivePort; o arquivo pode existir ainda travado ou vazio.
  const arqPorta = join(perfil, 'DevToolsActivePort');
  let porta, caminhoWs;
  for (let i = 0; i < 150 && !caminhoWs && !motivoQueda; i++) {
    await dormir(100);
    try { [porta, caminhoWs] = readFileSync(arqPorta, 'utf8').trim().split('\n'); } catch {}
  }
  if (motivoQueda) throw motivoQueda;
  if (!caminhoWs) throw new Error('Chrome não abriu a porta de depuração.');
  ws = new WebSocket(`ws://127.0.0.1:${porta}${caminhoWs}`);
  await comPrazo(new Promise((ok, erro) => { ws.onopen = ok; ws.onerror = () => erro(new Error('falha no socket do DevTools')); }), 10000, 'socket do DevTools');
  ws.onclose = () => abortar(new Error('o socket do DevTools fechou no meio da verificação'));
  ws.onerror = () => abortar(new Error('erro no socket do DevTools'));

  let seq = 0;
  const ouvintes = new Set();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pendentes.has(msg.id)) {
      const { ok, erro } = pendentes.get(msg.id);
      pendentes.delete(msg.id);
      msg.error ? erro(new Error(`${msg.error.message} (${msg.error.code})`)) : ok(msg.result);
    } else for (const f of ouvintes) f(msg);
  };
  // Toda chamada tem prazo: uma página travada falha a verificação em vez de pendurá-la.
  const cdp = (method, params = {}, sessionId) =>
    new Promise((ok, erro) => {
      if (motivoQueda) return erro(motivoQueda);
      const id = ++seq;
      const t = setTimeout(() => { pendentes.delete(id); erro(new Error(`tempo esgotado: ${method}`)); }, PRAZO.chamada);
      pendentes.set(id, { ok: (v) => { clearTimeout(t); ok(v); }, erro: (e) => { clearTimeout(t); erro(e); } });
      try {
        ws.send(JSON.stringify({ id, method, params, sessionId }));
      } catch (e) {
        pendentes.get(id)?.erro(e);
        pendentes.delete(id);
      }
    });
  const evento = (nome, sessionId, ms, rotulo) => {
    let f;
    const chegou = new Promise((ok) => {
      f = (msg) => { if (msg.sessionId === sessionId && msg.method === nome) ok(msg.params); };
      ouvintes.add(f);
    });
    return comPrazo(chegou, ms, rotulo).finally(() => ouvintes.delete(f));
  };

  /** Abre uma aba nova (estado limpo) com a página e devolve o que ela pediu e registrou. */
  async function abrirPagina({ largura, altura, reduzido = false, semJs = false, bloquearGlb = false, segurarGlb = false }) {
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
    const { sessionId: s } = await cdp('Target.attachToTarget', { targetId, flatten: true });
    const pedidos = [];
    const erros = [];
    const avisos = [];
    const excecoes = [];
    const ouvinte = (msg) => {
      if (msg.sessionId !== s) return;
      if (msg.method === 'Network.requestWillBeSent') pedidos.push(msg.params.request.url);
      else if (msg.method === 'Runtime.exceptionThrown') excecoes.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
      else if (msg.method === 'Runtime.consoleAPICalled') {
        const texto = msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ');
        if (msg.params.type === 'error' || msg.params.type === 'assert') erros.push(texto);
        else if (msg.params.type === 'warning') avisos.push(texto);
      } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') erros.push(`${msg.params.entry.text} ${msg.params.entry.url ?? ''}`.trim());
    };
    ouvintes.add(ouvinte);
    for (const d of ['Page', 'Network', 'Runtime', 'Log']) await cdp(`${d}.enable`, {}, s);
    // Segura o pedido do GLB (Fetch) até a verificação soltá-lo: simula uma rede lenta.
    let glbSegurado = null;
    if (segurarGlb) {
      glbSegurado = evento('Fetch.requestPaused', s, PRAZO.pronto, 'pedido do GLB segurado');
      glbSegurado.catch(() => {});
      await cdp('Fetch.enable', { patterns: [{ urlPattern: `*${GLB}`, requestStage: 'Request' }] }, s);
    }
    await cdp('Emulation.setScrollbarsHidden', { hidden: true }, s);
    // Celular e tablet em pé emulam toque; a tela larga, não.
    await cdp('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: largura <= 1024 && altura > largura }, s);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduzido ? 'reduce' : 'no-preference' }] }, s);
    if (semJs) await cdp('Emulation.setScriptExecutionDisabled', { value: true }, s);
    await cdp('Network.setBlockedURLs', { urls: bloquearGlb ? [`*${GLB}`, '*.mp4'] : ['*.mp4'] }, s);
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: CONTADOR }, s);
    const carregou = evento('Page.loadEventFired', s, PRAZO.carga, `carga de ${PAGINA} a ${largura}x${altura}`);
    carregou.catch(() => {}); // se a navegação falhar antes, esta rejeição não derruba o processo sem o resumo
    await cdp('Page.navigate', { url: base + PAGINA }, s);
    await carregou;
    const avaliar = async (expressao) => {
      const { result, exceptionDetails } = await cdp('Runtime.evaluate', { expression: expressao, awaitPromise: true, returnByValue: true }, s);
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    const capturar = async (arquivo) => {
      const { data } = await cdp('Page.captureScreenshot', { format: 'png' }, s);
      writeFileSync(arquivo, Buffer.from(data, 'base64'));
      return arquivo;
    };
    const fechar = async () => { ouvintes.delete(ouvinte); await cdp('Target.closeTarget', { targetId }); };
    return { s, pedidos, erros, avisos, excecoes, avaliar, capturar, fechar, glbSegurado };
  }

  const estado = `(document.querySelector('[data-robo-pagamento]')?.dataset.estado ?? null)`;
  // Título visível: caixa dentro da tela, opaco e não coberto (elementFromPoint no centro).
  const titulo = `(() => {
    const h = document.querySelector('#robo-titulo');
    if (!h) return { visivel: false };
    const r = h.getBoundingClientRect();
    const st = getComputedStyle(h);
    const x = r.left + Math.min(r.width / 2, 40), y = r.top + r.height / 2;
    const topo = document.elementFromPoint(x, y);
    const visivel = r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && st.visibility !== 'hidden'
      && Number(st.opacity) > 0.9 && !!topo && (topo === h || h.contains(topo));
    return { visivel, texto: h.textContent.trim(), caixa: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] };
  })()`;
  const rolagemHorizontal = `(() => { const d = document.documentElement; return { scrollWidth: d.scrollWidth, clientWidth: d.clientWidth, ok: d.scrollWidth <= d.clientWidth }; })()`;
  // Caixas que a inspeção de pixels ignora: linhas de texto, cabeçalho e dica de rolagem.
  const caixasTexto = `[...document.querySelectorAll('.robo__texto > *, .topo, .robo__dica')].map((e) => e.getBoundingClientRect())
    .filter((r) => r.width && r.height).map((r) => [Math.floor(r.left), Math.floor(r.top), Math.ceil(r.width), Math.ceil(r.height)])`;
  const tresQuadros = 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))';
  const rolarPara = (p) => `(async () => {
    const s = document.querySelector('[data-robo-pagamento]');
    const palco = s.querySelector('.robo__palco');
    scrollTo({ top: s.offsetTop + ${p} * (s.offsetHeight - palco.offsetHeight), behavior: 'instant' });
    await ${tresQuadros};
    return Number(getComputedStyle(s).getPropertyValue('--p'));
  })()`;
  const esperar = async (pagina, expressao, ms) => {
    const fim = Date.now() + ms;
    let v;
    while (Date.now() < fim) {
      v = await pagina.avaliar(expressao);
      if (v) return v;
      await comPrazo(dormir(150), 1000, 'espera');
    }
    return v;
  };
  const pediu = (pedidos) => ({ glb: pedidos.some((u) => u.endsWith(GLB)), cena: pedidos.filter((u) => CHUNK.test(new URL(u).pathname)) });

  // ---------- caminho 3D ----------
  for (const [largura, altura] of TELAS) {
    const nome = `${largura}x${altura}`;
    const pag = await abrirPagina({ largura, altura });
    const inicio = Date.now();
    const pronto = (await esperar(pag, `${estado} === 'pronto' || ${estado} === 'estatico'`, PRAZO.pronto)) && (await pag.avaliar(estado)) === 'pronto';
    const r = { estado: await pag.avaliar(estado), pronto, tempoProntoMs: Date.now() - inicio };
    r.canvas = await pag.avaliar(`!!document.querySelector('[data-palco3d] canvas[aria-hidden="true"]') && document.querySelectorAll('[data-palco3d] canvas').length === 1`);
    r.noindex = await pag.avaliar(`document.querySelector('meta[name="robots"]')?.content ?? null`);
    r.titulo = await pag.avaliar(titulo);
    r.capturas = {};
    r.progresso = [];
    r.rolagemHorizontal = [];
    r.titulos = [];
    const pixels = {};
    for (const [p, rotulo] of [[0, 'p0'], [0.5, 'p05'], [1, 'p1']]) {
      await pag.avaliar(rolarPara(p));
      await pag.avaliar(tresQuadros);
      r.progresso.push(await pag.avaliar(`Number(getComputedStyle(document.querySelector('[data-robo-pagamento]')).getPropertyValue('--p'))`));
      r.rolagemHorizontal.push(await pag.avaliar(rolagemHorizontal));
      r.titulos.push((await pag.avaliar(titulo)).visivel);
      const excluir = await pag.avaliar(caixasTexto);
      const arq = await pag.capturar(join(capturas, `${largura}x${altura}-3d-${rotulo}.png`));
      r.capturas[rotulo] = arq;
      pixels[rotulo] = medirPixels(arq, excluir);
    }
    // Um quadro novo por mudança de p; parado, nenhum quadro (render sob demanda).
    await pag.avaliar(rolarPara(0.3));
    await pag.avaliar('window.__desenhos = 0');
    await pag.avaliar(rolarPara(0.7));
    await pag.avaliar(tresQuadros);
    r.chamadasDeDesenho = await pag.avaliar('window.__desenhos');
    await pag.avaliar('window.__desenhos = 0');
    await comPrazo(dormir(600), 2000, 'espera parada');
    r.desenhosParado = await pag.avaliar('window.__desenhos');
    r.pedidos = pediu(pag.pedidos);
    r.erros = [...pag.erros];
    r.excecoes = [...pag.excecoes];
    r.avisos = [...pag.avisos];
    // Perda de contexto: a página descarta a cena e fica no palco estático, sem exceção.
    const antes = pag.excecoes.length + pag.erros.length;
    await pag.avaliar(`document.querySelector('[data-palco3d] canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()`);
    r.contextoPerdido = {
      estado: await esperar(pag, `${estado} === 'estatico' && ${estado}`, 5000),
      canvas: await pag.avaliar(`!!document.querySelector('[data-palco3d] canvas')`),
      novosErros: [...pag.erros, ...pag.excecoes].slice(antes),
      titulo: (await pag.avaliar(titulo)).visivel,
      bitmaps: await pag.avaliar(BITMAPS),
    };
    resumo.telas[nome] = r;
    resumo.inspecaoVisual[nome] = {
      automatica: {
        pixels,
        regra: `fora do texto e do cabeçalho: robô >= ${MINIMO.robo} dos pixels e âmbar aceso >= ${MINIMO.ambar} em cada captura`,
        ok: Object.values(pixels).every((m) => m.robo >= MINIMO.robo && m.ambar >= MINIMO.ambar),
      },
    };
    exigir(r.pronto, `${nome}: o estado "pronto" não chegou (${r.estado})`);
    exigir(r.canvas, `${nome}: canvas ausente ou duplicado`);
    exigir(r.noindex === 'noindex', `${nome}: sem meta robots noindex`);
    exigir(r.titulo.visivel && r.titulos.every(Boolean), `${nome}: título não visível em algum ponto da rolagem (${r.titulos})`);
    exigir(r.rolagemHorizontal.every((m) => m.ok), `${nome}: rolagem horizontal (${r.rolagemHorizontal.map((m) => `${m.scrollWidth}>${m.clientWidth}`)})`);
    exigir(r.pedidos.glb, `${nome}: GLB não foi pedido`);
    exigir(r.pedidos.cena.length > 0, `${nome}: chunk da cena não foi pedido`);
    exigir(r.erros.length === 0 && r.excecoes.length === 0, `${nome}: erros no console (${[...r.erros, ...r.excecoes].join(' | ')})`);
    exigir(Math.abs(r.progresso[0]) < 0.01 && Math.abs(r.progresso[1] - 0.5) < 0.02 && r.progresso[2] > 0.99, `${nome}: progresso fora do esperado (${r.progresso})`);
    exigir(r.chamadasDeDesenho > 0, `${nome}: nenhum quadro depois de rolar`);
    exigir(r.desenhosParado === 0, `${nome}: desenhou ${r.desenhosParado} vezes parado`);
    exigir(resumo.inspecaoVisual[nome].automatica.ok, `${nome}: captura sem robô ou sem âmbar aceso (${JSON.stringify(pixels)})`);
    exigir(r.contextoPerdido.estado === 'estatico' && !r.contextoPerdido.canvas && r.contextoPerdido.titulo, `${nome}: perda de contexto não levou ao estático`);
    exigir(r.contextoPerdido.novosErros.length === 0, `${nome}: erros na perda de contexto (${r.contextoPerdido.novosErros.join(' | ')})`);
    exigirBitmaps(r.contextoPerdido.bitmaps, `${nome} perda de contexto`);
    await pag.fechar();
  }

  // ---------- descartar(): cada ImageBitmap do modelo fechado uma vez, nada desenhado depois ----------
  // A página chama descartar() quando passa ao estático; aqui, pela troca para movimento reduzido.
  const paraReduzido = (pag) => cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, pag.s);
  {
    const pag = await abrirPagina({ largura: 1440, altura: 900 });
    const pronto = (await esperar(pag, `${estado} === 'pronto' || ${estado} === 'estatico'`, PRAZO.pronto)) && (await pag.avaliar(estado)) === 'pronto';
    const r = { pronto, bitmapsAntes: await pag.avaliar(BITMAPS) };
    await pag.avaliar('window.__desenhos = 0');
    await paraReduzido(pag);
    r.estado = await esperar(pag, `${estado} === 'estatico' && ${estado}`, 5000);
    await comPrazo(dormir(800), 2000, 'espera depois do descarte');
    r.bitmaps = await pag.avaliar(BITMAPS);
    r.desenhosDepois = await pag.avaliar('window.__desenhos');
    r.canvas = await pag.avaliar(`!!document.querySelector('[data-palco3d] canvas')`);
    r.erros = [...pag.erros, ...pag.excecoes];
    resumo.descarte.depoisDoPronto = r;
    exigir(r.pronto && r.estado === 'estatico' && !r.canvas, `descarte depois do pronto: não ficou estático (${r.estado})`);
    exigir(r.bitmapsAntes.criados >= glb.texturas.length && r.bitmapsAntes.abertos === r.bitmapsAntes.criados, `descarte depois do pronto: bitmaps antes do descarte ${JSON.stringify(r.bitmapsAntes)}`);
    exigirBitmaps(r.bitmaps, 'descarte depois do pronto');
    exigir(r.desenhosDepois === 0, `descarte depois do pronto: ${r.desenhosDepois} chamadas de desenho depois de descartar()`);
    exigir(r.erros.length === 0, `descarte depois do pronto: erros (${r.erros.join(' | ')})`);
    await pag.fechar();
  }
  {
    // O GLB fica preso na rede; descartar() acontece antes de ele chegar; depois o pedido é solto.
    const pag = await abrirPagina({ largura: 1440, altura: 900, segurarGlb: true });
    const { requestId } = await pag.glbSegurado;
    const r = { estadoComGlbPreso: await pag.avaliar(estado), canvasAntes: await pag.avaliar(`!!document.querySelector('[data-palco3d] canvas')`) };
    await paraReduzido(pag);
    r.estado = await esperar(pag, `${estado} === 'estatico' && ${estado}`, 5000);
    await pag.avaliar('window.__desenhos = 0');
    r.bitmapsAntesDoGlb = await pag.avaliar(BITMAPS);
    await cdp('Fetch.continueRequest', { requestId }, pag.s);
    // Espera o modelo atrasado ser lido (um bitmap por textura) e liberado (todos fechados).
    await esperar(pag, `(() => { const b = ${BITMAPS}; return b.criados >= ${glb.texturas.length} && b.abertos === 0; })()`, 20000);
    await comPrazo(dormir(1000), 3000, 'espera depois do GLB atrasado');
    r.bitmaps = await pag.avaliar(BITMAPS);
    r.desenhosDepois = await pag.avaliar('window.__desenhos');
    r.canvas = await pag.avaliar(`!!document.querySelector('[data-palco3d] canvas')`);
    r.glbPedido = pag.pedidos.some((u) => u.endsWith(GLB));
    r.erros = [...pag.erros, ...pag.excecoes];
    resumo.descarte.duranteCarga = r;
    exigir(r.estadoComGlbPreso === 'carregando' && r.canvasAntes, `descarte durante a carga: a cena não estava esperando o GLB (${r.estadoComGlbPreso})`);
    exigir(r.estado === 'estatico' && !r.canvas, `descarte durante a carga: não ficou estático (${r.estado})`);
    exigir(r.bitmapsAntesDoGlb.criados === 0, `descarte durante a carga: bitmaps antes do GLB ${JSON.stringify(r.bitmapsAntesDoGlb)}`);
    exigirBitmaps(r.bitmaps, 'descarte durante a carga (modelo atrasado)');
    exigir(r.desenhosDepois === 0, `descarte durante a carga: ${r.desenhosDepois} chamadas de desenho depois que o GLB chegou`);
    exigir(r.glbPedido && r.erros.length === 0, `descarte durante a carga: GLB não pedido ou erros (${r.erros.join(' | ')})`);
    await pag.fechar();
  }

  // ---------- caminhos estáticos: nada de cena, robô ausente nos pixels ----------
  for (const [largura, altura] of TELAS) {
    const nome = `${largura}x${altura}`;
    for (const [chave, opcoes] of [['reduzido', { reduzido: true }], ['semJs', { semJs: true }]]) {
      const pag = await abrirPagina({ largura, altura, ...opcoes });
      await comPrazo(dormir(2500), 5000, 'espera estática'); // sem JS não há timers na página: a espera fica no Node
      const r = {
        estado: await pag.avaliar(estado),
        canvas: await pag.avaliar(`!!document.querySelector('[data-palco3d] canvas')`),
        titulo: await pag.avaliar(titulo),
        rolagemHorizontal: await pag.avaliar(rolagemHorizontal),
        pedidos: pediu(pag.pedidos),
      };
      const excluir = await pag.avaliar(caixasTexto);
      r.captura = await pag.capturar(join(capturas, `${largura}x${altura}-${chave}.png`));
      r.pixels = medirPixels(r.captura, excluir);
      r.erros = [...pag.erros, ...pag.excecoes];
      resumo[chave][nome] = r;
      exigir(r.estado === 'estatico' && !r.canvas, `${nome} ${chave}: não ficou estático (${r.estado})`);
      exigir(!r.pedidos.glb && r.pedidos.cena.length === 0, `${nome} ${chave}: pediu GLB ou chunk da cena`);
      exigir(r.titulo.visivel, `${nome} ${chave}: título não visível`);
      exigir(r.rolagemHorizontal.ok, `${nome} ${chave}: rolagem horizontal`);
      exigir(r.pixels.robo < 0.005, `${nome} ${chave}: o palco estático não está vazio (${r.pixels.robo})`);
      exigir(r.erros.length === 0, `${nome} ${chave}: erros no console (${r.erros.join(' | ')})`);
      await pag.fechar();
    }
  }

  // ---------- GLB bloqueado: cai no estático, sem exceção nem canvas sobrando ----------
  for (const [largura, altura] of TELAS) {
    const nome = `${largura}x${altura}`;
    const pag = await abrirPagina({ largura, altura, bloquearGlb: true });
    await esperar(pag, `${estado} === 'estatico' || ${estado} === 'pronto'`, PRAZO.pronto);
    const r = {
      estado: await pag.avaliar(estado),
      canvas: await pag.avaliar(`!!document.querySelector('[data-palco3d] canvas')`),
      titulo: await pag.avaliar(titulo),
      rolagemHorizontal: await pag.avaliar(rolagemHorizontal),
      excecoes: [...pag.excecoes],
      avisos: [...pag.avisos],
    };
    r.captura = await pag.capturar(join(capturas, `${largura}x${altura}-glb-bloqueado.png`));
    resumo.glbBloqueado[nome] = r;
    exigir(r.estado === 'estatico' && !r.canvas, `${nome} GLB bloqueado: não caiu no estático (${r.estado})`);
    exigir(r.titulo.visivel, `${nome} GLB bloqueado: título não visível`);
    exigir(r.rolagemHorizontal.ok, `${nome} GLB bloqueado: rolagem horizontal`);
    exigir(r.excecoes.length === 0, `${nome} GLB bloqueado: exceções (${r.excecoes.join(' | ')})`);
    await pag.fechar();
  }
}

try {
  await comPrazo(principal(), PRAZO.total + 5000, 'verificação inteira');
} catch (e) {
  falhas.push(`erro na verificação: ${e?.stack ?? e}`);
} finally {
  try { await limpar(); } catch (e) { falhas.push(`erro na limpeza: ${e?.message ?? e}`); }
}

resumo.falhas = falhas;
resumo.ok = falhas.length === 0;
// Escreve tudo antes de sair: o processo termina mesmo que algum recurso tenha ficado preso.
process.stdout.write(`${JSON.stringify(resumo, null, 2)}\n`, () => process.exit(resumo.ok ? 0 : 1));
