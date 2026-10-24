// Gera todos os arquivos de marca da ROV a partir de código (sem gerador de imagem).
// Wordmark: Fraunces 600 (OFL) convertida em contornos vetoriais com opentype.js.
// Símbolo: arco âmbar = porta iluminada ("luz acesa").
// Uso: node build-brand.mjs
import opentype from 'opentype.js';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, '../../public/media/brand');
fs.mkdirSync(OUT, { recursive: true });

const C = { amber: '#D9952B', graphite: '#17140F', off: '#F6F1E7', amberDark: '#8F5A12' };

function loadFont(file) {
  const buf = fs.readFileSync(path.join(here, 'node_modules/@fontsource', file));
  return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
}
const fraunces = loadFont('fraunces/files/fraunces-latin-600-normal.woff');

const r2 = (n) => Math.round(n * 100) / 100;

// Arco (porta): base em (x, yBase), largura w, altura h, topo semicircular.
function archPath(x, yBase, w, h) {
  const r = w / 2;
  const yStart = yBase - h + r; // onde começa o semicírculo
  return `M${r2(x)} ${r2(yBase)}V${r2(yStart)}A${r2(r)} ${r2(r)} 0 0 1 ${r2(x + w)} ${r2(yStart)}V${r2(yBase)}Z`;
}

// Wordmark "ROV" em contornos, com tracking; retorna d e largura.
function wordmark(x, baseline, capHeight, trackingEm = 0.07) {
  const size = capHeight / (fraunces.tables.os2.sCapHeight / fraunces.unitsPerEm);
  let cx = x;
  const parts = [];
  const glyphs = fraunces.stringToGlyphs('ROV');
  glyphs.forEach((g, i) => {
    const p = g.getPath(cx, baseline, size);
    parts.push(p.toPathData(2));
    let adv = (g.advanceWidth / fraunces.unitsPerEm) * size;
    if (i < glyphs.length - 1) adv += fraunces.getKerningValue(g, glyphs[i + 1]) / fraunces.unitsPerEm * size;
    cx += adv + trackingEm * size;
  });
  // largura visual real
  const full = new opentype.Path();
  const tmp = parts.join(' ');
  return { d: tmp, size };
}

function visualBBox(d) {
  // bbox aproximado a partir dos números do path (suficiente para centralizar)
  const nums = d.match(/-?\d+(\.\d+)?/g).map(Number);
  let xs = [], ys = [];
  // toPathData usa comandos absolutos M/L/C/Q/Z com pares x y
  const tokens = d.match(/[MLCQZ]|-?\d+(?:\.\d+)?/g);
  let cmd = '';
  let coords = [];
  for (const t of tokens) {
    if (/[MLCQZ]/.test(t)) { cmd = t; continue; }
    coords.push(Number(t));
  }
  for (let i = 0; i + 1 < coords.length; i += 2) { xs.push(coords[i]); ys.push(coords[i + 1]); }
  return { x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys), y2: Math.max(...ys) };
}

// ---------- Lockup 132x40 (mesma proporção do logo provisório) ----------
const VBW = 132, VBH = 40;
const baseline = 35, cap = 27.5;
const archW = 20, archH = 31;
const archX = 4;
const wm = wordmark(0, baseline, cap);
const bb = visualBBox(wm.d);
const gap = 10;
const wmShift = archX + archW + gap - bb.x1;
const wmD = wordmark(wmShift, baseline, cap).d;
const bb2 = visualBBox(wmD);
const archD = archPath(archX, baseline, archW, archH);

function lockupSVG(textColor) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VBW} ${VBH}" role="img" aria-label="ROV"><title>ROV</title><path d="${archD}" fill="${C.amber}"/><path d="${wmD}" fill="${textColor}"/></svg>\n`;
}

// ---------- Símbolo 40x40 ----------
const symArch = archPath(10.5, 36, 19, 32);
const symbolSVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" role="img" aria-label="ROV"><title>ROV</title><path d="${symArch}" fill="${C.amber}"/></svg>\n`;

// ---------- Ícone de app/favicon: porta iluminada sobre fachada grafite ----------
function iconSVG({ size = 64, rounded = true, archScale = 1 }) {
  // grade de 64; arco ocupa ~ 50% da altura, centrado opticamente
  const w = 24 * archScale, h = 36 * archScale;
  const x = 32 - w / 2, base = 32 + h / 2 + 1;
  const rx = rounded ? 14 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}"><rect width="64" height="64" rx="${rx}" fill="${C.graphite}"/><path d="${archPath(x, base, w, h)}" fill="${C.amber}"/></svg>\n`;
}
// favicon em 16px: arco maior para leitura
const faviconSVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${C.graphite}"/><path d="${archPath(19, 54, 26, 42)}" fill="${C.amber}"/></svg>\n`;

const write = (name, data) => { fs.writeFileSync(path.join(OUT, name), data); console.log('ok', name); };

write('rov-logo-on-light.svg', lockupSVG(C.graphite));
write('rov-logo-on-dark.svg', lockupSVG(C.off));
write('rov-symbol.svg', symbolSVG);
write('favicon.svg', faviconSVG);

async function png(svg, name, w, h, density) {
  await sharp(Buffer.from(svg), { density: density || 72 * 12 })
    .resize(w, h, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT, name));
  console.log('ok', name, `${w}x${h}`);
}

await png(lockupSVG(C.graphite), 'rov-logo-on-light.png', 1320, 400);
await png(lockupSVG(C.off), 'rov-logo-on-dark.png', 1320, 400);
await png(symbolSVG, 'rov-symbol-512.png', 512, 512);
await png(faviconSVG, 'favicon-32.png', 32, 32);
// apple-touch: sem cantos (o iOS arredonda)
await png(iconSVG({ rounded: false, archScale: 1 }), 'apple-touch-icon.png', 180, 180);
// icon-192/512: área segura de máscara (arco dentro dos 80% centrais)
await png(iconSVG({ rounded: false, archScale: 1 }), 'icon-192.png', 192, 192);
await png(iconSVG({ rounded: false, archScale: 1 }), 'icon-512.png', 512, 512);

console.log('wordmark bbox', JSON.stringify(bb2), 'arch', archX, archX + archW);
