// Renderizador HTML -> PNG com o Chrome do sistema (puppeteer-core), fontes da marca auto-hospedadas.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '../..');
const fs_ = (p) => pathToFileURL(path.join(here, 'node_modules/@fontsource', p)).href;

export const C = { amber: '#D9952B', graphite: '#17140F', off: '#F6F1E7', amberDark: '#8F5A12', muted: '#CFC5B3', line: '#3A3226', g2: '#211C15' };

export const FONTS_CSS = `
@font-face{font-family:Fraunces;font-weight:400;font-style:normal;src:url(${fs_('fraunces/files/fraunces-latin-400-normal.woff2')}) format('woff2')}
@font-face{font-family:Fraunces;font-weight:500;font-style:normal;src:url(${fs_('fraunces/files/fraunces-latin-500-normal.woff2')}) format('woff2')}
@font-face{font-family:Fraunces;font-weight:600;font-style:normal;src:url(${fs_('fraunces/files/fraunces-latin-600-normal.woff2')}) format('woff2')}
@font-face{font-family:Fraunces;font-weight:400;font-style:italic;src:url(${fs_('fraunces/files/fraunces-latin-400-italic.woff2')}) format('woff2')}
@font-face{font-family:'Instrument Sans';font-weight:400;src:url(${fs_('instrument-sans/files/instrument-sans-latin-400-normal.woff2')}) format('woff2')}
@font-face{font-family:'Instrument Sans';font-weight:500;src:url(${fs_('instrument-sans/files/instrument-sans-latin-500-normal.woff2')}) format('woff2')}
@font-face{font-family:'Instrument Sans';font-weight:600;src:url(${fs_('instrument-sans/files/instrument-sans-latin-600-normal.woff2')}) format('woff2')}
*{margin:0;padding:0;box-sizing:border-box}
html,body{-webkit-font-smoothing:antialiased;text-rendering:geometricPrecision}
`;

export function logoSVG(color = C.off, h = 40) {
  const svg = fs.readFileSync(path.join(ROOT, 'public/media/brand/rov-logo-on-dark.svg'), 'utf8');
  return svg.replace(/#F6F1E7/g, color).replace('<svg ', `<svg height="${h}" `);
}
export function archSVG(w, h, fill = C.amber) {
  const r = w / 2;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="M0 ${h}V${r}A${r} ${r} 0 0 1 ${w} ${r}V${h}Z" fill="${fill}"/></svg>`;
}

let browser;
export async function abrir() {
  if (browser) return browser;
  const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((p) => fs.existsSync(p));
  browser = await puppeteer.launch({
    executablePath: exe,
    headless: true,
    userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'rov-chrome-')),
    args: ['--allow-file-access-from-files', '--disable-gpu', '--hide-scrollbars', '--font-render-hinting=none'],
  });
  return browser;
}
export async function fechar() { if (browser) await browser.close(); browser = null; }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rov-html-'));
let k = 0;
// Renderiza `body` (HTML) num quadro w x h. transparent=true gera PNG com alfa.
export async function render({ w, h, body, css = '', out, transparent = false, type }) {
  const b = await abrir();
  const page = await b.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${FONTS_CSS}html,body{width:${w}px;height:${h}px;overflow:hidden;${transparent ? 'background:transparent' : ''}}${css}</style></head><body>${body}</body></html>`;
  const file = path.join(tmp, `p${k++}.html`);
  fs.writeFileSync(file, html);
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const t = type || (out.endsWith('.jpg') ? 'jpeg' : 'png');
  await page.screenshot({ path: out, type: t, quality: t === 'jpeg' ? 88 : undefined, omitBackground: transparent, clip: { x: 0, y: 0, width: w, height: h } });
  await page.close();
  return out;
}
