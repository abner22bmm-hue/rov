# Banca rodada 1 - Programador sênior

## 1. Resumo
Código em bom estado: `npm run check` com 0 erros, Lighthouse mobile 90 e desktop 97, console limpo na rolagem completa (desktop e celular, `?debug=1`), memória do motor estável em 3 rolagens de ida e volta e texto/números só em `copy.ts`/`site.ts`.
Nenhum achado GRAVE. O ponto mais sério é o cache `immutable` de 1 ano em URLs de frames/vídeos sem hash, que pode servir mídia velha quando o Tony trocar os vídeos. O resto é manutenção: config morta, conta de "cover" repetida com tamanhos fixos, efeitos que não são desligados quando o motor cai.

## 2. Achados

### ALTO-MÉDIO (classifico MÉDIO/ALTO por risco de operação)
**A1. MÉDIO (risco ALTO ao trocar vídeos) - Cache imutável de 1 ano em URLs sem hash**
- `vercel.json` põe `Cache-Control: public, max-age=31536000, immutable` em `/frames/*`, `/video/*` e `/keyframes/*`. Os arquivos são `/frames/desktop/S1/0001.webp`, `/video/L0.mp4`, `/video/L0.webp`; `manifest.json` (sob `/frames/`) e as URLs não carregam hash ou versão (`urlDoQuadro` em `src/scripts/engine/manifest.ts:55-60`). O hash que existe em `scripts/extract-frames.mjs:54-120` só serve de cache de build.
- Impacto: quando o Tony substituir um vídeo existente (ex.: refazer S4 ou L0), quem já visitou continua vendo os quadros antigos por até 1 ano, e a CDN da Vercel idem. S5-S9/LF são pastas novas e não sofrem; trocar o que já existe, sim. Só o fetch do manifest usa `cache: 'no-cache'`, o que ajuda no manifest, não nos quadros.
- Correção: pôr o hash do vídeo no caminho (`/frames/desktop/S1-<hash8>/0001.webp`, `/video/L0-<hash8>.mp4`), ou `max-age` curto para o que não tem hash. Basta mudar `path` no manifest, o motor já lê dali.

**A2. MÉDIO - Config morta e "duas fontes da verdade" em `src/config/motion.ts`**
- Nunca lidos em lugar nenhum de `src/` ou `scripts/` (grep): `motion.maxDecodedChapters` (:90, o `FrameStore` recebe `3` e `24/48` como literais em `motor.ts:92`), `motion.posterBreath`, `transitions.heroLockMs`, `transitions.flashInMs`, `transitions.flashOutMs` (os valores 250/400 estão literais em `transicao.ts:55-58`). Quem editar o config acha que mexe no comportamento e não mexe.
- Outros mortos: `Pintor.limpar()` (`pintor.ts:84`), `LinhaDoTempo.anterior()` (`linha-do-tempo.ts:106`), `manifestPlaceholder` exportado só usado no mesmo arquivo. `npm run check` dá 1 hint: parâmetro `trecho` sem uso em `degradeDoCapitulo` (`motor.ts:353`).
- Correção: apagar ou ligar de verdade (mover `3`, `24/48`, 250/400 para `motion`).

**A3. MÉDIO - A conta de "cover" (recorte e foco) está copiada em 3 lugares, com tamanho de quadro fixo no código**
- `pintor.ts:cobrir`/`cobrirComoCss`, `effects/orange-trail.ts:resize` (usa `fw = 1440, fh = 810` e `'S1'` literais, :84-92) e `effects/signal-rings.ts:resize` (`1920 * scale`, `1080`, :35-44). Se o `extract-frames` mudar `sizes` (`manifest.sizes` existe) ou o S1 for reordenado, rastro e anéis saem do lugar sem erro nenhum. É acoplamento escondido entre efeito e motor: o comentário "Mesma conta do Pintor.cobrir" é o único contrato.
- Correção: exportar um helper `retanguloCover(w, h, imgW, imgH, foco)` do engine e usar `manifest.sizes`/`manifest.loops` nos efeitos.

**A4. MÉDIO - `pararEfeitos()` nunca é chamado; efeitos continuam ativos se o motor cair**
- `src/pages/index.astro:104` só chama `iniciarEfeitos()`. Se a pessoa ligar "reduzir movimento" com a página aberta, `motor.destruir()` (`motor.ts:73-78`) roda, mas `rov-layers`, `halftone-clouds`, `entradas`, `faq-parallax` etc. ficam ligados e escutam `rov:*` que nunca mais vem. `orange-trail` e `signal-rings` tratam `reduced` por conta própria, os outros não. Também `motor.destruir()` não mata os ScrollTriggers do motor. Não é vazamento em uso normal (a página é única, sem navegação SPA), então fica em MÉDIO/BAIXO.
- Correção: chamar `pararEfeitos()` no mesmo ponto do `destruir()`.

**A5. BAIXO - Detalhes de listener/limpeza**
- `Header.astro:57-108` registra 6 listeners (`scroll`, `keydown`, `click` no document, `matchMedia change`) sem remoção. Aceitável numa página única, mas inconsistente com o resto, que remove tudo.
- `chapter-nav.ts` e `signal-rings.ts` só removem uma parte do que adicionam na contagem de grep, mas lendo o código tudo que importa é removido (sem vazamento real).
- `transicao.ts:animar` usa `requestAnimationFrame` sem guardar o id: se `destruir()` rodar durante uma transição, o laço termina sozinho em ≤800 ms (inofensivo).
- `motor.ts:106` `ScrollTrigger.update` fica em `lenis.on('scroll')` (destruído junto com o lenis, ok).

**A6. BAIXO - Fontes: 55 arquivos de fonte em `dist/_astro` (444 KB de `.woff` sem uso)**
- `@fontsource/*/NNN.css` importa todos os subsets (cyrillic, greek, vietnamese, latin-ext) e `.woff` + `.woff2`. O navegador só baixa o que o `unicode-range` pede (a primeira carga baixou só latin), então não pesa no usuário, mas incha `dist` e o CSS (`Base.*.css` = 42,8 KB / 20,6 KB gzip, 61% só de `@font-face`). Dá para importar só `latin-*.css` (`@fontsource/x/latin-400.css`), cortando o CSS pela metade.

**A7. BAIXO - Repositório carrega `_legado/` (14 MB, 130 arquivos) e `midia-originais/` (60 MB), fora da estrutura do CLAUDE.md**
- 74 MB rastreados no git, sem uso pelo build. Decisão de projeto; vale registrar em `DECISIONS.md` ou mover para fora do repo antes de crescer.

**A8. BAIXO - CSP com `connect-src 'self' https:`** (`vercel.json`) deixa o formulário falar com qualquer https. Necessário porque o webhook é variável de ambiente; trocar por o host do webhook quando existir.

## Medições

**Memória / vazamento (Chromium, 3 rolagens completas de ponta a ponta e volta, 120 passos cada, mais 300 saltos aleatórios)**
- `ImageBitmap` (envolvi `createImageBitmap` e `ImageBitmap.close` por init script): desktop criados 274, fechados 266 após 3 rodadas, vivos ao repouso 8 (≈41 MB, são pôsteres e quadros fixados); pico de vivos 26 (≈ 122 MB teóricos a 4,7 MB cada, dentro do teto `24 + fixado`). Após os saltos aleatórios: criados 432, fechados 427, vivos 5. Mobile: criados 365, fechados 357, vivos 8 (≈ 10 MB), pico 48. Sem crescimento entre rodadas: **sem vazamento de bitmaps**.
- Heap JS (CDP `Performance.getMetrics` com GC forçado) desktop: base 3,1 MB, após rodadas 3,5 / 4,5 / 4,6 MB; mobile 2,7 / 3,1 / 3,2 / 3,3 MB. `Nodes` 2450→2485 (+35, estável da rodada 2 para 3), `JSEventListeners` 122→118 (caiu), `Documents` 1. Sem listener acumulado.
- Canvases: 8 no total (palco, transição e 6 de efeitos/divisores); o maior é o do palco (1440x900 desktop, 585x1266 celular com DPR limitado a 1,5). Nenhum canvas grande retido; `NuvensMeioTom` libera a folha em `destruir()`.
- RSS do processo: medi mas descarto, está contaminado por outros revisores usando o mesmo Chromium na máquina (variou 1,9-2,5 GB sem tendência).
- `FrameStore`: teto de decodificados respeitado, `fixado` protegido, `manter()` aborta fetches e fecha bitmaps de trechos dispensados, `destruir()` limpa tudo. Bom.

**Peso**
- JS: um único bundle de 158.489 B (58.806 B gzip), mais 11 chunks de efeitos de 1-17 KB. CSS: 42.833 B + 33.505 B (20.591 + 6.349 B gzip).
- Primeira carga (bytes transferidos): desktop 236 KB até `load`, 1.393 KB em `load` + 2 s (inclui o loop L0 e começo do S1); celular 213 KB até `load`, 553 KB em `load` + 2 s. Depois de rolar tudo: 13,8 MB desktop, 4,6 MB celular.
- 10 maiores de `dist/`: `video/L0.mp4` 1,40 MB, `video/L2.mp4` 1,03 MB, `video/L2.webm` 906 KB, `video/L0.webm` 500 KB, `video/L0-m.mp4` 229 KB, `video/L2-m.webm` 199 KB, `video/L0-m.webm` 162 KB, o bundle JS 158 KB, `video/L2-m.mp4` 149 KB, `keyframes/S3-fim-1920.webp` 93 KB. `dist/` total 43 MB (frames 37 MB, em ~600+ arquivos pequenos).
- Fontes: 27 `.woff2` (4-26 KB cada) no `dist`, só o latin 800 do título é pré-carregado.

**Lighthouse** (cached `npx lighthouse` 13.6.0, Chromium do Playwright, `--headless --no-sandbox`, servindo o preview)
- Mobile: Performance 90, Acessibilidade 100, Boas práticas 100, SEO 100. FCP 0,9 s, LCP 3,4 s, TBT 160 ms, CLS 0, Speed Index 2,6 s, TTI 4,7 s, 553 KiB. Cumpre a meta de ≥ 85.
- Desktop: 97 / 100 / 100 / 100. FCP 0,2 s, LCP 1,2 s, TBT 0 ms, CLS 0, 1.393 KiB.
- Única recomendação relevante: ~26 KiB de JS não usado (GSAP/ScrollTrigger inteiros). Relatórios JSON ficaram no scratchpad da sessão (não no repo).

**Console** com `?debug=1` em rolagem completa, desktop 1440x900 e celular 390x844: 0 erros, 0 avisos, 0 `pageerror`.

**Tipos** `npm run check`: 0 erros, 0 avisos, 1 hint (A2).

**Aderência ao CLAUDE.md** (grep de acentos/literais em `components/`, `layouts/`, `pages/`, `effects/`): nenhum texto de interface hard-coded fora de `copy.ts`; só `'✓'` em `constellation-form.ts:43` e `'ROV'` como fallback em `rov-layers.ts:19`. Números/links só em `site.ts` (`wa.me` só em `linkWhatsApp`). Estrutura de pastas segue o esperado (extras: `src/lib/filme.ts`, `src/config/motion.ts`, `trilha-s1.ts`, `components/seo`).

## 3. O que está bom
- Motor com limites claros de memória (`ImageBitmap` fechado, decodificação em janela, download em dois níveis, teto por trecho), `destruir()` completo.
- Efeitos com contrato único `init → { destroy }`, carregados por import dinâmico; nenhum com `requestAnimationFrame` ou `IntersectionObserver` sem desligar.
- Primeira carga leve (213-236 KB até `load`), LCP/FCP bons, CLS 0, A11y/SEO/Boas práticas 100.
- Copy e config separados como o CLAUDE.md pede; flags para prova social; fallback para manifest ausente.
- Cabeçalhos de segurança e CSP presentes em `vercel.json`.
