#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, normalize, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { dist, raiz } from './lib/navegador.mjs';
import { CAPTURAS_VITRINE, PAGINAS_TELA } from '../src/scripts/viagem/roteiro.js';

export const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
export const hash = (dados) => createHash('sha256').update(dados).digest('hex');

/** Servidor isolado, perfil descartável e CDP com prazo em toda chamada. */
export async function abrirNavegador(modo = 'swiftshader', pasta = dist) {
  const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const servidor = createServer((req, res) => {
    let caminho = decodeURIComponent(new URL(req.url, 'http://local').pathname);
    if (caminho.endsWith('/')) caminho += 'index.html';
    const arquivo = normalize(join(pasta, caminho));
    if (!arquivo.startsWith(normalize(pasta) + '/') && !arquivo.startsWith(normalize(pasta) + '\\')) {
      res.writeHead(404).end(); return;
    }
    if (!existsSync(arquivo) || !statSync(arquivo).isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': tipos[extname(arquivo)] ?? 'application/octet-stream' });
    res.end(readFileSync(arquivo));
  });
  let proc, ws, perfil;
  const pendentes = new Map();
  let fechando = false;
  const fechar = async () => {
    fechando = true;
    ws?.close();
    proc?.kill();
    servidor.closeAllConnections();
    await new Promise((ok) => servidor.close(ok));
    for (let i = 0; perfil && existsSync(perfil) && i < 20; i++) {
      await dormir(250);
      try { rmSync(perfil, { recursive: true, force: true }); } catch {}
    }
    if (perfil && existsSync(perfil)) throw new Error(`Perfil não removido: ${perfil}`);
  };
  try {
    await new Promise((ok, erro) => { servidor.once('error', erro); servidor.listen(0, '127.0.0.1', ok); });
    const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p));
    if (!chrome) throw new Error('Chrome não encontrado');
    perfil = mkdtempSync(join(tmpdir(), 'rov-tela-perfil-'));
    proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--ignore-gpu-blocklist',
      ...(modo === 'hardware' ? ['--use-angle=d3d11'] : modo === 'captura' ? ['--disable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
    let erroProcesso;
    let stderr = '';
    proc.stderr.on('data', (dados) => { stderr = (stderr + dados.toString()).slice(-4000); });
    proc.on('error', (e) => { erroProcesso = e; });
    let porta, caminho;
    for (let i = 0; i < 150 && !caminho; i++) {
      if (erroProcesso) throw erroProcesso;
      if (proc.exitCode !== null) throw new Error(`Chrome encerrou: ${proc.exitCode}`);
      await dormir(100);
      try { [porta, caminho] = readFileSync(join(perfil, 'DevToolsActivePort'), 'utf8').trim().split('\n'); } catch {}
    }
    if (!caminho) throw new Error('Chrome não abriu a porta de depuração.');
    ws = new WebSocket(`ws://127.0.0.1:${porta}${caminho}`);
    await new Promise((ok, erro) => { const prazo = setTimeout(() => erro(new Error('WebSocket: tempo esgotado')), 10000); ws.onopen = () => { clearTimeout(prazo); ok(); }; ws.onerror = erro; });
    ws.onmessage = ({ data }) => {
      const msg = JSON.parse(data);
      const p = pendentes.get(msg.id);
      if (p) { clearTimeout(p.prazo); pendentes.delete(msg.id); msg.error ? p.erro(new Error(msg.error.message)) : p.ok(msg.result); }
    };
    ws.onclose = () => {
      if (!fechando) for (const p of pendentes.values()) {
        clearTimeout(p.prazo);
        const diagnostico = stderr.split('\n').filter((linha) => /GPU process exited|FATAL|Acesso negado|DevTools listening/.test(linha)).slice(-3).join('\n');
        p.erro(new Error(`CDP desconectado; Chrome exit=${proc.exitCode}; ${diagnostico || stderr.slice(-1000)}`));
      }
      pendentes.clear();
    };
    let seq = 0;
    const cdp = (method, params = {}, sessionId) => new Promise((ok, erro) => {
      const id = ++seq;
      const prazo = setTimeout(() => { pendentes.delete(id); erro(new Error(`Tempo esgotado: ${method}`)); }, 45000);
      pendentes.set(id, { ok, erro, prazo });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
    const aba = async () => {
      const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
      const chamar = (m, p) => cdp(m, p, sessionId);
      await chamar('Page.enable');
      const avaliar = async (expression) => {
        const r = await chamar('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
      };
      const esperar = async (expressao) => {
        for (let i = 0; i < 200; i++) { const r = await avaliar(expressao); if (r) return r; await dormir(100); }
        throw new Error(`Tempo esgotado: ${expressao}`);
      };
      return { cdp: chamar, avaliar, esperar,
        tamanho: (width, height) => chamar('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }),
        ir: async (url) => {
          await chamar('Page.navigate', { url: `http://127.0.0.1:${servidor.address().port}${url}` });
          await esperar(`location.pathname === ${JSON.stringify(url.split('?')[0])}`);
          await esperar('document.readyState === "complete"');
          await avaliar('document.fonts.ready.then(() => true)');
        },
        fechar: () => cdp('Target.closeTarget', { targetId }),
      };
    };
    return { aba, fechar };
  } catch (erro) { await fechar(); throw erro; }
}

export function dimensoesWebp(b) {
  const tipo = b.toString('ascii', 12, 16);
  if (tipo === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (tipo === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (tipo === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  throw new Error('WebP inválido');
}

const DESKTOP = [1440, 900, 1];
// Nome do arquivo do telão: o primeiro trecho do caminho (o mesmo cálculo de src/scripts/viagem/tela.js).
const nomeTela = (pagina) => pagina.split('/').filter(Boolean)[0] || 'inicio';

/**
 * Tudo o que se captura do build: as páginas do telão (computador, até 4096 px de altura) e as da vitrine, só até o
 * fim do recorte (notebook em computador; celular numa tela de 390 px, com a escala do roteiro). `viewport` é
 * [largura, altura, escala] da página; a largura do arquivo "1440" é largura x escala.
 */
export function listarCapturas() {
  const capturas = PAGINAS_TELA.map((url) => ({ url, nome: nomeTela(url), viewport: DESKTOP, alturaMaxima: 4096, celular: false }));
  for (const { pagina, url, viewport, recorte } of Object.values(CAPTURAS_VITRINE)) {
    if (capturas.some((c) => c.nome === pagina)) throw new Error(`Captura repetida: ${pagina}`);
    capturas.push({ url, nome: pagina, viewport: viewport ?? DESKTOP, alturaMaxima: Math.ceil((recorte[1] + recorte[3]) / (viewport?.[2] ?? 1)), celular: Boolean(viewport) });
  }
  return capturas;
}

async function capturar() {
  const conferir = process.argv.includes('--conferir');
  const destino = conferir ? mkdtempSync(join(tmpdir(), 'rov-tela-recaptura-')) : join(raiz, 'public/media/viagem');
  mkdirSync(destino, { recursive: true });
  const navegador = await abrirNavegador('captura');
  const imagens = [];
  try {
    const aba = await navegador.aba();
    for (const captura of listarCapturas()) {
      const [vw, vh, escala] = captura.viewport;
      await aba.cdp('Emulation.setDeviceMetricsOverride', { width: vw, height: vh, deviceScaleFactor: 1, mobile: captura.celular });
      await aba.ir(captura.url);
      await aba.avaliar(`(async () => {
        document.querySelectorAll('img').forEach(i => i.loading = 'eager');
        const estilo = document.createElement('style');
        estilo.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}';
        document.head.append(estilo);
        for (let y = 0; y < Math.min(4096, document.documentElement.scrollHeight); y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 80)); }
        scrollTo(0, 0);
        await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
        return true;
      })()`);
      await dormir(300);
      const altura = await aba.avaliar(`Math.min(${captura.alturaMaxima}, document.documentElement.scrollHeight)`);
      for (const largura of [1440, 720]) {
        const arquivo = `site-${captura.nome}-${largura}.webp`;
        const fator = escala * largura / 1440;
        const { data } = await aba.cdp('Page.captureScreenshot', { format: 'webp', quality: 88, captureBeyondViewport: true,
          clip: { x: 0, y: 0, width: vw, height: altura, scale: fator } });
        const dados = Buffer.from(data, 'base64');
        writeFileSync(join(destino, arquivo), dados);
        const original = readFileSync(join(raiz, 'public/media/viagem', arquivo));
        const dimensoes = dimensoesWebp(original);
        if (dimensoes[0] !== Math.round(vw * fator) || dimensoes[1] > 4096) throw new Error(`Dimensões inválidas: ${arquivo} (${dimensoes.join('x')})`);
        imagens.push({ pagina: captura.url, arquivo, dimensoes, bytes: original.length, sha256: hash(original), recaptura: join(destino, arquivo), dimensoesRecaptura: dimensoesWebp(dados), bytesRecaptura: dados.length });
      }
    }
  } finally { await navegador.fechar(); }
  console.log(JSON.stringify({ conferir, imagens, bytes: imagens.reduce((s, i) => s + i.bytes, 0) }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  capturar().catch((erro) => { console.error(erro.stack); process.exitCode = 1; });
}
