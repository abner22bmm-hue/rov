#!/usr/bin/env node
// Verificação do laboratório do ambiente (/teste-3d/lab/ambiente/): servidor estático próprio sobre dist/
// em porta livre, Chrome headless com perfil temporário (SwiftShader e, depois, GPU por d3d11), capturas no
// diretório temporário do sistema com sha256, sondas numéricas de escuridão, partículas, sombra e bloom,
// controles negativos (cópias do build com uma coisa quebrada por vez), desempenho por nível, troca ao vivo,
// guarda com quadro lento forçado, caminhos de falha e ciclos de descarte. Resumo JSON; sai com 1 se falhar.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, rmSync, statSync, readdirSync, mkdirSync, cpSync } from 'node:fs';
import { join, normalize, extname, relative, isAbsolute } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';
import { dist } from './lib/navegador.mjs';

const rota = '/teste-3d/lab/ambiente/';
const LIMITES = {
  luminanciaEscura: 40, // média (0 a 255) fora da interface; a sala é escura (galeria quente, não vazio preto)
  particulasPixels: 400, // pixels que as partículas clareiam (> 3 níveis) numa captura 1440x900
  particulasClaras: 60, // desses, os que clareiam > 12 níveis
  particulasManchas: { pequenas: 40, medias: 15, grandes: 3 }, // profundidades: longe, meio, perto
  sombraPixels: 300, // pixels do piso que escurecem > 3 níveis quando o provisório projeta sombra
  bloomPerto: 20, // pixels que o bloom clareia ao lado da faixa âmbar
  bloomLavado: 0.05, // fração máxima do quadro clareada > 40 níveis pelo bloom
  bloomMedia: 6, // aumento máximo da luminância média do quadro pelo bloom
  chamadas: 25,
  hardwareAltoP50: 10,
};
// Notas escritas depois de abrir as capturas desta verificação (uma por viewport e por grupo de sondas).
const INSPECAO = {
  '1440x900': 'Inspeção manual em 30/10/2026, SwiftShader (capturas em /root/evid/cenario/lab-ambiente/). Abertos alto p0.06/0.28/0.58/0.92. Galeria escura e quente: nichos no desenho da porta lavados de luz por baixo nas duas paredes, fita âmbar rente ao chão, colunas com filete âmbar e vigas, duas linhas de luz no teto; piso escuro polido com frisos finos e o reflexo das colunas e barras; cápsulas sobre plataformas redondas de borda acesa. Telão provisório escuro no fim, com o halo do fundo discreto. Sem matizes azul, roxo ou verde.',
  '375x812': 'Abertos alto/médio/baixo p0.28 e alto p0.92. Cápsula central sobre a plataforma acesa, barras dos dois lados, nichos e colunas ao fundo; no baixo o piso perde o reflexo e o halo do bloom, a arquitetura fica igual. Título e controles legíveis, sem cobrir a cápsula.',
  '1366x768': 'Aberto alto p0.28. Mesma galeria: nichos, colunas, teto com linhas de luz, piso polido; cápsula e sombra visíveis. Painel inferior separado do objeto e título legível.',
  '768x1024': 'Aberto alto p0.28. Enquadramento vertical amplo, cápsula central na plataforma, barras com halo âmbar e as estações seguintes ao fundo, entre colunas. Interface inteira e legível.',
  '812x375': 'Aberto alto p0.28. Cápsula central menor, nichos acesos nas duas paredes, colunas e vigas dando profundidade, frisos do piso convergindo. Controles no canto inferior direito, sem cobrir a cápsula.',
  sondas: 'Abertos sw-particulas-com/sem, sw-sombra-sem e sw-bloom-alto/baixo. A poeira (quente, âmbar claro) desaparece ao ocultar Points; a região à esquerda do pé (sobre a plataforma) clareia sem projeção de sombra. O halo âmbar envolve as faixas no alto e desaparece no baixo; o resto do quadro segue escuro.',
  negativos: 'Abertos negativo-particulas-particulas-com, negativo-sombra-particulas-sem, negativo-bloom-bloom-alto, negativo-escuro-escuro-p0.28 e negativo-vazio-escuro-p0.28. Confirmadas poeira ausente, sombra ausente, halo ausente, sala muito clara/lavada e quadro vazio, respectivamente. Orçamento e descarte são controles instrumentais.',
  fallbacks: 'Abertos os sete fallback-*: fundo grafite, título e estado legíveis, sem cena e sem controles. Sem JS acrescenta o texto do roteiro; WebGL2 ausente informa indisponibilidade; perda de contexto e movimento reduzido após carga apresentam estados específicos. Módulo e three bloqueados preservam o estado estático inicial.',
  hardware: 'Inspeção desta revisão feita no SwiftShader; capturas de uma futura execução em GPU precisam de inspeção local.',
};

const falhas = [];
const exigir = (ok, mensagem) => { if (!ok) falhas.push(mensagem); return ok; };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const capturas = mkdtempSync(join(tmpdir(), 'rov-ambiente-capturas-'));
const resumo = { gpu: process.env.ROV_SEM_GPU === '1' ? 'pulada: sem GPU' : 'solicitada', pagina: rota, capturas, limites: LIMITES, telas: {}, sondas: {}, negativos: {}, desempenho: {}, falhas };
const prazo = async (promessa, ms, nome) => {
  let t;
  try { return await Promise.race([promessa, new Promise((_, r) => { t = setTimeout(() => r(new Error('Prazo: ' + nome)), ms); })]); }
  finally { clearTimeout(t); }
};

// ---------- PNG (RGB/RGBA 8 bits) ----------
function lerPng(buf) {
  let o = 8;
  let w, h, bpp;
  const idat = [];
  while (o < buf.length) {
    const tam = buf.readUInt32BE(o);
    const tipo = buf.toString('ascii', o + 4, o + 8);
    const d = buf.subarray(o + 8, o + 8 + tam);
    if (tipo === 'IHDR') {
      w = d.readUInt32BE(0);
      h = d.readUInt32BE(4);
      if (d[8] !== 8 || d[12] !== 0 || (d[9] !== 2 && d[9] !== 6)) throw new Error('PNG fora do formato esperado');
      bpp = d[9] === 6 ? 4 : 3;
    } else if (tipo === 'IDAT') idat.push(d);
    else if (tipo === 'IEND') break;
    o += 12 + tam;
  }
  const cru = inflateSync(Buffer.concat(idat));
  const linha = w * bpp;
  const px = Buffer.alloc(h * linha);
  for (let y = 0; y < h; y++) {
    const filtro = cru[y * (linha + 1)];
    const de = y * (linha + 1) + 1;
    const para = y * linha;
    for (let x = 0; x < linha; x++) {
      const a = x >= bpp ? px[para + x - bpp] : 0;
      const b = y > 0 ? px[para - linha + x] : 0;
      const c = x >= bpp && y > 0 ? px[para - linha + x - bpp] : 0;
      let v = cru[de + x];
      if (filtro === 1) v += a;
      else if (filtro === 2) v += b;
      else if (filtro === 3) v += (a + b) >> 1;
      else if (filtro === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      px[para + x] = v & 255;
    }
  }
  return { w, h, bpp, px };
}

// ---------- Métricas de pixel ----------
const dentro = (x, y, r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
/** Média de luminância e contagens de claros/âmbar, fora dos retângulos da interface. */
function metricas({ w, h, bpp, px }, excluir = []) {
  let soma = 0, total = 0, claros = 0, ambar = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (excluir.some((r) => dentro(x, y, r))) continue;
    const i = (y * w + x) * bpp;
    const r = px[i], g = px[i + 1], b = px[i + 2];
    soma += .2126 * r + .7152 * g + .0722 * b; total++;
    if (r > 55 && Math.abs(r - g) < 40 && b > 30) claros++;
    if (r > 100 && r > b * 1.7 && g > r * .35) ambar++;
  }
  return { luminanciaMedia: +(soma / total).toFixed(2), claros, ambar };
}
/** Pixels em que a ficou mais clara que b (média RGB), dentro do filtro. */
function diferenca(a, b, filtro = () => true, limiar = 3) {
  let soma = 0, pixels = 0, maximo = 0;
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    if (!filtro(x, y)) continue;
    const i = (y * a.w + x) * a.bpp;
    const d = (a.px[i] + a.px[i + 1] + a.px[i + 2] - b.px[i] - b.px[i + 1] - b.px[i + 2]) / 3;
    if (d > limiar) { soma += d; pixels++; maximo = Math.max(maximo, d); }
  }
  return { pixels, soma: Math.round(soma), maximo: Math.round(maximo) };
}
/** Manchas conexas (4-vizinhança) do que a clareia sobre b: tamanho aproxima a profundidade da partícula. */
function manchas(a, b, limiar = 3) {
  const { w, h } = a;
  const marca = new Uint8Array(w * h);
  for (let k = 0; k < w * h; k++) {
    const i = k * a.bpp;
    if ((a.px[i] + a.px[i + 1] + a.px[i + 2] - b.px[i] - b.px[i + 1] - b.px[i + 2]) / 3 > limiar) marca[k] = 1;
  }
  const pilha = new Int32Array(w * h);
  const classes = { pequenas: 0, medias: 0, grandes: 0 };
  let maior = 0;
  for (let k = 0; k < w * h; k++) {
    if (marca[k] !== 1) continue;
    let topo = 0, area = 0;
    pilha[topo++] = k; marca[k] = 2;
    while (topo) {
      const q = pilha[--topo]; area++;
      const x = q % w, y = (q / w) | 0;
      if (x > 0 && marca[q - 1] === 1) { marca[q - 1] = 2; pilha[topo++] = q - 1; }
      if (x < w - 1 && marca[q + 1] === 1) { marca[q + 1] = 2; pilha[topo++] = q + 1; }
      if (y > 0 && marca[q - w] === 1) { marca[q - w] = 2; pilha[topo++] = q - w; }
      if (y < h - 1 && marca[q + w] === 1) { marca[q + w] = 2; pilha[topo++] = q + w; }
    }
    maior = Math.max(maior, area);
    if (area <= 6) classes.pequenas++; else if (area <= 40) classes.medias++; else classes.grandes++;
  }
  return { ...classes, maior };
}

// ---------- Servidor estático (raiz trocável para os controles negativos) ----------
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
let servidor, navegador, raizServidor = dist;
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p));

// ---------- Chrome headless com perfil temporário ----------
async function abrirNavegador(modo) {
  const perfil = mkdtempSync(join(tmpdir(), 'rov-ambiente-perfil-'));
  let proc, ws;
  const pendentes = new Map();
  const ouvintes = new Set();
  let encerrando = false, erroFatal = null;
  const abortar = (e) => {
    if (encerrando) return;
    erroFatal = e;
    for (const p of pendentes.values()) p.rejeitar(e);
    pendentes.clear();
  };
  const fechar = async () => {
    encerrando = true;
    try { ws?.close(); } catch {}
    if (proc && proc.exitCode === null && proc.signalCode === null) {
      proc.kill();
      await prazo(new Promise((r) => proc.once('exit', r)), 5000, 'encerrar Chrome').catch(() => proc.kill('SIGKILL'));
    }
    // Só remove o diretório temporário verificado, nunca um perfil de usuário.
    const rel = relative(tmpdir(), perfil);
    if (isAbsolute(rel) || rel.startsWith('..') || !rel.startsWith('rov-ambiente-perfil-')) throw new Error('Perfil fora de tmp');
    let erro;
    for (let i = 0; i < 20 && existsSync(perfil); i++) {
      try { rmSync(perfil, { recursive: true, force: true }); } catch (e) { erro = e.message; await dormir(250); }
    }
    (resumo.limpeza ??= []).push({ modo, perfil, perfilRemovido: !existsSync(perfil), chromeEncerrado: !proc || proc.exitCode !== null || proc.signalCode !== null });
    exigir(!existsSync(perfil), 'Perfil não removido: ' + erro);
  };
  try {
    if (!chrome) throw new Error('Chrome não encontrado');
    proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + perfil,
      '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio',
      ...(modo === 'hardware' ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] :
        ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']), 'about:blank'], { stdio: 'ignore' });
    proc.on('error', (e) => abortar(new Error('Chrome: ' + e.message)));
    proc.on('exit', (code) => abortar(new Error('Chrome encerrou: ' + code)));
    let porta, caminho;
    for (let i = 0; i < 150 && !caminho && !erroFatal; i++) {
      await dormir(100);
      try { [porta, caminho] = readFileSync(join(perfil, 'DevToolsActivePort'), 'utf8').trim().split('\n'); } catch {}
    }
    if (erroFatal) throw erroFatal;
    if (!caminho) throw new Error('Chrome não abriu a porta de depuração.');
    ws = new WebSocket('ws://127.0.0.1:' + porta + caminho);
    await prazo(new Promise((ok, erro) => { ws.onopen = ok; ws.onerror = () => erro(new Error('Socket DevTools indisponível')); }), 10000, 'socket');
    ws.onclose = () => abortar(new Error('Socket DevTools fechado'));
    ws.onerror = (e) => abortar(new Error('Erro no socket DevTools: ' + (e.error?.message ?? e.message ?? e.type)));
    let seq = 0;
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.id && pendentes.has(m.id)) {
        const p = pendentes.get(m.id); pendentes.delete(m.id);
        m.error ? p.rejeitar(new Error(m.error.message)) : p.resolver(m.result);
      } else for (const f of ouvintes) f(m);
    };
    const cdp = (method, params = {}, sessionId) => {
      if (erroFatal) return Promise.reject(erroFatal);
      const id = ++seq;
      return prazo(new Promise((resolver, rejeitar) => {
        pendentes.set(id, { resolver, rejeitar });
        ws.send(JSON.stringify({ id, method, params, sessionId }));
      }), 90000, method).finally(() => pendentes.delete(id));
    };
    async function pagina(w, h, { antes = '', reduzido = false, semJs = false, bloquear = '', consulta = '?p=.28&congelar=1', caminho = rota, dpr = 1, pronto = true } = {}) {
      const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
      const { sessionId: s } = await cdp('Target.attachToTarget', { targetId, flatten: true });
      const erros = [], avisos = [], bloqueados = [];
      const ouvinte = (m) => {
        if (m.sessionId !== s) return;
        if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
        if (m.method === 'Runtime.consoleAPICalled') {
          const texto = m.params.args.map((a) => a.value ?? a.description).join(' ');
          if (m.params.type === 'error') erros.push(texto);
          if (m.params.type === 'warning') avisos.push(texto);
        }
        if (m.method === 'Network.loadingFailed' && m.params.blockedReason) bloqueados.push(m.params.blockedReason);
      };
      ouvintes.add(ouvinte);
      for (const dominio of ['Page', 'Runtime', 'Network']) await cdp(dominio + '.enable', {}, s);
      await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: false }, s);
      await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduzido ? 'reduce' : 'no-preference' }] }, s);
      if (semJs) await cdp('Emulation.setScriptExecutionDisabled', { value: true }, s);
      if (bloquear) await cdp('Network.setBlockedURLs', { urls: [bloquear] }, s);
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `
        window.__bitmaps = [];
        const criar = window.createImageBitmap;
        window.createImageBitmap = async (...args) => {
          const bitmap = await criar(...args), registro = { fechamentos: 0 };
          window.__bitmaps.push(registro);
          const fechar = bitmap.close.bind(bitmap);
          bitmap.close = () => { registro.fechamentos++; fechar(); };
          return bitmap;
        };` }, s);
      if (antes) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: antes }, s);
      const avaliar = async (expression) => {
        const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, s);
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
      };
      const esperar = async (expression, ms = 12000) => {
        for (let i = 0; i < ms / 100; i++) { const v = await avaliar(expression); if (v) return v; await dormir(100); }
        throw new Error('Estado não chegou: ' + expression);
      };
      await cdp('Page.navigate', { url: resumo.base + caminho + consulta }, s);
      await esperar("document.readyState === 'complete'");
      if (pronto) await esperar("window.__ambienteLab?.info().estado === 'pronto'", 30000);
      const foto = async (nome) => {
        const { data } = await cdp('Page.captureScreenshot', { format: 'png' }, s);
        const buf = Buffer.from(data, 'base64');
        const arquivo = join(capturas, nome + '.png');
        writeFileSync(arquivo, buf);
        return { arquivo, sha256: createHash('sha256').update(buf).digest('hex'), imagem: lerPng(buf) };
      };
      return { avaliar, esperar, foto, erros, avisos, bloqueados, cdp: (m, p) => cdp(m, p, s),
        fechar: async () => { ouvintes.delete(ouvinte); await cdp('Target.closeTarget', { targetId }); } };
    }
    return { pagina, fechar };
  } catch (e) { await fechar(); throw e; }
}

const retangulosInterface = (pag) => pag.avaliar(`[...document.querySelectorAll('header, form')].map((el) => {
  const r = el.getBoundingClientRect(); return { x: Math.floor(r.x), y: Math.floor(r.y), w: Math.ceil(r.width), h: Math.ceil(r.height) };
})`);
const registrarFoto = async (pag, nome, excluir = []) => {
  const { imagem, ...foto } = await pag.foto(nome);
  return { ...foto, metricas: metricas(imagem, excluir) };
};

// ---------- Sondas (mesma bateria no build real e nas cópias quebradas) ----------
async function sondar(nav, rotulo) {
  const pag = await nav.pagina(1440, 900);
  const lab = (js) => pag.avaliar('window.__ambienteLab.' + js);
  const r = {};
  await lab("isolar('interface', false)");
  await lab("qualidade('alto')");
  await lab('progresso(.28)');
  // Escuridão: média do quadro inteiro (sem interface) em três pontos do percurso.
  r.escuro = { capturas: [] };
  for (const p of [.06, .28, .58]) {
    await lab('progresso(' + p + ')');
    const f = await registrarFoto(pag, rotulo + '-escuro-p' + p);
    r.escuro.capturas.push({ p, arquivo: f.arquivo, sha256: f.sha256, ...f.metricas });
  }
  r.escuro.maior = Math.max(...r.escuro.capturas.map((c) => c.luminanciaMedia));
  r.vazio = { capturas: r.escuro.capturas.filter((c) => c.p > .15) };
  r.vazio.ok = r.vazio.capturas.every((c) => c.ambar > 8 && c.claros > 8);
  r.escuro.ok = r.escuro.maior < LIMITES.luminanciaEscura;
  await lab('progresso(.28)');
  // Partículas: com e sem o único Points, mesma câmera e mesmo tempo.
  const com = await pag.foto(rotulo + '-particulas-com');
  await lab("isolar('particulas', false)");
  const sem = await pag.foto(rotulo + '-particulas-sem');
  r.particulas = { ...diferenca(com.imagem, sem.imagem), claras: diferenca(com.imagem, sem.imagem, undefined, 12).pixels,
    manchas: manchas(com.imagem, sem.imagem), com: { arquivo: com.arquivo, sha256: com.sha256 }, sem: { arquivo: sem.arquivo, sha256: sem.sha256 } };
  const m = r.particulas.manchas, lm = LIMITES.particulasManchas;
  r.particulas.ok = r.particulas.pixels >= LIMITES.particulasPixels && r.particulas.claras >= LIMITES.particulasClaras
    && m.pequenas >= lm.pequenas && m.medias >= lm.medias && m.grandes >= lm.grandes;
  // Sombra: o provisório da 1ª estação deixa de projetar (só castShadow); o piso ao redor deve clarear.
  const semSombra = (await lab("isolar('sombras', false)"), await pag.foto(rotulo + '-sombra-sem'));
  const base = await lab('projetar(-1.6, 0, -12)');
  const longe = await lab('projetar(-2.8, 0, -12.3)');
  const raioX = Math.max(60, Math.abs(longe[0] - base[0]) * 2.2), raioY = Math.max(40, Math.abs(longe[1] - base[1]) * 2.2);
  const regiao = { x: Math.round(Math.min(base[0], longe[0]) - raioX / 2), y: Math.round(Math.min(base[1], longe[1]) - raioY / 2),
    w: Math.round(Math.abs(longe[0] - base[0]) + raioX), h: Math.round(Math.abs(longe[1] - base[1]) + raioY) };
  const naRegiao = (x, y) => dentro(x, y, regiao);
  r.sombra = { ...diferenca(semSombra.imagem, sem.imagem, naRegiao), forte: diferenca(semSombra.imagem, sem.imagem, naRegiao, 12).pixels,
    regiao, com: { arquivo: sem.arquivo, sha256: sem.sha256 }, sem: { arquivo: semSombra.arquivo, sha256: semSombra.sha256 } };
  r.sombra.ok = r.sombra.pixels >= LIMITES.sombraPixels;
  // Bloom: alto (com pós) contra baixo (sem pós), ambos sem partículas e sem a sombra dos provisórios.
  const alto = await pag.foto(rotulo + '-bloom-alto');
  await lab("qualidade('baixo')");
  const baixo = await pag.foto(rotulo + '-bloom-baixo');
  const faixa = await lab('projetar(-1.6, 1.1, -11.6)');
  const anel = (min, max) => diferenca(alto.imagem, baixo.imagem,
    (x, y) => Math.abs(x - faixa[0]) >= min && Math.abs(x - faixa[0]) < max && Math.abs(y - faixa[1]) < 30);
  const lavado = diferenca(alto.imagem, baixo.imagem, undefined, 40).pixels / (alto.imagem.w * alto.imagem.h);
  const aumentoMedio = metricas(alto.imagem).luminanciaMedia - metricas(baixo.imagem).luminanciaMedia;
  r.bloom = { faixa, perto: anel(6, 14), meio: anel(14, 24), longe: anel(30, 44), fracaoLavada: +lavado.toFixed(4), aumentoMedio: +aumentoMedio.toFixed(2),
    alto: { arquivo: alto.arquivo, sha256: alto.sha256 }, baixo: { arquivo: baixo.arquivo, sha256: baixo.sha256 } };
  r.bloom.ok = r.bloom.perto.pixels >= LIMITES.bloomPerto && r.bloom.perto.soma > r.bloom.meio.soma
    && r.bloom.meio.soma >= r.bloom.longe.soma && lavado < LIMITES.bloomLavado && aumentoMedio < LIMITES.bloomMedia;
  // Orçamento do ambiente sozinho (sem os provisórios do laboratório) em cada nível.
  r.orcamento = {};
  await lab("isolar('particulas', true)");
  await lab("isolar('robos', false)");
  for (const nivel of ['alto', 'medio', 'baixo']) {
    const info = await lab('qualidade(' + JSON.stringify(nivel) + ')');
    r.orcamento[nivel] = { chamadas: info.chamadas, triangulos: info.triangulos, particulas: info.particulas, chamadasParticulas: info.chamadasParticulas, sombras: info.sombras, posProcessamento: info.posProcessamento };
  }
  r.orcamento.ok = Object.values(r.orcamento).every((o) => o.chamadas > 0 && o.chamadas <= LIMITES.chamadas && o.triangulos > 0 && o.chamadasParticulas === 1);
  // Troca pelo seletor da página (mesmo caminho do usuário).
  r.seletor = await pag.avaliar(`(() => { const s = document.querySelector('#qualidade'); s.value = 'medio';
    s.dispatchEvent(new Event('change')); return window.__ambienteLab.info().qualidade; })()`);
  r.erros = pag.erros;
  r.avisos = pag.avisos;
  await pag.fechar();
  return r;
}

// Cópias do build com uma coisa quebrada por vez; a sonda correspondente precisa reprovar.
const QUEBRAS = {
  particulas: [/(\w+)\.name=([\x60"'])poeira-da-sala\2/, '$1.visible=!1,$1.name=$2poeira-da-sala$2'],
  sombra: [/\.castShadow=(\w+)\.sombras>0/, '.castShadow=!1'],
  bloom: [/definirBloom\((\w+)\)\{(\w+)\.strength=\1\*[\d.]+\}/, 'definirBloom($1){$2.strength=0}'],
  escuro: [/toneMappingExposure=\.92/, 'toneMappingExposure=12'],
  orcamento: null,
  descarte: [/([\w$]+)\.descartar\(\),([\w$]+)\.dispose\(\)/, '$2.dispose()'],
  vazio: null,
};
function copiaQuebrada(alvo) {
  const copia = mkdtempSync(join(tmpdir(), 'rov-ambiente-negativo-' + alvo + '-'));
  mkdirSync(join(copia, 'teste-3d/lab/ambiente'), { recursive: true });
  cpSync(join(dist, '_astro'), join(copia, '_astro'), { recursive: true });
  cpSync(join(dist, 'teste-3d/lab/ambiente/index.html'), join(copia, 'teste-3d/lab/ambiente/index.html'));
  if (alvo === 'vazio') {
    const html = join(copia, 'teste-3d/lab/ambiente/index.html');
    writeFileSync(html, readFileSync(html, 'utf8').replace('</head>', '<style>canvas{visibility:hidden}</style></head>'));
    return copia;
  }
  // O trecho fica no chunk do ambiente, que a viagem e o laboratório dividem (não no script da página): a quebra vai
  // no único chunk em que o padrão aparece.
  const padraoOrcamento = /([\w$]+)\.posProcessamento\?([\w$]+)\.renderizar\(\):([\w$]+)\.render\(([\w$]+),([\w$]+)\)/;
  const padrao = alvo === 'orcamento' ? padraoOrcamento : QUEBRAS[alvo][0];
  const pasta = join(copia, '_astro');
  const alvos = readdirSync(pasta).filter((f) => f.endsWith('.js') && padrao.test(readFileSync(join(pasta, f), 'utf8')));
  if (!exigir(alvos.length === 1, `Controle negativo ${alvo}: padrão em ${alvos.length} chunks (esperado 1)`)) return copia;
  const arquivo = join(pasta, alvos[0]);
  const original = readFileSync(arquivo, 'utf8');
  let quebrado;
  if (alvo === 'orcamento') {
    quebrado = original.replace(padrao, (trecho, config, pos, renderer, cena, camera) =>
      trecho + `,(()=>{for(let extra=0;extra<30;extra++)${renderer}.render(${cena},${camera})})()`);
  } else quebrado = original.replace(...QUEBRAS[alvo]);
  exigir(quebrado !== original, 'Controle negativo ' + alvo + ': padrão não encontrado no chunk');
  writeFileSync(arquivo, quebrado);
  return copia;
}

async function principal() {
  if (!existsSync(join(dist, 'teste-3d/lab/ambiente/index.html'))) throw new Error('Build do laboratório ausente');
  servidor = createServer((req, res) => {
    let caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (caminho.endsWith('/')) caminho += 'index.html';
    const arq = normalize(join(raizServidor, caminho));
    const rel = relative(raizServidor, arq);
    if (isAbsolute(rel) || rel.startsWith('..') || !existsSync(arq) || statSync(arq).isDirectory()) {
      res.writeHead(404); res.end('não encontrado'); return;
    }
    res.writeHead(200, { 'content-type': tipos[extname(arq)] || 'application/octet-stream' });
    res.end(readFileSync(arq));
  });
  await prazo(new Promise((r, e) => { servidor.once('error', e); servidor.listen(0, '127.0.0.1', r); }), 5000, 'servidor');
  resumo.base = 'http://127.0.0.1:' + servidor.address().port;
  resumo.chrome = chrome;
  // ===== SwiftShader: aparência, sondas, negativos, falhas, guarda, descarte =====
  navegador = await abrirNavegador('swiftshader');
  for (const [w, h] of [[1440, 900], [375, 812], [1366, 768], [768, 1024], [812, 375]]) {
    const nome = w + 'x' + h;
    const pag = await navegador.pagina(w, h);
    const r = resumo.telas[nome] = { capturas: [] };
    r.noindex = await pag.avaliar("document.querySelector('meta[name=robots]')?.content");
    r.semOverflow = await pag.avaliar('document.documentElement.scrollWidth <= innerWidth');
    r.interface = await retangulosInterface(pag);
    exigir(r.noindex === 'noindex' && r.semOverflow, nome + ': noindex/overflow');
    const completo = w === 1440 || w === 375;
    for (const nivel of completo ? ['alto', 'medio', 'baixo'] : ['alto']) {
      const info = await pag.avaliar('window.__ambienteLab.qualidade(' + JSON.stringify(nivel) + ')');
      exigir(info.qualidade === nivel, nome + ': troca de qualidade para ' + nivel);
      for (const p of completo ? [.06, .28, .58, .92] : [.28]) {
        await pag.avaliar('window.__ambienteLab.progresso(' + p + ')');
        const foto = await registrarFoto(pag, nome + '-' + nivel + '-p' + p, r.interface);
        const info2 = await pag.avaliar('window.__ambienteLab.info()');
        r.capturas.push({ nivel, p, ...foto, chamadas: info2.chamadas, triangulos: info2.triangulos });
        exigir(foto.metricas.luminanciaMedia < LIMITES.luminanciaEscura, `${nome} ${nivel} p${p}: sala clara demais (${foto.metricas.luminanciaMedia})`);
        if (p > .15 && p < .8) exigir(foto.metricas.ambar > 8 && foto.metricas.claros > 8, `${nome} ${nivel} p${p}: cena vazia`);
      }
    }
    r.erros = pag.erros;
    r.avisos = pag.avisos;
    r.inspecaoVisual = INSPECAO[nome];
    exigir(!r.erros.length, nome + ': erros ' + r.erros);
    await pag.fechar();
  }

  resumo.sondas.swiftshader = await sondar(navegador, 'sw');
  const s = resumo.sondas.swiftshader;
  for (const k of ['escuro', 'vazio', 'particulas', 'sombra', 'bloom', 'orcamento']) exigir(s[k].ok, 'Sonda ' + k + ' reprovou no build real');
  exigir(s.seletor === 'medio', 'Seletor de qualidade não trocou o nível');
  exigir(!s.erros.length, 'Sondas: erros ' + s.erros);
  s.inspecaoVisual = INSPECAO.sondas;

  for (const alvo of Object.keys(QUEBRAS)) {
    raizServidor = copiaQuebrada(alvo);
    try {
      if (alvo === 'descarte') {
        const pag = await navegador.pagina(375, 812);
        const r = await pag.avaliar('window.__ambienteLab.ciclos()');
        const rejeitou = r.ciclos.some((c) => JSON.stringify(c.depois) !== JSON.stringify(r.base));
        resumo.negativos.descarte = { copiaBuild: raizServidor, ...r, rejeitou };
        exigir(rejeitou, 'Controle negativo descarte: memória vazada não foi detectada');
        await pag.fechar();
        continue;
      }
      const r = await sondar(navegador, 'negativo-' + alvo);
      resumo.negativos[alvo] = { copiaBuild: raizServidor, sondaAlvo: r[alvo], outras: Object.fromEntries(['escuro', 'particulas', 'sombra', 'bloom'].map((k) => [k, r[k].ok])), rejeitou: !r[alvo].ok };
      exigir(!r[alvo].ok, 'Controle negativo ' + alvo + ': a sonda passou com a quebra');
    } finally { raizServidor = dist; }
  }
  resumo.negativos.inspecaoVisual = INSPECAO.negativos;

  // Caminhos de falha: antes de carregar.
  resumo.fallbacks = {};
  const semWebgl = "const _gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === 'webgl2' ? null : _gc.call(this, t, ...a); };";
  for (const [nome, opcoes] of [
    ['reduzidoAntes', { reduzido: true }], ['semJs', { semJs: true }], ['semWebgl2', { antes: semWebgl }],
    ['moduloBloqueado', { bloquear: '*/_astro/ambiente.astro*' }], ['threeBloqueado', { bloquear: '*/_astro/three.module*' }],
  ]) {
    const f = await navegador.pagina(375, 812, { ...opcoes, pronto: false });
    await dormir(600);
    const estado = await f.avaliar(`({ estado: document.querySelector('main').dataset.estado, texto: document.querySelector('#estado').textContent,
      canvas: document.querySelectorAll('#palco canvas').length, lab: window.__ambienteLab?.info() ?? null,
      noscript: document.querySelector('noscript') !== null, controlesOcultos: getComputedStyle(document.querySelector('form')).display === 'none' })`);
    const captura = await registrarFoto(f, 'fallback-' + nome);
    resumo.fallbacks[nome] = { ...estado, bloqueados: f.bloqueados, erros: f.erros, captura };
    exigir(estado.canvas === 0 && estado.estado === 'estatico' && estado.controlesOcultos, nome + ': não ficou no estático sem canvas e sem controles');
    if (nome === 'semWebgl2') exigir(estado.lab?.falhas === 1, 'semWebgl2: falha não contada uma vez');
    if (nome.endsWith('Bloqueado')) exigir(f.bloqueados.length > 0, nome + ': nada foi bloqueado');
    await f.fechar();
  }
  // Depois de carregar: perda de contexto (uma falha) e movimento reduzido ligado com a cena rodando.
  for (const nome of ['contextoPerdido', 'reduzidoDepois']) {
    const f = await navegador.pagina(375, 812, { consulta: '?p=.28' });
    if (nome === 'contextoPerdido') {
      await f.avaliar("window.__canvasPerdido = document.querySelector('#palco canvas'); window.__canvasPerdido.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()");
    } else await f.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await f.esperar("window.__ambienteLab.info().estado === 'estatico'");
    await dormir(300);
    if (nome === 'contextoPerdido') await f.avaliar("for(let i=0;i<2;i++) window.__canvasPerdido.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))");
    const info = await f.avaliar('window.__ambienteLab.info()');
    resumo.fallbacks[nome] = { ...info, texto: await f.avaliar("document.querySelector('#estado').textContent"), erros: f.erros,
      captura: await registrarFoto(f, 'fallback-' + nome) };
    exigir(info.canvas === 0 && info.falhas === (nome === 'contextoPerdido' ? 1 : 0), nome + ': fallback incorreto');
    exigir(!f.erros.length, nome + ': erros ' + f.erros);
    await f.fechar();
  }
  resumo.fallbacks.inspecaoVisual = INSPECAO.fallbacks;

  // Quadro lento forçado: cada requestAnimationFrame atrasa 60 ms; a guarda desce alto → médio → baixo → estático.
  const atraso = 'const _raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => _raf((t) => setTimeout(() => f(performance.now()), 60));';
  const lento = await navegador.pagina(375, 812, { antes: atraso, consulta: '?p=.28' });
  await lento.esperar("window.__ambienteLab.info().estado === 'estatico'", 60000);
  resumo.caminhoLento = { ...(await lento.avaliar('window.__ambienteLab.info()')), erros: lento.erros };
  const g = resumo.caminhoLento.guarda.map((e) => e.de + '>' + e.para).join(',');
  exigir(g === 'alto>medio,medio>baixo,baixo>estatico' && resumo.caminhoLento.guarda.every((e) => e.mediana > 50)
    && resumo.caminhoLento.canvas === 0 && resumo.caminhoLento.falhas === 0 && !lento.erros.length, 'Guarda no caminho lento: ' + g);
  await lento.fechar();

  // Troca de nível ao vivo, com o laço rodando: 9 trocas, quadros avançando, sem erros.
  {
    const pag = await navegador.pagina(375, 812, { consulta: '?p=.42' });
    const trocas = await pag.avaliar(`(async () => {
      const lab = window.__ambienteLab, s = document.querySelector('#qualidade'), saida = [];
      for (const nivel of ['medio', 'baixo', 'alto', 'baixo', 'medio', 'alto', 'medio', 'alto', 'baixo']) {
        s.value = nivel; s.dispatchEvent(new Event('change'));
        const antes = lab.info().quadros;
        // Janela para ao menos um quadro novo: no SwiftShader um quadro do alto em 375x812 leva centenas de ms.
        await new Promise((r) => setTimeout(r, 900));
        const i = lab.info();
        saida.push({ pedido: nivel, qualidade: i.qualidade, quadros: i.quadros - antes, chamadas: i.chamadas });
      }
      return saida;
    })()`);
    resumo.trocaAoVivo = { trocas, erros: pag.erros };
    exigir(trocas.every((t) => t.qualidade === t.pedido && t.quadros > 0) && !pag.erros.length, 'Troca ao vivo falhou');
    await pag.fechar();
  }

  await medirDesempenho('swiftshader');
  await descarte('swiftshader');
  await navegador.fechar(); navegador = null;

  if (process.env.ROV_SEM_GPU === '1') return;

  // ===== GPU (d3d11): renderer real, p50/p95 por nível, capturas, sondas, troca ao vivo, descarte =====
  navegador = await abrirNavegador('hardware');
  await medirDesempenho('hardware');
  const d = resumo.desempenho.hardware;
  const real = !/swiftshader|llvmpipe|software|basic render/i.test(d.alto.renderer);
  exigir(real, 'Hardware não disponível: ' + d.alto.renderer);
  exigir(d.alto.p50 < LIMITES.hardwareAltoP50, 'Hardware alto 1440x900 p50 >= 10 ms: ' + d.alto.p50);
  const hw = resumo.telas['hardware-1440x900'] = { capturas: [] };
  {
    const pag = await navegador.pagina(1440, 900);
    hw.interface = await retangulosInterface(pag);
    for (const p of [.06, .28, .58, .92]) {
      await pag.avaliar('window.__ambienteLab.progresso(' + p + ')');
      const foto = await registrarFoto(pag, 'hw-1440x900-alto-p' + p, hw.interface);
      hw.capturas.push({ nivel: 'alto', p, ...foto });
      exigir(foto.metricas.luminanciaMedia < LIMITES.luminanciaEscura, 'hardware p' + p + ': sala clara demais');
    }
    hw.erros = pag.erros;
    hw.inspecaoVisual = INSPECAO.hardware;
    await pag.fechar();
  }
  resumo.sondas.hardware = await sondar(navegador, 'hw');
  for (const k of ['escuro', 'vazio', 'particulas', 'sombra', 'bloom', 'orcamento']) exigir(resumo.sondas.hardware[k].ok, 'Sonda ' + k + ' reprovou na GPU');
  await descarte('hardware');
  await navegador.fechar(); navegador = null;
}

async function medirDesempenho(modo) {
  const pag = await navegador.pagina(1440, 900);
  await pag.avaliar("window.__ambienteLab.isolar('robos', false)");
  const r = resumo.desempenho[modo] = {};
  for (const nivel of ['alto', 'medio', 'baixo']) {
    await pag.avaliar('window.__ambienteLab.qualidade(' + JSON.stringify(nivel) + ')');
    const m = await pag.avaliar('window.__ambienteLab.medir(30)');
    r[nivel] = { renderer: m.renderer, p50: +m.p50.toFixed(2), p95: +m.p95.toFixed(2), intervaloP50: +m.intervaloP50.toFixed(2),
      razaoPixels: m.razaoPixels, chamadas: m.chamadas, triangulos: m.triangulos, particulas: m.particulas, quadros: m.quadros };
    exigir(Number.isFinite(m.p50) && m.p50 > 0, modo + ' ' + nivel + ': medição ausente');
  }
  // A guarda olha a cadência real (intervalo entre quadros), que no SwiftShader inclui a composição.
  r.avaliacao = modo === 'swiftshader' ? 'Tempos de software, sem valor de desempenho de GPU; guarda avaliada pela mediana medida.' : 'GPU: alto exige p50 inferior a 10 ms.';
  r.alto.guardaDesceria = Math.max(r.alto.p50, r.alto.intervaloP50) > 50;
  r.erros = pag.erros;
  await pag.fechar();
  // Informativo, só na GPU: alto com tela de densidade 2 (a razão de pixels do nível alto vai a 2).
  if (modo !== 'hardware') return;
  const dpr2 = await navegador.pagina(1440, 900, { dpr: 2 });
  await dpr2.avaliar("window.__ambienteLab.isolar('robos', false)");
  const m = await dpr2.avaliar('window.__ambienteLab.medir(30)');
  r.altoDpr2 = { p50: +m.p50.toFixed(2), p95: +m.p95.toFixed(2), razaoPixels: m.razaoPixels, chamadas: m.chamadas };
  await dpr2.fechar();
}

async function descarte(modo) {
  const pag = await navegador.pagina(1440, 900);
  const r = await pag.avaliar('window.__ambienteLab.ciclos()');
  r.imageBitmaps = await pag.avaliar('window.__bitmaps');
  r.texturasExternas = 'Nenhuma: ambiente procedural, sem ImageBitmap para fechar.';
  exigir(r.imageBitmaps.every((b) => b.fechamentos === 1), modo + ': ImageBitmap não fechado uma vez');
  exigir(JSON.stringify(r.primeiroDescarte) === JSON.stringify(r.base), modo + ': primeiro descarte não voltou à base anterior à montagem');
  (resumo.descarte ??= {})[modo] = { ...r, erros: pag.erros };
  const base = JSON.stringify(r.base);
  for (const [i, c] of r.ciclos.entries()) {
    exigir(c.saldo.geometries === 0 && c.saldo.textures === 0, `${modo}: ciclo ${i + 1} deixou recursos do ambiente`);
    exigir(c.filhosNaCena === 0, `${modo}: ciclo ${i + 1} deixou objetos na cena`);
    exigir(JSON.stringify(c.depois) === base, `${modo}: ciclo ${i + 1} não volta à memória base`);
    exigir(c.durante.textures > r.base.textures && c.durante.geometries > r.base.geometries, `${modo}: ciclo ${i + 1} não alocou nada`);
    exigir(c.trocas.join() === 'baixo,medio,alto,baixo,alto', `${modo}: trocas no ciclo ${i + 1}: ${c.trocas}`);
  }
  exigir(r.canvas === 0 && !pag.erros.length, modo + ': canvas ou erros depois do descarte');
  await pag.fechar();
}

try { await prazo(principal(), 25 * 60000, 'verificação inteira'); }
catch (e) { falhas.push(e.stack || String(e)); }
finally {
  try { await navegador?.fechar(); } catch (e) { falhas.push('Limpeza Chrome: ' + e.message); }
  if (servidor) {
    servidor.closeAllConnections?.();
    await prazo(new Promise((r) => servidor.close(r)), 3000, 'fechar servidor').catch((e) => falhas.push(e.message));
  }
}
resumo.ok = falhas.length === 0;
process.stdout.write(JSON.stringify(resumo, null, 2) + '\n', () => process.exit(resumo.ok ? 0 : 1));
