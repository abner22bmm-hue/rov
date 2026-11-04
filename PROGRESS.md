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
