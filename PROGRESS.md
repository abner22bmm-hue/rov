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

## v16 (07/12/2026) — L0b no Hero, Mergulho (`S1`) → Pouso na Agência ROV (`S1b`), sem as 4 linhas verticais e 3 rodadas de suavidade/QA
- **Arquitetura v16 (originais em `assets/videos/novos/` preservados; v15 anteriores guardados em `assets/videos/versao-anterior/v15/`):**
  1. `L0` (`assets/videos/L0-hero-loop.mp4`, cópia de `novos/L0b-loop-rov-bando-1080p.mp4`): loop com letras 3D `"ROV"` e 3 andorinhas (`fadeSegundos: 0.25`, `loopFocus: [0.42, 0.5]`, `centros.L0: [0.39, 0.46]`).
  2. `S1` (`assets/videos/S1.mp4`, cópia de `novos/S-mergulho-nuvens-1080p.mp4`, `241` quadros, `24 fps`): entra logo após `S1:saida:L0`, mergulha pelas nuvens até a floresta (`section: null`).
  3. `S1b` (`assets/videos/S1b.mp4`, cópia de `novos/S-pouso-agencia-rov-1080p.mp4`, `193` quadros, `24 fps`): entra exatamente em seguida ao fim do `S1` (`seamBlend` 3 quadros, `SSIM 0.738`), pousa na fachada `"AGÊNCIA ROV"` em `#problema` (`cue pouso-no-fio` no quadro `156`, `fechar-branco` em `S1b:chegada:L3`).
  4. **4 linhas verticais removidas:** `hairline-grid` removido dos efeitos ativos em `src/scripts/effects/index.ts`.
  5. `S7–S9` e `LF` retornaram para placeholders (`#0077D9` + nuvens, `light-on-dark`) até vídeos definitivos do final da página.
- **3 rodadas de melhoria de suavidade e revisão de erros:** ver `DECISIONS.md` (07/12, v16) — redução de quadros lentos (`desempenho-transicao` e `v12-viagem` desktop `0` lentos33, mobile `3/2` lentos33 com `0` regressões), contraste AA (`1082/1082` caixas na meta, `0` falhas), remoção de `getComputedStyle` em `onUpdate` do `voo-continuo.ts`, aquecimento WebGL em duas etapas e revisão independente.
- **Para o Tony amanhã:**
  - Rodar localmente com `npm run dev` ou `npm run preview`.
  - Pendência de mídia restante apenas para a parte final da página (`S7`, `S8`, `S9`, `LF`, atualmente em placeholder azul).

## v15 (07/12/2026) — L4 (`L0b`), mergulho (`S7`) e pouso na Agência ROV (`S8`)
- Os 3 vídeos novos de `assets/videos/novos/` (originais preservados intactos) entraram após o `S6` (`#solucoes`), mantendo intactos `S5`, `S5b`, `S6` e o título visível `"Voe mais alto."`:
  1. `L4` (`assets/videos/L4-rov-bando-loop.mp4`, cópia de `novos/L0b-loop-rov-bando-1080p.mp4`): loop por trás de `#por-que` e `#prova`, com `fadeSegundos: 0.25` (6 quadros; elimina fantasma de asa dupla no fechamento). Chega pela ponte WebGL direta `S6:chegada:L4` (`120vh`) entre respiros de `60vh`.
  2. `S7` (`assets/videos/S7.mp4`, cópia de `novos/S-mergulho-nuvens-1080p.mp4`): `241` quadros a `24 fps` nativos (`10.04s`; `13M` desktop / `4.4M` mobile), sai de `L4` (`S7:saida:L4`) e mergulha até a floresta em `#pra-quem` e `#perguntas`.
  3. `S8` (`assets/videos/S8.mp4`, cópia de `novos/S-pouso-agencia-rov-1080p.mp4`): `193` quadros a `24 fps` nativos (`8.04s`; `24M` desktop / `7.1M` mobile), emendado com `3` quadros (`SSIM 0.738`) ao último do `S7`, pousando na `"AGÊNCIA ROV"` em `#contato`.
  4. `#rodape` (`LF` ainda placeholder): segura `S8-fim` misturado ao véu crepuscular `#0077D9` → `#0B2540` (alfa máximo `0.84`) via `progressoRodape`.
- Ajuste de contraste em `PraQuem.astro` e `Perguntas.astro`: `--faixa-cor: var(--leitura-forte)`, `color: var(--orange-cta-hover)` e `-webkit-text-stroke: 0` no tema claro do `S7`.
- Detalhes, alternativas descartadas e reversão em `DECISIONS.md` (07/12, v15), `assets/videos/README.md` e `docs/MOTION.md`.
- **Verificado após a edição final:** `npm run check` (`0` erros/avisos em 70 arquivos), `npm run build` (`1.62s`), `npm run test:pipeline` (`156.0s`, idempotente), `zonas-texto.mjs` (`69/69`), `v13-conteudo-continuo.mjs` (`desktop`/`mobile`/`mobile360` + `reduzido` sem vazios/sobreposições), `v12-fluxo.mjs` (`0` falhas nos pontos `20–28`, retorno ao `L0` e `reduzido`), `contraste.mjs` (`291` caixas normal + `140` reduzido, `0` abaixo da meta), `responsivo-acessibilidade.mjs` (`100/100`), `links-seo.mjs` (`89/89`), `formulario.mjs` (`13/13`) e `scripts/qa.mjs` (`28` screenshots, `0` erros). Capturas de antes/depois das emendas inspecionadas em `qa/screenshots/v15-videos-higgsfield/`.
- **Pendência para fechar o filme:** `LF-footer-loop.mp4` em `assets/videos/` para substituir o placeholder do `#rodape`.

## v14 (07/12/2026) — voo com o bando no lugar da subida para a cidade
- O S6 agora é o vídeo `assets/videos/novos/S6-voo-bando.mp4`: depois do voo nas nuvens, a mesma andorinha segue e o bando se junta, sem o salto para a cidade e o fio de poste. Detalhes e como reverter: `DECISIONS.md` (07/12).
- "Soluções" ganhou o título visível "Voe mais alto." (antes era o letreiro dentro do vídeo).
- Verificado: `npm run check` (0 erros), `npm run build`, `npm run test:pipeline` (tudo ok), `qa/tests/v13-conteudo-continuo.mjs` (desktop, 390 e 360 px, 51 passos cada, sem tela vazia nem sobreposição) e `qa/tests/v12-fluxo.mjs` (ok). Capturas em `qa/screenshots/v14-voo-bando/`.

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

### Volta 03 · 06:45 UTC · Header, rodapé e as 13 seções (itens 03–09 e 11) + transições e cues no motor
- **Feito por:** Sonnet 5.5 (header/rodapé; hero, problema, ROV faz, módulos; como funciona, soluções, por que, prova), GPT 6.1 Terra (pra quem é, perguntas, contato/formulário), Opus (integração, `Secao` com fundo de reserva, transições com nuvem de meio-tom, cues, placeholder azul legível).
- **Revisado por:** GPT 6.1 Sol (seções do Sonnet: 3 altos de contraste/fallback, todos corrigidos) e Sonnet (seções do Terra: sem grave/alto; 1 médio de rolagem horizontal corrigido com `overflow-x: clip`).
- **O que mudou:**
  - Página completa com o texto final da SPEC: header fixo com gaveta no mobile, 13 seções, rodapé com ROV gigante e linha legal com a razão social real.
  - Contraste: `.veu` (halo de leitura) e `--glass-card` nos cards; destaque laranja com marca-texto branco sobre os capítulos azuis.
  - Motor: transição de meio-tom hero ↔ S1 (com trava de 0,8 s só saindo do hero), L2 e LF (curta, sem trava); cues `rov:cue` (S2 pouso no fio; S4 módulos 1–3); degradês dos placeholders em azuis médios (texto branco legível).
- **Verificação:** build sem aviso; `astro check` 0/0; `npm run qa` ok (0 erros); acordeão exclusivo e validação do formulário testados no Playwright; sem rolagem horizontal real em 360/390/768/1440.
- **Screenshots:** `qa/screenshots/volta-03/` (desktop e mobile das 13 seções).
- **Pendências conhecidas:** recorte mobile do hero (item 27); transição L2 ainda não verificada quadro a quadro (item 24 segue aberto); entradas de texto e efeitos (fase 4).
- **Próximo item:** volta 04 — efeitos 1–9 (Codex Sol/Terra), máscara do hero e teste do pipeline (item 15, Sonnet), entradas GSAP ligadas aos cues (item 23, Sonnet), efeito 0 (Opus).

### Volta 04 · 07:00 UTC · Efeitos 0–9, entradas sincronizadas com o vídeo, máscara do hero, conversão (itens 15–21, 23, 24, 26)
- **Feito por:** GPT 6.1 Sol (nuvens de meio-tom; manuscrita + croqui; parallax do FAQ + constelação), GPT 6.1 Terra (anéis + rastro; grade + navegação de capítulos), Sonnet 5.5 (máscara + teste do pipeline; entradas GSAP + cues + botão magnético; envio do formulário), Opus (efeito 0 "ROV em camadas", registro de efeitos, seção de módulos fixada no S4, transições, integração).
- **Revisado por:** Sonnet (efeitos do Codex: 1 alto na navegação de capítulos — corrigido), GPT 6.1 Sol (trabalho do Sonnet e do Opus: 2 altos nas entradas e 2 altos no formulário — corrigidos pelos autores; 2 médios do Opus corrigidos).
- **O que mudou:**
  - Hero: "ROV" gigante em serifa fina com as duas andorinhas da frente passando na frente das letras (máscara do rembg alinhada ao recorte do vídeo); anéis de sinal saindo da andorinha guia; texto ancorado embaixo, como no mockup escolhido.
  - S1: rastro laranja; transição de meio-tom hero ↔ S1 e na entrada/saída do loop L2 (verificadas quadro a quadro, nos dois sentidos).
  - Seção 2: o "visto há 14 h" entra no cue `pouso-no-fio`.
  - Módulos: no desktop a seção fica fixada enquanto o S4 toca; cada card entra quando uma andorinha entra no bando (cues `modulo-1/2/3`), e saem ao rolar de volta.
  - Como funciona: "medida" se escreve; croqui técnico da andorinha se desenha com o scroll e acende as etapas 01–05.
  - Perguntas: "perguntar" se escreve; cards com parallax leve e destaque ao abrir.
  - Contato: constelação de estrelas que acendem com os campos válidos; envio com máscara de telefone, validação (DDD real), webhook opcional e WhatsApp com a mensagem pronta; sem JS, só o link do WhatsApp (sem dados na URL).
  - Grade fina com estrelas, navegação de capítulos à esquerda (desktop), botões magnéticos, meio-tom no rodapé.
  - `npm run mask` (rembg) e `npm run test:pipeline` (teste de ponta a ponta com vídeo sintético, ok em 35 s).
- **Verificação:** build sem aviso; `astro check` 0/0/0; `npm run qa` ok (0 erros); custo medido dos efeitos 1–5 ≤ 0,23 ms/quadro.
- **Screenshots:** `qa/screenshots/volta-04/` (desktop e mobile + `transicao-hero-S1.jpg`, `transicao-L2-ida-e-volta.jpg`, `modulos-cues-S4.jpg`, `hero-rov-camadas.jpg`).
- **Pendências conhecidas:** picos de 17–31 ms no desenho do motor durante a rolagem (item 22); rastro laranja curto demais (medir a trajetória real da andorinha no S1); "role para ver como" fraco sobre as nuvens; recorte mobile do hero (item 27).
- **Próximo item:** 22 (desempenho do motor e integração dos efeitos), 25 (passada de inspiração conceitual), 27 (mobile, acessibilidade, Lighthouse).

### Volta 05 · 07:20 UTC · Desempenho, acabamento mobile e acessibilidade (itens 22, 25, 27)
- **Feito por:** Opus (medição da rolagem, desfoque mais leve, foco dos loops alinhado, `--tint` animável, evento `rov:quadro`), Sonnet 5.5 (item 27: acessibilidade, mobile, carregamento, Lighthouse; rastro laranja com a trajetória medida).
- **Revisado por:** GPT 6.1 Sol (duas revisões: sem grave/alto; médios aplicados — rastro preso ao quadro desenhado, medidas sem a barra de rolagem, pílula do hero mais opaca, preload só na página inicial).
- **Números:**
  - Rolagem completa (Chromium headless, 1440×900): desenho do motor 0,27 ms (mediana); quadros > 17 ms 361 → 174 e tarefas longas 27 → 1 com o desfoque mais leve.
  - Lighthouse (build local): mobile **Performance 100**, LCP 0,9 s, CLS 0, TBT 20 ms, Acessibilidade 100, Boas práticas 100, SEO 100; desktop 100/100/100/100 (LCP 0,2 s).
  - axe-core: 0 violações em 1440×900, 390×844 e 360×640.
- **O que mudou:**
  - Anel de foco triplo (visível sobre céu, nuvem e vidro); textos ≥ 16 px no mobile; áreas de toque ≥ 44 px; sem rolagem horizontal real (halo do `.veu` limitado ao gutter); "role para ver como" em pílula legível; ROV gigante do hero cabe no celular.
  - Preload da fonte do título e do pôster do hero (só na home); favicon.
  - Vídeo, pôster, máscara do ROV e anéis com o mesmo recorte (andorinha guia não fica mais cortada no celular).
  - Cor de apoio (`--tint`) muda suave entre capítulos (header, grade, vidro).
- **Screenshots:** `qa/screenshots/volta-05/`.
- **Pendências conhecidas (para o Tony decidir):** o rastro laranja é curto porque a câmera do vídeo acompanha a andorinha (um "mergulho longo" exigiria uma trajetória inventada); a asa da andorinha guia às vezes passa da máscara quando bate muito alto.
- **Próximo item:** 28 · revisão independente contra SPEC, BRAND e MOTION.

### Volta 06 · 07:52 UTC · Revisão independente contra SPEC, BRAND e MOTION (item 28)
- **Revisores (sem ter escrito o código):**
  - SPEC: Sonnet 5.5. Sem grave/alto; médios aplicados (CTA leve nas seções 6 e 8).
  - BRAND: Sonnet 5.5. 4 altos.
  - MOTION: Sonnet 5.5 no lugar do GPT 6.1 Sol, porque o Codex atingiu o limite de uso (ver BLOCKERS). 1 alto e 8 médios.
  - Relatórios em `qa/revisao-28/`.
- **Feito por:**
  - Opus: motor, contraste no céu e integração.
  - Sonnet 5.5: correções da BRAND em 2 rodadas e divisores de meio-tom, em worktrees separadas.
- **Revisado por:** Sonnet 5.5 em contexto novo (motor e divisores). Sem grave/alto; médios corrigidos (`qa/revisao-28/v06-revisao-motor.md`).
- **Números:**
  - Primeira carga até `load` + 2 s: desktop 5,42 → 1,40 MB; celular 1,31 → 0,54 MB.
  - Rolagem rápida, desktop: 6,9 → 5,6 MB.
  - Contraste medido por pixel:
    - hero 1,3–3,1 → 5,3–9,4:1;
    - texto pequeno nas seções 4–8 e no rodapé 3,2–3,7 → ≥ 4,5:1;
    - header ≥ 5,5:1.
  - QA: 28 screenshots, 0 erros de console.
- **O que mudou:**
  - **Motor:**
    - quadros em dois níveis (esparso/completo); o S1 só baixa inteiro na primeira interação ou 5 s depois do load;
    - o fundo de reserva só baixa no hero;
    - pôster e keyframe sem download duplicado;
    - céu dos trechos sem vídeo com nuvens de meio-tom animadas pelo scroll e crossfade;
    - rodapé sem corte depois do S9;
    - rolagem rápida baixa só o esparso.
  - **Hero:** o ROV gigante não encosta mais no título; véu de leitura próprio; dica de rolagem em vidro claro no canto.
  - **Header:** sem as manchas, com véu de largura total.
  - **Laranja só onde importa:**
    - a navegação de capítulos fica branca;
    - a pílula do header fica escura nos capítulos claros;
    - o selo "Mais completo" sai do laranja.
  - **Rodapé:** linha legal sem pontos atrás.
  - **Divisores de meio-tom** na entrada de Soluções, Por que, Pra quem e Contato.
  - **Títulos com marca-texto:** entrelinha 1,2 (a caixa cobria a linha de cima em "Por que").
- **Screenshots:** `qa/screenshots/volta-06/` (`final/`, `brand/`, `brand-2/`, `divisores/`, `revisao-motor/`).
- **Melhorias sugeridas (médias/baixas, sem bloquear):**
  - banding leve nos quadros WebP q80; q88 custaria +60% de peso;
  - céu do vídeo mais escuro que o mockup (o próprio vídeo é assim; uma correção de cor no pipeline é decisão visual);
  - folha de nuvens sem DPR (pontos levemente macios em retina);
  - download com falha não é refeito (o quadro vizinho cobre);
  - pontos dos divisores passam atrás do rótulo "CAP." em S7/S9;
  - conjunto de quadros não troca ao cruzar 820 px girando um tablet;
  - documentação do MOTION desatualizada em nomes de arquivos;
  - grade sem a linha horizontal por seção;
  - botão de envio do formulário não é magnético.
- **Próximo item:** 29 · banca de `docs/BANCA.md` (rodada 1).

### Volta 07 · 09:40 UTC · Banca de revisão final (item 29): REPROVADO na rodada 1, APROVADO na rodada 2
- **Banca:**
  - Hacker, Usuário confuso, Usuário mais velho e Programador sênior, mais o Chefe, cada um em contexto novo e sem ter escrito o código.
  - Os papéis do GPT 6.1 Sol foram para o Sonnet 5.5 por causa do limite de uso do Codex; ver BLOCKERS e DECISIONS.
  - Relatórios em `qa/banca/rodada-1/` e `qa/banca/rodada-2/`.
- **Rodada 1 — REPROVADO.** Quatro altos de acessibilidade (regra 10):
  - B1: texto do hero escuro sobre o véu escuro ao começar a rolar.
  - B2: texto branco sobre o céu claro em Módulos e Problema.
  - B3: contraste no modo movimento reduzido.
  - B4: Tab não chegava ao FAQ nem ao formulário.
- **Correções:**
  - **Opus:**
    - tema do 1º trecho;
    - véu de leitura retangular esfumado e vidro mais escuro;
    - página parada com céu fundo, véu por seção e emendas suaves;
    - rótulos de 15 px;
    - fontes fora de `data:` (CSP);
    - `?v=` nas URLs de mídia;
    - config morta;
    - varredura `scripts/contraste.mjs`.
  - **Sonnet:**
    - componentes: marca-texto nos 2 temas, CTA dos Módulos, FAQ, croqui, hero claro, celular deitado, menu que trava a rolagem, clique duplo;
    - teclado: entradas só com opacidade e revelação no foco.
- **Rodada 2 — APROVADO.**
  - B1–B4 resolvidos.
  - Contraste: 0 textos abaixo de AA em 1132 caixas (normal) e 1035 (reduzido).
  - Hacker: CSP real sem violações, `npm audit` 0.
  - Memória sem vazamento.
  - O único médio recomendado (M1: o foco brigava com as âncoras) foi corrigido pelo Opus e testado com os critérios do Chefe.
- **Screenshots:** `qa/screenshots/volta-07/` (`final/`, `componentes/`, `teclado/`) e as evidências da banca.
- **Melhorias sugeridas pela banca (médio/baixo, não bloqueiam):**
  - **Nuvem branca das transições:** forte para quem é sensível a luz (decisão visual; ver "Para o Tony amanhã").
  - **"role para ver como"** soa cortado, apontado por 3 revisores. Sugestão: "role para ver como funciona". O texto é da SPEC.
  - **CSP:** trocar `'unsafe-inline'` por hash do único script inline; `connect-src` com a origem exata do webhook.
  - **Webhook de leads:** `PUBLIC_LEAD_WEBHOOK` é público quando preenchido; o endpoint precisa de limite de taxa e validação no servidor.
  - **Letras e alvos pequenos:**
    - números 01–05 e "21:47" com 12 px; corpo em 17 px (18 seria mais confortável);
    - navegação lateral com 26×24 px; link da privacidade com 21 px de altura;
    - header quebra a pílula em zoom de 200% com 195 px.
  - **Formulário:** foco no campo errado após clique duplo no desktop; mensagem de erro repetida no status; no celular o envio troca a aba para o WhatsApp.
  - **Celular deitado muito baixo** (740×360): corta 7 px do botão do hero.
  - **Contraste no limite:** parágrafo dos Módulos a 4,38:1 em um ponto de rolagem.
  - **Código e configuração:**
    - conta de "cover" repetida em `orange-trail` e `signal-rings`;
    - `pararEfeitos()` sem chamada;
    - `temManifest` sem uso;
    - COOP e HSTS preload;
    - privacidade citando WhatsApp/Meta na transferência internacional.
  - **Lighthouse mobile** oscilou entre 74 e 92 (mediana 85) com a máquina carregada; medir de novo com ela ociosa (item 30).
- **Próximo item:** 30 · avaliação final com Fable 5.1.

### Volta 08 · 11:00 UTC · Avaliação final com Fable 5.1 (item 30) e encerramento
- **Avaliador:** Fable 5.1, independente. Só mediu e recomendou, sem alterar código. Relatório em `qa/avaliacao-fable/RELATORIO.md`, com as gravações `qa/avaliacao-fable/rolagem-desktop.webm` e `qa/avaliacao-fable/rolagem-mobile.webm` e as folhas de contato na mesma pasta.
- **Números principais:**
  - Primeira carga: 1,35 MB no desktop e 0,53 MB no celular.
  - Lighthouse celular: 92, LCP 3,3 s, CLS 0. Desktop: 97, LCP 1,2 s.
  - Desenho do motor: p50 de 0,2 ms no desktop e 1,0 ms no celular com CPU 4×.
  - Sem vazamento de memória e sem aquecimento em 5 rolagens seguidas no celular.
  - Transições sem pulo de imagem nos dois sentidos. 0 erros de console.
- **Aplicado (só desempenho, nada visível):**
  - Imports dos efeitos antecipados em paralelo e preload da fonte do ROV gigante.
  - Feito pelo GPT 6.1 Sol (Codex), revisado pelo Opus.
  - LCP do celular 3.503 → 3.329 ms; Performance 90 → 92. A tabela antes × depois está no fim do relatório.
- **Verificação final:**
  - `npm run build` e `npm run check` com 0/0/0.
  - `node scripts/qa.mjs`: 28 screenshots, 0 erros.
  - Rolagem de ponta a ponta rápida e lenta, desktop e celular: 0 erros, canvas nunca vazio.
  - Contraste AA: 0 textos abaixo da meta, normal e reduzido.
  - Teclado e âncoras OK.
- **Screenshots:** `qa/screenshots/volta-08/`.
- **Estado do BACKLOG:** todos os itens marcados; banca APROVADA na rodada 2; avaliação final concluída. Loop encerrado.

### Volta v11 · 05/11 · Banca encerrada + transição preta, texto sobre os vídeos, design
- **Banca de testes (qa/banca/RESUMO.md):** rodada 2 revisão APROVADA (B4); rodada 3 APROVADA (5 testadores Gemini 3.8
  Flash, 0 GRAVE/ALTO; o Codex bateu o limite e o Tony mandou trocar). B1–B4 juntos na branch principal.
- **Plano:** Fable 5.1 (4 leitores → rascunho → 4 críticas → versão melhorada) em `qa/tarefas/v11-plano.md`;
  parâmetros da transição do Gemini 4 Argon em `qa/tarefas/v11-argon.md`.
- **Execução** (construtores Sonnet 5.5 / GPT 6.1 Sol / Gemini 3.8 Flash; revisores independentes Gemini 3.8 Flash):
  - Fase 1 — transição loop ↔ filme PRETA, 200vh, linear: a imagem se desfaz em meio-tom, apaga no preto com poeira e
    um ponto laranja (semente), e a cena seguinte nasce de uma fenda. Trava do loop, filme só a 100 %, reversível,
    rede lenta segura no preto (capturas 11/11). Celular CPU 4×: 9,8 % de quadros lentos na transição (antes 29,5 %).
  - Fase 2 — o texto corre sobre os vídeos do scroll (zonas com altura pelo texto, mínimo 4 telas por 8 s), L2 só em
    "O problema", Módulos ligados aos cues do S4, âncoras pousam fora das faixas, S5–S9 sobre o degradê.
  - Fase 3 — design: componentes (faixa por linha, chapter-nav sem sobrepor, realce fino no laranja, conversa sem card
    vazio) e seções sem véus de bloco; hero com apoio local mínimo (sem ele o AA reprova).
- **Verificação:** build sem warning; astro check 0/0; zonas-texto 61/61; regressão B1–B3 36/36; B4 17/17; responsivo
  94/94; formulário 13/13; links 62/70 (M9 conhecido); Lighthouse mobile 88–89 / 100 / 100 / 100 (astro preview).
  Prints em `qa/screenshots/v11-fase-1/`, relatórios em `qa/screenshots/v11-fase-2/`.

## Para o Tony amanhã

### v11 (05/11) — o que conferir primeiro
- **Publicado** na Vercel em produção (deploy `rov-9nj36w9bn…` com os ajustes finos do Argon, Ready/Production). Daqui não deu
  para abrir o rov-ochre.vercel.app: a rede desta sessão bloqueia `*.vercel.app`. Abra o site e confira a transição
  preta (hero → S1 e S2 → "O problema"), o texto correndo sobre os vídeos e as caixas novas.
- **Revisão final:** Gemini 3.8 Flash (agy), por pedido do Tony no lugar do GPT 6.1 Sol: APROVADA, 0 GRAVE/ALTO (`qa/tarefas/v11-revisao-final.md`).
- **Transição × pear.no:** o Argon comparou as capturas com a referência: "MAIS PERTO" (qa/tarefas/v11-argon-parecer.md).
  Os 3 ajustes finos dele (degrau inicial mais visível, fenda um pouco antes, semente laranja mais grossa) foram
  aplicados por ele mesmo (passo 1e) e publicados; capturas 11/11, celular 6,2 % de quadros lentos.
- **Hero:** ficou um apoio escuro local atrás do texto; sem ele o contraste AA do hero reprova (regra 10).
- **Viagem do hero** sem texto usa o mesmo mínimo (4 telas por 8 s); para encurtar, baixe
  `travelVhPerSecondSemTexto` em `src/config/motion.ts`.
- **Lighthouse mobile:** 88–89 medido com `astro preview` (com compressão, como a Vercel).


### O que ver primeiro
1. **Rode o site** (comandos abaixo), abra `http://127.0.0.1:4329/` e role do topo ao rodapé. Primeiro devagar, depois rápido e voltando para cima. Com `?debug=1` no fim do endereço aparece um painel com o trecho e o quadro do vídeo.
2. **Assista às gravações da avaliação final:** `qa/avaliacao-fable/rolagem-desktop.webm` e `qa/avaliacao-fable/rolagem-mobile.webm`. Leia o resumo do `qa/avaliacao-fable/RELATORIO.md`.
3. **Veja o veredito da banca:** `qa/banca/rodada-2/chefe.md`, que aprovou depois de reprovar na rodada 1 por contraste e teclado. Todo o histórico de decisões está em `DECISIONS.md`.

### Comandos para rodar localmente
```bash
npm install
```
```bash
npm run frames
```
```bash
npm run build
```
```bash
npm run preview
```
(`npm run dev` também funciona para mexer com recarga automática. `npm run check` confere os tipos. `npm run qa` tira as screenshots por seção.)

### O que depende de você
- **Vídeos que faltam:** `S5.mp4`, `S6.mp4`, `S7.mp4`, `S8.mp4`, `S9.mp4` e `LF-footer-loop.mp4` em `assets/videos/`. Depois rode `npm run frames`; o site passa a usá-los sem mudar código. Hoje esses trechos (do cap. 3 ao rodapé) ficam em placeholder: céu azul com nuvens de pontinhos. Esse é o maior salto de qualidade possível agora (ver sugestão 1 do Fable).
- **Número do agente de demonstração:** `demoAgentNumber` em `src/config/site.ts`. Vazio, os botões de demo usam o WhatsApp de contato.
- **Link do Instagram:** `instagram` em `src/config/site.ts`. Vazio, o link não aparece.
- **Foto real do fundador:** `founder.photo` em `src/config/site.ts`.
- **Textos para revisar:**
  - a resposta "E os dados dos meus clientes?" do FAQ (`src/content/copy.ts`, marcada `// REVISAR COM O TONY`);
  - o trecho do formulário na política de privacidade (`content/legal/politica-de-privacidade.md`, marcado `REVISAR COM O TONY`);
  - "role para ver como" no hero, que vem da SPEC e soou cortado para 3 revisores da banca e para o Fable. Sugestão: "role para ver como funciona".
- **Webhook de leads** (opcional): se quiser registrar os contatos do formulário, defina `PUBLIC_LEAD_WEBHOOK`. A URL fica pública no site, então o endpoint precisa de limite de taxa e validação no servidor.
- **Codex:** o plano do ChatGPT atingiu o limite de uso durante a noite; o Sonnet cobriu os papéis do GPT 6.1 até as 10h26 (ver `BLOCKERS.md`).
- **Decisões de visual que tomei e você pode querer rever:**
  - Para cumprir o contraste AA (regra 10), há um véu escuro atrás dos blocos de texto e vidro mais escuro nos cards. O site ficou um pouco menos "claro e vibrante" que o mockup.
  - O céu dos trechos sem vídeo ficou no azul mais fundo da paleta (#0077D9).
  - O rastro laranja do S1 é curto, porque a câmera acompanha a andorinha.
  - A nuvem branca das transições (hero↔S1 e loop da seção 2) é a do MOTION; dois revisores acharam forte.

### Sugestões do Fable para aprovar (não aplicadas: mudam visual, animação, ritmo, cor ou texto)
Em ordem de impacto, com a evidência em `qa/avaliacao-fable/`:
1. **Dar vida à segunda metade da página (S5–S9 e rodapé)** — cor/animação, esforço médio. Hoje é azul liso com a mesma onda de pontinhos. A solução definitiva são os vídeos. Até lá: imagens paradas de céu como keyframes (o crossfade com zoom já existe), 2 ou 3 desenhos diferentes de nuvem por trecho e um degradê de verdade. Evidência: `qa/avaliacao-fable/folha-video-desktop.jpg`, `qa/avaliacao-fable/folha-secoes-desktop.jpg`, `qa/avaliacao-fable/secoes-desktop/`.
2. **No celular, o texto cobre a andorinha no hero e no cap. 1** — visual, esforço baixo/médio. Mudar o enquadramento do vídeo no celular (`loopFocus`) ou encurtar o véu. Evidência: `qa/avaliacao-fable/carga-mobile-4g-cpu4x-hero-load2s.jpg`, `qa/avaliacao-fable/secoes-mobile/01-inicio.jpg`, `qa/avaliacao-fable/secoes-mobile/03-problema.jpg`.
3. **Seção de respiro com 100% da tela em vez de 60%** — ritmo, esforço baixo. É um bug de especificidade de CSS: depois do mergulho o quadro fica parado por uns 900 px. Corrigir encurta a página. Evidência: `qa/avaliacao-fable/folha-video-desktop-inicio.jpg` (0:09–0:15).
4. **Véus retangulares parecem "manchas" sobre o céu liso dos placeholders** — cor, esforço baixo. Nos trechos sem vídeo, o véu e o vidro mais leves bastariam, com um céu um pouco mais escuro. Evidência: `qa/avaliacao-fable/secoes-desktop/06-como-funciona.jpg`, `08-por-que.jpg`, `10-pra-quem.jpg`, `12-contato.jpg`.
5. **LCP do celular ainda em 3,3 s** (meta 2,5 s) — desempenho com risco visual, esforço baixo/médio. Desenhar o "ROV" gigante já no HTML, em vez de criá-lo por JS, ganharia de 0,5 a 0,9 s, mas o tamanho dele pode ajustar logo depois da carga. Evidência: Lighthouse no relatório, seção 2.3.
6. **Flash branco liso em celulares de 4 núcleos** (muitos Android e iPhone) — animação/cor, esforço baixo. Usar a nuvem de pontinhos mais aberta ou um tom azul-claro em vez de branco. Evidência: `qa/avaliacao-fable/transicao-mobile-hero-S1-desce.jpg`, `qa/avaliacao-fable/transicao-mobile-S2-L2-entra-desce.jpg`.
7. **Celular lento: vidro com desfoque, sombras e divisores animados pesam na rolagem** — desempenho que muda o visual, esforço médio. No celular: vidro sólido, divisores parados, sombra só nos títulos. Validar num aparelho real. Evidência: relatório, seção 2.4.
8. **O filme corre rápido** (18vh por segundo de vídeo) — ritmo, esforço baixo. Subir para 24–28vh/s, pelo menos no S2/S3, deixa a cena do fio respirar. Evidência: relatório, seção 2.4; `qa/avaliacao-fable/folha-video-desktop-inicio.jpg`.
9. **Croqui técnico do cap. 3 tímido** — visual/animação, esforço médio. Vetorizar da andorinha real, com cotas e 5 chamadas ligadas às etapas. Evidência: `qa/avaliacao-fable/secoes-desktop/06-como-funciona.jpg`.
10. **O título do hero cruza o "ROV" fixo antes da transição** — ritmo/visual, esforço baixo. Apagar o ROV nos primeiros 300 px de rolagem.
11. **Textos:** "role para ver como" e a resposta do FAQ sobre dados (ver acima).
12. **"✦ ✦ ✦" soltos no formulário do celular** — visual, esforço baixo. Evidência: `qa/avaliacao-fable/secoes-mobile/12-contato.jpg`.
13. **Fontes e JS:** Jakarta 300 só no logo e Allura inteira para 2 palavras. Ganho de 40–60 KB, mas mexe nas fontes.
14. **Picos ao liberar quadros da memória em celular lento** — desempenho, esforço baixo, impacto baixo.
15. **Cards de vidro escuro sobre fotos claras (cap. 1 e 2)** — cor, esforço baixo. Vidro branco leitoso com texto escuro nos capítulos claros. Evidência: `qa/avaliacao-fable/secoes-desktop/03-problema.jpg`, `04-a-rov.jpg`.

### Melhorias sugeridas pela banca (médias/baixas, não bloquearam)
Lista completa na entrada da volta 07 acima e em `qa/banca/rodada-2/chefe.md`. As principais:
- CSP sem `'unsafe-inline'`, com o hash do único script inline;
- letras de 12 px em "01–05" e "21:47";
- alvos pequenos na navegação lateral do desktop;
- foco do formulário depois de clique duplo;
- celular deitado muito baixo (740×360).


## v12: hero novo
- Vídeo L0 novo com o ROV embutido; camada ROV do site desligada; frames e keyframes regenerados (`npm run frames`).
- Hero refeito conforme o print do Tony: título 2 linhas enorme (branco + "primeiro." laranja), subtítulo numa linha, um botão "Quero meu agente →", sem indicador de scroll nem segundo botão; véus azul-escuros para o contraste AA.
- Verificação: build e `astro check` sem erro; `npm run qa` OK; `scripts/contraste.mjs` 0 abaixo da meta. Screenshots em `qa/screenshots/v12-hero/`.
- Para testar: `npm run build && npm run preview`.
- Ajuste fino: escurecimento só atrás do texto (elipse no canto inferior esquerdo), nuvens da direita claras; header com pílulas de vidro escuro atrás dos links (desktop).

## v12 (06/11): S5 estendido, Soluções "Voe mais alto" e fluxo completo
- S1 trocado pela versão de 838 quadros. S5 estendido (`assets/videos/S5.mp4`, 433 quadros a 30 fps) dividido por configuração em S5 (quadros 0–160) e S6 (160–432); motor com `recorte`/`arquivo` e `data-zona-fim="topo"`.
- Soluções reescrita (cards de vidro abaixo do letreiro "VOE MAIS ALTO", que é do vídeo), frase nova no croqui e véu mais leve na Reativação.
- Verificação: build sem warning, `astro check` 0/0/0, `test:pipeline` ok, `zonas-texto` 63/63, `qa.mjs` OK, `qa/tests/v12-fluxo.mjs` sem falhas (1440×900 e 390×844, ida e volta, movimento reduzido). Prints em `qa/screenshots/v12-fluxo/`.

## v12 (13/11): S1 novo (50 fps, 759 quadros), suavidade do motor e ajuste subpixel
- `assets/videos/S1.mp4` substituído por cópia de `assets/videos/novos/S1-novo-1105.mp4` (1920×1080, 50 fps nativo, 15,18 s, 759 quadros, áudio descartado na normalização); S1 v12b (60 fps, 838 quadros) preservado em `assets/videos/versao-anterior/v12b/S1.mp4`.
- `src/config/motion.ts`: S1 com `fps: { desktop: 50, mobile: 25 }` (759 quadros / 46,4 MB no desktop; 380 quadros / 7,7 MB no celular, divisor exato de 50 sem judder), sem `pularInicio` (`YAVG = 167,89` no quadro 0), cue `pouso-no-fio` no quadro **685**, `focus: [0.58, 0.38]`, `vhPorSegundo: 80` (~12,1 telas), `suavizacao.tauMs` reduzido para `{ desktop: 60, mobile: 120 }`.
- Pipeline e motor: WebP `q: 85 / 78` (`keyframes` 85) em `scripts/extract-frames.mjs`; `PREFETCH` `6 → 12`, `CONCORRENCIA_DECODIFICACAO` `3 → 4`, enfileiramento reverso LIFO antes de drenar e cache LRU em `src/scripts/engine/frames.ts`; `pintarQuadro` em `pintor.ts`/`motor.ts` para pular `drawImage` quando o quadro/mistura não muda; medição por `rect.bottom` e `Math.floor` em `fimNoTopo` em `src/scripts/engine/linha-do-tempo.ts` (corrige subpixel no celular ao alinhar `#solucoes` ao topo).
- Emendas: `L0 → S1` (`SSIM = 0,757` no quadro 0 normalizado) coberta por `padrao`; `S1 → L3` continua usando a líquida WebGL `fechar-branco` sobre o espaçador porque o quadro 758 termina na loja ao pôr do sol (`YAVG = 105,39`, base de `#problema`). Documentado em `DECISIONS.md` e `assets/videos/README.md`.
- Verificação (build novo): `npm run frames -- --force --only S1` OK (759 desk / 380 mob, 15,18 s), `npm run test:pipeline` OK, `npm run check` (0 erros), `npm run build` OK, `npm run qa` OK, `zonas-texto.mjs` 63/63, `transicao-liquida.mjs` OK, `v12-viagem.mjs` OK (`saltoMax 1` desktop e mobile, 0 regressões na ida), `v12-fluxo.mjs` OK (desktop e mobile sem falhas).

## v12 (13/11): Mais quadros no S1 (50 fps no celular) e ajustes de fluidez do motor
- Avaliação empírica de `ffmpeg minterpolate` (`mi_mode=mci`, várias opções) e `framerate` a 100 fps em trechos reais de `S1.mp4`: `minterpolate` gerou warping/quebra em macroblocos 16×16 no poste, casas, letra `R` e cauda da andorinha, e `framerate` gerou dupla exposição fantasma; abordagem descartada em favor de quadros limpos.
- `src/config/motion.ts` e `scripts/extract-frames.mjs`: adicionado `ChapterConfig.webp` por trecho/tela; `S1` passa a `fps: { desktop: 50, mobile: 50 }` com `webp.mobile: { w: 640, h: 360, q: 74 }` (759 quadros desktop em **44,28 MiB / 46,43 MB**; 759 quadros celular em **11,25 MiB / 11,80 MB**), preservando cue `pouso-no-fio` no quadro `685` (~13,70 s), `vhPorSegundo: 80` (~12,1 telas) e `L0`/`L3`/`S5`/`S6` intactos (`161` e `273` quadros).
- `src/scripts/engine/frames.ts`, `motor.ts` e `motion.ts`: `tauMs` reduzido para `{ desktop: 45, mobile: 75 }`, `frameCache.decoded` ampliado para `{ desktop: 40, mobile: 56 }`, `PREFETCH` `12 → 18` com pré-decodificação de `indice - direcao`, janela deslizante de rede à frente do cursor (`PREFETCH_REDE = 48`) após o conjunto esparso, e remoção da pausa `PERMANENCIA_MS` ao entrar no `S1` já liberado ou alternar `viagem ↔ parado` no mesmo trecho.
- Verificação (sandbox via `bun`): `scripts/extract-frames.mjs --only S1` OK (759/759, `manifest.json` atualizado), `scripts/test-pipeline.mjs` OK (`70,1s`, `S5`/`S6` e cache ok), `tsc --noEmit` OK, `astro check` (0 erros, 0 warnings), `astro build` OK (`1,19s`). Pendente rodar com Node/Playwright no host: `npm run check`, `npm run build`, e suíte Playwright (`v12-viagem.mjs` e `v12-fluxo.mjs`).

## v12 (13/11): Correção de sobreposições em "Como funciona" (`#como-funciona`)
- `src/components/sections/ComoFunciona.astro`: `--uh: min(var(--u), calc(100cqh / 1080))` no palco para escalar título+apoio sem invadir `12.4`/cabeça em telas largas/baixas (`1892×912`); ajustes em `.como__bloco`, `g-detalhe[data-detalhe='2']` (`translateY(82px)`), largura mínima das etapas (`8.5rem`) e faixa `.como__garantias`; layout compacto/retrato (`390×844`, `360×780`) e paisagem (`844×390`) enxutos para liberar os marcadores `01`, `03` e `05` e evitar colisão entre bloco e faixa inferior.
- `src/components/ui/croqui-geometria.ts`: passos `01`–`05` reposicionados no desktop (`03 Teste guiado` em `[1236, 484]`, `05 Aceite` em `[1244, 674]`, `04 Piloto` em `[238, 578]`) e marcadores compactos `01`/`02`/`05` ajustados na asa sem sair do pássaro.
- `src/components/ui/CroquiAnotacoes.astro`: `detalhe 1`–`5` realinhados (`45°`, estrela, `34.2` + `"agilidade / e precisão"`, andorinha menor `42.3`/`28.6` acima da faixa `.como__garantias` e esquema da cabeça deslocado para liberar o Passo 03 e manter enquadramento em `1440×900`).
- `qa/tests/como-funciona-geometria.mjs`: novo teste Playwright de interseção por `getBoundingClientRect()` e capturas pós-ajuste para desktop (`1920×1080`, `1892×912`, `1440×900`, `1366×768`, `1280×720`) e mobile/tablet (`390×844`, `360×780`, `768×844`, `844×390`) + movimento reduzido.
- Verificação (sandbox via `bun`): `astro check` (`0` erros, `0` warnings, `0` hints em 69 arquivos) e `astro build` (`1,94 s`) sem erros; checagem geométrica + máscara de tinta de `S5-quadro0.png` sem colisões nas resoluções alvo. Pendente rodar no host com Chromium/Playwright servindo `dist` em `http://127.0.0.1:4100`.

### Para o Tony (v12): o fluxo do topo ao rodapé
1. **Hero** (L0, loop) → líquida azul-marinho → **S1** (novo vídeo 50 fps das nuvens até a loja, ~12,1 telas) → **"O problema"** sobre o último quadro (loja fechada).
2. Líquida `fechar-branco` → branco → título de **"A ROV responde"** → a mesa (L3) aparece e toca em loop sob **"A ROV responde"** e **"Módulos"**.
3. Líquida `papel` → **"Como funciona"** (croqui parado, quadro 0; com a frase nova "Do diagnóstico ao aceite…") → o papel rasga (S5 toca) → **"Reativação"** sobre o quadro 160 (andorinha no poste, véu mais leve).
4. Zona vazia: a andorinha sai voando e atravessa as nuvens (S6, quadros 160–432) → **"Soluções"** sobre o quadro 432: o bando e o letreiro "VOE MAIS ALTO", com os 3 cards abaixo dele.
5. Depois: S7–S9 e o rodapé ainda são placeholders (faltam vídeos).
- **Conferir primeiro:** a subida do S6 (ritmo, 85 vh por segundo) e se os cards de "Soluções" ficam bem abaixo do letreiro no seu monitor e no celular. Rolar para cima desfaz tudo.
- **Depende de você:** vídeos S7–S9 e LF; o texto "Voe mais alto" está no vídeo (exceção à regra 2, anotada em DECISIONS).
- **Rodar:** `npm run frames && npm run build && npm run preview` e abrir `http://127.0.0.1:4329/` (com `?debug=1` aparece o painel do motor).

## v12.1 (14/11): transição tecnológica fluida no celular
- No celular, durante o shader da transição, o canvas principal passa a ter o tamanho do buffer WebGL (0,25×) e o compositor o amplia; antes cada quadro reamostrava o buffer para a tela inteira na CPU. Flag `motion.transitions.liquida.canvasReduzido`; código em `pintor.ts` (`ajustarFaixa`) e `motor.ts`. Detalhes em `DECISIONS.md`.
- `desempenho-transicao.mjs` (faixa saida-L0): celular de ~50 % de quadros lentos (p50 33,6 ms) para **1–2 %** (p50 ~16,8 ms, p95 ~22 ms); desktop igual (0,6 %, p50 16,7 ms).
- Testes: `npm run check` 0/0/0, build ok, `transicao-liquida.mjs` (normal, FECHAR, FALLBACK, PERDA, REVERSO, PERF), `v12-viagem`, `v12-fluxo`, `zonas-texto` 63/63, `links-seo` 89/89, `responsivo-acessibilidade` e `scripts/qa.mjs`.
