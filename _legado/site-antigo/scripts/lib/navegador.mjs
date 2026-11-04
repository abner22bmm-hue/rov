// Base comum de check:a11y e check:teclado: servidor estático de dist/ (com Range, para o
// vídeo tocar) e Chrome headless com perfil temporário criado e apagado aqui (nunca o
// perfil do usuário), falando DevTools Protocol direto por WebSocket. Sem dependências.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const raiz = fileURLToPath(new URL('../..', import.meta.url));
export const dist = join(raiz, 'dist');

const tipos = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml', '.txt': 'text/plain', '.mp4': 'video/mp4',
};

/** Lista as páginas de dist/ como caminhos de URL ("/", "/sobre/", "/404.html"). */
export function paginasDeDist() {
  const listar = (pasta) =>
    readdirSync(pasta).flatMap((nome) => {
      const c = join(pasta, nome);
      return statSync(c).isDirectory() ? listar(c) : [c];
    });
  return listar(dist)
    .filter((f) => f.endsWith('.html'))
    .map((f) => {
      const rel = relative(dist, f).split(sep).join('/');
      return rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? `/${rel.slice(0, -10)}` : `/${rel}`;
    })
    .sort();
}

export async function abrir(prefixo = 'rov-a11y-') {
  if (!existsSync(dist)) throw new Error('dist/ não existe. Rode "npm run build" antes.');

  const servidor = createServer((req, res) => {
    let caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (caminho.endsWith('/')) caminho += 'index.html';
    const arquivo = normalize(join(dist, caminho));
    if (!arquivo.startsWith(dist) || !existsSync(arquivo) || statSync(arquivo).isDirectory()) {
      res.writeHead(404, { 'content-type': tipos['.html'] });
      res.end(existsSync(join(dist, '404.html')) ? readFileSync(join(dist, '404.html')) : 'not found');
      return;
    }
    const tipo = tipos[extname(arquivo)] ?? 'application/octet-stream';
    const tamanho = statSync(arquivo).size;
    const faixa = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');
    if (faixa) {
      const ini = faixa[1] ? Number(faixa[1]) : 0;
      const fim = faixa[2] ? Math.min(Number(faixa[2]), tamanho - 1) : tamanho - 1;
      res.writeHead(206, {
        'content-type': tipo, 'accept-ranges': 'bytes', 'content-length': fim - ini + 1,
        'content-range': `bytes ${ini}-${fim}/${tamanho}`,
      });
      createReadStream(arquivo, { start: ini, end: fim }).pipe(res);
      return;
    }
    res.writeHead(200, { 'content-type': tipo, 'accept-ranges': 'bytes', 'content-length': tamanho });
    createReadStream(arquivo).pipe(res);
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
    throw new Error('Chrome não encontrado. Defina CHROME_PATH.');
  }
  const perfil = mkdtempSync(join(tmpdir(), prefixo));
  const proc = spawn(
    chrome,
    ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run',
      '--no-default-browser-check', '--disable-extensions', '--disable-gpu', '--mute-audio',
      '--autoplay-policy=no-user-gesture-required', 'about:blank'],
    { stdio: 'ignore' },
  );

  let ws;
  const fechar = async () => {
    try { ws?.close(); } catch {}
    proc.kill();
    servidor.close();
    await new Promise((ok) => setTimeout(ok, 500));
    try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  };

  try {
    const arqPorta = join(perfil, 'DevToolsActivePort');
    let porta, caminhoWs;
    for (let i = 0; i < 150 && !caminhoWs; i++) {
      await new Promise((ok) => setTimeout(ok, 100));
      try { [porta, caminhoWs] = readFileSync(arqPorta, 'utf8').trim().split('\n'); } catch {}
    }
    if (!caminhoWs) throw new Error('Chrome não abriu a porta de depuração.');
    ws = new WebSocket(`ws://127.0.0.1:${porta}${caminhoWs}`);
    await new Promise((ok, erro) => { ws.onopen = ok; ws.onerror = erro; });
  } catch (e) {
    await fechar();
    throw e;
  }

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

  /** Abre uma aba e devolve helpers presos à sessão dela. */
  const aba = async () => {
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
    const { sessionId: s } = await cdp('Target.attachToTarget', { targetId, flatten: true });
    await cdp('Page.enable', {}, s);
    await cdp('Network.enable', {}, s);
    await cdp('Emulation.setScrollbarsHidden', { hidden: true }, s);
    const avaliar = async (expressao) => {
      const { result, exceptionDetails } = await cdp(
        'Runtime.evaluate',
        { expression: expressao, awaitPromise: true, returnByValue: true },
        s,
      );
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    return {
      s,
      cdp: (m, p) => cdp(m, p, s),
      avaliar,
      tamanho: (width, height) =>
        cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 768 }, s),
      ir: async (caminho) => {
        const carregou = evento('Page.loadEventFired', s);
        await cdp('Page.navigate', { url: base + caminho }, s);
        await carregou;
        await avaliar('document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))');
      },
      /** Tecla real pelo DevTools (o navegador trata Tab, Enter, Espaço e Esc como teclado físico). */
      tecla: async (nome, { shift = false } = {}) => {
        const def = {
          Tab: { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 },
          Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' },
          Espaco: { key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: ' ' },
          Esc: { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 },
        }[nome];
        const modifiers = shift ? 8 : 0;
        await cdp('Input.dispatchKeyEvent', { type: def.text ? 'keyDown' : 'rawKeyDown', modifiers, ...def }, s);
        await cdp('Input.dispatchKeyEvent', { type: 'keyUp', modifiers, ...def, text: undefined }, s);
        await avaliar('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))');
      },
    };
  };

  return { base, aba, fechar };
}
