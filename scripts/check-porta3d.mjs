#!/usr/bin/env node
// Verificação no navegador da página de teste /teste-3d/ (porta 3D guiada pela rolagem), a
// 1440x900, 768x1024 e 375x812, em Chrome headless com perfil temporário criado e apagado aqui
// (nunca o perfil do usuário), falando DevTools Protocol direto por WebSocket. Sem dependências.
// O Chrome sobe com SwiftShader (WebGL por software) para a cena funcionar sem GPU; por isso o
// lançador é próprio (o de scripts/lib/navegador.mjs usa --disable-gpu sem SwiftShader), e o
// servidor estático de dist/ segue o de check-overflow.mjs.
// Cenários, em cada tela:
//  1. caminho 3D: sem erro no console nem exceção; o chunk da cena é pedido; porta3d--pronta e
//     canvas presentes; em p 0 o texto está aceso (opacidade > 0,9) e o h1 e os dois botões não
//     ficam sob o cabeçalho (elementFromPoint); em p 0,5 o texto está apagado; em p 1 volta;
//     o progresso chega a 1 no fim da seção;
//     usabilidade: caixa do cabeçalho sem sobrepor as caixas do texto em p 0 e p 1, corpo e
//     texto de apoio com 16 px ou mais, botões com 44x44 px ou mais;
//     desempenho (números do SwiftShader, não de aparelho): Performance.getMetrics ao carregar e
//     numa rolagem roteirizada pela seção, tarefas longas, LCP, CLS, tempo de quadro (p50/p95)
//     na rolagem e bytes transferidos (chunk da cena e página inteira);
//     imagem: as capturas em p 0, 0,2, 0,5 e 1 são decodificadas aqui (PNG com zlib, filtros
//     desfeitos à mão) e medidas na área do palco: luma média, fração de pixels âmbar e diferença
//     entre estados vizinhos. Estados vizinhos precisam diferir e o âmbar em p 0,5 precisa
//     passar o de p 0,2 (a porta abriu e a luz cresceu);
//     estatísticas da cena, se a cena publicar (data-chamadas, data-triangulos e
//     data-razao-pixels em [data-palco3d]): no resumo em p 0 e p 1; ausentes viram null;
//  2. caminhos estáticos: movimento reduzido emulado e JavaScript desligado não pedem o chunk
//     da cena, e o h1 e os botões aparecem (com as mesmas medidas de usabilidade);
//  3. teclado: Tab desde o topo; todo foco dentro da seção fica visível (opacidade 1), dentro
//     da janela e descoberto, também no meio da animação; "Pular animação" aparece com foco,
//     Enter leva o foco na hora ao título depois da seção (#porta3d-depois), mantém o hash e a
//     rolagem passa da seção;
//  4. perda de contexto, no meio da animação (p 0,5, texto apagado) e no fim (p 1, texto aceso):
//     WEBGL_lose_context.loseContext() no canvas troca a seção para porta3d--estatica sem erro no
//     console e sem a página pular: porta3d--ativa continua (trilha e palco preso no lugar),
//     scrollY, a altura do documento e as caixas da seção, do palco, do h1 e dos dois botões não
//     mudam (1 px de tolerância); o canvas sai, a ilustração volta, o texto acende e continua
//     focável (foco num botão visível, sem rolar).
// Saída: resumo JSON no stdout; capturas de cada estado numa pasta do diretório temporário do
// sistema (caminhos no JSON). Sai com código 1 em qualquer falha.
// Pré-requisito: "npm run build". Uso: node scripts/check-porta3d.mjs
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { brotliCompressSync, constants as zc, gzipSync, inflateSync } from 'node:zlib';
import { dist } from './lib/navegador.mjs';

const PAGINA = '/teste-3d/';
const TELAS = [
  { largura: 1440, altura: 900 },
  { largura: 768, altura: 1024 },
  { largura: 375, altura: 812 },
];
const CHUNK_CENA = /\/_astro\/porta3d\.[\w-]+\.js(\?|$)/;
const ESTADOS_IMAGEM = [0, 0.2, 0.5, 1];
const DIFERENCA_MINIMA = 0.01; // diferença média por canal (0 a 1) entre estados vizinhos

if (!existsSync(join(dist, 'teste-3d', 'index.html'))) {
  console.error('dist/teste-3d/index.html não existe. Rode "npm run build" antes.');
  process.exit(1);
}

// ---------- PNG: decodificação com zlib (8 bits, sem entrelaçamento) ----------
function decodificarPng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('PNG inválido');
  let pos = 8;
  let largura, altura, profundidade, tipo, entrelacado;
  const partes = [];
  while (pos < buf.length) {
    const tam = buf.readUInt32BE(pos);
    const nome = buf.toString('latin1', pos + 4, pos + 8);
    const dados = buf.subarray(pos + 8, pos + 8 + tam);
    if (nome === 'IHDR') {
      largura = dados.readUInt32BE(0);
      altura = dados.readUInt32BE(4);
      profundidade = dados[8];
      tipo = dados[9];
      entrelacado = dados[12];
    } else if (nome === 'IDAT') partes.push(dados);
    else if (nome === 'IEND') break;
    pos += 12 + tam;
  }
  const canais = { 0: 1, 2: 3, 4: 2, 6: 4 }[tipo];
  if (profundidade !== 8 || !canais || entrelacado) throw new Error(`PNG não suportado (bits ${profundidade}, tipo ${tipo}, entrelaçado ${entrelacado})`);
  const bruto = inflateSync(Buffer.concat(partes));
  const linha = largura * canais;
  const px = new Uint8Array(linha * altura);
  for (let y = 0; y < altura; y++) {
    const filtro = bruto[y * (linha + 1)];
    const ent = y * (linha + 1) + 1;
    const sai = y * linha;
    for (let i = 0; i < linha; i++) {
      const x = bruto[ent + i];
      const a = i >= canais ? px[sai + i - canais] : 0;
      const b = y > 0 ? px[sai - linha + i] : 0;
      const c = i >= canais && y > 0 ? px[sai - linha + i - canais] : 0;
      let v;
      if (filtro === 0) v = x;
      else if (filtro === 1) v = x + a;
      else if (filtro === 2) v = x + b;
      else if (filtro === 3) v = x + ((a + b) >> 1);
      else if (filtro === 4) {
        const pp = a + b - c;
        const pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c);
        v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      } else throw new Error(`filtro PNG desconhecido: ${filtro}`);
      px[sai + i] = v & 0xff;
    }
  }
  return { largura, altura, canais, px };
}

const rgb = (img, i) => (img.canais >= 3 ? [img.px[i], img.px[i + 1], img.px[i + 2]] : [img.px[i], img.px[i], img.px[i]]);
// Âmbar: matiz perto da de #D9952B (36,6°), saturado e aceso o bastante.
function ambar(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max < 77 || max === min || (max - min) / max < 0.4 || max !== r) return false;
  const h = 60 * ((g - b) / (max - min));
  return h >= 20 && h <= 52;
}
/** Luma média (pesos Rec. 709 sobre valores sRGB, 0 a 1) e fração de pixels âmbar na área. */
function medirImagem(img, area) {
  let soma = 0, ambares = 0, n = 0;
  for (let y = area.y0; y < area.y1; y++)
    for (let x = area.x0; x < area.x1; x++) {
      const [r, g, b] = rgb(img, (y * img.largura + x) * img.canais);
      soma += 0.2126 * r + 0.7152 * g + 0.0722 * b;
      if (ambar(r, g, b)) ambares++;
      n++;
    }
  return { lumaMedia: +(soma / n / 255).toFixed(4), fracaoAmbar: +(ambares / n).toFixed(4), pixels: n };
}
/** Diferença média por canal (0 a 1) e fração de pixels com algum canal mudando mais de 16/255. */
function diferenca(a, b, area) {
  let soma = 0, mudaram = 0, n = 0;
  for (let y = area.y0; y < area.y1; y++)
    for (let x = area.x0; x < area.x1; x++) {
      const [r1, g1, b1] = rgb(a, (y * a.largura + x) * a.canais);
      const [r2, g2, b2] = rgb(b, (y * b.largura + x) * b.canais);
      const d1 = Math.abs(r1 - r2), d2 = Math.abs(g1 - g2), d3 = Math.abs(b1 - b2);
      soma += d1 + d2 + d3;
      if (Math.max(d1, d2, d3) > 16) mudaram++;
      n++;
    }
  return { diferencaMedia: +(soma / (3 * n) / 255).toFixed(4), fracaoAlterada: +(mudaram / n).toFixed(4) };
}

// ---------- servidor estático de dist/ ----------
const tipos = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml', '.txt': 'text/plain', '.mp4': 'video/mp4',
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
const perfil = mkdtempSync(join(tmpdir(), 'rov-porta3d-perfil-'));
const capturas = mkdtempSync(join(tmpdir(), 'rov-porta3d-capturas-'));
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
const versao = { chrome };
const resumo = {
  pagina: PAGINA,
  navegador: versao,
  nota: 'Desempenho medido em Chrome headless com SwiftShader (WebGL por software) e servidor local sem compressão: números do SwiftShader, não de aparelho.',
  capturas,
  telas: {},
  falhas: [],
};
const falhar = (onde, msg) => resumo.falhas.push(`${onde}: ${msg}`);
const conferir = (onde, cond, msg) => {
  if (!cond) falhar(onde, msg);
  return Boolean(cond);
};

// Observadores de desempenho instalados antes de qualquer script da página.
const OBSERVADORES = `(() => {
  const m = (window.__porta3dCheck = { longas: [], lcp: null, cls: 0, deslocamentos: [] });
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) m.longas.push(e.duration); }).observe({ type: 'longtask', buffered: true });
    new PerformanceObserver((l) => {
      const e = l.getEntries().at(-1);
      if (e) m.lcp = { ms: Math.round(e.startTime), tamanho: e.size, elemento: e.element ? e.element.tagName.toLowerCase() + (e.element.id ? '#' + e.element.id : '') : null };
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        if (e.hadRecentInput) continue;
        m.cls += e.value;
        if (m.deslocamentos.length < 5) m.deslocamentos.push({ valor: +e.value.toFixed(4), ms: Math.round(e.startTime),
          origens: e.sources.slice(0, 3).map((o) => (o.node ? (o.node.nodeType === 1 ? o.node.tagName.toLowerCase() + (o.node.id ? '#' + o.node.id : '') : '#texto') : null)) });
      }
    }).observe({ type: 'layout-shift', buffered: true });
  } catch {}
})();`;

try {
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
  Object.assign(versao, await cdp('Browser.getVersion').then((v) => ({ produto: v.product })));

  // Cada cenário roda numa aba de um contexto novo do navegador (processo de renderização novo):
  // sem cache, estado nem contadores de desempenho herdados do cenário anterior.
  let s = null;
  let contexto = null;
  const c = (m, p) => cdp(m, p, s);

  // Registro por navegação: erros de console, exceções, pedidos e bytes transferidos.
  let erros = [];
  let pedidos = new Map();
  ouvintes.add((m) => {
    if (m.sessionId !== s) return;
    if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'assert'))
      erros.push(`console.${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (m.method === 'Runtime.exceptionThrown')
      erros.push(`exceção: ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') erros.push(`log: ${m.params.entry.text}`);
    if (m.method === 'Network.requestWillBeSent') pedidos.set(m.params.requestId, { url: m.params.request.url, bytes: 0 });
    if (m.method === 'Network.loadingFinished' && pedidos.has(m.params.requestId)) pedidos.get(m.params.requestId).bytes = m.params.encodedDataLength;
  });
  const pedidosCena = () => [...pedidos.values()].filter((p) => CHUNK_CENA.test(p.url));
  const novaAba = async ({ largura, altura }) => {
    if (contexto) await cdp('Target.disposeBrowserContext', { browserContextId: contexto }).catch(() => {});
    ({ browserContextId: contexto } = await cdp('Target.createBrowserContext'));
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', browserContextId: contexto });
    ({ sessionId: s } = await cdp('Target.attachToTarget', { targetId, flatten: true }));
    await c('Page.enable');
    await c('Runtime.enable');
    await c('Log.enable');
    await c('Network.enable');
    await c('Performance.enable');
    await c('Network.setCacheDisabled', { cacheDisabled: true });
    await c('Page.addScriptToEvaluateOnNewDocument', { source: OBSERVADORES });
    await c('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: largura < 1024 });
  };

  const avaliar = async (expressao) => {
    const { result, exceptionDetails } = await c('Runtime.evaluate', { expression: expressao, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const metricas = async () => {
    const { metrics } = await c('Performance.getMetrics');
    const v = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
    return { TaskDuration: v.TaskDuration, ScriptDuration: v.ScriptDuration, LayoutDuration: v.LayoutDuration, JSHeapUsedSize: v.JSHeapUsedSize };
  };
  // Performance.getMetrics soma o processo inteiro: ao carregar (processo novo) vale o valor
  // lido; na rolagem, a diferença entre antes e depois. Durações em ms, heap em MB.
  const emMs = (a, b = { TaskDuration: 0, ScriptDuration: 0, LayoutDuration: 0 }) => ({
    TaskDurationMs: Math.round((a.TaskDuration - b.TaskDuration) * 1000),
    ScriptDurationMs: Math.round((a.ScriptDuration - b.ScriptDuration) * 1000),
    LayoutDurationMs: Math.round((a.LayoutDuration - b.LayoutDuration) * 1000),
    JSHeapUsedSizeMB: +(a.JSHeapUsedSize / 2 ** 20).toFixed(2),
  });
  const ir = async (caminho = PAGINA, { comJs = true } = {}) => {
    erros = [];
    pedidos = new Map();
    const carregou = new Promise((ok, erro) => {
      const t = setTimeout(() => { ouvintes.delete(f); erro(new Error('tempo esgotado: Page.loadEventFired')); }, 20000);
      const f = (m) => { if (m.sessionId === s && m.method === 'Page.loadEventFired') { clearTimeout(t); ouvintes.delete(f); ok(); } };
      ouvintes.add(f);
    });
    await c('Page.navigate', { url: base + caminho });
    await carregou;
    if (comJs) await avaliar('document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))');
  };
  const foto = async (nome) => {
    const { data } = await c('Page.captureScreenshot', { format: 'png' });
    const png = Buffer.from(data, 'base64');
    const arquivo = join(capturas, `${nome}.png`);
    writeFileSync(arquivo, png);
    return { arquivo, png };
  };
  // Espera a rolagem parar (o site usa scroll-behavior: smooth sem reduced-motion).
  const assentar = () => avaliar(`(async () => {
    let y = -1, iguais = 0;
    for (let t = 0; t < 240 && iguais < 4; t++) {
      await new Promise((r) => requestAnimationFrame(r));
      iguais = scrollY === y ? iguais + 1 : 0;
      y = scrollY;
    }
    return scrollY;
  })()`);
  // Funções de página: opacidade acumulada dos ancestrais, visibilidade real (caixa na janela e
  // elementFromPoint no centro: descoberto = o próprio ou um filho) e usabilidade.
  const FUNCOES = `
    const secao = document.querySelector('[data-porta3d]');
    const palco = secao.querySelector('.porta3d__palco');
    const texto = secao.querySelector('.porta3d__texto');
    const opac = (el) => { let o = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return Math.round(o * 1000) / 1000; };
    const ver = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2));
      const y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
      const alvo = document.elementFromPoint(x, y);
      return {
        opacidade: opac(el),
        visivel: cs.display !== 'none' && cs.visibility === 'visible' && r.width > 2 && r.height > 2,
        naJanela: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 0.5 && r.right <= innerWidth + 0.5,
        descoberto: !!alvo && (alvo === el || el.contains(alvo)),
        cobertoPor: alvo && alvo !== el && !el.contains(alvo) ? alvo.tagName.toLowerCase() + (typeof alvo.className === 'string' && alvo.className ? '.' + alvo.className.trim().split(/\\s+/).join('.') : '') : null,
      };
    };
    const caixa = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; };
    const cruza = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) > 0;
    const usabilidade = () => {
      const topo = document.querySelector('header.topo').getBoundingClientRect();
      const partes = { bloco: texto, h1: secao.querySelector('h1'), lead: secao.querySelector('.porta3d__lead'),
        ctaWhatsapp: texto.querySelector('.botao--ambar'), ctaDiagnostico: texto.querySelector('.botao--contorno') };
      const px = (el) => parseFloat(getComputedStyle(el).fontSize);
      return {
        cabecalho: caixa(document.querySelector('header.topo')),
        sobrepostosAoCabecalho: Object.entries(partes).filter(([, el]) => cruza(topo, el.getBoundingClientRect())).map(([k]) => k),
        fontePx: { corpo: px(document.body), lead: px(partes.lead), ctaWhatsapp: px(partes.ctaWhatsapp), ctaDiagnostico: px(partes.ctaDiagnostico) },
        ctaPx: { whatsapp: caixa(partes.ctaWhatsapp), diagnostico: caixa(partes.ctaDiagnostico) },
      };
    };`;
  const estado = () => avaliar(`(() => {${FUNCOES}
    const d = secao.querySelector('[data-palco3d]').dataset;
    const num = (v) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
    const rp = palco.getBoundingClientRect();
    return {
      classes: secao.className,
      p: secao.style.getPropertyValue('--p'),
      canvas: !!secao.querySelector('[data-palco3d] canvas'),
      estatisticas: { chamadas: num(d.chamadas), triangulos: num(d.triangulos), razaoPixels: num(d.razaoPixels) },
      opacidadeTexto: opac(texto),
      h1: ver(secao.querySelector('h1')),
      ctaWhatsapp: ver(texto.querySelector('.botao--ambar')),
      ctaDiagnostico: ver(texto.querySelector('.botao--contorno')),
      usabilidade: usabilidade(),
      areaPalco: { x0: Math.max(0, Math.round(rp.left)), y0: Math.max(0, Math.round(rp.top)), x1: Math.min(innerWidth, Math.round(rp.right)), y1: Math.min(innerHeight, Math.round(rp.bottom)) },
      scrollY: Math.round(scrollY),
    };
  })()`);
  // Posição exata (sem arredondar) da rolagem, da altura do documento e das caixas que não podem
  // se mexer na troca para o caminho estático no meio da visita.
  const posicao = () => avaliar(`(() => {${FUNCOES}
    const exata = (el) => { const r = el.getBoundingClientRect(); return { x: +r.left.toFixed(2), y: +r.top.toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) }; };
    return { scrollY: +scrollY.toFixed(2), alturaDocumento: document.documentElement.scrollHeight,
      caixas: { secao: exata(secao), palco: exata(palco), h1: exata(secao.querySelector('h1')),
        ctaWhatsapp: exata(texto.querySelector('.botao--ambar')), ctaDiagnostico: exata(texto.querySelector('.botao--contorno')) } };
  })()`);
  const desvio = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.w - b.w), Math.abs(a.h - b.h));
  // Rola até o progresso p da trilha (mesma conta da página: altura da seção menos a do palco).
  // A altura em svh pode ser fracionária e a rolagem anda em pixels inteiros: arredonda para cima,
  // para p 1 cair no primeiro pixel do fim da trilha, não um antes.
  const rolarPara = async (p) => {
    await avaliar(`(() => {
      const secao = document.querySelector('[data-porta3d]');
      const palco = secao.querySelector('.porta3d__palco');
      const r = secao.getBoundingClientRect();
      scrollTo({ top: Math.ceil(r.top + scrollY + ${p} * (r.height - palco.offsetHeight)), behavior: 'instant' });
      return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
    })()`);
    await espera(250);
  };
  // Rolagem roteirizada do começo ao fim da trilha, um passo por quadro, medindo o tempo entre quadros.
  const rolagemRoteirizada = (quadros = 150) => avaliar(`(async () => {
    const secao = document.querySelector('[data-porta3d]');
    const palco = secao.querySelector('.porta3d__palco');
    const r = secao.getBoundingClientRect();
    const ini = Math.ceil(r.top + scrollY), fim = Math.ceil(r.top + scrollY + r.height - palco.offsetHeight);
    scrollTo({ top: ini, behavior: 'instant' });
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    const tempos = [];
    let antes = await new Promise((ok) => requestAnimationFrame(ok));
    for (let i = 1; i <= ${quadros}; i++) {
      scrollTo({ top: ini + Math.round(((fim - ini) * i) / ${quadros}), behavior: 'instant' });
      const agora = await new Promise((ok) => requestAnimationFrame(ok));
      tempos.push(agora - antes);
      antes = agora;
    }
    tempos.sort((a, b) => a - b);
    const q = (f) => +tempos[Math.min(tempos.length - 1, Math.floor(f * tempos.length))].toFixed(1);
    return { quadros: tempos.length, p50Ms: q(0.5), p95Ms: q(0.95), maxMs: +tempos.at(-1).toFixed(1), pFinal: secao.style.getPropertyValue('--p') };
  })()`);
  const medidas = () => avaliar(`(() => {
    const m = window.__porta3dCheck;
    return m ? { tarefasLongas: m.longas.length, tarefasLongasMs: Math.round(m.longas.reduce((a, b) => a + b, 0)), lcp: m.lcp, cls: +m.cls.toFixed(4), deslocamentos: m.deslocamentos } : null;
  })()`);
  const esperarPronta = async (ms = 20000) => {
    for (let t = 0; t < ms; t += 150) {
      if (await avaliar(`document.querySelector('[data-porta3d]').classList.contains('porta3d--pronta')`)) return true;
      await espera(150);
    }
    return false;
  };
  const tecla = async (key, code, vk, texto) => {
    await c('Input.dispatchKeyEvent', { type: texto ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, text: texto });
    await c('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
  };
  const tab = () => tecla('Tab', 'Tab', 9);
  const foco = () => avaliar(`(() => {${FUNCOES}
    const el = document.activeElement;
    const dentro = !!el && secao.contains(el);
    return { el: el ? el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + ' ' + (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 30) : null,
      id: el?.id || null, dentro, ...(dentro ? ver(el) : {}), p: secao.style.getPropertyValue('--p'), scrollY: Math.round(scrollY) };
  })()`);
  const visivelDeVerdade = (v) => v && v.visivel && v.opacidade >= 0.999 && v.naJanela && v.descoberto;
  const conferirUsabilidade = (onde, u, momento) => {
    conferir(onde, u.sobrepostosAoCabecalho.length === 0, `${momento}: cabeçalho sobre ${u.sobrepostosAoCabecalho.join(', ')}`);
    for (const [k, v] of Object.entries(u.fontePx)) conferir(onde, v >= 16, `${momento}: fonte de ${k} com ${v}px (< 16px)`);
    for (const [k, b] of Object.entries(u.ctaPx)) conferir(onde, b.w >= 44 && b.h >= 44, `${momento}: botão ${k} com ${b.w}x${b.h}px (< 44x44)`);
  };

  for (const { largura, altura } of TELAS) {
    const tela = `${largura}x${altura}`;
    const r = (resumo.telas[tela] = { capturas: [] });

    // ---------- 1. caminho 3D ----------
    {
      const onde = `${tela} 3D`;
      await novaAba({ largura, altura });
      await ir();
      const pronta = await esperarPronta();
      await espera(900); // troca da ilustração pela cena (0,7 s)
      const m1 = await metricas();
      const aoCarregar = await medidas();
      conferir(onde, aoCarregar !== null, 'observadores de desempenho ausentes');
      const e0 = await estado();
      conferir(onde, pronta, 'porta3d--pronta não apareceu');
      conferir(onde, e0.canvas, 'canvas ausente em [data-palco3d]');
      conferir(onde, e0.classes.includes('porta3d--ativa'), `classes inesperadas: ${e0.classes}`);
      conferir(onde, e0.opacidadeTexto > 0.9, `texto apagado em p 0 (opacidade ${e0.opacidadeTexto})`);
      for (const k of ['h1', 'ctaWhatsapp', 'ctaDiagnostico'])
        conferir(onde, e0[k]?.visivel && e0[k].naJanela && e0[k].descoberto, `${k} em p 0 fora da janela ou coberto (${e0[k]?.cobertoPor ?? 'sem caixa'})`);
      conferirUsabilidade(onde, e0.usabilidade, 'p 0');

      // Desempenho na rolagem roteirizada pela seção inteira.
      const rolagem = await rolagemRoteirizada();
      await espera(300);
      const m2 = await metricas();
      const depoisDaRolagem = await medidas();
      conferir(onde, Number(rolagem.pFinal) === 1, `a rolagem roteirizada terminou em p ${rolagem.pFinal}`);

      // Estados para a imagem e para o texto.
      const imagens = {};
      const estados = {};
      for (const p of ESTADOS_IMAGEM) {
        await rolarPara(p);
        if (p === 0) await espera(300);
        estados[p] = await estado();
        const { arquivo, png } = await foto(`${largura}-3d-p${String(p).replace('.', '')}`);
        r.capturas.push(arquivo);
        imagens[p] = decodificarPng(png);
      }
      const eMeio = estados[0.5];
      const eFim = estados[1];
      conferir(onde, eMeio.opacidadeTexto < 0.1, `texto aceso em p 0,5 (opacidade ${eMeio.opacidadeTexto})`);
      conferir(onde, Number(eFim.p) === 1, `progresso no fim da seção = ${eFim.p}`);
      conferir(onde, eFim.opacidadeTexto > 0.9, `texto apagado em p 1 (opacidade ${eFim.opacidadeTexto})`);
      for (const k of ['h1', 'ctaWhatsapp', 'ctaDiagnostico'])
        conferir(onde, eFim[k]?.visivel && eFim[k].naJanela && eFim[k].descoberto, `${k} em p 1 fora da janela ou coberto (${eFim[k]?.cobertoPor ?? 'sem caixa'})`);
      conferirUsabilidade(onde, eFim.usabilidade, 'p 1');

      // Imagem: área do palco, medida em cada estado e entre estados vizinhos.
      const area = eMeio.areaPalco;
      const imagem = { area, estados: {}, vizinhos: {} };
      for (const p of ESTADOS_IMAGEM) imagem.estados[`p${p}`] = medirImagem(imagens[p], area);
      for (let i = 1; i < ESTADOS_IMAGEM.length; i++) {
        const [a, b] = [ESTADOS_IMAGEM[i - 1], ESTADOS_IMAGEM[i]];
        const d = (imagem.vizinhos[`p${a}->p${b}`] = diferenca(imagens[a], imagens[b], area));
        conferir(onde, d.diferencaMedia > DIFERENCA_MINIMA, `p ${a} e p ${b} quase iguais (diferença ${d.diferencaMedia} <= ${DIFERENCA_MINIMA})`);
      }
      conferir(onde, imagem.estados['p0.5'].fracaoAmbar > imagem.estados['p0.2'].fracaoAmbar,
        `âmbar em p 0,5 (${imagem.estados['p0.5'].fracaoAmbar}) não passa o de p 0,2 (${imagem.estados['p0.2'].fracaoAmbar})`);

      // Passando do fim, o progresso fica em 1.
      await avaliar(`scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })`);
      await espera(250);
      const eDepois = await estado();
      conferir(onde, Number(eDepois.p) === 1, `progresso depois da seção = ${eDepois.p}`);

      const cena = pedidosCena();
      conferir(onde, cena.length > 0, 'o chunk da cena não foi pedido');
      conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
      const arquivoCena = cena[0] && join(dist, new URL(cena[0].url).pathname);
      const fonteCena = arquivoCena && existsSync(arquivoCena) ? readFileSync(arquivoCena) : null;
      r['3d'] = {
        pronta,
        p0: e0,
        p02: { p: estados[0.2].p, opacidadeTexto: estados[0.2].opacidadeTexto },
        p05: { p: eMeio.p, opacidadeTexto: eMeio.opacidadeTexto },
        p1: { p: eFim.p, opacidadeTexto: eFim.opacidadeTexto, estatisticas: eFim.estatisticas, usabilidade: eFim.usabilidade },
        depoisDaSecao: { p: eDepois.p },
        imagem,
        desempenho: {
          origem: 'SwiftShader (headless), não aparelho',
          aoCarregar: { ...emMs(m1), ...aoCarregar },
          rolagem: { ...emMs(m2, m1), ...rolagem, tarefasLongas: (depoisDaRolagem?.tarefasLongas ?? 0) - (aoCarregar?.tarefasLongas ?? 0),
            tarefasLongasMs: (depoisDaRolagem?.tarefasLongasMs ?? 0) - (aoCarregar?.tarefasLongasMs ?? 0), clsAcumulado: depoisDaRolagem?.cls ?? null },
          bytes: {
            origem: 'encodedDataLength do DevTools; servidor local sem compressão',
            chunkCena: cena.map((p) => ({ url: new URL(p.url).pathname, transferidos: p.bytes })),
            chunkCenaGzip9: fonteCena ? gzipSync(fonteCena, { level: 9 }).length : null,
            chunkCenaBrotli11: fonteCena ? brotliCompressSync(fonteCena, { params: { [zc.BROTLI_PARAM_QUALITY]: 11 } }).length : null,
            paginaInteira: [...pedidos.values()].reduce((a, p) => a + p.bytes, 0),
            pedidos: pedidos.size,
          },
        },
        erros: [...erros],
      };
    }

    // ---------- 2. caminhos estáticos ----------
    for (const modo of ['movimento reduzido', 'sem JavaScript']) {
      const onde = `${tela} ${modo}`;
      const semJs = modo === 'sem JavaScript';
      await novaAba({ largura, altura });
      if (semJs) await c('Emulation.setScriptExecutionDisabled', { value: true });
      else await c('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await ir(PAGINA, { comJs: !semJs });
      await espera(2600); // passa do timeout de 2 s do carregamento ocioso: nada pode chegar
      const e = await estado();
      r.capturas.push((await foto(`${largura}-${semJs ? 'sem-js' : 'reduzido'}`)).arquivo);
      // Botões fora da primeira tela (celular sem JS: menu aberto em cima) contam depois de rolados até eles.
      const rolados = await avaliar(`(() => {${FUNCOES}
        const medir = (el) => { el.scrollIntoView({ block: 'center', behavior: 'instant' }); return ver(el); };
        return { h1: medir(secao.querySelector('h1')), ctaWhatsapp: medir(texto.querySelector('.botao--ambar')), ctaDiagnostico: medir(texto.querySelector('.botao--contorno')) };
      })()`);
      const cena = pedidosCena();
      conferir(onde, cena.length === 0, `chunk da cena pedido: ${cena.map((p) => p.url).join(', ')}`);
      conferir(onde, !e.canvas, 'canvas presente no caminho estático');
      conferir(onde, semJs ? !/porta3d--(ativa|estatica)/.test(e.classes) : e.classes.includes('porta3d--estatica'), `classes inesperadas: ${e.classes}`);
      for (const k of ['h1', 'ctaWhatsapp', 'ctaDiagnostico'])
        conferir(onde, visivelDeVerdade(rolados[k]), `${k} invisível ou coberto (${rolados[k]?.cobertoPor ?? JSON.stringify(rolados[k])})`);
      conferirUsabilidade(onde, e.usabilidade, 'primeira tela');
      conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
      r[semJs ? 'semJs' : 'reduzido'] = { classes: e.classes, chunkCena: cena.length, usabilidade: e.usabilidade,
        primeiraTela: { h1: e.h1, ctaWhatsapp: e.ctaWhatsapp, ctaDiagnostico: e.ctaDiagnostico }, rolados, erros: [...erros] };
    }

    // ---------- 3. teclado ----------
    {
      const onde = `${tela} teclado`;
      await novaAba({ largura, altura });
      await ir();
      await esperarPronta();
      await espera(900);
      const paradas = [];
      let entrou = false;
      for (let i = 0; i < 40; i++) {
        await tab();
        await assentar();
        const f = await foco();
        paradas.push(f);
        if (f.dentro) {
          entrou = true;
          if (f.el.includes('Pular animação')) r.capturas.push((await foto(`${largura}-teclado-pular`)).arquivo);
          conferir(onde, visivelDeVerdade(f), `foco em "${f.el}" invisível, fora da janela ou coberto (${JSON.stringify(f)})`);
        } else if (entrou) break;
      }
      conferir(onde, entrou, 'o Tab nunca entrou na seção');
      conferir(onde, paradas.some((f) => f.dentro && f.el.includes('Pular animação')), 'o Tab não passou por "Pular animação"');
      // No meio da animação (texto apagado): Tab a partir do link de pular cai no primeiro botão.
      await rolarPara(0.5);
      await avaliar(`document.querySelector('.porta3d__pular').focus({ preventScroll: true })`);
      await tab();
      await assentar();
      const fMeio = await foco();
      r.capturas.push((await foto(`${largura}-teclado-foco-p05`)).arquivo);
      conferir(onde, fMeio.dentro && visivelDeVerdade(fMeio), `foco no meio da animação invisível ou coberto (${JSON.stringify(fMeio)})`);
      // Pular animação: Enter leva o foco na hora ao título #porta3d-depois, mantém o hash e a
      // rolagem passa da seção; o próximo Tab sai dela.
      await ir();
      await esperarPronta();
      await avaliar(`document.querySelector('.porta3d__pular').focus()`);
      const fPular = await foco();
      conferir(onde, visivelDeVerdade(fPular), `"Pular animação" com foco não aparece (${JSON.stringify(fPular)})`);
      await tecla('Enter', 'Enter', 13, '\r');
      const fNaHora = await avaliar(`(() => { const el = document.activeElement; return { id: el?.id || null, tag: el?.tagName.toLowerCase() ?? null, texto: (el?.textContent || '').trim().slice(0, 40) }; })()`);
      await espera(200);
      await assentar();
      const depois = await avaliar(`(() => {
        const secao = document.querySelector('[data-porta3d]');
        const r = secao.getBoundingClientRect();
        const alvo = document.getElementById('porta3d-depois').getBoundingClientRect();
        return { hash: location.hash, focoDepoisDaRolagem: document.activeElement?.id || null, scrollY: Math.round(scrollY), fimDaSecao: Math.round(r.bottom),
          fimDaTrilha: Math.round(r.top + secao.offsetHeight - secao.querySelector('.porta3d__palco').offsetHeight), p: secao.style.getPropertyValue('--p'),
          destinoNaJanela: alvo.top >= 0 && alvo.bottom <= innerHeight };
      })()`);
      r.capturas.push((await foto(`${largura}-teclado-depois-de-pular`)).arquivo);
      await tab();
      await assentar();
      const fDepois = await foco();
      conferir(onde, fNaHora.id === 'porta3d-depois', `foco logo depois do Enter em ${JSON.stringify(fNaHora)}, não em #porta3d-depois`);
      conferir(onde, depois.focoDepoisDaRolagem === 'porta3d-depois', `foco depois da rolagem em ${depois.focoDepoisDaRolagem}`);
      conferir(onde, depois.hash === '#porta3d-depois', `hash depois de pular = ${depois.hash}`);
      conferir(onde, depois.fimDaTrilha <= 0 && Number(depois.p) === 1 && depois.destinoNaJanela, `a rolagem não passou da animação (${JSON.stringify(depois)})`);
      conferir(onde, !fDepois.dentro, `o Tab depois de pular voltou para a seção (${fDepois.el})`);
      conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
      r.teclado = { paradasNaSecao: paradas.filter((f) => f.dentro), focoNoMeio: fMeio, pular: fPular, focoLogoDepoisDoEnter: fNaHora,
        depoisDePular: depois, tabDepoisDePular: fDepois.el, erros: [...erros] };
    }

    // ---------- 4. perda de contexto ----------
    // No meio da animação (p 0,5: texto apagado) e no fim (p 1: texto aceso). A troca para o
    // caminho estático mantém a trilha e o palco preso no lugar: nada rola nem se mexe.
    r.perdaDeContexto = {};
    for (const p of [0.5, 1]) {
      const onde = `${tela} perda de contexto em p ${p}`;
      await novaAba({ largura, altura });
      await ir();
      const pronta = await esperarPronta();
      await espera(900);
      await rolarPara(p);
      const antes = { ...(await posicao()), opacidadeTexto: (await estado()).opacidadeTexto };
      const perdeu = await avaliar(`(() => {
        const cv = document.querySelector('[data-palco3d] canvas');
        const gl = cv && (cv.getContext('webgl2') || cv.getContext('webgl'));
        const ext = gl && gl.getExtension('WEBGL_lose_context');
        if (!ext) return false;
        ext.loseContext();
        return true;
      })()`);
      await espera(900); // a ilustração volta pelo cross-fade de 0,7 s
      const e = await estado();
      const depois = {
        ...(await posicao()),
        classes: e.classes,
        canvas: e.canvas,
        opacidadeTexto: e.opacidadeTexto,
        h1: e.h1,
        ctaWhatsapp: e.ctaWhatsapp,
        ctaDiagnostico: e.ctaDiagnostico,
        ...(await avaliar(`(() => {${FUNCOES}
          const estilo = (sel) => getComputedStyle(secao.querySelector(sel));
          const fig = secao.querySelector('.porta3d__figura');
          const rf = fig.getBoundingClientRect();
          return { figura: { opacidade: opac(fig), visivel: estilo('.porta3d__figura').display !== 'none' && rf.width > 2 && rf.height > 2 },
            dicaVisivel: estilo('.porta3d__dica').display !== 'none' && Number(estilo('.porta3d__dica').opacity) > 0.05,
            cenaVisivel: estilo('[data-palco3d]').display !== 'none' };
        })()`)),
      };
      r.capturas.push((await foto(`${largura}-contexto-perdido-p${String(p).replace('.', '')}`)).arquivo);
      // Teclado depois da troca: o botão recebe foco visível e a página não rola para isso.
      await avaliar(`document.querySelector('[data-porta3d] .porta3d__texto .botao--ambar').focus()`);
      await assentar();
      const fFoco = await foco();

      conferir(onde, pronta && perdeu, 'não foi possível perder o contexto (cena sem canvas WebGL)');
      conferir(onde, depois.classes.includes('porta3d--estatica') && depois.classes.includes('porta3d--ativa') && !depois.classes.includes('porta3d--pronta'),
        `classes depois da perda: ${depois.classes} (esperado porta3d--ativa + porta3d--estatica, sem porta3d--pronta)`);
      conferir(onde, !depois.canvas && !depois.cenaVisivel, 'canvas ou palco da cena continuam na página');
      conferir(onde, Math.abs(depois.scrollY - antes.scrollY) <= 1, `scrollY pulou de ${antes.scrollY} para ${depois.scrollY}`);
      conferir(onde, Math.abs(depois.alturaDocumento - antes.alturaDocumento) <= 1, `altura do documento mudou de ${antes.alturaDocumento} para ${depois.alturaDocumento}`);
      for (const k of Object.keys(antes.caixas))
        conferir(onde, desvio(antes.caixas[k], depois.caixas[k]) <= 1, `caixa de ${k} se mexeu: ${JSON.stringify(antes.caixas[k])} -> ${JSON.stringify(depois.caixas[k])}`);
      conferir(onde, depois.opacidadeTexto > 0.9, `texto apagado depois da perda (opacidade ${depois.opacidadeTexto})`);
      for (const k of ['h1', 'ctaWhatsapp', 'ctaDiagnostico'])
        conferir(onde, depois[k]?.visivel && depois[k].naJanela && depois[k].descoberto, `${k} depois da perda fora da janela ou coberto (${depois[k]?.cobertoPor ?? 'sem caixa'})`);
      conferir(onde, depois.figura.visivel && depois.figura.opacidade > 0.9, `ilustração não voltou (opacidade ${depois.figura.opacidade})`);
      conferir(onde, !depois.dicaVisivel, 'a dica de rolagem reapareceu');
      conferir(onde, fFoco.dentro && visivelDeVerdade(fFoco), `botão com foco depois da perda invisível ou coberto (${JSON.stringify(fFoco)})`);
      conferir(onde, Math.abs(fFoco.scrollY - antes.scrollY) <= 1, `o foco depois da perda rolou a página de ${antes.scrollY} para ${fFoco.scrollY}`);
      conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
      r.perdaDeContexto[`p${p}`] = { antes, depois, foco: fFoco, erros: [...erros] };
    }
  }
} catch (e) {
  falhar('execução', e?.stack ?? String(e));
} finally {
  await limpar();
}

resumo.ok = resumo.falhas.length === 0;
console.log(JSON.stringify(resumo, null, 2));
process.exitCode = resumo.ok ? 0 : 1;
