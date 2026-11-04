// Varredura de contraste AA do texto sobre o fundo real (vídeo/canvas), por posição de rolagem.
// Para cada posição: esconde todo o texto, fotografa a tela e, para cada caixa de texto visível (opacidade > 0,9),
// compara a cor do texto com o pixel de fundo mais claro (p95) atrás dela. Meta: 4,5:1 (3:1 para texto grande:
// ≥ 24 px, ou ≥ 18,66 px em negrito).
//
// Uso: node scripts/contraste.mjs [--reduzido] [--passo 450] [--ys 0,150,450] [--url http://...] [--out pasta]
// Sem --url, serve o dist/ com astro preview numa porta livre. Sai com código 1 se houver texto abaixo da meta.
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const sharp = require('sharp');

const { values: args } = parseArgs({
  options: {
    url: { type: 'string' },
    reduzido: { type: 'boolean', default: false },
    passo: { type: 'string', default: '450' },
    ys: { type: 'string' },
    out: { type: 'string' },
  },
});

const raiz = fileURLToPath(new URL('..', import.meta.url));
let servidor = null;
let url = args.url;
if (!url) {
  const porta = await new Promise((r) => {
    const s = createServer();
    s.listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => r(p));
    });
  });
  servidor = spawn('node', ['node_modules/astro/bin/astro.mjs', 'preview', '--port', String(porta), '--host', '127.0.0.1', '--ignore-lock'], { cwd: raiz, stdio: 'ignore' });
  url = `http://127.0.0.1:${porta}/`;
  for (let i = 0; i < 80; i++) {
    try {
      await fetch(url);
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
}

const lum = (r, g, b) => {
  const c = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
};

const browser = await chromium.launch();
const falhas = [];
let total = 0;
for (const [nome, vp, mobile] of [['desktop', { width: 1440, height: 900 }, false], ['mobile', { width: 390, height: 844 }, true]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, reducedMotion: args.reduzido ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const altura = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const ys = args.ys ? args.ys.split(',').map(Number) : Array.from({ length: Math.floor(altura / Number(args.passo)) + 1 }, (_, i) => i * Number(args.passo));
  for (const y of ys) {
    await page.evaluate((y) => {
      if (window.rovMotor) window.rovMotor.lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
    }, y);
    // Espera as entradas (GSAP) e o quadro do motor assentarem antes de medir.
    await page.waitForTimeout(1600);
    const caixas = await page.evaluate(() => {
      const out = [];
      // Faixa do header fixo (barra + véu que desce ~28 px): texto que passa por ali está em trânsito sob o header.
      const header = document.querySelector('[data-header]');
      const limiteTopo = header ? header.getBoundingClientRect().bottom + 28 : 0;
      const andar = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = andar.nextNode(); n; n = andar.nextNode()) {
        if (!n.textContent.trim()) continue;
        const el = n.parentElement;
        if (!el || el.closest('[aria-hidden="true"], script, style, noscript, [data-debug], .sr-only')) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility !== 'visible' || cs.display === 'none') continue;
        let op = 1;
        for (let a = el; a; a = a.parentElement) op *= Number(getComputedStyle(a).opacity);
        if (op < 0.9) continue;
        // Texto ainda invisível (cor transparente de um efeito de revelação) não conta.
        const alfaCor = Number((cs.color.match(/[\d.]+/g) ?? [])[3] ?? 1);
        if (alfaCor < 0.5) continue;
        const faixa = document.createRange();
        faixa.selectNodeContents(n);
        for (const r of faixa.getClientRects()) {
          if (r.width < 4 || r.height < 6 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue;
          if (r.top < limiteTopo && !header?.contains(el)) continue;
          const tam = parseFloat(cs.fontSize);
          const negrito = Number(cs.fontWeight) >= 700;
          // A caixa do Range é a área de conteúdo da fonte (mais alta que a linha): corta 15% em cima e embaixo, onde
          // não há glifo e onde ela invade a linha vizinha (ex.: a caixa branca do marca-texto da linha de baixo).
          // Texto escondido atrás de algo fixo (ex.: rolou para baixo do header) não está visível: não conta.
          const meioY = (r.top + r.bottom) / 2;
          const meu = (p) => p && (p === el || el.contains(p) || p.contains(el));
          const pontos = [0.2, 0.5, 0.8].map((f) => document.elementFromPoint(r.left + r.width * f, meioY));
          if (!pontos.some(meu)) continue;
          // Linha cortada pelo header (metade de cima escondida) também fica de fora.
          const cx = r.left + r.width / 2;
          if (!meu(document.elementFromPoint(cx, r.top + r.height * 0.2)) || !meu(document.elementFromPoint(cx, r.bottom - r.height * 0.2))) continue;
          const topo = r.top + r.height * 0.15;
          const base = r.bottom - r.height * 0.15;
          out.push({ x: Math.max(0, r.left), y: Math.max(0, topo), w: Math.min(r.right, innerWidth) - Math.max(0, r.left), h: Math.min(base, innerHeight) - Math.max(0, topo), cor: cs.color, grande: tam >= 24 || (tam >= 18.66 && negrito), txt: n.textContent.trim().slice(0, 40) });
        }
      }
      return out;
    });
    const estilo = await page.addStyleTag({ content: '*, *::before, *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; text-decoration-color: transparent !important; caret-color: transparent !important; }' });
    await page.waitForTimeout(120);
    const foto = await page.screenshot({ type: 'png' });
    await estilo.evaluate((n) => n.remove());
    const { data, info } = await sharp(foto).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (const c of caixas) {
      const px = [];
      for (let yy = Math.floor(c.y); yy < Math.min(info.height, c.y + c.h); yy++) {
        for (let xx = Math.floor(c.x); xx < Math.min(info.width, c.x + c.w); xx++) {
          const k = (yy * info.width + xx) * 3;
          px.push([lum(data[k], data[k + 1], data[k + 2]), data[k], data[k + 1], data[k + 2]]);
        }
      }
      if (!px.length) continue;
      px.sort((a, b) => a[0] - b[0]);
      const m = c.cor.match(/[\d.]+/g).map(Number);
      const alfa = m.length > 3 ? m[3] : 1;
      // Texto claro: o pior fundo é o mais claro (p95). Texto escuro ou laranja: o mais escuro (p10; o p5 pegava os
      // cantos arredondados da caixa do marca-texto e dos balões).
      const claro = lum(m[0], m[1], m[2]) > 0.5;
      const ref = px[Math.floor(px.length * (claro ? 0.95 : 0.1))];
      const comp = [0, 1, 2].map((j) => alfa * m[j] + (1 - alfa) * ref[j + 1]);
      const lt = lum(comp[0], comp[1], comp[2]);
      const lb = ref[0];
      const cr = (Math.max(lt, lb) + 0.05) / (Math.min(lt, lb) + 0.05);
      const meta = c.grande ? 3 : 4.5;
      total++;
      if (cr < meta) falhas.push({ tela: nome, y, txt: c.txt, cr: Number(cr.toFixed(2)), meta });
    }
  }
  await ctx.close();
}
await browser.close();
servidor?.kill();

const resumo = `Contraste${args.reduzido ? ' (movimento reduzido)' : ''}: ${total} caixas de texto medidas, ${falhas.length} abaixo da meta.`;
console.log(resumo);
const porTexto = new Map();
for (const f of falhas) {
  const k = `${f.tela} · ${f.txt}`;
  const atual = porTexto.get(k);
  if (!atual || f.cr < atual.cr) porTexto.set(k, f);
}
for (const f of [...porTexto.values()].sort((a, b) => a.cr - b.cr)) console.log(`  ${f.cr.toFixed(2)} < ${f.meta}  ${f.tela} y=${f.y}  "${f.txt}"`);
if (args.out) {
  await mkdir(args.out, { recursive: true });
  await writeFile(`${args.out}/contraste${args.reduzido ? '-reduzido' : ''}.json`, JSON.stringify({ total, falhas }, null, 2));
}
process.exitCode = falhas.length ? 1 : 0;
