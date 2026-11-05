import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

export const { chromium } = createRequire(import.meta.url)('playwright');
export const baseURL = (process.env.BASE_URL || 'http://localhost:4100').replace(/\/$/, '');
export const outDir = process.env.QA_OUT || '/tmp/banca-testador/novos';
export const check = assert;

export async function suite(name, fn) {
  await mkdir(outDir, { recursive: true });
  const results = [];
  const test = async (title, run) => {
    const start = Date.now();
    try {
      const evidence = await run();
      results.push({ title, ok: true, ms: Date.now() - start, evidence });
      console.log(`OK ${name}: ${title}`);
    } catch (error) {
      results.push({ title, ok: false, ms: Date.now() - start, error: error.message });
      console.error(`FALHOU ${name}: ${title}: ${error.message}`);
    }
  };
  const browser = await chromium.launch();
  try { await fn({ browser, test }); }
  catch (error) { await test('execução da suíte', () => { throw error; }); }
  finally { await browser.close(); }
  await writeFile(join(outDir, `${name}.json`), JSON.stringify({ baseURL, date: new Date().toISOString(), results }, null, 2));
  const failed = results.filter(r => !r.ok).length;
  console.log(`${name}: ${results.length - failed}/${results.length} passaram`);
  if (failed) process.exitCode = 1;
}

// Nenhuma navegação externa é enviada à rede, incluindo submissões de contato.
export async function localOnly(context, onExternal = () => {}) {
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin === new URL(baseURL).origin) return route.continue();
    onExternal(route.request());
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Destino interceptado pelo QA</title>' });
  });
}

export async function ready(page, path = '/') {
  await page.goto(`${baseURL}${path}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1600);
}

export async function scrollToY(page, y) {
  await page.evaluate(y => {
    if (window.rovMotor?.lenis) window.rovMotor.lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  }, y);
  await page.waitForTimeout(850);
}

export async function goToSection(page, id) {
  await page.evaluate(id => {
    const target = document.getElementById(id);
    if (window.rovMotor) window.rovMotor.irPara(target);
    else target.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, id);
  await page.waitForTimeout(1600);
}

export function screenshotPath(name) { return join(outDir, `${name}.png`); }
