#!/usr/bin/env node
// Verificador de links internos do build estático (dist/).
// Confere href, src, srcset, poster, data-src*, og:image/twitter:image/og:url, canonical,
// âncoras (#id) na própria página e em outras, além de robots.txt, sitemap e manifesto.
// Sai com código 1 se houver qualquer link interno quebrado.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const dist = join(raiz, 'dist');
const config = JSON.parse(readFileSync(join(raiz, 'rov.config.json'), 'utf8'));
const origemSite = new URL(config.siteUrl).origin;

if (!existsSync(dist)) {
  console.error('dist/ não existe. Rode "npm run build" antes.');
  process.exit(1);
}

function listar(pasta) {
  const saida = [];
  for (const nome of readdirSync(pasta)) {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) saida.push(...listar(caminho));
    else saida.push(caminho);
  }
  return saida;
}

const decodificar = (v) =>
  v
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

const arquivos = listar(dist);
const paginas = arquivos.filter((f) => f.endsWith('.html'));
const urlDaPagina = (arquivo) => {
  const rel = relative(dist, arquivo).split(sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
};

const idsCache = new Map();
function idsDe(arquivo) {
  if (!idsCache.has(arquivo)) {
    const html = readFileSync(arquivo, 'utf8');
    const ids = new Set();
    for (const m of html.matchAll(/\s(?:id|name)=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) ids.add(decodificar(m[1] ?? m[2] ?? m[3]));
    idsCache.set(arquivo, ids);
  }
  return idsCache.get(arquivo);
}

/** Resolve um caminho do site para um arquivo em dist/, ou null. */
function resolver(caminho) {
  let p = decodeURIComponent(caminho);
  if (!p.startsWith('/')) return null;
  const local = join(dist, ...p.split('/').filter(Boolean));
  if (p.endsWith('/')) return existsSync(join(local, 'index.html')) ? join(local, 'index.html') : null;
  if (existsSync(local) && statSync(local).isFile()) return local;
  if (existsSync(join(local, 'index.html'))) return join(local, 'index.html');
  if (existsSync(`${local}.html`)) return `${local}.html`;
  return null;
}

const quebrados = [];
let verificados = 0;
let externos = 0;

function verificar(valorBruto, paginaUrl, arquivoPagina, contexto) {
  const valor = decodificar(valorBruto.trim());
  if (!valor) {
    quebrados.push({ pagina: paginaUrl, alvo: '(vazio)', contexto, motivo: 'atributo vazio' });
    return;
  }
  if (/^(mailto:|tel:|data:|javascript:|blob:)/i.test(valor)) return;
  let url;
  try {
    url = new URL(valor, `${origemSite}${paginaUrl}`);
  } catch {
    quebrados.push({ pagina: paginaUrl, alvo: valor, contexto, motivo: 'URL inválida' });
    return;
  }
  if (url.origin !== origemSite) {
    externos++;
    return;
  }
  verificados++;
  const destino = url.pathname === paginaUrl && valor.startsWith('#') ? arquivoPagina : resolver(url.pathname);
  if (!destino) {
    quebrados.push({ pagina: paginaUrl, alvo: valor, contexto, motivo: 'arquivo não encontrado em dist/' });
    return;
  }
  if (url.hash && url.hash !== '#') {
    const id = decodeURIComponent(url.hash.slice(1));
    if (!destino.endsWith('.html') || !idsDe(destino).has(id)) {
      quebrados.push({ pagina: paginaUrl, alvo: valor, contexto, motivo: `âncora #${id} não existe no destino` });
    }
  }
}

const ATRIBUTOS = /<([a-z][a-z0-9-]*)\b([^>]*)>/gi;
const ATRIBUTO = /\s([a-z:-]+)=(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi;

for (const arquivo of paginas) {
  const paginaUrl = urlDaPagina(arquivo);
  const html = readFileSync(arquivo, 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (s) =>
    // Mantém a tag de abertura (src), descarta o corpo dos scripts.
    s.replace(/>[\s\S]*<\/script>$/i, '></script>'),
  );
  for (const tag of html.matchAll(ATRIBUTOS)) {
    const nome = tag[1].toLowerCase();
    const attrs = {};
    for (const a of tag[2].matchAll(ATRIBUTO)) attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? '';
    const ctx = (attr) => `<${nome} ${attr}>`;

    if ('href' in attrs && ['a', 'link', 'area'].includes(nome)) {
      const rel = (attrs.rel || '').toLowerCase();
      if (!['preconnect', 'dns-prefetch'].includes(rel)) verificar(attrs.href, paginaUrl, arquivo, ctx('href'));
    }
    for (const attr of ['src', 'poster', 'data-src', 'data-src-mobile']) {
      if (attr in attrs) verificar(attrs[attr], paginaUrl, arquivo, ctx(attr));
    }
    for (const attr of ['srcset', 'imagesrcset']) {
      if (attr in attrs) {
        for (const parte of decodificar(attrs[attr]).split(',')) {
          const url = parte.trim().split(/\s+/)[0];
          if (url) verificar(url, paginaUrl, arquivo, ctx(attr));
        }
      }
    }
    if (nome === 'form' && attrs.action) verificar(attrs.action, paginaUrl, arquivo, ctx('action'));
    if (nome === 'meta' && attrs.content) {
      const chave = (attrs.property || attrs.name || '').toLowerCase();
      if (['og:image', 'og:url', 'twitter:image', 'og:image:url', 'og:image:secure_url'].includes(chave)) {
        verificar(attrs.content, paginaUrl, arquivo, `<meta ${chave}>`);
      }
    }
  }
  // Âncoras e URLs em CSS inline: url(...)
  for (const m of html.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
    if (!m[1].startsWith('data:')) verificar(m[1], paginaUrl, arquivo, 'css url()');
  }
}

// robots.txt -> sitemap
const robots = join(dist, 'robots.txt');
if (!existsSync(robots)) quebrados.push({ pagina: '/robots.txt', alvo: '-', contexto: 'robots', motivo: 'robots.txt ausente' });
else {
  for (const m of readFileSync(robots, 'utf8').matchAll(/^Sitemap:\s*(\S+)/gim)) verificar(m[1], '/robots.txt', robots, 'Sitemap');
}
// sitemaps -> páginas
for (const arquivo of arquivos.filter((f) => /sitemap.*\.xml$/.test(f))) {
  for (const m of readFileSync(arquivo, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) {
    verificar(m[1], `/${posix.basename(arquivo)}`, arquivo, '<loc>');
  }
}
// manifesto -> ícones
const manifesto = join(dist, 'site.webmanifest');
if (existsSync(manifesto)) {
  for (const icone of JSON.parse(readFileSync(manifesto, 'utf8')).icons ?? []) {
    verificar(icone.src, '/site.webmanifest', manifesto, 'manifest icon');
  }
}

// Indexação e ids, página a página. A home (/) é a viagem 3D e precisa estar no índice; o noindex fica só nas páginas de
// teste (/teste-3d/) e na 404, e essas ficam fora do sitemap. Id repetido quebra âncora e aria-labelledby.
const sitemapLocs = new Set();
for (const arquivo of arquivos.filter((f) => /sitemap.*\.xml$/.test(f))) {
  for (const m of readFileSync(arquivo, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) sitemapLocs.add(new URL(m[1]).pathname);
}
const INDEXAVEIS = ['/', '/solucoes/', '/agentes/', '/sobre/', '/contato/'];
let indexaveis = 0, semIndice = 0;
for (const arquivo of paginas) {
  const paginaUrl = urlDaPagina(arquivo);
  const html = readFileSync(arquivo, 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const robots = /<meta\s+name="robots"\s+content="([^"]*)"/i.exec(html)?.[1] ?? '';
  const noindex = /noindex/i.test(robots);
  const canonica = /<link\s+rel="canonical"\s+href="([^"]*)"/i.exec(html)?.[1];
  const falha = (motivo) => quebrados.push({ pagina: paginaUrl, alvo: '-', contexto: 'indexação', motivo });
  if (noindex) {
    semIndice++;
    if (!paginaUrl.startsWith('/teste-3d/') && paginaUrl !== '/404.html') falha('noindex fora das páginas de teste e da 404');
    if (sitemapLocs.has(paginaUrl)) falha('página noindex está no sitemap');
    if (canonica) falha('página noindex com link canônico');
  } else {
    indexaveis++;
    if (canonica !== `${origemSite}${paginaUrl}`) falha(`canônico ${canonica ?? 'ausente'}, esperado ${origemSite}${paginaUrl}`);
    if (!sitemapLocs.has(paginaUrl)) falha('página indexável fora do sitemap');
  }
  const ids = [...html.matchAll(/\sid=(?:"([^"]*)"|'([^']*)')/g)].map((m) => decodificar(m[1] ?? m[2]));
  for (const id of new Set(ids.filter((v, i) => ids.indexOf(v) !== i))) falha(`id repetido: #${id}`);
}
for (const p of INDEXAVEIS) {
  if (!paginas.some((f) => urlDaPagina(f) === p)) quebrados.push({ pagina: p, alvo: '-', contexto: 'indexação', motivo: 'página obrigatória ausente em dist/' });
}

console.log(`Páginas HTML: ${paginas.length}`);
console.log(`Indexação: ${indexaveis} páginas no índice (canônico e sitemap), ${semIndice} com noindex fora do sitemap (ids repetidos entram nas falhas).`);
console.log(`Links internos verificados: ${verificados} (externos ignorados: ${externos})`);
if (quebrados.length) {
  console.error(`\n${quebrados.length} link(s) interno(s) quebrado(s):`);
  for (const q of quebrados) console.error(`  ${q.pagina}  ${q.contexto}  ->  ${q.alvo}  (${q.motivo})`);
  process.exit(1);
}
console.log('Nenhum link interno quebrado.');
