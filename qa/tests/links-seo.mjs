import { suite, baseURL, check, localOnly } from './helpers.mjs';

await suite('links-seo', async ({ browser, test }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  await localOnly(context);
  const pages = new Map();
  const getPage = async path => {
    if (!pages.has(path)) {
      const page = await context.newPage();
      const response = await page.goto(`${baseURL}${path}`);
      check.equal(response.status(), 200, `página interna ${path}`);
      pages.set(path, page);
    }
    return pages.get(path);
  };
  const home = await getPage('/');
  const canonicalOrigin = new URL(await home.locator('link[rel="canonical"]').getAttribute('href')).origin;
  const queue = ['/', '/privacidade/'];
  const visited = new Set();
  for (let i = 0; i < queue.length; i++) {
    const path = queue[i];
    if (visited.has(path)) continue;
    visited.add(path);
    const page = await getPage(path);
    const links = await page.locator('[href]').evaluateAll(nodes => nodes.map(n => ({
      href: n.getAttribute('href'), tag: n.tagName, rel: n.getAttribute('rel'), text: n.textContent.trim().slice(0, 60),
    })));
    for (const [index, link] of links.entries()) {
      await test(`${path} href ${index + 1} (${link.tag} ${link.text || link.rel || ''})`, async () => {
        check.ok(link.href?.trim(), 'href vazio');
        check.ok(!/^(javascript|vbscript):/i.test(link.href), 'protocolo executável');
        const url = new URL(link.href, `${baseURL}${path}`);
        if (url.protocol === 'data:') { check.equal(link.rel, 'icon'); return 'favicon embutido'; }
        if (url.protocol === 'mailto:') { check.match(url.pathname, /^[^\s@]+@[^\s@]+\.[^\s@]+$/); return 'formato de e-mail válido'; }
        if (url.protocol === 'tel:') { check.match(url.pathname, /^\+?[\d(). -]+$/); return 'formato de telefone válido'; }
        check.ok(['http:', 'https:'].includes(url.protocol), `protocolo ${url.protocol}`);
        const internal = [new URL(baseURL).origin, canonicalOrigin].includes(url.origin);
        if (!internal) {
          check.equal(url.protocol, 'https:');
          check.ok(url.hostname.includes('.') && !/\s|[{}<>]/.test(link.href), 'URL externa malformada');
          if (url.hostname === 'wa.me') {
            check.match(url.pathname, /^\/\d{10,15}$/);
            if (url.searchParams.has('text')) check.ok(url.searchParams.get('text').trim());
          }
          return 'somente formato; sem rede externa';
        }
        const localURL = `${baseURL}${url.pathname}${url.search}`;
        const response = await context.request.get(localURL);
        check.equal(response.status(), 200, `${url.pathname} retornou ${response.status()}`);
        if (response.headers()['content-type']?.includes('text/html')) {
          if (!queue.includes(url.pathname)) queue.push(url.pathname);
          if (url.hash) {
            const destination = await getPage(url.pathname);
            const exists = await destination.evaluate(id => Boolean(document.getElementById(id) || [...document.getElementsByName(id)].length), decodeURIComponent(url.hash.slice(1)));
            check.ok(exists, `âncora inexistente ${url.hash}`);
          }
        }
        return { path: url.pathname, hash: url.hash, status: response.status() };
      });
    }
    await test(`${path} SEO e conteúdo HTML sem JavaScript`, async () => {
      const metadata = await page.evaluate(() => ({
        title: document.title, lang: document.documentElement.lang,
        description: document.querySelector('meta[name="description"]')?.content,
        canonical: document.querySelector('link[rel="canonical"]')?.href,
        h1: [...document.querySelectorAll('h1')].map(h => h.textContent.trim()),
        og: Object.fromEntries([...document.querySelectorAll('meta[property^="og:"]')].map(m => [m.getAttribute('property'), m.content])),
      }));
      check.equal(metadata.lang, 'pt-BR');
      check.equal(metadata.h1.length, 1); check.ok(metadata.h1[0]);
      check.ok(metadata.title.trim().length > 5); check.ok(metadata.description.length > 50);
      const canonical = new URL(metadata.canonical);
      check.equal(canonical.protocol, 'https:'); check.equal(canonical.pathname, path);
      check.equal(metadata.og['og:title'], metadata.title);
      check.equal(metadata.og['og:description'], metadata.description);
      check.equal(metadata.og['og:url'], metadata.canonical);
      check.equal(metadata.og['og:locale'], 'pt_BR'); check.equal(metadata.og['og:type'], 'website');
      check.equal(metadata.og['og:image:width'], '1200'); check.equal(metadata.og['og:image:height'], '630');
      const imageURL = new URL(metadata.og['og:image']);
      check.equal(imageURL.protocol, 'https:');
      const image = await context.request.get(`${baseURL}${imageURL.pathname}`);
      check.equal(image.status(), 200); check.match(image.headers()['content-type'], /^image\//);
      if (path === '/') {
        check.equal(metadata.title, 'ROV — Agentes de IA no WhatsApp para pequenas e médias empresas');
        check.equal(metadata.description, 'Agentes de inteligência artificial que atendem, qualificam, agendam e reativam clientes no seu WhatsApp, 24 horas por dia. Uberlândia-MG.');
        check.match(metadata.h1[0], /Quem lidera,\s*chega\s*primeiro\./);
      }
      return metadata;
    });
  }
  await test('robots.txt e sitemap XML declarado (incluindo índice Astro)', async () => {
    const robots = await context.request.get(`${baseURL}/robots.txt`);
    check.equal(robots.status(), 200);
    const body = await robots.text();
    check.match(body, /User-agent:\s*\*/i); check.ok(!/Disallow:\s*\/\s*$/m.test(body));
    const declared = body.match(/^Sitemap:\s*(\S+)/im)?.[1]; check.ok(declared);
    const classic = await context.request.get(`${baseURL}/sitemap.xml`);
    const seen = new Set(); const entries = [];
    async function readMap(url) {
      const parsed = new URL(url); check.equal(parsed.origin, canonicalOrigin);
      if (seen.has(parsed.pathname)) return;
      seen.add(parsed.pathname);
      const response = await context.request.get(`${baseURL}${parsed.pathname}`);
      check.equal(response.status(), 200); check.match(response.headers()['content-type'], /xml/);
      const xml = await response.text();
      check.match(xml, /<(sitemapindex|urlset)\b/);
      const locations = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1].replaceAll('&amp;', '&'));
      check.ok(locations.length);
      if (xml.includes('<sitemapindex')) for (const location of locations) await readMap(location);
      else for (const location of locations) {
        const u = new URL(location); check.equal(u.origin, canonicalOrigin); entries.push(u.pathname);
        check.equal((await context.request.get(`${baseURL}${u.pathname}`)).status(), 200);
      }
    }
    await readMap(declared);
    check.ok(entries.includes('/')); check.ok(entries.includes('/privacidade/'));
    return { classicSitemapStatus: classic.status(), declared, files: [...seen], entries };
  });
  await context.close();
});
