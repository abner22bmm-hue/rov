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

const IDS = ['atendimento', 'pagamento', 'agenda', 'rematricula'];
const TELAS = [[1440, 900], [1366, 768], [768, 1024], [375, 812], [812, 375]];
const PAGINA = '/teste-3d/lab/robos/';
const PASTA = mkdtempSync(join(tmpdir(), 'rov-lab-robos-capturas-'));
const falhas = [];
const exigir = (ok, mensagem) => { if (!ok) falhas.push(mensagem); return ok; };
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
const resumo = {
  pagina: PAGINA, pasta: PASTA,
  // 90 graus/s entre quadros a 60 Hz = até 1,5 grau de variação no passo angular.
  limites: { deltaVelocidadeAngularGrausSegundoPorQuadro: 90, derivaPesMetros: 0.01, convergenciaGraus: 0.5, overshootGraus: 3, idleGraus: 18 },
  intervalosCaptura: { atendimento: [0.8, 2.55], pagamento: [0.5, 2.9], agenda: [0.18, 1.6], rematricula: null },
  referencias: [
    'src/scripts/robo3d.js (IK, telefone; quadro de corpo em 6,8 s)',
    'src/scripts/robo-pagamento3d.js (pulso [0.1,1.36,0.42], relógio)',
    'src/scripts/robo-rematricula3d.js (IK, encaixe de tablet e toque)',
    'C:/Users/Lucia/Documents/rov/.dispatch/continuidade/clipes/folhas/folha-robo-atendimento-telefone.png',
    'C:/Users/Lucia/Documents/rov/.dispatch/continuidade/clipes/folhas/folha-robo-pagamento-relogio.png',
    'C:/Users/Lucia/Documents/rov/.dispatch/continuidade/clipes/folhas/folha-robo-agenda-mao-aberta.png',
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
  const proc = spawn(executavel, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', ...flags, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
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
  const erros = [];
  ouvintes.add((msg) => {
    if (msg.sessionId !== sessionId) return;
    if (msg.method === 'Runtime.exceptionThrown') erros.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') erros.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
  });
  for (const dominio of ['Page', 'Runtime', 'Network']) await comando(`${dominio}.enable`, {});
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
    throw new Error(`Prazo esgotado: ${expressao}`);
  };
  return {
    comando, avaliar, esperar, erros,
    tamanho: (w, h) => comando('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 }),
    async ir(query = '') {
      await comando('Page.navigate', { url: resumo.base + PAGINA + query });
      await esperar('Boolean(window.__labRobos) || document.body?.dataset.estado === "falha"');
      await esperar('window.__labRobos?.pronto() || document.body?.dataset.estado === "falha"');
      const erroPagina = await avaliar('document.body.dataset.erro');
      if (erroPagina) throw new Error(erroPagina);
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
  for (let y = Math.round(h * 0.18); y < h * 0.72; y += 2) for (let x = 0; x < w; x += 2) {
    const i = (y * w + x) * canais, r = dados[i], g = dados[i + 1], b = dados[i + 2];
    total++;
    if (Math.max(Math.abs(r - 23), Math.abs(g - 20), Math.abs(b - 15)) > 24) robo++;
    if (r > 140 && r - b > 65 && g > r * 0.4 && g < r * 0.94) ambar++;
  }
  return { robo: robo / total, ambar: ambar / total, passou: robo / total > 0.015 && ambar / total > 0.00015 };
}
const angulo = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.reduce((s, n, i) => s + n * b[i], 0)))) * 180 / Math.PI;
const distancia = (a, b) => Math.hypot(...a.map((n, i) => n - b[i]));
const quantil = (valores, q) => { const v = [...valores].sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.floor(v.length * q))] ?? null; };

async function medirMovimento(aba, id) {
  const dados = await aba.avaliar(`(async () => {
    const lab = window.__labRobos; await lab.montar('${id}', false);
    lab.posar(0); lab.avancar(1/60, 120);
    const inicio = lab.amostra(), ida = [], volta = [], idle = [], espera = [];
    for (let i=0;i<120;i++) { lab.avancar(1/60,1,false); idle.push(lab.amostra()); }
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
    return { inicio, ida, volta, espera, final, retorno, idle };
  })()`);
  const frames = [...dados.ida, ...dados.espera, ...dados.volta];
  let deltaMax = 0, ossoDelta = '', deriva = 0, convergencia = 0, amplitudeIdle = 0, overshoot = 0;
  for (const nome of Object.keys(dados.inicio.ossos)) {
    let anterior = 0;
    for (let i = 1; i < frames.length; i++) {
      const velocidade = angulo(frames[i - 1].ossos[nome], frames[i].ossos[nome]) * 60;
      if (i > 1 && Math.abs(velocidade - anterior) > deltaMax) { deltaMax = Math.abs(velocidade - anterior); ossoDelta = nome; }
      anterior = velocidade;
    }
    convergencia = Math.max(convergencia, angulo(dados.inicio.ossos[nome], dados.retorno.ossos[nome]));
    for (const frame of dados.idle) amplitudeIdle = Math.max(amplitudeIdle, angulo(dados.idle[0].ossos[nome], frame.ossos[nome]));
  }
  for (const frame of [...dados.idle, ...frames]) {
    for (const nome of Object.keys(dados.inicio.pes)) deriva = Math.max(deriva, distancia(dados.inicio.pes[nome], frame.pes[nome]));
    overshoot = Math.max(overshoot, Math.abs(frame.info.gesto?.overshootGraus ?? 0));
  }
  const cabecaTotal = angulo(dados.inicio.ossos.Head, dados.final.ossos.Head);
  const maoTotal = distancia(dados.inicio.mao, dados.final.mao);
  const olhar = dados.ida.findIndex((f) => angulo(f.ossos.Head, dados.final.ossos.Head) < Math.max(4, cabecaTotal * 0.25));
  const mao = dados.ida.findIndex((f) => distancia(f.mao, dados.final.mao) < Math.max(0.03, maoTotal * 0.25));
  const resultado = {
    deltaVelocidadeAngularMax: deltaMax, ossoDelta, derivaPesMetros: deriva, convergenciaGraus: convergencia,
    amplitudeIdleGraus: amplitudeIdle, faseIdle: dados.inicio.info.faseIdle, ritmoIdle: dados.inicio.info.ritmoIdle,
    cabecaChegaSegundos: olhar < 0 ? null : olhar / 60, maoChegaSegundos: mao < 0 ? null : mao / 60,
    criterioChegada: 'Cabeça a 25% do ângulo final (mín. 4 graus); mão a 25% do percurso (mín. 3 cm), ambos medidos nos ossos.',
    overshootGraus: overshoot, quadroFinal: dados.final.info,
  };
  exigir(deltaMax < resumo.limites.deltaVelocidadeAngularGrausSegundoPorQuadro, `${id}: salto de velocidade angular ${deltaMax}`);
  exigir(deriva < 0.01, `${id}: pés deslizam ${deriva} m`);
  exigir(convergencia < 0.5, `${id}: pose não converge ${convergencia} graus`);
  exigir(amplitudeIdle > 0.1 && amplitudeIdle < 18, `${id}: amplitude idle ${amplitudeIdle}`);
  exigir(olhar >= 0 && mao >= 0 && olhar < mao, `${id}: cabeça não antecipa a mão (${olhar}/${mao})`);
  exigir(overshoot <= 3, `${id}: overshoot ${overshoot}`);
  return resultado;
}

async function folha(aba, id) {
  const quadros = [];
  await aba.avaliar(`window.__labRobos.montar('${id}', false)`);
  for (let i = 0; i < 16; i++) {
    await aba.avaliar(`window.__labRobos.posar(${i < 12 ? i / 11 : 0}); window.__labRobos.avancar(1/60, ${i < 12 ? 60 : 35})`);
    quadros.push(await aba.foto(`${id}-movimento-${String(i).padStart(2, '0')}`));
  }
  const fontes = quadros.map((f) => `data:image/png;base64,${readFileSync(f.caminho).toString('base64')}`);
  const data = await aba.avaliar(`(async () => {
    const c = document.createElement('canvas'); c.width=1440; c.height=900; const ctx=c.getContext('2d');
    const fontes=${JSON.stringify(fontes)};
    for(let i=0;i<fontes.length;i++) { const img=new Image(); img.src=fontes[i]; await img.decode(); ctx.drawImage(img,(i%4)*360,Math.floor(i/4)*225,360,225); ctx.fillStyle='#17140f'; ctx.fillRect((i%4)*360,Math.floor(i/4)*225,90,20); ctx.fillStyle='#f6f1e7'; ctx.font='12px sans-serif'; ctx.fillText(i<12?'t = '+(i/11).toFixed(2):'idle '+(i-11),(i%4)*360+8,Math.floor(i/4)*225+14); }
    return c.toDataURL('image/png').split(',')[1];
  })()`);
  return { ...salvar(`${id}-folha`, Buffer.from(data, 'base64')), quadros };
}

async function verificar() {
  if (!existsSync(dist)) throw new Error('dist ausente; rode npm.cmd run build.');
  const copiaNegativa = join(PASTA, 'controle-negativo.html');
  const html = readFileSync(join(dist, 'teste-3d/lab/robos/index.html'), 'utf8');
  writeFileSync(copiaNegativa, html + `<script>const limite=Date.now()+45000;const prova=setInterval(()=>{if(window.__labRobos?.pronto()){window.__labRobos.ocultar();window.__controleNegativo=true;clearInterval(prova);}else if(Date.now()>limite)clearInterval(prova);},50);</script>`);
  servidor = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    let caminho = decodeURIComponent(url.pathname);
    if (caminho === PAGINA && url.searchParams.has('negativo')) { res.writeHead(200, { 'content-type': mime['.html'] }); res.end(readFileSync(copiaNegativa)); return; }
    if (caminho.endsWith('/')) caminho += 'index.html';
    const arquivo = resolve(dist, `.${caminho}`);
    if (!arquivo.startsWith(resolve(dist) + sep) || !existsSync(arquivo) || !statSync(arquivo).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': mime[extname(arquivo)] ?? 'application/octet-stream' }); createReadStream(arquivo).pipe(res);
  });
  await prazo(new Promise((ok, erro) => { servidor.on('error', erro); servidor.listen(0, '127.0.0.1', ok); }), 10000, 'servidor localhost');
  resumo.base = `http://127.0.0.1:${servidor.address().port}`;
  const aba = await abrir('swiftshader');
  await aba.tamanho(1440, 900);
  await aba.ir('?manual=1');
  resumo.noindex = await aba.avaliar('document.querySelector("meta[name=robots]")?.content.includes("noindex")');
  exigir(resumo.noindex, 'Laboratório sem noindex.');
  for (const id of IDS) {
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
        exigir(medida.render.calls <= 6, `${id}: ${medida.render.calls} draw calls`);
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
    for (const ciclo of d.ciclos) exigir(ciclo.rejeitou && ciclo.depois.geometries === d.base.geometries && ciclo.depois.textures === d.base.textures, `${id}: memória não retornou à base ${JSON.stringify(ciclo)}`);
    exigir(await aba.avaliar(`window.__labRobos.cancelar('${id}')`), `${id}: carregar resolveu após descarte`);
  }
  exigir(new Set(IDS.map((id) => resumo.movimento[id].faseIdle.toFixed(2))).size === 4, 'Idles sincronizados.');
  resumo.bitmaps = await aba.avaliar(`(() => { const n=window.__bitmaps.criados.map(b=>window.__bitmaps.fechamentos.get(b)); return {criados:n.length,fechadosUmaVez:n.filter(x=>x===1).length,abertos:n.filter(x=>x===0).length,fechadosMaisDeUmaVez:n.filter(x=>x>1).length}; })()`);
  exigir(resumo.bitmaps.abertos === 0 && resumo.bitmaps.fechadosMaisDeUmaVez === 0, 'ImageBitmaps não fechados exatamente uma vez.');
  await aba.ir('?manual=1&negativo=1');
  await aba.esperar('window.__controleNegativo === true');
  const negativo = await aba.foto('controle-negativo-sem-robo');
  resumo.controleNegativo = { ...negativo, copiaHtml: copiaNegativa, sha256Html: createHash('sha256').update(readFileSync(copiaNegativa)).digest('hex'), pixels: pixels(readFileSync(negativo.caminho)) };
  exigir(!resumo.controleNegativo.pixels.passou, 'Prova de pixels aceitou cena vazia.');
  await aba.avaliar('window.__labRobos.contexto()');
  await aba.esperar('document.body.dataset.estado === "falha"');
  resumo.falhasPrevistas.contexto = await aba.avaliar('window.__labRobos.info()');
  exigir(resumo.falhasPrevistas.contexto.falhas === 1 && resumo.falhasPrevistas.contexto.canvases === 0, 'Perda de contexto não limpa/avisa uma vez.');
  await aba.comando('Network.setBlockedURLs', { urls: ['*robo-atendimento.glb*'] });
  await aba.comando('Page.navigate', { url: resumo.base + PAGINA });
  await aba.esperar('document.body?.dataset.estado === "falha"');
  resumo.falhasPrevistas.asset = await aba.avaliar('({erro:document.body.dataset.erro,canvases:document.querySelectorAll("canvas").length})');
  exigir(resumo.falhasPrevistas.asset.canvases === 0, 'Asset bloqueado deixa canvas.');
  await aba.comando('Network.setBlockedURLs', { urls: [] });
  await aba.comando('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await aba.ir('?t=1&manual=1');
  resumo.falhasPrevistas.reduzidoAntes = await aba.avaliar('window.__labRobos.amostra().info');
  exigir(resumo.falhasPrevistas.reduzidoAntes.movimentoReduzido && resumo.falhasPrevistas.reduzidoAntes.t === 1, 'Movimento reduzido antes da carga não aplicado.');
  await aba.comando('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await aba.esperar('window.__labRobos.pronto() && !window.__labRobos.amostra().info.movimentoReduzido');
  await aba.comando('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await aba.esperar('window.__labRobos.pronto() && window.__labRobos.amostra().info.movimentoReduzido');
  resumo.falhasPrevistas.reduzidoDepois = await aba.avaliar('window.__labRobos.amostra().info');
  await aba.comando('Emulation.setScriptExecutionDisabled', { value: true });
  await aba.comando('Page.navigate', { url: resumo.base + PAGINA }); await dormir(500);
  const semJs = await aba.foto('sem-javascript'); resumo.falhasPrevistas.semJs = semJs;
  await aba.comando('Emulation.setScriptExecutionDisabled', { value: false });
  const { identifier } = await aba.comando('Page.addScriptToEvaluateOnNewDocument', { source: `HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext,{ apply(fn,self,args) { return /webgl/.test(args[0]) ? null : Reflect.apply(fn,self,args); } });` });
  await aba.comando('Page.navigate', { url: resumo.base + PAGINA });
  await aba.esperar('document.body?.dataset.estado === "falha"');
  resumo.falhasPrevistas.semWebGL = await aba.avaliar('({erro:document.body.dataset.erro,canvases:document.querySelectorAll("canvas").length})');
  await aba.comando('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  await aba.comando('Emulation.setEmulatedMedia', { features: [] });
  await aba.ir(); await dormir(1200);
  const swift = await aba.avaliar('window.__labRobos.info()');
  resumo.desempenho.swiftshader = { renderer: swift.renderer, p50: quantil(swift.frames.slice(10), 0.5), p95: quantil(swift.frames.slice(10), 0.95) };
  // Caminho lento intencional: atraso real de rAF, avaliado pela própria mediana, sem comparar GPU/CPU.
  const atraso = await aba.comando('Page.addScriptToEvaluateOnNewDocument', { source: `const originalRAF=window.requestAnimationFrame; window.requestAnimationFrame=fn=>originalRAF(t=>setTimeout(()=>fn(performance.now()),80));` });
  await aba.ir(); await dormir(2200);
  const lento = await aba.avaliar('window.__labRobos.info()');
  resumo.desempenho.lento = { p50: quantil(lento.frames.slice(3), 0.5), p95: quantil(lento.frames.slice(3), 0.95) };
  exigir(resumo.desempenho.lento.p50 >= 70, 'Atraso de rAF não detectado.');
  await aba.comando('Page.removeScriptToEvaluateOnNewDocument', atraso);
  const hardware = await abrir('hardware'); await hardware.tamanho(1440, 900); await hardware.ir(); await dormir(1600);
  const hw = await hardware.avaliar('window.__labRobos.info()');
  resumo.desempenho.hardware = { renderer: hw.renderer, p50: quantil(hw.frames.slice(10), 0.5), p95: quantil(hw.frames.slice(10), 0.95) };
  resumo.desempenho.hardware.robos = {};
  for (const id of IDS) {
    await hardware.avaliar(`window.__labRobos.montar('${id}', false)`);
    const inicio = await hardware.avaliar('window.__labRobos.info().frames.length');
    await dormir(800);
    const info = await hardware.avaliar('({ amostra: window.__labRobos.amostra(), quadros: window.__labRobos.info().frames })');
    resumo.desempenho.hardware.robos[id] = { chamadas: info.amostra.render.calls, triangulos: info.amostra.render.triangles, p50: quantil(info.quadros.slice(inicio), 0.5), p95: quantil(info.quadros.slice(inicio), 0.95) };
    exigir(info.amostra.render.calls <= 6, `${id}: orçamento hardware ultrapassado`);
  }
  exigir(!/SwiftShader|llvmpipe/i.test(hw.renderer), `Hardware indisponível: ${hw.renderer}`);
  resumo.console = { swiftshader: aba.erros, hardware: hardware.erros };
  // Os erros esperados de WebGL e fetch pertencem às provas negativas acima.
  exigir(!hardware.erros.length, `Console hardware: ${hardware.erros.join('; ')}`);
  exigir(!aba.erros.some((e) => !/WebGL|fetch|Failed to|context|Error creating/i.test(e)), `Console: ${aba.erros.join('; ')}`);
  const notas = process.argv.indexOf('--notas');
  resumo.inspecaoVisual = notas >= 0 ? JSON.parse(readFileSync(process.argv[notas + 1], 'utf8')) : {
    estado: 'pendente de abertura das imagens pelo builder',
    instrucao: 'Abrir as quatro folhas e as capturas de cada viewport; registrar observações verificadas antes da entrega.',
  };
}

try { await prazo(verificar(), 14 * 60000, 'verificação completa'); }
catch (erro) { falhas.push(erro.stack ?? String(erro)); }
finally {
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
