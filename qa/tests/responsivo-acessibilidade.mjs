import { suite, baseURL, check, localOnly, ready, scrollToY, screenshotPath } from './helpers.mjs';

// Geometria de conteúdo visível; decoração, animações ainda transparentes e elementos
// fora da viewport não contam como cortes. Textos sobre o header durante o scroll
// são trânsito normal e não entram na comparação de sobreposição.
async function geometry(page, selector) {
  return page.evaluate(selector => {
    const root = document.querySelector(selector);
    const headerBottom = document.querySelector('[data-header]')?.getBoundingClientRect().bottom || 0;
    const label = el => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${el.classList.length ? '.' + [...el.classList].join('.') : ''}`;
    const visible = el => {
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
      let opacity = 1;
      for (let a = el; a; a = a.parentElement) opacity *= Number(getComputedStyle(a).opacity);
      return opacity > 0.9 && !el.closest('[aria-hidden="true"], .sr-only');
    };
    const horizontal = [], clipped = [], overlaps = [], boxes = [];
    for (const el of root.querySelectorAll('h1,h2,h3,p,button,input,label,summary,a.botao')) {
      if (!visible(el) || (!el.textContent.trim() && !el.matches('input'))) continue;
      const r = el.getBoundingClientRect();
      if (r.bottom <= headerBottom || r.top >= innerHeight || !r.width || !r.height) continue;
      const box = { selector: label(el), text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 80), x: r.x, y: r.y, w: r.width, h: r.height };
      if (r.left < -1 || r.right > innerWidth + 1) horizontal.push(box);
      for (let parent = el.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
        const cs = getComputedStyle(parent); const pr = parent.getBoundingClientRect();
        if (['hidden', 'clip'].includes(cs.overflowX) && (r.left < pr.left - 2 || r.right > pr.right + 2)) clipped.push({ ...box, by: label(parent), axis: 'x' });
        if (['hidden', 'clip'].includes(cs.overflowY) && (r.top < pr.top - 2 || r.bottom > pr.bottom + 2)) clipped.push({ ...box, by: label(parent), axis: 'y' });
      }
      if (r.top >= headerBottom + 4 && r.bottom <= innerHeight) boxes.push({ el, r, box });
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 3 && h > 3) overlaps.push({ a: a.box, b: b.box, w, h });
    }
    return { y: scrollY, viewport: innerWidth, scrollWidth: document.documentElement.scrollWidth, horizontal, clipped, overlaps, boxes: boxes.map(b => b.box) };
  }, selector);
}

await suite('responsivo-acessibilidade', async ({ browser, test }) => {
  const widths = process.env.QA_WIDTHS ? process.env.QA_WIDTHS.split(',').map(Number) : [390, 768, 1440];
  const motions = process.env.QA_MOTION ? [process.env.QA_MOTION] : ['no-preference', 'reduce'];
  for (const width of widths) for (const motion of motions) {
    const context = await browser.newContext({ viewport: { width, height: width === 1440 ? 900 : 844 }, reducedMotion: motion });
    await localOnly(context);
    const page = await context.newPage();
    const prefix = `${width}-${motion}`;
    await ready(page);
    await test(`${prefix} labels, alt, referências ARIA e nomes acessíveis básicos`, async () => {
      const violations = await page.evaluate(() => {
        const errors = [];
        for (const input of document.querySelectorAll('input:not([type="hidden"]),textarea,select')) {
          if (!input.labels?.length && !input.getAttribute('aria-label') && !input.getAttribute('aria-labelledby')) errors.push(`sem label: ${input.id || input.name}`);
        }
        for (const image of document.images) if (!image.hasAttribute('alt')) errors.push(`sem alt: ${image.getAttribute('src')}`);
        for (const el of document.querySelectorAll('[aria-labelledby],[aria-describedby],[aria-controls]')) {
          for (const attr of ['aria-labelledby', 'aria-describedby', 'aria-controls']) for (const id of (el.getAttribute(attr) || '').split(/\s+/).filter(Boolean)) {
            if (!document.getElementById(id)) errors.push(`${attr} aponta para #${id} ausente`);
          }
        }
        for (const el of document.querySelectorAll('a,button,summary')) {
          if (el.checkVisibility() && !(el.textContent.trim() || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.querySelector('img[alt]'))) errors.push(`sem nome: ${el.tagName}.${el.className}`);
        }
        const ids = [...document.querySelectorAll('[id]')].map(e => e.id);
        if (new Set(ids).size !== ids.length) errors.push('IDs duplicados');
        return errors;
      });
      check.deepEqual(violations, []); return { violations };
    });
    await test(`${prefix} foco visível no teclado e menu`, async () => {
      const focus = [];
      for (let i = 0; i < (width >= 1100 ? 17 : 6); i++) {
        await page.keyboard.press('Tab'); await page.waitForTimeout(70);
        const state = await page.evaluate(() => {
          const el = document.activeElement, cs = getComputedStyle(el), r = el.getBoundingClientRect();
          return { tag: el.tagName, id: el.id, text: (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 60), focusVisible: el.matches(':focus-visible'), outline: cs.outlineStyle, outlineWidth: cs.outlineWidth, shadow: cs.boxShadow, x: r.x, y: r.y, w: r.width, h: r.height };
        });
        focus.push(state);
        check.ok(state.focusVisible, `foco ausente em ${state.text}`);
        check.ok((state.outline !== 'none' && parseFloat(state.outlineWidth) > 0) || state.shadow !== 'none', `sem indicador de foco em ${state.text}`);
        check.ok(state.x >= -2 && state.x + state.w <= width + 2 && state.y >= -2 && state.y < page.viewportSize().height, `foco fora da tela em ${state.text}`);
      }
      if (width < 820) {
        const menu = page.locator('[data-menu]'); await menu.focus(); await page.keyboard.press('Enter');
        check.equal(await menu.getAttribute('aria-expanded'), 'true');
        check.ok(await page.locator('#gaveta').isVisible());
        for (let i = 0; i < 7; i++) {
          await page.keyboard.press('Tab');
          check.ok(await page.evaluate(() => Boolean(document.activeElement.closest('#gaveta,[data-menu]'))), 'foco escapou da gaveta');
        }
        await page.screenshot({ path: screenshotPath(`${prefix}-menu`) });
        await page.keyboard.press('Escape'); check.equal(await menu.getAttribute('aria-expanded'), 'false');
        check.ok(await menu.evaluate(el => el === document.activeElement));
      }
      await page.screenshot({ path: screenshotPath(`${prefix}-foco`) });
      return focus;
    });
    await scrollToY(page, 0);
    const ids = await page.locator('[data-section]').evaluateAll(els => els.map(e => e.id));
    for (const id of ids) {
      if (process.env.QA_SECTIONS && !process.env.QA_SECTIONS.split(',').includes(id)) continue;
      await test(`${prefix} layout #${id}`, async () => {
        const ys = await page.evaluate(id => {
          const el = document.getElementById(id);
          // Na fase 2 só "O problema" mantém cena presa; as demais seções correm em fluxo sobre `.zona--trecho`.
          // O ramo `.fixa` (desktop) só existe no build de F0 e fica inerte na fase 2; permite rodar os dois builds.
          const scene = el.closest('.cena--ativa') || (innerWidth >= 820 && document.documentElement.classList.contains('motor-ativo') ? el.closest('.fixa') : null);
          if (scene) {
            const start = scene.getBoundingClientRect().top + scrollY;
            return [start + Math.max(0, scene.offsetHeight - innerHeight) * (scene.classList.contains('fixa') ? 1 : 0.92)];
          }
          const r = el.getBoundingClientRect(); const top = r.top + scrollY;
          const pontos = [Math.max(0, top - 96), Math.max(0, top + r.height - innerHeight + 30)];
          // Dentro de uma zona de viagem: também o fim da zona (aí os três módulos já precisam estar visíveis).
          const zona = el.closest('.zona--trecho');
          if (zona) pontos.push(Math.max(0, zona.getBoundingClientRect().bottom + scrollY - innerHeight));
          return [...new Set(pontos)].sort((a, b) => a - b);
        }, id);
        const samples = [];
        for (const [i, y] of ys.entries()) {
          await scrollToY(page, y);
          // No mobile os cues podem ter acontecido com o card fora da tela.
          // Aguarda o fallback de 1,2 s e a animação de entrada de 0,7 s.
          if (id === 'modulos') await page.waitForTimeout(1600);
          const state = await geometry(page, `#${id}`);
          const path = screenshotPath(`${prefix}-${id}-${i}`);
          await page.screenshot({ path }); samples.push({ ...state, screenshot: path });
        }
        const violations = samples.flatMap(s => [
          ...(s.scrollWidth > width + 1 ? [`scrollWidth ${s.scrollWidth} > ${width}`] : []),
          ...s.horizontal.map(b => `fora da largura: ${JSON.stringify(b)}`),
          ...s.clipped.map(b => `cortado: ${JSON.stringify(b)}`),
          ...s.overlaps.map(b => `sobreposição: ${JSON.stringify(b)}`),
        ]);
        if (id === 'modulos') {
          // Os três módulos precisam aparecer no fim do percurso, inclusive os
          // controlados por cues do filme no desktop. Transparência nunca deve
          // transformar a verificação em um passe sem conteúdo.
          const visibleModules = await page.locator('#modulos li.modulo').evaluateAll(els => els.filter(el => {
            let opacity = 1;
            for (let node = el.querySelector('h3'); node; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
            return opacity > 0.9 && getComputedStyle(el.querySelector('h3')).visibility === 'visible';
          }).length);
          if (visibleModules !== 3) violations.push(`apenas ${visibleModules}/3 módulos visíveis ao terminar a seção`);
        }
        check.deepEqual(violations, [], `#${id}: ${violations.join('; ')}`);
        return samples;
      });
    }
    await test(`${prefix} FAQ por teclado, só uma resposta aberta`, async () => {
      const first = page.locator('#perguntas summary').nth(0);
      const second = page.locator('#perguntas summary').nth(1);
      await first.focus(); await page.keyboard.press('Enter');
      check.equal(await page.locator('#perguntas details[open]').count(), 1);
      await second.focus(); await page.keyboard.press('Enter');
      check.equal(await page.locator('#perguntas details[open]').count(), 1);
      check.ok(await second.evaluate(el => el.parentElement.open));
      await page.screenshot({ path: screenshotPath(`${prefix}-faq`) });
    });
    if (motion === 'reduce') await test(`${prefix} movimento reduzido e fundo estático`, async () => {
      check.equal(await page.evaluate(() => document.documentElement.classList.contains('motor-ativo')), false);
      // A zona vazia do hero continua oculta; `.zona--trecho` colapsa (sem altura mínima nem recuos) e as seções voltam a
      // ter pelo menos 100svh, sem `--batida` escrita pelo motor (plano v11, seção 2f).
      check.equal(await page.locator('.zona:not(.zona--trecho):visible').count(), 0);
      const reduzido = await page.evaluate(() => ({
        zonas: [...document.querySelectorAll('.zona--trecho')].map(z => {
          const cs = getComputedStyle(z);
          return { zona: z.dataset.zona, minHeight: cs.minHeight, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom };
        }).filter(z => z.minHeight !== '0px' || z.paddingTop !== '0px' || z.paddingBottom !== '0px'),
        baixas: [...document.querySelectorAll('.zona--trecho .secao')]
          .filter(s => s.offsetHeight < innerHeight - 1).map(s => ({ id: s.id, altura: s.offsetHeight, tela: innerHeight })),
        batidas: [...document.querySelectorAll('[style*="--batida"]')].map(e => e.id || e.className).slice(0, 5),
      }));
      check.deepEqual(reduzido.zonas, [], '.zona--trecho precisa colapsar com movimento reduzido');
      check.deepEqual(reduzido.baixas, [], 'seção dentro de zona com menos de 100svh em movimento reduzido');
      check.deepEqual(reduzido.batidas, [], '--batida não pode existir com movimento reduzido');
      check.ok(await page.locator('#inicio').evaluate(el => getComputedStyle(el).backgroundImage !== 'none'));
      return 'motor inativo, zonas ocultas, keyframe do hero presente';
    });
    await context.close();
  }
  await test('privacidade em 390, 768 e 1440: sem corte horizontal', async () => {
    const measurements = [];
    for (const width of [390, 768, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 844 } }); await localOnly(context);
      const page = await context.newPage(); await ready(page, '/privacidade/');
      const result = await geometry(page, 'main');
      await page.screenshot({ path: screenshotPath(`privacidade-${width}`) }); measurements.push(result);
      check.ok(result.scrollWidth <= width + 1); check.deepEqual(result.horizontal, []); check.deepEqual(result.clipped, []);
      await context.close();
    }
    return measurements;
  });
});
