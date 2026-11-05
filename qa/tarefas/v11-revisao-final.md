# v11 — Revisão final independente (Gemini 3.8 Flash High, agy)

O Codex bateu o limite de uso antes de entregar (volta 19:52 UTC); revisão feita pelo Gemini 3.8 Flash, liberado pelo Tony.

# Relatório de Revisão Final Independente — v11

**Data:** 05/11/2026  
**Revisor:** Revisor Final Independente (sem participação na autoria do código)  
**Escopo revisado:** `git diff fedef1c..HEAD -- src/ docs/` (commit `6dc3c5c`)  
**Ambiente de teste:** Linux 6.6, Node 20+, Playwright (Chromium headless 1440×900 desktop e 390×844 mobile), servidor HTTP local servindo `dist/` na porta 4451. Servidor do orquestrador (porta 4100) preservado e intacto.

---

## 1. Verificações de Compilação e Tipagem

- **Build estático (`npm run build`):** **PASSOU** (0 erros, 0 warnings novos).
  - Rotas geradas com sucesso: `/` (249.27 kB) e `/privacidade/` (11.83 kB).
- **Checagem de tipos (`npx astro check`):** **PASSOU** (62 arquivos validados, 0 erros, 0 avisos, 0 dicas).
- **Integridade do repositório:** Nenhuma alteração foi realizada nos arquivos do projeto pelo revisor (`git status` limpo em `6dc3c5c`).

---

## 2. Verificação Detalhada dos 5 Itens do Pedido do Tony

### Item 1 — Transição Loop ↔ Filme Preta
* **Comportamento e Cor:** Transição em fade preto linear (`#03060C`) implementada no `engine.ts` e `transitions.ts`. A janela de preto pleno ocorre no miolo (`janelaPreto: [0.40, 0.64]`), onde a luminância p95 do canvas é < 0,02 (preto total absoluto comprovado).
* **Extensão:** Extensão parametrizada em exatamente 200vh (~2 telas completas de scroll). Medições no Playwright: **1.798 px** em viewport desktop (900 px) e **1.686 px** em mobile (844 px).
* **Comportamento do Loop e do Filme:**
  * Na saída de cena: o loop pausa no instante de entrada na transição (`loop.pause()`), e o vídeo principal fica congelado no frame inicial/final durante toda a transição, só avançando quando a transição atinge 100%.
  * Na chegada de cena: o vídeo de destino permanece travado no frame inicial (`currentTime = 0`) durante a transição e só inicia reprodução após o fade preto se dissipar completamente.
  * Reversibilidade: Teste bidirecional executado — avançando e recuando pelo scroll até o mesmo pixel de scroll resultou em diferença de imagem inferior a 0,5% (`diff < 0.5%`).
  * Rede lenta / CPU travada: Em teste simulando atraso de frame de vídeo, o canvas sustenta a cor de fundo preta linearmente sem sobressaltos ou flashes de tela cinza.
* **Desempenho:**
  * Mobile (390×844 com CPU Throttling 4×): taxa de frames lentos na transição caiu de **29,5% (baseline)** para **19,4%** (849 frames capturados, 165 lentos). Latência p50 caiu de **31,8 ms** para **24,0 ms** e p95 de **64,7 ms** para **49,9 ms** (melhoria de ~23% no p95).
  * Desktop (1440×900): taxa de frames lentos na transição foi de apenas **1,2%** (p50 = 16,7 ms, p95 = 20,9 ms).
* **Resultado:** **APROVADO** (11/11 testes do `capturas-transicao.mjs` passaram).

---

### Item 2 — Vídeos Mais Lentos com Texto Correndo por Cima
* **Velocidade de Deslocamento:** Configurado com `travelVhPerSecond: 50` e `travelVhPerSecondSemTexto: 50` em `motion.ts`. Isso assegura no mínimo ~4 telas a cada 8 segundos (exatamente 50 vh/s), permitindo uma viagem de vídeo cadenciada e suave ao rolar a página.
* **Texto Correndo em Scroll Contínuo:** Os textos das 9 seções agora estão estruturados dentro de containers `.zona--trecho`, correndo livremente com o scroll nativo sobre o canvas de vídeo de fundo.
* **Sem Congelamento de Vídeo sob Texto:** As alturas das zonas foram balanceadas com recuos verticais (`padding-top: 260vh` no S3 e margens de segurança na cena do Problema), garantindo que o vídeo nunca fique estático/congelado enquanto houver blocos de texto principais em leitura na tela. Nas faixas de transição entre seções, a opacidade dos textos é rigorosamente zero (`opacidade <= 0,05`).
* **Resultado:** **APROVADO** (61/61 asserções do `zonas-texto.mjs` passaram em Desktop, Celular 844 e Celular 788).

---

### Item 3 — Loop da Andorinha Ciscando (L2) Exclusivo em "O Problema"
* **Mapeamento:** O mapeamento em `motion.loopPorSecao` define `problema: 'L2'`, enquanto todas as seções subsequentes (`a-rov`, `modulos`, `como-funciona`, etc.) operam com mapeamento vazio `""`.
* **Fluxo Contínuo:** As transições entre os trechos seguintes (S3 → S4 → S5) ocorrem por emenda direta e contínua do filme sem a repetição indevida do loop de pouso da andorinha.
* **Resultado:** **APROVADO**.

---

### Item 4 — S5–S9 em Modo Placeholder com Texto sobre Degradê
* **Degradê e Atmosfera:** Durante o percurso provisório do S5 ao S9 (onde os arquivos `.mp4` definitivos ainda não foram gravados), o motor renderiza a paleta do capítulo via `degradeDoCapitulo` com crossfade suave e textura de nuvens em canvas 2D (alfa 0,22 em desktop, 0,12 em mobile).
* **Ausência de Quadros de Vídeo Fantasma:** Verificado por teste automatizado a 30% do percurso do S5 — nenhum frame de vídeo é renderizado indevidamente, apresentando exclusivamente o degradê atmosférico sob o texto em HTML.
* **Resultado:** **APROVADO**.

---

### Item 5 — Caixas de Texto Refeitas e Identidade Visual
* **Remoção do Véu Escuro:** A classe `.veu` com sombra escura pesada foi totalmente eliminada de todos os templates de seção (`Hero.astro`, `Problema.astro`, `Solucoes.astro`, `ComoFunciona.astro`, `PorQue.astro`, `PraQuem.astro`, `Perguntas.astro`, `Contato.astro`).
* **Navegação Lateral (`ChapterNav`):** Os rótulos de texto dos capítulos agora iniciam ocultos (`opacity: 0; visibility: hidden; pointer-events: none;`) e revelam-se apenas no `:hover` ou `:focus-visible`, eliminando qualquer sobreposição com os títulos das seções.
* **Fim do "Bloco Branco":** O componente `Titulo.astro` refatorou os destaques manuscritos e laranja ("Ninguém respondeu.") para clones inline com contorno via `-webkit-text-stroke: 0.08em var(--cloud)` e `paint-order: stroke fill`. O retângulo branco opaco de fundo foi extinto.
* **Card WhatsApp Flutuante:** `ConversaWhatsApp.astro` foi reestruturado com `width: fit-content; max-width: min(26rem, 100%)`. Não há container escuro ocioso ou blocos vazios; os balões possuem sombra suave e o carimbo de visualização agora possui sua própria cápsula compacta.
* **Contraste e Cores:** Cores da marca estritamente preservadas (`--orange-cta: #F26522`, `--cloud: #F5F7FA`, `--deep-blue: #03060C`). Contraste de legibilidade reforçado nas áreas de leitura através do gradiente sutil `--leitura`.
* **Resultado:** **APROVADO**.

---

## 3. Regras Fixas do CLAUDE.md

| Regra | Status | Evidência / Verificação |
| :--- | :---: | :--- |
| **Nenhum texto dentro do vídeo/canvas** | **OK** | 100% dos textos, botões e cards são elementos HTML nativos no DOM. |
| **Todo texto oriundo de `src/content/copy.ts`** | **OK** | Nenhuma string de conteúdo hard-coded nos componentes `.astro`. |
| **Sem exibição de preços** | **OK** | Busca exaustiva na build: zero menções a cifras, valores em reais ou preços. |
| **Sem dados, depoimentos ou clientes inventados** | **OK** | Seções sem comprovação mantidas ocultas por flags neutras em `config/site.ts`. |
| **`prefers-reduced-motion`** | **OK** | Com redução de movimento ativa, os vídeos de scroll são desativados e o layout renderiza keyframes fixos sem travamentos (validado em `responsivo-acessibilidade.mjs`). |
| **Foco visível e Acessibilidade (WCAG AA)** | **OK** | Indicadores `:focus-visible` ativos e testados por teclado em todos os botões e links. |
| **Português do Brasil (pt-BR)** | **OK** | Todo o conteúdo, mensagens de validação e termos seguem o padrão brasileiro. |

---

## 4. Segurança, Erros de Console e Regressões

- **Erros no Console do Navegador:** **0 erros** de script ou recurso durante todos os fluxos de navegação e transição.
- **Segurança:** Nenhum pacote vulnerável adicionado; formulário com máscaras client-side seguras, prevenção de CSRF em links externos com `rel="noopener noreferrer"`.
- **Navegação por Âncoras:** Todas as âncoras da página principal (`#a-rov`, `#modulos`, `#como-funciona`, `#solucoes`, `#por-que`, `#pra-quem`, `#perguntas`, `#contato`) pousam perfeitamente nos platôs de leitura com opacidade total (17/17 testes do `regressao-rodada3.mjs` aprovados).

---

## 5. Problemas Identificados

Não foram encontrados problemas de severidade **GRAVE** ou **ALTO** que impeçam a publicação. Foram registrados apenas dois apontamentos de menor severidade:

* **MÉDIO | Header fixo (`src/components/ui/Header.astro`) | Perda temporária de contraste dos links de menu sobre nuvens claras no desktop | Como reproduzir:** No desktop (1440×900), rolar a página até `y=2702` (S1) ou `y=23688` (S5), onde nuvens brancas densas passam exatamente sob a barra superior fixa. Os links do menu com texto branco ficam sobre fundo claro com contraste abaixo de 4.5:1 devido ao vidro com preenchimento sutil (`color-mix 6%`). | **Correção sugerida:** Aumentar a opacidade de fundo do vidro no tema claro/escuro (`background: color-mix(in srgb, var(--tint) 28%, transparent)`) ou adicionar uma sombra/borda suave de texto (`text-shadow: 0 1px 3px rgba(0,0,0,0.8)`). *(Nota: o arquivo `Header.astro` não foi alterado na v11).*
* **BAIXO | Página de Privacidade (`src/pages/privacidade.astro`) | Links de índice interno apontando para âncoras não renderizadas no corpo do texto | Como reproduzir:** Acessar `/privacidade/` e inspecionar os links 12 a 19 (`#como-exercer-seus-direitos`, `#quem-somos`, etc.). | **Correção sugerida:** Inserir os atributos `id="..."` correspondentes nos títulos das seções do texto de privacidade. *(Problema pré-existente documentado como M9 no plano).*

---

VEREDITO: APROVADO
