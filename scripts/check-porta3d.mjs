#!/usr/bin/env node
// Verificação no navegador da página de teste /teste-3d/ (porta 3D guiada pela rolagem), a
// 1440x900 e 375x812, em Chrome headless com perfil temporário criado e apagado aqui (nunca o
// perfil do usuário), falando DevTools Protocol direto por WebSocket. Sem dependências.
// O Chrome sobe com SwiftShader (WebGL por software) para a cena funcionar sem GPU; por isso o
// lançador é próprio (o de scripts/lib/navegador.mjs usa --disable-gpu sem SwiftShader), e o
// servidor estático de dist/ segue o de check-overflow.mjs.
// Cenários:
//  1. caminho 3D: sem erro no console nem exceção; o chunk da cena é pedido; porta3d--pronta e
//     canvas presentes; em p 0 o texto está aceso (opacidade > 0,9) e o h1 e os dois botões não
//     ficam sob o cabeçalho (elementFromPoint); em p 0,5 o texto está apagado; em p 1 volta;
//     o progresso chega a 1 no fim da seção;
//  2. caminhos estáticos: movimento reduzido emulado e JavaScript desligado não pedem o chunk
//     da cena, e o h1 e os botões aparecem;
//  3. teclado: Tab desde o topo; todo foco dentro da seção fica visível (opacidade 1), dentro
//     da janela e descoberto, também no meio da animação; "Pular animação" aparece com foco e
//     Enter leva rolagem e foco para depois da seção;
//  4. perda de contexto: WEBGL_lose_context.loseContext() no canvas troca a seção para
//     porta3d--estatica sem erro no console.
// Estatísticas da cena, se a cena publicar (data-chamadas, data-triangulos e data-razao-pixels em
// [data-palco3d]): entram no resumo em p 0 e p 1; ausentes viram null e não reprovam.
// Saída: resumo JSON no stdout; capturas de cada estado numa pasta do diretório temporário do
// sistema (caminhos no JSON). Sai com código 1 em qualquer falha.
// Pré-requisito: "npm run build". Uso: node scripts/check-porta3d.mjs
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { dist } from './lib/navegador.mjs';

const PAGINA = '/teste-3d/';
const TELAS = [
  { largura: 1440, altura: 900 },
  { largura: 375, altura: 812 },
];
const CHUNK_CENA = /\/_astro\/porta3d\.[\w-]+\.js(\?|$)/;

if (!existsSync(join(dist, 'teste-3d', 'index.html'))) {
  console.error('dist/teste-3d/index.html não existe. Rode "npm run build" antes.');
  process.exit(1);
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
const resumo = { pagina: PAGINA, chrome, capturas, telas: {}, falhas: [] };
const falhar = (onde, msg) => resumo.falhas.push(`${onde}: ${msg}`);
const conferir = (onde, cond, msg) => {
  if (!cond) falhar(onde, msg);
  return Boolean(cond);
};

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

  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  const c = (m, p) => cdp(m, p, s);

  // Registro por cenário: erros de console, exceções e pedidos do chunk da cena.
  let erros = [];
  let pedidosCena = [];
  ouvintes.add((m) => {
    if (m.sessionId !== s) return;
    if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'assert'))
      erros.push(`console.${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (m.method === 'Runtime.exceptionThrown')
      erros.push(`exceção: ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') erros.push(`log: ${m.params.entry.text}`);
    if (m.method === 'Network.requestWillBeSent' && CHUNK_CENA.test(m.params.request.url)) pedidosCena.push(m.params.request.url);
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
  const ir = async (caminho = PAGINA, { comJs = true } = {}) => {
    erros = [];
    pedidosCena = [];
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
    const arquivo = join(capturas, `${nome}.png`);
    writeFileSync(arquivo, Buffer.from(data, 'base64'));
    return arquivo;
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
  // Estado da seção e visibilidade real de um elemento: opacidade acumulada dos ancestrais,
  // caixa dentro da janela e elementFromPoint no centro (descoberto = o próprio ou um filho).
  const FUNCOES = `
    const secao = document.querySelector('[data-porta3d]');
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
    };`;
  const estado = () => avaliar(`(() => {${FUNCOES}
    const t = secao.querySelector('.porta3d__texto');
    const d = secao.querySelector('[data-palco3d]').dataset;
    const num = (v) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
    return {
      classes: secao.className,
      estatisticas: { chamadas: num(d.chamadas), triangulos: num(d.triangulos), razaoPixels: num(d.razaoPixels) },
      p: secao.style.getPropertyValue('--p'),
      canvas: !!secao.querySelector('[data-palco3d] canvas'),
      opacidadeTexto: opac(t),
      h1: ver(secao.querySelector('h1')),
      ctaWhatsapp: ver(t.querySelector('.botao--ambar')),
      ctaDiagnostico: ver(t.querySelector('.botao--contorno')),
      scrollY: Math.round(scrollY),
    };
  })()`);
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
    return { el: el ? el.tagName.toLowerCase() + ' ' + (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 30) : null,
      dentro, ...(dentro ? ver(el) : {}), p: secao.style.getPropertyValue('--p'), scrollY: Math.round(scrollY) };
  })()`);
  const visivelDeVerdade = (v) => v && v.visivel && v.opacidade >= 0.999 && v.naJanela && v.descoberto;

  for (const { largura, altura } of TELAS) {
    const tela = `${largura}x${altura}`;
    const r = (resumo.telas[tela] = { capturas: [] });
    await c('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: largura < 768 });

    // ---------- 1. caminho 3D ----------
    {
      const onde = `${tela} 3D`;
      await ir();
      const pronta = await esperarPronta();
      await espera(900); // troca da ilustração pela cena (0,7 s)
      const e0 = await estado();
      r.capturas.push(await foto(`${largura}-3d-p0`));
      conferir(onde, pronta, 'porta3d--pronta não apareceu');
      conferir(onde, e0.canvas, 'canvas ausente em [data-palco3d]');
      conferir(onde, e0.classes.includes('porta3d--ativa'), `classes inesperadas: ${e0.classes}`);
      conferir(onde, e0.opacidadeTexto > 0.9, `texto apagado em p 0 (opacidade ${e0.opacidadeTexto})`);
      for (const k of ['h1', 'ctaWhatsapp', 'ctaDiagnostico'])
        conferir(onde, e0[k]?.visivel && e0[k].naJanela && e0[k].descoberto, `${k} em p 0 fora da janela ou coberto (${e0[k]?.cobertoPor ?? 'sem caixa'})`);
      await rolarPara(0.5);
      const eMeio = await estado();
      r.capturas.push(await foto(`${largura}-3d-p05`));
      conferir(onde, eMeio.opacidadeTexto < 0.1, `texto aceso em p 0,5 (opacidade ${eMeio.opacidadeTexto})`);
      await rolarPara(1);
      const eFim = await estado();
      r.capturas.push(await foto(`${largura}-3d-p1`));
      conferir(onde, Number(eFim.p) === 1, `progresso no fim da seção = ${eFim.p}`);
      conferir(onde, eFim.opacidadeTexto > 0.9, `texto apagado em p 1 (opacidade ${eFim.opacidadeTexto})`);
      for (const k of ['h1', 'ctaWhatsapp', 'ctaDiagnostico'])
        conferir(onde, eFim[k]?.visivel && eFim[k].naJanela && eFim[k].descoberto,`${k} em p 1 fora da janela ou coberto (${eFim[k]?.cobertoPor ?? 'sem caixa'})`);
      // Passando do fim, o progresso fica em 1.
      await avaliar(`scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })`);
      await espera(250);
      const eDepois = await estado();
      conferir(onde, Number(eDepois.p) === 1, `progresso depois da seção = ${eDepois.p}`);
      conferir(onde, pedidosCena.length > 0, 'o chunk da cena não foi pedido');
      conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
      r['3d'] = { pronta, chunkCena: pedidosCena, p0: e0, p05: { p: eMeio.p, opacidadeTexto: eMeio.opacidadeTexto },
        p1: { p: eFim.p, opacidadeTexto: eFim.opacidadeTexto, estatisticas: eFim.estatisticas }, depoisDaSecao: { p: eDepois.p }, erros: [...erros] };
    }

    // ---------- 2. caminhos estáticos ----------
    for (const modo of ['movimento reduzido', 'sem JavaScript']) {
      const onde = `${tela} ${modo}`;
      const semJs = modo === 'sem JavaScript';
      if (semJs) await c('Emulation.setScriptExecutionDisabled', { value: true });
      else await c('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await ir(PAGINA, { comJs: !semJs });
      await espera(2600); // passa do timeout de 2 s do carregamento ocioso: nada pode chegar
      const e = await estado();
      r.capturas.push(await foto(`${largura}-${semJs ? 'sem-js' : 'reduzido'}`));
      // Botões fora da primeira tela (celular sem JS: menu aberto em cima) contam depois de rolados até eles.
      const rolados = await avaliar(`(() => {${FUNCOES}
        const t = secao.querySelector('.porta3d__texto');
        const medir = (el) => { el.scrollIntoView({ block: 'center', behavior: 'instant' }); return ver(el); };
        return { h1: medir(secao.querySelector('h1')), ctaWhatsapp: medir(t.querySelector('.botao--ambar')), ctaDiagnostico: medir(t.querySelector('.botao--contorno')) };
      })()`);
      conferir(onde, pedidosCena.length === 0, `chunk da cena pedido: ${pedidosCena.join(', ')}`);
      conferir(onde, !e.canvas, 'canvas presente no caminho estático');
      conferir(onde, semJs ? !/porta3d--(ativa|estatica)/.test(e.classes) : e.classes.includes('porta3d--estatica'), `classes inesperadas: ${e.classes}`);
      for (const k of ['h1', 'ctaWhatsapp', 'ctaDiagnostico'])
        conferir(onde, visivelDeVerdade(rolados[k]), `${k} invisível ou coberto (${rolados[k]?.cobertoPor ?? JSON.stringify(rolados[k])})`);
      conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
      r[semJs ? 'semJs' : 'reduzido'] = { classes: e.classes, chunkCena: pedidosCena.length, primeiraTela: { h1: e.h1, ctaWhatsapp: e.ctaWhatsapp, ctaDiagnostico: e.ctaDiagnostico }, rolados, erros: [...erros] };
      if (semJs) await c('Emulation.setScriptExecutionDisabled', { value: false });
      else await c('Emulation.setEmulatedMedia', { features: [] });
    }

    // ---------- 3. teclado ----------
    {
      const onde = `${tela} teclado`;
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
          if (f.el.startsWith('a Pular animação')) r.capturas.push(await foto(`${largura}-teclado-pular`));
          conferir(onde, visivelDeVerdade(f), `foco em "${f.el}" invisível, fora da janela ou coberto (${JSON.stringify(f)})`);
        } else if (entrou) break;
      }
      conferir(onde, entrou, 'o Tab nunca entrou na seção');
      conferir(onde, paradas.some((f) => f.dentro && f.el.startsWith('a Pular animação')), 'o Tab não passou por "Pular animação"');
      // No meio da animação (texto apagado): Tab a partir do link de pular cai no primeiro botão.
      await rolarPara(0.5);
      await avaliar(`document.querySelector('.porta3d__pular').focus({ preventScroll: true })`);
      await tab();
      await assentar();
      const fMeio = await foco();
      r.capturas.push(await foto(`${largura}-teclado-foco-p05`));
      conferir(onde, fMeio.dentro && visivelDeVerdade(fMeio), `foco no meio da animação invisível ou coberto (${JSON.stringify(fMeio)})`);
      // Pular animação: Enter leva a rolagem para depois da seção e o próximo Tab sai dela.
      await ir();
      await esperarPronta();
      await avaliar(`document.querySelector('.porta3d__pular').focus()`);
      const fPular = await foco();
      conferir(onde, visivelDeVerdade(fPular), `"Pular animação" com foco não aparece (${JSON.stringify(fPular)})`);
      await tecla('Enter', 'Enter', 13, '\r');
      await espera(200);
      await assentar();
      const depois = await avaliar(`(() => {
        const secao = document.querySelector('[data-porta3d]');
        const r = secao.getBoundingClientRect();
        return { hash: location.hash, scrollY: Math.round(scrollY), fimDaSecao: Math.round(r.bottom), fimDaTrilha: Math.round(r.top + secao.offsetHeight - secao.querySelector('.porta3d__palco').offsetHeight), p: secao.style.getPropertyValue('--p') };
      })()`);
      r.capturas.push(await foto(`${largura}-teclado-depois-de-pular`));
      await tab();
      await assentar();
      const fDepois = await foco();
      conferir(onde, depois.hash === '#porta3d-depois', `hash depois de pular = ${depois.hash}`);
      conferir(onde, depois.fimDaTrilha <= 0 && Number(depois.p) === 1, `a rolagem não passou da animação (${JSON.stringify(depois)})`);
      conferir(onde, !fDepois.dentro, `o Tab depois de pular voltou para a seção (${fDepois.el})`);
      conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
      r.teclado = { paradasNaSecao: paradas.filter((f) => f.dentro), focoNoMeio: fMeio, pular: fPular, depoisDePular: depois, tabDepoisDePular: fDepois.el, erros: [...erros] };
    }

    // ---------- 4. perda de contexto ----------
    {
      const onde = `${tela} perda de contexto`;
      await ir();
      const pronta = await esperarPronta();
      await espera(900);
      await rolarPara(0.5);
      const antes = await estado();
      const perdeu = await avaliar(`(() => {
        const cv = document.querySelector('[data-palco3d] canvas');
        const gl = cv && (cv.getContext('webgl2') || cv.getContext('webgl'));
        const ext = gl && gl.getExtension('WEBGL_lose_context');
        if (!ext) return false;
        ext.loseContext();
        return true;
      })()`);
      await espera(800);
      const depois = await avaliar(`(() => {
        const secao = document.querySelector('[data-porta3d]');
        const r = secao.getBoundingClientRect();
        return { classes: secao.className, canvas: !!secao.querySelector('canvas'), scrollY: Math.round(scrollY),
          secaoNaTela: r.top < innerHeight && r.bottom > 0, h1NaTela: (() => { const h = secao.querySelector('h1').getBoundingClientRect(); return h.top >= 0 && h.bottom <= innerHeight; })() };
      })()`);
      r.capturas.push(await foto(`${largura}-contexto-perdido`));
      conferir(onde, pronta && perdeu, 'não foi possível perder o contexto (cena sem canvas WebGL)');
      conferir(onde, depois.classes.includes('porta3d--estatica') && !depois.classes.includes('porta3d--ativa'), `classes depois da perda: ${depois.classes}`);
      conferir(onde, !depois.canvas, 'canvas continua na página');
      conferir(onde, depois.secaoNaTela, 'a seção saiu da tela depois da troca');
      conferir(onde, erros.length === 0, `erros no console: ${erros.join(' | ')}`);
      r.perdaDeContexto = { scrollYAntes: antes.scrollY, depois, erros: [...erros] };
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
