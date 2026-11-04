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
  integrations: [sitemap()],
  vite: {
    // Pastas que não fazem parte do site novo.
    server: { watch: { ignored: ['**/_legado/**', '**/.worktrees/**', '**/assets/videos/**', '**/qa/**'] } },
  },
});
