// @ts-check
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const rov = JSON.parse(readFileSync(new URL('./rov.config.json', import.meta.url), 'utf8'));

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
      filter: (page) => !page.includes('/404'),
    }),
  ],
});
