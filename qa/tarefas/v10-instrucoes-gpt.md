# Instruções para o Codex GPT 6.1 Sol — Conclusão da v10 (Transição Loop ↔ Filme por Desintegração)

## 1. O que o Argon já implementou (Núcleo)
- **`src/config/motion.ts`**: adicionado `transitions.percursoVh = 70` (70vh de rolagem exclusiva para cada transição loop ↔ filme).
- **`src/lib/filme.ts`**: `zonasDeViagem()` soma `percursoVh` no início da zona quando a seção anterior tem loop de vídeo e no fim quando a seção de chegada tem loop de vídeo, sem alterar a duração/velocidade do filme (`travelVhPerSecond`).
- **`src/scripts/engine/linha-do-tempo.ts`**: `Zona` guarda `loopInicio`, `loopFim`, `faixaInicio` e `faixaFim`. Em `naZona()`, enquanto o scroll está em `[0, faixaInicio)`, `Estado` é `viagem` com `progresso = 0` (quadro 0 travado) e `transicao = { sentido: 'saida', loop, progresso: 0..1 }`. Em `(1 - faixaFim, 1]`, `progresso = 1` (último quadro travado) e `transicao = { sentido: 'chegada', loop, progresso: 0..1 }`. No trecho central `[faixaInicio, 1 - faixaFim]`, o filme roda normalmente de `0` a `1`.
- **`src/scripts/engine/desintegrar.ts` + `pintor.ts`**: classe `Desintegrador` em Canvas 2D trabalhando em resolução CSS (`lw × lh` no desktop, `0.75×` no mobile), sem alocação por quadro, com congelamento do quadro de origem e as 4 fases visuais.
- **`src/scripts/engine/motor.ts`**: pausa o `<video>` do loop assim que entra na transição (`saida` congela no frame atual; `chegada` estaciona em `currentTime = 0` e só dá `play()` ao completar 100% da chegada), chama `pintor.desintegrar(...)` e dispara `rov:estado` quando `transicao.progresso` muda.
- **`src/scripts/effects/hero-preso.ts`**: apaga `.hero__scroll` e `.hero__texto` durante os `70vh` da transição inicial (`L0 → S1`), antes de o S1 começar a andar.

---

## 2. Análise Visual Detalhada do Vídeo de Referência (o que refinar em `desintegrar.ts`)
Na gravação de referência (`1,6 s` a `3,6 s`, 12 quadros em `quadros-1.6s-a-3.6s.jpg`), o efeito ocorre em `t ∈ [0, 1]` com a seguinte anatomia visual precisa que você deve refinar nos `// TODO(gpt):` de `src/scripts/engine/desintegrar.ts`:

1. **Fase 1 — Pontilhado granular + Arrasto horizontal (`t = 0.00 → 0.48`, quadros 1 a 6)**:
   - **Nos quadros 1–2 (`t = 0.00..0.12`)**: a imagem do loop já está 100% congelada; surge uma micro-franja RGB (`2–4 px` de separação horizontal entre vermelho `#FF3B30` e ciano/verde-água `#00E5FF` / `#38F2B2`) apenas no contorno de alto contraste perto do ponto focal (`focoLoop`, ~`x = 0.62, y = 0.47`).
   - **Nos quadros 3–6 (`t = 0.12..0.48`)**: a figura/cena de origem se decompõe numa **trama densa de pequenos pontos e micro-blocos quadrados (`2 px` a `5 px`)**, com **arrasto horizontal para a esquerda e direita (`8 px` a `42 px`)** em fatias finas (`2 px` a `6 px` de altura). Parece areia/pigmento soprado horizontalmente.
   - **Assimetria esquerda → direita**: a metade esquerda da tela (`x < 0.45`) começa a abrir e receber uma névoa branca/azul-clara (`#F4FAFF`) a partir da borda inferior-esquerda por volta de `t = 0.32` (quadros 5 e 6), enquanto a figura na metade direita (`x ≈ 0.50..0.85`) continua pontilhada.

2. **Fase 2 — Clarão de névoa + Feixes radiais ("sunburst") (`t = 0.42 → 0.78`, pico em `t ≈ 0.58`, quadros 7 a 9)**:
   - **Nos quadros 7–8 (`t = 0.48..0.65`)**: um clarão branco levemente azulado (`#FDFDFE` no núcleo, `#DCEEFF` nas bordas) explode em **raios/feixes retos radiais** saindo de um centro em torno de `(focoLoop[0] + 0.06, focoLoop[1] - 0.02)` (no vídeo, próximo à mão/cortina à direita, `x ≈ 0.68, y ≈ 0.45`).
   - Os raios têm larguras angulares irregulares (`0.015 rad` a `0.07 rad`), comprimentos alternados (`25%` a `75%` da diagonal da tela) e textura levemente serrilhada/pontilhada ao longo do feixe.

3. **Fase 3 — Glitch de barras horizontais + Aberração cromática RGB (`t = 0.45 → 0.84`, quadros 7 a 10)**:
   - Simultaneamente ao clarão, **blocos retangulares horizontais de glitch** (`altura: 3–14 px`, `largura: 24–180 px`) aparecem concentrados na faixa vertical do sujeito (`x ∈ [0.38, 0.88]`, `y ∈ [0.12, 0.92]`).
   - Parte das barras são fatias deslocadas (`drawImage` da própria cena deslocado `±15..55 px` em X); parte são barras sólidas/semitransparentes brancas (`#FFFFFF`, alpha `0.45..0.80`) com franja RGB nas pontas (`#FF3322`, `#00EAFF`, `#55FF88`).

4. **Fase 4 — Colapso no ponto focal e recomposição nítida (`t = 0.72 → 1.00`, quadros 9 a 12)**:
   - **No quadro 9 (`t ≈ 0.72`)**: o lado esquerdo (`x < 0.55`) já exibe a imagem de destino **totalmente limpa e nítida**, enquanto os raios brancos e os blocos de glitch colapsam em direção ao ponto focal na direita (`x ≈ 0.65..0.78`).
   - **No quadro 10 (`t ≈ 0.82`)**: resta apenas um pequeno tufo de raios curtos e 5–8 micro-barras de glitch sobre o ponto focal (`raio < 14%` da largura da tela).
   - **Nos quadros 11–12 (`t = 0.90..1.00`)**: imagem de destino 100% limpa, sem salto de posição (`retanguloCss` do loop e `cobrir` do quadro 0 devem manter continuidade visual).

---

## 3. Casos de Borda e Ajustes Obrigatórios para Verificar/Corrigir
1. **Congelamento ao rolar para cima e para baixo (`saida` e `chegada`)**:
   - Na `'saida'` (`L0 → S1` ou `L2 → S3/S4/...`), se o usuário rolar até `t = 0.5`, depois rolar para cima até `t = 0.1` e voltar a descer até `t = 0.8`, o quadro congelado de origem em `bufOrigem` **não pode mudar nem piscar**. Se voltar a `t = 0` (estado `'loop'` ou `'parado'`), o `<video>` volta a tocar do ponto onde parou; na próxima entrada em `'saida'`, congela o novo quadro atual.
   - Na `'chegada'` (ex.: fim do `S2 → L2` em `problema`), quando o scroll entra nos últimos `70vh` da zona, o filme já chegou ao último quadro (`progresso = 1`). O efeito deve usar esse último quadro do filme como **origem** e o 1º quadro do loop `L2` (`currentTime = 0`, pausado) como **destino**. Verifique se `octx.drawImage(canvasDestino, ...)` antes de `desenharCoverCss(ctx, fonteLoop, ...)` em `desintegrar.ts` não sofre interferência caso o vídeo `L2` ainda esteja no pôster (`fonteDoLoop` cai no pôster sem quebrar).
2. **Suavização (`yExibido`) e parada**:
   - Como o loop está pausado durante a transição, o motor só precisa redesenhar enquanto `yExibido` estiver mudando (ou quando chegar um bitmap novo). Confira se parar o scroll no meio da transição (`t = 0.5`) zera o consumo de CPU depois que `yExibido` encosta em `window.scrollY`.
3. **Hero preso (`.prende`) e Efeitos do Hero (`aneis`, `rastro`, `hero-preso.ts`)**:
   - Em `src/scripts/effects/` (se permitido/necessário em `hero-preso.ts` ou via eventos do motor): verifique como os efeitos que ouvem `rov:estado` e `rov:quadro` se comportam durante a faixa de transição. Como `estado.progresso` fica em `0` durante toda a transição de saída `L0 → S1`, o rastro da andorinha (`S1`) só começará quando `S1` de fato andar (após os `70vh`), o que é o desejado.
   - Confira em `hero-preso.ts` se o fade do texto do hero casa bem com o clarão (por volta de `t = 0.55..0.75` o texto já deve estar quase invisível para não brigar com os raios brancos).
4. **Seção `.fixa` (`modulos` / `S4`)**:
   - `modulos` não tem loop próprio (`loopFim = undefined` na zona `S4`), mas a zona `S4` sai de `rov-faz` (que usa `L2`, logo `loopInicio = L2`). No desktop, `.fixa .zona` soma `+50vh` no CSS (`height: calc(var(--altura) + 50vh)`). Confira se `faixaInicio` em `linha-do-tempo.ts` (calculado com `percursoPx / el.offsetHeight`) mantém os `70vh` exatos e não atrasa os cues `modulo-1`, `modulo-2`, `modulo-3`.
5. **Navegação por âncoras (`motor.irPara`)**:
   - Clicar no menu de capítulos salta para uma seção. Confira se pousar numa seção com loop (`problema`, `rov-faz`, etc.) entra direto em `estado.tipo === 'parado'` (fora da zona de transição) com o loop `L2` tocando, e se clicar para voltar ao topo (`#inicio`) restaura `L0` tocando e o texto do hero visível.
6. **Celular / Versão Leve (`tela === 'mobile'`)**:
   - No mobile (`< 820px`), `escala = 0.75`, menos pontos, menos faixas e menos raios. Garanta que o tempo de `desintegrar()` fique `< 2.5 ms` no mobile e `< 4 ms` no desktop (visível no painel `?debug=1`).

---

## 4. Arquivos Permitidos
Você só pode editar:
- `src/scripts/engine/desintegrar.ts`
- `src/scripts/engine/pintor.ts`
- `src/scripts/engine/motor.ts`
- `src/scripts/engine/linha-do-tempo.ts`
- `src/scripts/engine/types.ts`
- `src/config/motion.ts` (objeto `transitions`)
- `src/lib/filme.ts`
- `src/scripts/effects/hero-preso.ts`
- `docs/MOTION.md` e `DECISIONS.md` (documentar a mudança de `bandaDissolucao` sobreposta para `percursoVh` próprio + efeito de desintegração em 4 fases).

---

## 5. Como Testar e Validar
1. Rode `npm run build` e `npx astro check` — zero erros e zero warnings novos.
2. No navegador headless (Playwright, `1440×900` e `390×844`) com `?debug=1`:
   - Em `scrollY = 0`: `L0` tocando (`video[data-loop="L0"].ativo`), texto do hero 100% visível.
   - Role para `~20vh`, `~40vh`, `~55vh`, `~70vh`: tire screenshots e compare com `quadros-1.6s-a-3.6s.jpg`. Confirme no painel `?debug=1` que durante `0 < scrollY < 70vh` o quadro do `S1` permanece em `0/xxx` e o `<video>` de `L0` está `paused === true`.
   - Role além de `70vh`: confirme que o `S1` começa a avançar do quadro `0` até o fim sem salto.
   - Role até o fim da zona `S1,S1b,S2` (últimos `70vh` antes de `problema`): confirme que o `S2` fica travado no último quadro enquanto a desintegração revela o 1º quadro de `L2` pausado, e que `L2` só dá `play()` quando a transição termina.
   - Role de volta para cima em ambos os pontos e confirme reversibilidade total.
   - Verifique no painel `?debug=1` que o pior tempo de quadro (`pior ms`) se mantém `< 4 ms` no desktop.
