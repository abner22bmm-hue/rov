# STATUS — AGENTE SITE

Branch `agente/site`, worktree `.worktrees/site`, base `ba4085f`. Situação: **concluído**, pronto para merge.

## Entregue
- Astro 7.4.2 estático (`output: 'static'`, `trailingSlash: 'always'`, CSS inline), `@astrojs/sitemap`, fontes auto-hospedadas só no subconjunto latin (Fraunces opsz + Instrument Sans wght, `font-display: swap`, preload da Fraunces) com fallbacks de métricas ajustadas (fontTools, Georgia/Arial) para CLS 0 na troca de fonte.
- Rotas do contrato: `/`, `/sobre/`, `/solucoes/` + `site/`, `agente-de-ia/`, `site-e-agente/`, `/agentes/` + `/agentes/<slug>/` (de `content/agents.json`, esquema no README, validação no build), `/contato/`, `/legal/` + 5 políticas, `404`, `robots.txt`, `site.webmanifest`, `sitemap-index.xml`.
- Legal: lê `content/legal/<slug>.md`, troca `{{chave}}` no corpo e no frontmatter (token desconhecido para o build), descarta h1 repetido do markdown, âncoras em h2/h3, sumário "Nesta página", "Última atualização", e o template emite `<!-- RASCUNHO, revisar com advogado -->` em todas as páginas legais.
- Hero LOOP SERENO: `src/scripts/video-loop.js` = cópia literal do motor da skill (`diff` vazio), integrada por `src/scripts/hero.ts` (fonte anexada após load + ocioso; uma variante por viewport; poster = LCP com preload por media query; botão Pausar/Reproduzir, WCAG 2.2.2; saveData pede gesto; reduced-motion toca, como manda a skill para SERENO). Véu chapado, sem degradê.
- Mídia ausente não quebra nada (`src/lib/media.ts`): ilustrações SVG chapadas da marca no lugar das fotos; OG cai para `default.jpg` ou some; favicon cai para `rov-symbol.svg`; proporção do logo lida do `viewBox`.
- Contato sem formulário e sem armazenamento no navegador (coerente com as políticas do JURÍDICO, que dizem "não há formulários" e "sem cookies"): atalhos por assunto abrem `wa.me` com mensagem pronta; telefone `tel:`, e-mail `mailto:`, endereço com link de mapa.
- SEO: title/description únicos, canonical (omitido no 404, que é `noindex`), OG + Twitter por página, JSON-LD `ProfessionalService` (endereço, telefone, CNPJ do `rov.config.json`) + `Service` nas páginas de solução/agente, `lang="pt-BR"`, `public/_headers` (cache e segurança).
- Scripts: `npm run check:links` (`scripts/check-links.mjs`), `npm run lighthouse` (`scripts/lighthouse.mjs`, Chrome headless com perfil temporário).

## Verificação executada (2026-10-24)
| Cenário | Build | check:links | Lighthouse mobile `/` (Perf/A11y/BP/SEO) | `/solucoes/agente-de-ia/` |
|---|---|---|---|---|
| Worktree, sem mídia (03:54) | 16 páginas, 0 erros | 0 quebrados (493) | 100/100/100/100, LCP 1,5 s | 99/100/100/100, LCP 1,5 s |
| Cópia temporária com mídia provisória (poster 125 KB, vídeo 3,8 MB, fora do repo) | ok | 0 quebrados (617) | 96/100/100/100, LCP 2,3 s | 98/100/100/100 |
| Prévia de integração em cópia temporária: `content/legal` do JURÍDICO (f3f2ccb) + `public/media` da MÍDIA (4abbee9) | ok | 0 quebrados (688) | 98/100/100/100, LCP 1,9 s, CLS 0 | 96/100/100/100, CLS 0 |

- Relatórios: `verificacao/lighthouse/` (sem mídia), `verificacao/lighthouse/midia-provisoria/`, `verificacao/lighthouse/integracao-previa/`.
- A11y/SEO/BP do Lighthouse em todas as páginas (sem mídia): 100/100/100; o 404 tem SEO 66 só por ser `noindex` (intencional).
- Teste de estresse: poster de 440 KB de ruído derruba a Home para 84–87 (LCP 4,1 s). Manter o poster 9:16 abaixo de ~130 KB.
- Comportamento do hero (puppeteer + Chrome headless, perfil temporário, mídia provisória): desktop baixa só `hero-16x9.mp4`, mobile só `hero-9x16.mp4`; pausar volta ao poster e reproduzir retoma; saveData não baixa vídeo até o toque e mostra "Reproduzir vídeo"; reduced-motion toca (SERENO).
- Sem overflow horizontal em 320, 375, 390, 768, 1024 e 1440 px (capturas headless).
- `git diff --name-only ba4085f..HEAD`: só caminhos do SITE (`src/`, `scripts/`, `content/agents.json`, `public/_headers`, configs, README, STATUS, `verificacao/`).

## Para o orquestrador
- **Mídia (MÍDIA, commit 4948c9f):** o `hero-9x16-poster.webp` e o `hero-9x16.mp4` têm pseudotexto gerado pela IA no canto superior esquerdo ("Suivkm", "Me.ar whe nsk...", "Cur Onits"), visível no celular. Viola "sem texto". O 16:9 está limpo.
- O selo jurídico: a política de cookies (JURÍDICO) pede confirmação de que não há fontes, vídeos ou scripts de terceiros: confirmado, tudo é servido do próprio domínio; o único link externo além de `wa.me` é "Abrir no mapa" (link, não incorporação).
- Fotos de seção: hoje a MÍDIA tem placeholders chapados; quando as fotos reais chegarem, basta `npm run build`.

## Não verificado
- Celular real e telas de 120 Hz (só emulação headless). Avaliação visual do vídeo pelo agy é da MÍDIA.
- `aprendizados.md` da skill não foi tocado (a pasta da skill é somente leitura para este agente).
