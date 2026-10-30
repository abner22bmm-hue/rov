#!/usr/bin/env node
// Verificação da porta da viagem (src/scripts/viagem/porta.js) no laboratório /teste-3d/lab/porta/, que monta a
// porta numa cena de ensaio com o mesmo fundo, chão, luz principal, reflexos e enquadramento da porta aprovada.
// Chrome headless com perfil temporário criado e apagado aqui (nunca o perfil do usuário), DevTools Protocol
// direto por WebSocket, servidor estático próprio de dist/ (sem cache). Sem dependências.
// Duas execuções: SwiftShader (WebGL por software) e acelerada (ANGLE D3D11, GPU de verdade quando houver);
// o renderizador vem do WEBGL_debug_renderer_info. Telas 1440x900, 1366x768, 768x1024, 375x812 e 812x375.
// Em cada execução e tela:
//  1. referência: a porta aprovada (/teste-3d/lab/porta-isolada/?p=0, que monta src/scripts/porta3d.js) é
//     capturada e comparada pixel a pixel com o laboratório em t 0 (câmera de fora). Só registro: a porta da
//     viagem agora fica numa fachada branca (parede e chão claro de porta.js) e a aprovada no fundo escuro;
//  2. capturas em t 0, 0,3, 0,6 e 1 (câmera de fora) e, com t 1, a câmera no limiar (linha da folha) e 3 m
//     depois dele; PNG decodificado aqui e medido (luma média, fração âmbar com a regra do check-porta3d).
//     Exige a fachada clara em t 0 (luma média ≥ LUMA_FACHADA_MIN) e a fração âmbar crescendo de t 0 a 0,3 e a
//     0,6 e t 1 sem cair abaixo de t 0,6 (a luma do quadro inteiro, dominada pela fachada branca, não mede mais o
//     vão acendendo: fica só registrada); folha a 83° em t 1; chamadas de desenho (renderer.info, quadro inteiro,
//     com o chão de dentro e o fundo do ensaio) até CHAMADAS_MAX;
//  3. caminho da câmera (41 pontos de fora até 3 m além do limiar, t 1): em cada ponto a geometria visível
//     mais próxima fica além do canto do plano near (nada cortado em ponto nenhum da tela), o véu de luz
//     só brilha além do near, a folha fica a FOLGA_FOLHA_M ou mais e, no limiar, a câmera está entre os batentes;
//     o último ponto fica 3 m depois da linha da folha;
//  4. descarte: três ciclos criar/descartar só a porta com o ambiente de ensaio vivo (câmera de fora, toda malha
//     da porta desenhada e na GPU: uma geometria a mais por malha, no mínimo), renderer.info.memory
//     volta exatamente à linha de base do ambiente sem porta (geometrias, texturas, programas); três ciclos
//     de desmontar tudo, 0 canvas na página e o renderer descartado no piso do r186 (DFG_LUT); nenhum
//     createImageBitmap (a porta só usa canvas);
//  5. perda de contexto: o laboratório para (1 aviso, 0 renders depois) e a porta aceita atualizar() sem erro;
//  6. desempenho: 30 quadros seguidos com a câmera atravessando; intervalo p50/p95 e tempo de render().
//     Com renderizador de hardware, p50 do intervalo abaixo de P50_HARDWARE_MS; no SwiftShader só registro.
// Controles negativos (precisam reprovar a sonda): o near com a câmera dentro da faixa interna; o descarte com
// uma malha vazada; e, em cópias do build servidas em memória (o chunk da porta ou o do laboratório, achado pelo
// próprio trecho, com identificadores genéricos: a minificação muda os nomes a cada build), âmbar congelado,
// chamadas a mais, batentes fora, folha no caminho, fim curto, bitmap sem fechar, atraso ignorado, movimento
// ignorado e a cor da folha trocada (a diferença para o laboratório intacto).
// Sem erro de console nem exceção; avisos do three.js também reprovam.
// Inspeção visual: --inspecao <arquivo.json> com { "<execução>-<tela>": { "nota", "sha256": { "<arquivo>": "<sha>" } } }.
// Saída: resumo JSON no stdout; sai com código 1 em qualquer falha.
// Pré-requisito: "npm run build". Uso: node scripts/check-lab-porta.mjs [--inspecao arquivo.json] [--telas LxA,...]
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, normalize, resolve, sep } from 'node:path';
import { inflateSync } from 'node:zlib';
import { dist } from './lib/navegador.mjs';

const PAGINA = '/teste-3d/lab/porta/';
const REFERENCIA = '/teste-3d/lab/porta-isolada/';
const TELAS = [
  { largura: 1440, altura: 900, escala: 1, movel: false },
  { largura: 1366, altura: 768, escala: 1, movel: false },
  { largura: 768, altura: 1024, escala: 1, movel: false },
  { largura: 375, altura: 812, escala: 2, movel: true },
  { largura: 812, altura: 375, escala: 2, movel: true },
];
// --telas 1440x900,375x812 restringe as telas (para iterar; a verificação completa roda sem a opção).
const iTelas = process.argv.indexOf('--telas');
if (iTelas > 0) {
  const pedidas = (process.argv[iTelas + 1] ?? '').split(',');
  TELAS.splice(0, TELAS.length, ...TELAS.filter((t) => pedidas.includes(`${t.largura}x${t.altura}`)));
}
const TS = [0, 0.3, 0.6, 1];
const FLAGS = {
  swiftshader: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  acelerada: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'],
};
const DIF_PIXEL = 24; // nível (0 a 255) a partir do qual um pixel conta como diferente
const DIF_MEDIA_MAX = 1.5; // diferença média por canal, em níveis
const DIF_FRACAO_MAX = 0.005; // fração de pixels diferentes
const CHAMADAS_MAX = 12;
const LUMA_FACHADA_MIN = 0.5; // luma média (0 a 1) da captura em t 0: a fachada branca domina o quadro
const FOLGA_FOLHA_M = 0.3;
const P50_HARDWARE_MS = 34;
const FOLHA_Z = -0.15;
const ESPERA_MS = 30000;

const iInsp = process.argv.indexOf('--inspecao');
const arquivoInspecao = iInsp > 0 ? resolve(process.argv[iInsp + 1] ?? '') : null;
// Inspeção direta das capturas da rodada anterior (copiadas para /root/evid/cenario/lab-porta/ e abertas lá).
const notasPadrao = Object.fromEntries(TELAS.map(({ largura, altura }) => [`swiftshader-${largura}x${altura}`, {
  nota: 'Porta em grafite e âmbar na fachada branca: parede creme com juntas finas, rodapé recuado e sombra de contato em volta do pórtico; chão de pedra clara em placas. O vão acende em âmbar na abertura, mais forte embaixo, e aquece a parede em volta. No limiar vê-se a borda da folha à esquerda e o chão escuro de dentro; 3 m além, o interior escuro. Sem tons azuis, verdes ou roxos.',
  capturas: ['t0', 't0_3', 't0_6', 't1', 't1-limiar', 't1-alem3m'].map((e) => `/root/evid/cenario/lab-porta/swiftshader-${largura}x${altura}-${e}.png`),
}]));
const inspecao = arquivoInspecao && existsSync(arquivoInspecao) ? JSON.parse(readFileSync(arquivoInspecao, 'utf8')) : notasPadrao;

for (const p of [PAGINA, REFERENCIA])
  if (!existsSync(join(dist, ...p.split('/').filter(Boolean), 'index.html'))) {
    console.error(`dist${p}index.html não existe. Rode "npm run build" antes.`);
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
const rgb = (img, i) => {
  const k = i * img.canais;
  return img.canais >= 3 ? [img.px[k], img.px[k + 1], img.px[k + 2]] : [img.px[k], img.px[k], img.px[k]];
};
// Âmbar: a mesma regra do check-porta3d (matiz perto da de #D9952B, saturado e aceso o bastante).
function ambar(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max < 77 || max === min || (max - min) / max < 0.4 || max !== r) return false;
  const h = 60 * ((g - b) / (max - min));
  return h >= 20 && h <= 52;
}
function medir(img) {
  let soma = 0, ambares = 0;
  const n = img.largura * img.altura;
  for (let i = 0; i < n; i++) {
    const [r, g, b] = rgb(img, i);
    soma += 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (ambar(r, g, b)) ambares++;
  }
  return { lumaMedia: +(soma / n / 255).toFixed(4), fracaoAmbar: +(ambares / n).toFixed(4), pixels: n };
}
function diferenca(a, b) {
  if (a.largura !== b.largura || a.altura !== b.altura) return { mesmoTamanho: false };
  const n = a.largura * a.altura;
  let soma = 0, diferentes = 0, maxima = 0;
  for (let i = 0; i < n; i++) {
    const [r1, g1, b1] = rgb(a, i);
    const [r2, g2, b2] = rgb(b, i);
    const d = Math.max(Math.abs(r1 - r2), Math.abs(g1 - g2), Math.abs(b1 - b2));
    soma += Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
    if (d > DIF_PIXEL) diferentes++;
    if (d > maxima) maxima = d;
  }
  return { mesmoTamanho: true, mediaPorCanal: +(soma / n / 3).toFixed(4), fracaoDiferente: +(diferentes / n).toFixed(5), maxima };
}

// ---------- servidor estático de dist/ (sem cache; substituições em memória para o controle negativo) ----------
const tipos = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.glb': 'model/gltf-binary',
};
const substituicoes = new Map();
const servidor = createServer((req, res) => {
  let caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (caminho.endsWith('/')) caminho += 'index.html';
  const arquivo = normalize(join(dist, caminho));
  if (!arquivo.startsWith(dist) || !existsSync(arquivo) || statSync(arquivo).isDirectory()) {
    res.writeHead(404, { 'content-type': tipos['.html'], 'cache-control': 'no-store' });
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': tipos[extname(arquivo)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(substituicoes.get(arquivo) ?? readFileSync(arquivo));
});
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${servidor.address().port}`;

// Chunks que o laboratório carrega e que os controles negativos alteram em memória: o da porta da viagem
// (marcado pelo nome 'viagem-porta' e pela cor da folha) e o script da própria página do laboratório.
function chunksDoLaboratorio() {
  const pasta = join(dist, '_astro');
  const js = readdirSync(pasta).filter((f) => f.endsWith('.js')).map((f) => join(pasta, f));
  const porta = js.filter((f) => { const s = readFileSync(f, 'utf8'); return s.includes('viagem-porta') && s.includes('#4a3c2e'); });
  const html = readFileSync(join(dist, ...PAGINA.split('/').filter(Boolean), 'index.html'), 'utf8');
  const lab = js.filter((f) => html.includes(basename(f)) && readFileSync(f, 'utf8').includes('__lab'));
  if (porta.length !== 1) return { erro: `esperado 1 chunk com a porta da viagem, achados ${porta.length}` };
  if (lab.length !== 1) return { erro: `esperado 1 chunk do laboratório, achados ${lab.length}` };
  return { chunks: [porta[0], lab[0]] };
}
const nomeDoChunk = (caminho) => caminho.split(sep).slice(-2).join('/');
/** Troca `padrao` no único chunk do laboratório em que ele aparece; devolve a substituição a servir. */
function trocar(padrao, troca) {
  const achados = chunksDoLaboratorio();
  if (achados.erro) return achados;
  const alvos = achados.chunks.filter((f) => new RegExp(padrao.source, padrao.flags.replace('g', '')).test(readFileSync(f, 'utf8')));
  if (alvos.length !== 1) return { erro: `trecho ${padrao} em ${alvos.length} chunks (esperado 1)` };
  const original = readFileSync(alvos[0], 'utf8');
  const alterado = original.replace(padrao, troca);
  return { caminho: alvos[0], arquivo: nomeDoChunk(alvos[0]), conteudo: Buffer.from(alterado), mudou: alterado !== original };
}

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
const pastaCapturas = mkdtempSync(join(tmpdir(), 'rov-lab-porta-'));
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const comPrazo = (promessa, ms, oque) => {
  let timer;
  return Promise.race([promessa, new Promise((_, erro) => { timer = setTimeout(() => erro(new Error(`tempo esgotado (${ms} ms): ${oque}`)), ms); })]).finally(() => clearTimeout(timer));
};

// Conta pedidos de createImageBitmap (a porta não deve criar nenhum: só canvas).
const EMBRULHO = `(() => {
  window.__bitmaps = 0; window.__fechamentos = 0;
  if (window.ImageBitmap) { const fechar = ImageBitmap.prototype.close; ImageBitmap.prototype.close = function() { window.__fechamentos++; return fechar.call(this); }; }
  if (window.createImageBitmap) { const f = window.createImageBitmap.bind(window); window.createImageBitmap = (...a) => { window.__bitmaps++; return f(...a); }; }
})();`;

async function executar(nome, flags, { controleDeBuild = false } = {}) {
  const perfil = mkdtempSync(join(tmpdir(), 'rov-lab-porta-perfil-'));
  const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--hide-scrollbars', ...flags, 'about:blank'], { stdio: 'ignore' });
  let ws = null;
  const saida = { navegador: null, flags, renderizador: null, hardware: null, telas: {}, controles: {}, erros: [], avisos: [] };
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
    const cdp = (method, params = {}, sessionId, ms = ESPERA_MS) =>
      comPrazo(new Promise((ok, erro) => { const id = ++seq; pendentes.set(id, { ok, erro }); ws.send(JSON.stringify({ id, method, params, sessionId })); }), ms, method);
    saida.navegador = (await cdp('Browser.getVersion')).product;
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
    const { sessionId: s } = await cdp('Target.attachToTarget', { targetId, flatten: true });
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
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: EMBRULHO }, s);
    const avaliar = async (expressao, ms = ESPERA_MS) => {
      const r = await cdp('Runtime.evaluate', { expression: expressao, awaitPromise: true, returnByValue: true }, s, ms);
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
    const capturar = async (nomeArq) => {
      const { data } = await cdp('Page.captureScreenshot', { format: 'png' }, s);
      const buf = Buffer.from(data, 'base64');
      const arquivo = join(pastaCapturas, nomeArq);
      writeFileSync(arquivo, buf);
      return { arquivo, sha256: createHash('sha256').update(buf).digest('hex'), img: decodificarPng(buf) };
    };
    /** Muda t e c no laboratório e espera o render deles e mais dois quadros. */
    const irPara = async (t, c) => {
      const antes = (await estado()).quadros;
      await avaliar(`__lab.t(${t}); __lab.c(${c})`);
      await esperarAte(`__lab.estado().quadros > ${antes}`, `render em t ${t} c ${c}`);
      await quadros(2);
    };
    const metricas = (t) => cdp('Emulation.setDeviceMetricsOverride', { width: t.largura, height: t.altura, deviceScaleFactor: t.escala, mobile: t.movel }, s);
    const abrirLab = async (busca) => {
      await cdp('Page.navigate', { url: `${base}${PAGINA}${busca}` }, s);
      await esperarAte(`!!window.__lab && (__lab.estado().pronto === '1' || !!document.querySelector('[data-palco3d]').dataset.erro)`, 'primeiro quadro do laboratório');
      const erro = await avaliar(`document.querySelector('[data-palco3d]').dataset.erro ?? null`);
      if (erro) throw new Error(`laboratório não montou: ${erro}`);
      await quadros(2);
    };

    for (const t of TELAS) {
      const tela = `${t.largura}x${t.altura}`;
      const r = (saida.telas[tela] = { escala: t.escala, referencia: null, capturas: [], caminho: null, descarte: null, perdaDeContexto: null, desempenho: null });
      const errosAntes = saida.erros.length;
      const chaveInsp = `${nome}-${tela}`;
      try {
        await metricas(t);
        // ---------- 1. referência: a porta aprovada em p 0 ----------
        await cdp('Page.navigate', { url: `${base}${REFERENCIA}?p=0` }, s);
        await esperarAte(`(document.querySelector('[data-palco3d]')?.dataset.pronto === '1') || !!document.querySelector('[data-palco3d]')?.dataset.erro`, 'primeiro quadro da porta aprovada');
        await quadros(3);
        const ref = await capturar(`${nome}-${t.largura}x${t.altura}-aprovada-p0.png`);
        r.referencia = { arquivo: ref.arquivo, sha256: ref.sha256, imagem: medir(ref.img) };

        // ---------- 2. capturas ----------
        await abrirLab('?t=0&c=0');
        if (!saida.renderizador)
          saida.renderizador = await avaliar(`(() => { const gl = document.createElement('canvas').getContext('webgl2'); const d = gl && gl.getExtension('WEBGL_debug_renderer_info');
            return gl ? (d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) : null; })()`);
        // c do limiar: o ponto do caminho em que a câmera passa a linha da folha (amostrado fino, sem desenhar).
        const fino = await avaliar('__lab.posicoes(400)');
        const cLimiar = fino.find(([, z]) => z <= FOLHA_Z)?.[0] ?? 0.75;
        const estados = [...TS.map((v) => ({ nome: `t${String(v).replace('.', '_')}`, t: v, c: 0 })), { nome: 't1-limiar', t: 1, c: cLimiar }, { nome: 't1-alem3m', t: 1, c: 1 }];
        for (const e of estados) {
          await irPara(e.t, e.c);
          const est = await estado();
          const sondas = await avaliar('__lab.sondas()');
          const info = await avaliar('__lab.info()');
          const luzes = await avaliar('__lab.luzes()');
          const cap = await capturar(`${nome}-${tela}-${e.nome}.png`);
          const item = { estado: e.nome, t: e.t, c: e.c, arquivo: cap.arquivo, sha256: cap.sha256, imagem: medir(cap.img), estatisticas: est.estatisticas, info, luzes, sondas };
          if (e.nome === 't0') item.diferencaParaAprovada = diferenca(cap.img, ref.img);
          r.capturas.push(item);
        }
        const em = (n) => r.capturas.find((c) => c.estado === n);
        const luma0 = em('t0').imagem.lumaMedia;
        conferir(`${tela} t 0`, luma0 >= LUMA_FACHADA_MIN, `fachada clara esperada em t 0 (luma ${luma0}, mínimo ${LUMA_FACHADA_MIN})`);
        const [a, b, c, d] = ['t0', 't0_3', 't0_6', 't1'].map((n) => em(n).imagem.fracaoAmbar);
        conferir(tela, b > a && c > b && d >= c - 0.002, `fracaoAmbar não cresce com t (t 0 ${a}, 0,3 ${b}, 0,6 ${c}, 1 ${d})`);
        conferir(`${tela} t 1`, Math.abs(em('t1').info.anguloFolhaGraus - 83.08) < 0.1, `folha a ${em('t1').info.anguloFolhaGraus}° (esperado 83,08°)`);
        conferir(`${tela} t 0`, em('t0').info.anguloFolhaGraus === 0, `folha a ${em('t0').info.anguloFolhaGraus}° em t 0`);
        for (const c of r.capturas) {
          const n = Number(c.estatisticas.chamadas);
          conferir(`${tela} ${c.estado}`, n > 0 && n <= CHAMADAS_MAX, `chamadas ${c.estatisticas.chamadas} (máximo ${CHAMADAS_MAX})`);
          conferir(`${tela} ${c.estado}`, Number(c.estatisticas.razaoPixels) > 0 && Number(c.estatisticas.razaoPixels) <= 2, `pixel ratio ${c.estatisticas.razaoPixels}`);
          conferir(`${tela} ${c.estado}`, c.sondas && !c.sondas.near.cortadoPeloNear, `geometria antes do near (${JSON.stringify(c.sondas?.near)})`);
        }
        conferir(`${tela} limiar`, em('t1-limiar').sondas.batentes.entreOsBatentes, `câmera fora do vão no limiar (${JSON.stringify(em('t1-limiar').sondas.batentes)})`);

        // ---------- 3. caminho da câmera com a porta aberta ----------
        const amostras = await avaliar('__lab.caminho(40)');
        const cortes = amostras.filter((a) => a.near.cortadoPeloNear || !a.near.veuSeguro);
        const perto = amostras.filter((a) => a.folha.folgaMinima < FOLGA_FOLHA_M);
        const ultima = amostras.at(-1);
        const maisPerto = amostras.reduce((m, a) => (a.near.distanciaMinima < m.near.distanciaMinima ? a : m));
        r.caminho = {
          amostras: amostras.length,
          raioDoCantoNear: amostras[0].near.raioDoCanto,
          distanciaMinimaNoCaminho: { c: maisPerto.c, camera: maisPerto.camera, distancia: maisPerto.near.distanciaMinima, peca: maisPerto.near.maisPerto },
          folgaMinimaDaFolha: Math.min(...amostras.map((a) => a.folha.folgaMinima)),
          veuApagaAbaixoDe: amostras[0].near.veuApagaAbaixoDe,
          cortes: cortes.map((a) => ({ c: a.c, near: a.near })),
          folhaPerto: perto.map((a) => ({ c: a.c, folga: a.folha.folgaMinima })),
          final: { camera: ultima.camera, alemDoLimiarM: ultima.folha.alemDoLimiarM },
          pontos: amostras.map((a) => ({ c: a.c, z: a.camera.z, x: a.camera.x, distancia: a.near.distanciaMinima, peca: a.near.maisPerto, folha: a.folha.folgaMinima })),
        };
        conferir(`${tela} caminho`, cortes.length === 0, `${cortes.length} pontos com corte pelo near`);
        conferir(`${tela} caminho`, perto.length === 0, `folha a menos de ${FOLGA_FOLHA_M} m em ${perto.length} pontos`);
        conferir(`${tela} caminho`, ultima.folha.alemDoLimiarM >= 3 - 1e-6, `o caminho acaba ${ultima.folha.alemDoLimiarM} m além do limiar (esperado 3)`);

        // ---------- 4. descarte ----------
        const mem = async () => { await avaliar('__lab.desenharAgora()'); return avaliar('__lab.memoria()'); };
        // Câmera de fora: toda malha da porta entra no quadro e sobe para a GPU antes de ser descartada.
        await avaliar('__lab.c(0); __lab.descartarPorta()');
        const semPorta = await mem();
        const ciclosPorta = [];
        for (let i = 1; i <= 3; i++) {
          await avaliar('__lab.criar(); __lab.t(0.5)');
          await avaliar('__lab.bitmapDeTeste()');
          const montada = await mem();
          montada.malhasDaPorta = await avaliar('__lab.info().malhas');
          await avaliar('__lab.descartarPorta()');
          const descartada = await mem();
          ciclosPorta.push({ ciclo: i, montada, descartada });
          conferir(`${tela} descarte da porta ${i}`, montada.geometrias - semPorta.geometrias >= montada.malhasDaPorta,
            `só ${montada.geometrias - semPorta.geometrias} geometrias da porta na GPU para ${montada.malhasDaPorta} malhas`);
          conferir(`${tela} descarte da porta ${i}`, JSON.stringify(descartada) === JSON.stringify(semPorta), `memória ${JSON.stringify(descartada)} (sem porta: ${JSON.stringify(semPorta)})`);
          conferir(`${tela} descarte da porta ${i}`, JSON.stringify(montada) === JSON.stringify(ciclosPorta[0].montada) && montada.geometrias > semPorta.geometrias,
            `montada ${JSON.stringify(montada)} (primeira ${JSON.stringify(ciclosPorta[0].montada)})`);
        }
        const linhaDeBase = await avaliar('__lab.linhaDeBase()');
        const ciclosTudo = [];
        for (let i = 1; i <= 3; i++) {
          await avaliar('__lab.descartar()');
          await quadros(3);
          const e = await estado();
          const descartado = await avaliar('__lab.memoriaDescartado()');
          ciclosTudo.push({ ciclo: i, canvasNaPagina: e.canvasNaPagina, memoriaDescartado: descartado, estatisticas: e.estatisticas });
          conferir(`${tela} desmontar ${i}`, e.canvasNaPagina === 0, `${e.canvasNaPagina} canvas na página`);
          conferir(`${tela} desmontar ${i}`, descartado && descartado.geometrias === 0 && descartado.programas === 0 && JSON.stringify(descartado) === JSON.stringify(linhaDeBase.descartada),
            `renderer descartado em ${JSON.stringify(descartado)} (piso ${JSON.stringify(linhaDeBase.descartada)})`);
          conferir(`${tela} desmontar ${i}`, Object.values(e.estatisticas).every((v) => v === null), `data-* ficaram no palco (${JSON.stringify(e.estatisticas)})`);
          const n = await avaliar('__lab.montar()');
          await esperarAte(`__lab.estado().pronto === '${n}'`, `pronto da montagem ${n}`);
          await quadros(2);
        }
        const bitmaps = await avaliar('({ criados: window.__bitmaps, fechados: window.__fechamentos })');
        r.descarte = { memoriaSemPorta: semPorta, ciclosPorta, linhaDeBase, ciclosTudo, bitmaps };
        conferir(`${tela} descarte`, bitmaps.criados === 3 && bitmaps.fechados === 3, `ImageBitmaps: ${JSON.stringify(bitmaps)} (esperados 3 criados e fechados)`);

        // ---------- 6. desempenho ----------
        r.desempenho = await avaliar('__lab.desempenho(30)', 120000);
        if (t === TELAS[0] && r.desempenho) {
          const atraso = Math.max(300, Math.ceil(r.desempenho.intervaloP50Ms * 4 + 300));
          r.caminhoLento = await avaliar(`(async () => {
            const original = window.requestAnimationFrame;
            window.requestAnimationFrame = (f) => original(() => setTimeout(() => f(performance.now()), ${atraso}));
            try { return await __lab.desempenho(12); } finally { window.requestAnimationFrame = original; }
          })()`, 120000);
          r.caminhoLento.atrasoInjetadoMs = atraso;
          conferir(`${tela} caminho lento`, r.caminhoLento.intervaloP50Ms > r.desempenho.intervaloP50Ms + atraso / 2, `atraso injetado não elevou a mediana: ${JSON.stringify(r.caminhoLento)}`);
        }

        // ---------- 5. perda de contexto ----------
        {
          await quadros(3); // o quadro pedido no fim da medição de desempenho já foi desenhado
          const antes = await estado();
          await avaliar('__lab.perderContexto()');
          await esperarAte(`__lab.estado().falhas > ${antes.falhas}`, 'aviso de perda de contexto', 5000).catch(() => {});
          await quadros(3);
          await avaliar('__lab.t(0.2); __lab.c(0.4)');
          await quadros(4);
          const depois = await estado();
          r.perdaDeContexto = { avisos: depois.falhas - antes.falhas, rendersDepois: depois.quadros - antes.quadros, info: await avaliar('__lab.info()') };
          conferir(`${tela} contexto`, r.perdaDeContexto.avisos === 1 && r.perdaDeContexto.rendersDepois === 0, `avisos ${r.perdaDeContexto.avisos}, renders depois ${r.perdaDeContexto.rendersDepois} (esperado 1 e 0)`);
          conferir(`${tela} contexto`, r.perdaDeContexto.info?.t === 0.2, `atualizar() depois da perda não chegou à porta (${JSON.stringify(r.perdaDeContexto.info)})`);
          await avaliar('__lab.descartar()');
          r.perdaDeContexto.canvasDepoisDeDescartar = (await estado()).canvasNaPagina;
          conferir(`${tela} contexto`, r.perdaDeContexto.canvasDepoisDeDescartar === 0, 'canvas ficou depois de descartar() com o contexto perdido');
        }
      } catch (e) {
        falhas.push(`${nome} ${tela}: ${e.message}`);
      }
      const nota = inspecao?.[chaveInsp];
      if (nota) {
        const todas = [r.referencia, ...r.capturas].filter(Boolean);
        const divergentes = Object.entries(nota.sha256 ?? {}).filter(([arq, sha]) => todas.find((c) => basename(c.arquivo) === arq)?.sha256 !== sha).map(([arq]) => arq);
        r.inspecaoVisual = { nota: nota.nota, capturasInspecionadas: nota.capturas ?? Object.keys(nota.sha256 ?? {}), sha256Divergente: divergentes };
      } else r.inspecaoVisual = null;
      r.erros = saida.erros.slice(errosAntes);
    }

    // ---------- controles negativos (1440x900) ----------
    {
      const t = TELAS[0];
      await metricas(t);
      const falhasDeAmbiente = (saida.caminhosDeFalha = {});
      const injecao = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(tipo, ...args) {
          return tipo === 'webgl2' ? null : original.call(this, tipo, ...args);
        };
      })()` }, s);
      await cdp('Page.navigate', { url: `${base}${PAGINA}` }, s);
      await esperarAte(`!!document.querySelector('[data-palco3d]')?.dataset.erro`, 'falha sem WebGL2');
      falhasDeAmbiente.semWebGL2 = await avaliar(`({ erro: document.querySelector('[data-palco3d]').dataset.erro, canvas: document.querySelectorAll('canvas').length, alternativaVisivel: getComputedStyle(document.querySelector('.lab-alternativa')).display !== 'none' })`);
      conferir('sem WebGL2', falhasDeAmbiente.semWebGL2.canvas === 0 && falhasDeAmbiente.semWebGL2.alternativaVisivel, JSON.stringify(falhasDeAmbiente.semWebGL2));
      await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: injecao.identifier }, s);
      await cdp('Emulation.setScriptExecutionDisabled', { value: true }, s);
      await cdp('Page.navigate', { url: `${base}${PAGINA}` }, s);
      await esperarAte(`document.readyState === 'complete'`, 'página sem JavaScript');
      falhasDeAmbiente.semJavaScript = await avaliar(`({ canvas: document.querySelectorAll('canvas').length, alternativaVisivel: getComputedStyle(document.querySelector('.lab-alternativa')).display !== 'none' })`);
      conferir('sem JavaScript', falhasDeAmbiente.semJavaScript.canvas === 0 && falhasDeAmbiente.semJavaScript.alternativaVisivel, JSON.stringify(falhasDeAmbiente.semJavaScript));
      await cdp('Emulation.setScriptExecutionDisabled', { value: false }, s);
      await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, s);
      await abrirLab('?t=0&c=0');
      await avaliar('__lab.t(0.3); __lab.c(0.7)');
      await quadros(4);
      const antesReducao = await estado();
      await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] }, s);
      await avaliar('__lab.t(0.3); __lab.c(0.7)');
      await quadros(4);
      await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, s);
      await quadros(4);
      await avaliar('__lab.t(0.2); __lab.c(0.8)');
      await quadros(4);
      const depoisReducao = await estado();
      falhasDeAmbiente.movimentoReduzido = { antesDeCarregar: antesReducao, depoisDeCarregar: depoisReducao };
      conferir('movimento reduzido', [antesReducao, depoisReducao].every((e) => e.t === 1 && e.c === 0 && e.canvasNaPagina === 1), JSON.stringify(falhasDeAmbiente.movimentoReduzido));
      await cdp('Emulation.setEmulatedMedia', { features: [] }, s);
      await cdp('Fetch.enable', { patterns: [{ urlPattern: '*_astro/*', resourceType: 'Script', requestStage: 'Request' }] }, s);
      const bloquear = (m) => { if (m.sessionId === s && m.method === 'Fetch.requestPaused') cdp('Fetch.failRequest', { requestId: m.params.requestId, errorReason: 'Failed' }, s).catch(() => {}); };
      ouvintes.add(bloquear);
      await cdp('Page.navigate', { url: `${base}${PAGINA}` }, s);
      await esperarAte(`document.readyState === 'complete'`, 'módulo bloqueado');
      await quadros(3);
      falhasDeAmbiente.arquivoQueNaoChega = await avaliar(`({ canvas: document.querySelectorAll('canvas').length, alternativaVisivel: getComputedStyle(document.querySelector('.lab-alternativa')).display !== 'none' })`);
      conferir('arquivo que não chega', falhasDeAmbiente.arquivoQueNaoChega.canvas === 0 && falhasDeAmbiente.arquivoQueNaoChega.alternativaVisivel, JSON.stringify(falhasDeAmbiente.arquivoQueNaoChega));
      ouvintes.delete(bloquear);
      await cdp('Fetch.disable', {}, s);
      // A falha de rede foi provocada deliberadamente.
      saida.erros = saida.erros.filter((e) => !e.includes('net::ERR_FAILED'));
      await abrirLab('?t=0&c=0');
      const c = saida.controles;
      const near = await avaliar('__lab.sondasEm(0.78, 1.5, 0.05)');
      c.nearDentroDaFaixa = { camera: near.camera, near: near.near, sondaReprovou: near.near.cortadoPeloNear };
      conferir('controle near', near.near.cortadoPeloNear, `a sonda do near não acusou a câmera dentro da faixa interna (${JSON.stringify(near.near)})`);
      await avaliar('__lab.descartarPorta()');
      await avaliar('__lab.desenharAgora()');
      const semPorta = await avaliar('__lab.memoria()');
      await avaliar('__lab.criar(); __lab.vazar(); __lab.desenharAgora()');
      await avaliar('__lab.descartarPorta(); __lab.desenharAgora()');
      const comVazamento = await avaliar('__lab.memoria()');
      await avaliar('__lab.limparVazamento(); __lab.desenharAgora()');
      const limpo = await avaliar('__lab.memoria()');
      c.descarteComVazamento = { semPorta, comVazamento, depoisDeLimpar: limpo, sondaReprovou: JSON.stringify(comVazamento) !== JSON.stringify(semPorta) };
      conferir('controle descarte', c.descarteComVazamento.sondaReprovou && JSON.stringify(limpo) === JSON.stringify(semPorta), `a sonda do descarte não acusou a malha vazada (${JSON.stringify(c.descarteComVazamento)})`);
      if (controleDeBuild) {
        const quebrar = async (nomeControle, padrao, troca, medirControle) => {
          const copia = trocar(padrao, troca);
          if (copia.erro || !copia.mudou) throw new Error(`controle ${nomeControle}: ${copia.erro ?? 'trecho não encontrado no build'}`);
          substituicoes.set(copia.caminho, copia.conteudo);
          try {
            await abrirLab('?t=0&c=0');
            const resultado = await medirControle();
            c[nomeControle] = { chunk: copia.arquivo, ...resultado };
            conferir(`controle ${nomeControle}`, resultado.sondaReprovou, JSON.stringify(resultado));
          } finally { substituicoes.clear(); }
        };
        await quebrar('ambarCongelado', /([A-Za-z_$][\w$]*)=1-\(1-([A-Za-z_$][\w$]*)\)\*\(1-\2\),([A-Za-z_$][\w$]*)\.rotation\.y=/, '$1=0,$3.rotation.y=', async () => {
          const valores = [];
          for (const t of TS) { await irPara(t, 0); valores.push(medir((await capturar(`${nome}-controle-ambar-${t}.png`)).img)); }
          const falhaCrescimento = (k) => !(valores[1][k] > valores[0][k] && valores[2][k] > valores[1][k] && valores[3][k] >= valores[2][k] - 0.002);
          return { valores, sondaReprovou: falhaCrescimento('fracaoAmbar') };
        });
        await quebrar('chamadasExcedidas', /([A-Za-z_$][\w$]*)\(`faixas`,([^;]+?)\);for\(let/, '$1(`faixas`,$2);for(let maisUmaQ=0;maisUmaQ<10;maisUmaQ++)$1(`extra`,$2);for(let', async () => {
          const e = await estado(); const chamadas = Number(e.estatisticas.chamadas);
          return { chamadas, sondaReprovou: !(chamadas > 0 && chamadas <= CHAMADAS_MAX) };
        });
        await quebrar('batentesFora', /new ([A-Za-z_$][\w$]*)\(0,1\.5,-\.55\)/, 'new $1(2,1.5,-.55)', async () => {
          await irPara(1, 0.75); const s = await avaliar('__lab.sondas()');
          return { batentes: s.batentes, sondaReprovou: !s.batentes.entreOsBatentes };
        });
        await quebrar('folhaNoCaminho', /([A-Za-z_$][\w$]*)=1\.45([,;])/, '$1=0$2', async () => {
          await irPara(1, 0); const amostras = await avaliar('__lab.caminho(40)');
          const minima = Math.min(...amostras.map((a) => a.folha.folgaMinima));
          return { minima, sondaReprovou: minima < FOLGA_FOLHA_M };
        });
        await quebrar('fimCurto', /new ([A-Za-z_$][\w$]*)\(0,1\.5,-3\.15\)/, 'new $1(0,1.5,-2)', async () => {
          const fim = (await avaliar('__lab.caminho(40)')).at(-1).folha.alemDoLimiarM;
          return { alemDoLimiarM: fim, sondaReprovou: fim < 3 - 1e-6 };
        });
        await quebrar('bitmapNaoFechado', /for\(let ([\w$]+) of ([\w$]+)\)\1\.close\(\)/, 'void 0', async () => {
          const antes = await avaliar('({ criados: window.__bitmaps, fechados: window.__fechamentos })');
          await avaliar('__lab.bitmapDeTeste();');
          await avaliar('__lab.descartarPorta()');
          const depois = await avaliar('({ criados: window.__bitmaps, fechados: window.__fechamentos })');
          return { antes, depois, sondaReprovou: depois.criados - antes.criados !== depois.fechados - antes.fechados };
        });
        await quebrar('atrasoIgnorado', /requestAnimationFrame\(([A-Za-z_$][\w$]*)\)/g, 'setTimeout(()=>$1(performance.now()),0)', async () => {
          const semAtraso = await avaliar('__lab.desempenho(12)', 120000);
          const comAtraso = await avaliar(`(async () => {
            const original = window.requestAnimationFrame;
            window.requestAnimationFrame = (f) => original(() => setTimeout(() => f(performance.now()), 300));
            try { return await __lab.desempenho(12); } finally { window.requestAnimationFrame = original; }
          })()`, 120000);
          return { semAtraso, comAtraso, sondaReprovou: comAtraso.intervaloP50Ms <= semAtraso.intervaloP50Ms + 150 };
        });
        await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, s);
        await quebrar('movimentoIgnorado', /matchMedia\(`\(prefers-reduced-motion: reduce\)`\)/, 'matchMedia(`(max-width: 0px)`)', async () => {
          await avaliar('__lab.t(0.3); __lab.c(0.7)'); await quadros(4);
          const e = await estado(); return { estado: e, sondaReprovou: !(e.t === 1 && e.c === 0) };
        });
        await cdp('Emulation.setEmulatedMedia', { features: [] }, s);
      }
      if (controleDeBuild) {
        const copia = trocar(/#4a3c2e/g, '#e8e2d8');
        if (copia.erro || !copia.mudou) conferir('controle build', false, copia.erro ?? 'cor da folha não encontrada');
        else {
          try {
            await abrirLab('?t=0&c=0');
            const ref = await capturar(`${nome}-controle-intacto-t0.png`);
            substituicoes.set(copia.caminho, copia.conteudo);
            await abrirLab('?t=0&c=0');
            const cap = await capturar(`${nome}-controle-folha-trocada-t0.png`);
            const d = diferenca(cap.img, ref.img);
            c.buildComFolhaTrocada = { chunk: copia.arquivo, troca: '#4a3c2e -> #e8e2d8', arquivo: cap.arquivo, sha256: cap.sha256, referencia: ref.arquivo, diferenca: d,
              sondaReprovou: !(d.mediaPorCanal <= DIF_MEDIA_MAX && d.fracaoDiferente <= DIF_FRACAO_MAX) };
            conferir('controle build', c.buildComFolhaTrocada.sondaReprovou, `a diferença não acusou a folha trocada (${JSON.stringify(d)})`);
          } finally {
            substituicoes.clear();
          }
        }
      }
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
  if (saida.hardware)
    for (const [tela, r] of Object.entries(saida.telas))
      if (r.desempenho) conferir(`${tela} desempenho`, r.desempenho.intervaloP50Ms < P50_HARDWARE_MS, `p50 de ${r.desempenho.intervaloP50Ms} ms entre quadros (exigido < ${P50_HARDWARE_MS}) em ${saida.renderizador}`);
  return { saida, falhas };
}

const resumo = {
  pagina: PAGINA,
  referencia: REFERENCIA,
  nota: 'Porta da viagem numa cena de ensaio (fundo, chão, luz principal e reflexos da porta aprovada). SwiftShader é WebGL por software: imagem e sondas valem; tempo não é de aparelho.',
  limites: { difPixel: DIF_PIXEL, difMediaMax: DIF_MEDIA_MAX, difFracaoMax: DIF_FRACAO_MAX, chamadasMax: CHAMADAS_MAX, folgaFolhaM: FOLGA_FOLHA_M, p50HardwareMs: P50_HARDWARE_MS },
  capturas: pastaCapturas,
  inspecaoVisual: { arquivo: arquivoInspecao ?? 'notas embutidas no check; capturas inspecionadas da rodada anterior' },
  execucoes: {},
  falhas: [],
};
try {
  const sw = await executar('swiftshader', FLAGS.swiftshader, { controleDeBuild: true });
  resumo.execucoes.swiftshader = sw.saida;
  resumo.falhas.push(...sw.falhas);
  if (sw.saida.hardware) resumo.falhas.push('swiftshader: a execução principal não está no SwiftShader');
  if (process.env.ROV_SEM_GPU === '1') {
    resumo.gpu = 'pulada: sem GPU';
  } else {
    const acel = await executar('acelerada', FLAGS.acelerada);
    resumo.execucoes.acelerada = acel.saida;
    if (acel.saida.hardware) resumo.falhas.push(...acel.falhas);
    else acel.saida.nota = `sem renderizador de hardware nesta máquina (${acel.saida.renderizador ?? 'sem contexto WebGL'}); nada exigido desta execução (falhas dela: ${acel.falhas.length})`;
  }
} catch (e) {
  resumo.falhas.push(e.message);
} finally {
  servidor.close();
}
if (inspecao) {
  const telas = Object.entries(resumo.execucoes).flatMap(([n, x]) => Object.entries(x.telas).map(([t, r]) => ({ chave: `${n}-${t}`, r })));
  resumo.inspecaoVisual.comNota = telas.filter((x) => x.r.inspecaoVisual).map((x) => x.chave);
  resumo.inspecaoVisual.semNota = telas.filter((x) => !x.r.inspecaoVisual).map((x) => x.chave);
}
resumo.ok = resumo.falhas.length === 0;
console.log(JSON.stringify(resumo, null, 1));
process.exitCode = resumo.ok ? 0 : 1;
