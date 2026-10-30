#!/usr/bin/env node
// Guarda contra rolagem horizontal: abre cada página de dist/ em Chrome headless
// (perfil temporário criado e apagado aqui; nunca o perfil do usuário) a 320 e 375 px
// e falha se document.documentElement.scrollWidth > clientWidth. Mede também com o
// menu do celular aberto. Sem dependências: servidor estático próprio + DevTools Protocol.
// Pré-requisito: "npm run build". Uso: npm run check:overflow [-- --larguras 320,375,768]
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirNavegador } from './capturar-site-viagem.mjs';
import { TRECHOS } from '../src/scripts/viagem/roteiro.js';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const dist = join(raiz, 'dist');
if (!existsSync(dist)) {
  console.error('dist/ não existe. Rode "npm run build" antes.');
  process.exit(1);
}

const args = process.argv.slice(2);
const iLarg = args.indexOf('--larguras');
const larguras = (iLarg >= 0 ? args[iLarg + 1] : '320,375').split(',').map(Number);
const alturaDe = (l) => (l <= 320 ? 640 : l < 768 ? 812 : 1024);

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

function listar(pasta) {
  return readdirSync(pasta).flatMap((nome) => {
    const c = join(pasta, nome);
    return statSync(c).isDirectory() ? listar(c) : [c];
  });
}
const paginas = listar(dist)
  .filter((f) => f.endsWith('.html'))
  .map((f) => {
    const rel = relative(dist, f).split(sep).join('/');
    return rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? `/${rel.slice(0, -10)}` : `/${rel}`;
  })
  .sort();

// ---------- Chrome headless com perfil temporário ----------
const chrome = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((c) => c && existsSync(c));
if (!chrome) {
  console.error('Chrome não encontrado. Defina CHROME_PATH.');
  process.exit(1);
}
const perfil = mkdtempSync(join(tmpdir(), 'rov-overflow-'));
const proc = spawn(
  chrome,
  ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--disable-gpu', '--mute-audio', 'about:blank'],
  { stdio: 'ignore' },
);

let ws;
const limpar = async () => {
  try { ws?.close(); } catch {}
  proc.kill();
  servidor.close();
  await new Promise((ok) => setTimeout(ok, 500));
  try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
};

try {
  // O Chrome escreve a porta em DevToolsActivePort; o arquivo pode existir ainda travado ou vazio.
  const arqPorta = join(perfil, 'DevToolsActivePort');
  let porta, caminhoWs;
  for (let i = 0; i < 150 && !caminhoWs; i++) {
    await new Promise((ok) => setTimeout(ok, 100));
    try {
      [porta, caminhoWs] = readFileSync(arqPorta, 'utf8').trim().split('\n');
    } catch {}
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
  const evento = (nome, sessionId, ms = 20000) =>
    new Promise((ok, erro) => {
      const t = setTimeout(() => { ouvintes.delete(f); erro(new Error(`tempo esgotado: ${nome}`)); }, ms);
      const f = (msg) => {
        if (msg.method === nome && msg.sessionId === sessionId) { clearTimeout(t); ouvintes.delete(f); ok(msg.params); }
      };
      ouvintes.add(f);
    });

  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  await cdp('Page.enable', {}, s);
  await cdp('Network.enable', {}, s);
  await cdp('Network.setBlockedURLs', { urls: ['*.mp4'] }, s); // o vídeo não muda a largura
  await cdp('Emulation.setScrollbarsHidden', { hidden: true }, s);

  // Mede a página; com menu=true, abre o menu do celular antes.
  const medir = `(async (menu) => {
    await document.fonts.ready;
    if (menu) { const b = document.querySelector('.menu-botao'); if (!b || getComputedStyle(b).display === 'none') return null; b.click(); }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const d = document.documentElement, cw = d.clientWidth;
    const culpados = [...document.querySelectorAll('body *')]
      .filter((el) => el.getBoundingClientRect().right > cw + 0.5 && ![...el.children].some((f) => f.getBoundingClientRect().right > cw + 0.5))
      .slice(0, 3)
      .map((el) => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).join('.') : '') + ' (' + Math.round(el.getBoundingClientRect().right) + 'px)');
    return { sw: d.scrollWidth, cw, culpados };
  })`;

  const falhas = [];
  let medicoes = 0;
  for (const largura of larguras) {
    await cdp('Emulation.setDeviceMetricsOverride', { width: largura, height: alturaDe(largura), deviceScaleFactor: 2, mobile: true }, s);
    for (const pagina of paginas) {
      for (const menu of [false, true]) {
        const carregou = evento('Page.loadEventFired', s);
        await cdp('Page.navigate', { url: base + pagina }, s);
        await carregou;
        const { result, exceptionDetails } = await cdp(
          'Runtime.evaluate',
          { expression: `${medir}(${menu})`, awaitPromise: true, returnByValue: true },
          s,
        );
        if (exceptionDetails) throw new Error(`${pagina}: ${exceptionDetails.text}`);
        const r = result.value;
        if (!r) continue; // sem botão de menu nesta largura
        medicoes++;
        if (r.sw > r.cw) falhas.push(`${largura}px${menu ? ' (menu aberto)' : ''}  ${pagina}  scrollWidth ${r.sw} > clientWidth ${r.cw}  ${r.culpados.join(', ')}`);
      }
    }
  }

  // A home (/) é a viagem 3D. As medições acima rodam logo depois do load (cena ainda carregando ou já caída para o
  // caminho estático); aqui a mesma largura com a cena pronta, laço congelado e nível fixo (SwiftShader): p = 0 com e
  // sem menu aberto e o meio de cada trecho (cada cartão no tamanho que ele tem na viagem).
  const progressos = [0, ...Object.values(TRECHOS).map(([a, b]) => (a + b) / 2)];
  const nav3d = await abrirNavegador('swiftshader');
  let medicoes3d = 0;
  try {
    for (const largura of larguras) {
      const aba = await nav3d.aba();
      await aba.cdp('Emulation.setDeviceMetricsOverride', { width: largura, height: alturaDe(largura), deviceScaleFactor: 1, mobile: true });
      await aba.cdp('Emulation.setScrollbarsHidden', { hidden: true });
      await aba.ir('/?verificar=1&manual=1&qualidade=alto');
      let estado = '';
      for (let i = 0; i < 600 && estado !== 'pronto' && estado !== 'falhou'; i++) {
        estado = await aba.avaliar(`(() => { const i = window.__viagem?.info(); return !i ? 'carregando' : i.estado === 'pronto' ? 'pronto' : i.encerrado ? 'falhou' : 'carregando'; })()`);
        if (estado === 'carregando') await new Promise((ok) => setTimeout(ok, 100));
      }
      if (estado !== 'pronto') { falhas.push(`${largura}px  /  viagem 3D não ficou pronta (${estado})`); await aba.fechar(); continue; }
      for (const p of progressos) {
        await aba.avaliar(`window.__viagem.progresso(${p})`);
        await aba.avaliar('window.__viagemCena.esperarCargas().then(() => window.__viagemCena.avancar())');
        for (const menu of p === 0 ? [false, true] : [false]) {
          const r = await aba.avaliar(`${medir}(${menu})`);
          if (!r) continue;
          medicoes3d++;
          if (r.sw > r.cw) falhas.push(`${largura}px${menu ? ' (menu aberto)' : ''}  / (viagem 3D, p = ${p.toFixed(3)})  scrollWidth ${r.sw} > clientWidth ${r.cw}  ${r.culpados.join(', ')}`);
          if (menu) await aba.avaliar(`document.querySelector('.menu-botao').click()`);
        }
      }
      await aba.fechar();
    }
  } finally { await nav3d.fechar(); }

  console.log(`check:overflow: ${paginas.length} páginas x ${larguras.join('/')} px, ${medicoes} medições (com e sem menu aberto); home em 3D: ${medicoes3d} medições (${progressos.length} progressos).`);
  if (falhas.length) {
    console.error(`${falhas.length} com rolagem horizontal:\n  ${falhas.join('\n  ')}`);
    process.exitCode = 1;
  } else console.log('0 páginas com rolagem horizontal.');
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await limpar();
}
