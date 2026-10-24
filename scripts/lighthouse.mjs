#!/usr/bin/env node
// Auxiliar opcional: Lighthouse mobile em Chrome headless com perfil temporário
// (chrome-launcher cria um user-data-dir descartável; nunca usa o perfil do usuário).
// Pré-requisito: "npm run build" e "npm run preview" rodando (padrão http://localhost:4321).
// Uso: npm run lighthouse [-- --base http://localhost:4321 --pasta subpasta /caminho/ /outro/]
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
let base = 'http://localhost:4321';
let pasta = '';
const caminhos = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--base') base = args[++i];
  else if (args[i] === '--pasta') pasta = args[++i];
  else caminhos.push(args[i]);
}
if (!caminhos.length) caminhos.push('/', '/solucoes/agente-de-ia/');

const saida = join(raiz, 'verificacao', 'lighthouse', pasta);
mkdirSync(saida, { recursive: true });

const chromes = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const chrome = chromes.find((c) => existsSync(c));

const resultados = [];
for (const caminho of caminhos) {
  const nome = caminho === '/' ? 'home' : caminho.replace(/^\/|\/$/g, '').replace(/\//g, '_');
  const url = new URL(caminho, base).href;
  console.log(`Lighthouse mobile: ${url}`);
  const r = spawnSync(
    'npx',
    [
      '--yes',
      'lighthouse@13.5.0',
      url,
      '--form-factor=mobile',
      '--only-categories=performance,accessibility,best-practices,seo',
      '--chrome-flags=--headless=new --no-first-run --no-default-browser-check',
      '--output=json',
      '--output=html',
      `--output-path=${join(saida, nome)}`,
      '--quiet',
    ],
    { stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, ...(chrome ? { CHROME_PATH: chrome } : {}) } },
  );
  if (r.status !== 0) {
    console.error(`Falhou: ${url}`);
    process.exitCode = 1;
    continue;
  }
  const json = JSON.parse(readFileSync(join(saida, `${nome}.report.json`), 'utf8'));
  const nota = (c) => Math.round((json.categories[c]?.score ?? 0) * 100);
  const a = json.audits;
  resultados.push({
    pagina: caminho,
    performance: nota('performance'),
    acessibilidade: nota('accessibility'),
    boasPraticas: nota('best-practices'),
    seo: nota('seo'),
    LCP: a['largest-contentful-paint']?.displayValue,
    CLS: a['cumulative-layout-shift']?.displayValue,
    TBT: a['total-blocking-time']?.displayValue,
    peso: a['total-byte-weight']?.displayValue,
  });
}
console.table(resultados);
