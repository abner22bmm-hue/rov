# Volta 06 · Tarefa A — correções da revisão BRAND (item 28)

Você trabalha SOMENTE na worktree `/home/user/rov/.worktrees/v06-brand`. Sem commit, sem push. `node_modules`, `public/frames`, `public/video` e `public/keyframes` são links para o repositório principal: não apague nem altere nada neles.

## Leia antes
`CLAUDE.md`, `docs/BRAND.md`, `referencias/mockups/00-hero-escolhido.png` (olhe a imagem), `qa/revisao-28/brand.md` (o relatório inteiro) e as screenshots citadas nele (`/home/user/rov/qa/revisao-28/brand/d-00.png`, `m-00.png`, `d-03.png`, `d-36.png`, `sheet-d-18.png`).

## Arquivos que você pode editar (e só estes)
- `src/components/sections/Hero.astro`
- `src/scripts/effects/rov-layers.ts`
- `src/styles/efeitos.css`, só o bloco "Efeito 0" (`.rov-camadas*`)
- `src/components/ui/Header.astro`
- `src/components/ui/Botao.astro`, só as regras de `.botao--pilula`
- `src/components/ui/ChapterNav.astro`
- `src/components/sections/Solucoes.astro`, só o estilo do selo "Mais completo"
- `src/components/sections/Rodape.astro`

Não mexa em `src/scripts/engine/`, `tokens.css`, `base.css`, `Secao.astro`, `index.astro` nem no TEXTO do `copy.ts`. A SPEC manda no texto: "role para ver como" e o destaque inteiro de "e só depois paga o restante." ficam como estão.

## O que fazer
1. **Composição do hero, como no mockup 00.** O ROV gigante fica na parte de cima. O bloco de texto (rótulo, H1, subtítulo e botões) fica embaixo, sem nenhuma sobreposição entre as letras do ROV e o bloco de texto. Confira em 1440×900, 1440×800, 1280×720, 1920×1080, 768×1024, 390×844 e 360×740.
   - Sugestão: `rov-layers.ts` mede o topo de `.hero__texto` (coordenada do documento, com scroll 0) no init, no resize e em `document.fonts.ready`. Com isso, define na camada uma variável CSS de tamanho de fonte que deixa a base das letras pelo menos 24 px acima do rótulo.
     - O teto é `var(--fs-rov)`.
     - No celular, o teto é a largura (até ~44vw, para parecer gigante sem passar dos gutters).
     - Se não houver espaço, pode encolher, com um piso razoável.
   - A máscara `L0-texto.png` vale para a camada inteira e está alinhada ao vídeo. Mudar o tamanho ou a posição do texto não a quebra; não mexa em `.rov-camadas--mascara`.
   - Não mude `--fs-h1`.
   - No desktop (≥ 820 px), tire a dica de rolagem do fluxo: posição absoluta no canto inferior direito do hero, alinhada ao gutter. Assim ela não empurra o texto para cima.
   - Limite o subtítulo a ~40rem, para ter 2 linhas no desktop.
2. **Dica de rolagem:** pílula de vidro claro no lugar da pílula marinho opaca. Por exemplo: fundo `color-mix(in srgb, var(--cloud) 82%, transparent)` com blur, texto `--ink` e seta em `--ink-soft`. Contraste ≥ 4,5:1 sobre qualquer fundo.
3. **Manchas atrás do header:** tire a classe `veu` do nav e do logo, porque os halos radiais parecem sujeira. No lugar, use um único véu de largura total atrás do header (pseudo-elemento):
   - um degradê vertical com `var(--veu)`, opaco o suficiente na linha do texto e sumindo abaixo do header;
   - `--veu` já muda no tema claro;
   - mantenha o vidro do header rolado (`::before`).
   Requisito: contraste ≥ 4,5:1 dos links e do logo do header. Comprove por amostragem de pixels atrás do texto do header em pelo menos 15 posições de rolagem, no desktop e no celular, e informe o menor valor. Se o vidro rolado (`--tint` a 40%) clarear demais o azul e reprovar, ajuste o vidro rolado do tema azul. Ele deve ficar limpo e claro, nunca um bloco marinho.
4. **Laranja** (BRAND: no máximo uma vez por tela além do botão):
   - **ChapterNav:** o risco ativo não é mais laranja. Use `--fg` em opacidade total para o ativo, os inativos mais apagados (~0,45) e, se quiser, o ativo um pouco mais longo. O foco segue visível (use o anel global de `base.css` em vez do contorno laranja próprio).
   - **Pílula do header:** no tema azul, fica como no mockup (pílula branca, texto `--orange-text`). No tema claro (`dark-on-light`), hoje preenchida de laranja, passa a ter fundo `--ink` e texto `--cloud`, com hover um pouco mais claro.
   - **Selo "Mais completo" (Soluções):** sem laranja. Fundo `--cloud` com texto `--ink`, ou equivalente com contraste AA.
5. **Rodapé:** a linha legal e os links não ficam sobre os pontos do meio-tom. Reposicione a faixa de meio-tom (por exemplo, abaixo da linha legal) ou garanta uma área limpa atrás do texto. Contraste ≥ 4,5:1 na linha legal.

## Critério de pronto
- `npm run build` sem erro e sem aviso novo; `npm run check` com 0 erros.
- Screenshots em `/home/user/rov/qa/screenshots/volta-06/brand/`, em 1440×900 e 390×844:
  - topo do hero;
  - uma tela do meio do S1 (tema claro, nuvens);
  - Soluções;
  - rodapé.
  Use `node scripts/qa.mjs --out <pasta>` ou um script Playwright próprio. Porta livre; encerre o servidor pelo PID, nunca com `pkill -f`. **Olhe** as screenshots e corrija o que estiver quebrado.
- Sem erro no console, sem rolagem horizontal em 390 e 360.

## Relatório (curto, sem colar código)
- Arquivos alterados.
- O que mudou em cada item.
- Contrastes medidos (o menor de cada).
- Resultado de build, check e QA.
- Caminho das screenshots.
- Qualquer coisa que você não conseguiu resolver.
