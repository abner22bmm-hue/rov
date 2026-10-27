#!/usr/bin/env node
// Confere a página de teste do robô 3D (/teste-3d/robo/) no build estático, sem dependências:
// servidor próprio de dist/ e Chrome headless com perfil temporário (criado e apagado aqui, nunca o
// perfil do usuário), WebGL por SwiftShader, falando DevTools Protocol direto por WebSocket.
// - 1440x900, 768x1024 e 375x812: sem erros no console, GLB e chunk da cena pedidos,
//   data-robo="pronto", canvas presente, título visível; capturas em p = 0, 0,5 e 1 (e de volta a 0)
//   na pasta temporária, com medidas automáticas de cada uma (fração de pixels do robô, pixels âmbar
//   do visor e do peito, contraste do título sobre o que estiver atrás dele).
// - Movimento reduzido e JavaScript desligado: GLB e chunk nunca pedidos, título visível, sem canvas.
// - Falhas: GLB com 404, WebGL que não abre e contexto perdido depois do pronto: palco estático de
//   volta, canvas removido, título visível e nenhuma exceção sem tratamento.
// - Descarte: 3 ciclos de montar, carregar e descartar; a memória do renderizador (geometrias e
//   texturas) volta a zero e não sobra canvas.
// - Orçamento do GLB: até 3 MB (3.145.728 bytes), cerca de 60 mil triângulos (teto 66 mil) e
//   texturas até 2048 px; noindex na página.
// Pré-requisito: "npm run build". Uso: node scripts/check-robo3d.mjs [--notas arquivo.json]
// (--notas junta ao resumo, por tela, as anotações de quem abriu as capturas). Nada é escrito no
// repositório.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { dist } from './lib/navegador.mjs';

const PAGINA = '/teste-3d/robo/';
const GLB = '/media/3d/robo-atendimento.glb';
const CHUNK = /\/_astro\/robo3d\.[\w-]+\.js$/;
const LIMITES = { bytes: 3 * 1024 * 1024, triangulos: 66000, textura: 2048 };
// Mínimos das medidas automáticas de cada captura (uma tela preta ou sem robô cai aqui).
const VISUAL = { fracaoRobo: 0.02, pixelsAmbar: 60, contrasteTitulo: 4.5 };
const TELAS = [
  { largura: 1440, altura: 900 },
  { largura: 768, altura: 1024 },
  { largura: 375, altura: 812 },
];
const CICLOS = 3;

const args = process.argv.slice(2);
const iNotas = args.indexOf('--notas');
const notas = iNotas >= 0 ? JSON.parse(readFileSync(args[iNotas + 1], 'utf8')) : {};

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

const resumo = {
  pagina: PAGINA, ok: false, glb: null, noindex: null, cenarios: [], descarte: null,
  inspecaoVisual: {}, capturas: [], falhas: [],
};
const falhar = (msg) => resumo.falhas.push(msg);

// Sem WebGL: getContext devolve null para webgl/webgl2 antes de qualquer script da página.
const SEM_WEBGL = `(() => {
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (tipo, ...resto) {
    return /webgl/i.test(String(tipo)) ? null : original.call(this, tipo, ...resto);
  };
})();`;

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
  async function cenario({ nome, largura, altura, movimentoReduzido = false, semJs = false, glb404 = false, semWebgl = false }) {
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
    const { sessionId: s } = await cdp('Target.attachToTarget', { targetId, flatten: true });
    const pedidos = [];
    const excecoes = [];
    const consoleErros = [];
    let carregou = false;
    const ouvir = (msg) => {
      if (msg.sessionId !== s) return;
      const p = msg.params;
      if (msg.method === 'Network.requestWillBeSent') pedidos.push(new URL(p.request.url).pathname);
      else if (msg.method === 'Page.loadEventFired') carregou = true;
      else if (msg.method === 'Runtime.exceptionThrown') excecoes.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
      else if (msg.method === 'Runtime.consoleAPICalled' && (p.type === 'error' || p.type === 'assert'))
        consoleErros.push(`console.${p.type}: ${p.args.map((a) => a.value ?? a.description).join(' ')}`);
      else if (msg.method === 'Log.entryAdded' && p.entry.level === 'error') {
        // No cenário do 404, o aviso de rede do próprio GLB é o esperado.
        if (!(glb404 && p.entry.source === 'network' && (p.entry.url ?? '').endsWith(GLB)))
          consoleErros.push(`log ${p.entry.source}: ${p.entry.text} ${p.entry.url ?? ''}`.trim());
      } else if (msg.method === 'Fetch.requestPaused')
        cdp('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 404, body: '' }, s).catch(() => {});
    };
    ouvintes.add(ouvir);
    for (const m of ['Page.enable', 'Network.enable', 'Runtime.enable', 'Log.enable']) await cdp(m, {}, s);
    await cdp('Emulation.setScrollbarsHidden', { hidden: true }, s);
    await cdp('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: largura <= 768 }, s);
    if (movimentoReduzido) await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, s);
    if (semJs) await cdp('Emulation.setScriptExecutionDisabled', { value: true }, s);
    if (glb404) await cdp('Fetch.enable', { patterns: [{ urlPattern: `*${GLB}*` }] }, s);
    if (semWebgl) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: SEM_WEBGL }, s);
    await cdp('Page.navigate', { url: base + PAGINA }, s);
    for (let i = 0; i < 200 && !carregou; i++) await esperar(100);
    if (!carregou) throw new Error(`${nome}: a página não carregou`);
    const avaliar = async (expressao) => {
      const { result, exceptionDetails } = await cdp('Runtime.evaluate', { expression: expressao, awaitPromise: true, returnByValue: true }, s);
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    // Fontes carregadas antes de medir e fotografar (a troca de fonte mudaria as capturas).
    await avaliar('document.fonts.ready.then(() => true)');
    const fechar = async () => { ouvintes.delete(ouvir); await cdp('Target.closeTarget', { targetId }); };
    return { s, pedidos, excecoes, consoleErros, avaliar, fechar };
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
      canvasNaPagina: document.querySelectorAll('canvas').length,
      tituloVisivel: !!r && r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && est.visibility === 'visible' && est.opacity !== '0',
      titulo: h1?.textContent.trim() ?? null,
      chamadas: tela ? Number(tela.dataset.chamadas) : null,
      triangulosNaTela: tela ? Number(tela.dataset.triangulos) : null,
    };
  })()`;
  const quadros = 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))';
  const esperarEstado = async (c, aceitos, ms) => {
    let e = null;
    for (let i = 0; i < ms / 100; i++) {
      e = await c.avaliar(estado);
      if (aceitos.includes(e.robo)) break;
      await esperar(100);
    }
    return e;
  };
  const pedidosDe = (c) => ({ glbPedido: c.pedidos.includes(GLB), chunkPedido: c.pedidos.some((u) => CHUNK.test(u)) });

  // Aba de análise: lê os pixels de uma captura (PNG em base64) num canvas 2D.
  const { targetId: idAnalise } = await cdp('Target.createTarget', { url: 'about:blank' });
  const { sessionId: sAnalise } = await cdp('Target.attachToTarget', { targetId: idAnalise, flatten: true });
  const analisar = async (png, titulo) => {
    const { result, exceptionDetails } = await cdp('Runtime.evaluate', {
      expression: `(async () => {
        const img = new Image();
        img.src = 'data:image/png;base64,${png}';
        await img.decode();
        const c = new OffscreenCanvas(img.width, img.height);
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const { data, width } = ctx.getImageData(0, 0, img.width, img.height);
        const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
        const lum = (i) => 0.2126 * lin(data[i]) + 0.7152 * lin(data[i + 1]) + 0.0722 * lin(data[i + 2]);
        let robo = 0, ambar = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2];
          if (Math.max(Math.abs(r - 23), Math.abs(g - 20), Math.abs(b - 15)) > 28) robo++;
          if (r > 140 && r - b > 100 && g > b + 20 && g < r - 25) ambar++;
        }
        const t = ${JSON.stringify(titulo)};
        const fundo = [];
        for (let y = Math.max(0, Math.floor(t.y)); y < Math.min(img.height, Math.ceil(t.y + t.h)); y++)
          for (let x = Math.max(0, Math.floor(t.x)); x < Math.min(width, Math.ceil(t.x + t.w)); x++) fundo.push(lum((y * width + x) * 4));
        fundo.sort((a, b) => a - b);
        const claro = fundo[Math.floor(fundo.length * 0.95)] ?? 0;
        const papel = 0.2126 * lin(246) + 0.7152 * lin(241) + 0.0722 * lin(231);
        return {
          fracaoRobo: +(robo / (data.length / 4)).toFixed(4),
          pixelsAmbar: ambar,
          contrasteTitulo: +((papel + 0.05) / (claro + 0.05)).toFixed(2),
        };
      })()`,
      awaitPromise: true,
      returnByValue: true,
    }, sAnalise);
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };

  // ---------- caminho 3D ----------
  let chunkUrl = null;
  for (const { largura, altura } of TELAS) {
    const tela = `${largura}x${altura}`;
    const nome = `3d ${tela}`;
    const c = await cenario({ nome, largura, altura });
    const e = await esperarEstado(c, ['pronto', 'falhou'], 60000);
    const r = { nome, ...e, ...pedidosDe(c), capturas: [] };
    chunkUrl ??= c.pedidos.find((u) => CHUNK.test(u)) ?? null;
    if (e.robo !== 'pronto') falhar(`${nome}: data-robo="${e.robo}" (esperado "pronto")`);
    if (!e.canvas) falhar(`${nome}: sem canvas`);
    if (!r.glbPedido) falhar(`${nome}: GLB não foi pedido`);
    if (!r.chunkPedido) falhar(`${nome}: chunk da cena não foi pedido`);
    const cenas = {};
    const automatica = [];
    for (const [i, p] of [0, 0.5, 1, 0].entries()) {
      const volta = i === 3;
      await c.avaliar(`(() => {
        const s = document.querySelector('.robo');
        const topo = s.getBoundingClientRect().top + scrollY;
        scrollTo(0, topo + ${p} * (s.offsetHeight - innerHeight));
      })()`);
      await c.avaliar(quadros);
      await esperar(150);
      await c.avaliar(quadros);
      const agora = await c.avaliar(estado);
      if (!agora.tituloVisivel) falhar(`${nome}: título fora da tela em p=${p}${volta ? ' (volta)' : ''}`);
      const { data } = await cdp('Page.captureScreenshot', { format: 'png' }, c.s);

      // Cena sem o texto: o que sobra é o palco 3D (e o véu sob o texto). Serve às medidas e à
      // comparação da volta, que olha só a cena: o texto fixo (sticky) pode ser rasterizado com outra
      // suavização em frações de pixel depois de rolar, sem mudar o layout.
      const titulo = await c.avaliar(`(() => {
        const t = document.querySelector('#robo-titulo').getBoundingClientRect();
        for (const el of document.querySelectorAll('.robo__texto > *')) el.style.visibility = 'hidden';
        return { x: t.x, y: t.y, w: t.width, h: t.height };
      })()`);
      await c.avaliar(quadros);
      const { data: semTexto } = await cdp('Page.captureScreenshot', { format: 'png' }, c.s);
      await c.avaliar(`(() => { for (const el of document.querySelectorAll('.robo__texto > *')) el.style.visibility = ''; })()`);
      if (volta) {
        r.reversivel = cenas[0] === semTexto;
        if (!r.reversivel) falhar(`${nome}: a cena em p=0 depois de voltar difere da inicial`);
        continue;
      }
      cenas[p] = semTexto;
      const arquivo = join(capturas, `robo3d-${tela}-p${String(p).replace('.', '')}.png`);
      writeFileSync(arquivo, Buffer.from(data, 'base64'));
      const sha256 = createHash('sha256').update(Buffer.from(data, 'base64')).digest('hex');
      r.capturas.push({ p, arquivo, sha256, chamadas: agora.chamadas, triangulosNaTela: agora.triangulosNaTela });
      resumo.capturas.push(arquivo);

      const m = await analisar(semTexto, titulo);
      automatica.push({ p, ...m });
      if (m.fracaoRobo < VISUAL.fracaoRobo) falhar(`${nome}: p=${p} quase sem robô na tela (${m.fracaoRobo})`);
      if (m.pixelsAmbar < VISUAL.pixelsAmbar) falhar(`${nome}: p=${p} sem o brilho âmbar do visor e do peito (${m.pixelsAmbar} px)`);
      if (m.contrasteTitulo < VISUAL.contrasteTitulo) falhar(`${nome}: p=${p} contraste do título ${m.contrasteTitulo}:1`);
    }
    r.rolagemMudaCena = cenas[0] !== cenas[0.5] && cenas[0.5] !== cenas[1];
    if (!r.rolagemMudaCena) falhar(`${nome}: a rolagem não mudou a cena`);
    r.excecoes = c.excecoes;
    r.consoleErros = c.consoleErros;
    if (c.excecoes.length || c.consoleErros.length) falhar(`${nome}: ${c.excecoes.length + c.consoleErros.length} erro(s) no console`);
    resumo.inspecaoVisual[tela] = { automatica, manual: notas[tela] ?? null };
    resumo.cenarios.push(r);
    await c.fechar();
  }

  // ---------- caminhos estáticos ----------
  for (const { largura, altura } of [TELAS[0], TELAS[2]]) {
    for (const cfg of [
      { nome: `movimento reduzido ${largura}x${altura}`, movimentoReduzido: true },
      { nome: `sem JavaScript ${largura}x${altura}`, semJs: true },
    ]) {
      const c = await cenario({ ...cfg, largura, altura });
      await esperar(1500); // dá tempo para algum import tardio aparecer
      const e = await c.avaliar(estado);
      const r = { nome: cfg.nome, ...e, ...pedidosDe(c), excecoes: c.excecoes, consoleErros: c.consoleErros };
      if (e.robo !== 'estatico') falhar(`${cfg.nome}: data-robo="${e.robo}" (esperado "estatico")`);
      if (!e.tituloVisivel) falhar(`${cfg.nome}: título não visível`);
      if (e.canvasNaPagina) falhar(`${cfg.nome}: canvas presente no palco estático`);
      if (r.glbPedido) falhar(`${cfg.nome}: GLB pedido`);
      if (r.chunkPedido) falhar(`${cfg.nome}: chunk da cena pedido`);
      if (c.excecoes.length || c.consoleErros.length) falhar(`${cfg.nome}: erro(s) no console`);
      resumo.cenarios.push(r);
      await c.fechar();
    }
  }

  // ---------- falhas: GLB 404, WebGL que não abre, contexto perdido ----------
  const falhas = [
    { nome: 'GLB 404 375x812', largura: 375, altura: 812, glb404: true },
    { nome: 'WebGL não abre 375x812', largura: 375, altura: 812, semWebgl: true },
    { nome: 'contexto perdido 375x812', largura: 375, altura: 812, perderContexto: true },
  ];
  for (const cfg of falhas) {
    const c = await cenario(cfg);
    let antes = null;
    if (cfg.perderContexto) {
      antes = await esperarEstado(c, ['pronto', 'falhou'], 60000);
      if (antes.robo !== 'pronto') falhar(`${cfg.nome}: não chegou ao pronto antes de perder o contexto`);
      await c.avaliar(`document.querySelector('.robo__palco canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()`);
    }
    let e = await esperarEstado(c, ['falhou'], 20000);
    await esperar(300);
    e = await c.avaliar(estado);
    const r = { nome: cfg.nome, ...(antes ? { antes: antes.robo } : {}), ...e, ...pedidosDe(c), excecoes: c.excecoes, consoleErros: c.consoleErros };
    if (e.robo !== 'falhou') falhar(`${cfg.nome}: data-robo="${e.robo}" (esperado "falhou")`);
    if (!e.tituloVisivel) falhar(`${cfg.nome}: título não visível`);
    if (e.canvasNaPagina) falhar(`${cfg.nome}: canvas não foi removido`);
    if (c.excecoes.length) falhar(`${cfg.nome}: ${c.excecoes.length} exceção(ões) sem tratamento`);
    // O three.js avisa no console quando o WebGL não abre; nos outros casos o console fica limpo.
    if (!cfg.semWebgl && c.consoleErros.length) falhar(`${cfg.nome}: ${c.consoleErros.length} erro(s) no console`);
    if (cfg.glb404 && !r.glbPedido) falhar(`${cfg.nome}: o GLB nem chegou a ser pedido`);
    resumo.cenarios.push(r);
    await c.fechar();
  }

  // ---------- descarte: ciclos de montar, carregar e descartar ----------
  if (!chunkUrl) falhar('descarte: chunk da cena não identificado');
  else {
    // Com movimento reduzido a página não monta a cena; quem monta aqui é a conferência.
    const c = await cenario({ nome: 'descarte', largura: 800, altura: 600, movimentoReduzido: true });
    const ciclos = await c.avaliar(`(async () => {
      const { montarRobo } = await import(${JSON.stringify(chunkUrl)});
      const ciclos = [];
      for (let i = 1; i <= ${CICLOS}; i++) {
        const palco = document.createElement('div');
        palco.style.cssText = 'position:fixed;left:0;top:0;width:480px;height:480px';
        document.body.append(palco);
        const cena = montarRobo(palco);
        await cena.pronto;
        const carregado = { geometrias: cena.info.memory.geometries, texturas: cena.info.memory.textures, chamadas: cena.info.render.calls };
        cena.descartar();
        palco.remove();
        ciclos.push({ ciclo: i, carregado, depois: { geometrias: cena.info.memory.geometries, texturas: cena.info.memory.textures }, canvasRestantes: document.querySelectorAll('canvas').length });
      }
      return ciclos;
    })()`);
    resumo.descarte = { linhaDeBase: { geometrias: 0, texturas: 0 }, ciclos, excecoes: c.excecoes, consoleErros: c.consoleErros };
    for (const k of ciclos) {
      if (k.depois.geometrias !== 0 || k.depois.texturas !== 0) falhar(`descarte: ciclo ${k.ciclo} deixou ${k.depois.geometrias} geometria(s) e ${k.depois.texturas} textura(s)`);
      if (k.canvasRestantes) falhar(`descarte: ciclo ${k.ciclo} deixou ${k.canvasRestantes} canvas`);
    }
    if (ciclos.length !== CICLOS) falhar(`descarte: ${ciclos.length} ciclos de ${CICLOS}`);
    if (c.excecoes.length || c.consoleErros.length) falhar('descarte: erro(s) no console');
    await c.fechar();
  }
  await cdp('Target.closeTarget', { targetId: idAnalise });
} catch (e) {
  falhar(String(e?.stack ?? e));
} finally {
  await limpar();
}

resumo.ok = resumo.falhas.length === 0;
console.log(JSON.stringify(resumo, null, 2));
process.exitCode = resumo.ok ? 0 : 1;
