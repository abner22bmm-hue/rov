# v09 — Cenas presas (PLANO v2, revisado pelo Gemini 4 Argon)

Histórico: v1 escrito pelo orquestrador (commit anterior deste arquivo) → revisado e reescrito pelo Gemini 4 Argon
(Antigravity CLI, só leitura) → aplicação pelo Codex GPT 6.1 Sol. O texto abaixo é a revisão completa do Gemini; a
parte executável é a **seção 4 (PLANO REVISADO v2)**, e as seções 1–3 explicam o porquê de cada correção.

## Notas do orquestrador para quem aplicar (valem acima do texto do Gemini se houver conflito)
- Os números de "telas" da v1 foram medidos ANTES do commit `filme: scrub mais lento (33 vh/s)...`. Hoje as zonas
  são ~1,8× mais longas; não dependa de números fixos em vh.
- O hero preso (`.prende` em `index.astro` + `effects/hero-preso.ts`) já existe e funciona: preserve. Com a zona
  `S1,S1b,S2` unificada, o hero continua preso durante a zona inteira; só o fade do texto usa a fração do S1.
- `src/lib/filme.ts` é proibido no v2; `zonasDeViagem()` lê `chapters` de `motion.ts`, então `S1.section = null`
  já agrupa as zonas sem tocar nele. Se o tipo `SectionId`/ChapterNav exigir algo, ajuste só onde o v2 permite.
- O sandbox do Codex não abre porta nem Chromium: as verificações com Playwright (critérios 2–7) são feitas pelo
  orquestrador depois. O Codex deve rodar `npx astro check` e `npm run build` e deixar tudo compilando.
- Todo texto vem de `copy.ts` (não editar). Comentários de código em português do Brasil.

---

## 1. Veredito Curto

**Sim, a direção arquitetural do plano v1 resolve diretamente a queixa do Tony**, atacando as duas causas reais da sensação de "site parado":
1. elimina as ~12 telas (desktop) / ~19 telas (mobile) de canvas congelado num único frame ao manter o loop `L2` tocando em todas as seções em repouso e unificar o mergulho inicial (`S1 + S1b + S2`);
2. substitui a rolagem passiva de blocos já visíveis por **cenas presas (`sticky`)** em que o scroll conduz a leitura palavra a palavra e a entrada sequencial dos argumentos.

**Porém, se o plano v1 for aplicado literalmente como está escrito, ele vai quebrar em 6 pontos críticos frente ao código atual:**
1. **Corte seco (sem meio-tom) nas seções 4 a 10 (`S5–S9`):** em [`src/scripts/engine/motor.ts`](src/scripts/engine/motor.ts#L426-L437), `pintarEstado()` **não chama `dissolverLoops(estado)`** no ramo `source === 'placeholder'`. O loop `L2` entrará e sairá em corte seco em `como-funciona`, `solucoes`, `por-que`, `pra-quem` e `contato`.
2. **Destruição do fim do `S4` em `modulos`:** `modulos` já é `.fixa` sobre o trecho `S4` (as 4 andorinhas formando o bando). Se `modulos` receber `L2` em `loopPorSecao`, `loopsDaViagem()` começará a dissolver o bando em 1 andorinha no fio aos `78%` do `S4` — exatamente no quadro `145/185` (`78,3%`), quando entra o 3º card (`modulo-3`). Além disso, o `1,09` tela parada em `modulos` no desktop vem de um `padding-bottom: 110vh` em [`.fixa` (`src/pages/index.astro`)](src/pages/index.astro#L171-L180) que não segura o `sticky`.
3. **5 das 7 seções não cabem hoje em `100svh` no desktop (`1440×900`):** pelos próprios números da seção 2 do plano (`rov-faz` = `1,67` tela / `1503 px`; `como-funciona` = `1,29` / `1161 px`; `solucoes` = `1,02` / `918 px`; `por-que` = `2,42`; `contato` = `1,09`), um teste `offsetHeight <= innerHeight` desativaria o `sticky` em quase todo o site no desktop se não reduzirmos o `padding-block` e os `gaps` dentro de `.cena--ativa` e separarmos a tabela de `PorQue`.
4. **Colisão entre `SplitText`, `.destaque-laranja`, `[data-handwrite]` e [`scripts/contraste.mjs`](scripts/contraste.mjs#L86):** `SplitText` com `aria: 'auto'` coloca `aria-hidden="true"` nas palavras (cegando o `contraste.mjs`), cola palavras entre linhas de [`Titulo.astro`](src/components/ui/Titulo.astro#L30) no `aria-label` (`"21h47.Ninguém"`, `"aprovae"`), não aplica `display: inline-block` quando `tag: 'span'`, e deixa a tarja branca (`background: var(--cloud)`) de `.destaque-laranja` 100% acesa enquanto o texto laranja interno está em `opacity: 0.18`.
5. **Conflito de âncoras com `scrub`:** chamar `timeline.progress(1)` ao clicar numa âncora enquanto `lenis.scrollTo(alvo)` rola para o **topo** da `.cena` faz o `ScrollTrigger({ scrub: 0.6 })` zerar a timeline de volta para `progress = 0` no frame seguinte.
6. **Contraste AA reprovado se cards anteriores ficarem em `opacity: 0.55`:** aplicar `opacity: 0.55` em `CardVidro` reduz a opacidade do fundo `--glass-card` (`0.62 × 0.55 = 0.34`) sobre as nuvens claras de `L2` e deixa o card em destaque de `Solucoes` ("Mais completo") apagado no fim da cena.

---

## 2. Respostas às Perguntas da Seção 5 (Recomendações Decididas)

### Pergunta 1: `L2` depois do voo do `S3`/`S4` ou alternativas (a), (b), (c)?
**Recomendação única: Opção (a) — usar `L2` em todas as seções paradas (`problema`, `rov-faz`, `como-funciona`, `solucoes`, `por-que`, `pra-quem`, `contato`), com exceção cirúrgica de `modulos`, onde zeramos a faixa parada pós-`S4` no CSS.**
- **Por quê:** O Tony pediu literalmente *"mantenha o vídeo do pássaro se coçando em loop, enquanto uma animação de palavras acontece. [...] o vídeo NÃO é controlado por scroll"*. A opção (b) entrega imagem parada com zoom (contraria o pedido) e a (c) usa vídeo controlado por scroll (contradiz explicitamente o pedido).
- **Continuidade:** A dissolução em pontos de meio-tom (`bandaDissolucao: 0.22`) funciona como transição editorial de capítulo (corte assumido em meio-tom), desde que corrijamos `pintarEstado()` em `motor.ts` para chamar `dissolverLoops(estado)` também nos trechos placeholder `S5–S9`.
- **Por que excluir `modulos` de `loopPorSecao`:** No desktop, `modulos` já acontece **durante** a viagem do `S4` (bando de 4 andorinhas se formando). Trocar `padding-bottom: 110vh` de `.fixa` por `::after { height: 50vh }` + `.fixa .zona { height: calc(var(--altura) + 50vh) }` faz `S4.fim === S5.inicio` (**`0,00` tela parada em `modulos`**), mantendo as 4 andorinhas até o fim da seção sem dissolver prematuramente para `L2` no meio do 3º card.

### Pergunta 2: `45svh` por passo é um bom ritmo? Usar `snap` por passo?
**Recomendação única: Usar `35svh` por passo (`--passo-vh: 35svh`), limitar cada cena a no máximo 4–5 passos agrupados (nunca 12 passos), incluir um platô final de leitura de 14% da timeline, e NÃO usar `snap` (`snap: false`).**
- **Por que `35svh` e 4–5 passos:** Como `travelVhPerSecond` subiu para `33`, as zonas de viagem já somam ~18,5 telas. Com `45svh` e 12 passos em `rov-faz`, só essa seção teria `640svh` (6,4 telas presas), exigindo ~15 roladas de roda para atravessar um único diálogo. Agrupando o diálogo em pares de pergunta+resposta (5 passos × `35svh` = `+175svh`), cada rolada da roda produz uma resposta visual clara e imediata.
- **Por que sem `snap`:** O site já combina `Lenis` (`lerp: 0.1`) + suavização exponencial do motor (`tauMs: 140/190`) + `scrub: 0.5`. Ativar `snap` do `ScrollTrigger` gera briga de inércia com o `Lenis` (efeito "ioiô" quando o usuário para de rolar). O efeito de "encaixe" deve vir de curvas `power2.out` dentro da timeline e de um platô de `14%` no fim da cena.

### Pergunta 3: Riscos com `Lenis` + `sticky` + `ScrollTrigger` + `LinhaDoTempo.medir()` — qual ordem de `refresh` garantir?
**Recomendação única: Usar apenas `position: sticky` via CSS (proibido `pin: true` do GSAP), registrar `cenas` como o 1º efeito em `src/scripts/effects/index.ts`, e chamar `ScrollTrigger.refresh()` ao fim do `init()` e no `resize` de `cenas.ts`.**
- Como `.cena` fica no fluxo normal do documento com altura dada por `::after` no fluxo (ou pela altura de `.cena`), `zona.getBoundingClientRect().top + window.scrollY` das zonas `.zona` seguintes **independe** da posição `sticky` interna de `.cena__palco`.
- Porém, em [`src/pages/index.astro`](src/pages/index.astro#L119), `iniciarMotor()` roda **antes** de `iniciarEfeitos()`, e o `ResizeObserver` de [`motor.ts`](src/scripts/engine/motor.ts#L208-L209) chama `linha.medir()` mas **não** chama `ScrollTrigger.refresh()`. Portanto, `cenas.ts` precisa:
  1. rodar **antes** de `entradas.ts`, `swallow-sketch.ts` e `faq-parallax.ts` (1º item de `registros` em `effects/index.ts`);
  2. aplicar as classes `.cena--ativa` e variáveis `--passos` sincronamente no `init()`;
  3. chamar `ScrollTrigger.refresh()` logo após montar as cenas (o `ResizeObserver` do `body` já dispara `linha.medir()` automaticamente quando a altura de `.cena` muda).

### Pergunta 4: O que falta para ficar no nível do pear.no (sem copiar nada dele)?
1. **Enquadramento de palco real em `100svh`:** centralizar verticalmente `.cena__palco` (`display: flex; align-items: center`) com padding compacto sob o header fixo para que nenhuma seção presa vaze de `900 px` no desktop.
2. **Hierarquia na leitura guiada:** palavras comuns partem de `opacity: 0.22` (silhueta legível sobre o `.veu`) e acendem até `1.0`, enquanto `.destaque-laranja` (com sua pílula branca `--cloud`) parte de `opacity: 0, y: 10` e entra inteiro como clímax da frase.
3. **Acumulação limpa de cards (sem apagar os anteriores para `0.55`):** cada card entra de `opacity: 0, y: 20 → opacity: 1, y: 0` e permanece aceso em `1.0`, mantendo contraste AA e permitindo comparação visual no platô final (`0.86 → 1.00` da timeline).

---

## 3. Erros e Lacunas Concretas no Plano v1 Frente ao Código Real

### 3.1 Motor e Linha do Tempo (`motor.ts`, `linha-do-tempo.ts`, `filme.ts`)
1. **[`src/scripts/engine/motor.ts`](src/scripts/engine/motor.ts#L426-L437) — `pintarEstado()` não dissolve loops em trechos `placeholder` (`S5–S9`):**
   - `dissolverLoops(estado)` é chamado nas linhas 418 e 423 (dentro de `if (trecho.source === 'video')`), mas **não é chamado** antes do `return true` da linha 437 (ramo `placeholder`).
   - **Correção:** Chamar `dissolverLoops(estado)` na linha 436, logo após `nuvensDaViagem(...)`.
2. **[`src/scripts/engine/motor.ts`](src/scripts/engine/motor.ts#L512-L522) — `aplicarTema()` e `temaAnterior()` ignoram `estado.loop` quando `estado.tipo === 'parado'`:**
   - Na linha 513: `const fonte: ChapterEntry | LoopEntry = estado.tipo === 'loop' ? estado.loop : estado.trecho;`. Quando `estado.tipo === 'parado'` numa seção com `L2`, o motor aplica `trecho.tint` (`#BFE3FF` em S5–S9) em vez de `L2.tint` (`#7195A0`).
   - **Correção:** Em `aplicarTema`, usar `const fonte: ChapterEntry | LoopEntry = estado.tipo === 'loop' ? estado.loop : estado.loop?.source === 'video' ? estado.loop : estado.trecho;`. Em `temaAnterior` (linha 508), se `estado.anterior` tiver loop de vídeo associado (`loopDaSecao(estado.anterior.section)`), retornar o `theme` desse loop.
3. **[`src/scripts/engine/linha-do-tempo.ts`](src/scripts/engine/linha-do-tempo.ts#L82-L131) — resolução de `loop(secao)` e retorno final de `estado()`:**
   - Na linha 82 (retorno final após o laço de zonas), falta `loop: this.loop(ultimo.section ?? '')`.
   - Na linha 129 (`private loop(secao: string)`), consultar primeiro `this.manifest.loops.find((l) => l.section === secao && l.source === 'video')`, depois o id mapeado em `motion.loopPorSecao[secao as SectionId]`, e por fim `this.manifest.loops.find((l) => l.section === secao)` (para o `LF` placeholder no rodapé). Fazer a mesma resolução em `loopDaSecao` em [`motor.ts`](src/scripts/engine/motor.ts#L291-L292).
4. **[`src/lib/filme.ts`](src/lib/filme.ts#L49-L61) — `fundoEstatico()` e `temaEstatico()` no modo `prefers-reduced-motion`:**
   - **Não** usar `motion.loopPorSecao` em `fundoEstatico()` nem em `temaEstatico()`. No modo estático (`prefers-reduced-motion: reduce` ou sem JS), as seções 4 a 10 dependem do fundo `--ceu-reserva` (`#0077d9`) definido em [`src/pages/index.astro`](src/pages/index.astro#L211-L235) para passar na varredura `scripts/contraste.mjs --reduzido` (ver `DECISIONS.md` linha 144). Se `fundoEstatico` injetasse `L2.webp` (que tem nuvens claras) atrás de todas as seções estáticas, textos fora de `.veu` reprovariam no AA.

### 3.2 `hero-preso.ts` e Remoção de `transicao` (`mergulho`)
5. **[`src/scripts/effects/hero-preso.ts`](src/scripts/effects/hero-preso.ts#L15-L28) — cálculo da fração do `S1` na zona combinada `S1,S1b,S2`:**
   - Com `S1.section = null` em [`src/config/motion.ts`](src/config/motion.ts#L42), a zona dentro de `.prende` passa a ser `data-zona="S1,S1b,S2"` (`5.63s + 5s + 5.58s = 16.21s`, `535vh`).
   - Em [`public/frames/manifest.json`](public/frames/manifest.json#L71), `S1.section` continuará sendo `"transicao"` (já que não rodamos `npm run frames`), o que não afeta o agrupamento porque `zonasDeViagem()` em `filme.ts` lê `chapters` de `motion.ts`, e `LinhaDoTempo.medir()` lê `el.dataset.zona` do DOM!
   - Em `hero-preso.ts`, limitar o `end` do `ScrollTrigger` à fração do `S1` (`fracaoS1 = seg('S1') / (seg('S1') + seg('S1b') + seg('S2')) ≈ 0.347`), usando `end: () => '+=' + Math.round(zona.offsetHeight * fracaoS1)` e apagando `.hero__texto` entre `0.04` e `0.30` dessa timeline (antes das nuvens brancas da metade final do `S1`, onde `aplicarTema` muda para `dark-on-light`).

### 3.3 `modulos` (`.fixa`) no Desktop e no Celular
6. **[`src/pages/index.astro`](src/pages/index.astro#L97-L101) e linhas 171–180 — `padding-bottom: 110vh` em `.fixa`:**
   - O `sticky` de `.fixa__secao` só prende na *content box* de `.fixa`. O `padding-bottom: 110vh` não segurava a seção e criava `1,09` tela de fundo congelado pós-`S4`.
   - **Correção em `index.astro`:** Em `@media (min-width: 820px)`, trocar `padding-bottom: 110vh` de `:global(html.motor-ativo) .fixa` por `:global(html.motor-ativo) .fixa .zona { margin-top: -50vh; height: calc(var(--altura) + 50vh); }`. Assim a *content box* de `.fixa` cresce `50vh`, `.fixa__secao` fica presa durante 100% de `S4`, e `S4.fim` coincide exatamente com `S5.inicio` (`0` px de estado parado em `modulos`).

### 3.4 Âncoras (`Header.astro`, `ChapterNav.astro`, `motor.irPara`)
7. **[`src/scripts/engine/motor.ts`](src/scripts/engine/motor.ts#L632-L648), [`src/components/ui/Header.astro`](src/components/ui/Header.astro#L119-L139) e [`src/scripts/effects/chapter-nav.ts`](src/scripts/effects/chapter-nav.ts#L15-L35):**
   - Quando `<section id="solucoes">` está dentro de `.cena__palco` (`position: sticky; top: 0`), rolar para o topo de `<section>` posiciona o scroll no **início** da `.cena` (`progress = 0`), onde os cards estão ocultos (`opacity: 0`) e as palavras apagadas (`opacity: 0.22`). E se o usuário já estiver no meio da `.cena`, `alvo.getBoundingClientRect().top` é `0`.
   - **Correção em `motor.irPara(alvo)` (`motor.ts` linha 632):** Se `alvo` for string (`#id`) ou `HTMLElement`, resolver o elemento DOM `el`; se `el` estiver dentro de uma `.cena.cena--ativa` (ou contiver uma `.cena.cena--ativa` cujo palco seja o bloco principal da seção, exceto `#por-que` onde só os diferenciais ficam na `.cena` — nesse caso a posição final da `.cena` mostra o título + 4 diferenciais todos acesos logo acima da tabela!), calcular o destino numérico como:
     `const destino = cena.getBoundingClientRect().top + window.scrollY + cena.offsetHeight - window.innerHeight;`
     e passar `destino` para `lenis.scrollTo(destino, ...)`. Nessa posição, `.cena__palco` ainda está em `top: 0` ocupando a tela inteira e o `ScrollTrigger` da cena está em `progress = 1` (tudo 100% visível e estável).
   - Em `chapter-nav.ts` (linha 7): para cada link, medir `const caixa = secao.closest<HTMLElement>('.cena') ?? secao;` no `IntersectionObserver` e no `atualizar()`, para que o capítulo continue marcado como ativo durante todo o percurso da `.cena`.

### 3.5 `entradas.ts` e `swallow-sketch.ts`
8. **[`src/scripts/effects/entradas.ts`](src/scripts/effects/entradas.ts#L16-L45):**
   - `MAPA_CUES` (linha 17) e `comCue` (linha 40) capturam `#problema .conversa__visto` (`data-cue="pouso-no-fio"`). Se `entradas.ts` não filtrar `comCue` além de `linhas` e `itens`, `.conversa__visto` será animado pelo cue do `S2` antes de a cena de `#problema` começar.
   - **Correção:** `cenas.ts` marca os containers/elementos que anima com o atributo `data-cena-controlado`. Em `entradas.ts`, definir `const emCena = (el: Element): boolean => el.closest('[data-cena-controlado]') !== null;`, pular `MAPA_CUES` se `alvo` estiver `emCena(alvo)`, e filtrar `comCue`, `linhas` e `itens` com `!emCena(el)`. Assim, elementos fora do palco preso (como `.pq__tabela` em `PorQue`, `Prova`, `Perguntas`, e listas soltas no celular) continuam recebendo animação normal de `entradas.ts`.
9. **[`src/scripts/effects/swallow-sketch.ts`](src/scripts/effects/swallow-sketch.ts#L61-L66) e [`src/components/sections/ComoFunciona.astro`](src/components/sections/ComoFunciona.astro#L49-L55):**
   - `swallow-sketch.ts` cria um `ScrollTrigger` com `trigger: secao, start: 'top bottom', end: '60% center'`, que termina antes mesmo de `como-funciona` encostar em `top: 0`.
   - **Correção:** Permitir editar `src/scripts/effects/swallow-sketch.ts`: se `const cena = secao.closest<HTMLElement>('.cena--ativa')` existir, usar `trigger: cena, start: 'top top', end: 'bottom bottom'` (e não marcar `.etapa` com `ativa` antes da hora, deixando `cenas.ts` ou o progresso `0..1` da `.cena` sincronizar croqui e etapas).

### 3.6 Acessibilidade do `SplitText`, `Titulo.astro` e Contraste AA
10. **[`src/components/ui/Titulo.astro`](src/components/ui/Titulo.astro#L30) e `SplitText` (`gsap/SplitText`):**
    - Em `Titulo.astro` linha 30, falta um espaço `' '` entre os `<span class="titulo__linha">`, colando palavras entre linhas em `h2.textContent`.
    - `SplitText` com `tag: 'span'` não define `display: inline-block` nas palavras (`node_modules/gsap/SplitText.js` linha 50).
    - `SplitText` com `aria: 'auto'` adiciona `aria-hidden="true"` nas palavras (fazendo [`scripts/contraste.mjs`](scripts/contraste.mjs#L86) ignorar todos os títulos!) e, se aplicado em `.titulo__linha`, coloca `aria-label` num `<span>` sem `role`.
    - Se `SplitText` dividir dentro de `.destaque-laranja` ou `.manuscrita`, a pílula branca (`background: var(--cloud)`) fica visível vazia enquanto as palavras internas estão em `opacity: 0.22`, e o `<svg>` de `handwrite.ts` é perdido.
    - **Correção:**
      1. Em `Titulo.astro`, renderizar `{i > 0 && ' '}` entre `.titulo__linha`.
      2. Em `cenas.ts`, usar `SplitText.create(alvos, { type: 'words', tag: 'span', wordsClass: 'palavra', aria: 'none', ignore: '.destaque-laranja, .manuscrita, [data-handwrite], .titulo__cola' })`.
      3. Animar `.destaque-laranja` como bloco único (`fromTo` de `{ opacity: 0, y: 10 }` para `{ opacity: 1, y: 0 }`).
      4. Adicionar `.palavra { display: inline-block; }` no CSS.

---

## 4. PLANO REVISADO COMPLETO (v2)

> **Pronto para aplicação direta pelo agente de código (Codex GPT 6.1 Sol) sem mais perguntas.**

# v09 (v2) — Cenas presas: loop no fundo, palavras e elementos animados pelo scroll

## 1. Objetivo
1. **Zero faixa de rolagem com fundo congelado:** toda seção parada toca o loop `L2` (`L2-fio-loop.mp4`, mudo, `playsinline`, sem controle por scroll), dissolvendo em meio-tom na entrada e na saída; `S1 + S1b + S2` formam uma zona única sob o hero preso; `modulos` tem `S4` cobrindo todo o percurso preso (`S4.fim === S5.inicio`).
2. **Cenas presas (`sticky`) com leitura guiada por GSAP:** enquanto o loop `L2` roda livre ao fundo, o scroll controla uma timeline GSAP (`scrub: 0.5`) que acende as palavras do título e revela em sequência as mensagens/cards da seção.

## 2. Alterações no Motor e Configuração de Movimento

### 2.1 `src/config/motion.ts`
1. Em `chapters`, alterar `S1`:
   ```ts
   { id: 'S1', section: null, placeholderSeconds: 6, focus: [0.62, 0.45] },
   ```
   (Mantendo o tipo `'transicao'` em `SectionId` apenas para compatibilidade de tipos com `manifest.json` existente, sem precisar rodar `npm run frames`).
2. Adicionar em `motion`:
   ```ts
   /** Loop exibido enquanto uma seção está parada (quando o manifest não define loop próprio para ela). */
   loopPorSecao: {
     problema: 'L2',
     'rov-faz': 'L2',
     'como-funciona': 'L2',
     solucoes: 'L2',
     'por-que': 'L2',
     'pra-quem': 'L2',
     contato: 'L2',
   } as Partial<Record<SectionId, 'L0' | 'L2' | 'LF'>>,
   ```
   *(Nota: `modulos` não entra em `loopPorSecao` porque sua fixação acontece durante o voo em bando do `S4` e encosta direto em `S5`).*

### 2.2 `src/scripts/engine/linha-do-tempo.ts`
1. Importar `motion, type SectionId` de `../../config/motion`.
2. Atualizar `private loop(secao: string): LoopEntry | undefined`:
   ```ts
   private loop(secao: string): LoopEntry | undefined {
     const direto = this.manifest.loops.find((l) => l.section === secao && l.source === 'video');
     if (direto) return direto;
     const idMapa = motion.loopPorSecao[secao as SectionId];
     if (idMapa) {
       const mapeado = this.manifest.loops.find((l) => l.id === idMapa && l.source === 'video');
       if (mapeado) return mapeado;
     }
     return this.manifest.loops.find((l) => l.section === secao);
   }
   ```
3. Na linha 82 (retorno final de `estado(scrollY)`), incluir `loop: this.loop(ultimo.section ?? '')`:
   ```ts
   const secao = ultimo.section ?? '';
   return { tipo: 'parado', trecho: ultimo, secao, loop: this.loop(secao) };
   ```

### 2.3 `src/scripts/engine/motor.ts`
1. Atualizar `loopDaSecao` (linha 291) para consultar o manifest e depois `motion.loopPorSecao`:
   ```ts
   const loopDaSecao = (secao: string | null | undefined): LoopEntry | undefined => {
     if (!secao) return undefined;
     const direto = manifest.loops.find((l) => l.section === secao && l.source === 'video');
     if (direto) return direto;
     const idMapa = motion.loopPorSecao[secao as keyof typeof motion.loopPorSecao];
     return idMapa ? manifest.loops.find((l) => l.id === idMapa && l.source === 'video') : undefined;
   };
   ```
2. **Correção crítica nos placeholders (`S5–S9`):** em `pintarEstado(estado)` (linha 436, logo após `nuvensDaViagem(...)`), chamar `dissolverLoops(estado);` antes do `return true;`.
3. **Correção do tema nas seções paradas com loop:** em `temaAnterior(estado)` (linha 506) e `aplicarTema(estado)` (linha 512):
   ```ts
   function temaAnterior(estado: Estado): Theme | undefined {
     if (estado.tipo !== 'viagem') return undefined;
     if (estado.anterior) return loopDaSecao(estado.anterior.section)?.theme ?? estado.anterior.theme;
     return estado.trecho.id === manifest.chapters[0]?.id ? temaDoHero : undefined;
   }

   function aplicarTema(estado: Estado): void {
     const fonte: ChapterEntry | LoopEntry =
       estado.tipo === 'loop'
         ? estado.loop
         : estado.tipo === 'parado' && estado.loop?.source === 'video'
           ? estado.loop
           : estado.trecho;
     const anteriorTema = estado.tipo === 'viagem' && estado.progresso < 0.5 ? temaAnterior(estado) : undefined;
     const tema: Theme = anteriorTema ?? fonte.theme;
     if (tema !== ultimoTema) {
       raiz.dataset.theme = tema;
       ultimoTema = tema;
     }
     raiz.style.setProperty('--tint', fonte.tint);
   }
   ```
4. **Correção de navegação por âncora (`irPara` em `motor.ts`, linha 632):**
   Quando `alvo` for `string` (ex.: `'#solucoes'`) ou `HTMLElement`, resolver o elemento `el`:
   - Se `el` for `#inicio` (ou dentro de `.prende`), rolar para `0`.
   - Se `el` estiver dentro de `.cena.cena--ativa` (ou se `el` contiver `.cena.cena--ativa` como em `#por-que`), calcular o fim do percurso sticky daquela `.cena`:
     ```ts
     const cena = el.closest<HTMLElement>('.cena.cena--ativa') ?? el.querySelector<HTMLElement>('.cena.cena--ativa');
     const destino = cena
       ? Math.max(0, cena.getBoundingClientRect().top + window.scrollY + cena.offsetHeight - window.innerHeight)
       : el;
     ```
     e passar `destino` para `lenis.scrollTo(destino, ...)`. Assim a seção pousa enquadrada em `top: 0` com `progress = 1` (todo o conteúdo 100% revelado e estável no `ScrollTrigger`).

### 2.4 `src/pages/index.astro` e `src/scripts/effects/hero-preso.ts`
1. Em `src/pages/index.astro`:
   - Remover `{ secao: 'transicao', id: 'mergulho' }` do array `ordem`.
   - Em `@media (min-width: 820px)` para `.fixa`, remover `padding-bottom: 110vh` de `:global(html.motor-ativo) .fixa` e definir:
     ```css
     @media (min-width: 820px) {
       :global(html.motor-ativo) .fixa__secao {
         position: sticky;
         top: 0;
       }
       :global(html.motor-ativo) .fixa .zona {
         margin-top: -50vh;
         height: calc(var(--altura) + 50vh);
       }
     }
     ```
     *(Isso mantém `Modulos` presa durante todo o `S4` e faz `S4.fim === S5.inicio`, eliminando o `1,09` tela parada sem loop no desktop).*
2. Em `src/scripts/effects/hero-preso.ts`:
   - Calcular a fração do `S1` dentro da zona combinada `S1,S1b,S2`:
     ```ts
     const ids = (zona.dataset.zona ?? 'S1').split(',').map((s) => s.trim()).filter(Boolean);
     const fracaoS1 = (): number => {
       const caps = window.rovMotor?.manifest.chapters;
       const seg = (id: string) => caps?.find((c) => c.id === id)?.seconds ?? 6;
       const total = ids.reduce((s, id) => s + seg(id), 0) || 1;
       return seg(ids[0] ?? 'S1') / total;
     };
     ```
   - No `ScrollTrigger.create`, usar `end: () => '+=' + Math.round(zona.offsetHeight * fracaoS1())`.
   - Na timeline `linha`: indicador some de `0` a `0.12`; `.hero__texto` some de `0.04` a `0.30` (antes das nuvens brancas do `S1`).

---

## 3. Arquitetura das Cenas Presas (`cenas.ts` + DOM + CSS)

### 3.1 Estrutura HTML e CSS das Cenas
Para não quebrar seletores existentes (`#problema`, `[data-section]`, `.fundo-estatico`) e permitir cenas parciais (como em `PorQue`, onde a tabela fica fora da cena, ou no celular em `Problema` e `RovFaz`):
- Nas seções inteiras presas no desktop (`Problema`, `RovFaz`, `ComoFunciona`, `Solucoes`, `PraQuem`, `Contato`), `<Secao>` envolve ou é envolvida por `<div class="cena" data-cena="<nome>"><div class="cena__palco">...</div></div>` (ou `Secao.astro` aceita prop opcional `cena?: string` que renderiza `<div class="cena" data-cena={cena}><div class="cena__palco"><section ...>...</section></div></div>`).
- Em `PorQue.astro`, a seção tem a tabela comparativa grande: `<Secao id="por-que" secao="por-que">` permanece por fora, e dentro dela `<div class="cena" data-cena="por-que"><div class="cena__palco"><div class="pq__abertura">...(.pq__texto + .pq__difs)...</div></div></div>`, seguida por `.pq__tabela` e `.cta-leve-wrap` **fora** de `.cena`.
- Em `Problema.astro` e `RovFaz.astro`, marcar `.problema__topo` e `.rovfaz__topo` com `data-cena-mobile-palco` para que, no celular (`< 820px`), `cenas.ts` prenda apenas o bloco de topo (título + conversa do WhatsApp, que cabe em `< 844px`), deixando `.problema__dores` e `.rovfaz__funcoes` rolarem normalmente abaixo!

**Regras CSS (em `src/styles/base.css` ou `src/pages/index.astro`):**
```css
.palavra {
  display: inline-block;
}

/* Só ativa sticky quando o motor está ativo E cenas.ts confirmou que o palco cabe na tela (.cena--ativa) */
html.motor-ativo .cena.cena--ativa {
  position: relative;
}
html.motor-ativo .cena.cena--ativa::after {
  content: '';
  display: block;
  height: calc(var(--passos, 4) * var(--passo-vh, 35svh));
}
html.motor-ativo .cena.cena--ativa > .cena__palco {
  position: sticky;
  top: 0;
  min-height: 100svh;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
/* Quando o palco no celular é só o bloco de topo (.problema__topo / .rovfaz__topo) */
html.motor-ativo .cena--mobile-topo {
  position: relative;
}
html.motor-ativo .cena--mobile-topo::after {
  content: '';
  display: block;
  height: calc(var(--passos-mobile, 3) * 30svh);
}
html.motor-ativo .cena--mobile-topo > [data-cena-mobile-palco] {
  position: sticky;
  top: calc(var(--header-h) + 0.75rem);
  z-index: 2;
}
```

**Ajustes de compactação no desktop (`@media (min-width: 820px)`) para caber em `1440×900` (`<= 860px`):**
- `html.motor-ativo .cena.cena--ativa .secao`: `padding-block: calc(var(--header-h) + 1.25rem) 1.5rem; min-height: 100svh; display: flex; flex-direction: column; justify-content: center;`
- Em `RovFaz.astro`: dentro de `.cena--ativa`, `.rovfaz { gap: 1.25rem; }`, `.rovfaz__topo { gap: 1.5rem; }`, `.rovfaz__conversa :global(.msg) { padding: 0.38rem 0.65rem; font-size: 0.9375rem; }`, `.rovfaz__funcoes :global(.card-vidro) { padding: 1rem 1.15rem; }`, `.funcao__icone { margin-bottom: 0.4rem; width: 24px; height: 24px; }`.
- Em `ComoFunciona.astro`: dentro de `.cena--ativa`, `.como { gap: 1rem; }`, `.como__etapas { gap: 0.5rem; }`, `.etapa { padding: 0.65rem 1rem; }`, `.etapa__texto { font-size: 0.95rem; line-height: 1.38; }`, `.como__garantias { margin-top: 0.25rem; gap: 1rem; }`.
- Em `Solucoes.astro`: dentro de `.cena--ativa`, `.sol { gap: 1.25rem; }`, `.sol__cards { padding-top: 0.5rem; }`, `.sol__item--destaque :global(.sol__card) { padding-block: 1.35rem; }`.
- Em `PorQue.astro`: `.pq__abertura` dentro de `.cena--ativa` com `padding-block: calc(var(--header-h) + 1.5rem) 1.5rem; min-height: 100svh; display: flex; flex-direction: column; justify-content: center; gap: 1.5rem;`, e `.secao#por-que` com `padding-top: 0`.

### 3.2 `src/components/ui/Titulo.astro` (Acessibilidade entre linhas)
- Na linha 30 de `Titulo.astro`, inserir um espaço `' '` entre os `.titulo__linha` (`{linhas.map((linha, i) => <>{i > 0 && ' '}<span class="titulo__linha" data-linha>...</span></>)}`) para que `h2.textContent` nunca cole palavras de linhas diferentes (`"21h47. Ninguém"`, `"aprova e"`, `"não mais"`).

### 3.3 `src/scripts/effects/cenas.ts` (Novo) e Roteiro Exato por Seção
Registrar `{ seletor: 'body', carregar: () => import('./cenas') }` como o **1º item** de `registros` em `src/scripts/effects/index.ts`.

**Regras de funcionamento de `cenas.ts`:**
1. **Guarda de movimento reduzido e motor:** se `window.matchMedia('(prefers-reduced-motion: reduce)').matches` ou `!document.documentElement.classList.contains('motor-ativo')`, não faz nada (tudo visível em fluxo normal). Ouve `change` na media query para chamar `destroy()` se o usuário ativar movimento reduzido.
2. **SplitText seguro e acessível:**
   - Importar `{ SplitText } from 'gsap/SplitText'` e registrar `gsap.registerPlugin(ScrollTrigger, SplitText)`.
   - Para dividir um título:
     ```ts
     const split = SplitText.create(titulo.querySelectorAll('.titulo__linha'), {
       type: 'words',
       tag: 'span',
       wordsClass: 'palavra',
       aria: 'none',
       ignore: '.destaque-laranja, .manuscrita, [data-handwrite], .titulo__cola',
     });
     ```
   - `aria: 'none'` + `tag: 'span'` mantém os nós de texto reais com espaços no `<h2>` (preservando `aria-labelledby` da `<section>` e permitindo que `scripts/contraste.mjs` meça o título no fim da cena).
   - Palavras normais (`.palavra`) começam em `opacity: 0.22, y: 0` e acendem para `opacity: 1` com `stagger`.
   - O `.destaque-laranja` (se existir no título) começa em `opacity: 0, y: 10` e anima inteiro para `opacity: 1, y: 0` (com sua tarja branca `--cloud` junto).
3. **Verificação de cabimento na viewport (`100svh`):**
   - No desktop (`window.innerWidth >= 820`): aplica `.cena--ativa` e `--passos` na `.cena`, e mede `palco.scrollHeight <= window.innerHeight + 4`. Se couber, mantém `.cena--ativa` e cria o `ScrollTrigger` na `.cena` (`start: 'top top', end: 'bottom bottom', scrub: 0.5`). Se não couber (ex.: janela muito baixa), remove `.cena--ativa` e anima apenas o título em fluxo (`start: 'top 80%', end: 'top 25%', scrub: 0.5`), deixando os cards para `entradas.ts`.
   - No celular (`window.innerWidth < 820`):
     - Em `problema` e `rov-faz`: se o bloco `[data-cena-mobile-palco]` (`.problema__topo` / `.rovfaz__topo`) couber em `window.innerHeight - 80`, ativa `.cena--mobile-topo` na wrapper do topo e anima o título + conversa preso por `--passos-mobile`, deixando os cards abaixo para `entradas.ts`.
     - Nas demais seções no celular (`como-funciona`, `solucoes`, `por-que`, `pra-quem`, `contato`): não prende em `sticky`; marca apenas o `<h2 class="titulo">` com `data-cena-controlado` e anima suas palavras com `ScrollTrigger` (`trigger: titulo, start: 'top 85%', end: 'top 35%', scrub: 0.5`), deixando os cards para `entradas.ts`.
4. **Marcação `data-cena-controlado`:**
   - Todo elemento animado por `cenas.ts` (ou o container `.cena__palco` quando `.cena--ativa` está ligada) recebe `data-cena-controlado="1"` antes de `entradas.ts` iniciar.
5. **Foco por teclado (`focusin`):**
   - Nunca aplicar `inert` ou `visibility: hidden` permanente em links/botões/campos dentro da `.cena`.
   - Se um elemento dentro de uma `.cena--ativa` receber foco de teclado (`:focus-visible`) enquanto o `ScrollTrigger` da cena estiver com `progress < 0.9`, rolar para o fim da cena (`cena.getBoundingClientRect().top + window.scrollY + cena.offsetHeight - window.innerHeight`) ou revelar imediatamente os elementos da cena (`tl.progress(1)`).
6. **Platô final em todas as timelines de cena presa:**
   - A timeline de cada `.cena--ativa` vai de `t = 0` a `t = 1.0`:
     - `0.00 → 0.05`: estabilização inicial;
     - `0.05 → 0.86`: passos de animação (palavras + mensagens/cards);
     - `0.86 → 1.00`: platô final de leitura (todos os elementos da cena em `opacity: 1, y: 0`).
7. **Roteiro por seção (no desktop `.cena--ativa`):**
   - **1. `problema` (`--passos: 4`, `+140svh`):**
     - Passo 1 (`0.05 → 0.25`): palavras de "Seu cliente chamou às 21h47." acendem (`0.22 → 1`) + bolha `.msg--cliente` entra (`opacity: 0, y: 16 → 1, 0`).
     - Passo 2 (`0.25 → 0.45`): `.destaque-laranja` ("Ninguém respondeu.") entra (`opacity: 0, y: 10 → 1, 0`) + `.conversa__visto` ("visto há 14 h") entra (`opacity: 0 → 1`).
     - Passo 3 (`0.45 → 0.68`): cards de dor 1 e 2 (`.problema__dor`) entram em sequência (`opacity: 0, y: 20 → 1, 0`).
     - Passo 4 (`0.68 → 0.86`): card de dor 3 entra (`opacity: 0, y: 20 → 1, 0`). Todos os 3 cards permanecem em `opacity: 1`.
   - **2. `rov-faz` (`--passos: 5`, `+175svh`):**
     - Passo 1 (`0.05 → 0.20`): palavras de "A ROV responde." acendem + `.destaque-laranja` ("Em segundos.") entra + `.rovfaz__intro` entra.
     - Passo 2 (`0.20 → 0.36`): mensagens 1 (cliente) e 2 (agente) da conversa entram com stagger.
     - Passo 3 (`0.36 → 0.52`): mensagens 3 (cliente) e 4 (agente) entram.
     - Passo 4 (`0.52 → 0.68`): mensagens 5 (cliente) e 6 (agente) entram.
     - Passo 5 (`0.68 → 0.86`): os 4 cards de `.rovfaz__funcoes > li` e `.rovfaz__rodape` entram com stagger (`opacity: 0, y: 18 → 1, 0`), todos permanecendo em `opacity: 1`.
   - **3. `modulos`:**
     - Continua com `.fixa` e cues por quadro do `S4` (`modulo-1/2/3`). Não entra em `cenas.ts`.
   - **4. `como-funciona` (`--passos: 5`, `+175svh`):**
     - Passo 1 (`0.05 → 0.20`): palavras de "Feito sob " acendem + `[data-handwrite]` ("medida") é revelado.
     - Passos 2 a 5 (`0.20 → 0.82`): as 5 etapas (`.como__etapas > .etapa`) entram uma a uma (`opacity: 0, y: 16 → 1, 0`), sincronizadas com o croqui (`swallow-sketch.ts` usa `trigger: cena, start: 'top top', end: 'bottom 88%'`).
     - Fim (`0.76 → 0.86`): as 3 garantias (`.como__garantias > .garantia`) entram (`opacity: 0, y: 12 → 1, 0`).
   - **5. `solucoes` (`--passos: 4`, `+140svh`):**
     - Passo 1 (`0.05 → 0.25`): palavras de "Escolha por onde começar." acendem.
     - Passos 2 a 4 (`0.25 → 0.75`): os 3 `.sol__item` entram um a um (`opacity: 0, y: 22 → 1, 0`), mantendo todos em `opacity: 1`.
     - Fim (`0.75 → 0.86`): `.sol__rodape` (nota + botão "Agendar diagnóstico") entra (`opacity: 0, y: 12 → 1, 0`).
   - **6. `por-que` (`--passos: 4`, `+140svh` apenas em `.pq__abertura` = título + 4 diferenciais):**
     - Passo 1 (`0.05 → 0.28`): palavras de "Você testa, aprova" acendem + `.destaque-laranja` ("e só depois paga o restante.") entra.
     - Passos 2 a 4 (`0.28 → 0.86`): os 4 cards de `.pq__difs > li` entram um a um (`opacity: 0, y: 20 → 1, 0`), todos permanecendo em `opacity: 1`.
     - `.pq__tabela`, `.cta-leve-wrap` e a seção `#prova` ficam fora da `.cena` e rolam normalmente com `entradas.ts`.
   - **7. `pra-quem` (`--passos: 4`, `+140svh`):**
     - Passo 1 (`0.05 → 0.25`): palavras de "Falamos não" acendem + `.destaque-laranja` ("mais do que sim.") entra.
     - Passos 2 a 4 (`0.25 → 0.86`): os 2 cards de coluna já estão visíveis e seus itens (`li`) entram alternando entre "É pra você se" e "Não é pra você se" (`sim[0], nao[0], sim[1], nao[1], sim[2], nao[2], sim[3]`), mais `.cta-leve-wrap` no final.
     - A seção `#perguntas` fica fora de `.cena` (usa `faq-parallax.ts` + `entradas.ts`), mas seu título "Antes de você *perguntar*." também recebe a leitura guiada de palavras em fluxo.
   - **8. `contato` (`--passos: 1`, `+35svh`):**
     - Apenas as palavras do título "Vamos conversar?" e o parágrafo `.contato__intro p` acendem (`0.05 → 0.75`).
     - **Regra inegociável de usabilidade:** o `<CardVidro><Formulario /></CardVidro>` e `.contato__alternativa` **nunca** começam com `opacity < 1` nem `y != 0` (remover `data-entra` do wrapper do formulário em `Contato.astro`), ficando 100% visíveis e clicáveis desde o instante `0`.
8. Ao final do `init()` de `cenas.ts` (e no listener de `resize` com debounce), chamar `ScrollTrigger.refresh()`.

---

## 4. Lista Exata de Arquivos Permitidos (para o Codex)

**Pode criar/editar:**
- `src/config/motion.ts` (`S1.section = null`, `motion.loopPorSecao`)
- `src/scripts/engine/linha-do-tempo.ts` (resolução de `loop(secao)` com `motion.loopPorSecao` e retorno final de `estado()`)
- `src/scripts/engine/motor.ts` (`loopDaSecao`, chamada a `dissolverLoops(estado)` no ramo placeholder de `pintarEstado`, `aplicarTema`/`temaAnterior` usando `estado.loop`, e `irPara` resolvendo o fim de `.cena.cena--ativa`)
- `src/pages/index.astro` (remover item `transicao`/`mergulho` de `ordem`; ajustar `.fixa` para `S4.fim === S5.inicio`)
- `src/components/ui/Secao.astro` (suporte opcional a wrapper `.cena` / `.cena__palco`)
- `src/components/ui/Titulo.astro` (espaço `' '` entre `.titulo__linha`)
- `src/components/sections/Problema.astro`, `src/components/sections/RovFaz.astro`, `src/components/sections/ComoFunciona.astro`, `src/components/sections/Solucoes.astro`, `src/components/sections/PorQue.astro`, `src/components/sections/PraQuem.astro`, `src/components/sections/Contato.astro`
- `src/scripts/effects/cenas.ts` (**novo**)
- `src/scripts/effects/index.ts` (registrar `./cenas` como 1º item de `registros`)
- `src/scripts/effects/hero-preso.ts` (usar fração de `S1` na zona `S1,S1b,S2`)
- `src/scripts/effects/entradas.ts` (ignorar elementos com `closest('[data-cena-controlado]')` em `MAPA_CUES`, `comCue`, `linhas` e `itens`)
- `src/scripts/effects/swallow-sketch.ts` (usar `.cena--ativa` como `trigger` com `start: 'top top', end: 'bottom 88%'` quando presente)
- `src/scripts/effects/chapter-nav.ts` (observar `secao.closest('.cena') ?? secao`)
- `src/styles/base.css` (estilos de `.palavra`, `.cena--ativa` e `.cena--mobile-topo`)
- `docs/MOTION.md` e `DECISIONS.md` (documentar o modo cena e `loopPorSecao`)

**PROIBIDO editar ou tocar:**
- `scripts/` (não rodar nem editar `extract-frames.mjs`), `public/frames/`, `public/video/`, `public/keyframes/`, `assets/`, `referencias/`, `src/content/copy.ts`, `src/config/site.ts`, `src/lib/filme.ts` (mantê-lo intacto preserva o fallback estático de `prefers-reduced-motion`).

---

## 5. Critérios de Pronto Verificáveis (Playwright + Métricas de Aceite)

1. **Build e Tipos:**
   - `npm run check` → **0 erros, 0 warnings**.
   - `npm run build` → **0 erros**.
2. **Zero Faixa de Rolagem Congelada (medido via Playwright em `1440×900` e `390×844`, passos de `20 px` do topo ao fim da página):**
   - Em cada passo, avaliar `const e = window.rovMotor.estado()`:
   - **Critério de aceite:** **`0` passos** (0 px) em que `e.tipo === 'parado' && (!e.loop || e.loop.source !== 'video')`. Em 100% da página, ou `e.tipo === 'viagem'`, ou `e.loop.id` é `'L0'` / `'L2'` (ou `'LF'` no rodapé).
   - O elemento `#mergulho` / seção `transicao` não existe mais no DOM.
3. **Verificação de Cabimento e Cenas Presas (`1440×900`):**
   - Todas as 7 cenas (`problema`, `rov-faz`, `como-funciona`, `solucoes`, `por-que`, `pra-quem`, `contato`) devem ter a classe `.cena--ativa` no desktop `1440×900`.
   - Para cada `.cena--ativa > .cena__palco`, `palco.scrollHeight <= 900` (nenhum conteúdo cortado).
   - Ao rolar do `start` ao `end` de uma `.cena--ativa` (ex.: `problema`):
     - em `progress = 0.02`: `palco.getBoundingClientRect().top === 0`, primeira `.palavra` com `opacity < 0.35`, último card com `opacity === 0`;
     - em `progress = 0.92` (platô final): `palco.getBoundingClientRect().top === 0`, todas as `.palavra` com `opacity === 1`, todos os cards com `opacity === 1` (nenhum card em `0.55`).
4. **Usabilidade do Formulário (`#contato`):**
   - Em qualquer posição de scroll, `getComputedStyle(document.querySelector('#contato form')).opacity === '1'` e `visibility === 'visible'`.
5. **Navegação por Âncoras (`Header` e `ChapterNav`):**
   - Clicar em `#solucoes` ou `#como-funciona` no `Header` e aguardar `1500 ms`: a seção deve estar visível na viewport e **todos os cards e palavras da seção devem estar com `opacity >= 0.99`**.
6. **Acessibilidade e Movimento Reduzido:**
   - Nenhum `<span class="titulo__linha">` ou `<span class="palavra">` pode ter atributo `aria-label` (0 violações de `aria-prohibited-attr`), e `document.querySelector('#por-que-titulo').textContent` deve conter espaço entre `"aprova"` e `"e"` (`"Você testa, aprova e só depois paga o restante."`).
   - Em contexto com `reducedMotion: 'reduce'`: **0 elementos** `.cena--ativa`, **0 elementos** `.palavra`, e todos os títulos e cards com `opacity === 1`.
7. **Varredura de Contraste AA e QA Visual:**
   - `node scripts/contraste.mjs` → **0 falhas** (desktop e mobile).
   - `node scripts/contraste.mjs --reduzido` → **0 falhas** (desktop e mobile).
   - `npm run qa -- --out qa/screenshots/v09` → **0 erros** de console/página/rolagem.
