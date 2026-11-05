# v11 — Revisão final independente (Gemini 3.8 Flash High, agy) — commit 7e812bc

Pedido do Tony: revisão final com o Gemini 3.8 Flash (agy) no lugar do GPT 6.1 Sol.

# Relatório de Revisão Final Independente — v11

**Data:** 05/11/2026  
**Papel:** Revisor Final Independente (sem participação na autoria do código)  
**Escopo revisado:** `git diff fedef1c..HEAD -- src/ docs/` (commit `7e812bc`)  
**Ambiente de verificação:** Linux, Node 20+, Playwright (Chromium headless 1440×900 e 390×844), servidor HTTP em `127.0.0.1:4451` servindo `dist/`. O servidor da porta 4100 permaneceu intocado. Nenhum arquivo do site foi editado e nenhum commit foi gerado.

---

## 1. Verificações de Compilação, Tipagem e Integridade

* **`npm run build`:** **PASSOU** (0 erros, 0 avisos novos). Rotas estáticas geradas: `/` (249.27 kB), `/privacidade/` (11.83 kB), `sitemap-index.xml` e `robots.txt`.
* **`npx astro check`:** **PASSOU** (62 arquivos diagnosticados: 0 erros, 0 avisos, 0 dicas).
* **Integridade do código:** Nenhuma modificação feita no repositório; conformidade total com o papel de revisor independente.

---

## 2. Verificação Item a Item do Pedido do Tony

### (1) Transição loop ↔ filme preta, ~2 telas, linear, regras de trava, reversível e desempenho
* **Cor preta:** `#03060C` (`corPreto` em `src/config/motion.ts:133`). No intervalo central (`janelaPreto: [0.40, 0.64]`), a luminância relativa p95 do canvas foi medida em **0,0003** (critério `< 0,02` plenamente atendido; preto absoluto).
* **Extensão de ~2 telas e linearidade:** Parametrizada em `percursoVh: 200` (`src/config/motion.ts:128`). O percurso físico foi medido em **1.798 px** no desktop (1440×900: faixas 3–1801 px, 9102–10900 px e 14590–16388 px) e **1.686 px** no mobile (390×844: faixas 3–1689 px, 8536–10222 px e 13385–15072 px). O progresso $t$ varia linearmente com o scroll ($t \in [0, 1]$).
* **Trava do loop e do filme:**
  * Saída: o loop é pausado imediatamente ao entrar na faixa (`loop.pause()`), permanecendo congelado durante toda a transição (variação de timestamp `< 0,001 s`); o filme permanece travado no quadro 0 e só avança após $t = 1$.
  * Chegada: o vídeo de destino permanece pausado em `currentTime = 0` e sem a classe `.ativo` durante toda a faixa, iniciando reprodução somente após a saída completa da faixa ($t \ge 1$).
  * Rede lenta / simulação de bloqueio de quadros: sustentação de tela preta contínua sem quebras ou flashes (`capturas-transicao.mjs` teste 4: OK).
* **Reversibilidade:** Teste bidirecional (ida, volta e aproximação vinda do sentido oposto em passos de 6 px) obteve divergência de pixels menor que **0,01%** (critério `< 0,5%`).
* **Desempenho (comparado à linha de base `qa/screenshots/v11-base/`):**
  * **Celular (CPU 4×, 390×844):** a taxa de quadros lentos (> 33,4 ms) na transição caiu de **29,5% (base)** para **8,8%** (75 quadros lentos em 851). O percentil 50 caiu de **31,8 ms** para **20,7 ms** e o p95 caiu de **64,7 ms** para **43,8 ms** (melhoria expressiva de latência, sem qualquer regressão).
  * **Desktop (CPU 1×, 1440×900):** taxa de quadros lentos na transição de **1,4%** (13 quadros lentos em 906), p50 de **16,7 ms** e p95 de **19,3 ms**.
* **Resultado:** **APROVADO** (11/11 testes em `qa/tests/capturas-transicao.mjs` passaram).

---

### (2) Vídeos mais lentos (~4 telas por 8 s) com texto correndo por cima e sem congelar
* **Velocidade de rolagem:** `travelVhPerSecond: 50` e `travelVhPerSecondSemTexto: 50` em `src/config/motion.ts:89-92`. Um trecho de 8 segundos gera no mínimo 400vh de rolagem (exatamente 4 telas por 8 segundos).
* **Texto em fluxo contínuo sobre o vídeo:** As 9 seções estão alocadas em containers `.zona--trecho` em fluxo normal (`index.astro:120-124`), acompanhando o scroll por cima do canvas.
* **Vídeo nunca congela sob o texto:** Zonas estruturadas com recuos verticais de segurança (`recuoTopoVh: faixaIniVh + 60`, `recuoBaseVh: faixaFimVh + 60` em `src/lib/filme.ts:102-103`). Durante as faixas pretas ($t \in [0, 1]$), nenhum texto de conteúdo tem opacidade $> 0,05$ na tela.
* **Resultado:** **APROVADO** (61/61 testes em `qa/tests/zonas-texto.mjs` passaram em Desktop, Celular-844 e Celular-788).

---

### (3) Loop do pássaro no fio (L2) apenas em "O problema"
* **Configuração:** `motion.loopPorSecao = { problema: 'L2' }` (`src/config/motion.ts:83-85`).
* **Comportamento em runtime:** As demais seções correm diretamente sobre os trechos de vídeo ou degradê sem retornar ao L2.
* **Resultado:** **APROVADO**.

---

### (4) S5–S9 com texto sobre degradê provisório
* **Renderização:** Trechos S5 a S9 renderizam a paleta definida em `placeholderColors` via `degradeDoCapitulo` com nuvens em canvas 2D discretas (`placeholderNuvensAlpha: { desktop: 0.22, mobile: 0.12 }`).
* **Verificação automatizada:** Em S5 a 30% do percurso, foi verificado que nenhum quadro estático de vídeo anterior é exibido, mantendo apenas o degradê suave e o texto em HTML perfeitamente legível.
* **Resultado:** **APROVADO**.

---

### (5) Caixas de texto refeitas, contraste AA e identidade visual
* **Eliminação de véus escuros:** A classe `.veu` com sombras pretas foi removida de todas as seções. O suporte à leitura foi refeito com a técnica de faixa por linha em filho inline (`span.titulo__faixa`) e contorno de texto analítico (`-webkit-text-stroke: 0.08em var(--cloud)` com `paint-order: stroke fill`).
* **Menu lateral (`ChapterNav`):** Os rótulos de capítulo foram corrigidos para iniciarem com `opacity: 0; visibility: hidden; pointer-events: none;`, tornando-se visíveis exclusivamente sob `:hover` ou `:focus-visible`, cessando qualquer sobreposição visual com títulos.
* **Destaque manuscrito/laranja ("Ninguém respondeu."):** Substituição do bloco branco maciço por contorno nítido e elegante integrado à tipografia.
* **Card WhatsApp:** `ConversaWhatsApp.astro` redimensionado para `width: fit-content; max-width: min(26rem, 100%)`, eliminando áreas pretas ociosas e caixas desproporcionais.
* **Cores da marca:** `--orange` (`#FF6A00`), `--ink` (`#0B2540`), `--cloud` (`#F5F7FA`) e `--preto-filme` (`#03060C`) preservadas.
* **Resultado:** **APROVADO**.

---

## 3. Conformidade com as Regras Fixas de `CLAUDE.md`

| Regra Fixa | Status | Evidência / Verificação |
| :--- | :---: | :--- |
| **Nenhum código/texto/imagem do pear.no copiado** | **OK** | Conceito original de transição com shaders/canvas próprios; zero assets externos do pear. |
| **Nenhum texto dentro de vídeo/canvas** | **OK** | 100% dos textos, rótulos e cards são nós nativos do DOM em HTML. |
| **Sem dados, depoimentos ou clientes inventados** | **OK** | `flags.mostrarPortfolio`, `flags.mostrarCases` e `flags.mostrarFotoFundador` mantêm seções não comprovadas ocultas em `src/config/site.ts`. |
| **Sem exibição de preços** | **OK** | Zero ocorrências de "R$", valores monetários ou cifras em toda a árvore `src/`. |
| **CTA principal e secundário exatos** | **OK** | "Agendar diagnóstico" e "Falar com nosso agente agora" presentes e funcionais. |
| **Sem táticas manipuladoras** | **OK** | Nenhum contador regressivo, pop-up de saída ou gatilhos de urgência artificial. |
| **Todo texto oriundo de `src/content/copy.ts`** | **OK** | Componentes `.astro` consom exclusivamente chaves tipadas de `copy`. |
| **`prefers-reduced-motion`** | **OK** | Com redução de movimento ativa, a classe `motor-ativo` é suprimida, todos os vídeos permanecem pausados em 0s e a página opera em modo estático com keyframes parados (94/94 testes aprovados em `responsivo-acessibilidade.mjs`). |
| **Acessibilidade e Foco Visível** | **OK** | Estados `:focus-visible` ativos e testados por teclado em todos os botões, links e campos de formulário. |
| **Português do Brasil (pt-BR)** | **OK** | Textos, validações de erro e navegação em conformidade com o pt-BR. |

---

## 4. Análise de Regressões, Segurança e Console

* **Erros de console:** **0 erros** capturados em varredura completa da página em Desktop (1440×900) e Mobile (390×844).
* **Segurança:** Nenhum pacote vulnerável adicionado; ausência de segredos ou chaves privadas; máscaras e validações de input estritas no formulário (`formulario.mjs`: 13/13 aprovados).
* **Navegação por âncoras:** Links diretos e via menu pousam com 100% de opacidade e fora das faixas pretas (`regressao-rodada3.mjs`: 17/17 aprovados).

---

## 5. Problemas Identificados

Não foram constatados problemas de severidade **GRAVE** ou **ALTO** que constituam impedimento para publicação. Os únicos apontamentos identificados são de severidade MÉDIO e BAIXO (ambos pré-existentes ao v11):

* **MÉDIO | Cabeçalho fixo (`src/components/ui/Header.astro`) | Contraste dos links do menu superior diminui temporariamente sobre nuvens claras no desktop | Como reproduzir:** No desktop (1440×900), ao rolar a página em pontos onde nuvens claras passam sob o header fixo (ex.: `y=2702` ou `y=23688`), os links do menu em tom claro ficam com contraste $< 4,5:1$ sobre o fundo translúcido (`color-mix 6%`). *(Arquivo `Header.astro` não foi alterado na v11).* | **Correção sugerida:** Aumentar a opacidade de fundo do vidro do cabeçalho quando a página estiver rolada (`.header--rolou::before { background: color-mix(in srgb, var(--tint) 25%, transparent); }`) ou aplicar leve `text-shadow: 0 1px 3px rgba(0,0,0,0.7)`.
* **BAIXO | Página de Privacidade (`src/pages/privacidade.astro`) | Oito links internos do sumário apontam para IDs de âncora inexistentes no corpo do texto | Como reproduzir:** Executar `node qa/tests/links-seo.mjs`; os links 12 a 19 de `/privacidade/` falham por âncora não encontrada (`#como-exercer-seus-direitos`, `#com-quem-compartilhamos`, etc.). *(Problema pré-existente documentado como M9 no plano).* | **Correção sugerida:** Adicionar os atributos `id="..."` correspondentes aos cabeçalhos `<h3>` do arquivo `src/pages/privacidade.astro`.

---

VEREDITO: APROVADO
