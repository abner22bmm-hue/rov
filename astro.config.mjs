// @ts-check
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const rov = JSON.parse(readFileSync(new URL('./rov.config.json', import.meta.url), 'utf8'));
// O resto da validação está em src/lib/site.ts (validarConfig); aqui só o que o Astro usa antes dela.
if (typeof rov.siteUrl !== 'string' || !rov.siteUrl.startsWith('https://')) {
  throw new Error(`[config] rov.config.json: "siteUrl" precisa começar com https:// (recebido: ${JSON.stringify(rov.siteUrl)})`);
}

export default defineConfig({
  site: rov.siteUrl,
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    // CSS pequeno e crítico: inline evita uma requisição bloqueante no mobile.
    inlineStylesheets: 'always',
  },
  compressHTML: true,
  integrations: [
    sitemap({
      // Endereços curtos das páginas legais têm canonical em /legal/; só a versão canônica entra.
      filter: (page) => !page.includes('/404') && !/^\/(politica-de-privacidade|termos-de-uso)\/$/.test(new URL(page).pathname),
    }),
  ],
});
