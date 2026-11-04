// Verificação visual da ROV: screenshots por seção + coleta de erros.
// Uso: node scripts/qa.mjs --out qa/screenshots/volta-01 [--url ...] [--no-serve] [--sections a,b]
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createServer } from 'node:net';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const raiz = fileURLToPath(new URL('..', import.meta.url));
// Porta livre escolhida pelo sistema (vários QAs podem rodar em paralelo em worktrees diferentes).
const PORTA = await new Promise((resolver, rejeitar) => {
  const srv = createServer();
  srv.once('error', rejeitar);
  srv.listen(0, '127.0.0.1', () => {
    const endereco = srv.address();
    srv.close(() => resolver(String(typeof endereco === 'object' && endereco ? endereco.port : 4329)));
  });
});

const { values: args } = parseArgs({
  options: {
    out: { type: 'string' },
    url: { type: 'string', default: `http://127.0.0.1:${PORTA}` },
    'no-serve': { type: 'boolean', default: false },
    sections: { type: 'string' },
  },
});
if (!args.out) {
  console.error('Erro: informe --out <pasta de saída>.');
  process.exit(2);
}

const baseUrl = args.url.replace(/\/$/, '');
const filtro = args.sections?.split(',').map((s) => s.trim()).filter(Boolean);
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
};

// Resposta 200 com o HTML da ROV (evita confundir com outro serviço na porta).
async function siteRespondendo() {
  try {
    const r = await fetch(baseUrl, { signal: AbortSignal.timeout(2000) });
    return r.status === 200 && (await r.text()).includes('<html lang="pt-BR"');
  } catch {
    return false;
  }
}

// Sobe o `astro preview` local (grupo próprio de processos) e espera ficar pronto (até 30 s).
let servidor = null;
async function subirServidor() {
  if (!existsSync(join(raiz, 'dist'))) {
    console.error('Erro: pasta dist/ não existe. Rode `npm run build` antes.');
    process.exit(2);
  }
  const ocupada = await fetch(baseUrl, { signal: AbortSignal.timeout(2000) }).then(() => true, () => false);
  if (ocupada) throw new Error(`porta ${PORTA} ocupada: já existe algo respondendo em ${baseUrl}.`);

  let falha = null;
  servidor = spawn(
    process.execPath,
    [join(raiz, 'node_modules/astro/bin/astro.mjs'), 'preview', '--port', PORTA, '--host', '127.0.0.1', '--ignore-lock'],
    { cwd: raiz, stdio: 'ignore', detached: true },
  );
  servidor.on('error', (e) => { falha = `falha ao iniciar o preview: ${e.message}`; });
  servidor.on('exit', (cod, sig) => { falha ??= `o preview encerrou antes de ficar pronto (${sig ?? cod}).`; });

  const fim = Date.now() + 30000;
  while (Date.now() < fim) {
    if (falha) throw new Error(falha);
    if (await siteRespondendo()) return;
    await pausa(300);
  }
  throw new Error('o preview não ficou pronto em 30 s.');
}

// Derruba o grupo inteiro; espera o exit por até 5 s e então força SIGKILL.
async function pararServidor() {
  const s = servidor;
  servidor = null;
  if (!s || s.exitCode !== null || s.signalCode) return;
  const saiu = new Promise((r) => s.once('exit', () => r(true)));
  try { process.kill(-s.pid, 'SIGTERM'); } catch {}
  if (!(await Promise.race([saiu, pausa(5000).then(() => false)]))) {
    try { process.kill(-s.pid, 'SIGKILL'); } catch {}
  }
}
for (const sinal of ['SIGINT', 'SIGTERM']) {
  process.on(sinal, async () => { await pararServidor(); process.exit(130); });
}

// Rolagem de ponta a ponta em passos de 60% da viewport, conferindo a posição real.
async function rolarTudo(page, erro) {
  const passo = Math.round(page.viewportSize().height * 0.6);
  const estado = () => page.evaluate(() => ({
    y: window.scrollY, h: window.innerHeight, total: document.documentElement.scrollHeight,
  }));
  await page.evaluate(() => window.scrollTo(0, 0));
  if ((await estado()).y !== 0) erro('não conseguiu voltar ao topo antes da rolagem');
  for (let i = 0; i < 400; i++) {
    const e = await estado();
    if (e.y + e.h >= e.total - 2) break;
    await page.evaluate((d) => window.scrollBy(0, d), passo);
    await pausa(120);
  }
  for (let i = 0; i < 400 && (await estado()).y > 0; i++) {
    await page.evaluate((d) => window.scrollBy(0, -d), passo);
    await pausa(120);
  }
  if ((await estado()).y !== 0) erro('rolagem de volta não chegou ao topo');
}

const relatorio = {
  url: baseUrl,
  data: new Date().toISOString(),
  viewports: Object.keys(VIEWPORTS),
  screenshots: [],
  errosConsole: [],
  avisosConsole: [],
  errosPagina: [],
  respostasComErro: [],
  requisicoesFalhas: [],
};

let browser;
try {
  if (!args['no-serve']) await subirServidor();
  browser = await chromium.launch();

  for (const [nome, opcoes] of Object.entries(VIEWPORTS)) {
    const dir = join(args.out, nome);
    await mkdir(dir, { recursive: true });
    const ctx = await browser.newContext(opcoes);
    const page = await ctx.newPage();
    const marca = (t) => `[${nome}] ${t}`;

    page.on('console', (m) => {
      if (m.type() === 'error') relatorio.errosConsole.push(marca(m.text()));
      if (m.type() === 'warning') relatorio.avisosConsole.push(marca(m.text()));
    });
    page.on('pageerror', (e) => relatorio.errosPagina.push(marca(e.message)));
    page.on('response', (r) => {
      if (r.status() >= 400) relatorio.respostasComErro.push({ viewport: nome, url: r.url(), status: r.status() });
    });
    page.on('requestfailed', (r) => {
      const motivo = r.failure()?.errorText ?? '';
      // Cancelamento proposital: o motor aborta o download dos quadros de um trecho que saiu do cache.
      if (motivo.includes('ERR_ABORTED') && r.url().includes('/frames/')) {
        relatorio.cancelamentos = (relatorio.cancelamentos ?? 0) + 1;
        return;
      }
      relatorio.requisicoesFalhas.push({ viewport: nome, url: r.url(), motivo });
    });

    await page.goto(`${baseUrl}/?debug=1`);
    await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
    await pausa(500);

    const tirar = async (arquivo, opts) => {
      const caminho = join(dir, arquivo);
      await page.screenshot({ path: caminho, ...opts });
      relatorio.screenshots.push(caminho);
    };

    await tirar('00-pagina-inteira.png', { fullPage: true });

    // Uma screenshot de viewport por seção, na ordem do DOM.
    const secoes = await page.$$eval('[data-section]', (els) => els.map((e) => e.dataset.section));
    for (const f of filtro ?? []) {
      if (!secoes.includes(f)) relatorio.errosPagina.push(marca(`seção pedida não existe: ${f}`));
    }
    let n = 0;
    for (const [i, nomeSecao] of secoes.entries()) {
      if (filtro && !filtro.includes(nomeSecao)) continue;
      await page.evaluate((idx) => {
        document.querySelectorAll('[data-section]')[idx].scrollIntoView({ block: 'start' });
      }, i);
      await pausa(700);
      await tirar(`${String(++n).padStart(2, '0')}-${nomeSecao}.png`);
    }

    await rolarTudo(page, (t) => relatorio.errosPagina.push(marca(t)));
    await ctx.close();
  }
} catch (e) {
  relatorio.errosPagina.push(`qa: ${e.message}`);
} finally {
  try { await browser?.close(); } catch (e) { relatorio.errosPagina.push(`qa: falha ao fechar o browser: ${e.message}`); }
  try { await pararServidor(); } catch (e) { relatorio.errosPagina.push(`qa: falha ao derrubar o servidor: ${e.message}`); }
  relatorio.ok = !relatorio.errosConsole.length && !relatorio.errosPagina.length
    && !relatorio.respostasComErro.length && !relatorio.requisicoesFalhas.length;
  try {
    await mkdir(args.out, { recursive: true });
    await writeFile(join(args.out, 'relatorio.json'), JSON.stringify(relatorio, null, 2));
  } catch (e) {
    console.error(`Erro ao gravar relatorio.json: ${e.message}`);
    relatorio.ok = false;
  }
}

console.log(`QA: ${relatorio.screenshots.length} screenshots em ${args.out}`);
console.log(`Erros de console: ${relatorio.errosConsole.length} | erros de página: ${relatorio.errosPagina.length} | respostas >= 400: ${relatorio.respostasComErro.length} | requisições falhas: ${relatorio.requisicoesFalhas.length} | avisos: ${relatorio.avisosConsole.length}`);
for (const e of relatorio.errosPagina) console.log(`  - ${e}`);
console.log(relatorio.ok ? 'Resultado: OK' : 'Resultado: FALHOU');
process.exit(relatorio.ok ? 0 : 1);
