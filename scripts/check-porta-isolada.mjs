#!/usr/bin/env node
// Verificação da cena da porta 3D sozinha, no laboratório /teste-3d/lab/porta-isolada/ (tela cheia,
// sem véu, sem texto e sem a guarda de desempenho da /teste-3d/), a 1440x900 e 375x812 (celular,
// escala 2). Chrome headless com perfil temporário criado e apagado aqui (nunca o perfil do usuário),
// DevTools Protocol direto por WebSocket, servidor estático próprio de dist/. Sem dependências.
// Duas execuções do Chrome: SwiftShader (WebGL por software, roda em qualquer máquina) e acelerada
// (ANGLE D3D11, GPU de verdade quando houver); o renderizador vem do WEBGL_debug_renderer_info.
// Em cada execução e tela:
//  1. capturas em p 0, 0,3, 0,6, 0,75, 0,8, 0,85, 0,9 e 1 (um quadro novo desenhado antes de cada),
//     gravadas no diretório temporário do sistema com caminho absoluto e sha256, decodificadas aqui
//     (PNG com zlib) e medidas: luma média, fração âmbar (mesma regra do check-porta3d) e fração
//     quente (matiz âmbar, sem exigir saturação alta: o miolo claro da luz conta). Sondas da cena
//     no mesmo quadro (window.__lab.sondas): raios por uma grade 9x9 da tela acusam geometria antes
//     do plano near (corte); raios laterais dizem se a câmera está entre os batentes; distância da
//     câmera à folha e linha (z) da dobradiça. Exige: nada cortado pelo near em p nenhum; luma e
//     fração quente crescendo de p 0 a 0,3 e a 0,6 (a porta abre e a luz cresce); câmera entre os batentes em
//     p 0,85; câmera além da linha da folha em p 0,9 e 1; folha a 0,3 m ou mais da câmera de p 0,75
//     em diante; em p 1 o quadro é dominado pela luz (fração quente de 0,9 ou mais); números da cena
//     em p 0 (data-chamadas até 40, data-triangulos abaixo de 150 mil, pixel ratio até o teto);
//  2. contagem de renders (data-quadros do laboratório): o mesmo p três vezes, o mesmo tamanho de
//     janela de novo, eventos resize e um ResizeObserver disparado sem mudar clientWidth/Height
//     (padding no palco border-box) somam 0 renders; três p diferentes no mesmo quadro somam 1;
//     controle: mudar e voltar o tamanho de verdade soma 1 cada;
//  3. descarte com quadro pendente, três ciclos de montar/descartar: progresso com p novo e
//     descartar() no mesmo script (o requestAnimationFrame pedido e cancelado é contado por um
//     embrulho injetado antes do documento), 0 renders depois, nenhum canvas na página, data-*
//     da cena removidos, renderer.info.memory do renderer descartado em 0 geometrias, 0 programas e
//     texturas iguais às da linha de base (um renderer à parte com um MeshStandardMaterial, descartado:
//     o three.js r186 deixa contada a DFG_LUT, textura de módulo dos materiais PBR), e a memória de
//     cada montagem igual à da primeira;
//  4. perda de contexto (WEBGL_lose_context): aoFalhar chamado uma vez e nenhum render depois.
// Sem erro de console nem exceção em execução nenhuma; avisos do three.js também reprovam.
// Na execução acelerada sem GPU de verdade, o resumo diz isso e nada a mais é exigido dela.
// Inspeção visual: --inspecao <arquivo.json> com { "<nome da captura>": { "sha256", "nota" } }
// junta a nota de quem abriu as capturas ao resumo e confere se o sha256 ainda é o mesmo.
// Saída: resumo JSON no stdout; sai com código 1 em qualquer falha.
// Pré-requisito: "npm run build". Uso: node scripts/check-porta-isolada.mjs [--inspecao arquivo.json]
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
import { dist } from './lib/navegador.mjs';

const PAGINA = '/teste-3d/lab/porta-isolada/';
const TELAS = [
  { largura: 1440, altura: 900, escala: 1, movel: false, tetoRazao: 2 },
  { largura: 375, altura: 812, escala: 2, movel: true, tetoRazao: 1.5 },
];
const PS = [0, 0.3, 0.6, 0.75, 0.8, 0.85, 0.9, 1];
const FLAGS = {
  swiftshader: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  acelerada: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'],
};
const QUENTE_EM_P1 = 0.9;
const FOLGA_FOLHA_M = 0.3;
const CHAMADAS_MAX = 40;
const TRIANGULOS_MAX = 150000;
const ESPERA_MS = 30000; // teto de cada espera (carregar, desenhar, avaliar)

const iInsp = process.argv.indexOf('--inspecao');
const arquivoInspecao = iInsp > 0 ? resolve(process.argv[iInsp + 1] ?? '') : null;
const inspecao = arquivoInspecao && existsSync(arquivoInspecao) ? JSON.parse(readFileSync(arquivoInspecao, 'utf8')) : null;

if (!existsSync(join(dist, 'teste-3d', 'lab', 'porta-isolada', 'index.html'))) {
  console.error('dist/teste-3d/lab/porta-isolada/index.html não existe. Rode "npm run build" antes.');
  process.exit(1);
}

// ---------- PNG: decodificação com zlib (8 bits, sem entrelaçamento) ----------
function decodificarPng(buf) {
  let pos = 8;
  let largura, altura, profundidade, tipo, entrelacado;
  const partes = [];
  while (pos < buf.length) {
    const tam = buf.readUInt32BE(pos);
    const nome = buf.toString('latin1', pos + 4, pos + 8);
    const dados = buf.subarray(pos + 8, pos + 8 + tam);
    if (nome === 'IHDR') [largura, altura, profundidade, tipo, entrelacado] = [dados.readUInt32BE(0), dados.readUInt32BE(4), dados[8], dados[9], dados[12]];
    else if (nome === 'IDAT') partes.push(dados);
    else if (nome === 'IEND') break;
    pos += 12 + tam;
  }
  const canais = { 0: 1, 2: 3, 4: 2, 6: 4 }[tipo];
  if (profundidade !== 8 || !canais || entrelacado) throw new Error(`PNG não suportado (bits ${profundidade}, tipo ${tipo})`);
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
      else {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      }
      px[sai + i] = v & 255;
    }
  }
  return { largura, altura, canais, px };
}

// Âmbar: a mesma regra do check-porta3d (matiz perto da de #D9952B, saturado e aceso o bastante).
function ambar(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max < 77 || max === min || (max - min) / max < 0.4 || max !== r) return false;
  const h = 60 * ((g - b) / (max - min));
  return h >= 20 && h <= 52;
}
// Quente: matiz âmbar e aceso, saturação a partir de 0,15 (o miolo claro da luz também conta).
function quente(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max < 100 || max === min || (max - min) / max < 0.15 || max !== r) return false;
  const h = 60 * ((g - b) / (max - min));
  return h >= 15 && h <= 55;
}
function medir(img) {
  let soma = 0, ambares = 0, quentes = 0;
  const n = img.largura * img.altura;
  for (let i = 0; i < n; i++) {
    const k = i * img.canais;
    const [r, g, b] = img.canais >= 3 ? [img.px[k], img.px[k + 1], img.px[k + 2]] : [img.px[k], img.px[k], img.px[k]];
    soma += 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (ambar(r, g, b)) ambares++;
    if (quente(r, g, b)) quentes++;
  }
  return { lumaMedia: +(soma / n / 255).toFixed(4), fracaoAmbar: +(ambares / n).toFixed(4), fracaoQuente: +(quentes / n).toFixed(4), pixels: n };
}

// ---------- servidor estático de dist/ ----------
const tipos = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.glb': 'model/gltf-binary',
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
const pastaCapturas = mkdtempSync(join(tmpdir(), 'rov-porta-isolada-'));
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const comPrazo = (promessa, ms, oque) =>
  Promise.race([promessa, new Promise((_, erro) => setTimeout(() => erro(new Error(`tempo esgotado (${ms} ms): ${oque}`)), ms))]);

// Embrulho de requestAnimationFrame/cancelAnimationFrame injetado antes do documento: conta pedidos e
// cancelamentos para provar que havia um quadro pendente quando descartar() foi chamado.
const EMBRULHO_RAF = `(() => {
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
  window.__raf = { pedidos: 0, cancelados: 0 };
  window.requestAnimationFrame = (f) => { window.__raf.pedidos++; return raf(f); };
  window.cancelAnimationFrame = (id) => { if (id) window.__raf.cancelados++; return caf(id); };
})();`;

async function executar(nome, flags) {
  const perfil = mkdtempSync(join(tmpdir(), 'rov-porta-isolada-perfil-'));
  const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--hide-scrollbars', ...flags, 'about:blank'], { stdio: 'ignore' });
  let ws = null;
  const saida = { navegador: null, flags, renderizador: null, hardware: null, telas: {}, erros: [], avisos: [] };
  const falhas = [];
  const conferir = (onde, cond, msg) => {
    if (!cond) falhas.push(`${nome} ${onde}: ${msg}`);
    return Boolean(cond);
  };
  try {
    let porta, caminhoWs;
    for (let i = 0; i < 150 && !caminhoWs; i++) {
      await espera(100);
      try { [porta, caminhoWs] = readFileSync(join(perfil, 'DevToolsActivePort'), 'utf8').trim().split('\n'); } catch {}
    }
    if (!caminhoWs) throw new Error('Chrome não abriu a porta de depuração.');
    ws = new WebSocket(`ws://127.0.0.1:${porta}${caminhoWs}`);
    await comPrazo(new Promise((ok, erro) => { ws.onopen = ok; ws.onerror = erro; }), ESPERA_MS, 'WebSocket do DevTools');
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
      comPrazo(new Promise((ok, erro) => { const id = ++seq; pendentes.set(id, { ok, erro }); ws.send(JSON.stringify({ id, method, params, sessionId })); }), ESPERA_MS, method);
    saida.navegador = (await cdp('Browser.getVersion')).product;
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
    const { sessionId: s } = await cdp('Target.attachToTarget', { targetId, flatten: true });
    // Console: erros, exceções e avisos (avisos do three.js reprovam; os demais vão para o resumo).
    ouvintes.add((m) => {
      if (m.sessionId !== s) return;
      if (m.method === 'Runtime.consoleAPICalled' && ['error', 'assert', 'warning'].includes(m.params.type)) {
        const texto = `console.${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`;
        (m.params.type === 'warning' && !/THREE/.test(texto) ? saida.avisos : saida.erros).push(texto);
      } else if (m.method === 'Runtime.exceptionThrown') saida.erros.push(`exceção: ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`);
      else if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(m.params.entry.level)) {
        const texto = `log ${m.params.entry.level}: ${m.params.entry.text}${m.params.entry.url ? ` (${m.params.entry.url})` : ''}`;
        (m.params.entry.level === 'warning' && !/THREE/.test(texto) ? saida.avisos : saida.erros).push(texto);
      }
    });
    await cdp('Page.enable', {}, s);
    await cdp('Runtime.enable', {}, s);
    await cdp('Log.enable', {}, s);
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: EMBRULHO_RAF }, s);
    const avaliar = async (expressao) => {
      const r = await cdp('Runtime.evaluate', { expression: expressao, awaitPromise: true, returnByValue: true }, s);
      if (r.exceptionDetails) throw new Error(`avaliar: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
      return r.result.value;
    };
    const esperarAte = async (expressao, oque, ms = ESPERA_MS) => {
      const fim = Date.now() + ms;
      while (Date.now() < fim) {
        if (await avaliar(expressao)) return true;
        await espera(100);
      }
      throw new Error(`tempo esgotado (${ms} ms): ${oque}`);
    };
    const quadros = (n) => avaliar(`new Promise((ok) => { let i = 0; const f = () => (++i >= ${n} ? ok(true) : requestAnimationFrame(f)); requestAnimationFrame(f); })`);
    const estado = () => avaliar('__lab.estado()');
    /** Pede p e espera o render dele (quando p muda) e mais dois quadros. */
    const irPara = async (p) => {
      const antes = (await estado()).quadros;
      const mudou = await avaliar(`(() => { const a = __raf.pedidos; __lab.progresso(${p}); return __raf.pedidos > a; })()`);
      if (mudou) await esperarAte(`__lab.estado().quadros > ${antes}`, `render em p ${p}`);
      await quadros(2);
    };
    const metricas = (t, w = t.largura, h = t.altura) =>
      cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: t.escala, mobile: t.movel }, s);

    for (const t of TELAS) {
      const tela = `${t.largura}x${t.altura}`;
      const r = (saida.telas[tela] = { escala: t.escala, capturas: [], contagem: null, descarte: null, perdaDeContexto: null });
      const errosAntes = saida.erros.length;
      await metricas(t);
      await cdp('Page.navigate', { url: `${base}${PAGINA}?p=0` }, s);
      await esperarAte(`!!window.__lab && (__lab.estado().pronto === '1' || !!document.querySelector('[data-palco3d]').dataset.erro)`, 'primeiro quadro');
      const erroMontagem = await avaliar(`document.querySelector('[data-palco3d]').dataset.erro ?? null`);
      if (!conferir(tela, !erroMontagem, `montarPorta lançou: ${erroMontagem}`)) continue;
      await quadros(2);
      if (!saida.renderizador)
        saida.renderizador = await avaliar(`(() => { const gl = document.createElement('canvas').getContext('webgl2'); const d = gl && gl.getExtension('WEBGL_debug_renderer_info');
          return gl ? (d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) : null; })()`);

      // ---------- 1. capturas e sondas ----------
      for (const p of PS) {
        await irPara(p);
        const e = await estado();
        const sondas = await avaliar('__lab.sondas()');
        const { data } = await cdp('Page.captureScreenshot', { format: 'png' }, s);
        const buf = Buffer.from(data, 'base64');
        const nomeArq = `${nome}-${t.largura}-p${String(p).replace('.', '_')}.png`;
        const arquivo = join(pastaCapturas, nomeArq);
        writeFileSync(arquivo, buf);
        const sha256 = createHash('sha256').update(buf).digest('hex');
        const nota = inspecao?.[nomeArq];
        r.capturas.push({ p, arquivo, sha256, imagem: medir(decodificarPng(buf)), estatisticas: e.estatisticas, sondas,
          inspecaoVisual: nota ? { nota: nota.nota, sha256Inspecionado: nota.sha256, confere: nota.sha256 === sha256 } : null });
      }
      const em = (p) => r.capturas.find((c) => c.p === p);
      const onde = (p) => `${tela} p ${p}`;
      for (const c of r.capturas) conferir(onde(c.p), c.sondas && !c.sondas.near.cortadoPeloNear, `geometria antes do plano near (profundidade ${c.sondas?.near.profundidadeMinima}, near ${c.sondas?.camera.near})`);
      // A luz cresce com a abertura: luma e fração quente sobem de p 0 a 0,3 e a 0,6. A fração âmbar
      // (saturada) vai no resumo mas não decide: em p 0 a folha fechada, iluminada de âmbar escuro,
      // conta inteira; aberta, ela gira para longe da luz do vão e o lugar dela é tomado pelo corredor,
      // mais claro e menos saturado, então essa fração pode ficar parada enquanto a luz cresce.
      for (const k of ['lumaMedia', 'fracaoQuente'])
        conferir(tela, em(0.3).imagem[k] > em(0).imagem[k] && em(0.6).imagem[k] > em(0.3).imagem[k],
          `${k} não cresce com a abertura (p 0 ${em(0).imagem[k]}, p 0,3 ${em(0.3).imagem[k]}, p 0,6 ${em(0.6).imagem[k]})`);
      conferir(onde(0.85), em(0.85).sondas.batentes.entreOsBatentes, `câmera fora do vão (laterais ${JSON.stringify(em(0.85).sondas.batentes)})`);
      for (const p of [0.9, 1]) conferir(onde(p), em(p).sondas.folha.passouLinhaDaFolha, `câmera aquém da linha da folha (câmera z ${em(p).sondas.camera.z}, dobradiça z ${em(p).sondas.folha.dobradica?.z})`);
      for (const p of [0.75, 0.8, 0.85, 0.9, 1]) conferir(onde(p), em(p).sondas.folha.folgaMinima >= FOLGA_FOLHA_M, `folha a ${em(p).sondas.folha.folgaMinima} m da câmera (mínimo ${FOLGA_FOLHA_M})`);
      conferir(onde(1), em(1).imagem.fracaoQuente >= QUENTE_EM_P1, `quadro final pouco dominado pela luz (fração quente ${em(1).imagem.fracaoQuente}, mínimo ${QUENTE_EM_P1})`);
      const e0 = em(0).estatisticas;
      conferir(onde(0), Number(e0.chamadas) > 0 && Number(e0.chamadas) <= CHAMADAS_MAX, `chamadas ${e0.chamadas} (máximo ${CHAMADAS_MAX})`);
      conferir(onde(0), Number(e0.triangulos) > 0 && Number(e0.triangulos) < TRIANGULOS_MAX, `triângulos ${e0.triangulos} (máximo ${TRIANGULOS_MAX})`);
      conferir(onde(0), Number(e0.razaoPixels) > 0 && Number(e0.razaoPixels) <= t.tetoRazao, `pixel ratio ${e0.razaoPixels} (teto ${t.tetoRazao})`);

      // ---------- 2. contagem de renders ----------
      const c = {};
      const delta = async (oque, fazer, nQuadros = 4) => {
        const antes = await estado();
        await fazer();
        await quadros(nQuadros);
        const depois = await estado();
        c[oque] = { renders: depois.quadros - antes.quadros, resizeObserver: depois.redimensionamentos - antes.redimensionamentos };
        return c[oque];
      };
      await delta('mesmoP3x', () => avaliar('__lab.progresso(1); __lab.progresso(1); __lab.progresso(1)'));
      await delta('mesmoTamanhoDeJanela2x', async () => { await metricas(t); await metricas(t); });
      await delta('eventosResize3x', () => avaliar(`for (let i = 0; i < 3; i++) dispatchEvent(new Event('resize'))`));
      const pad = await delta('resizeObserverSemMudarTamanho', async () => {
        await avaliar(`document.querySelector('[data-palco3d]').style.padding = '1px'`);
        await quadros(3);
        await avaliar(`document.querySelector('[data-palco3d]').style.padding = ''`);
      }, 3);
      await delta('tresPNoMesmoQuadro', () => avaliar('__lab.progresso(0.41); __lab.progresso(0.42); __lab.progresso(0.43)'));
      await delta('controleMudarTamanho', async () => { await metricas(t, t.largura - 40, t.altura - 40); await quadros(3); }, 3);
      await delta('controleVoltarTamanho', async () => { await metricas(t); await quadros(3); }, 3);
      r.contagem = c;
      conferir(tela, c.mesmoP3x.renders === 0, `o mesmo p três vezes somou ${c.mesmoP3x.renders} renders`);
      conferir(tela, c.mesmoTamanhoDeJanela2x.renders === 0, `o mesmo tamanho de janela somou ${c.mesmoTamanhoDeJanela2x.renders} renders`);
      conferir(tela, c.eventosResize3x.renders === 0, `eventos resize somaram ${c.eventosResize3x.renders} renders`);
      conferir(tela, pad.resizeObserver >= 1 && pad.renders === 0, `ResizeObserver sem mudar tamanho: ${pad.resizeObserver} callbacks, ${pad.renders} renders (esperado 1 ou mais e 0)`);
      conferir(tela, c.tresPNoMesmoQuadro.renders === 1, `três p no mesmo quadro somaram ${c.tresPNoMesmoQuadro.renders} renders (esperado 1)`);
      conferir(tela, c.controleMudarTamanho.renders === 1 && c.controleVoltarTamanho.renders === 1,
        `controle de tamanho: ${c.controleMudarTamanho.renders} e ${c.controleVoltarTamanho.renders} renders (esperado 1 e 1)`);

      // ---------- 3. descarte com quadro pendente, três ciclos ----------
      const linhaDeBase = await avaliar('__lab.linhaDeBase()');
      const ciclos = [];
      for (let ciclo = 1; ciclo <= 3; ciclo++) {
        if (ciclo > 1) {
          const n = await avaliar('__lab.montar(0)');
          await esperarAte(`__lab.estado().pronto === '${n}'`, `pronto da montagem ${n}`);
          await quadros(2);
        }
        const memoriaMontada = await avaliar('__lab.memoria()');
        const antes = await estado();
        const corte = await avaliar(`(() => { const a = __raf.pedidos, b = __raf.cancelados;
          __lab.progresso(${0.5 + ciclo / 100});
          const pendente = __raf.pedidos > a;
          __lab.descartar();
          return { quadroPendente: pendente, cancelados: __raf.cancelados - b };
        })()`);
        await quadros(6);
        const depois = await estado();
        const memoriaDescartada = await avaliar('__lab.memoriaDescartado()');
        ciclos.push({ ciclo, ...corte, rendersDepois: depois.quadros - antes.quadros, canvasNaPagina: depois.canvasNaPagina, estatisticasDepois: depois.estatisticas, memoriaMontada, memoriaDescartada });
        const o = `${tela} descarte ${ciclo}`;
        conferir(o, corte.quadroPendente && corte.cancelados >= 1, `não havia quadro pendente cancelado (${JSON.stringify(corte)})`);
        conferir(o, depois.quadros === antes.quadros, `${depois.quadros - antes.quadros} renders depois de descartar()`);
        conferir(o, depois.canvasNaPagina === 0, `${depois.canvasNaPagina} canvas na página depois de descartar()`);
        conferir(o, Object.values(depois.estatisticas).every((v) => v === null), `data-* da cena ficaram no palco (${JSON.stringify(depois.estatisticas)})`);
        conferir(o, memoriaDescartada && memoriaDescartada.geometrias === 0 && memoriaDescartada.programas === 0 &&
          JSON.stringify(memoriaDescartada) === JSON.stringify(linhaDeBase.descartada),
          `renderer descartado em ${JSON.stringify(memoriaDescartada)}, linha de base ${JSON.stringify(linhaDeBase.descartada)}`);
        conferir(o, JSON.stringify(memoriaMontada) === JSON.stringify(ciclos[0].memoriaMontada), `memória da montagem ${JSON.stringify(memoriaMontada)} difere da primeira ${JSON.stringify(ciclos[0].memoriaMontada)}`);
      }
      r.descarte = { linhaDeBase, ciclos };

      // ---------- 4. perda de contexto ----------
      {
        const n = await avaliar('__lab.montar(0.5)');
        await esperarAte(`__lab.estado().pronto === '${n}'`, `pronto da montagem ${n}`);
        await quadros(2);
        const antes = await estado();
        await avaliar('__lab.perderContexto()');
        await esperarAte(`__lab.estado().falhas > ${antes.falhas}`, 'aoFalhar depois da perda de contexto', 5000).catch(() => {});
        await quadros(3);
        await avaliar('__lab.progresso(0.7); __lab.progresso(0.9)');
        await quadros(4);
        const depois = await estado();
        r.perdaDeContexto = { chamadasAoFalhar: depois.falhas - antes.falhas, rendersDepois: depois.quadros - antes.quadros };
        conferir(`${tela} contexto`, r.perdaDeContexto.chamadasAoFalhar === 1, `aoFalhar chamado ${r.perdaDeContexto.chamadasAoFalhar} vezes (esperado 1)`);
        conferir(`${tela} contexto`, r.perdaDeContexto.rendersDepois === 0, `${r.perdaDeContexto.rendersDepois} renders depois da perda de contexto`);
        await avaliar('__lab.descartar()');
        await quadros(2);
        r.perdaDeContexto.canvasDepoisDeDescartar = (await estado()).canvasNaPagina;
        conferir(`${tela} contexto`, r.perdaDeContexto.canvasDepoisDeDescartar === 0, 'canvas ficou depois de descartar() com o contexto perdido');
      }
      r.erros = saida.erros.slice(errosAntes);
    }
    conferir('console', saida.erros.length === 0, `erros no console: ${saida.erros.join(' | ')}`);
  } catch (e) {
    falhas.push(`${nome}: ${e.message}`);
  } finally {
    try { ws?.close(); } catch {}
    const saiu = proc.exitCode !== null ? Promise.resolve() : new Promise((ok) => proc.once('exit', ok));
    proc.kill();
    await Promise.race([saiu, espera(5000)]);
    await espera(300);
    try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch {}
  }
  saida.hardware = !!saida.renderizador && !/swiftshader|llvmpipe|softpipe|software|mesa offscreen|basic render/i.test(saida.renderizador);
  return { saida, falhas };
}

const resumo = {
  pagina: PAGINA,
  nota: 'Cena sozinha (sem véu nem texto). SwiftShader é WebGL por software: medidas de imagem e sondas valem; tempo não é de aparelho.',
  capturas: pastaCapturas,
  inspecaoVisual: inspecao ? { arquivo: arquivoInspecao } : 'pendente: abrir as capturas e rodar de novo com --inspecao <arquivo.json>',
  execucoes: {},
  falhas: [],
};
try {
  const sw = await executar('swiftshader', FLAGS.swiftshader);
  resumo.execucoes.swiftshader = sw.saida;
  resumo.falhas.push(...sw.falhas);
  if (sw.saida.hardware) resumo.falhas.push('swiftshader: a execução principal não está no SwiftShader');
  const acel = await executar('acelerada', FLAGS.acelerada);
  resumo.execucoes.acelerada = acel.saida;
  if (acel.saida.hardware) resumo.falhas.push(...acel.falhas);
  else acel.saida.nota = `sem renderizador de hardware nesta máquina (${acel.saida.renderizador ?? 'sem contexto WebGL'}); nada exigido desta execução (falhas dela: ${acel.falhas.length})`;
} catch (e) {
  resumo.falhas.push(e.message);
} finally {
  servidor.close();
}
if (inspecao) {
  const todas = Object.values(resumo.execucoes).flatMap((x) => Object.values(x.telas).flatMap((t) => t.capturas));
  resumo.inspecaoVisual.notas = todas.filter((c) => c.inspecaoVisual).length;
  resumo.inspecaoVisual.semNota = todas.filter((c) => !c.inspecaoVisual).map((c) => c.arquivo);
  resumo.inspecaoVisual.sha256Divergente = todas.filter((c) => c.inspecaoVisual && !c.inspecaoVisual.confere).map((c) => c.arquivo);
}
resumo.ok = resumo.falhas.length === 0;
console.log(JSON.stringify(resumo, null, 1));
process.exitCode = resumo.ok ? 0 : 1;
