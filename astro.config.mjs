// @ts-check
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Dados reais da empresa (domínio, CNPJ, WhatsApp): fonte única em rov.config.json.
const rov = JSON.parse(readFileSync(new URL('./rov.config.json', import.meta.url), 'utf8'));

export default defineConfig({
  site: rov.siteUrl,
  output: 'static',
  build: { format: 'directory' },
  compressHTML: true,
  integrations: [
    sitemap({
      changefreq: 'weekly',
      lastmod: new Date(),
      serialize(item) {
        const isHome = new URL(item.url).pathname === '/';
        return {
          ...item,
          changefreq: /** @type {const} */ (isHome ? 'weekly' : 'yearly'),
          priority: isHome ? 1.0 : 0.4,
        };
      },
    }),
  ],
  vite: {
    // Nada embutido como data: (as fontes cirílicas/vietnamitas pequenas viravam data: e a CSP font-src 'self'
    // as bloqueava, com 13 erros no console; banca, rodada 1).
    build: { assetsInlineLimit: 0 },
    // Pastas que não fazem parte do site novo.
    server: { watch: { ignored: ['**/_legado/**', '**/.worktrees/**', '**/assets/videos/**', '**/qa/**'] } },
  },
});
