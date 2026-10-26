#!/usr/bin/env node
// Verificação do robô 3D do módulo Pagamento em Dia (/teste-3d/robo-pagamento/), no estilo de
// check-overflow: servidor estático próprio de dist/ e Chrome headless com perfil temporário (criado e
// apagado aqui; nunca o perfil do usuário), falando DevTools Protocol direto. WebGL por SwiftShader.
// Cobre, a 1440x900 e 375x812: caminho 3D (sem erros no console, GLB e chunk da cena pedidos, estado
// "pronto", canvas, título visível, capturas em p = 0, 0,5 e 1, chamadas de desenho por quadro e render
// só sob demanda); caminhos estáticos (movimento reduzido e sem JavaScript: nada de GLB nem chunk) e GLB
// bloqueado (cai no estático sem exceção). Lê o GLB de dist/ para bytes, triângulos e texturas.
// Capturas vão para a pasta temporária do sistema; nada é escrito no repositório.
// Pré-requisito: "npm run build". Uso: node scripts/check-robo-pagamento3d.mjs
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { dist } from './lib/navegador.mjs';

const PAGINA = '/teste-3d/robo-pagamento/';
const GLB = '/media/3d/robo-pagamento.glb';
const CHUNK = /\/_astro\/robo-pagamento3d\.[\w-]+\.js$/;
const TELAS = [[1440, 900], [375, 812]];
const ORCAMENTO = { bytes: 3 * 1024 * 1024, triangulos: 66000, textura: 2048 };

if (!existsSync(join(dist, 'teste-3d/robo-pagamento/index.html'))) {
  console.error('dist/teste-3d/robo-pagamento/ não existe. Rode "npm run build" antes.');
  process.exit(1);
}

const falhas = [];
const exigir = (ok, msg) => { if (!ok) falhas.push(msg); return ok; };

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
const glb = lerGlb(join(dist, GLB));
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

// ---------- Chrome headless com perfil temporário e WebGL por SwiftShader ----------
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
const perfil = mkdtempSync(join(tmpdir(), 'rov-robo-pagamento-perfil-'));
const capturas = mkdtempSync(join(tmpdir(), 'rov-robo-pagamento-capturas-'));
const proc = spawn(
  chrome,
  ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader', '--ignore-gpu-blocklist', 'about:blank'],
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

// Conta chamadas de desenho do WebGL2 (instalado antes do script da página).
const CONTADOR = `(() => {
  window.__desenhos = 0;
  const p = WebGL2RenderingContext.prototype;
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
    const f = p[n];
    if (f) p[n] = function (...a) { window.__desenhos++; return f.apply(this, a); };
  }
})();`;

const resumo = { pagina: PAGINA, chrome, capturas, glb, telas: {}, reduzido: {}, semJs: {}, glbBloqueado: {} };

try {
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
  // Toda chamada tem prazo: uma página travada falha a verificação em vez de pendurá-la.
  const cdp = (method, params = {}, sessionId) =>
    new Promise((ok, erro) => {
      const id = ++seq;
      const t = setTimeout(() => { pendentes.delete(id); erro(new Error(`tempo esgotado: ${method}`)); }, 45000);
      pendentes.set(id, { ok: (v) => { clearTimeout(t); ok(v); }, erro: (e) => { clearTimeout(t); erro(e); } });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));

  /** Abre uma aba nova (estado limpo) com a página e devolve o que ela pediu e registrou. */
  async function abrirPagina({ largura, altura, reduzido = false, semJs = false, bloquearGlb = false }) {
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
    await cdp('Emulation.setScrollbarsHidden', { hidden: true }, s);
    await cdp('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: largura < 768 }, s);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduzido ? 'reduce' : 'no-preference' }] }, s);
    if (semJs) await cdp('Emulation.setScriptExecutionDisabled', { value: true }, s);
    await cdp('Network.setBlockedURLs', { urls: bloquearGlb ? [`*${GLB}`, '*.mp4'] : ['*.mp4'] }, s);
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: CONTADOR }, s);
    const carregou = new Promise((ok) => {
      const f = (msg) => { if (msg.sessionId === s && msg.method === 'Page.loadEventFired') { ouvintes.delete(f); ok(); } };
      ouvintes.add(f);
    });
    await cdp('Page.navigate', { url: base + PAGINA }, s);
    await carregou;
    const avaliar = async (expressao) => {
      const { result, exceptionDetails } = await cdp('Runtime.evaluate', { expression: expressao, awaitPromise: true, returnByValue: true }, s);
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    const fechar = async () => { ouvintes.delete(ouvinte); await cdp('Target.closeTarget', { targetId }); };
    return { s, pedidos, erros, avisos, excecoes, avaliar, fechar };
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
  const doisQuadros = 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))';
  const rolarPara = (p) => `(async () => {
    const s = document.querySelector('[data-robo-pagamento]');
    const palco = s.querySelector('.robo__palco');
    scrollTo({ top: s.offsetTop + ${p} * (s.offsetHeight - palco.offsetHeight), behavior: 'instant' });
    await ${doisQuadros};
    return Number(getComputedStyle(s).getPropertyValue('--p'));
  })()`;
  const esperar = async (pagina, expressao, ms = 30000) => {
    const fim = Date.now() + ms;
    let v;
    while (Date.now() < fim) {
      v = await pagina.avaliar(expressao);
      if (v) return v;
      await dormir(150);
    }
    return v;
  };
  const pediu = (pedidos) => ({ glb: pedidos.some((u) => u.endsWith(GLB)), cena: pedidos.filter((u) => CHUNK.test(new URL(u).pathname)) });

  // ---------- caminho 3D ----------
  for (const [largura, altura] of TELAS) {
    const nome = `${largura}x${altura}`;
    const pag = await abrirPagina({ largura, altura });
    const inicio = Date.now();
    const pronto = (await esperar(pag, `${estado} === 'pronto' || ${estado} === 'estatico'`)) && (await pag.avaliar(estado)) === 'pronto';
    const tempoProntoMs = Date.now() - inicio;
    const r = { estado: await pag.avaliar(estado), pronto, tempoProntoMs };
    r.canvas = await pag.avaliar(`!!document.querySelector('[data-palco3d] canvas[aria-hidden="true"]') && document.querySelectorAll('[data-palco3d] canvas').length === 1`);
    r.noindex = await pag.avaliar(`document.querySelector('meta[name="robots"]')?.content ?? null`);
    r.titulo = await pag.avaliar(titulo);
    r.capturas = [];
    r.progresso = [];
    for (const [p, rotulo] of [[0, 'p0'], [0.5, 'p05'], [1, 'p1']]) {
      await pag.avaliar(rolarPara(p));
      await pag.avaliar(doisQuadros);
      r.progresso.push(await pag.avaliar(`Number(getComputedStyle(document.querySelector('[data-robo-pagamento]')).getPropertyValue('--p'))`));
      const { data } = await cdp('Page.captureScreenshot', { format: 'png' }, pag.s);
      const arq = join(capturas, `${largura}-3d-${rotulo}.png`);
      writeFileSync(arq, Buffer.from(data, 'base64'));
      r.capturas.push(arq);
    }
    // Um quadro novo por mudança de p; parado, nenhum quadro (render sob demanda).
    await pag.avaliar(rolarPara(0.3));
    await pag.avaliar('window.__desenhos = 0');
    await pag.avaliar(rolarPara(0.7));
    await pag.avaliar(doisQuadros);
    r.chamadasDeDesenho = await pag.avaliar('window.__desenhos');
    await pag.avaliar('window.__desenhos = 0');
    await dormir(600);
    r.desenhosParado = await pag.avaliar('window.__desenhos');
    r.tituloNoFim = await pag.avaliar(titulo);
    r.pedidos = pediu(pag.pedidos);
    r.erros = pag.erros;
    r.excecoes = pag.excecoes;
    r.avisos = pag.avisos;
    resumo.telas[nome] = r;
    exigir(r.pronto, `${nome}: o estado "pronto" não chegou (${r.estado})`);
    exigir(r.canvas, `${nome}: canvas ausente ou duplicado`);
    exigir(r.noindex === 'noindex', `${nome}: sem meta robots noindex`);
    exigir(r.titulo.visivel, `${nome}: título não visível`);
    exigir(r.pedidos.glb, `${nome}: GLB não foi pedido`);
    exigir(r.pedidos.cena.length > 0, `${nome}: chunk da cena não foi pedido`);
    exigir(r.erros.length === 0 && r.excecoes.length === 0, `${nome}: erros no console (${[...r.erros, ...r.excecoes].join(' | ')})`);
    exigir(Math.abs(r.progresso[0]) < 0.01 && Math.abs(r.progresso[1] - 0.5) < 0.02 && r.progresso[2] > 0.99, `${nome}: progresso fora do esperado (${r.progresso})`);
    exigir(r.chamadasDeDesenho > 0, `${nome}: nenhum quadro depois de rolar`);
    exigir(r.desenhosParado === 0, `${nome}: desenhou ${r.desenhosParado} vezes parado`);
    // Perda de contexto: a página descarta a cena e fica no palco estático, sem exceção.
    const antes = pag.excecoes.length + pag.erros.length;
    await pag.avaliar(`document.querySelector('[data-palco3d] canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()`);
    r.contextoPerdido = { estado: await esperar(pag, `${estado} === 'estatico' && ${estado}`, 5000), canvas: await pag.avaliar(`!!document.querySelector('[data-palco3d] canvas')`), novosErros: [...pag.erros, ...pag.excecoes].slice(antes), titulo: (await pag.avaliar(titulo)).visivel };
    exigir(r.contextoPerdido.estado === 'estatico' && !r.contextoPerdido.canvas && r.contextoPerdido.titulo, `${nome}: perda de contexto não levou ao estático`);
    exigir(r.contextoPerdido.novosErros.length === 0, `${nome}: erros na perda de contexto (${r.contextoPerdido.novosErros.join(' | ')})`);
    await pag.fechar();
  }

  // ---------- caminhos estáticos ----------
  for (const [largura, altura] of TELAS) {
    const nome = `${largura}x${altura}`;
    for (const [chave, opcoes] of [['reduzido', { reduzido: true }], ['semJs', { semJs: true }]]) {
      const pag = await abrirPagina({ largura, altura, ...opcoes });
      await dormir(2500); // sem JS não há timers na página: a espera fica no Node
      const r = { estado: await pag.avaliar(estado), canvas: await pag.avaliar(`!!document.querySelector('[data-palco3d] canvas')`), titulo: await pag.avaliar(titulo), pedidos: pediu(pag.pedidos) };
      const { data } = await cdp('Page.captureScreenshot', { format: 'png' }, pag.s);
      r.captura = join(capturas, `${largura}-${chave}.png`);
      writeFileSync(r.captura, Buffer.from(data, 'base64'));
      r.erros = [...pag.erros, ...pag.excecoes];
      resumo[chave][nome] = r;
      exigir(r.estado === 'estatico' && !r.canvas, `${nome} ${chave}: não ficou estático (${r.estado})`);
      exigir(!r.pedidos.glb && r.pedidos.cena.length === 0, `${nome} ${chave}: pediu GLB ou chunk da cena`);
      exigir(r.titulo.visivel, `${nome} ${chave}: título não visível`);
      exigir(r.erros.length === 0, `${nome} ${chave}: erros no console (${r.erros.join(' | ')})`);
      await pag.fechar();
    }
  }

  // ---------- GLB bloqueado: cai no estático, sem exceção nem canvas sobrando ----------
  {
    const pag = await abrirPagina({ largura: 1440, altura: 900, bloquearGlb: true });
    await esperar(pag, `${estado} === 'estatico' || ${estado} === 'pronto'`);
    const r = { estado: await pag.avaliar(estado), canvas: await pag.avaliar(`!!document.querySelector('[data-palco3d] canvas')`), titulo: await pag.avaliar(titulo), excecoes: pag.excecoes, avisos: pag.avisos };
    const { data } = await cdp('Page.captureScreenshot', { format: 'png' }, pag.s);
    r.captura = join(capturas, '1440-glb-bloqueado.png');
    writeFileSync(r.captura, Buffer.from(data, 'base64'));
    resumo.glbBloqueado = r;
    exigir(r.estado === 'estatico' && !r.canvas, `GLB bloqueado: não caiu no estático (${r.estado})`);
    exigir(r.titulo.visivel, 'GLB bloqueado: título não visível');
    exigir(r.excecoes.length === 0, `GLB bloqueado: exceções (${r.excecoes.join(' | ')})`);
    await pag.fechar();
  }
} catch (e) {
  falhas.push(`erro na verificação: ${e?.stack ?? e}`);
} finally {
  await limpar();
}

resumo.falhas = falhas;
resumo.ok = falhas.length === 0;
console.log(JSON.stringify(resumo, null, 2));
if (!resumo.ok) process.exitCode = 1;
