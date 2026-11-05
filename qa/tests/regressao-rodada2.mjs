import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { suite, check, localOnly, ready, scrollToY, outDir, screenshotPath } from './helpers.mjs';

const sharp = createRequire(import.meta.url)('sharp');
const widths = process.env.QA_WIDTHS ? process.env.QA_WIDTHS.split(',').map(Number) : [390, 768, 1440];
const groups = (process.env.QA_REGRESSIONS || 'B1,B2,B3').split(',');
const samples = Number(process.env.QA_CONTRAST_SAMPLES || 12);
const luminance = rgb => rgb.map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);

// Mede as linhas reais, mantendo o véu, a tarja e o fundo do botão. Usa os
// percentis 5 e 95; o resultado é amostral, não certificação de todos os frames.
async function contrast(page, name, count) {
  const measurements = [];
  const boxes = await page.evaluate(() => {
    const result = [];
    for (const selector of ['.hero__titulo', '.hero__sub', '.hero__botoes .botao--contorno']) {
      const root = document.querySelector(selector);
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent.trim()) continue;
        const style = getComputedStyle(node.parentElement);
        const range = document.createRange(); range.selectNodeContents(node);
        const size = parseFloat(style.fontSize);
        for (const r of range.getClientRects()) {
          if (r.width < 2 || r.height < 2) continue;
          result.push({ selector, text: node.textContent.trim(), color: style.color.match(/[\d.]+/g).map(Number),
            goal: size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5,
            x: r.x, y: r.y + r.height * 0.2, w: r.width, h: r.height * 0.6 });
        }
      }
    }
    return result;
  });
  check.ok(boxes.some(b => b.text.includes('primeiro')));
  check.ok(boxes.some(b => b.selector === '.hero__sub'));
  check.ok(boxes.some(b => b.selector.includes('contorno')));
  for (let sample = 0; sample < count; sample++) {
    await page.waitForTimeout(800);
    const style = await page.addStyleTag({ content: '.hero__texto, .hero__texto * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; }' });
    let png;
    try {
      // Aguarda a pintura após alternar a folha temporária entre as amostras;
      // sem isso o Chromium pode capturar o frame anterior, ainda com glifos.
      await page.waitForTimeout(150);
      const hidden = await page.locator('.hero__sub').evaluate(el => getComputedStyle(el).webkitTextFillColor);
      check.equal(hidden, 'rgba(0, 0, 0, 0)', 'instrumentação não ocultou os glifos');
      png = await page.screenshot({ path: screenshotPath(`${name}-fundo-${sample}`) });
    }
    finally { await style.evaluate(el => el.remove()); }
    const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (const b of boxes) {
      check.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= info.width + 1 && b.y + b.h <= info.height + 1, `linha fora da tela: ${b.text}`);
      const pixels = [];
      for (let y = Math.max(0, Math.ceil(b.y)); y < Math.min(info.height, b.y + b.h); y++) {
        for (let x = Math.max(0, Math.ceil(b.x)); x < Math.min(info.width, b.x + b.w); x++) {
          const k = (y * info.width + x) * info.channels;
          const rgb = [data[k], data[k + 1], data[k + 2]];
          pixels.push({ rgb, luminance: luminance(rgb) });
        }
      }
      pixels.sort((a, b) => a.luminance - b.luminance);
      check.ok(pixels.length, `sem pixels: ${b.text}`);
      const ratios = [0.05, 0.95].map(p => {
        const background = pixels[Math.floor((pixels.length - 1) * p)].rgb;
        const alpha = b.color[3] ?? 1;
        const foreground = background.map((v, i) => alpha * b.color[i] + (1 - alpha) * v);
        const a = luminance(foreground), z = luminance(background);
        return (Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05);
      });
      measurements.push({ sample, text: b.text, selector: b.selector, goal: b.goal, ratio: Math.min(...ratios) });
    }
  }
  await writeFile(join(outDir, `${name}-medidas.json`), JSON.stringify(measurements, null, 2));
  await page.screenshot({ path: screenshotPath(name) });
  const violations = measurements.filter(m => m.ratio < m.goal);
  check.deepEqual(violations, [], 'contraste abaixo de AA: ' + JSON.stringify(violations));
  return { samples: count, minimum: Math.min(...measurements.map(m => m.ratio)), measurements };
}

async function sectionState(page, id) {
  return page.evaluate(id => {
    const root = document.getElementById(id);
    const scene = root.closest('.cena--ativa') || root.querySelector('.cena--ativa');
    const mobileScene = root.querySelector('.cena--mobile-topo');
    const scope = scene || mobileScene || root;
    // Só exigir o estado final de cards nas cenas presas. Em fluxo normal,
    // cards perto da borda inferior ainda podem aguardar o gatilho de entrada.
    const selector = scene || mobileScene
      ? 'h1,h2,h3,p,li,a.botao,input,button,.palavra,.destaque-laranja,.manuscrita'
      : 'h2,h2 .palavra,h2 .destaque-laranja,h2 .manuscrita';
    const items = [...scope.querySelectorAll(selector)].filter(el => !el.closest('[aria-hidden="true"],noscript'));
    const opacity = el => {
      let alpha = 1;
      for (let parent = el; parent; parent = parent.parentElement) alpha *= Number(getComputedStyle(parent).opacity);
      return alpha;
    };
    const visible = items.filter(el => {
      const r = el.getBoundingClientRect();
      return r.width && r.height && r.bottom > 80 && r.top < innerHeight;
    });
    // Plano v11 2f: a âncora nunca pousa dentro de uma faixa de transição e o título fica abaixo do cabeçalho.
    const titulo = root.querySelector('h2');
    const headerH = document.querySelector('[data-header]')?.getBoundingClientRect().bottom || 0;
    const estado = window.rovMotor?.estado();
    return { id, y: scrollY, activeScene: Boolean(scene), mobileScene: Boolean(mobileScene),
      transicao: estado?.transicao ? { sentido: estado.transicao.sentido, progresso: estado.transicao.progresso } : null,
      headerH, tituloTop: titulo ? titulo.getBoundingClientRect().top : null,
      expectedY: scene ? scene.getBoundingClientRect().top + scrollY + scene.offsetHeight - innerHeight : null,
      visible: visible.length,
      hidden: visible.filter(el => opacity(el) < 0.95 || getComputedStyle(el).visibility !== 'visible')
        .map(el => ({ text: el.textContent.trim().slice(0, 80), opacity: opacity(el) })),
      scrollWidth: document.documentElement.scrollWidth, width: innerWidth };
  }, id);
}

await suite('regressao-rodada2', async ({ browser, test }) => {
  for (const width of widths) {
    if (groups.includes('B1')) for (const motion of ['no-preference', 'reduce']) {
      const context = await browser.newContext({ viewport: { width, height: width === 1440 ? 900 : 844 }, reducedMotion: motion });
      await localOnly(context);
      const page = await context.newPage();
      await test(`B1 ${width} ${motion}: contraste do título, subtítulo e botão secundário`, async () => {
        await ready(page);
        return contrast(page, `B1-${width}-${motion}`, motion === 'reduce' ? 2 : samples);
      });
      await context.close();
    }
    if (groups.includes('B2')) for (const id of ['problema', 'a-rov', 'como-funciona', 'solucoes', 'por-que', 'pra-quem', 'contato']) {
      // Contexto novo evita restauração de scroll/history interferir no teste da URL direta.
      const context = await browser.newContext({ viewport: { width, height: width === 1440 ? 900 : 844 } });
      await localOnly(context);
      const page = await context.newPage();
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await test(`B2 ${width}: abrir /#${id} revela o conteúdo`, async () => {
        await ready(page, `/#${id}`); await page.waitForTimeout(1200);
        const state = await sectionState(page, id);
        await page.screenshot({ path: screenshotPath(`B2-${width}-${id}`) });
        check.ok(state.visible > 0, 'nenhum conteúdo da seção está na viewport');
        check.deepEqual(state.hidden, [], 'conteúdo ainda oculto no destino');
        check.equal(state.transicao, null, 'a âncora pousou dentro de uma faixa de transição');
        if (state.tituloTop !== null) check.ok(state.tituloTop >= state.headerH - 1, `título em top=${state.tituloTop.toFixed(0)} atrás do cabeçalho (${state.headerH.toFixed(0)})`);
        if (state.activeScene) check.ok(Math.abs(state.y - state.expectedY) < 5, 'não pousou no fim da cena');
        check.ok(state.scrollWidth <= width + 1); check.deepEqual(errors, []);
        return state;
      });
      await context.close();
    }
    if (groups.includes('B3')) for (const y of [1300, 6000, 12000]) {
      const context = await browser.newContext({ viewport: { width, height: width === 1440 ? 900 : 844 } });
      await localOnly(context);
      const page = await context.newPage();
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await test(`B3 ${width} y=${y}: reduzir movimento restaura hero e seções`, async () => {
        await ready(page); await scrollToY(page, y);
        await page.emulateMedia({ reducedMotion: 'reduce' }); await page.waitForTimeout(1000);
        await scrollToY(page, 0);
        const state = await page.evaluate(() => {
          const elements = [...document.querySelectorAll('main h1,main h2,main h3,main p,main li,main a,main button')]
            .filter(el => !el.closest('[aria-hidden="true"],noscript') && el.getClientRects().length);
          const hidden = elements.filter(el => {
            for (let node = el; node; node = node.parentElement) {
              const s = getComputedStyle(node);
              if (Number(s.opacity) < 0.95 || s.visibility === 'hidden') return true;
            }
            return false;
          }).map(el => el.textContent.trim().slice(0, 80));
          return { motor: document.documentElement.classList.contains('motor-ativo'),
            scenes: document.querySelectorAll('.cena--ativa,.cena--mobile-topo').length,
            splitWords: document.querySelectorAll('span.palavra').length,
            // Fase 2: zona vazia do hero oculta e `.zona--trecho` colapsada (vale 0 elementos no build de F0).
            zonasVisiveis: [...document.querySelectorAll('.zona:not(.zona--trecho)')].filter(z => z.checkVisibility()).length,
            zonasAbertas: [...document.querySelectorAll('.zona--trecho')].filter(z => z.offsetHeight > 0 && (getComputedStyle(z).minHeight !== '0px' || getComputedStyle(z).paddingTop !== '0px')).length,
            hero: ['.hero__texto', '.hero__scroll'].map(selector => {
              const el = document.querySelector(selector), cs = getComputedStyle(el);
              return { selector, opacity: cs.opacity, visibility: cs.visibility };
            }), checked: elements.length, hidden };
        });
        await page.screenshot({ path: screenshotPath(`B3-${width}-${y}`) });
        check.equal(state.motor, false); check.equal(state.scenes, 0); check.equal(state.splitWords, 0);
        check.equal(state.zonasVisiveis, 0); check.equal(state.zonasAbertas, 0);
        for (const item of state.hero) { check.equal(item.opacity, '1'); check.equal(item.visibility, 'visible'); }
        check.ok(state.checked > 100); check.deepEqual(state.hidden, []); check.deepEqual(errors, []);
        return state;
      });
      await context.close();
    }
  }
});
