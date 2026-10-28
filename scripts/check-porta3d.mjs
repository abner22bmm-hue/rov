#!/usr/bin/env node
// Verificação no navegador da página de teste /teste-3d/ (porta 3D guiada pela rolagem), a
// 1440x900, 768x1024 e 375x812, em Chrome headless com perfil temporário criado e apagado aqui
// (nunca o perfil do usuário), falando DevTools Protocol direto por WebSocket. Sem dependências.
// Duas execuções do Chrome: a principal com SwiftShader (WebGL por software, funciona sem GPU) e
// uma acelerada (ANGLE D3D11, sem SwiftShader) para medir a fluidez numa GPU de verdade; o
// renderizador de cada uma é lido pelo WEBGL_debug_renderer_info e vai no resumo. Por isso o
// lançador é próprio (o de scripts/lib/navegador.mjs usa --disable-gpu sem SwiftShader), e o
// servidor estático de dist/ segue o de check-overflow.mjs.
// Execução com SwiftShader, cenários em cada tela:
//  1. caminho 3D: sem erro no console nem exceção; o chunk da cena é pedido; porta3d--pronta e
//     canvas presentes; em p 0 o texto está aceso (opacidade > 0,9) e o h1 e os dois botões não
//     ficam sob o cabeçalho (elementFromPoint); em p 0,5 o texto está apagado; em p 1 volta;
//     o progresso chega a 1 no fim da seção e fica em 1 depois dela;
//     usabilidade: caixa do cabeçalho sem sobrepor as caixas do texto em p 0 e p 1, corpo e
//     texto de apoio com 16 px ou mais, botões com 44x44 px ou mais;
//     imagem: as capturas em p 0, 0,2, 0,5 e 1 (saltos de rolagem, um quadro desenhado cada) são
//     decodificadas aqui (PNG com zlib, filtros desfeitos à mão) e medidas na área do palco: luma
//     média, fração de pixels âmbar e diferença entre estados vizinhos. Estados vizinhos precisam
//     diferir e o âmbar em p 0,5 precisa passar o de p 0,2 (a porta abriu e a luz cresceu);
//     guarda de desempenho: numa rolagem roteirizada pela seção (um passo por quadro, intervalo
//     entre quadros medido aqui, p50/p95 antes da troca e no total), a guarda da página (mediana
//     de 30 quadros desenhados) é julgada só pela mediana que ela mediu: desliga a cena se, e só
//     se, a mediana passou de 50 ms; desligada, a seção fica em porta3d--ativa + porta3d--estatica,
//     sem canvas, texto aceso, aviso por console.info, sem erro e sem a rolagem pular; ligada, a
//     cena segue e p chega a 1;
//     desempenho (números do SwiftShader, não de aparelho): Performance.getMetrics ao carregar e
//     na rolagem roteirizada, tarefas longas, LCP, CLS e bytes transferidos (chunk da cena e
//     página inteira);
//     estatísticas da cena, se a cena publicar (data-chamadas, data-triangulos e
//     data-razao-pixels em [data-palco3d]): no resumo em p 0 e p 1; ausentes viram null;
//  2. caminhos estáticos: movimento reduzido emulado, JavaScript desligado, WebGL2 indisponível
//     desde o começo do documento (getContext('webgl2') devolve null) e movimento reduzido ligado
//     depois do script inline com o módulo da página ainda por chegar não pedem o chunk da cena,
//     e o h1 e os botões aparecem (com as mesmas medidas de usabilidade). No caso sem WebGL2 o
//     módulo da página é segurado 1,5 s pela interceptação de rede (Fetch) e o layout estático
//     precisa nascer no primeiro quadro pintado, antes de o módulo chegar; a altura do documento
//     não muda do primeiro quadro ao load e a caixa do h1 não muda do primeiro quadro já com as
//     fontes da marca ao instante antes do módulo, ao DOMContentLoaded e ao load (1 px de
//     tolerância; a troca da fonte de reserva pela da marca é registrada, não cobrada: é do site
//     inteiro). No caso tardio o módulo é segurado, o script inline escolhe o 3D, o movimento
//     reduzido é emulado durante a pausa e, liberado o módulo, a seção fica parada (ativa +
//     estatica), sem chunk, com aviso por console.info e com a altura do documento e a caixa do
//     h1 iguais às de antes do módulo;
//  3. teclado: Tab desde o topo; todo foco dentro da seção fica visível (opacidade 1), dentro
//     da janela e descoberto, também no meio da animação; "Pular animação" aparece com foco,
//     Enter leva o foco na hora ao título depois da seção (#porta3d-depois), mantém o hash e a
//     rolagem passa da seção;
//  4. perda de contexto, no meio da animação (p 0,5, texto apagado) e no fim (p 1, texto aceso):
//     WEBGL_lose_context.loseContext() no canvas troca a seção para porta3d--estatica sem erro no
//     console e sem a página pular: porta3d--ativa continua (trilha e palco preso no lugar),
//     scrollY, a altura do documento e as caixas da seção, do palco, do h1 e dos dois botões não
//     mudam (1 px de tolerância); o canvas sai, a ilustração volta, o texto acende e continua
//     focável (foco num botão visível, sem rolar);
//  5. guarda forçada: o check injeta um requestAnimationFrame que custa 60 ms de espera ocupada
//     por chamada (a página não tem gancho nenhum), então a guarda precisa desligar a cena em
//     qualquer máquina, com trilha no lugar, texto aceso, sem canvas, aviso por info e sem erro.
// Telas curtas (812x375, 667x375, 375x812 com texto a 200% e 375x812 girando para 812x375 com o
// módulo ainda por chegar): o caminho só é o 3D se a oferta inteira cabe na tela presa (medida,
// como o script inline faz); o h1 e os dois botões ficam inteiros na janela quando rolados até
// eles e o Tab chega aos dois botões com foco visível; o chunk da cena só é pedido no caminho 3D.
// Execução acelerada, em cada tela: renderizador registrado; com renderizador de hardware, a
// rolagem roteirizada precisa de p50 abaixo de 34 ms, a guarda precisa passar (cena segue ligada,
// p chega a 1) e a rolagem não pula; sem hardware nesta máquina, o resumo diz isso e não exige.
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
const MODULO_PAGINA = /\/_astro\/teste-3d\.astro_astro_type_script[\w.-]*\.js(\?|$)/;
const PADRAO_MODULO = '*teste-3d.astro_astro_type_script*'; // Fetch.enable (curingas do DevTools)
const ESTADOS_IMAGEM = [0, 0.2, 0.5, 1];
const DIFERENCA_MINIMA = 0.01; // diferença média por canal (0 a 1) entre estados vizinhos
const LIMITE_GUARDA_MS = 50; // o mesmo da página (mediana de quadros desenhados acima disso desliga a cena)
const ATRASO_RAF_MS = 60; // guarda forçada: espera ocupada em cada chamada de requestAnimationFrame
const P50_HARDWARE_MS = 34; // fluidez exigida numa GPU de verdade (30 qps ou mais)
// Telas em que a oferta (título, texto e botões) pode não caber na tela presa: celular deitado e
// texto ampliado a 200%; e uma rotação para deitado com o módulo da página ainda por chegar.
const CASOS_CURTOS = [
  { largura: 812, altura: 375 },
  { largura: 667, altura: 375 },
  { largura: 375, altura: 812, fonte: '200%' },
  { largura: 375, altura: 812, girarPara: { largura: 812, altura: 375 } },
];
const FLAGS = {
  swiftshader: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  acelerada: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'],
};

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

// ---------- Chrome headless com perfil temporário (uma execução por conjunto de flags) ----------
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
const capturas = mkdtempSync(join(tmpdir(), 'rov-porta3d-capturas-'));
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

let proc = null;
let perfil = null;
let ws = null;
let seq = 0;
const pendentes = new Map();
const ouvintes = new Set();
const cdp = (method, params = {}, sessionId) =>
  new Promise((ok, erro) => {
    const id = ++seq;
    pendentes.set(id, { ok, erro });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
const lancar = async (flags) => {
  perfil = mkdtempSync(join(tmpdir(), 'rov-porta3d-perfil-'));
  proc = spawn(
    chrome,
    ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run',
      '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--hide-scrollbars', ...flags, 'about:blank'],
    { stdio: 'ignore' },
  );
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
  pendentes.clear();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pendentes.has(msg.id)) {
      const { ok, erro } = pendentes.get(msg.id);
      pendentes.delete(msg.id);
      msg.error ? erro(new Error(`${msg.error.message} (${msg.error.code})`)) : ok(msg.result);
    } else for (const f of ouvintes) f(msg);
  };
  const { product } = await cdp('Browser.getVersion');
  return { chrome, produto: product, flags };
};
const fechar = async () => {
  if (!proc) return;
  try { ws?.close(); } catch {}
  // Espera o Chrome sair de verdade antes de apagar o perfil (no Windows ele segura os arquivos).
  const saiu = proc.exitCode !== null ? Promise.resolve() : new Promise((ok) => proc.once('exit', ok));
  proc.kill();
  await Promise.race([saiu, espera(5000)]);
  await espera(300);
  try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch {}
  proc = perfil = ws = null;
};

const resumo = {
  pagina: PAGINA,
  navegador: null,
  nota: 'Execução principal em Chrome headless com SwiftShader (WebGL por software) e servidor local sem compressão: números do SwiftShader, não de aparelho. A execução acelerada (aceleracao) usa a GPU da máquina quando o Chrome a entrega.',
  capturas,
  telas: {},
  aceleracao: null,
  falhas: [],
};
const falhar = (onde, msg) => resumo.falhas.push(`${onde}: ${msg}`);
const conferir = (onde, cond, msg) => {
  if (!cond) falhar(onde, msg);
  return Boolean(cond);
};

// Espera com prazo: o prazo conta de `inicio` (antes da ação) e o mínimo de `inicioMinimo` (quando a ação terminou;
// padrão `inicio`). Nenhum sono e nenhuma conferência passam do prazo: `pronto(restaMs)` recebe o tempo que resta e
// precisa terminar nele (`comLimite`). Confere a partir do mínimo e a cada `passoMs`; se o mínimo não cabe no prazo,
// reprova no prazo. Só aprova se `pronto` deu verdadeiro dentro do prazo. `relogio` e `dormir` são injetáveis para o
// autoteste abaixo.
const ESGOTOU = Symbol('esgotou');
const comLimite = (promessa, ms, { agendar = setTimeout, cancelar = clearTimeout } = {}) => { let id; return Promise.race([promessa, new Promise((ok) => { id = agendar(() => ok(ESGOTOU), ms); })]).finally(() => cancelar(id)); };
const esperarComPrazo = async (pronto, { inicio, inicioMinimo = inicio, minimoMs, prazoMs, passoMs = 100, relogio = Date.now, dormir = espera }) => {
  const falta = () => inicio + prazoMs - relogio();
  const resultado = (viu) => ({ ok: viu === true && relogio() - inicio <= prazoMs, ms: relogio() - inicio, viu: viu === true });
  const faltaMinimo = inicioMinimo + minimoMs - relogio();
  if (faltaMinimo > 0) await dormir(Math.min(faltaMinimo, Math.max(0, falta())));
  if (relogio() < inicioMinimo + minimoMs) return resultado(false);
  for (;;) {
    if (falta() <= 0) return resultado(false);
    const viu = await pronto(falta());
    if (viu === true || falta() <= 0) return resultado(viu);
    await dormir(Math.min(passoMs, falta()));
  }
};

// Autoteste da espera com relógio falso. Cada conferência custa `custo` ms e, como `comLimite`, devolve ESGOTOU no fim
// do tempo que resta se custar mais; a ação que perde o contexto leva `acao` ms. Casos: volta entre o mínimo e o prazo,
// antes do mínimo, nunca, logo depois do prazo, conferência lenta que cruzaria o prazo, ação lenta (o mínimo conta do
// fim dela), ação que come quase todo o prazo, conferência que nunca responde; e `comLimite` com timers controlados
// (o limite dispara antes de uma promessa que só terminaria depois; uma promessa pronta vence e o timer é cancelado).
{
  const caso = (voltaEm, custo = 5, acao = 0) => {
    let t = acao;
    return esperarComPrazo(async (resta) => { if (custo > resta) { t += resta; return ESGOTOU; } t += custo; return t >= voltaEm; },
      { inicio: 0, inicioMinimo: acao, minimoMs: 900, prazoMs: 4000, relogio: () => t, dormir: async (ms) => { t += ms; } });
  };
  const casos = { volta1500: await caso(1500), volta300: await caso(300), nuncaVolta: await caso(Infinity), volta4050: await caso(4050),
    conferenciaLenta: await caso(4020, 70), acaoLenta500: await caso(300, 5, 500), acaoLenta3500: await caso(300, 5, 3500),
    conferenciaParada: await caso(300, Infinity) };
  const cancelados = [];
  const cancelar = (id) => cancelados.push(id);
  // O timer controlado dispara na hora; a promessa lenta só terminaria numa tarefa seguinte do event loop.
  const lenta = await comLimite(espera(0).then(() => true), 40, { agendar: (f) => { f(); return 'lenta'; }, cancelar });
  const rapida = await comLimite(Promise.resolve(true), 40, { agendar: () => 'rapida', cancelar });
  casos.comLimite = { esgotou: lenta === ESGOTOU, rapida, cancelados };
  resumo.autotesteEspera = casos;
  const no = (c) => JSON.stringify(casos[c]);
  conferir('autoteste da espera', casos.volta1500.ok && casos.volta1500.ms >= 1500 && casos.volta1500.ms < 1610, `volta em 1,5 s: ${no('volta1500')}`);
  conferir('autoteste da espera', casos.volta300.ok && casos.volta300.ms >= 900 && casos.volta300.ms < 910, `volta antes do mínimo: ${no('volta300')}`);
  for (const c of ['nuncaVolta', 'volta4050', 'conferenciaLenta', 'acaoLenta3500', 'conferenciaParada'])
    conferir('autoteste da espera', !casos[c].ok && casos[c].ms === 4000, `${c} devia reprovar exatamente no prazo: ${no(c)}`);
  conferir('autoteste da espera', casos.acaoLenta500.ok && casos.acaoLenta500.ms >= 1400 && casos.acaoLenta500.ms < 1410, `mínimo depois de uma ação lenta: ${no('acaoLenta500')}`);
  conferir('autoteste da espera', casos.comLimite.esgotou && casos.comLimite.rapida === true && cancelados.join() === 'lenta,rapida', `comLimite: ${no('comLimite')}`);
}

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
// WebGL2 indisponível desde o começo do documento (antes do script inline da página).
const SEM_WEBGL2 = `(() => {
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (tipo, ...resto) { return /^webgl2?$/i.test(tipo) ? null : original.call(this, tipo, ...resto); };
})();`;
// Guarda forçada: cada chamada de requestAnimationFrame passa a custar uma espera ocupada fixa,
// então os quadros desenhados ficam acima do limite da guarda em qualquer máquina. Só o check
// injeta isto; a página não tem gancho nenhum.
const RAF_LENTO = `(() => {
  const original = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => original((t) => { const fim = performance.now() + ${ATRASO_RAF_MS}; while (performance.now() < fim); cb(t); });
})();`;
// Texto ampliado: tamanho da fonte raiz aplicado assim que o <html> existe (o script de novo
// documento roda antes dele), ou seja, antes de qualquer CSS, script inline ou medida da página.
const fonteRaiz = (tamanho) => `(() => {
  const aplicar = () => { if (!document.documentElement) return false; document.documentElement.style.fontSize = ${JSON.stringify(tamanho)}; return true; };
  if (!aplicar()) new MutationObserver((_, o) => { if (aplicar()) o.disconnect(); }).observe(document, { childList: true });
})();`;
// Registro do layout da seção no primeiro quadro pintado, no primeiro quadro com as fontes da
// marca, no DOMContentLoaded e no load (e, pelo check, no instante antes de o módulo chegar).
const REGISTRO_LAYOUT = `(() => {
  const m = (window.__porta3dLayout = {});
  const medir = (nome) => {
    const secao = document.querySelector('[data-porta3d]');
    if (!secao) return false;
    const h = secao.querySelector('h1').getBoundingClientRect();
    m[nome] = { t: Math.round(performance.now()), classes: secao.className, alturaDocumento: document.documentElement.scrollHeight,
      h1: { x: +h.left.toFixed(2), y: +h.top.toFixed(2), w: +h.width.toFixed(2), h: +h.height.toFixed(2) }, fontesProntas: document.fonts.status === 'loaded' };
    return true;
  };
  const primeiro = () => { if (!medir('primeiroQuadro')) requestAnimationFrame(primeiro); };
  requestAnimationFrame(primeiro);
  document.fonts.ready.then(() => requestAnimationFrame(() => medir('primeiroQuadroComFontes')));
  addEventListener('DOMContentLoaded', () => medir('domContentLoaded'));
  addEventListener('load', () => medir('load'));
  m.medir = medir;
})();`;

try {
  // Cada cenário roda numa aba de um contexto novo do navegador (processo de renderização novo):
  // sem cache, estado nem contadores de desempenho herdados do cenário anterior.
  let s = null;
  let contexto = null;
  const c = (m, p) => cdp(m, p, s);

  // Registro por navegação: erros de console, exceções, avisos da própria página ([porta3d], em
  // console.info ou console.warn: não são erros), pedidos e bytes transferidos.
  let erros = [];
  let avisos = [];
  let pedidos = new Map();
  ouvintes.add((m) => {
    if (m.sessionId !== s) return;
    if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'assert'))
      erros.push(`console.${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'info' || m.params.type === 'warning')) {
      const texto = m.params.args.map((a) => a.value ?? a.description).join(' ');
      if (texto.includes('[porta3d]')) avisos.push(`console.${m.params.type}: ${texto}`);
    }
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
    avisos = [];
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
    };
    const guarda = () => ({ resultado: secao.dataset.guarda ?? null, quadroMs: secao.dataset.quadroMs ? Number(secao.dataset.quadroMs) : null });`;
  const estado = () => avaliar(`(() => {${FUNCOES}
    const d = secao.querySelector('[data-palco3d]').dataset;
    const num = (v) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
    const rp = palco.getBoundingClientRect();
    return {
      classes: secao.className,
      p: secao.style.getPropertyValue('--p'),
      canvas: !!secao.querySelector('[data-palco3d] canvas'),
      estatisticas: { chamadas: num(d.chamadas), triangulos: num(d.triangulos), razaoPixels: num(d.razaoPixels) },
      guarda: guarda(),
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
  // Renderizador WebGL que a cena usa de fato (o contexto do canvas da cena) e se é hardware.
  const renderizador = () => avaliar(`(() => {
    const cv = document.querySelector('[data-palco3d] canvas');
    const gl = cv && (cv.getContext('webgl2') || cv.getContext('webgl'));
    if (!gl) return null;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    return { renderizador: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      fornecedor: dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR), versao: gl.getParameter(gl.VERSION) };
  })()`);
  const ehHardware = (g) => !!g && !/swiftshader|llvmpipe|softpipe|software|mesa offscreen|basic render/i.test(g.renderizador);
  // Rola até o progresso p da trilha (mesma conta da página: altura da seção menos a do palco).
  // A altura em svh pode ser fracionária e a rolagem anda em pixels inteiros: arredonda para cima,
  // para p 1 cair no primeiro pixel do fim da trilha, não um antes. Um salto é um quadro desenhado
  // só: não alimenta a guarda de desempenho da página (que mede quadros desenhados em sequência).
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
  // Rolagem roteirizada do começo ao fim da trilha, um passo por quadro, medindo o tempo entre
  // quadros, se a rolagem pulou (scrollY diferente do pedido no quadro anterior), o quadro em que
  // a guarda da página desligou a cena (se desligou) e o veredito dela (data-guarda).
  const rolagemRoteirizada = (quadros = 150) => avaliar(`(async () => {${FUNCOES}
    const r = secao.getBoundingClientRect();
    const ini = Math.ceil(r.top + scrollY), fim = Math.ceil(r.top + scrollY + r.height - palco.offsetHeight);
    scrollTo({ top: ini, behavior: 'instant' });
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    const tempos = [];
    let saltos = 0, parouNoQuadro = null, alvo = ini;
    let antes = await new Promise((ok) => requestAnimationFrame(ok));
    for (let i = 1; i <= ${quadros}; i++) {
      if (Math.abs(scrollY - alvo) > 1) saltos++;
      alvo = ini + Math.round(((fim - ini) * i) / ${quadros});
      scrollTo({ top: alvo, behavior: 'instant' });
      const agora = await new Promise((ok) => requestAnimationFrame(ok));
      tempos.push(agora - antes);
      antes = agora;
      if (parouNoQuadro === null && secao.classList.contains('porta3d--estatica')) parouNoQuadro = i;
    }
    const q = (lista, f) => { const o = [...lista].sort((a, b) => a - b); return o.length ? +o[Math.min(o.length - 1, Math.floor(f * o.length))].toFixed(1) : null; };
    const antesDaTroca = parouNoQuadro === null ? tempos : tempos.slice(0, parouNoQuadro);
    return { quadros: tempos.length, p50Ms: q(tempos, 0.5), p95Ms: q(tempos, 0.95), maxMs: +Math.max(...tempos).toFixed(1), saltos,
      pFinal: secao.style.getPropertyValue('--p'), parouNoQuadro,
      antesDaTroca: { quadros: antesDaTroca.length, p50Ms: q(antesDaTroca, 0.5), p95Ms: q(antesDaTroca, 0.95) }, guarda: guarda() };
  })()`);
  const medidas = () => avaliar(`(() => {
    const m = window.__porta3dCheck;
    return m ? { tarefasLongas: m.longas.length, tarefasLongasMs: Math.round(m.longas.reduce((a, b) => a + b, 0)), lcp: m.lcp, cls: +m.cls.toFixed(4), deslocamentos: m.deslocamentos } : null;
  })()`);
  // Navega com o módulo da página segurado pela interceptação de rede (Fetch): `aoPausar` roda com
  // o documento já pintado e o módulo ainda por chegar; depois a resposta é liberada. Devolve se o
  // módulo foi mesmo interceptado.
  const irComModuloPausado = async (aoPausar) => {
    await c('Fetch.enable', { patterns: [{ urlPattern: PADRAO_MODULO, requestStage: 'Request' }] });
    const pausa = new Promise((ok) => {
      const f = (m) => { if (m.sessionId === s && m.method === 'Fetch.requestPaused') { ouvintes.delete(f); ok(m.params); } };
      ouvintes.add(f);
    });
    const carregando = ir().catch((e) => e);
    const pausado = await Promise.race([pausa, espera(8000).then(() => null)]);
    const interceptado = !!pausado && MODULO_PAGINA.test(pausado.request.url);
    if (interceptado) await aoPausar();
    if (pausado) await c('Fetch.continueRequest', { requestId: pausado.requestId });
    const resultado = await carregando;
    if (resultado instanceof Error) throw resultado;
    await c('Fetch.disable');
    return interceptado;
  };
  // Espera o script inline escolher o caminho (a seção ganha porta3d--ativa ou porta3d--estatica).
  const esperarCaminho = async () => {
    for (let t = 0; t < 5000; t += 50) {
      const classes = await avaliar(`document.querySelector('[data-porta3d]')?.className ?? ''`);
      if (/porta3d--(ativa|estatica)/.test(classes)) return classes;
      await espera(50);
    }
    return null;
  };
  // h1 e botões rolados até o centro da janela, um a um, e medidos lá.
  const rolarAte = () => avaliar(`(() => {${FUNCOES}
    const medir = (el) => { el.scrollIntoView({ block: 'center', behavior: 'instant' }); return ver(el); };
    return { h1: medir(secao.querySelector('h1')), ctaWhatsapp: medir(texto.querySelector('.botao--ambar')), ctaDiagnostico: medir(texto.querySelector('.botao--contorno')) };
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
  const visiveis = (onde, e, momento) => {
    for (const k of ['h1', 'ctaWhatsapp', 'ctaDiagnostico'])
      conferir(onde, e[k]?.visivel && e[k].naJanela && e[k].descoberto, `${k} ${momento} fora da janela ou coberto (${e[k]?.cobertoPor ?? 'sem caixa'})`);
  };

  // ================= execução principal: SwiftShader =================
  resumo.navegador = await lancar(FLAGS.swiftshader);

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
      const m0 = await metricas();
      const aoCarregar = await medidas();
      const gpu = await renderizador();
      conferir(onde, aoCarregar !== null, 'observadores de desempenho ausentes');
      const e0 = await estado();
      conferir(onde, pronta, 'porta3d--pronta não apareceu');
      conferir(onde, e0.canvas, 'canvas ausente em [data-palco3d]');
      conferir(onde, e0.classes.includes('porta3d--ativa') && !e0.classes.includes('porta3d--estatica'), `classes inesperadas: ${e0.classes}`);
      conferir(onde, e0.opacidadeTexto > 0.9, `texto apagado em p 0 (opacidade ${e0.opacidadeTexto})`);
      visiveis(onde, e0, 'em p 0');
      conferirUsabilidade(onde, e0.usabilidade, 'p 0');

      // Estados para a imagem e para o texto (saltos: a cena segue ligada, a guarda não entra).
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
      visiveis(onde, eFim, 'em p 1');
      conferirUsabilidade(onde, eFim.usabilidade, 'p 1');
      conferir(onde, eFim.canvas && !eFim.classes.includes('porta3d--estatica'), `a cena desligou antes da rolagem roteirizada (classes ${eFim.classes}, guarda ${JSON.stringify(eFim.guarda)})`);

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

      // Rolagem roteirizada pela seção inteira: desempenho e guarda da página, julgada só pela
      // mediana que ela mesma mediu: desliga a cena se, e só se, a mediana passou de 50 ms. (A
      // troca garantida fica no cenário 5, com rAF lento.)
      const mAntes = await metricas();
      const antesDaRolagem = await medidas();
      const rolagem = await rolagemRoteirizada();
      await espera(1000); // a ilustração volta pelo cross-fade de 0,7 s
      const mDepois = await metricas();
      const depoisDaRolagem = await medidas();
      const eGuarda = await estado();
      r.capturas.push((await foto(`${largura}-3d-depois-da-rolagem`)).arquivo);
      conferir(onde, !ehHardware(gpu), `a execução principal não está no SwiftShader (${gpu?.renderizador})`);
      conferir(onde, rolagem.saltos === 0, `a rolagem pulou ${rolagem.saltos} vez(es) na rolagem roteirizada`);
      const g = eGuarda.guarda;
      conferir(onde, g.resultado !== null && g.quadroMs !== null, `a guarda não decidiu na rolagem roteirizada (${JSON.stringify(g)})`);
      const deviaParar = g.quadroMs > LIMITE_GUARDA_MS;
      conferir(onde, (g.resultado === 'parou') === deviaParar && (rolagem.parouNoQuadro !== null) === deviaParar,
        `guarda "${g.resultado}" (parou no quadro ${rolagem.parouNoQuadro}) com mediana ${g.quadroMs} ms e limite ${LIMITE_GUARDA_MS} ms`);
      if (deviaParar) {
        conferir(onde, eGuarda.classes.includes('porta3d--estatica') && eGuarda.classes.includes('porta3d--ativa') && !eGuarda.classes.includes('porta3d--pronta') && !eGuarda.canvas,
          `depois da guarda: classes ${eGuarda.classes}, canvas ${eGuarda.canvas}`);
        conferir(onde, eGuarda.opacidadeTexto > 0.9, `texto apagado depois da guarda (opacidade ${eGuarda.opacidadeTexto})`);
        conferir(onde, avisos.some((a) => a.startsWith('console.info:') && a.includes('Quadro mediano')), `a guarda não avisou por console.info (avisos: ${avisos.join(' | ') || 'nenhum'})`);
      } else {
        conferir(onde, eGuarda.classes.includes('porta3d--pronta') && !eGuarda.classes.includes('porta3d--estatica') && eGuarda.canvas && Number(rolagem.pFinal) === 1,
          `guarda passou mas a cena não seguiu (classes ${eGuarda.classes}, canvas ${eGuarda.canvas}, p final ${rolagem.pFinal})`);
      }

      const cena = pedidosCena();
      conferir(onde, cena.length > 0, 'o chunk da cena não foi pedido');
      conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
      const arquivoCena = cena[0] && join(dist, new URL(cena[0].url).pathname);
      const fonteCena = arquivoCena && existsSync(arquivoCena) ? readFileSync(arquivoCena) : null;
      r['3d'] = {
        pronta,
        renderizador: gpu,
        p0: e0,
        p02: { p: estados[0.2].p, opacidadeTexto: estados[0.2].opacidadeTexto },
        p05: { p: eMeio.p, opacidadeTexto: eMeio.opacidadeTexto },
        p1: { p: eFim.p, opacidadeTexto: eFim.opacidadeTexto, estatisticas: eFim.estatisticas, usabilidade: eFim.usabilidade },
        depoisDaSecao: { p: eDepois.p },
        imagem,
        guarda: { limiteMs: LIMITE_GUARDA_MS, rolagem, depois: { classes: eGuarda.classes, canvas: eGuarda.canvas, guarda: eGuarda.guarda, opacidadeTexto: eGuarda.opacidadeTexto, scrollY: eGuarda.scrollY }, avisos: [...avisos] },
        desempenho: {
          origem: 'SwiftShader (headless), não aparelho',
          aoCarregar: { ...emMs(m0), ...aoCarregar },
          rolagem: { ...emMs(mDepois, mAntes), quadros: rolagem.quadros, p50Ms: rolagem.p50Ms, p95Ms: rolagem.p95Ms, maxMs: rolagem.maxMs, antesDaTroca: rolagem.antesDaTroca,
            tarefasLongas: (depoisDaRolagem?.tarefasLongas ?? 0) - (antesDaRolagem?.tarefasLongas ?? 0),
            tarefasLongasMs: (depoisDaRolagem?.tarefasLongasMs ?? 0) - (antesDaRolagem?.tarefasLongasMs ?? 0), clsAcumulado: depoisDaRolagem?.cls ?? null },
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
    // Classes esperadas: estático de uma tela (sem porta3d--ativa) quando a escolha vem do script
    // inline; sem JS nenhuma das duas; "movimento reduzido tardio" (ligado depois do script inline
    // e antes de o módulo chegar) para a cena pelo módulo, que mantém a trilha: ativa + estatica.
    const classesEsperadas = {
      'movimento reduzido': (k) => k.includes('porta3d--estatica') && !k.includes('porta3d--ativa'),
      'sem JavaScript': (k) => !/porta3d--(ativa|estatica)/.test(k),
      'sem WebGL2': (k) => k.includes('porta3d--estatica') && !k.includes('porta3d--ativa'),
      'movimento reduzido tardio': (k) => k.includes('porta3d--estatica') && k.includes('porta3d--ativa'),
    };
    const chaves = { 'movimento reduzido': 'reduzido', 'sem JavaScript': 'semJs', 'sem WebGL2': 'semWebgl2', 'movimento reduzido tardio': 'reduzidoTardio' };
    for (const modo of Object.keys(classesEsperadas)) {
      const onde = `${tela} ${modo}`;
      const semJs = modo === 'sem JavaScript';
      const semWebgl2 = modo === 'sem WebGL2';
      const tardio = modo === 'movimento reduzido tardio';
      await novaAba({ largura, altura });
      let layout = null;
      let modulo = null;
      let interceptado = false;
      let caminhoAntes = null;
      if (semJs) {
        await c('Emulation.setScriptExecutionDisabled', { value: true });
        await ir(PAGINA, { comJs: false });
      } else if (semWebgl2) {
        // WebGL2 some antes do script inline e o módulo da página é segurado 1,5 s: a primeira
        // pintura (e as fontes) vêm antes dele, e o layout não pode mudar quando ele chega.
        await c('Page.addScriptToEvaluateOnNewDocument', { source: SEM_WEBGL2 });
        await c('Page.addScriptToEvaluateOnNewDocument', { source: REGISTRO_LAYOUT });
        interceptado = await irComModuloPausado(async () => {
          await espera(1500);
          await avaliar(`window.__porta3dLayout.medir('antesDoModulo')`);
        });
      } else if (tardio) {
        // O script inline escolhe o caminho 3D; "reduzir movimento" liga com o módulo ainda por
        // chegar. O módulo precisa conferir de novo: chunk da cena nunca pedido, seção parada e
        // layout no lugar.
        await c('Page.addScriptToEvaluateOnNewDocument', { source: REGISTRO_LAYOUT });
        interceptado = await irComModuloPausado(async () => {
          caminhoAntes = await esperarCaminho();
          await c('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
          await espera(300);
          await avaliar(`window.__porta3dLayout.medir('antesDoModulo')`);
        });
      } else {
        await c('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
        await ir();
      }
      await espera(2600); // passa do timeout de 2 s do carregamento ocioso: nada pode chegar
      const e = await estado();
      r.capturas.push((await foto(`${largura}-${semJs ? 'sem-js' : semWebgl2 ? 'sem-webgl2' : tardio ? 'reduzido-tardio' : 'reduzido'}`)).arquivo);
      // Botões fora da primeira tela (celular sem JS: menu aberto em cima) contam depois de rolados até eles.
      const rolados = await rolarAte();
      const cena = pedidosCena();
      conferir(onde, cena.length === 0, `chunk da cena pedido: ${cena.map((p) => p.url).join(', ')}`);
      conferir(onde, !e.canvas, 'canvas presente no caminho estático');
      conferir(onde, classesEsperadas[modo](e.classes), `classes inesperadas: ${e.classes}`);
      for (const k of ['h1', 'ctaWhatsapp', 'ctaDiagnostico'])
        conferir(onde, visivelDeVerdade(rolados[k]), `${k} invisível ou coberto (${rolados[k]?.cobertoPor ?? JSON.stringify(rolados[k])})`);
      conferirUsabilidade(onde, e.usabilidade, 'primeira tela');
      conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
      const registro = { classes: e.classes, chunkCena: cena.length, usabilidade: e.usabilidade,
        primeiraTela: { h1: e.h1, ctaWhatsapp: e.ctaWhatsapp, ctaDiagnostico: e.ctaDiagnostico }, rolados, erros: [...erros] };
      if (tardio) {
        layout = await avaliar(`(() => { const { medir, ...resto } = window.__porta3dLayout; return resto; })()`);
        conferir(onde, interceptado, 'o módulo da página não foi interceptado (padrão do Fetch sem correspondência)');
        conferir(onde, caminhoAntes?.includes('porta3d--ativa'), `o script inline não tinha escolhido o caminho 3D antes de ligar o movimento reduzido (${caminhoAntes})`);
        conferir(onde, avisos.some((a) => a.startsWith('console.info:') && a.includes('Movimento reduzido')), `o módulo não avisou por console.info (avisos: ${avisos.join(' | ') || 'nenhum'})`);
        for (const [a, b] of [['antesDoModulo', 'load']]) {
          if (!layout[a] || !layout[b]) { falhar(onde, `registro de layout ausente: ${!layout[a] ? a : b}`); continue; }
          conferir(onde, Math.abs(layout[a].alturaDocumento - layout[b].alturaDocumento) <= 1, `altura do documento mudou de ${a} (${layout[a].alturaDocumento}) para ${b} (${layout[b].alturaDocumento})`);
          conferir(onde, desvio(layout[a].h1, layout[b].h1) <= 1, `caixa do h1 mudou de ${a} ${JSON.stringify(layout[a].h1)} para ${b} ${JSON.stringify(layout[b].h1)}`);
        }
        registro.caminhoAntes = caminhoAntes;
        registro.layout = { antesDoModulo: layout.antesDoModulo, load: layout.load };
        registro.moduloDaPagina = { interceptado };
        registro.avisos = [...avisos];
      }
      if (semWebgl2) {
        layout = await avaliar(`(() => { const { medir, ...resto } = window.__porta3dLayout; return resto; })()`);
        modulo = await avaliar(`performance.getEntriesByType('resource').filter((e) => /teste-3d\\.astro_astro_type_script/.test(e.name))
          .map((e) => ({ url: new URL(e.name).pathname, inicioMs: Math.round(e.startTime), fimMs: Math.round(e.responseEnd) }))`);
        const q = layout.primeiroQuadro;
        conferir(onde, interceptado, 'o módulo da página não foi interceptado (padrão do Fetch sem correspondência)');
        conferir(onde, q && q.classes.includes('porta3d--estatica') && !q.classes.includes('porta3d--ativa'), `o primeiro quadro não nasceu estático (classes ${q?.classes})`);
        conferir(onde, q && modulo[0] && q.t < modulo[0].fimMs, `o módulo chegou (${modulo[0]?.fimMs} ms) antes do primeiro quadro (${q?.t} ms): a prova não vale`);
        // Altura do documento: igual do primeiro quadro ao load. Caixa do h1: igual do primeiro quadro
        // já com as fontes da marca até o load (o primeiro quadro cru entra na comparação quando as
        // fontes já estavam prontas nele; se não, a troca de fonte, que é do site inteiro e não do
        // caminho 3D, fica registrada em trocaDeFonte).
        const pares = [['primeiroQuadroComFontes', 'antesDoModulo'], ['antesDoModulo', 'domContentLoaded'], ['domContentLoaded', 'load']];
        if (q?.fontesProntas) pares.unshift(['primeiroQuadro', 'antesDoModulo']);
        else registro.trocaDeFonte = { nota: 'fontes da marca ainda carregando no primeiro quadro: a caixa do h1 pode mudar com a fonte (comportamento do site inteiro, não do caminho 3D)',
          primeiroQuadro: q?.h1 ?? null, comFontes: layout.primeiroQuadroComFontes?.h1 ?? null };
        for (const [a, b] of [['primeiroQuadro', 'load'], ...pares]) {
          if (!layout[a] || !layout[b]) { falhar(onde, `registro de layout ausente: ${!layout[a] ? a : b}`); continue; }
          conferir(onde, Math.abs(layout[a].alturaDocumento - layout[b].alturaDocumento) <= 1, `altura do documento mudou de ${a} (${layout[a].alturaDocumento}) para ${b} (${layout[b].alturaDocumento})`);
          if (a !== 'primeiroQuadro' || b !== 'load')
            conferir(onde, desvio(layout[a].h1, layout[b].h1) <= 1, `caixa do h1 mudou de ${a} ${JSON.stringify(layout[a].h1)} para ${b} ${JSON.stringify(layout[b].h1)}`);
        }
        registro.layout = layout;
        registro.moduloDaPagina = { interceptado, atrasoMs: 1500, recursos: modulo };
        registro.cls = (await medidas())?.cls ?? null;
      }
      r[chaves[modo]] = registro;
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
      const inicioVolta = Date.now(); // o prazo conta desde antes do loseContext
      const perdeu = await avaliar(`(() => {
        const cv = document.querySelector('[data-palco3d] canvas');
        const gl = cv && (cv.getContext('webgl2') || cv.getContext('webgl'));
        const ext = gl && gl.getExtension('WEBGL_lose_context');
        if (!ext) return false;
        ext.loseContext();
        return true;
      })()`);
      // A ilustração volta pelo cross-fade de 0,7 s; sob carga ele atrasa, então espera com prazo:
      // mínimo de 900 ms depois do loseContext ter voltado (como antes) e no máximo 4 s desde antes dele,
      // conferindo a cada 100 ms.
      const fimDaPerda = Date.now();
      const volta = await esperarComPrazo((resta) => comLimite(avaliar(`(() => {${FUNCOES}
        const fig = secao.querySelector('.porta3d__figura');
        return getComputedStyle(fig).display !== 'none' && opac(fig) > 0.9;
      })()`), resta), { inicio: inicioVolta, inicioMinimo: fimDaPerda, minimoMs: 900, prazoMs: 4000 });
      volta.perdaMs = fimDaPerda - inicioVolta;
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
      visiveis(onde, depois, 'depois da perda');
      conferir(onde, volta.ok && depois.figura.visivel && depois.figura.opacidade > 0.9, `ilustração não voltou (opacidade ${depois.figura.opacidade})`);
      conferir(onde, !depois.dicaVisivel, 'a dica de rolagem reapareceu');
      conferir(onde, fFoco.dentro && visivelDeVerdade(fFoco), `botão com foco depois da perda invisível ou coberto (${JSON.stringify(fFoco)})`);
      conferir(onde, Math.abs(fFoco.scrollY - antes.scrollY) <= 1, `o foco depois da perda rolou a página de ${antes.scrollY} para ${fFoco.scrollY}`);
      conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
      r.perdaDeContexto[`p${p}`] = { antes, depois, voltaDaIlustracao: volta, foco: fFoco, erros: [...erros] };
    }

    // ---------- 5. guarda forçada ----------
    // Cada requestAnimationFrame custa ATRASO_RAF_MS de espera ocupada (injetado pelo check): os
    // quadros desenhados passam do limite em qualquer máquina e a guarda precisa desligar a cena,
    // mantendo a trilha (sem salto), com texto aceso, sem canvas e avisando por console.info.
    {
      const onde = `${tela} guarda forçada`;
      await novaAba({ largura, altura });
      await c('Page.addScriptToEvaluateOnNewDocument', { source: RAF_LENTO });
      await ir();
      const pronta = await esperarPronta();
      await espera(900);
      const rolagem = await rolagemRoteirizada();
      await espera(1000);
      const e = await estado();
      const captura = (await foto(`${largura}-guarda-forcada`)).arquivo;
      r.capturas.push(captura);
      conferir(onde, pronta, 'porta3d--pronta não apareceu com o rAF lento');
      conferir(onde, rolagem.parouNoQuadro !== null && e.guarda.resultado === 'parou', `a guarda não desligou a cena com rAF de ${ATRASO_RAF_MS} ms (guarda ${JSON.stringify(e.guarda)}, parou no quadro ${rolagem.parouNoQuadro})`);
      conferir(onde, e.guarda.quadroMs > LIMITE_GUARDA_MS && e.guarda.quadroMs >= ATRASO_RAF_MS, `mediana da guarda ${e.guarda.quadroMs} ms abaixo do esperado (limite ${LIMITE_GUARDA_MS} ms, atraso ${ATRASO_RAF_MS} ms)`);
      conferir(onde, e.classes.includes('porta3d--estatica') && e.classes.includes('porta3d--ativa') && !e.classes.includes('porta3d--pronta') && !e.canvas,
        `depois da guarda forçada: classes ${e.classes}, canvas ${e.canvas}`);
      conferir(onde, e.opacidadeTexto > 0.9, `texto apagado depois da guarda forçada (opacidade ${e.opacidadeTexto})`);
      conferir(onde, rolagem.saltos === 0, `a rolagem pulou ${rolagem.saltos} vez(es) com a guarda forçada`);
      conferir(onde, avisos.some((a) => a.startsWith('console.info:') && a.includes('Quadro mediano')), `a guarda não avisou por console.info (avisos: ${avisos.join(' | ') || 'nenhum'})`);
      conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
      r.guardaForcada = { atrasoRafMs: ATRASO_RAF_MS, pronta, rolagem, depois: { classes: e.classes, canvas: e.canvas, guarda: e.guarda, opacidadeTexto: e.opacidadeTexto }, avisos: [...avisos], captura, erros: [...erros] };
    }
  }

  // ---------- 6. a oferta precisa caber na tela presa ----------
  // Celular deitado, texto a 200% e rotação para deitado com o módulo ainda por chegar: o caminho
  // só pode ser o 3D se a oferta inteira cabe na tela presa (medida, com a trilha aplicada, como o
  // script inline faz); o h1 e os dois botões ficam inteiros na janela quando rolados até eles e
  // o Tab chega aos dois botões com foco visível.
  resumo.telasCurtas = {};
  for (const { largura, altura, fonte, girarPara } of CASOS_CURTOS) {
    const nome = `${largura}x${altura}${fonte ? ` texto ${fonte}` : ''}${girarPara ? ` girando para ${girarPara.largura}x${girarPara.altura}` : ''}`;
    const onde = `${nome} oferta`;
    await novaAba({ largura, altura });
    if (fonte) await c('Page.addScriptToEvaluateOnNewDocument', { source: fonteRaiz(fonte) });
    let caminhoAntes = null;
    if (girarPara) {
      await irComModuloPausado(async () => {
        caminhoAntes = await esperarCaminho();
        await c('Emulation.setDeviceMetricsOverride', { width: girarPara.largura, height: girarPara.altura, deviceScaleFactor: 1, mobile: true });
        await espera(300);
      });
    } else await ir();
    await espera(2600);
    const e = await estado();
    const medida = await avaliar(`(() => {${FUNCOES}
      // Mede a oferta com a trilha aplicada (a conta do script inline) e restaura as classes.
      const tinha = secao.className;
      secao.classList.add('porta3d--ativa');
      secao.classList.remove('porta3d--estatica');
      const fimDaOferta = texto.offsetTop + texto.offsetHeight;
      const m = { fimDaOferta, janela: innerHeight, cabe: fimDaOferta <= innerHeight, palcoNoCaminho3d: palco.offsetHeight, fonteRaizPx: parseFloat(getComputedStyle(document.documentElement).fontSize) };
      secao.className = tinha;
      return m;
    })()`);
    const captura = (await foto(`${largura}x${altura}${fonte ? '-texto200' : ''}${girarPara ? '-girado' : ''}-oferta`)).arquivo;
    const rolados = await rolarAte();
    // Teclado: Tab desde o topo até os dois botões, cada foco inteiro na janela e descoberto.
    await avaliar(`scrollTo({ top: 0, behavior: 'instant' }); document.activeElement && document.activeElement.blur && document.activeElement.blur();`);
    const paradas = [];
    const focados = new Set();
    for (let i = 0; i < 40 && focados.size < 2; i++) {
      await tab();
      await assentar();
      const f = await foco();
      if (!f.dentro) continue;
      paradas.push(f);
      if (f.el.includes('WhatsApp')) focados.add('ctaWhatsapp');
      if (f.el.includes('diagnóstico')) focados.add('ctaDiagnostico');
      conferir(onde, visivelDeVerdade(f), `foco em "${f.el}" invisível, fora da janela ou coberto (${JSON.stringify(f)})`);
    }
    const cena = pedidosCena();
    const estatica = e.classes.includes('porta3d--estatica');
    conferir(onde, estatica === !medida.cabe, `caminho "${e.classes}" com a oferta ${medida.cabe ? 'cabendo' : 'não cabendo'} na tela presa (fim da oferta ${medida.fimDaOferta} px, janela ${medida.janela} px)`);
    if (girarPara) conferir(onde, caminhoAntes?.includes('porta3d--ativa') && !e.classes.includes('porta3d--ativa') && estatica,
      `antes de girar: "${caminhoAntes}"; depois: "${e.classes}" (esperado caminho 3D antes e estático de uma tela depois)`);
    else conferir(onde, !estatica || !e.classes.includes('porta3d--ativa'), `estático escolhido no script inline deveria ser de uma tela: ${e.classes}`);
    conferir(onde, (cena.length === 0) === estatica, `chunk da cena ${cena.length ? 'pedido' : 'não pedido'} no caminho ${estatica ? 'estático' : '3D'}`);
    for (const k of ['h1', 'ctaWhatsapp', 'ctaDiagnostico'])
      conferir(onde, visivelDeVerdade(rolados[k]), `${k} não fica inteiro na janela ou está coberto (${JSON.stringify(rolados[k])})`);
    // Cabeçalho (em duas linhas com texto ampliado) sem cobrir nenhuma parte da oferta, fontes e botões.
    conferirUsabilidade(onde, e.usabilidade, 'primeira tela');
    conferir(onde, focados.size === 2, `o Tab não chegou aos dois botões (chegou a: ${[...focados].join(', ') || 'nenhum'})`);
    conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
    resumo.telasCurtas[nome] = { classes: e.classes, caminhoAntes, medida, chunkCena: cena.length, usabilidade: e.usabilidade, rolados, teclado: paradas, avisos: [...avisos], captura, erros: [...erros] };
  }

  // ================= execução acelerada: GPU da máquina, sem SwiftShader =================
  await fechar();
  contexto = null;
  s = null;
  const acel = (resumo.aceleracao = { flags: FLAGS.acelerada, navegador: null, hardware: null, exigenciaP50Ms: P50_HARDWARE_MS, nota: null, telas: {} });
  try {
    acel.navegador = await lancar(FLAGS.acelerada);
  } catch (e) {
    acel.hardware = false;
    acel.nota = `o Chrome acelerado não abriu (${e.message}); fluidez em hardware não medida`;
  }
  if (acel.navegador) {
    for (const { largura, altura } of TELAS) {
      const tela = `${largura}x${altura}`;
      const onde = `${tela} acelerada`;
      await novaAba({ largura, altura });
      await ir();
      const pronta = await esperarPronta();
      await espera(900);
      const gpu = await renderizador();
      const hardware = ehHardware(gpu);
      acel.hardware = acel.hardware === false ? false : hardware;
      const e0 = await estado();
      const rolagem = await rolagemRoteirizada();
      await espera(300);
      const eFim = await estado();
      const captura = (await foto(`${largura}-acelerada-fim`)).arquivo;
      conferir(onde, pronta && e0.canvas, 'cena não ficou pronta na execução acelerada');
      conferir(onde, rolagem.saltos === 0, `a rolagem pulou ${rolagem.saltos} vez(es) na rolagem roteirizada`);
      if (hardware) {
        conferir(onde, rolagem.p50Ms < P50_HARDWARE_MS, `p50 de ${rolagem.p50Ms} ms entre quadros na rolagem (exigido < ${P50_HARDWARE_MS} ms) em ${gpu.renderizador}`);
        conferir(onde, rolagem.parouNoQuadro === null && eFim.guarda.resultado === 'passou',
          `a guarda não passou no hardware (guarda ${JSON.stringify(eFim.guarda)}, parou no quadro ${rolagem.parouNoQuadro})`);
        conferir(onde, Number(rolagem.pFinal) === 1, `a rolagem roteirizada terminou em p ${rolagem.pFinal}`);
        conferir(onde, eFim.classes.includes('porta3d--pronta') && !eFim.classes.includes('porta3d--estatica') && eFim.canvas, `cena desligada no hardware: classes ${eFim.classes}`);
      } else {
        acel.nota = `sem renderizador de hardware nesta máquina (${gpu?.renderizador ?? 'sem contexto WebGL'}); p50 e guarda em hardware não exigidos`;
      }
      conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
      acel.telas[tela] = { pronta, renderizador: gpu, hardware, rolagem, guardaNoFim: eFim.guarda, classesNoFim: eFim.classes, captura, erros: [...erros] };
    }
  }
} catch (e) {
  falhar('execução', e?.stack ?? String(e));
} finally {
  await fechar();
  servidor.close();
}

resumo.ok = resumo.falhas.length === 0;
console.log(JSON.stringify(resumo, null, 2));
process.exitCode = resumo.ok ? 0 : 1;
