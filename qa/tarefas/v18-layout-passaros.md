# v18 — Texto que nunca encosta no pássaro (especificação do orquestrador)

Decisões do orquestrador para a v18. Os agentes implementam exatamente isto; se algo for impossível, escolha a alternativa
mais próxima, registre em `DECISIONS.md` e siga. Dados da medição (fase 1) em `qa/analise-v18/` (máscaras por quadro,
`areas-livres.json`, `linha-do-tempo.json`, `sobreposicao-atual.json`, mapas `mapa-*.png`).

## Regra de aceite (não negociável)
- `qa/tests/sobreposicao-passaros.mjs` com o critério padrão (destaque + margem de 12 px) termina com **0 passos com
  sobreposição** em `#solucoes`, `#por-que`, `#prova`, `#pra-quem`, `#perguntas`, nas telas 1440×900, 1280×720,
  1920×1080, 390×844 e 360×780 (acrescente as que faltam ao teste).
- Meta secundária: 0 px também com os outros pássaros do bando no desktop; no celular, o mínimo possível.
- Contraste AA mantido (`node scripts/contraste.mjs --preset zonas` = 0 abaixo da meta), `npm run check` 0 erros,
  `npm run build`, `qa/tests/v12-fluxo.mjs`, `qa/tests/v13-conteudo-continuo.mjs` e `qa/tests/zonas-texto.mjs` passando
  (atualize as expectativas desses testes só onde a mudança de layout for intencional).
- Nenhum texto novo inventado: frases, títulos e números continuam vindo de `src/content/copy.ts` sem mudança de redação.
  Rótulos decorativos sem texto (`aria-hidden`) são permitidos.

## Medidas que valem para todos
- Pássaros no desktop: terço esquerdo/central. **Área livre: x ≥ ~67 % da largura do QUADRO** em todo S7 e S8
  (em 1440×900 com cover e focus 0,5: x ≈ 966–1440). Topo e faixa inferior também quase livres, mas não use.
- Celular (cover corta as laterais): pássaros no terço de cima/meio; **área livre = faixa de baixo** (S7: y ≳ 60 % da
  altura; S8: y ≳ 65 %). Use os dados de `areas-livres.json`/máscaras para fixar o valor exato por seção.

## A. Modo "coluna livre" (desktop e telas largas: proporção da janela ≥ 1,2)
- Todo o conteúdo de `#solucoes`, `#por-que`, `#prova`, `#pra-quem`, `#perguntas` fica numa **única coluna à direita**,
  sobre a área livre do quadro. A posição vem do mapeamento quadro→tela (cover + `focus` do trecho em `motion.ts`):
  `--livre-x` = posição na tela do x = 0,67 do quadro (+ 24 px de respiro); `--livre-w` = até a borda direita menos o
  gutter da página (limite máx. 34rem). Calculado por JS no resize (não por quadro), em `src/scripts/effects/coluna-livre.ts`,
  escrito como variáveis CSS em `:root`. Fallback sem JS: `--livre-x: 67vw; --livre-w: min(30vw, 34rem)`.
- O contêiner de conteúdo de cada uma dessas seções recebe o atributo `data-coluna-livre`. No modo largo:
  `margin-left: var(--livre-x); width: var(--livre-w)`; tudo empilhado em 1 coluna; nada mais largo que a coluna.
- Conversões de formato dentro da coluna:
  - Cards de "Soluções" (3), diferenciais de "Por que" (4), colunas "É pra você se / Não é pra você se": **empilhados**.
  - Tabela comparativa de "Por que": versão compacta empilhada (a mesma estrutura semântica de tabela, em linhas
    "critério → ROV vs. genérico"), como a versão do celular se existir; nada de rolagem horizontal.
  - Título grande "Voe mais alto." pode ficar onde está se a medição mostrar 0 px no destaque; senão vai para a coluna.
- Alinhamento do texto à esquerda dentro da coluna. Botões e CTA no fim do bloco, largura natural.

## B. Modo "janela de baixo" (celular e telas estreitas/retrato: proporção < 1,2)
- O conteúdo continua no fluxo normal, largura total, mas **some antes de entrar na faixa dos pássaros**: uma linha de
  corte fixa na tela (`--corte-vp`, em px a partir do topo da janela, por seção, vinda das máscaras) e uma máscara CSS no
  contêiner `[data-coluna-livre]`: transparente acima de `--corte-vp`, opaco abaixo de `--corte-vp + 48px` (degradê).
  Implementação: `mask-image: linear-gradient(to bottom, transparent calc(var(--corte-vp) - var(--topo-vp)), #000
  calc(var(--corte-vp) - var(--topo-vp) + 48px))`, com `--topo-vp` = `getBoundingClientRect().top` do contêiner,
  atualizado só para as seções visíveis, num único `gsap.ticker`/rAF, sem `getComputedStyle` por quadro.
- Espaço entre blocos: no celular, cada bloco (card, coluna, CTA, pergunta) separado o bastante para que apareça na
  janela de baixo e saia por cima sozinho (gap mínimo ≈ 30 vh entre blocos grandes). O ritmo do vídeo não muda.
- O teste de sobreposição passa a considerar só a parte de cada elemento abaixo de `--corte-vp` (a parte acima está
  transparente). Elementos com opacidade efetiva < 0,05 não contam.
- `prefers-reduced-motion`: sem motor de vídeo (keyframes parados); a máscara continua valendo no celular.

## C. Caixas adaptadas ao fundo
- Duas famílias, ligadas ao tema que o motor já publica (`:root[data-theme]`):
  - **Céu claro** (`dark-on-light`, início do S7, S6/Soluções): vidro claro — fundo `rgba(253,253,254,0.72)`,
    `backdrop-filter: blur(14px) saturate(1.2)`, borda 1px `rgba(255,255,255,0.65)`, sombra suave
    `0 8px 32px rgba(11,37,64,0.12)`, texto `--ink`.
  - **Céu fundo/noite** (`light-on-dark`, resto do S7 e S8): vidro escuro — fundo `rgba(11,37,64,0.55)`,
    `backdrop-filter: blur(12px)`, borda 1px `rgba(191,227,255,0.18)`, texto `--cloud`, destaques laranja.
  - Troca entre as duas com `transition` de 400 ms em `background-color`, `border-color`, `color`.
- Aplicar no componente compartilhado das caixas (`src/components/ui/CardVidro.astro` e o que mais as seções usarem
  para caixas), com tokens em `src/styles/tokens.css`. Sem fallback branco chapado: sem `backdrop-filter`, usar o fundo
  com alfa 0,9.

## D. Elementos de propósito nas áreas vazias (decorativos, `aria-hidden`, sem texto)
- **S7 — "altímetro"**: uma linha vertical fina à direita da coluna (ou na borda direita da tela), com marcas
  horizontais curtas a cada ~8 % da altura, que se preenche de baixo para cima conforme o progresso do S7 (o bando
  subindo). Cor `--cloud` com alfa 0,5; marca ativa em laranja. Sem números. Só existe enquanto o S7 está na tela.
- **S8 — "constelação" das Perguntas**: cada pergunta do accordion ganha um ponto (estrela pequena, 4–6 px, brilho
  suave) à esquerda, e uma linha fina (1px, `rgba(191,227,255,0.35)`) liga os pontos, como as constelações do vídeo.
  A pergunta aberta tem o ponto em laranja.
- Ambos respeitam a regra de aceite (não encostam no destaque) e `prefers-reduced-motion` (estáticos).

## E. Divisão de trabalho (cada agente só nos seus arquivos)
- **Agente 1 — sistema + Soluções**: `src/scripts/effects/coluna-livre.ts` (e registro em `src/scripts/effects/index.ts`),
  `src/styles/coluna-livre.css` (importado onde os estilos globais são importados), tokens em `src/styles/tokens.css`,
  `src/components/ui/CardVidro.astro` (e outros componentes `ui/` de caixa), `src/components/sections/Solucoes.astro`,
  `qa/tests/sobreposicao-passaros.mjs` (telas novas + regra da máscara do modo B), e um arquivo de dados
  `src/data/corte-passaros.json` (corte por seção para o modo B e x livre para o modo A, gerado a partir de
  `qa/analise-v18/` por um script em `scripts/`). Termina primeiro o que os outros usam: o atributo `data-coluna-livre`,
  as variáveis CSS e as classes de caixa.
- **Agente 2 — Por que + Prova + altímetro**: `src/components/sections/PorQue.astro`, `src/components/sections/Prova.astro`,
  novo `src/components/ui/Altimetro.astro` (+ efeito próprio em `src/scripts/effects/altimetro.ts`; peça ao Agente 1
  — via comentário no relatório — a linha de registro em `effects/index.ts`, ou registre-o você mesmo só se o arquivo
  não tiver sido alterado por outro agente; use `git diff` para conferir).
- **Agente 3 — Pra quem + Perguntas + constelação**: `src/components/sections/PraQuem.astro`,
  `src/components/sections/Perguntas.astro`, novo `src/components/ui/ConstelacaoPerguntas.astro` (CSS/SVG; JS só se
  precisar, em `src/scripts/effects/constelacao-perguntas.ts`, mesmo cuidado com `effects/index.ts`).
- Ninguém mexe em `src/scripts/engine/`, `src/config/motion.ts`, `assets/`, `public/` ou `src/content/copy.ts`.
- Os três trabalham no mesmo worktree (`/home/user/rov-andorinhas`); não usem `git stash`, `git checkout -- .`,
  `git reset` nem nada que desfaça arquivos dos outros. Cada agente faz commit só dos SEUS arquivos (`git add <arquivos>`),
  mensagens em português terminando com as linhas de atribuição pedidas. Sem push.
- Preview: Agente 1 na porta 4331, Agente 2 na 4332, Agente 3 na 4333 (cada um com o próprio `npm run build` numa
  pasta de saída própria: `npx astro build --outDir dist-a1` etc., e `npx astro preview --outDir dist-a1 --port 4331`;
  apague a pasta no fim). `public/frames/` já está gerado; não rode `npm run frames`.
