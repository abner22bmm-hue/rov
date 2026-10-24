# STATUS — AGENTE SITE

Branch `agente/site`, worktree `.worktrees/site`, base `ba4085f`.

## Feito
- Astro 7.4.2 estático (`output: 'static'`, `trailingSlash: 'always'`, CSS inline), `@astrojs/sitemap`, fontes auto-hospedadas (Fraunces opsz + Instrument Sans wght, só subconjunto latin, `font-display: swap`, preload da Fraunces).
- Todas as rotas do contrato: `/`, `/sobre/`, `/solucoes/` + 3 soluções, `/agentes/` + `/agentes/<slug>/` (de `content/agents.json`), `/contato/`, `/legal/` + 5 políticas (de `content/legal/*.md`, tokens `{{chave}}` trocados no corpo e no frontmatter, comentário `<!-- RASCUNHO, revisar com advogado -->` emitido pelo template), `404`, `robots.txt`, `site.webmanifest`, `sitemap-index.xml`.
- Hero: regime LOOP SERENO com `src/scripts/video-loop.js` (cópia literal do motor da skill, `diff` idêntico) + `src/scripts/hero.ts` (anexa a fonte após load/ocioso, botão Pausar/Reproduzir com preferência salva, botão `data-ativar` do motor para saveData/bloqueio/erro). Poster = LCP (`fetchpriority=high`, eager, dimensões explícitas, preload por media query). Véu chapado (sem degradê).
- Mídia verificada no build (`src/lib/media.ts`, `fs.existsSync` em `public/`): sem arquivo, nada de `<img>` quebrada; fotos de seção caem para ilustrações SVG chapadas da marca (arco "luz acesa"); OG cai para `default.jpg` ou é omitida; favicon cai para `rov-symbol.svg`; manifesto só lista ícones existentes.
- SEO: title/description únicos, canonical, OG + Twitter, JSON-LD `ProfessionalService` com endereço/telefone/CNPJ do `rov.config.json` (+ `Service` nas páginas de solução/agente), `lang="pt-BR"`.
- A11y: skip link, landmarks, foco visível, alvos ≥ 44 px, `prefers-reduced-motion`, pausa do vídeo (WCAG 2.2.2), âmbar nunca como texto sobre claro.
- `npm run check:links` (scripts/check-links.mjs) e `npm run lighthouse` (scripts/lighthouse.mjs).

## Verificação (última rodada)
- `npm run build`: 16 páginas, 0 erros.
- `npm run check:links`: 0 quebrados (493 internos verificados).
- Lighthouse mobile 13.5.0, sem mídia real, 2026-10-24 03:16: `/` 100/100/100/100 (Perf/A11y/BP/SEO, LCP 1,4 s); `/solucoes/agente-de-ia/` 99/100/100/100 (LCP 1,5 s). Relatórios em `verificacao/lighthouse/`.

## Pendente
- Teste com mídia pesada provisória (cópia temporária fora do repo).
- README (esquema de `agents.json`, deploy, scripts).
- Revisão visual em 375 px das páginas internas.
