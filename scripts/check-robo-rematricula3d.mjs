#!/usr/bin/env node
// Verificação no navegador da página de teste /teste-3d/robo-rematricula/ (robô da Rematrícula em
// 3D guiado pela rolagem), a 1440x900 e 375x812, em Chrome headless com perfil temporário criado e
// apagado aqui (nunca o perfil do usuário), falando DevTools Protocol direto por WebSocket.
// Sem dependências. O Chrome sobe com SwiftShader (WebGL por software) para a cena rodar sem GPU;
// por isso o lançador é próprio (o de scripts/lib/navegador.mjs usa --disable-gpu sem SwiftShader).
// Cenários, em cada tamanho:
//  1. caminho 3D: sem erro no console nem exceção; o GLB e o chunk da cena são pedidos;
//     data-robo-rematricula chega a "pronto"; canvas presente; h1 visível; capturas em p 0, 0,5 e 1;
//     voltar de p 1 para p 0,5 redesenha o mesmo quadro (rolagem reversível); chamadas de desenho e
//     triângulos publicados pela cena no canvas;
//  2. caminhos estáticos: movimento reduzido emulado e JavaScript desligado nunca pedem o GLB nem o
//     chunk da cena (nem o Three.js), e o h1 aparece;
//  3. GLB bloqueado: a seção cai em "falhou" (palco estático) sem exceção e o h1 aparece.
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
import { dist } from './lib/navegador.mjs';

const PAGINA = '/teste-3d/robo-rematricula/';
const GLB = '/media/3d/robo-rematricula.glb';
const TELAS = [
  { largura: 1440, altura: 900 },
  { largura: 375, altura: 812 },
];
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
    return { arquivo, hash: createHash('sha1').update(bytes).digest('hex').slice(0, 12) };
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
    return {
      estado: secao.dataset.roboRematricula,
      p: secao.style.getPropertyValue('--p'),
      canvas: Boolean(tela),
      canvasAriaHidden: tela ? tela.getAttribute('aria-hidden') : null,
      chamadas: num(d.chamadas),
      triangulos: num(d.triangulos),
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
      for (const p of [0, 0.5, 1]) {
        await rolarPara(p);
        const e = await estado();
        const f = await foto(`${largura}-3d-p${String(p).replace('.', '')}`);
        r.capturas[`p${p}`] = f.arquivo;
        quadros[p] = { ...e, hash: f.hash };
        conferir(onde, e.canvas && e.canvasAriaHidden === 'true', `canvas ausente ou sem aria-hidden em p ${p}`);
        conferir(onde, Math.abs(Number(e.p) - p) < 0.002, `progresso ${e.p} em vez de ${p}`);
      }
      conferir(onde, h1Ok(quadros[0]), `h1 invisível ou coberto em p 0 (${JSON.stringify(quadros[0].h1)})`);
      // Rolagem reversível: de volta a p 0,5, o quadro é o mesmo da ida.
      await rolarPara(0.5);
      const volta = await foto(`${largura}-3d-p05-volta`);
      r.capturas['p0.5-volta'] = volta.arquivo;
      const reversivel = volta.hash === quadros[0.5].hash;
      conferir(onde, reversivel, 'o quadro em p 0,5 depois de voltar de p 1 difere do quadro da ida');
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
        p: Object.fromEntries(Object.entries(quadros).map(([k, v]) => [k, { p: v.p, hash: v.hash, h1: v.h1 }])),
        reversivel,
        erros: [...erros, ...errosDeRede],
      };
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
      conferir(onde, pedidos.glb.length === 0, `GLB pedido: ${pedidos.glb.join(', ')}`);
      conferir(onde, pedidos.cena.length === 0, `chunk da cena pedido: ${pedidos.cena.join(', ')}`);
      conferir(onde, !e.canvas, 'canvas presente no caminho estático');
      conferir(onde, e.estado === 'estatico', `data-robo-rematricula = ${e.estado}`);
      conferir(onde, h1Ok(e), `h1 invisível ou coberto (${JSON.stringify(e.h1)})`);
      conferir(onde, erros.length === 0 && errosDeRede.length === 0, `erros no console: ${[...erros, ...errosDeRede].join(' | ')}`);
      r[semJs ? 'semJs' : 'reduzido'] = { estado: e.estado, glbPedido: pedidos.glb.length, chunkCena: pedidos.cena.length, h1NaPrimeiraTela: primeiraTela, h1: e.h1, alturaSecao: e.alturaSecao, erros: [...erros, ...errosDeRede] };
      if (semJs) await c('Emulation.setScriptExecutionDisabled', { value: false });
      else await c('Emulation.setEmulatedMedia', { features: [] });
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
      // O bloqueio gera um erro de rede esperado; exceção ou console.error não.
      conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
      r.glbBloqueado = { estado: fim, h1: e.h1, errosDeRedeEsperados: errosDeRede.length, erros: [...erros] };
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
