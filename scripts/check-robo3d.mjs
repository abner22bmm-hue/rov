#!/usr/bin/env node
// Confere a página de teste do robô 3D (/teste-3d/robo/) no build estático, sem dependências:
// servidor próprio de dist/ e Chrome headless com perfil temporário (criado e apagado aqui, nunca o
// perfil do usuário), WebGL por SwiftShader, falando DevTools Protocol direto por WebSocket.
// - 1440x900 e 375x812: sem erros no console, GLB e chunk da cena pedidos, data-robo="pronto",
//   canvas presente, título visível; capturas em p = 0, 0,5 e 1 (e de volta a 0) na pasta temporária.
// - Movimento reduzido, JavaScript desligado e GLB com erro 404: GLB e chunk nunca pedidos (ou, no
//   404, palco estático de volta), título visível, sem canvas e sem erros de script.
// - Orçamento do GLB: até 3 MB (3.145.728 bytes), cerca de 60 mil triângulos (teto 66 mil) e
//   texturas até 2048 px; noindex na página.
// Pré-requisito: "npm run build". Uso: node scripts/check-robo3d.mjs. Nada é escrito no repositório.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { dist } from './lib/navegador.mjs';

const PAGINA = '/teste-3d/robo/';
const GLB = '/media/3d/robo-atendimento.glb';
const CHUNK = /\/_astro\/robo3d\.[\w-]+\.js$/;
const LIMITES = { bytes: 3 * 1024 * 1024, triangulos: 66000, textura: 2048 };
const TELAS = [
  { largura: 1440, altura: 900 },
  { largura: 375, altura: 812 },
];

if (!existsSync(join(dist, PAGINA, 'index.html'))) {
  console.error(`dist${PAGINA}index.html não existe. Rode "npm run build" antes.`);
  process.exit(1);
}

// ---------- GLB: bytes, triângulos e texturas lidos do próprio arquivo ----------
function medirGlb(arquivo) {
  const b = readFileSync(arquivo);
  if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('GLB inválido');
  const tamJson = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + tamJson).toString('utf8'));
  const iniBin = 20 + tamJson + 8;
  let triangulos = 0;
  for (const no of j.nodes ?? []) {
    if (no.mesh === undefined) continue;
    for (const prim of j.meshes[no.mesh].primitives) {
      if ((prim.mode ?? 4) !== 4) continue;
      const acc = j.accessors[prim.indices ?? prim.attributes.POSITION];
      triangulos += acc.count / 3;
    }
  }
  const binario = (j.buffers ?? []).findIndex((x) => !x.uri && !x.extensions?.EXT_meshopt_compression?.fallback);
  const texturas = (j.images ?? []).map((img) => {
    const bv = j.bufferViews[img.bufferView];
    const d = bv && bv.buffer === binario ? b.subarray(iniBin + (bv.byteOffset ?? 0), iniBin + (bv.byteOffset ?? 0) + bv.byteLength) : null;
    let largura = null, altura = null;
    if (d && d.toString('latin1', 0, 4) === 'RIFF' && d.toString('latin1', 8, 12) === 'WEBP') {
      const tipo = d.toString('latin1', 12, 16);
      if (tipo === 'VP8 ') { largura = d.readUInt16LE(26) & 0x3fff; altura = d.readUInt16LE(28) & 0x3fff; }
      else if (tipo === 'VP8L') { const v = d.readUInt32LE(21); largura = (v & 0x3fff) + 1; altura = ((v >> 14) & 0x3fff) + 1; }
      else if (tipo === 'VP8X') { largura = d.readUIntLE(24, 3) + 1; altura = d.readUIntLE(27, 3) + 1; }
    } else if (d && d.readUInt32BE(0) === 0x89504e47) { largura = d.readUInt32BE(16); altura = d.readUInt32BE(20); }
    return { nome: img.name ?? null, tipo: img.mimeType, largura, altura, bytes: bv?.byteLength ?? null };
  });
  const material = j.materials?.[0] ?? {};
  return {
    bytes: statSync(arquivo).size,
    triangulos,
    texturas,
    emissivo: { textura: material.emissiveTexture !== undefined, fator: material.emissiveFactor ?? null },
    extensoes: j.extensionsUsed ?? [],
    ossos: j.skins?.[0]?.joints.length ?? 0,
    animacoes: (j.animations ?? []).map((a) => a.name),
  };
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
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': tipos[extname(arquivo)] ?? 'application/octet-stream' });
  res.end(readFileSync(arquivo));
});
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${servidor.address().port}`;

// ---------- Chrome headless com perfil temporário e WebGL por software ----------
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
const perfil = mkdtempSync(join(tmpdir(), 'rov-robo3d-perfil-'));
const capturas = mkdtempSync(join(tmpdir(), 'rov-robo3d-capturas-'));
const proc = spawn(
  chrome,
  ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--mute-audio',
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', 'about:blank'],
  { stdio: 'ignore' },
);

let ws;
const limpar = async () => {
  try { ws?.close(); } catch {}
  proc.kill();
  servidor.close();
  await new Promise((ok) => setTimeout(ok, 500));
  try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
};

const resumo = { pagina: PAGINA, ok: false, glb: null, noindex: null, cenarios: [], capturas: [], falhas: [] };
const falhar = (msg) => resumo.falhas.push(msg);

try {
  resumo.glb = medirGlb(join(dist, GLB));
  if (resumo.glb.bytes > LIMITES.bytes) falhar(`GLB com ${resumo.glb.bytes} bytes (> ${LIMITES.bytes})`);
  if (resumo.glb.triangulos > LIMITES.triangulos) falhar(`GLB com ${resumo.glb.triangulos} triângulos (> ${LIMITES.triangulos})`);
  for (const t of resumo.glb.texturas) {
    if (!t.largura || Math.max(t.largura, t.altura) > LIMITES.textura) falhar(`textura ${t.nome}: ${t.largura}x${t.altura}`);
  }
  if (!resumo.glb.emissivo.textura) falhar('GLB sem emissiveTexture');
  const html = readFileSync(join(dist, PAGINA, 'index.html'), 'utf8');
  resumo.noindex = /<meta[^>]+name="robots"[^>]+content="[^"]*noindex/.test(html);
  if (!resumo.noindex) falhar('página sem meta robots noindex');
  if (/rel="modulepreload"[^>]*robo3d/.test(html)) falhar('HTML pré-carrega o chunk da cena');

  // O Chrome escreve a porta em DevToolsActivePort; o arquivo pode existir ainda travado ou vazio.
  const arqPorta = join(perfil, 'DevToolsActivePort');
  let porta, caminhoWs;
  for (let i = 0; i < 150 && !caminhoWs; i++) {
    await new Promise((ok) => setTimeout(ok, 100));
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
  const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

  /** Abre uma aba nova (registro de rede e console limpos) já configurada para o cenário. */
  async function cenario({ nome, largura, altura, movimentoReduzido = false, semJs = false, glb404 = false }) {
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
    const { sessionId: s } = await cdp('Target.attachToTarget', { targetId, flatten: true });
    const pedidos = [];
    const erros = [];
    let carregou = false;
    const ouvir = (msg) => {
      if (msg.sessionId !== s) return;
      const p = msg.params;
      if (msg.method === 'Network.requestWillBeSent') pedidos.push(new URL(p.request.url).pathname);
      else if (msg.method === 'Page.loadEventFired') carregou = true;
      else if (msg.method === 'Runtime.exceptionThrown') erros.push(`exceção: ${p.exceptionDetails.exception?.description ?? p.exceptionDetails.text}`);
      else if (msg.method === 'Runtime.consoleAPICalled' && (p.type === 'error' || p.type === 'assert'))
        erros.push(`console.${p.type}: ${p.args.map((a) => a.value ?? a.description).join(' ')}`);
      else if (msg.method === 'Log.entryAdded' && p.entry.level === 'error') {
        // No cenário do 404, o aviso de rede do próprio GLB é o esperado.
        if (!(glb404 && p.entry.source === 'network' && (p.entry.url ?? '').endsWith(GLB)))
          erros.push(`log ${p.entry.source}: ${p.entry.text} ${p.entry.url ?? ''}`.trim());
      } else if (msg.method === 'Fetch.requestPaused')
        cdp('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 404, body: '' }, s).catch(() => {});
    };
    ouvintes.add(ouvir);
    for (const m of ['Page.enable', 'Network.enable', 'Runtime.enable', 'Log.enable']) await cdp(m, {}, s);
    await cdp('Emulation.setScrollbarsHidden', { hidden: true }, s);
    await cdp('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: largura < 768 }, s);
    if (movimentoReduzido) await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, s);
    if (semJs) await cdp('Emulation.setScriptExecutionDisabled', { value: true }, s);
    if (glb404) await cdp('Fetch.enable', { patterns: [{ urlPattern: `*${GLB}*` }] }, s);
    await cdp('Page.navigate', { url: base + PAGINA }, s);
    for (let i = 0; i < 200 && !carregou; i++) await esperar(100);
    if (!carregou) throw new Error(`${nome}: a página não carregou`);
    const avaliar = async (expressao) => {
      const { result, exceptionDetails } = await cdp('Runtime.evaluate', { expression: expressao, awaitPromise: true, returnByValue: true }, s);
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    const fechar = async () => { ouvintes.delete(ouvir); await cdp('Target.closeTarget', { targetId }); };
    return { s, pedidos, erros, avaliar, fechar };
  }

  const estado = `(() => {
    const secao = document.querySelector('.robo');
    const h1 = document.querySelector('#robo-titulo');
    const r = h1?.getBoundingClientRect();
    const est = h1 && getComputedStyle(h1);
    const tela = document.querySelector('.robo__palco canvas');
    return {
      robo: secao?.dataset.robo ?? null,
      canvas: !!tela,
      canvasVisivel: !!tela && tela.getBoundingClientRect().height > 0 && getComputedStyle(tela.parentElement).display !== 'none',
      tituloVisivel: !!r && r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && est.visibility === 'visible' && est.opacity !== '0',
      titulo: h1?.textContent.trim() ?? null,
      chamadas: tela ? Number(tela.dataset.chamadas) : null,
      triangulosNaTela: tela ? Number(tela.dataset.triangulos) : null,
    };
  })()`;
  const quadros = 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))';

  // ---------- caminho 3D ----------
  for (const { largura, altura } of TELAS) {
    const nome = `3d ${largura}x${altura}`;
    const c = await cenario({ nome, largura, altura });
    let e = null;
    for (let i = 0; i < 600; i++) {
      e = await c.avaliar(estado);
      if (e.robo === 'pronto' || e.robo === 'falhou') break;
      await esperar(100);
    }
    const r = { nome, ...e, glbPedido: c.pedidos.includes(GLB), chunkPedido: c.pedidos.some((u) => CHUNK.test(u)), capturas: [] };
    if (e.robo !== 'pronto') falhar(`${nome}: data-robo="${e.robo}" (esperado "pronto")`);
    if (!e.canvas) falhar(`${nome}: sem canvas`);
    if (!r.glbPedido) falhar(`${nome}: GLB não foi pedido`);
    if (!r.chunkPedido) falhar(`${nome}: chunk da cena não foi pedido`);
    const fotos = {};
    for (const p of [0, 0.5, 1, 0]) {
      await c.avaliar(`(() => {
        const s = document.querySelector('.robo');
        const topo = s.getBoundingClientRect().top + scrollY;
        scrollTo(0, topo + ${p} * (s.offsetHeight - innerHeight));
      })()`);
      await c.avaliar(quadros);
      await esperar(150);
      await c.avaliar(quadros);
      const agora = await c.avaliar(estado);
      if (!agora.tituloVisivel) falhar(`${nome}: título fora da tela em p=${p}`);
      const { data } = await cdp('Page.captureScreenshot', { format: 'png' }, c.s);
      const volta = p === 0 && fotos[0] !== undefined;
      if (volta) {
        r.reversivel = fotos[0] === data;
        if (!r.reversivel) falhar(`${nome}: a cena em p=0 depois de voltar difere da inicial`);
        continue;
      }
      fotos[p] = data;
      const arquivo = join(capturas, `robo3d-${largura}x${altura}-p${String(p).replace('.', '')}.png`);
      writeFileSync(arquivo, Buffer.from(data, 'base64'));
      r.capturas.push({ p, arquivo, chamadas: agora.chamadas, triangulosNaTela: agora.triangulosNaTela });
      resumo.capturas.push(arquivo);
    }
    r.rolagemMudaCena = fotos[0] !== fotos[0.5] && fotos[0.5] !== fotos[1];
    if (!r.rolagemMudaCena) falhar(`${nome}: a rolagem não mudou a cena`);
    r.erros = c.erros;
    if (c.erros.length) falhar(`${nome}: ${c.erros.length} erro(s) no console`);
    resumo.cenarios.push(r);
    await c.fechar();
  }

  // ---------- caminhos estáticos ----------
  const estaticos = [];
  for (const { largura, altura } of TELAS) {
    estaticos.push({ nome: `movimento reduzido ${largura}x${altura}`, largura, altura, movimentoReduzido: true, esperado: 'estatico' });
    estaticos.push({ nome: `sem JavaScript ${largura}x${altura}`, largura, altura, semJs: true, esperado: 'estatico' });
  }
  estaticos.push({ nome: 'GLB 404 375x812', largura: 375, altura: 812, glb404: true, esperado: 'falhou' });
  for (const cfg of estaticos) {
    const c = await cenario(cfg);
    let e = null;
    for (let i = 0; i < 100; i++) {
      e = await c.avaliar(estado);
      if (!cfg.glb404 || e.robo === 'falhou') break;
      await esperar(100);
    }
    await esperar(cfg.glb404 ? 300 : 1500); // dá tempo para algum import tardio aparecer
    e = await c.avaliar(estado);
    const r = { nome: cfg.nome, ...e, glbPedido: c.pedidos.includes(GLB), chunkPedido: c.pedidos.some((u) => CHUNK.test(u)), erros: c.erros };
    if (e.robo !== cfg.esperado) falhar(`${cfg.nome}: data-robo="${e.robo}" (esperado "${cfg.esperado}")`);
    if (!e.tituloVisivel) falhar(`${cfg.nome}: título não visível`);
    if (e.canvas) falhar(`${cfg.nome}: canvas presente no palco estático`);
    if (!cfg.glb404 && r.glbPedido) falhar(`${cfg.nome}: GLB pedido`);
    if (!cfg.glb404 && r.chunkPedido) falhar(`${cfg.nome}: chunk da cena pedido`);
    if (c.erros.length) falhar(`${cfg.nome}: ${c.erros.length} erro(s) no console`);
    if (cfg.glb404 && !r.glbPedido) falhar(`${cfg.nome}: o GLB nem chegou a ser pedido`);
    resumo.cenarios.push(r);
    await c.fechar();
  }
} catch (e) {
  falhar(String(e?.stack ?? e));
} finally {
  await limpar();
}

resumo.ok = resumo.falhas.length === 0;
console.log(JSON.stringify(resumo, null, 2));
process.exitCode = resumo.ok ? 0 : 1;
