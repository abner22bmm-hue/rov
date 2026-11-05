import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { suite, check, localOnly, ready, outDir, screenshotPath } from './helpers.mjs';

const widths = [390, 768, 1440];
const menuAnchors = [
  { id: 'solucoes', name: 'Soluções' },
  { id: 'como-funciona', name: 'Como funciona' },
  { id: 'perguntas', name: 'Perguntas' },
  { id: 'contato', name: 'Contato' }
];

async function getSectionContentState(page, id) {
  return page.evaluate(id => {
    const section = document.getElementById(id);
    if (!section) return { found: false };
    const h2 = section.querySelector('h2');
    const scene = section.closest('.cena--ativa') || section.querySelector('.cena--ativa');
    const mobileScene = section.querySelector('.cena--mobile-topo');
    const scope = scene || mobileScene || section;

    const opacityOf = el => {
      let a = 1;
      for (let p = el; p; p = p.parentElement) a *= Number(getComputedStyle(p).opacity);
      return a;
    };
    const isVis = el => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 80 && r.top < window.innerHeight - 80;
    };

    // Find main text/card items inside the target scope
    const selector = scene || mobileScene
      ? 'h1, h2, h3, p, li, a.botao, input, button, .palavra, .destaque-laranja, .manuscrita'
      : 'h2, h3, p, li, a.botao, input, button, .pergunta, .modulo-card';
    const items = [...scope.querySelectorAll(selector)]
      .filter(el => !el.closest('[aria-hidden="true"], noscript'));

    const inView = items.filter(isVis);
    const hiddenInView = inView.filter(el => opacityOf(el) < 0.95 || getComputedStyle(el).visibility === 'hidden')
      .map(el => ({ tag: el.tagName, text: el.textContent.trim().slice(0, 60), opacity: opacityOf(el) }));

    const h2Rect = h2 ? h2.getBoundingClientRect() : null;
    return {
      found: true,
      y: window.scrollY,
      h2: h2 ? {
        top: h2Rect.top,
        bottom: h2Rect.bottom,
        opacity: opacityOf(h2),
        visible: h2Rect.bottom > 60 && h2Rect.top < window.innerHeight
      } : null,
      totalInView: inView.length,
      hiddenInView,
      scrollWidth: document.documentElement.scrollWidth,
      windowWidth: window.innerWidth
    };
  }, id);
}

await suite('regressao-rodada3', async ({ browser, test }) => {
  // 1. Menu Header Navigation (Desktop 1440px)
  for (const { id, name } of menuAnchors) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await localOnly(context);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));

    await test(`B4 1440: clicar no menu "${name}" (#${id}) leva à seção com título e conteúdo opacos`, async () => {
      await ready(page);
      const link = page.locator(`header nav a[href="#${id}"]`).first();
      check.ok(await link.isVisible(), `link do header para #${id} não visível`);
      await link.click();
      await page.waitForTimeout(2500);

      const state = await getSectionContentState(page, id);
      check.ok(state.found, `seção #${id} não encontrada`);
      check.ok(state.h2, `título h2 de #${id} não encontrado`);
      check.ok(state.h2.visible, `título h2 de #${id} fora da viewport (top: ${state.h2?.top})`);
      check.ok(state.h2.opacity >= 0.95, `título h2 de #${id} opaco < 0.95 (opacidade: ${state.h2?.opacity})`);
      check.ok(state.totalInView > 0, `nenhum conteúdo da seção #${id} visível`);
      check.deepEqual(state.hiddenInView, [], `elementos da seção #${id} na viewport com opacidade < 0.95`);
      check.ok(state.scrollWidth <= 1441, `overflow horizontal detectado: ${state.scrollWidth} > 1440`);
      check.deepEqual(errors, [], 'erros de página detectados');
      await page.screenshot({ path: screenshotPath(`B4-1440-menu-${id}`) });
      return state;
    });
    await context.close();
  }

  // 2. Menu Mobile / Tablet (390px e 768px via gaveta)
  for (const width of [390, 768]) {
    for (const { id, name } of menuAnchors) {
      const context = await browser.newContext({ viewport: { width, height: 844 } });
      await localOnly(context);
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));

      await test(`B4 ${width}: abrir gaveta e clicar em "${name}" (#${id}) fecha gaveta e revela conteúdo opaco`, async () => {
        await ready(page);
        const menuBtn = page.locator('button[data-menu]');
        await menuBtn.click();
        await page.waitForTimeout(400);
        check.equal(await menuBtn.getAttribute('aria-expanded'), 'true', 'gaveta não abriu');

        const drawerLink = page.locator(`.gaveta a[href="#${id}"]`);
        check.ok(await drawerLink.isVisible(), `link da gaveta para #${id} não visível`);
        await drawerLink.click();
        await page.waitForTimeout(2500);

        // Gaveta deve ter fechado
        check.equal(await menuBtn.getAttribute('aria-expanded'), 'false', 'gaveta continua aberta após clique');
        const gavetaHidden = await page.evaluate(() => document.querySelector('[data-gaveta]')?.hasAttribute('hidden'));
        check.ok(gavetaHidden, 'gaveta não está com atributo hidden');

        const state = await getSectionContentState(page, id);
        check.ok(state.found, `seção #${id} não encontrada`);
        check.ok(state.h2, `título h2 de #${id} não encontrado`);
        check.ok(state.h2.visible, `título h2 de #${id} fora da viewport (top: ${state.h2?.top})`);
        check.ok(state.h2.opacity >= 0.95, `título h2 de #${id} opacidade < 0.95 (${state.h2?.opacity})`);
        check.ok(state.totalInView > 0, `nenhum conteúdo da seção #${id} visível`);
        check.deepEqual(state.hiddenInView, [], `elementos da seção #${id} na viewport com opacidade < 0.95`);
        check.ok(state.scrollWidth <= width + 1, `overflow horizontal detectado: ${state.scrollWidth} > ${width}`);
        check.deepEqual(errors, [], 'erros de página detectados');
        await page.screenshot({ path: screenshotPath(`B4-${width}-gaveta-${id}`) });
        return state;
      });
      await context.close();
    }
  }

  // 3. Regressão direta B4: celular em .cena--mobile-topo (#problema, #a-rov)
  for (const width of [390, 768]) {
    for (const id of ['problema', 'a-rov']) {
      const context = await browser.newContext({ viewport: { width, height: 844 } });
      await localOnly(context);
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));

      await test(`B4 ${width}: âncora direta /#${id} pousa no platô da cena de topo com conteúdo opaco`, async () => {
        await ready(page, `/#${id}`);
        await page.waitForTimeout(1600);

        const state = await getSectionContentState(page, id);
        check.ok(state.h2, `título de #${id} não encontrado`);
        check.ok(state.h2.visible, `título de #${id} fora da viewport`);
        check.ok(state.h2.opacity >= 0.95, `título de #${id} com opacidade baixa: ${state.h2.opacity}`);
        check.ok(state.totalInView > 0, `nenhum item do bloco de topo em viewport`);
        check.deepEqual(state.hiddenInView, [], `elementos do bloco de topo de #${id} com opacidade baixa`);
        check.ok(state.scrollWidth <= width + 1);
        check.deepEqual(errors, []);

        // Checar estabilidade: sem salto após repouso
        const y1 = await page.evaluate(() => window.scrollY);
        await page.waitForTimeout(1000);
        const y2 = await page.evaluate(() => window.scrollY);
        check.equal(y1, y2, `posição de rolagem instável após pouso em /#${id} (${y1} -> ${y2})`);

        await page.screenshot({ path: screenshotPath(`B4-${width}-direto-${id}`) });
        return state;
      });
      await context.close();
    }
  }

  // 4. Desktop 1440px /#pra-quem pousa após a reconstrução final de layout
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await localOnly(context);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));

    await test('B4 1440: âncora direta /#pra-quem pousa com título e cartões opacos após o layout final', async () => {
      await ready(page, '/#pra-quem');
      await page.waitForTimeout(2000);

      const state = await getSectionContentState(page, 'pra-quem');
      check.ok(state.h2, 'título de #pra-quem não encontrado');
      check.ok(state.h2.visible, `título fora da viewport (top: ${state.h2.top})`);
      check.ok(state.h2.opacity >= 0.95, `título com opacidade baixa: ${state.h2.opacity}`);
      check.deepEqual(state.hiddenInView, [], 'elementos com opacidade baixa');
      // v11: a altura da página mudou; em vez de um y fixo, o pouso precisa deixar a seção no topo da tela
      // depois do layout final (título visível acima já conferido; aqui, não pode estar longe abaixo do topo).
      check.ok(state.h2.top < 900 * 0.6, `pouso prematuro antes do layout final: título em top=${state.h2.top}`);
      check.ok(state.scrollWidth <= 1441);
      check.deepEqual(errors, []);

      // Estabilidade
      const y1 = await page.evaluate(() => window.scrollY);
      await page.waitForTimeout(1000);
      const y2 = await page.evaluate(() => window.scrollY);
      check.equal(y1, y2, `rolagem instável: ${y1} -> ${y2}`);

      await page.screenshot({ path: screenshotPath('B4-1440-direto-pra-quem') });
      return state;
    });
    await context.close();
  }
});
