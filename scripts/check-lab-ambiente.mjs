#!/usr/bin/env node
// Servidor próprio e perfis descartáveis; nenhuma dependência adicional.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, rmSync, statSync, readdirSync, mkdirSync, cpSync } from 'node:fs';
import { join, normalize, extname, relative, isAbsolute } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';
import { dist } from './lib/navegador.mjs';

const rota = '/teste-3d/lab/ambiente/';
const falhas = [];
const exigir = (ok, mensagem) => { if (!ok) falhas.push(mensagem); };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const capturas = mkdtempSync(join(tmpdir(), 'rov-ambiente-capturas-'));
const resumo = { pagina: rota, capturas, telas: {}, desempenho: {}, sondas: {}, falhas };
const prazo = async (promessa, ms, nome) => {
  let t;
  try { return await Promise.race([promessa, new Promise((_, r) => { t = setTimeout(() => r(new Error('Prazo: ' + nome)), ms); })]); }
  finally { clearTimeout(t); }
};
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


function metricas(imagem) {
  const { w, h, bpp, px } = imagem;
  let soma = 0, total = 0, claros = 0, ambar = 0;
  for (let y = 130; y < h - 150; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * bpp;
    const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
    soma += .2126 * r + .7152 * g + .0722 * b; total++;
    if (r > 55 && Math.abs(r - g) < 40 && b > 30) claros++;
    if (r > 100 && r > b * 1.7 && g > r * .35) ambar++;
  }
  return { luminanciaMedia: soma / total, claros, ambar };
}
function diferenca(a, b, filtro = () => true) {
  let soma = 0, pixels = 0, maximo = 0;
  for (let y = 130; y < a.h - 150; y++) for (let x = 0; x < a.w; x++) {
    if (!filtro(x, y)) continue;
    const i = (y * a.w + x) * a.bpp;
    const j = (y * b.w + x) * b.bpp;
    const d = (a.px[i] + a.px[i + 1] + a.px[i + 2] - b.px[j] - b.px[j + 1] - b.px[j + 2]) / 3;
    if (d > 3) { soma += d; pixels++; maximo = Math.max(maximo, d); }
  }
  return { pixels, soma, maximo };
}
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
let servidor, navegador, raizServidor = dist;
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p));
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
    (resumo.limpeza ??= []).push({ perfil, perfilRemovido: !existsSync(perfil), chromeEncerrado: !proc || proc.exitCode !== null || proc.signalCode !== null });
    exigir(!existsSync(perfil), 'Perfil não removido: ' + erro);
  };
  try {
    if (!chrome) throw new Error('Chrome não encontrado');
    proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + perfil,
      '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio',
      ...(modo === 'hardware' ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] :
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
      }), 45000, method).finally(() => pendentes.delete(id));
    };
    async function pagina(w, h, { antes = '', reduzido = false, semJs = false, bloquear = false } = {}) {
      const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
      const { sessionId: s } = await cdp('Target.attachToTarget', { targetId, flatten: true });
      const erros = [];
      const ouvinte = (m) => {
        if (m.sessionId !== s) return;
        if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
        if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') erros.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
      };
      ouvintes.add(ouvinte);
      for (const dominio of ['Page', 'Runtime', 'Network']) await cdp(dominio + '.enable', {}, s);
      await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }, s);
      await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduzido ? 'reduce' : 'no-preference' }] }, s);
      if (semJs) await cdp('Emulation.setScriptExecutionDisabled', { value: true }, s);
      if (bloquear) await cdp('Network.setBlockedURLs', { urls: ['*ambiente.astro*'] }, s);
      if (antes) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: antes }, s);
      const avaliar = async (expression) => {
        const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, s);
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
      };
      const esperar = async (expression) => {
        for (let i = 0; i < 120; i++) { const v = await avaliar(expression); if (v) return v; await dormir(100); }
        throw new Error('Estado não chegou: ' + expression);
      };
      await cdp('Page.navigate', { url: resumo.base + rota + '?p=.28&congelar=1' }, s);
      await esperar("document.readyState === 'complete'");
      if (!semJs && !reduzido && !bloquear && !antes.includes('semWebgl')) await esperar("window.__ambienteLab?.info().estado === 'pronto'");
      const foto = async (nome) => {
        const { data } = await cdp('Page.captureScreenshot', { format: 'png' }, s);
        const buf = Buffer.from(data, 'base64');
        const arquivo = join(capturas, nome + '.png');
        writeFileSync(arquivo, buf);
        return { arquivo, sha256: createHash('sha256').update(buf).digest('hex'), imagem: lerPng(buf) };
      };
      return { avaliar, esperar, foto, erros, cdp: (m, p) => cdp(m, p, s),
        fechar: async () => { ouvintes.delete(ouvinte); await cdp('Target.closeTarget', { targetId }); } };
    }
    return { pagina, fechar };
  } catch (e) { await fechar(); throw e; }
}
const registrarFoto = async (pag, nome) => {
  const { imagem, ...foto } = await pag.foto(nome);
  return { ...foto, metricas: metricas(imagem), inspecaoVisual: 'Pendente: abrir esta captura antes de aprovar a aparência.' };
};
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
  for (const modo of ['swiftshader', 'hardware']) {
    navegador = await abrirNavegador(modo);
    if (modo === 'swiftshader') {
      for (const [w, h] of [[1440, 900], [375, 812], [1366, 768], [768, 1024], [812, 375]]) {
        const pag = await navegador.pagina(w, h);
        const nome = w + 'x' + h;
        const r = resumo.telas[nome] = { capturas: [] };
        r.noindex = await pag.avaliar("document.querySelector('meta[name=robots]')?.content");
        r.semOverflow = await pag.avaliar('document.documentElement.scrollWidth <= innerWidth');
        exigir(r.noindex === 'noindex' && r.semOverflow, nome + ': noindex/overflow');
        for (const nivel of (w === 1440 || w === 375 ? ['alto', 'medio', 'baixo'] : ['alto'])) {
          const info = await pag.avaliar('window.__ambienteLab.qualidade(' + JSON.stringify(nivel) + ')');
          exigir(info.qualidade === nivel, nome + ': troca de qualidade');
          for (const p of (w === 1440 || w === 375 ? [.06, .28, .58, .92] : [.28])) {
            await pag.avaliar('window.__ambienteLab.progresso(' + p + ')');
            const foto = await registrarFoto(pag, nome + '-' + nivel + '-p' + p);
            r.capturas.push({ nivel, p, ...foto });
            exigir(foto.metricas.luminanciaMedia < 65, nome + ': sala clara demais');
            if (p > .15 && p < .8) exigir(foto.metricas.ambar > 8 && foto.metricas.claros > 8, nome + ': cena vazia');
          }
        }
        r.erros = pag.erros;
        exigir(!r.erros.length, nome + ': erros ' + r.erros);
        await pag.fechar();
      }
      const pag = await navegador.pagina(1440, 900);
      await pag.avaliar("window.__ambienteLab.progresso(.28); window.__ambienteLab.qualidade('alto')");
      const com = await pag.foto('sonda-com-particulas');
      await pag.avaliar("window.__ambienteLab.isolar('particulas', false)");
      const sem = await pag.foto('sonda-sem-particulas');
      const poeira = diferenca(com.imagem, sem.imagem);
      resumo.sondas.particulas = { ...poeira, minimo: 20 };
      exigir(poeira.pixels >= 20, 'Partículas não aparecem em profundidade');
      // Cópia servível do build, com o único Points invisível: a mesma sonda deve falhar.
      const copia = mkdtempSync(join(tmpdir(), 'rov-ambiente-negativo-'));
      mkdirSync(join(copia, 'teste-3d/lab/ambiente'), { recursive: true });
      cpSync(join(dist, '_astro'), join(copia, '_astro'), { recursive: true });
      cpSync(join(dist, 'teste-3d/lab/ambiente/index.html'), join(copia, 'teste-3d/lab/ambiente/index.html'));
      const chunk = readdirSync(join(copia, '_astro')).find((f) => f.startsWith('ambiente.astro'));
      const arquivoChunk = join(copia, '_astro', chunk);
      const original = readFileSync(arquivoChunk, 'utf8');
      const quebrado = original.replace(/(\w+)\.name=([\x60"'])poeira-da-sala\2/, '$1.visible=false,$1.name=$2poeira-da-sala$2');
      exigir(quebrado !== original, 'Controle negativo não alterou o chunk');
      writeFileSync(arquivoChunk, quebrado);
      raizServidor = copia;
      const neg = await navegador.pagina(1440, 900);
      const negCom = await neg.foto('negativo-com-particulas-quebradas');
      await neg.avaliar("window.__ambienteLab.isolar('particulas', false)");
      const negSem = await neg.foto('negativo-sem-particulas');
      const negativo = diferenca(negCom.imagem, negSem.imagem);
      resumo.sondas.controleNegativo = { ...negativo, rejeitou: negativo.pixels < 20, copiaBuild: copia,
        captura: negCom.arquivo, sha256: negCom.sha256 };
      exigir(negativo.pixels < 20, 'Controle negativo da poeira passou indevidamente');
      await neg.fechar();
      raizServidor = dist;
      await pag.avaliar("window.__ambienteLab.isolar('sombras', false)");
      const semSombra = await pag.foto('sonda-sem-sombras');
      const chao = await pag.avaliar('window.__ambienteLab.projetar(-.8, .01, -12.5)');
      const sombra = diferenca(semSombra.imagem, sem.imagem, (x, y) => Math.abs(x - chao[0]) < 170 && Math.abs(y - chao[1]) < 70);
      resumo.sondas.sombra = { ...sombra, centro: chao, minimo: 15 };
      exigir(sombra.pixels >= 15, 'Sombra não escurece o piso sob o robô');
      await pag.avaliar("window.__ambienteLab.isolar('sombras', true); window.__ambienteLab.qualidade('alto')");
      const alto = await pag.foto('sonda-bloom-alto');
      await pag.avaliar("window.__ambienteLab.qualidade('baixo'); window.__ambienteLab.isolar('particulas', false)");
      const baixo = await pag.foto('sonda-bloom-baixo');
      const faixa = await pag.avaliar('window.__ambienteLab.projetar(-1.6, 1.1, -11.625)');
      const anel = (min, max) => diferenca(alto.imagem, baixo.imagem,
        (x, y) => Math.abs(x - faixa[0]) >= min && Math.abs(x - faixa[0]) < max && Math.abs(y - faixa[1]) < 24);
      const perto = anel(5, 12), longe = anel(22, 34);
      resumo.sondas.bloom = { faixa, perto, longe };
      exigir(perto.pixels > 4 && perto.soma > longe.soma, 'Halo âmbar não apresenta queda radial');
      // Ambiente sem os oito meshes do laboratório: orçamento inclui passes e sombra.
      await pag.avaliar("window.__ambienteLab.qualidade('alto'); window.__ambienteLab.isolar('robos', false)");
      resumo.sondas.ambiente = await pag.avaliar('window.__ambienteLab.info()');
      exigir(resumo.sondas.ambiente.chamadas <= 25, 'Ambiente acima de 25 draw calls');
      resumo.descarte = await pag.avaliar('window.__ambienteLab.ciclos()');
      for (const c of resumo.descarte.ciclos) exigir(JSON.stringify(c.depois) === JSON.stringify(resumo.descarte.base), 'Descarte não volta à memória base');
      exigir(resumo.descarte.canvas === 0, 'Canvas após descarte');
      await pag.fechar();
      resumo.fallbacks = {};
      for (const [nome, opcoes] of [
        ['reduzido', { reduzido: true }], ['semJs', { semJs: true }],
        ['semWebgl', { antes: "const semWebgl = true; const original = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(t, ...a) { return t === 'webgl2' ? null : original.call(this, t, ...a); }" }],
        ['assetBloqueado', { bloquear: true }],
      ]) {
        const f = await navegador.pagina(375, 812, opcoes);
        const canvas = await f.avaliar("document.querySelectorAll('#palco canvas').length");
        resumo.fallbacks[nome] = { canvas, captura: await registrarFoto(f, 'fallback-' + nome) };
        exigir(canvas === 0, nome + ': sobrou canvas');
        await f.fechar();
      }
      for (const nome of ['contexto', 'reduzidoDepois']) {
        const f = await navegador.pagina(375, 812);
        if (nome === 'contexto') {
          await f.avaliar("document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()");
        } else await f.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
        await f.esperar("window.__ambienteLab.info().estado === 'estatico'");
        const info = await f.avaliar('window.__ambienteLab.info()');
        resumo.fallbacks[nome] = info;
        exigir(info.canvas === 0 && info.falhas === (nome === 'contexto' ? 1 : 0), nome + ': fallback incorreto');
        await f.fechar();
      }
      const lento = await navegador.pagina(375, 812, { antes: "const raf = requestAnimationFrame; window.requestAnimationFrame = (f) => raf((t) => setTimeout(() => f(t), 60));" });
      resumo.caminhoLento = await lento.avaliar("window.__ambienteLab.qualidade('baixo'); window.__ambienteLab.medir(12)");
      exigir(resumo.caminhoLento.qualidade === 'baixo' && resumo.caminhoLento.intervaloP50 >= 50 && Number.isFinite(resumo.caminhoLento.p50), 'Caminho lento não renderiza');
      await lento.fechar();
    }
    const pag = await navegador.pagina(1440, 900);
    await pag.avaliar("window.__ambienteLab.isolar('robos', false)");
    resumo.desempenho[modo] = {};
    for (const nivel of ['alto', 'medio', 'baixo']) {
      await pag.avaliar('window.__ambienteLab.qualidade(' + JSON.stringify(nivel) + ')');
      const medida = await pag.avaliar('window.__ambienteLab.medir(30)');
      resumo.desempenho[modo][nivel] = medida;
      exigir(Number.isFinite(medida.p50) && medida.p50 > 0, modo + ': medição ausente');
      const hardware = !/swiftshader|llvmpipe|software|basic render/i.test(medida.renderer);
      if (modo === 'hardware') {
        exigir(hardware, 'Hardware não disponível: ' + medida.renderer);
        if (nivel === 'alto' && hardware) exigir(medida.p50 < 10, 'Hardware alto p50 >= 10 ms: ' + medida.p50);
      }
    }
    await pag.fechar();
    await navegador.fechar(); navegador = null;
  }
}
try { await prazo(principal(), 15 * 60000, 'verificação inteira'); }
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
