import { readFile } from 'node:fs/promises';
import { suite, baseURL, check, localOnly, ready, goToSection, screenshotPath } from './helpers.mjs';

const config = JSON.parse(await readFile(new URL('../../rov.config.json', import.meta.url), 'utf8'));
const contactNumber = config.telefoneE164.replace(/\D/g, '');

await suite('formulario', async ({ browser, test }) => {
  for (const width of [390, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: width === 1440 ? 900 : 844 }, reducedMotion: 'reduce' });
    const external = [];
    await localOnly(context, req => external.push({ url: req.url(), method: req.method() }));
    await context.addInitScript(() => {
      window.__qaOpened = [];
      window.open = (url, target) => { window.__qaOpened.push({ url: String(url), target }); return { opener: null }; };
    });
    const page = await context.newPage();
    await ready(page); await goToSection(page, 'contato');
    const form = page.locator('form[data-constelacao]');
    const submit = form.locator('button[type="submit"]');
    await test(`${width}px formulário habilitado e rotulado`, async () => {
      await page.waitForFunction(() => !document.querySelector('fieldset[data-campos]').disabled);
      for (const id of ['contato-nome', 'contato-whatsapp', 'contato-negocio']) {
        check.ok((await form.locator(`label[for="${id}"]`).innerText()).trim());
        check.ok(await form.locator(`#${id}`).isEnabled());
        check.ok(await form.locator(`#${id}`).getAttribute('required') !== null);
      }
      check.equal(await form.locator('[data-form-status]').getAttribute('aria-live'), 'polite');
    });
    await test(`${width}px envio vazio bloqueado, três erros e foco`, async () => {
      await submit.click();
      check.equal(await form.locator('[aria-invalid="true"]').count(), 3);
      check.equal(await page.evaluate(() => document.activeElement.id), 'contato-nome');
      for (const error of await form.locator('.campo__erro').allTextContents()) check.ok(error.trim());
      check.equal(external.length, 0); check.equal(await page.evaluate(() => window.__qaOpened.length), 0);
      await page.screenshot({ path: screenshotPath(`form-${width}-vazio`) });
    });
    await test(`${width}px só espaços e telefones inválidos bloqueados`, async () => {
      await form.locator('[name="nome"]').fill('   ');
      await form.locator('[name="negocio"]').fill('   ');
      await form.locator('[name="whatsapp"]').fill('3491');
      await submit.click(); check.equal(await form.locator('[aria-invalid="true"]').count(), 3);
      await form.locator('[name="nome"]').fill('João QA');
      await form.locator('[name="negocio"]').fill('pães & café');
      for (const phone of ['00912345678', '34812345678', '34999999999']) {
        await form.locator('[name="whatsapp"]').fill(phone); await submit.click();
        check.equal(await form.locator('[name="whatsapp"]').getAttribute('aria-invalid'), 'true', `telefone inválido ${phone}`);
      }
      check.equal(external.length, 0); check.equal(await page.evaluate(() => window.__qaOpened.length), 0);
    });
    await test(`${width}px máscara brasileira e envio com mensagem exata`, async () => {
      await form.locator('[name="nome"]').fill('  João   QA  ');
      await form.locator('[name="negocio"]').fill('  pães & café #1  ');
      await form.locator('[name="whatsapp"]').fill('+55 34 91234-5678');
      check.equal(await form.locator('[name="whatsapp"]').inputValue(), '(34) 91234-5678');
      await page.screenshot({ path: screenshotPath(`form-${width}-valido`) });
      await submit.click();
      await page.waitForFunction(() => window.__qaOpened?.length > 0 || location.hostname === 'wa.me', undefined, { timeout: 10000 });
      const opened = await page.evaluate(() => window.__qaOpened || []);
      const url = new URL(width >= 820 ? opened[0]?.url : page.url());
      check.equal(url.origin, 'https://wa.me'); check.equal(url.pathname, `/${contactNumber}`);
      check.equal(url.searchParams.get('text'), 'Oi! Sou João QA, minha empresa vende pães & café #1. Quero agendar um diagnóstico. Meu WhatsApp: (34) 91234-5678');
      if (width >= 820) {
        check.equal(opened.length, 1); check.equal(opened[0].target, '_blank');
        check.equal(await form.locator('[data-form-status]').innerText(), 'Pronto! Abrimos o WhatsApp para você confirmar.');
        check.equal(await form.locator('[name="nome"]').inputValue(), ''); check.ok(await submit.isEnabled());
      } else check.equal(external.filter(r => new URL(r.url).hostname === 'wa.me').length, 1);
      return { destinationOrigin: url.origin, numberMatchesConfig: true, exactMessage: true, externalContactSent: false };
    });
    await context.close();
  }
  await test('sem JavaScript: alternativa direta de contato disponível', async () => {
    const context = await browser.newContext({ javaScriptEnabled: false }); await localOnly(context);
    const page = await context.newPage(); await page.goto(`${baseURL}/`);
    const link = page.locator('form noscript a'); check.ok(await link.isVisible());
    const destination = new URL(await link.getAttribute('href')); check.equal(destination.pathname, `/${contactNumber}`);
    check.equal(destination.searchParams.get('text'), 'Olá! Vim pelo site da ROV e quero conversar.');
    await context.close();
  });
});
