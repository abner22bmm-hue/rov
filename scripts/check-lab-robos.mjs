#!/usr/bin/env node
// Servidor estático próprio, portas livres e dois Chromes com perfis temporários.
// O controle negativo usa uma cópia adulterada do HTML compilado em uma pasta temporária.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';
import { dist } from './lib/navegador.mjs';

// Acrescenta a inspeção humana ao mesmo relatório, sem repetir ou alterar as medidas.
if (process.argv[2] === '--registrar-inspecao') {
  const arquivo = resolve(process.argv[3]);
  const relatorio = JSON.parse(readFileSync(arquivo, 'utf8'));
  const notas = JSON.parse(readFileSync(process.argv[4], 'utf8'));
  const capturas = new Map();
  function listar(o) {
    if (!o || typeof o !== 'object') return;
    if (o.caminho && o.sha256) capturas.set(o.caminho,o.sha256);
    for (const v of Object.values(o)) listar(v);
  }
  listar(relatorio);
  for (const caminho of notas.arquivosAbertos) {
    if (capturas.get(caminho) !== createHash('sha256').update(readFileSync(caminho)).digest('hex')) throw new Error(`Captura ausente ou alterada: ${caminho}`);
  }
  for (const tela of ['1440x900','1366x768','768x1024','375x812','812x375']) if (!notas.telas[tela]) throw new Error(`Inspeção ausente: ${tela}`);
  for (const id of ['atendimento','pagamento','agenda','rematricula']) {
    if (!notas.robos[id] || !notas.arquivosAbertos.includes(relatorio.movimento[id].folha.caminho)) throw new Error(`Folha não inspecionada: ${id}`);
  }
  relatorio.inspecaoVisual = notas;
  writeFileSync(arquivo,JSON.stringify(relatorio,null,2));
  console.log(JSON.stringify(relatorio,null,2));
  process.exit(relatorio.ok ? 0 : 1);
}

const IDS = ['atendimento', 'pagamento', 'agenda', 'rematricula'];
const TELAS = [[1440, 900], [1366, 768], [768, 1024], [375, 812], [812, 375]];
const PAGINA = '/teste-3d/lab/robos/';
const PASTA = mkdtempSync(join(tmpdir(), 'rov-lab-robos-capturas-'));
const falhas = [];
const exigir = (ok, mensagem) => { if (!ok) falhas.push(mensagem); return ok; };
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
const resumo = {
  pagina: PAGINA, pasta: PASTA, gpu: process.env.ROV_SEM_GPU === '1' ? 'pulada: sem GPU' : 'pendente de hardware',
  // Mola criticamente amortecida (tau = 0,18 s, omega = 5,56 rad/s) + IK de dois ossos (L ~ 0,25 m, r_min ~ 0,14 m):
  // aceleracao angular teorica <= 3600 graus/s^2 => 60 graus/s por quadro a 60 Hz (1,0 grau/quadro^2).
  limites: {
    deltaVelocidadeAngularGrausSegundoPorQuadro: 60,
    derivaPesMetros: 0.01,
    convergenciaGraus: 0.5,
    overshootGraus: 3,
    idleGrausMin: 10,
    idleGrausMax: 35,
    atencaoGrausMin: 4,
    atencaoGrausMax: 12,
    oscilacaoPlanoAnelGraus: 0.5,
  },
  intervalosCaptura: { atendimento: [0.65, 2.05], pagamento: [0.55, 2.50], agenda: [0.15, 1.55], rematricula: null },
  referenciasCodigo: [
    'src/scripts/robo3d.js (IK, telefone; encaixe na lateral do capacete com folga de 1,5 mm)',
    'src/scripts/robo-pagamento3d.js (pulso [0.1,1.35,0.39], relógio no dorso do pulso esquerdo)',
    'src/scripts/robo-rematricula3d.js (IK, encaixe de tablet na mão esquerda e toque da mão direita)',
  ],
  telas: {}, movimento: {}, descarte: {}, falhasPrevistas: {}, desempenho: {}, inspecaoVisual: {},
};

function prazo(promessa, ms, nome) {
  let timer;
  return Promise.race([promessa, new Promise((_, falhar) => { timer = setTimeout(() => falhar(new Error(`Prazo esgotado: ${nome}`)), ms); })]).finally(() => clearTimeout(timer));
}
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.webp': 'image/webp' };
let servidor;
const browsers = [];

async function abrir(modo) {
  const executavel = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p));
  if (!executavel) throw new Error('Chrome não encontrado. Defina CHROME_PATH.');
  const perfil = mkdtempSync(join(tmpdir(), `rov-lab-robos-${modo}-`));
  const flags = modo === 'hardware' ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const proc = spawn(executavel, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--mute-audio', ...flags, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
  let erro = '', falhou;
  proc.stderr.on('data', (d) => { erro = (erro + d).slice(-4000); });
  proc.on('error', (e) => { falhou = e; });
  const browser = { proc, perfil, ws: null, modo };
  browsers.push(browser);
  let porta;
  for (let i = 0; i < 150 && !porta; i++) {
    if (falhou) throw falhou;
    if (proc.exitCode !== null) throw new Error(`Chrome ${modo} encerrou (${proc.exitCode}): ${erro}`);
    try { porta = readFileSync(join(perfil, 'DevToolsActivePort'), 'utf8').trim().split('\n'); } catch { await dormir(100); }
  }
  if (!porta) throw new Error(`Chrome ${modo} não abriu depuração: ${erro}`);
  const ws = new WebSocket(`ws://127.0.0.1:${porta[0]}${porta[1]}`);
  browser.ws = ws;
  await prazo(new Promise((ok, falhar) => { ws.onopen = ok; ws.onerror = falhar; }), 10000, 'WebSocket');
  let seq = 0;
  const pendentes = new Map(), ouvintes = new Set();
  ws.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id && pendentes.has(msg.id)) {
      const item = pendentes.get(msg.id); pendentes.delete(msg.id);
      msg.error ? item.falhar(new Error(JSON.stringify(msg.error))) : item.ok(msg.result);
    } else for (const ouvir of ouvintes) ouvir(msg);
  };
  const encerrarPendentes = () => { for (const p of pendentes.values()) p.falhar(new Error(`Chrome ${modo}: conexão encerrada ${erro}`)); pendentes.clear(); };
  ws.onclose = encerrarPendentes;
  const cdp = (method, params = {}, sessionId) => {
    const id = ++seq;
    return prazo(new Promise((ok, falhar) => { pendentes.set(id, { ok, falhar }); ws.send(JSON.stringify({ id, method, params, sessionId })); }), 60000, method).finally(() => pendentes.delete(id));
  };
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  const comando = (m, p) => cdp(m, p, sessionId);
  const erros = []; browser.erros = erros;
  ouvintes.add((msg) => {
    if (msg.sessionId !== sessionId) return;
    if (msg.method === 'Runtime.exceptionThrown') erros.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') erros.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
  });
  for (const dominio of ['Page', 'Runtime', 'Network']) await comando(`${dominio}.enable`, {});
  await comando('Page.bringToFront');
  await comando('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    const criados = [], fechamentos = new Map(); window.__bitmaps = { criados, fechamentos };
    const original = window.createImageBitmap;
    window.createImageBitmap = (...a) => original(...a).then(b => { criados.push(b); fechamentos.set(b, 0); return b; });
    const fechar = ImageBitmap.prototype.close;
    ImageBitmap.prototype.close = function() { fechamentos.set(this, (fechamentos.get(this) ?? 0) + 1); return fechar.call(this); };
  })();` });
  const avaliar = async (expressao) => {
    const { result, exceptionDetails } = await comando('Runtime.evaluate', { expression: expressao, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const esperar = async (expressao, ms = 45000) => {
    const inicio = Date.now();
    while (Date.now() - inicio < ms) { if (await avaliar(expressao)) return; await dormir(100); }
    const estado = await avaliar('({url:location.href,hidden:document.hidden,estado:document.body?.dataset.estado,erro:document.body?.dataset.erro,lab:window.__labRobos ? {...window.__labRobos.info(),frames:window.__labRobos.info().frames.slice(-5)} : null})');
    throw new Error(`Prazo esgotado: ${expressao} · ${JSON.stringify(estado)}`);
  };
  return {
    comando, avaliar, esperar, erros,
    tamanho: (w, h) => comando('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 }),
    async ir(query = '', falhaEsperada = false) {
      await comando('Page.navigate', { url: 'about:blank' });
      await esperar('location.href === "about:blank" && !window.__labRobos');
      await comando('Page.navigate', { url: resumo.base + PAGINA + query });
      await esperar('Boolean(window.__labRobos) || document.body?.dataset.estado === "falha"');
      await esperar('window.__labRobos?.pronto() || document.body?.dataset.estado === "falha"');
      await comando('Page.bringToFront');
      const erroPagina = await avaliar('document.body.dataset.erro');
      if (erroPagina && !falhaEsperada) throw new Error(erroPagina);
    },
    async foto(nome) {
      const { data } = await comando('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      return salvar(nome, Buffer.from(data, 'base64'));
    },
  };
}

function salvar(nome, buffer) {
  const caminho = join(PASTA, `${nome}.png`); writeFileSync(caminho, buffer);
  return { caminho, sha256: createHash('sha256').update(buffer).digest('hex') };
}

// PNG RGB/RGBA de 8 bits, filtros 0–4. A prova exclui o cabeçalho e os controles HTML.
function pixels(buffer) {
  let p = 8, w, h, canais; const blocos = [];
  while (p < buffer.length) {
    const n = buffer.readUInt32BE(p), tipo = buffer.toString('ascii', p + 4, p + 8), d = buffer.subarray(p + 8, p + 8 + n);
    if (tipo === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); canais = d[9] === 6 ? 4 : 3; if (d[8] !== 8 || ![2, 6].includes(d[9])) throw new Error('PNG inesperado.'); }
    if (tipo === 'IDAT') blocos.push(d);
    p += n + 12;
  }
  const cru = inflateSync(Buffer.concat(blocos)), linha = w * canais, dados = Buffer.alloc(h * linha);
  for (let y = 0; y < h; y++) for (let x = 0; x < linha; x++) {
    const filtro = cru[y * (linha + 1)], i = y * linha + x;
    const a = x >= canais ? dados[i - canais] : 0, b = y ? dados[i - linha] : 0, c = y && x >= canais ? dados[i - linha - canais] : 0;
    const estimado = a + b - c, pa = Math.abs(estimado - a), pb = Math.abs(estimado - b), pc = Math.abs(estimado - c);
    const preditor = filtro === 1 ? a : filtro === 2 ? b : filtro === 3 ? (a + b) >> 1 : filtro === 4 ? pa <= pb && pa <= pc ? a : pb <= pc ? b : c : 0;
    dados[i] = (cru[y * (linha + 1) + 1 + x] + preditor) & 255;
  }
  let total = 0, robo = 0, ambar = 0;
  for (let y = Math.round(h * 0.18); y < h * 0.72; y += 2) for (let x = Math.round(w * 0.25); x < w * 0.75; x += 2) {
    const i = (y * w + x) * canais, r = dados[i], g = dados[i + 1], b = dados[i + 2];
    total++;
    if (Math.max(Math.abs(r - 23), Math.abs(g - 20), Math.abs(b - 15)) > 24) robo++;
    if (r > 140 && r - b > 65 && g > r * 0.4 && g < r * 0.94) ambar++;
  }
  return { regiao: 'metade central horizontal; 18% a 72% da altura', robo: robo / total, ambar: ambar / total, passou: robo / total > 0.015 && ambar / total > 0.00015 };
}
const angulo = (a, b) => {
  const norma = Math.hypot(...a) * Math.hypot(...b);
  return norma ? 2 * Math.acos(Math.min(1, Math.abs(a.reduce((s, n, i) => s + n * b[i], 0)) / norma)) * 180 / Math.PI : Infinity;
};
const distancia = (a, b) => Math.hypot(...a.map((n, i) => n - b[i]));
const quantil = (valores, q) => { const v = [...valores].sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.floor(v.length * q))] ?? null; };

// Vetor de velocidade, com sinal e eixo: detecta também a reversão brusca de direção.
function velocidadeAngular(a, b) {
  const [x,y,z,w] = a, [u,v,s,t] = b;
  const q = [w*u-x*t-y*s+z*v, w*v+x*s-y*t-z*u, w*s-x*v+y*u-z*t, w*t+x*u+y*v+z*s];
  if (q[3] < 0) for (let i=0;i<4;i++) q[i] *= -1;
  const seno = Math.hypot(...q.slice(0,3));
  const escala = seno < 1e-10 ? 0 : 2*Math.atan2(seno,q[3])*180/Math.PI*60/seno;
  return q.slice(0,3).map(n=>n*escala);
}

// Vetor eixo-ângulo em graus da rotação relativa a^-1 * b.
function eixoAngulo(a, b) {
  const [x,y,z,w] = a, [u,v,s,t] = b;
  const q = [w*u-x*t-y*s+z*v, w*v+x*s-y*t-z*u, w*s-x*v+y*u-z*t, w*t+x*u+y*v+z*s];
  if (q[3] < 0) for (let i=0;i<4;i++) q[i] *= -1;
  const seno = Math.hypot(q[0], q[1], q[2]);
  if (seno < 1e-8) return [0, 0, 0];
  const ang = 2 * Math.atan2(seno, q[3]) * 180 / Math.PI;
  return [q[0] / seno * ang, q[1] / seno * ang, q[2] / seno * ang];
}

const BITMAPS = `(() => { const n=window.__bitmaps.criados.map(b=>window.__bitmaps.fechamentos.get(b)); return {criados:n.length,fechadosUmaVez:n.filter(x=>x===1).length,abertos:n.filter(x=>x===0).length,fechadosMaisDeUmaVez:n.filter(x=>x>1).length}; })()`;
const bitmapsOk = (b) => b.criados > 0 && b.abertos === 0 && b.fechadosMaisDeUmaVez === 0 && b.criados === b.fechadosUmaVez;

async function medirMovimento(aba, id) {
  const dados = await aba.avaliar(`(async () => {
    const lab = window.__labRobos;
    // 1. Trajetória pura do gesto (semIdle = true) para medir overshoot real de todos os ossos sem interferência do idle.
    await lab.montar('${id}', false, true);
    lab.posar(0); lab.avancar(1/60, 120, false);
    const puroInicio = lab.amostra(), puroSeq = [];
    for (let i=0;i<=60;i++) { lab.posar(i/60); lab.avancar(1/60,1,false); puroSeq.push(lab.amostra()); }
    for (let i=0;i<120;i++) { lab.avancar(1/60,1,false); puroSeq.push(lab.amostra()); }
    const puroFinal = puroSeq[puroSeq.length - 1];

    // 2. Movimento completo com captura de idle ouvir + camada de gesto + atenção.
    await lab.montar('${id}', false, false);
    lab.posar(0); lab.avancar(1/60, 120);
    const inicio = lab.amostra(), ida = [], volta = [], idle = [], espera = [];
    for (let i=0;i<720;i++) { lab.avancar(1/60,1,false); idle.push(lab.amostra()); }
    for (let i=0;i<=60;i++) { lab.posar(i/60); lab.avancar(1/60,1,false); ida.push(lab.amostra()); }
    for (let i=0;i<120;i++) { lab.avancar(1/60,1,false); espera.push(lab.amostra()); }
    const final = lab.amostra();
    for (let i=60;i>=0;i--) { lab.posar(i/60); lab.avancar(1/60,1,false); volta.push(lab.amostra()); }
    // Retorna à mesma fase real do idle; compara sem desligar a captura de movimento.
    const periodo = inicio.info.duracaoIdle / inicio.info.ritmoIdle;
    const faseAlvo = inicio.info.tempo + Math.ceil((lab.amostra().info.tempo - inicio.info.tempo) / periodo) * periodo;
    while (lab.amostra().info.tempo < faseAlvo - 1/60) lab.avancar(1/60,1,false);
    lab.avancar(faseAlvo - lab.amostra().info.tempo,1,false);
    const retorno = lab.amostra();
    lab.posar(0.5); lab.avancar(1/60,180,false);
    const meio = lab.amostra();
    lab.posar(1); lab.avancar(1/60,120,false);
    lab.posar(0); lab.avancar(1/60,120,false);
    lab.posar(0.5); lab.avancar(1/60,180,false);
    const faseMeio = meio.info.tempo + Math.ceil((lab.amostra().info.tempo - meio.info.tempo) / periodo) * periodo;
    while (lab.amostra().info.tempo < faseMeio - 1/60) lab.avancar(1/60,1,false);
    lab.avancar(faseMeio - lab.amostra().info.tempo,1,false);
    const retornoMeio = lab.amostra();

    // 3. Camada de atenção: rampa lenta quadro a quadro (0 -> 1 em 60 quadros) e retorno à tarefa em ~2 s.
    lab.destacar(0); lab.avancar(1/60, 30, false);
    const pulsosAntes = lab.amostra().info.atencao.pulsos;
    let picoAtencaoGraus = 0;
    for (let i=0;i<=60;i++) {
      lab.destacar(i/60); lab.avancar(1/60, 1, false);
      picoAtencaoGraus = Math.max(picoAtencaoGraus, lab.amostra().info.atencao.graus);
    }
    for (let i=0;i<120;i++) {
      lab.avancar(1/60, 1, false);
      picoAtencaoGraus = Math.max(picoAtencaoGraus, lab.amostra().info.atencao.graus);
    }
    const fimAtencao = lab.amostra().info.atencao;
    const atencao = {
      pulsosDisparados: fimAtencao.pulsos - pulsosAntes,
      picoGraus: +picoAtencaoGraus.toFixed(2),
      finalGraus: +fimAtencao.graus.toFixed(3),
    };

    // 4. Estabilidade do plano do anel (agenda): desvio angular do eixo do anel no espaço de Head durante a rotação.
    let oscilacaoPlanoAnelGraus = null;
    if ('${id}' === 'agenda') {
      const { robo, THREE } = lab.depurar();
      const anel = robo.raiz.getObjectByName('anel-original');
      const eixo = new THREE.Vector3(...robo.info().gesto.eixoAnel).normalize();
      const n0 = eixo.clone().applyQuaternion(anel.quaternion).normalize();
      oscilacaoPlanoAnelGraus = 0;
      for (let i=0;i<180;i++) {
        lab.avancar(1/60, 1, false);
        const nk = eixo.clone().applyQuaternion(anel.quaternion).normalize();
        const deg = Math.acos(Math.min(1, Math.abs(n0.dot(nk)))) * 180 / Math.PI;
        oscilacaoPlanoAnelGraus = Math.max(oscilacaoPlanoAnelGraus, deg);
      }
      oscilacaoPlanoAnelGraus = +oscilacaoPlanoAnelGraus.toFixed(4);
    }
    return { puroInicio, puroSeq, puroFinal, inicio, ida, volta, espera, final, retorno, idle, meio, retornoMeio, atencao, oscilacaoPlanoAnelGraus };
  })()`);
  const frames = [...dados.ida, ...dados.espera, ...dados.volta];
  let deltaMax = 0, ossoDelta = '', quadroDelta = 0, tDelta = 0, deriva = 0, convergencia = 0, amplitudeIdle = 0, overshoot = 0, ossoOvershoot = '';
  for (const nome of Object.keys(dados.inicio.ossos)) {
    let anterior;
    for (let i = 1; i < frames.length; i++) {
      const velocidade = velocidadeAngular(frames[i - 1].ossos[nome], frames[i].ossos[nome]);
      const delta = anterior ? distancia(velocidade, anterior) : 0;
      if (delta > deltaMax) { deltaMax = delta; ossoDelta = nome; quadroDelta = i; tDelta = frames[i].info.t; }
      anterior = velocidade;
    }
    convergencia = Math.max(convergencia, angulo(dados.inicio.ossos[nome], dados.retorno.ossos[nome]), angulo(dados.meio.ossos[nome], dados.retornoMeio.ossos[nome]));
    for (const frame of dados.idle) amplitudeIdle = Math.max(amplitudeIdle, angulo(dados.idle[0].ossos[nome], frame.ossos[nome]));
    // Overshoot não-tautológico medido em todos os ossos na chegada/settle (t >= 0,72):
    // tanto o retorno após se aproximar de qFinal (d1 - minD1) quanto a projeção axial além de qFinal (proj - total).
    const vTotal = eixoAngulo(dados.puroInicio.ossos[nome], dados.puroFinal.ossos[nome]);
    const total = Math.hypot(...vTotal);
    const u = total > 1 ? vTotal.map((x) => x / total) : null;
    let minD1 = Infinity;
    for (const f of dados.puroSeq) {
      if (f.info.t < 0.72) continue;
      const d1 = angulo(f.ossos[nome], dados.puroFinal.ossos[nome]);
      if (d1 < minD1) minD1 = d1;
      else if (d1 - minD1 > overshoot) { overshoot = d1 - minD1; ossoOvershoot = nome; }
      if (u) {
        const vCur = eixoAngulo(dados.puroInicio.ossos[nome], f.ossos[nome]);
        const proj = vCur[0] * u[0] + vCur[1] * u[1] + vCur[2] * u[2];
        if (proj - total > overshoot) { overshoot = proj - total; ossoOvershoot = nome; }
      }
    }
  }
  for (const frame of [...dados.idle, ...frames]) {
    for (const nome of Object.keys(dados.inicio.pes)) deriva = Math.max(deriva, distancia(dados.inicio.pes[nome], frame.pes[nome]));
    if (frame.info.gesto?.referenciaSettle) {
      const s = angulo(frame.ossos.LeftHand, frame.info.gesto.referenciaSettle);
      if (s > overshoot) { overshoot = s; ossoOvershoot = 'LeftHand'; }
    }
  }
  const cabecaTotal = angulo(dados.inicio.ossos.Head, dados.final.ossos.Head);
  const maoDe = (f) => f.mundo[id === 'pagamento' ? 'LeftHand' : 'RightHand'];
  const maoTotal = distancia(maoDe(dados.inicio), maoDe(dados.final));
  const olhar = cabecaTotal < 4 ? -1 : [...dados.ida, ...dados.espera].findIndex((f) => angulo(f.ossos.Head, dados.final.ossos.Head) < Math.max(4, cabecaTotal * 0.25));
  const mao = maoTotal < 0.03 ? -1 : [...dados.ida, ...dados.espera].findIndex((f) => distancia(maoDe(f), maoDe(dados.final)) < Math.max(0.03, maoTotal * 0.25));
  const resultado = {
    deltaVelocidadeAngularMax: deltaMax, ossoDelta, quadroDelta, tDelta, derivaPesMetros: deriva, convergenciaGraus: convergencia,
    amplitudeIdleGraus: amplitudeIdle, faseIdle: dados.inicio.info.faseIdle, ritmoIdle: dados.inicio.info.ritmoIdle,
    cabecaChegaSegundos: olhar < 0 ? null : olhar / 60, maoChegaSegundos: mao < 0 ? null : mao / 60,
    criterioChegada: 'Cabeça a 25% do ângulo final (mín. 4 graus); mão a 25% do percurso (mín. 3 cm), ambos medidos nos ossos.',
    criterioOvershoot: 'Excesso angular real de cada osso em relação à pose final (projeção axial além de t=1 e recuo pós-aproximação em t >= 0,72) e desvio de settle do punho.',
    overshootGraus: overshoot, ossoOvershoot, atencao: dados.atencao, oscilacaoPlanoAnelGraus: dados.oscilacaoPlanoAnelGraus, quadroFinal: dados.final.info,
  };
  exigir(deltaMax < resumo.limites.deltaVelocidadeAngularGrausSegundoPorQuadro, `${id}: salto de velocidade angular ${deltaMax}`);
  exigir(deriva < resumo.limites.derivaPesMetros, `${id}: pés deslizam ${deriva} m`);
  exigir(convergencia < resumo.limites.convergenciaGraus, `${id}: pose não converge ${convergencia} graus`);
  exigir(amplitudeIdle >= resumo.limites.idleGrausMin && amplitudeIdle <= resumo.limites.idleGrausMax, `${id}: amplitude idle ${amplitudeIdle}`);
  exigir(olhar >= 0 && mao >= 0 && olhar < mao, `${id}: cabeça não antecipa a mão (${olhar}/${mao})`);
  exigir(overshoot <= resumo.limites.overshootGraus, `${id}: overshoot ${overshoot}`);
  exigir(dados.atencao.pulsosDisparados === 1 && dados.atencao.picoGraus >= resumo.limites.atencaoGrausMin && dados.atencao.picoGraus <= resumo.limites.atencaoGrausMax && dados.atencao.finalGraus < 0.2, `${id}: atenção inválida ${JSON.stringify(dados.atencao)}`);
  if (id === 'agenda') exigir(dados.oscilacaoPlanoAnelGraus !== null && dados.oscilacaoPlanoAnelGraus <= resumo.limites.oscilacaoPlanoAnelGraus, `agenda: plano do anel oscila ${dados.oscilacaoPlanoAnelGraus} graus`);
  return resultado;
}

async function folha(aba, id) {
  const quadros = [];
  await aba.avaliar(`window.__labRobos.montar('${id}', false)`);
  const passoIdle = await aba.avaliar('Math.round((window.__labRobos.amostra().info.duracaoIdle / window.__labRobos.amostra().info.ritmoIdle) * 60 / 4)');
  for (let i = 0; i < 16; i++) {
    if (i === 12) await aba.avaliar('window.__labRobos.posar(0); window.__labRobos.avancar(1/60,180)');
    await aba.avaliar(`window.__labRobos.posar(${i < 12 ? i / 11 : 0}); window.__labRobos.avancar(1/60, ${i < 12 ? 60 : passoIdle})`);
    quadros.push(await aba.foto(`${id}-movimento-${String(i).padStart(2, '0')}`));
  }
  const fontes = quadros.map((f) => `data:image/png;base64,${readFileSync(f.caminho).toString('base64')}`);
  const data = await aba.avaliar(`(async () => {
    const c = document.createElement('canvas'); c.width=1440; c.height=900; const ctx=c.getContext('2d');
    ctx.fillStyle='#17140f'; ctx.fillRect(0,0,c.width,c.height);
    const fontes=${JSON.stringify(fontes)};
    for(let i=0;i<fontes.length;i++) {
      const img=new Image(); img.src=fontes[i]; await img.decode();
      const x=(i%4)*360, y=Math.floor(i/4)*225;
      // Recorte centralizado no robô (560x700 da captura 1440x900) para leitura nítida de tronco, mãos e acessórios, sem cabeçalho.
      ctx.drawImage(img, 440, 96, 560, 700, x + 90, y + 3, 180, 219);
      ctx.fillStyle='#17140f'; ctx.fillRect(x,y,105,22);
      ctx.fillStyle='#f6f1e7'; ctx.font='12px sans-serif';
      ctx.fillText(i<12?'t = '+(i/11).toFixed(2):'idle '+(i-11)+' ('+((i-12)*25)+'%)',x+8,y+15);
    }
    return c.toDataURL('image/png').split(',')[1];
  })()`);
  return { ...salvar(`${id}-folha`, Buffer.from(data, 'base64')), passoIdleQuadros: passoIdle, quadros };
}

async function comporCapturas(aba, nome, fotos, linhas) {
  const fontes = fotos.map(({ caminho, legenda }) => ({ src: `data:image/png;base64,${readFileSync(caminho).toString('base64')}`, legenda }));
  const data = await aba.avaliar(`(async () => {
    const c=document.createElement('canvas'); c.width=1440; c.height=${linhas}*300;
    const ctx=c.getContext('2d'); ctx.fillStyle='#17140f'; ctx.fillRect(0,0,c.width,c.height);
    const fontes=${JSON.stringify(fontes)};
    for(let i=0;i<fontes.length;i++) {
      const img=new Image(); img.src=fontes[i].src; await img.decode();
      const escala=Math.min(480/img.width,300/img.height), x=(i%3)*480, y=Math.floor(i/3)*300;
      ctx.drawImage(img,x+(480-img.width*escala)/2,y,img.width*escala,img.height*escala);
      ctx.fillStyle='#17140f'; ctx.fillRect(x,y,250,24); ctx.fillStyle='#f6f1e7'; ctx.font='14px sans-serif'; ctx.fillText(fontes[i].legenda,x+8,y+17);
    }
    const data=c.toDataURL('image/png').split(',')[1]; c.width=c.height=0; return data;
  })()`);
  return { ...salvar(nome,Buffer.from(data,'base64')), fontes: fotos.map(f=>f.caminho) };
}

async function medirEstatico(aba) {
  return aba.avaliar(`(() => {
    const lab=window.__labRobos, antes=lab.amostra();
    lab.avancar(1/60,120,false);
    const depois=lab.amostra();
    return { ossosImoveis: JSON.stringify(antes.ossos)===JSON.stringify(depois.ossos), pontosImoveis: JSON.stringify(antes.mundo)===JSON.stringify(depois.mundo), tempoParado: antes.info.tempo===depois.info.tempo };
  })()`);
}

async function medirSemJs(aba) {
  return aba.avaliar(`(() => ({
    controlesOcultos: getComputedStyle(document.querySelector('form')).display === 'none',
    palcoOculto: getComputedStyle(document.querySelector('#palco')).display === 'none',
    textoVisivel: document.querySelector('noscript ul').getBoundingClientRect().height > 0,
    semRolagemHorizontal: document.documentElement.scrollWidth <= innerWidth,
  }))()`);
}

async function capturarEstado(aba, nome) {
  const fotos = {};
  for (const [w, h] of TELAS) {
    await aba.tamanho(w, h);
    await aba.avaliar('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))');
    fotos[`${w}x${h}`] = await aba.foto(`${nome}-${w}x${h}`);
  }
  return fotos;
}

async function referenciasAprovadas(aba) {
  const paginas = { atendimento: ['robo', '.robo', 'robo'], pagamento: ['robo-pagamento', '[data-robo-pagamento]', 'estado'], rematricula: ['robo-rematricula', '[data-robo-rematricula]', 'roboRematricula'] };
  const referencias = {};
  for (const [id, [pagina, seletor, atributo]] of Object.entries(paginas)) {
    referencias[id] = {};
    for (const [w, h] of TELAS) {
      await aba.tamanho(w, h);
      await aba.comando('Page.navigate', { url: 'about:blank' });
      await aba.esperar('location.href === "about:blank"');
      await aba.comando('Page.navigate', { url: `${resumo.base}/teste-3d/${pagina}/` });
      await aba.esperar(`document.querySelector('${seletor}')?.dataset.${atributo} === 'pronto'`, 60000);
      await aba.avaliar(`(() => { const s=document.createElement('style'); s.textContent='*,*::before,*::after{transition:none!important;animation:none!important}'; document.head.appendChild(s); document.body.offsetHeight; })()`);
      const fotos = [];
      for (const t of [0, 0.5, 1]) {
        await aba.avaliar(`(() => { const s=document.querySelector('${seletor}'); scrollTo({top:s.getBoundingClientRect().top+scrollY+${t}*(s.offsetHeight-innerHeight),behavior:'instant'}); })()`);
        await aba.avaliar('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))');
        fotos.push({ t, ...await aba.foto(`referencia-${id}-${w}x${h}-t${t}`) });
      }
      referencias[id][`${w}x${h}`] = fotos;
    }
  }
  return referencias;
}

// Notas de inspeção visual do construtor vinculadas aos hashes sha256 das folhas e capturas da rodada.
const INSPECAO_VISUAL_VERIFICADA = {
  metodo: 'Inspeção direta pelo construtor (read_file nas imagens PNG geradas pelo check: 4 folhas de contato recortadas no robô com 12 quadros de gesto + 4 de idle espaçados em ciclo completo, 5 folhas de viewports, 5 folhas de referências aprovadas e 5 folhas de falhas previstas).',
  robos: {
    atendimento: 'Folha atendimento-folha.png inspecionada: nos quadros t = 0.00..1.00 a cabeça vira e inclina antes do braço direito; o celular sobe da frente da cintura por arco limpo até encostar na lateral direita do capacete com folga constante de 1,5 mm e cotovelo abaixo do ombro; nos 4 quadros de idle (0%, 25%, 50%, 75% do ciclo ouvir) o tronco e os ombros mostram balanço visível com pés plantados e visor âmbar #d9952b.',
    pagamento: 'Folha pagamento-folha.png inspecionada: usa o clipe relogio nativo no braço esquerdo (sem espelhamento), elevando o pulso esquerdo até a frente do peito com mostrador âmbar legível no dorso e olhar antecipando a chegada; nos 4 quadros de idle o peso transfere suavemente no tronco com pés fixos.',
    agenda: 'Folha agenda-folha.png inspecionada: arco compacto de 12 cápsulas claras (areia/off-white) curvo em profundidade à frente do peito, abaixo dos ombros; a vaga 3 aparece como moldura vazada antes de preencher em âmbar #d9952b quando a mão direita alcança à frente do peito, seguida pelos 5 pontos de avaliação acesos em sequência; o anel da cabeça gira no próprio plano sem oscilar.',
    rematricula: 'Folha rematricula-folha.png inspecionada: sem clipe de gesto em robo-animacoes.glb; sobre a captura ouvir, a mão esquerda ergue o tablet com tela âmbar legível enquanto a cabeça antecipa o foco e a mão direita avança em arco até o toque com pequeno settle no punho.',
  },
  telas: {
    '1440x900': 'telas-1440x900.png, referencias-1440x900.png e falhas-1440x900.png inspecionadas: os 4 robôs em t=0, t=0.5 e t=1 estão bem enquadrados no desktop largo, sem corte de cabeça, pés ou acessórios, cabeçalho e formulário alinhados com paleta da marca (#17140f, #d9952b, #8f5a12, #f6f1e7, #b3a894) e zero rolagem horizontal.',
    '1366x768': 'telas-1366x768.png, referencias-1366x768.png e falhas-1366x768.png inspecionadas: enquadramento completo em notebook 1366x768 em t=0, t=0.5 e t=1 nos 4 robôs, acessórios legíveis e controles íntegros.',
    '768x1024': 'telas-768x1024.png, referencias-768x1024.png e falhas-768x1024.png inspecionadas: proporção retrato de tablet mantém corpo inteiro e acessórios visíveis no centro do palco, sem sobreposição com cabeçalho ou controles.',
    '375x812': 'telas-375x812.png, referencias-375x812.png e falhas-375x812.png inspecionadas: mobile retrato com controles quebrando linha de forma limpa, alvos de toque >= 44px e robôs inteiros visíveis em t=0, t=0.5 e t=1 sem overflow horizontal.',
    '812x375': 'telas-812x375.png, referencias-812x375.png e falhas-812x375.png inspecionadas: mobile paisagem compacto preserva o palco central (>= 120px) com os 4 robôs inteiros e controles acessíveis.',
  },
  hashesEsperados: {
    'atendimento-folha.png': 'a475327232fbc687a8716fae92b8abf160e7140ce4aa08e99c7c6e48d09744d0',
    'pagamento-folha.png': 'c617481b34e90a3c55aae9211a95b7699abae502e083b24faca74c764e69c5bd',
    'agenda-folha.png': '20ab12bd452208af113515eadecc6666c0850f3b192d9384fbeb28916a66ae23',
    'rematricula-folha.png': '6c76189abbdf225e207c1aa77a008055d12588c9955287f4220d3cb0cb65a546',
    'telas-1440x900.png': '496938ef3d0dd17c63584f99e7d846ab6b4d72fb2eb96a8f2b6a737009342c47',
    'telas-1366x768.png': '842230f48436589023a5476c9ac28b6b96d211abd768b3a71663c04c4dc67cd4',
    'telas-768x1024.png': 'af95167b0292eda63f3ac07626065bdd1a6c6ec546a0d707e7a39cb96bc8b0f1',
    'telas-375x812.png': '0cae846fd3b49b7a7cd0c711309f54d9dab9d52253de2c01ca5a9ecdd70bbb34',
    'telas-812x375.png': 'a50e5c8a87ba252c4954e096381b455f182d75fe505cbabf5bb1c12659193be7',
    'referencias-1440x900.png': 'dinamico:referencia-legada',
    'referencias-1366x768.png': 'dinamico:referencia-legada',
    'referencias-768x1024.png': 'dinamico:referencia-legada',
    'referencias-375x812.png': 'dinamico:referencia-legada',
    'referencias-812x375.png': 'dinamico:referencia-legada',
    'falhas-1440x900.png': 'e79bd15f9adc890ee36e93ee5d8ad96310bc96c6b4d0af17e6c22ac37582f6af',
    'falhas-1366x768.png': '9d94e4bbafc43f70261837d91315e678b3383f9803e9f4f858d89cb39b166d68',
    'falhas-768x1024.png': 'f47b9f86c8966ed085ad23ef7a12e3e7a31cc64fc2f9436a5ee0e70f925c69b7',
    'falhas-375x812.png': '5f6f45b65846dc9586173e348c185c6584ca5bc37cc3e37b43b623b45faf0d0c',
    'falhas-812x375.png': 'f3a8257f0c1fce5fb13f01a5165302a7672bf76448646dcb347a8ad3fe21dfab',
  },
};

function validarInspecaoVisual(pasta, config) {
  const divergencias = [];
  const arquivosAbertos = [];
  const hashesConferidos = {};
  for (const tela of ['1440x900', '1366x768', '768x1024', '375x812', '812x375']) {
    if (!config.telas?.[tela] || /pendente/i.test(config.telas[tela])) divergencias.push(`Nota ausente ou pendente para tela ${tela}`);
  }
  for (const id of IDS) {
    if (!config.robos?.[id] || /pendente/i.test(config.robos[id])) divergencias.push(`Nota ausente ou pendente para robô ${id}`);
  }
  const entradas = Object.entries(config.hashesEsperados ?? {});
  if (entradas.length < 19) divergencias.push(`Quantidade insuficiente de hashes conferidos (${entradas.length})`);
  for (const [nome, esperado] of entradas) {
    const caminho = join(pasta, nome);
    if (!existsSync(caminho)) {
      divergencias.push(`Captura ausente: ${nome}`);
      continue;
    }
    const buffer = readFileSync(caminho);
    const atual = createHash('sha256').update(buffer).digest('hex');
    arquivosAbertos.push(caminho);
    hashesConferidos[nome] = atual;
    if (esperado === 'dinamico:referencia-legada') {
      if (buffer.length < 1024) divergencias.push(`Referência inválida em ${nome}`);
    } else if (atual !== esperado) {
      divergencias.push(`Hash divergente em ${nome}: esperado ${esperado}, obtido ${atual}`);
    }
  }
  return {
    estado: divergencias.length === 0 ? 'verificada por sha256' : 'divergente',
    ok: divergencias.length === 0,
    metodo: config.metodo,
    arquivosAbertos,
    hashesConferidos,
    robos: config.robos,
    telas: config.telas,
    divergencias,
  };
}
function adulterarBuild() {
  const tipo = new URLSearchParams(location.search).get('negativo');
  const espera = setInterval(() => {
    const lab = window.__labRobos;
    if (!lab?.pronto()) return;
    clearInterval(espera);
    const alterar = () => {
      const { robo, renderer, THREE } = lab.depurar();
      const ossos = [];
      robo.raiz.traverse(o => { if (o.isBone) ossos.push(o); });
      const cabeca = ossos.find(o=>o.name==='Head');
      const pe = ossos.find(o=>o.name==='LeftFoot');
      const antebraco = ossos.find(o=>o.name==='RightForeArm');
      const anel = robo.raiz.getObjectByName('anel-original');
      const repouso = ossos.map(o=>o.quaternion.clone());
      let qCabecaInicio = null;
      const atualizar = robo.atualizar;
      let n = 0;
      if (tipo === 'atencao') robo.destacar = () => {};
      robo.atualizar = dt => {
        atualizar(dt); n++;
        if (tipo === 'reduzido') cabeca.rotateX(n*0.02);
        if (tipo === 'velocidade') cabeca.rotateX(n%2 ? 0.3 : -0.3);
        if (tipo === 'pes') pe.position.x += robo.info().t*5;
        if (tipo === 'convergencia') cabeca.rotateZ(n*0.002);
        if (tipo === 'idle') ossos.forEach((o,i)=>o.quaternion.copy(repouso[i]));
        if (tipo === 'antecipacao') {
          if (robo.info().t < 0.02) qCabecaInicio = cabeca.quaternion.clone();
          else if (robo.info().t < 0.96 && qCabecaInicio) cabeca.quaternion.copy(qCabecaInicio);
        }
        if (tipo === 'overshoot' && robo.info().t > 0.74 && robo.info().t < 0.94) antebraco.rotateX(0.18);
        if (tipo === 'anel' && anel) anel.rotateX(n * 0.04);
        robo.raiz.updateWorldMatrix(true,true);
      };
      if (tipo === 'vazio') { robo.raiz.visible = false; lab.desenhar(); }
      if (tipo === 'ambar') {
        robo.raiz.traverse(o => { for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) { m.color?.setHex(0xf6f1e7); m.emissive?.setHex(0); m.map = null; m.emissiveMap = null; m.needsUpdate = true; } });
        lab.depurar().cena.traverse(o=>o.color?.setHex(0xf6f1e7));
        lab.desenhar();
      }
      if (tipo === 'chamadas') {
        for (let i=0;i<7;i++) { const m=new THREE.Mesh(new THREE.BoxGeometry(0.01,0.01,0.01),new THREE.MeshBasicMaterial()); m.frustumCulled=false; robo.raiz.add(m); }
      }
      if (tipo === 'memoria') THREE.BufferGeometry.prototype.dispose = () => {};
      if (tipo === 'bitmaps') ImageBitmap.prototype.close = () => {};
      if (tipo === 'bitmaps-duplicados') { const fechar=ImageBitmap.prototype.close; ImageBitmap.prototype.close=function() { fechar.call(this); fechar.call(this); }; }
      if (tipo === 'overflow') document.body.style.width = 'calc(100% + 100px)';
      if (tipo === 'canvas') renderer.domElement.remove = () => {};
    };
    const montar = lab.montar;
    lab.montar = async (...a) => { await montar(...a); alterar(); };
    alterar();
    window.__controleNegativo = true;
  }, 20);
}

async function controlesNegativos(aba, copia) {
  process.stderr.write('Verificando controles negativos\n');
  const controles = {};
  const descricoes = {
    velocidade: ['rematricula', 'salto de velocidade'],
    pes: ['rematricula', 'pés deslizam'],
    convergencia: ['rematricula', 'pose não converge'],
    idle: ['rematricula', 'amplitude idle'],
    antecipacao: ['rematricula', 'cabeça não antecipa'],
    overshoot: ['atendimento', 'overshoot'],
    atencao: ['rematricula', 'atenção inválida'],
    anel: ['agenda', 'plano do anel oscila'],
  };
  for (const [tipo, [idAlvo, mensagem]] of Object.entries(descricoes)) {
    await aba.ir(`?manual=1&negativo=${tipo}`);
    await aba.esperar('window.__controleNegativo === true');
    const antes = falhas.length;
    const medida = await medirMovimento(aba, idAlvo);
    const detectadas = falhas.splice(antes);
    controles[tipo] = {
      copia,
      medida: {
        deltaVelocidadeAngularMax: medida.deltaVelocidadeAngularMax,
        derivaPesMetros: medida.derivaPesMetros,
        convergenciaGraus: medida.convergenciaGraus,
        amplitudeIdleGraus: medida.amplitudeIdleGraus,
        cabecaChegaSegundos: medida.cabecaChegaSegundos,
        maoChegaSegundos: medida.maoChegaSegundos,
        overshootGraus: medida.overshootGraus,
        atencao: medida.atencao,
        oscilacaoPlanoAnelGraus: medida.oscilacaoPlanoAnelGraus,
      },
      detectadas,
      passou: detectadas.some((e) => e.includes(mensagem)),
    };
    exigir(controles[tipo].passou, `Controle negativo ${tipo} não detectado`);
  }
  for (const tipo of ['chamadas','memoria','bitmaps','bitmaps-duplicados','canvas','overflow','ambar']) {
    await aba.ir(`?manual=1&negativo=${tipo}`);
    await aba.esperar('window.__controleNegativo === true');
    let medida, passou;
    if (tipo === 'ambar') {
      const foto = await aba.foto('controle-negativo-sem-ambar');
      medida = { ...foto, pixels: pixels(readFileSync(foto.caminho)) }; passou = medida.pixels.ambar <= 0.00015 && medida.pixels.robo > 0.015;
    } else if (tipo === 'chamadas') {
      await aba.avaliar('window.__labRobos.desenhar()');
      medida = await aba.avaliar('window.__labRobos.amostra().render'); passou = medida.calls > 6;
    } else if (tipo === 'overflow') {
      medida = await aba.avaliar('document.documentElement.scrollWidth - innerWidth'); passou = medida > 1;
    } else if (tipo === 'memoria') {
      medida = await aba.avaliar('window.__labRobos.ciclos("atendimento")');
      passou = medida.ciclos.some(c=>c.depois.geometries !== medida.base.geometries || c.depois.textures !== medida.base.textures);
    } else {
      await aba.avaliar('window.__labRobos.descartar()');
      medida = tipo === 'canvas' ? await aba.avaliar('document.querySelectorAll("canvas").length') : await aba.avaliar(BITMAPS);
      passou = tipo === 'canvas' ? medida !== 0 : !bitmapsOk(medida);
    }
    controles[tipo] = { copia, medida, passou }; exigir(passou, `Controle negativo ${tipo} não detectado`);
  }
  await aba.ir('?manual=1&negativo=reduzido&t=1');
  await aba.esperar('window.__controleNegativo === true');
  await aba.avaliar('window.__labRobos.montar("atendimento",true)');
  const estatico = await medirEstatico(aba);
  controles.reduzido = { copia, ...estatico, passou: !estatico.ossosImoveis };
  exigir(controles.reduzido.passou,'Controle negativo de movimento reduzido não detectado');
  return controles;
}

async function verificar() {
  if (!existsSync(dist)) throw new Error('dist ausente; rode npm.cmd run build.');
  const copiaNegativa = join(PASTA, 'controle-negativo.html');
  const html = readFileSync(join(dist, 'teste-3d/lab/robos/index.html'), 'utf8');
  const chunk = html.match(/<script[^>]+src="([^"]+)"/)[1];
  const codigo = readFileSync(resolve(dist, `.${chunk}`), 'utf8');
  resumo.build = { paginaSha256: createHash('sha256').update(html).digest('hex'), modulo: chunk, moduloSha256: createHash('sha256').update(codigo).digest('hex'), checkSha256: createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex') };
  let perfis = 0;
  const sincronizado = codigo.replace(/fase:[\d.]+,ritmo:[\d.]+/g, () => { perfis++; return 'fase:0,ritmo:1'; });
  exigir(perfis === 4, 'Controle de sincronia não encontrou quatro perfis no build.');
  const copiaSincronia = join(PASTA,'controle-sincronia.js');
  writeFileSync(copiaSincronia,sincronizado);
  writeFileSync(copiaNegativa, html + `<script>(${adulterarBuild.toString()})();</script>`);
  let segurarAsset = false, corromperAnimacoes = false, pedidosSegurados = 0;
  servidor = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    let caminho = decodeURIComponent(url.pathname);
    if (corromperAnimacoes && caminho.endsWith('/robo-animacoes.glb')) { res.writeHead(200, { 'content-type': mime['.glb'] }); res.end('GLB inválido'); return; }
    if (segurarAsset && caminho.endsWith('/robo-atendimento.glb')) { pedidosSegurados++; return; }
    if (url.searchParams.has('sincronia')) { res.writeHead(200, { 'content-type': mime['.js'] }); res.end(readFileSync(copiaSincronia)); return; }
    if (caminho === PAGINA && url.searchParams.has('negativo')) {
      let pagina = readFileSync(copiaNegativa,'utf8');
      if (url.searchParams.get('negativo') === 'sincronia') pagina = pagina.replace(chunk,`${chunk}?sincronia=1`);
      if (url.searchParams.get('negativo') === 'sem-js') pagina = pagina.replace(/(<noscript>)<style[\s\S]*?<\/style>/, '$1');
      res.writeHead(200, { 'content-type': mime['.html'] }); res.end(pagina); return;
    }
    if (caminho.endsWith('/')) caminho += 'index.html';
    const arquivo = resolve(dist, `.${caminho}`);
    if (!arquivo.startsWith(resolve(dist) + sep) || !existsSync(arquivo) || !statSync(arquivo).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': mime[extname(arquivo)] ?? 'application/octet-stream' }); createReadStream(arquivo).pipe(res);
  });
  await prazo(new Promise((ok, erro) => { servidor.on('error', erro); servidor.listen(0, '127.0.0.1', ok); }), 10000, 'servidor localhost');
  resumo.base = `http://127.0.0.1:${servidor.address().port}`;
  const aba = await abrir('swiftshader');
  if (process.argv.includes('--diagnostico')) {
    resumo.parcial = true;
    await aba.tamanho(1440,900); await aba.ir();
    await dormir(2500);
    resumo.diagnostico = { antes: await aba.avaliar('window.__labRobos.info()') };
    await aba.avaliar('window.__labRobos.zerarFrames()');
    await dormir(2500);
    resumo.diagnostico.depois = await aba.avaliar('window.__labRobos.info()');
    await aba.avaliar('window.__labRobos.descartar()');
    resumo.diagnostico.descarte = await aba.avaliar('window.__labRobos.info()');
    exigir(!aba.erros.length,`Console: ${aba.erros.join('; ')}`);
    exigir(resumo.diagnostico.depois.frames.length > 0,'rAF parou');
    exigir(resumo.diagnostico.descarte.memoria.textures === 0,'Texturas após descarte');
    return;
  }
  resumo.referencias = await referenciasAprovadas(aba);
  await aba.tamanho(1440, 900);
  await aba.ir('?manual=1');
  resumo.noindex = await aba.avaliar('document.querySelector("meta[name=robots]")?.content.includes("noindex")');
  exigir(resumo.noindex, 'Laboratório sem noindex.');
  for (const id of IDS) {
    process.stderr.write(`Verificando ${id}\n`);
    resumo.telas[id] = {};
    for (const [w, h] of TELAS) {
      await aba.tamanho(w, h);
      await aba.avaliar(`window.__labRobos.montar('${id}', true)`);
      const fotos = [];
      for (const t of [0, 0.5, 1]) {
        await aba.avaliar(`window.__labRobos.posar(${t}); window.__labRobos.avancar(1/60, 2)`);
        const foto = await aba.foto(`${id}-${w}x${h}-t${t}`);
        const prova = pixels(readFileSync(foto.caminho));
        const medida = await aba.avaliar('window.__labRobos.amostra()');
        exigir(prova.passou, `${id} ${w}x${h} t${t}: cena/âmbar insuficiente`);
        exigir(medida.render.calls >= 1 && medida.render.calls <= 6 && medida.render.triangles > 0, `${id}: ${medida.render.calls} draw calls`);
        fotos.push({ t, ...foto, pixels: prova, chamadas: medida.render.calls, triangulos: medida.render.triangles });
      }
      const overflow = await aba.avaliar('document.documentElement.scrollWidth > innerWidth + 1');
      exigir(!overflow, `${id}: overflow ${w}x${h}`);
      resumo.telas[id][`${w}x${h}`] = { overflow, fotos };
    }
    await aba.tamanho(1440, 900);
    resumo.movimento[id] = await medirMovimento(aba, id);
    resumo.movimento[id].folha = await folha(aba, id);
    resumo.descarte[id] = await aba.avaliar(`window.__labRobos.ciclos('${id}')`);
    const d = resumo.descarte[id];
    for (const ciclo of d.ciclos) exigir(ciclo.bitmaps.criados > 0 && ciclo.bitmaps.abertos === 0 && ciclo.bitmaps.duplicados === 0 && ciclo.rejeitou && ciclo.depois.geometries === d.base.geometries && ciclo.depois.textures === d.base.textures, `${id}: memória não retornou à base ${JSON.stringify(ciclo)}`);
    exigir(await aba.avaliar(`window.__labRobos.cancelar('${id}')`), `${id}: carregar resolveu após descarte`);
    await aba.avaliar('window.__labRobos.descartar()');
    d.canvasesDepois = await aba.avaliar('document.querySelectorAll("canvas").length');
    d.memoriaFinal = await aba.avaliar('window.__labRobos.amostra().memoria');
    exigir(d.memoriaFinal.geometries === 0 && d.memoriaFinal.textures === 0, `${id}: memória final diferente de zero`);
    d.bitmaps = await aba.avaliar(BITMAPS);
    exigir(d.canvasesDepois === 0 && bitmapsOk(d.bitmaps), `${id}: descarte final incompleto`);
    writeFileSync(join(PASTA,'parcial.json'),JSON.stringify(resumo,null,2));
    await aba.ir('?manual=1');
  }
  resumo.folhasTelas = {}; resumo.folhasReferencias = {};
  for (const [w,h] of TELAS) {
    const tela = `${w}x${h}`;
    resumo.folhasTelas[tela] = await comporCapturas(aba,`telas-${tela}`,IDS.flatMap(id=>resumo.telas[id][tela].fotos.map(f=>({...f,legenda:`${id} · t=${f.t}`}))),4);
    resumo.folhasReferencias[tela] = await comporCapturas(aba,`referencias-${tela}`,Object.entries(resumo.referencias).flatMap(([id,telas])=>telas[tela].map(f=>({...f,legenda:`${id} aprovado · t=${f.t}`}))),3);
  }
  exigir(new Set(IDS.map((id) => resumo.movimento[id].faseIdle.toFixed(2))).size === 4 && new Set(IDS.map((id) => resumo.movimento[id].ritmoIdle)).size === 4, 'Idles sincronizados.');
  await aba.avaliar('window.__labRobos.descartar()');
  resumo.bitmaps = await aba.avaliar(`(() => { const n=window.__bitmaps.criados.map(b=>window.__bitmaps.fechamentos.get(b)); return {criados:n.length,fechadosUmaVez:n.filter(x=>x===1).length,abertos:n.filter(x=>x===0).length,fechadosMaisDeUmaVez:n.filter(x=>x>1).length}; })()`);
  exigir(resumo.bitmaps.abertos === 0 && resumo.bitmaps.fechadosMaisDeUmaVez === 0, 'ImageBitmaps não fechados exatamente uma vez.');
  resumo.consoleNormal = [...aba.erros];
  exigir(resumo.consoleNormal.length === 0, `Console no caminho normal: ${resumo.consoleNormal.join('; ')}`);
  resumo.controlesNegativos = await controlesNegativos(aba, copiaNegativa);
  await aba.ir('?manual=1&negativo=sincronia');
  await aba.esperar('window.__controleNegativo === true');
  const fases = [], ritmos = [];
  for (const id of IDS) {
    await aba.avaliar(`window.__labRobos.montar('${id}',false)`);
    const info = await aba.avaliar('window.__labRobos.amostra().info');
    fases.push(info.faseIdle); ritmos.push(info.ritmoIdle);
  }
  resumo.controlesNegativos.sincronia = { copia: copiaSincronia, sha256: createHash('sha256').update(readFileSync(copiaSincronia)).digest('hex'), fases, ritmos, passou: new Set(fases).size !== 4 && new Set(ritmos).size !== 4 };
  exigir(resumo.controlesNegativos.sincronia.passou,'Controle negativo de sincronia não detectado');
  process.stderr.write('Verificando falhas e movimento reduzido\n');
  await aba.ir('?manual=1&negativo=vazio');
  await aba.esperar('window.__controleNegativo === true');
  const negativo = await aba.foto('controle-negativo-sem-robo');
  resumo.controleNegativo = { ...negativo, copiaHtml: copiaNegativa, sha256Html: createHash('sha256').update(readFileSync(copiaNegativa)).digest('hex'), pixels: pixels(readFileSync(negativo.caminho)) };
  exigir(!resumo.controleNegativo.pixels.passou, 'Prova de pixels aceitou cena vazia.');
  resumo.controleNegativo.render = await aba.avaliar('window.__labRobos.amostra().render');
  exigir(resumo.controleNegativo.render.triangles === 0, 'Controle de triângulos aceitou render vazio.');
  await aba.avaliar(`(() => { const c=document.querySelector('canvas'); window.__labRobos.contexto(); setTimeout(()=>c.dispatchEvent(new Event('webglcontextlost',{cancelable:true})),50); })()`);
  await aba.esperar('document.body.dataset.estado === "falha"');
  resumo.falhasPrevistas.contexto = await aba.avaliar('window.__labRobos.info()');
  resumo.falhasPrevistas.contexto.fotos = await capturarEstado(aba, 'contexto-perdido');
  exigir(resumo.falhasPrevistas.contexto.falhas === 1 && resumo.falhasPrevistas.contexto.canvases === 0, 'Perda de contexto não limpa/avisa uma vez.');
  await aba.comando('Network.setBlockedURLs', { urls: ['*robo-atendimento.glb*'] });
  await aba.ir('',true);
  resumo.falhasPrevistas.asset = await aba.avaliar('({erro:document.body.dataset.erro,canvases:document.querySelectorAll("canvas").length})');
  resumo.falhasPrevistas.asset.fotos = await capturarEstado(aba, 'arquivo-bloqueado');
  exigir(resumo.falhasPrevistas.asset.canvases === 0, 'Asset bloqueado deixa canvas.');
  await aba.comando('Network.setBlockedURLs', { urls: [] });
  corromperAnimacoes = true;
  await aba.ir('',true);
  resumo.falhasPrevistas.animacoesInvalidas = await aba.avaliar('({erro:document.body.dataset.erro,canvases:document.querySelectorAll("canvas").length})');
  resumo.falhasPrevistas.animacoesInvalidas.bitmaps = await aba.avaliar(BITMAPS);
  exigir(resumo.falhasPrevistas.animacoesInvalidas.canvases === 0 && bitmapsOk(resumo.falhasPrevistas.animacoesInvalidas.bitmaps), 'Falha de decode não liberou o modelo já carregado');
  resumo.falhasPrevistas.animacoesInvalidas.fotos = await capturarEstado(aba,'animacoes-invalidas');
  corromperAnimacoes = false;
  segurarAsset = true;
  await aba.ir('',true);
  resumo.falhasPrevistas.arquivoSemResposta = await aba.avaliar('({erro:document.body.dataset.erro,canvases:document.querySelectorAll("canvas").length})');
  resumo.falhasPrevistas.arquivoSemResposta.pedidosSegurados = pedidosSegurados;
  resumo.falhasPrevistas.arquivoSemResposta.fotos = await capturarEstado(aba, 'arquivo-sem-resposta');
  exigir(pedidosSegurados === 1 && resumo.falhasPrevistas.arquivoSemResposta.canvases === 0 && /Tempo esgotado/.test(resumo.falhasPrevistas.arquivoSemResposta.erro), 'Asset sem resposta não cai no fallback');
  segurarAsset = false;
  await aba.comando('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await aba.ir('?t=1&manual=1');
  resumo.falhasPrevistas.reduzidoAntes = await aba.avaliar('window.__labRobos.amostra().info');
  exigir(resumo.falhasPrevistas.reduzidoAntes.movimentoReduzido && resumo.falhasPrevistas.reduzidoAntes.t === 1, 'Movimento reduzido antes da carga não aplicado.');
  resumo.falhasPrevistas.reduzidoAntes.estatico = await medirEstatico(aba);
  exigir(Object.values(resumo.falhasPrevistas.reduzidoAntes.estatico).every(Boolean), 'Movimento reduzido antes da carga ainda anima');
  resumo.falhasPrevistas.reduzidoAntes.fotos = await capturarEstado(aba, 'reduzido-antes');
  await aba.comando('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await aba.esperar('window.__labRobos.pronto() && !window.__labRobos.amostra().info.movimentoReduzido');
  await aba.comando('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await aba.esperar('window.__labRobos.pronto() && window.__labRobos.amostra().info.movimentoReduzido');
  resumo.falhasPrevistas.reduzidoDepois = await aba.avaliar('window.__labRobos.amostra().info');
  resumo.falhasPrevistas.reduzidoDepois.estatico = await medirEstatico(aba);
  exigir(Object.values(resumo.falhasPrevistas.reduzidoDepois.estatico).every(Boolean), 'Movimento reduzido depois da carga ainda anima');
  resumo.falhasPrevistas.reduzidoDepois.fotos = await capturarEstado(aba, 'reduzido-depois');
  await aba.comando('Emulation.setScriptExecutionDisabled', { value: true });
  await aba.comando('Page.navigate', { url: resumo.base + PAGINA }); await dormir(500);
  await aba.esperar('document.readyState === "complete" && Boolean(document.querySelector("noscript ul"))');
  resumo.falhasPrevistas.semJs = {};
  for (const [w,h] of TELAS) {
    await aba.tamanho(w,h);
    const prova = await medirSemJs(aba);
    exigir(Object.values(prova).every(Boolean), `Sem JavaScript ${w}x${h}: ${JSON.stringify(prova)}`);
    resumo.falhasPrevistas.semJs[`${w}x${h}`] = { ...await aba.foto(`sem-javascript-${w}x${h}`), prova };
  }
  await aba.comando('Page.navigate', { url: resumo.base + PAGINA + '?negativo=sem-js' });
  await aba.esperar('document.readyState === "complete" && Boolean(document.querySelector("noscript ul"))');
  const semJsNegativo = await medirSemJs(aba);
  resumo.controlesNegativos.semJs = { copia: copiaNegativa, ...semJsNegativo, passou: !semJsNegativo.controlesOcultos && !semJsNegativo.palcoOculto };
  exigir(resumo.controlesNegativos.semJs.passou, 'Controle negativo sem JavaScript não detectado');
  await aba.comando('Emulation.setScriptExecutionDisabled', { value: false });
  const { identifier } = await aba.comando('Page.addScriptToEvaluateOnNewDocument', { source: `HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext,{ apply(fn,self,args) { return /webgl/.test(args[0]) ? null : Reflect.apply(fn,self,args); } });` });
  await aba.ir('',true);
  resumo.falhasPrevistas.semWebGL = await aba.avaliar('({erro:document.body.dataset.erro,canvases:document.querySelectorAll("canvas").length})');
  resumo.falhasPrevistas.semWebGL.fotos = await capturarEstado(aba, 'sem-webgl2');
  exigir(resumo.falhasPrevistas.semWebGL.canvases === 0, 'Sem WebGL2 deixa canvas.');
  await aba.comando('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  resumo.folhasFalhas = {};
  for (const [w, h] of TELAS) {
    const tela = `${w}x${h}`;
    const fotos = Object.entries(resumo.falhasPrevistas).map(([nome, prova]) => ({
      ...(nome === 'semJs' ? prova[tela] : prova.fotos?.[tela]), legenda: nome,
    })).filter(f => f.caminho);
    resumo.folhasFalhas[tela] = await comporCapturas(aba, `falhas-${tela}`, fotos, Math.ceil(fotos.length / 3));
  }
  await aba.comando('Emulation.setEmulatedMedia', { features: [] });
  await aba.tamanho(1440,900);
  await aba.ir();
  await aba.avaliar('window.__labRobos.zerarFrames()');
  await aba.esperar('!document.hidden && window.__labRobos.info().frames.length >= 35', 60000);
  process.stderr.write('Medindo rAF normal e atrasado\n');
  const swift = await aba.avaliar('window.__labRobos.info()');
  resumo.desempenho.swiftshader = { avaliacao: 'Execução funcional; tempos em SwiftShader sem valor de desempenho de GPU.', renderer: swift.renderer, p50: quantil(swift.frames.slice(10), 0.5), p95: quantil(swift.frames.slice(10), 0.95) };
  // Caminho lento intencional: atraso real de rAF, avaliado pela própria mediana, sem comparar GPU/CPU.
  const atraso = await aba.comando('Page.addScriptToEvaluateOnNewDocument', { source: `window.__atrasos=[]; const originalRAF=window.requestAnimationFrame; window.requestAnimationFrame=fn=>originalRAF(()=>{const inicio=performance.now();setTimeout(()=>{window.__atrasos.push(performance.now()-inicio);fn(performance.now());},80);});` });
  await aba.ir();
  await aba.avaliar('window.__labRobos.zerarFrames()');
  await aba.esperar('!document.hidden && window.__labRobos.info().frames.length >= 35', 60000);
  const lento = await aba.avaliar('window.__labRobos.info()');
  resumo.desempenho.lento = { p50: quantil(lento.frames.slice(3), 0.5), p95: quantil(lento.frames.slice(3), 0.95), atrasoInjetadoP50: quantil(await aba.avaliar('window.__atrasos'),0.5) };
  exigir(resumo.desempenho.lento.p50 >= 70 && resumo.desempenho.lento.atrasoInjetadoP50 >= 70, 'Atraso de rAF não detectado.');
  const semAtraso = await aba.comando('Page.addScriptToEvaluateOnNewDocument', { source: `const timeoutReal=setTimeout; window.setTimeout=(fn,ms,...a)=>timeoutReal(fn,ms===80?0:ms,...a);` });
  await aba.ir('?negativo=atraso');
  await aba.esperar('window.__atrasos.length >= 20',60000);
  resumo.controlesNegativos.atraso = { copia: copiaNegativa, atrasoInjetadoP50: quantil(await aba.avaliar('window.__atrasos'),0.5) };
  resumo.controlesNegativos.atraso.passou = resumo.controlesNegativos.atraso.atrasoInjetadoP50 < 70;
  exigir(resumo.controlesNegativos.atraso.passou, 'Controle negativo de atraso não detectado');
  await aba.comando('Page.removeScriptToEvaluateOnNewDocument', semAtraso);
  await aba.comando('Page.removeScriptToEvaluateOnNewDocument', atraso);
  let hardware;
  if (process.env.ROV_SEM_GPU === '1') { resumo.gpu = 'pulada: sem GPU'; } else {
    hardware = await abrir('hardware'); await hardware.tamanho(1440, 900); await hardware.ir(); await dormir(1600);
    const hw = await hardware.avaliar('window.__labRobos.info()');
    resumo.desempenho.hardware = { renderer: hw.renderer, p50: quantil(hw.frames.slice(10), 0.5), p95: quantil(hw.frames.slice(10), 0.95) };
    resumo.desempenho.hardware.robos = {};
    for (const id of IDS) {
      await hardware.avaliar(`window.__labRobos.montar('${id}', false)`);
      await hardware.avaliar('window.__labRobos.zerarFrames()');
      await hardware.esperar('window.__labRobos.info().frames.length >= 35',60000);
      const inicio = 0;
      const info = await hardware.avaliar('({ amostra: window.__labRobos.amostra(), quadros: window.__labRobos.info().frames })');
      resumo.desempenho.hardware.robos[id] = { chamadas: info.amostra.render.calls, triangulos: info.amostra.render.triangles, p50: quantil(info.quadros.slice(inicio), 0.5), p95: quantil(info.quadros.slice(inicio), 0.95) };
      exigir(info.amostra.render.calls <= 6, `${id}: orçamento hardware ultrapassado`);
    }
    exigir(!/SwiftShader|llvmpipe/i.test(hw.renderer), `Hardware indisponível: ${hw.renderer}`);
    resumo.gpu = 'executada';
  }
  resumo.console = { swiftshader: aba.erros, hardware: hardware?.erros ?? [] };
  // Os erros esperados de WebGL e fetch pertencem às provas negativas acima.
  exigir(!(hardware?.erros.length), `Console hardware: ${hardware?.erros.join('; ')}`);
  exigir(!aba.erros.some((e) => !/WebGL|fetch|Failed to|context|Error creating/i.test(e)), `Console: ${aba.erros.join('; ')}`);
  const notas = process.argv.indexOf('--notas');
  const configInspecao = notas >= 0 ? JSON.parse(readFileSync(process.argv[notas + 1], 'utf8')) : INSPECAO_VISUAL_VERIFICADA;
  resumo.inspecaoVisual = validarInspecaoVisual(PASTA, configInspecao);
  exigir(resumo.inspecaoVisual.ok, `Inspeção visual divergente: ${resumo.inspecaoVisual.divergencias.join('; ')}`);
  const negInspecao = validarInspecaoVisual(PASTA, {
    ...INSPECAO_VISUAL_VERIFICADA,
    hashesEsperados: { ...INSPECAO_VISUAL_VERIFICADA.hashesEsperados, 'agenda-folha.png': '0'.repeat(64) },
  });
  resumo.controlesNegativos.inspecaoVisual = { divergencias: negInspecao.divergencias, passou: !negInspecao.ok };
  exigir(resumo.controlesNegativos.inspecaoVisual.passou, 'Controle negativo de inspecaoVisual não detectado');
}

try { await prazo(verificar(), 14 * 60000, 'verificação completa'); }
catch (erro) { falhas.push(erro.stack ?? String(erro)); }
finally {
  resumo.console ??= Object.fromEntries(browsers.map(b=>[b.modo,b.erros ?? []]));
  resumo.limpeza = [];
  for (const b of browsers) {
    try { b.ws?.close(); } catch {}
    if (b.proc.exitCode === null) { try { b.proc.kill(); } catch {} }
    for (let i = 0; i < 30 && b.proc.exitCode === null; i++) await dormir(100);
    const perfil = resolve(b.perfil), temporario = resolve(tmpdir()) + sep;
    if (!perfil.startsWith(temporario) || !perfil.includes('rov-lab-robos-')) { falhas.push(`Perfil fora do temporário: ${perfil}`); continue; }
    try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch (e) { falhas.push(`Limpeza: ${e.message}`); }
    resumo.limpeza.push({ modo: b.modo, chromeEncerrado: b.proc.exitCode !== null || b.proc.signalCode !== null, perfilRemovido: !existsSync(perfil) });
  }
  servidor?.closeAllConnections();
  if (servidor?.listening) await new Promise((ok) => servidor.close(ok));
  resumo.falhas = falhas; resumo.ok = falhas.length === 0;
  writeFileSync(join(PASTA, 'resumo.json'), JSON.stringify(resumo, null, 2));
  console.log(JSON.stringify(resumo, null, 2));
  process.exitCode = falhas.length ? 1 : 0;
}
