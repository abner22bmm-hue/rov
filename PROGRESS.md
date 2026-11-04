# PROGRESS — site novo da ROV

Branch: `claude/festive-meitner-iw03tk` (a `main` continua com o site antigo, intacta).
Itens e ordem: `BACKLOG.md`. Decisões: `DECISIONS.md`. Travamentos: `BLOCKERS.md`. Despachos: `qa/dispatch-log.md`.

## Plano da noite (resumo)
1. **Fase 0:** base do projeto (feito na volta 01).
2. **Fase 1:** UI base, header e rodapé, as 13 seções com o texto final, `/privacidade` e SEO, integração sobre fundos estáticos.
3. **Fase 2:** motor de scroll (canvas, Lenis + ScrollTrigger, zonas de viagem, placeholder, debug).
4. **Fase 3:** pipeline de mídia com os 7 vídeos reais.
5. **Fase 4:** efeitos 0–9.
6. **Extras:** cues por quadro, transições dos loops e passada de inspiração conceitual.
7. **Fases 6–7:** conversão, acabamento, revisão independente e banca (`docs/BANCA.md`).

## Como rodar
```bash
npm install
npm run dev        # desenvolvimento
npm run build      # build de produção
npm run check      # tipos
npm run qa -- --out qa/screenshots/teste   # screenshots 1440×900 e 390×844 + erros de console
```

## Registro das voltas

### Volta 01 · 05:43 UTC · Fase 0 — base do projeto
- **Feito por:** Opus (estrutura, configs, tokens), GPT 6.1 Terra (`src/content/copy.ts`), Sonnet 5.5 (`scripts/qa.mjs`).
- **Revisado por:** Sonnet (copy.ts contra a SPEC: sem grave/alto), GPT 6.1 Sol (qa.mjs: 2 altos + 4 médios, corrigidos pelo Sonnet e testados).
- **O que mudou:**
  - Site antigo movido com `git mv` para `_legado/` (`docs/`, `site-antigo/`, `verificacao/`); nada apagado.
  - Projeto novo: Astro 7.4.5 + TypeScript 6, GSAP 3.15, Lenis 1.3, fontes `@fontsource` só nos pesos usados (Cormorant 300, Plus Jakarta 400/500/600/800, Allura 400, JetBrains Mono 400), `@astrojs/sitemap`.
  - `src/styles/tokens.css` (BRAND.md), `src/styles/base.css`, `src/layouts/Base.astro`, `src/pages/index.astro` (página vazia).
  - `src/content/copy.ts`: todo o texto da SPEC, com títulos em `Linha[]` e destaques laranja/manuscrita.
  - `src/config/site.ts`: dados reais de `rov.config.json` (CNPJ, WhatsApp, endereço), flags de prova, `linkWhatsApp()`.
  - `src/config/motion.ts`: ordem L0 → S1 → S1b → S2 → L2 → S3 → S4 → S5…S9 → LF, ritmo, emendas, placeholder.
  - `vercel.json`: cache longo de `/frames`, `/video`, `/keyframes`, `/_astro` e cabeçalhos de segurança (CSP, nosniff, Referrer-Policy, Permissions-Policy).
  - Scripts npm: `dev`, `build`, `preview`, `check`, `frames` e `mask` (vazios até a fase 3), `qa`.
- **Verificação:** `npm run build` ok (sem aviso); `npm run check` 0 erros, 0 avisos; `npm run qa` ok (0 erros de console, preview derrubado no fim); as 4 fontes carregam no Chromium.
- **Busca da identidade antiga** ("amber", "âmbar", "#F5A", "#FFB", "Fraunces", "Instrument"): **zero** no código do site novo e no `dist/`. Ocorrências só em `_legado/`, `instagram/` (pasta protegida, fora do site), no próprio texto da regra em `.claude/loop.md` e um falso positivo binário em `assets/videos/S2.mp4`.
- **Screenshots:** `qa/screenshots/volta-01/` (página vazia, azul `--sky`).
- **Próximo item:** 02 · UI base (Sonnet).

### Volta 02 · 06:10 UTC · UI base, privacidade/SEO, motor de scroll e pipeline (itens 02, 10, 12, 13, 14)
- **Feito por:** Sonnet 5.5 (UI base, pipeline), GPT 6.1 Terra (privacidade + SEO), Opus (motor de scroll, esqueleto da página, integração).
- **Revisado por:** GPT 6.1 Sol (UI: 2 altos de contraste; pipeline: 1 alto de cache; motor: 3 altos), Sonnet (privacidade/SEO: sem grave/alto). Todos os altos corrigidos, exceto a transição com meio-tom entre loop e trecho, que é o item 24.
- **O que mudou:**
  - `src/components/ui/`: Botao, Logo, CardVidro, Titulo (destaque laranja com "marca-texto" branco para contraste), Rotulo, CtaLeve, Secao.
  - `/privacidade` (texto do formulário reescrito e marcado para revisão), Open Graph 1200×630, JSON-LD Organization + LocalBusiness (sem telefone), robots.txt, sitemap.
  - `scripts/extract-frames.mjs`: normaliza qualquer vídeo (1920×1080, 24 fps, sem áudio), gera quadros webp desktop/mobile, loops sem emenda (mp4/webm/pôster), keyframes, manifest v2, fusão na emenda S3→S4 (SSIM 0,609, 3 quadros), cache idempotente e à prova de interrupção.
  - `src/scripts/engine/`: canvas fixo, Lenis + GSAP/ScrollTrigger, zonas de viagem medidas no DOM (S1b+S2 juntos), cover com focus, quadros comprimidos + janela decodificada, placeholder em degradê para S5–S9, tema por capítulo, loops L0/L2 (troca básica), rodapé (LF), movimento reduzido/sem JS, painel `?debug=1`.
  - `src/pages/index.astro`: palco + 12 seções (por enquanto só rótulo e título reais) + zonas de viagem com altura pela duração real.
- **Verificação:** build ok sem aviso; `astro check` 0/0; `npm run qa` ok (0 erros de console, 0 requisições com erro; cancelamentos propositais de quadros não contam); fallbacks de movimento reduzido e sem JS conferidos (keyframes parados, sem zonas, sem erros).
- **Screenshots:** `qa/screenshots/volta-02/` (desktop e mobile, 12 seções + página inteira).
- **Pendências conhecidas:** legibilidade do texto branco sobre céu claro (item 11, véu de leitura); recorte mobile do loop do hero (item 27); transição meio-tom dos loops (item 24); "ROV" da imagem OG em serifa genérica (baixo).
- **Próximo item:** 03 · Header + Rodapé, e seções 04–09 em paralelo (Sonnet).
