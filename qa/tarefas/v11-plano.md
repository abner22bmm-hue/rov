# v11 — Plano de execução (transição preta, texto sobre os vídeos, L2 só em "O problema", design)

Planejador: Fable 5.1 (05/11/2026, revisado ~03h30 UTC após quatro críticas adversariais; registro no fim). Base: branch
`claude/festive-meitner-iw03tk` no commit `3d150bf` (linha de base de desempenho em `qa/screenshots/v11-base/`).
Briefing: `qa/tarefas/v11-noite.md`, seções 2 e 3. As decisões do Tony não se discutem; este plano diz COMO, a partir do
código real. Toda afirmação sobre o código vem com `arquivo:linha` do estado em `3d150bf`; depois do commit da fase 1 as
linhas de `motor.ts` mudam, por isso as fases 2+ referem o motor **por nome de função**.

**Ambiente durante a execução:** a banca roda congelada em `http://127.0.0.1:4100` (worktrees `/home/user/banca-*`).
NUNCA parar nem apontar testes para 4100. Toda verificação do v11 usa `npm run build` + `python3 -m http.server 43xx -d
dist` (porta livre entre 4300 e 4399) e `BASE_URL=http://127.0.0.1:43xx` (os testes de `qa/tests/helpers.mjs:7` caem
em `localhost:4100` se `BASE_URL` faltar; a base de desempenho foi medida em `127.0.0.1:4400`, sem impacto).

**Notação:** "vh" é sempre a unidade CSS (1vh = 1 % da viewport grande). "Meia tela" = 50vh; a faixa de transição tem
200vh (D1). Nunca escrever "0,5vh" para dizer meia tela.

> **Nota do orquestrador (05/11, ~03h35 UTC) — tem prioridade sobre o texto abaixo.**
> 1. **Codex não é mais usado** (pedido do Tony, ~02h45 UTC). A revisão final independente (fase 5, seção 6) roda no
>    **Gemini 3.8 Flash High** via `agy -p … --model gemini-3.8-flash-high --sandbox` (regras de permissão só da
>    sessão); se a cota do agy acabar, **Sonnet 5.5** (Claude Code) que não escreveu o código. Arquivos:
>    `qa/tarefas/v11-revisao-prompt.md` e `qa/tarefas/v11-revisao-final.md` (no lugar de `v11-codex-prompt.md` /
>    `v11-revisao-codex.md`). Não há mais espera por 06:47 UTC: a banca r3 foi feita com Gemini 3.8 Flash.
> 2. **Construtores e designers rodam como agentes de workflow do Claude Code** (Sonnet 5.5 e Opus 5.5), com as
>    mesmas listas de arquivos por tarefa; o `claude -p --dangerously-skip-permissions` é recusado pelo classificador
>    de permissões desta sessão. Tarefas paralelas trabalham em worktrees próprias e o orquestrador junta.
> 3. O Argon já respondeu a consulta 1b: `qa/tarefas/v11-argon.md`.

---

## 1. Objetivo e decisões

### 1.1 Decisões do Tony (seção 3 do briefing, resumo fiel)
1. **Transição loop ↔ vídeo do scroll preta:** mais parecida com a do pear.no e com mais impacto; a imagem se
   desintegra em partículas/glitch dentro de uma escuridão e a cena seguinte nasce do preto (o preto é o momento
   principal). Percurso de ~2 telas (hoje 70vh), progresso linear. Regras mantidas: o loop trava quando a transição
   começa; o filme só anda com a transição em 100 %; na chegada o loop só volta a tocar depois de 100 %; reversível.
   Desempenho: não piorar (hoje ~10× mais quadros lentos que o filme no celular com CPU 4×).
2. **Texto sobre os vídeos do scroll, vídeos mais lentos:** as seções correm sobre as zonas de viagem; a altura de
   cada trecho é dada pelo tamanho do texto, mínimo ~4 telas por 8 s de vídeo; o vídeo nunca congela com texto na
   tela; o conteúdo das cenas presas (rov-faz, como-funciona, soluções, por-que, pra-quem, contato) vai para os trechos.
3. **L2 (pássaro no fio) só em "O problema".** Sai de `motion.loopPorSecao` nas outras seções.
4. **S5–S9 em placeholder:** texto sobre o degradê animado; sem inventar imagens; `npm run frames` troca sozinho.
5. **Design (Opus 5.5, liberdade total, AA e marca mantidos):** refazer as caixas ruins dos prints (véu escuro com
   sombra atrás do título, rótulo do chapter-nav sobre o título, tarja branca enorme no "Ninguém respondeu.", card do
   WhatsApp com espaço vazio); pode tirar as caixas escuras atrás dos títulos, inclusive o véu do hero (B1/M16), desde
   que o AA continue passando (medido pela banca); `.destaque-laranja` mais fina; melhorar hierarquia, espaçamentos,
   alinhamentos e ritmo entre seções.
6. Regras fixas do CLAUDE.md (seção 7 deste plano).

### 1.2 Decisões técnicas do planejador (motivo + reversão)

| # | Decisão | Motivo | Reverter |
|---|---|---|---|
| D1 | `percursoVh: 70 → 200` (`src/config/motion.ts:129`). O `t` da faixa já é linear no scroll (`linha-do-tempo.ts:162,178`); as fases são trechos de `t`; **dentro** de cada fase as camadas podem usar os envelopes `suave`/`envelope` do Argon (`v11-argon.md` §3), porque são funções puras de `t` (reversíveis). | "2 telas, constante e suave"; `filme.ts:49-56`, `linha-do-tempo.ts:53,72-73` e `hero-preso.ts:17-20` já propagam o valor. | Voltar o número; `modo: 'nuvem'` (`motion.ts:127`) continua compilado como saída de emergência (`DECISIONS.md:276`). |
| D2 | O preto é pintado nos pixels do canvas do filme (`ctx` opaco, `pintor.ts:19`), não em camada DOM. O `[data-transicao]` (`index.astro:66`, z 40 — `tokens.css:84`) fica acima do texto e não serve. | O texto HTML precisa continuar visível por cima do preto. | Nenhuma: é só onde se desenha. |
| D3 | Origem e destino nunca coexistem: metade 1 só origem → preto; metade 2 só preto → destino. O motor deixa de pintar o quadro extremo integral enquanto ele está escondido (`motor.ts:489`). **Consequência obrigatória:** dentro da faixa o canvas nunca é fonte de captura — a origem da chegada e o destino da saída vêm do bitmap do filme (`bmpFilme`), e a reserva de `congelarSaida` só vale quando a última pintura do canvas foi um cover de loop (ver 2a itens 3–4). | Gramática pedida ("cai no preto / nasce do preto") e maior ganho de custo: hoje cada quadro da faixa tem 2 covers integrais + ~100 operações com blend (`desintegrar.ts:183-273`). Hoje a captura da chegada lê o canvas (`desintegrar.ts:179`) e só funciona porque o motor pinta o extremo integral antes (`motor.ts:489`). | Restaurar o diff da fase 1. |
| D4 | Cor do preto: `#03060C`, token `--preto-filme` em `tokens.css` (fase 0) lido uma vez por `getComputedStyle` no construtor do desintegrador, com `motion.transitions.corPreto` como reserva. É uma **exceção declarada** à regra "nada de preto puro" de `docs/BRAND.md:29`, só no canvas da transição (fase 4 documenta). | Preto puro #000 "fura" o site azul; o azul-negro casa com `--ink` #0B2540. | Trocar o valor. |
| D5 | "Semente laranja" (`--orange` #FF6A00, `tokens.css:14`), com os números do Argon (`v11-argon.md` §5): nasce em `t=0,46` (2 px no `focoLoop`, alpha `suave(0,46; 0,50)`), estica em linha horizontal de `t=0,51` até 14 % da largura em `t=0,64` (1,5 px CSS de altura), abre na fenda da fase D e apaga por `1 − suave(0,64; 0,72)`. `motion.transitions.sementeLaranja: true`. | Continuidade de marca (rastro laranja do S1, fio do L2) e ponto de nascimento da fase D. Barato (2 `fillRect`). | `sementeLaranja: false`. |
| D6 | `travelVhPerSecond: 33 → 50` para zonas com texto (4 telas / 8 s = regra do Tony). A zona do hero (sem texto) usa `travelVhPerSecondSemTexto: 40`, **desvio explícito** do mínimo do briefing (`v11-noite.md:64-65`), registrado em `DECISIONS.md` e em "Para o Tony amanhã": com 50 o hero ficaria preso e apagado por 16,21 s × 50 + 400 = 1211vh (12 telas sem nada para ler); com 40, 1048vh. | Página longa demais sem texto é o risco R9. | Igualar os dois valores (um número). |
| D7 | O conteúdo entra DENTRO do `[data-zona]` (classe `zona--trecho`), em fluxo normal; o motor não muda: `LinhaDoTempo.medir()` já lê `offsetHeight` real (`linha-do-tempo.ts:69,83-85`) e o `ResizeObserver` do body remede (`motor.ts:217-218`). Altura = `max(min-height calculada no build, conteúdo)`. | Zero JS novo para medir texto; zonas adjacentes já são contínuas (`limites[i].fim === limites[i+1].inicio`, como S4→S5 hoje). | Restaurar `index.astro`/`filme.ts`. |
| D8 | `motion.loopPorSecao = { problema: 'L2' }`; `divisoresMeioTom = {}` (`motion.ts:74-79`). Aplicado já na **fase 0**. | Item 3 do Tony; as nuvens de meio-tom no topo das seções ficariam atrás do texto correndo. O código dos divisores fica (`Secao.astro:33-45`), só o mapa esvazia. | Repor as entradas. |
| D9 | Só "O problema" continua cena presa (`cenas.ts` roteiro `problema`, `:114-125`; mobile-topo `:196-219`). As outras seis cenas e a `.fixa` de Módulos saem. Módulos posiciona os cards pela posição do cue no trecho (`top` em % da zona), com `.secao`/`.secao__conteudo` em `position: static` dentro da zona (ver 2b). | Item 2 do Tony. A zona do S4 não tem faixas, então % da zona = progresso do motor. | Reserva: Módulos sticky (`index.astro:39,166-177`) se o QA reprovar. |
| D10 | Nuvens do placeholder: alpha máximo `0,55 → 0,22` (`motor.ts:542`, novo `motion.placeholderNuvensAlpha`) **e**, no desktop, só a metade direita da folha (`pintor.camada` desenha `sx = folha.width/2 → dx = cw/2`, sem clip); no celular alpha 0,12. **E** superfície obrigatória em todo texto sobre placeholder (2e.11): nenhum alpha de nuvem preserva 4,5:1 para texto solto (`#0077D9` → branco 4,53:1, `motor.ts:589`; nuvem branca a 0,22 por cima → ≈3,2:1). | Texto corre no meio da viagem (D7), onde hoje as nuvens somem só nas pontas (`motor.ts:538-540`). | Voltar os números. |
| D11 | Design: sem `.veu`; título/rótulo com **faixa por linha** num filho inline (`span.titulo__faixa`, `box-decoration-break: clone`, alpha 0,62 navy) — `.titulo__linha` continua `display: block`; pilha de sombra; laranja/manuscrita com **contorno** (`-webkit-text-stroke` + `paint-order`, fallback = tarja inline + clone); hero com degradê no bloco de texto; cards sem blur dentro das zonas. Leitura adaptativa pelo quadro **cortada** desta noite (contradizia a regra sem `getImageData`). | Medição dos quadros (tabela em 2e): sobre S2/S3/S4 o p95 do fundo na coluna esquerda chega a 0,59–0,91 → nenhum alpha translúcido passa AA para texto pequeno; sobre o L2 (0,28) o H2 branco passa 3:1 sem caixa. A faixa por linha abraça só o texto (gesto do "primeiro." do hero, aceito pelo Tony). | Restaurar `Titulo.astro`/`base.css` da fase 3. |
| D12 | Âncoras: `irPara` (`motor.ts:736-769`) ganha regra "nunca pousar dentro de uma faixa de transição"; `cenas.ts:282-291` repousa qualquer `#id` dentro de `main` após as reconstruções. | B2/B4 da banca não podem regredir com as seções dentro das zonas. | Restaurar o diff. |
| D13 | Tema durante a faixa: `aplicarTema` (`motor.ts:609-624`) força `light-on-dark` com `t ∈ [0,2; 0,8]`. | Texto branco sobre preto; hoje só protege o futuro (todos os trechos reais já são `light-on-dark`, só S1 é `dark-on-light` e está na zona sem texto). | Remover a cláusula. |
| D14 | **Recuo de texto nas duas pontas de cada faixa, com folga:** nenhum bloco de texto em fluxo pode estar na tela de `t=0` a `t=1`. Zona que começa com faixa: `padding-top = 200vh + 60vh`; bloco que precede uma zona com faixa de saída termina ≥ 60vh antes do topo dela; bloco que segue uma zona com faixa de chegada começa ≥ 60vh depois do fim dela. Hoje: `padding-top: 260vh` na zona do S3 e `margin-top: 60vh; margin-bottom: 60vh` em `.cena[data-cena="problema"]` (margin, não padding: o sticky de `base.css:106-122` e o `end: 'bottom bottom'` de `cenas.ts:184` não contam margem; `irPara` em `motor.ts:746` usa `offsetHeight`, também sem margem). | A faixa de saída vai de `scrollY = topo − 50vh` a `topo + 150vh` (`linha-do-tempo.ts:85,109,153-164`). Sem o recuo, a metade de baixo do palco preso de "O problema" (3 `li.problema__dor`, `Problema.astro:31-42`) fica na tela em `t ∈ [0; 0,25]` — medido em `3d150bf`: desktop `t=0,095`, três cards em `top 24–118 px`, opacidade 1 (`/tmp/v11-plano/critico/desktop-s3-saida-t0.1.png`); celular `t=0,067`, dois cards. A folga de 10vh cobre o atraso de `yExibido` (`tauMs` 140/190 ms, `motor.ts:123-137`); o critério se mede com scroll parado (`scrollToY` + 850 ms, `helpers.mjs:53-59`). | Reduzir as folgas. |
| D15 | **Percurso da faixa medido em CSS, não em `innerHeight`:** `linha-do-tempo.ts:53` (`percursoPx`) e `:85` (meia tela) passam a usar um elemento-sonda de `height: 100vh` lido por `offsetHeight` (criado uma vez em `medir()`), porque no celular a barra de endereço muda `innerHeight` em 56–100 px e hoje o fim da faixa se moveria 112–200 px numa faixa de 1688 px (salto de 7–12 % em `t` no primeiro gesto de rolagem), enquanto as alturas das zonas estão em `vh` CSS (viewport grande, estável). | `motor.ts:212-216` remede no `resize` que a barra dispara. | Voltar a `window.innerHeight`. |

---

## 2. Arquitetura por área (arquivo:linha do que muda)

### 2a. Transição PRETA (~200vh, linear, regras mantidas, orçamento)

**O que não muda (regras já implementadas, preservadas automaticamente):**
- Loop trava ao entrar na faixa: `v.pause()` + instante congelado (`motor.ts:379-382`); `loopsNecessarios` nunca põe o
  loop da faixa em `tocando` (`:350-351`); `.ativo` só em repouso (`:391-397`).
- Filme só anda a 100 %: `progresso: 0/1` nas faixas (`linha-do-tempo.ts:160,173`); na faixa o quadro é
  exclusivamente o índice `0`/`total−1` (`motor.ts:483-496`).
- Chegada: destino pausado em `currentTime = 0` (`motor.ts:404-416`); `fonteDoLoop(loop, true)` exige `currentTime===0`
  (`:325`); `play()` só em repouso (`:346-347,417-421`); `estado()` só devolve `parado` com `scrollY ≥ lim.fim`
  (`linha-do-tempo.ts:108-118`).
- Reversível: desenho é função pura de `(t, sentido, chave)` (`desintegrar.ts:143-275`); capturas independentes
  `chaveSaida`/`chaveChegada` (`:30-32,110-113`); retomada do instante ao voltar (`motor.ts:383-390,439-445`).
- Com D8 aplicado na fase 0, sobram **três faixas** desde o começo da fase 1: saída L0 e chegada L2 na zona do hero;
  saída L2 na zona do S3. `secaoTemLoopVideo` (`filme.ts:34-42`) e `LinhaDoTempo.loopVideo` (`linha-do-tempo.ts:204-209`)
  leem o mesmo `loopPorSecao`. Mesmo assim `capturas-transicao.mjs` enumera as faixas pelo DOM (`[data-zona]` ×
  `rovMotor.estado()`), nunca assume três.

**Entrada da fase 1 (consulta ao Argon CONCLUÍDA):** `qa/tarefas/v11-argon.md` (05/11 ~03h UTC). Os números abaixo
são os dele: fases **A 0–0,10** (degrau seco em 0,05) | **B 0,10–0,40** | **C 0,40–0,64** | **D 0,64–0,90** | **E
0,90–1** (≥ 0,96 destino puro); envelopes por camada na §3; arrasto saída L0 vetor `(+0,95; −0,31)`, máximo 34 px a 0,5×
(68 px CSS em 1440), chegada L2 vetor `(+0,20; +0,98)`, máximo 26 px a 0,5× (52 px CSS); semente §5 (D5). O construtor
recebe o arquivo como entrada e não o "melhora" sem o 1e.

**Mudanças:**

1. `src/config/motion.ts:123-141` (`transitions`) — a **fase 0 já acrescenta** `corPreto: '#03060C'`,
   `janelaPreto: [0.40, 0.64]`, `sementeLaranja: true`, `poeira: { desktop: 150, mobile: 50 }`,
   `arrastoMaxPx: { saida: 68, chegada: 52 }` (px CSS para 1440 de largura; o desintegrador escala por
   `larguraCss/1440` e por `resolucaoEfeito`), `integralSaida: { desktop: 0.78, mobile: 0.70 }`,
   `integralChegada: 0.10`. **1a** remove `feixesLuz` e `alphaLuz` (só ele usa). Manter `resolucaoEfeito` 0,5/0,34
   (`:131`) e `barrasGlitch` 28/9 (`:132`). `percursoVh: 200` entra na fase 0.

2. `src/scripts/engine/desintegrar.ts` — reescrever `desenhar()` (`:143-275`) com as cinco fases do Argon:

   | Fase | t | O que se vê (saída L0→S1; a chegada S2→L2 é a mesma receita com origem = último quadro do S2 e destino = 1º quadro do L2) |
   |---|---|---|
   | A travamento | 0–0,10 | Loop congelado inteiro em resolução integral (`desenharCoverCss`, como `:183-185`); vinheta preta das bordas (sprite radial 256² pré-gerado, `suave(0; 0,10)·0,45`); em **0,05 um degrau** (não rampa): trama 0,22 + 6–10 fatias finas na altura do foco deslocam 2–4 px de uma vez (o "corte seco" da referência). |
   | B desintegração | 0,10–0,40 | `ctx.fillRect` preto primeiro (`#03060C`); `comp` = origem reduzida + fatias (reaproveita `fatias`, `:337-342`) com arrasto `0,12 + 0,88·suave(0,10; 0,38)` × máximo, no vetor da transição; erosão pela trama existente (`destination-out`, `:203-210`) com alpha `0,22 + 0,78·suave(0,10; 0,36)`; barras (`barras`, `:326-336`) em **rastro** na direção do arrasto (2 cópias com alpha decrescente, `envelope(0,12; 0,28; 0,42)`), sem `screen`, sem canais; franja RGB só desktop `envelope(0,18; 0,28; 0,38)·0,55` (1 `drawImage` de `franja`); alpha da origem `1 − suave(0,28; 0,40)`; véu preto `suave(0,26; 0,40)`. Aos 0,40 sobra só poeira. |
   | C preto | 0,40–0,64 | Só `fillRect` preto + poeira (1 sprite lw×lh com ≤150/≤50 pontos, desenhado 2× com offsets ∝ t, alpha `envelope(0,36; 0,52; 0,68)·0,28`) + semente laranja (D5). ~1,2 passe reduzido, 0 integral. **Se o quadro 0 do S1 ainda não chegou (`filmePronto=false`), segura aqui (t efetivo limitado a 0,5), nunca volta ao loop.** Quando o quadro chega com `t ≥ 0,5`, o `t` efetivo vai de 0,5 ao real em ~300 ms (única rampa por relógio do efeito, documentada no código; R3). |
   | D nascimento | 0,64–0,90 | Destino reduzido (`destino`, buffer lw×lh capturado 1× de `bmpFilme`, nunca do canvas) nasce da fenda `suave(0,62; 0,88)` (borda 0,14) a partir do foco: máscara `destination-in` com uma **segunda rampa vertical `rampaV` 1×2048** pré-gerada no construtor (a `rampa` existente é horizontal: `:74-83,278-284`); fatias convergem (arrasto `(1 − suave(0,64; 0,88))·0,75`); trama fecha (`(1 − suave(0,64; 0,90))·0,65`); véu preto por cima `1 − suave(0,64; 0,88)`; franja desktop `envelope(0,72; 0,80; 0,88)·0,45`. Integral: a partir de `integralSaida` (0,78 desktop / 0,70 celular — no celular o destino só no buffer 0,34× ampliado 3× ficaria borrado por 16vh a mais) o motor volta a pintar o quadro extremo por baixo e o `comp` entra com alpha 1→0 até 0,95. |
   | E assentamento | 0,90–1 | Destino nítido; resíduo de trama `(1 − suave(0,90; 0,96))·0,08`; ≥ 0,96 só o destino exato (manter a lógica de `:171-174`, limiar 0,96). |

   Chegada: `filmeVisivel` = `t ≤ integralChegada` (0,10 = fim da fase A); entre 0,10 e 0,40 a origem só existe no
   `comp` reduzido (capturada de `bmpFilme`), e o canvas recebe preto primeiro. Nada de passe integral jogado fora.

   Estruturas: manter `congelarLoop` (`:102-130`), chaves, `garantirBuffers` (`:286-344`) sem `canais` e sem `feixes`
   (viram `destino` e `poeira`), `prepararCanais` só para a `franja` (`:387-395`; usar a própria origem com
   `globalCompositeOperation:'multiply'` em 2 fillRects sobre cópias — ou remover a franja se o Argon não a pedir no
   1e). Sem `getImageData`, `filter`, `shadowBlur`, caminhos ou gradientes por quadro (regra já em vigor: `:41,376`).
   Novos exports: `ladoVisivel(t): 'origem'|'preto'|'destino'` (0–0,40 / 0,40–0,64 / 0,64–1) e
   `filmeVisivel(t, sentido, tela)`.

   **Captura (D3):** `desenhar()` recebe `bmpFilme` (quadro extremo decodificado ou keyframe) e usa só ele para
   `origem` da chegada e `destino` da saída; a chave da captura inclui a identidade do objeto (`bmpFilme` passa de
   `quadros.imagem(keyframe)` para o quadro decodificado, `motor.ts:486-487` — recapturar quando muda). O resize
   (`garantirBuffers` zera `origemPronta`, `:290,:296`) recaptura de `bmpFilme`, nunca do canvas.

3. `src/scripts/engine/motor.ts:483-496`: usar `filmeVisivel` para pintar `pintor.cobrir(bmp)` só quando o quadro
   extremo está à vista; `quadros.fixar(bmp)` e `avisarQuadro` continuam sempre (continuidade dos efeitos);
   `dissolverLoops(estado, bmp)` passa o bitmap. `motor.ts:448-457` (chamada de `congelarSaida`): a reserva só é
   permitida quando a última pintura do canvas foi um cover de loop — flag `ultimaPinturaFoiLoop` posta em `:462`/`:469`
   e zerada em qualquer outra pintura; senão `congelarSaida` devolve `false` e o motor segura o preto (não expõe o
   quadro 0). `aplicarTema` (`:609-624`, D13). Nenhuma outra linha do motor muda na fase 1.

4. `src/scripts/engine/pintor.ts:63-76,82-84`: `desintegrar()` ganha `bmpFilme`; `congelarSaida(imgLoop, chave,
   usarReserva)` continua, com `usarReserva` já filtrado pelo motor (item 3).

5. `src/scripts/effects/hero-preso.ts:30-31`: indicador some em 0–0,10; texto do hero some entre 0,04 e 0,30 (antes
   do preto). Sem outra mudança (já ouve `transicao.progresso`, `:36-40`).

6. `hero-preso.ts:17-20` e `index.astro:181-200` continuam válidos com 200vh (zona do hero = `--altura` em
   `.prende::after`, `:185-189`; a faixa de saída do hero continua começando em `scrollY = 2 px`, `:198`).

**Orçamento (Canvas 2D, buffer 0,5×/0,34×; unidade = passe de buffer inteiro):** hoje o pico é ≈6 passes reduzidos +
2 covers integrais + 4 blends `screen` por quadro (`desintegrar.ts:183-273`, `motor.ts:489`). Meta por fase: A ≈3,2
passes + 1 integral (loop); B ≈5,5 + 0 integral; C ≈1,2 + 0; D ≈5 + 1 integral a partir de `integralSaida`; E ≈1,5 + 1.
Nenhuma fase passa de 6 passes reduzidos + 1 integral; metade do percurso (0,30–0,70) é escuro e barato.

**Critério de desempenho (um só por perfil):** `qa/tests/desempenho-transicao.mjs` (scrub 6 px/quadro, celular 390×844
CPU 4×, desktop 1440×900) comparado a `qa/screenshots/v11-base/desempenho-transicao.json` — linha de base: celular
transição 29,5 % lentos (59/200), p50 31,8, p95 64,7 ms; filme 5,4 %; desktop transição 0,5 %. Com 200vh a faixa tem
≈281 quadros por sentido no celular (`2·844/6`), então só percentuais valem. **Pronto = celular `pctLentos` da transição
≤ 29,5 % (não piorar, regra do Tony) e p95 ≤ 65 ms; desktop ≤ 1 %.** Meta não bloqueante: celular ≤ 20 %. A razão
transição/filme sai do critério (o filme fica 1,2–1,5× mais lento por px na fase 2 e a razão subiria mesmo com a
transição melhor); o número do filme é remedido na fase 2 só como informação.

### 2b. Texto sobre as zonas de viagem

**Fórmula (build + CSS, sem JS novo):**
```
altura da zona = max( faixaIni + round(seg × taxa) + faixaFim ,  conteúdo em fluxo + recuos )
taxa = 50 vh/s (zona com texto)  |  40 vh/s (zona do hero, sem texto; D6)        ← motion.ts:95 + nova chave
faixaIni = 200vh se a zona começa com faixa (hoje só a do S3), senão 0;  faixaFim idem (hoje só a do hero)
recuo-topo = faixaIni + 60vh (260vh no S3)   |   recuo-base = faixaFim + 60vh (hoje nenhuma zona com conteúdo)
```
Por que 60vh: a faixa de saída vai de `p=0` a `p=faixaInicio`, isto é, de `scrollY = topo − 50vh` até `topo + 150vh`
(`linha-do-tempo.ts:85,109,153-164`); o primeiro pixel de um bloco com `padding-top = 260vh` entra pela base da tela em
`scrollY = topo + 260vh − 100vh = topo + 160vh` → `t = 1` + 10vh de folga para o atraso de `yExibido`. Do outro lado, o
palco preso de "O problema" sai pelo topo da tela em `scrollY = topo − 60vh` (D14), 10vh antes de `t = 0`, com o L2 ainda
tocando (`parado`). Logo **nenhum texto aparece durante a faixa** (hero: a partir de `t = 0,30`, pelo fade do
`hero-preso.ts:31`; S3: desde `t = 0`), e como as zonas S3→S4→…→S9 são adjacentes (sem `parado` entre elas,
`linha-do-tempo.ts:108-118`), **o vídeo nunca congela com texto na tela**. Mínimos resultantes: S3 8,46 s → 423 + 200
= 623vh (recuo 260); S4 7,75 s → 388vh; S5–S9 → 400vh cada; hero 16,21 s × 40 + 400 = 1048vh. Página estimada ≈ 1 +
10,5 + 0,6 + 2,4 (problema) + 0,6 + 6,2 + 3,9 + 5×4 + ~0,5 + 1 ≈ **47 telas** (hoje 55,8 medidas em
`/tmp/v11-plano/medidas.json`).

**Mudanças:**
- `src/lib/filme.ts:25-32,45-62`: `ZonaDeViagem` ganha `alturaMinVh`, `faixaIniVh`, `faixaFimVh`, `recuoTopoVh`,
  `recuoBaseVh`, `comTexto` (`chegaEm !== 'problema'`) e `cues: { nome, frac }[]` com `frac` = fração da **viagem**
  (`Σ pesos anteriores + peso_k × frame/(frames.desktop−1)`); para o S4, `frac = frame/185` → 0,265 / 0,514 / 0,784.
  Duração via `segundos()` (`:20-23`) continua vindo do manifest, então um `S5.mp4` novo muda a altura sem código.
  `filme.ts:56` lê a taxa: `comTexto ? travelVhPerSecond : travelVhPerSecondSemTexto`.
- `src/pages/index.astro:35-47,69-107`: tirar `fixa: true` (`:39`) e o ramo `.fixa` (`:95-99`, CSS `:166-177`). Agrupar
  os itens por `secao`; para cada seção com zona (menos `problema`, que fica na `.prende` do hero, `:87-93`), renderizar
  `<div class="zona zona--trecho" data-zona="S3" style="--altura-min:623vh; --faixa-ini:200vh; --faixa-fim:0vh;
  --recuo-topo:260vh; --recuo-base:0vh; --cue-modulo-1:26.5%; …">` contendo as `<section>` dessa `secao` (S7 = por-que +
  prova; S8 = pra-quem + perguntas). Os `--cue-*` são escritos como `calc(var(--faixa-ini) + (100% − var(--faixa-ini) −
  var(--faixa-fim)) × frac)` (independente da altura real; para o S4, sem faixas, vira `frac × 100%`). Sem `aria-hidden`
  nessas zonas (só na zona vazia do hero, `:91`). CSS: `html.motor-ativo .zona--trecho { display:block;
  position:relative; box-sizing:border-box; min-height:var(--altura-min); padding-top:var(--recuo-topo);
  padding-bottom:var(--recuo-base) }` e `html:not(.motor-ativo) .zona--trecho { display:block; min-height:0; padding:0
  }` (`:153-159` passa a `.zona:not(.zona--trecho) { display:none }`). Resultado: `document.querySelectorAll('.zona--trecho
  [data-section]').length === 9` (a-rov, modulos, como-funciona, solucoes, por-que, prova, pra-quem, perguntas, contato;
  `inicio` e `problema` ficam fora; `rodape` está fora de `main`, `index.astro:108-110`).
- `src/components/ui/Secao.astro:50-54`: **só com motor**: `html.motor-ativo .zona--trecho .secao { min-height: 0;
  padding-block: 0 }` (o ritmo vem das "batidas" da fase 3b, também só `html.motor-ativo`). Com movimento reduzido a
  zona colapsa e cada seção mantém `min-height: 100svh` + `padding-block`, o keyframe (`index.astro:207-218`) e o véu
  (`:222-234`). Fundo estático (`:17-18`, `filme.ts:65-70`) inalterado.
- Recuo do "O problema" (D14): `html.motor-ativo .cena[data-cena="problema"] { margin-top: 60vh; margin-bottom: 60vh }`
  em `base.css` (vale no desktop, `.cena--ativa`, e no celular, `.cena--mobile-topo` + `.problema__dores` dentro da
  mesma `.cena`).
- Cenas: tirar os invólucros `.cena[data-cena]` de `RovFaz.astro:19`, `ComoFunciona.astro:11`, `Solucoes.astro:12`,
  `PorQue.astro:23` (+ regra `:129` e compactação `:202-209`), `PraQuem.astro:9`, `Contato.astro:11`; o mobile-topo de
  rov-faz (`RovFaz.astro:22-23`, `cenas.ts:196-219` só `problema`); as compactações `:global(.cena--ativa)` em
  `RovFaz.astro:116-123`, `ComoFunciona.astro:148-152`, `Solucoes.astro:125-127`. Em `cenas.ts`: `PASSOS` (`:9-17`) só
  `problema`; `roteiro` (`:108-162`) só o ramo `problema`; **`montar` (`:164-227`) passa a coletar também `main
  h2.titulo` fora de `.cena[data-cena]` e chama `emFluxo` (`:95-107`) para cada um** (substitui o caso especial de
  `#perguntas`, `:224-225`) — hoje `montar` só percorre `cenas` (`:27,168`) e sem isso os títulos cairiam no fade
  único de `entradas.ts:57` em vez da revelação por scrub ("texto correndo"). `.destaque-laranja`/`.manuscrita` passam
  a animar só opacidade (`animar(..., y=0)` em `:119` **e** em `tituloNaLinha`, `:93`), porque na fase 3 viram
  `inline`/contorno. `entradas.ts` passa a animar tudo que deixa de ter `data-cena-controlado` (`:42`), sem mudança.
- Módulos (`Modulos.astro:11-32`, fase 2d): dentro da zona do S4, `.secao#modulos` e `.secao__conteudo` ficam
  `position: static` (hoje ambos `relative`, `Secao.astro:51,66` — senão os `li` absolutos resolveriam `top: %` contra
  a altura do título); o bloco contenedor passa a ser a própria `.zona--trecho` (`position: relative`, altura usada
  definida), e `min-height: 100%` NÃO é usado (resolve a `auto` em filho de `min-height`). Cada `li.modulo` com
  `position:absolute; top: var(--cue-modulo-k)` (k = 1..3), `left: max(var(--gutter), calc((100% − var(--max-w)) / 2 +
  var(--gutter)))` (mesma conta de `Hero.astro:152`), `width: min(22rem, calc(100% − 2 × var(--gutter)))`. Com a zona
  sem faixas, `p = (scrollY − topo + 50vh)/H`, então quando o motor dispara o cue (`motor.ts:279,285-291`) o topo do
  card está no meio da tela. O `rov:cue` continua acendendo o card (`entradas.ts:15-18,116-131`); o fallback de 1,2 s
  (`:146`) continua só no celular. Título no topo da zona (fluxo), CTA leve `position:absolute; bottom: 10%`. Reserva:
  sticky (D9).
- Croqui: `swallow-sketch.ts:70,76-78` já tem o caminho sem cena (`trigger: secao`, `end: 60% center`): nada a fazer.
- Chapter-nav (`chapter-nav.ts:7`): `caixa = zona--trecho` apenas para a PRIMEIRA `[data-section]` da zona; `prova` e
  `perguntas` continuam com a própria seção (senão `#perguntas` acenderia junto com `#pra-quem`, `:15-23`).
  **Intencional:** "A ROV" vira capítulo atual em `t = 0` da faixa (a zona cruza o meio da tela em `topo − 50vh`), 2,6
  telas antes do texto; aceitável porque o rótulo só aparece em hover/foco (2e.5). Registrar em DECISIONS.
- Âncoras (D12): `irPara` → destino padrão = `topo do elemento − header-h − 1rem`; depois `const e =
  linha.estado(destino)`; se `e.tipo==='viagem' && e.transicao`, empurrar para `linha.foraDaFaixa(destino)` (novo
  método em `linha-do-tempo.ts`: saída → `inicio + faixaInicio×span + 1`; chegada → `fim + 1`). `#inicio` → 0
  (`:743-744`) mantido; cena presa (`:738-750`) mantida para `problema`. `cenas.ts:282-291`: `temCena` vira
  `dentroDoMain` (qualquer `#id` em `main`) para o repouso após `fonts.ready`/reconstrução (`:296-303,331`).
- Percurso em CSS (D15): `linha-do-tempo.ts:53,85` leem a sonda de 100vh; `medir()` cria a sonda uma vez
  (`position:absolute; height:100vh; width:0; visibility:hidden; pointer-events:none`).
- Tema (`aplicarTema`): a troca na metade do trecho continua; todos os trechos de S2 em diante são `light-on-dark`
  (manifest), então sem flip visível. Risco R6 documenta o caso de vídeo claro futuro.
- Placeholder (`pintarEstado`, ramo placeholder `motor.ts:522-534`, e `nuvensDaViagem` `:541-546`): o crossfade do
  último quadro do trecho anterior (`fimDe(anterior)` com alpha `1 − progresso` e zoom `1 + 0,06·progresso`,
  `:524-528`) passa a terminar nos primeiros 20 % da zona (`1 − min(1, progresso/0,2)`, zoom idem) — senão o último
  quadro do S4 fica congelado sob o texto de "Como funciona" por 4 telas, exatamente o "vídeo congela com texto na
  tela". Nuvens: D10. `degradeDoCapitulo` (`:588-596`, #0077D9 → branco 4,5:1) fica.

**Onde medir (QA, não JS; scroll parado em cada ponto):** `zona.offsetHeight ≥ parseFloat(--altura-min)×vh`; para cada
faixa, amostrar `t` e exigir nenhum nó de texto de `main` visível com opacidade > 0,05: hero-saída de 0,35 a 0,95;
hero-chegada e S3-saída de **0,05** a 0,95 (passo 0,1); nos cues do S4, `rect.top` do card k entre 0,35·vh e 0,65·vh e
`li.modulo.offsetTop / zona.offsetHeight ≈ frac` (±0,01); celular em dois `innerHeight` (844 e 788) com o mesmo
resultado; na zona do S5 em 30 %, nenhum quadro de vídeo visível (`rovMotor.estadoExibido().progresso > 0,2` ⇒ só
degradê + nuvens).

### 2c. L2 só em "O problema"
`motion.ts:83-91` → `{ problema: 'L2' }` (fase 0). Efeitos automáticos: `filme.ts:34-42,54-55` deixa de somar faixas em
S4…S9 e no fim de S3; `linha-do-tempo.ts:67-68` não cria `loopInicio/loopFim` nelas; `motor.ts:299-305` (`loopDaSecao`)
idem. S3→S4 vira emenda direta (manifest `seams`: ssim **0,645**, 3 quadros fundidos) — visualmente contínua
(`/tmp/v11-plano/emendas.jpg`). `docs/MOTION.md:120-121` reescrito (2a). Estado intermediário entre a fase 0 e a fase
2: as cenas presas de rov-faz…contato ficam `parado` sobre o último quadro do trecho (`desenharFim`) — aceitável, é
temporário e compila.

### 2d. S5–S9 em placeholder
Nada a inventar. Ramo `pintarEstado` placeholder: degradê (`degradeDoCapitulo`) + crossfade curto (20 %) do último
quadro anterior + nuvens (D10). Quando o Tony puser `S5.mp4` em `assets/videos/`, `npm run frames`
(`scripts/extract-frames.mjs:506-521`) grava `source:'video'`, duração e keyframe; `filme.ts:20-23` usa a duração real;
`vercel.json:4` já roda `npm run frames && npm run build`. Registrar em `PROGRESS.md` ("Para o Tony amanhã").

### 2e. Design
Problemas medidos (prints `referencias/pear-transicao/print-tony-caixas-*.webp`, viewport ≈1518 px):
- **Véu com sombra:** `.veu::before` (`base.css:65-84`, `--veu-texto` `tokens.css:37`): retângulo de ~704×321 px com
  máscaras esfumadas de 2,5rem — a "sombra" é a borda da máscara. Usado em 20 lugares (`Problema.astro:17`,
  `RovFaz.astro:24`, `Modulos.astro:13`, `ComoFunciona.astro:14,35`, `Solucoes.astro:15,39`, `PorQue.astro:24,113`,
  `Prova.astro:15,30,49,72`, `PraQuem.astro:11,19`, `Perguntas.astro:8`, `Contato.astro:14,21`, `Rodape.astro:28`).
- **Rótulo do chapter-nav sobre o título:** `ChapterNav.astro:31,34-36` mostra o rótulo do `aria-current` sem hover a
  partir de 1500 px (`:39`); a coluna de conteúdo começa em `(W−1216)/2+48` (`Secao.astro:65-71`) → 38 px de
  sobreposição em 1500 px; só escapa a partir de ~1576 px. E duplica o `<Rotulo>` da seção (`Problema.astro:18`).
- **Tarja branca enorme:** `.destaque-laranja { background: var(--cloud); box-decoration-break: clone }`
  (`Titulo.astro:69-76`) + `.cena .destaque-laranja { display:inline-block }` (`base.css:101-104`) → com `inline-block`
  o `clone` não vale por linha; a partir de 1500 px (`--fs-h2` = 60 px, `tokens.css:58`; `max-width: 38rem`,
  `Problema.astro:62`) "Ninguém respondeu." quebra e vira um retângulo de 608×137 px. O mesmo atinge `.manuscrita`
  (`handwrite.ts:26-28` força `inline-block` + `clip-path`).
- **Card do WhatsApp:** `.conversa` 24rem com fundo escuro (`ConversaWhatsApp.astro:49-60`) para um balão de 82 %
  alinhado à direita (`:71,80`) → 112 px vazios; `.conversa__visto` (`:111-119`) reserva altura e fica em opacidade 0
  até o cue `pouso-no-fio` (`entradas.ts:17`; na cena, `cenas.ts:120`).

**Mapa de luminância do fundo (p95, medido nos JPGs de `/tmp/v11-plano/`; a fase 0 salva o mesmo em
`qa/screenshots/v11-base/luminancia.json` para 3a/3b/3c lerem):**

| Fundo | Região | p95 | Consequência |
|---|---|---|---|
| L2 (loop, `L2-fio-loop-01/04/08`) | título, x 0–45 %, y 20–45 % | 0,28 | H2 branco passa 3:1 sem caixa |
| L2 | "visto", x 62–87 %, y 50–57 % (peito da andorinha) | 0,74–0,78 | branco ≈1,3:1 — precisa de superfície |
| S2 ~30 % (`S2-03`) | coluna esquerda | 0,59–0,66 | nenhum alpha translúcido passa texto pequeno |
| S3 ~60 % (`S3-04`) | coluna esquerda | 0,66–0,91 | idem |
| S4 ~10 % / ~50 % (`S4-04`, `S4-08`) | coluna esquerda | 0,80–0,96 | idem |
| Placeholder (#0077D9 + nuvem 0,22) | qualquer | ≈0,30 no pico da nuvem | branco 3,2:1 sem superfície |

Receita (Opus 5.5 decide o visual; estes são os mecanismos que garantem AA):
1. **Faixa por linha** (substitui `.veu` atrás de rótulo + título): `.titulo__linha` (`Titulo.astro:54-56`) **continua
   `display:block`** (é o que faz cada linha do `copy.ts` ser uma linha: `Titulo.astro:30` põe `' '` entre as linhas; e
   `entradas.ts:57-70` anima `y`, que não vale em inline). A faixa vai num filho `<span class="titulo__faixa">` com
   `display:inline; background: var(--leitura); padding: .06em .18em; box-decoration-break: clone; border-radius:
   .14em`; `--leitura: rgba(4,30,62,.62)` (tema claro: `rgba(253,253,254,.72)`). A opacidade da faixa anima junto com as
   palavras (`cenas.ts` `tituloNaLinha`/`roteiro` e `entradas.ts`: alvo passa a ser `.titulo__faixa`), senão aparecem
   barras navy vazias antes do texto (o "caixa antes do texto" que o Tony reprovou). O SplitText (`cenas.ts:51-57`)
   aponta para `.titulo__faixa`. H2 com faixa: `line-height ≥ 1,22` (a caixa inline de ~1,2em com `1,05` de
   `Titulo.astro:39` sobrepõe faixas vizinhas e soma alpha; lição já em `:77-81`). `Rotulo` (`Rotulo.astro:11-23`) idem.
   Sobre o L2 (cena de problema, p95 0,28) o H2 pode ficar **sem faixa** (3,09:1 ≥ 3:1 texto grande) — decisão do
   Opus; dentro das zonas (S2–S4, placeholder) a faixa é obrigatória.
2. **Sombra multicamada** no token `--fg-shadow` (`tokens.css:39,45`): `0 0 1px rgba(4,28,58,.95), 0 1px 2px
   rgba(4,28,58,.85), 0 2px 10px rgba(4,28,58,.55), 0 8px 32px rgba(4,28,58,.35)` (tema claro: espelho em `--cloud`).
   **Profundidade, não AA:** o portão AA continua medido com `text-shadow: none` (como a banca, `scripts/contraste.mjs:119`,
   `qa/tests/regressao-rodada2.mjs:40`). Substitui a sombra fixada em `docs/BRAND.md:28` (fase 4 documenta).
3. **Contorno** no laranja/manuscrita (`Titulo.astro:66-76`): `color: var(--orange-cta); -webkit-text-stroke: .08em
   var(--cloud); paint-order: stroke fill; background: none` — `#E85F00` × `#FDFDFE` = 3,5:1 (texto grande;
   `tokens.css:9-13`). Fallback sem `paint-order` (`@supports not (paint-order: stroke fill)`): tarja atual, com
   `display:inline` + `clone` por linha para `.destaque-laranja`; para `.manuscrita` o fallback é a tarja em
   `inline-block` (é uma linha só; `handwrite.ts:26-28,49` força `inline-block` + `clip-path`). Conferir o contorno
   com o `clip-path` do handwrite e o traço SVG `color: var(--orange)` (`handwrite.ts:15`) em 1440/390. Remover
   `base.css:101-104` (fase 2a). Hero: `Hero.astro:88-96` (tarja navy .88 do "primeiro.") pode continuar ou virar
   contorno navy (`-webkit-text-stroke: .06em #041E3E` → ≈4,8:1, **só texto grande**).
4. **Hero sem faixa (B1/M16):** `.hero__texto::before` (`Hero.astro:63-76`) vira a caixa do bloco (`inset: -3.5rem
   -3rem -2.5rem calc(-1 * var(--gutter))` — hoje `-100vw` à esquerda, `:67`, jogaria o centro do degradê fora da
   tela) com degradê que mantém **≥ 0,62** de alpha navy até cobrir a linha mais larga do `.hero__sub` (`max-width:
   34rem`, `:99`; 18,7 px/600 → precisa 4,5:1, `:100-102`) e sob "primeiro.", esfumando só depois; começa abaixo da base
   do ROV (calculada pelo efeito 0 com `FOLGA = 20` px, `rov-layers.ts:36-39`), bordas esfumadas (resolve a aresta em
   x≈770 e o "R"). Critério: B1 de `regressao-rodada2.mjs` (12 amostras do L0 + 2 do pôster) com p95 ≤ 0,18 sob
   subtítulo e "primeiro." → 4,5:1. **Se reprovar em qualquer amostra: faixa por linha no `.hero__sub`, obrigatória.**
   Botão de contorno (`Hero.astro:115-124`) mantém o fundo próprio (é controle, não caixa).
5. **Chapter-nav:** rótulo só em hover/foco em qualquer largura (tirar `ChapterNav.astro:39` e `aria-current` de
   `:34`); alvo 44×44 (regra do link em `:28`, hoje `width:26px; min-height:24px`; M13); trilha dentro do gutter
   esquerdo. `aria-current` por zona (fase 2).
6. **Conversa:** `.conversa` sem fundo/borda/blur (`ConversaWhatsApp.astro:49-60`), `width: fit-content`, balões soltos
   alinhados à andorinha (foco do L2 x 0,66, `motion.ts:122`). O balão branco tem contraste próprio (`--ink`, `:74`),
   mas **`.conversa__visto` (15 px mono, `--fg-soft`, só sombra, `:111-119`) cai sobre o peito claro do pássaro (p95
   0,74–0,78)** — mecanismo obrigatório: etiqueta própria em `--cloud` com `--ink-soft` (6,2:1), ou a faixa `--leitura`
   do item 1; sem reservar altura quando invisível (ou mostrado já no fallback). Entra nos pontos de medição (2e.10).
7. **Cards de vidro dentro das zonas sem blur:** `.zona--trecho .card-vidro { backdrop-filter: none; background:
   rgba(6,36,72,.66) }` (`CardVidro.astro:16-25`; `DECISIONS.md:125` — blur é o maior custo de pintura; agora o fundo
   muda a cada quadro). Blur fica só em "O problema" (loop).
8. **Formatação geral:** escala de espaço `--space-1..6` (0,5/1/1,5/2,5/4/6rem) e `--batida: 70vh` em `tokens.css`;
   medidas unificadas (`--medida-titulo: 14ch`, `--medida-texto: 36rem`) em vez de 38/40/44/60rem; entrelinha do H2
   num valor só (hoje 1,05 `Titulo.astro:39`, 1,2 `:79-81`, 1,14 `Problema.astro:64-66`/`RovFaz.astro:74-76`/
   `Modulos.astro:46-48`; com faixa ≥ 1,22); H1 do hero (`Hero.astro:80`, 32–68 px) não pode falar mais baixo que o H2
   (até 60 px); mínimos: 13 px para meta (`.hero__scroll` 11 px `Hero.astro:143`, `.msg__meta` 12 px
   `ConversaWhatsApp.astro:99`), 16 px para corpo; `Botao.astro:49` não reduzir abaixo de 1,1875rem/800
   (`Hero.astro:207-210` reprova 3,4:1 — M12/M17); ritmo "uma ideia por tela" dentro das zonas: rótulo+H2 na 1ª batida,
   cards nas seguintes, CTA no fim, gaps em svh **sempre sob `html.motor-ativo`** (a página estática não ganha 4 telas
   por seção); blocos curtos e estreitos ancorados à esquerda (sujeito do filme à direita: S2/L2 x 0,55–0,85; S4 bando
   ao centro).
9. **Texto sobre a transição:** nenhum bloco com `id` dentro das faixas (garantido por D14/2b). Hero: texto some até
   `t = 0,30` (`hero-preso.ts`); S3-saída: nenhum texto desde `t = 0`; hero-chegada: nenhum texto desde `t = 0`, e o
   "O problema" só entra 60vh depois de `t = 1`.
10. **Medição (3c, só `scripts/contraste.mjs`):** o portão AA fica como na banca (`color`/`-webkit-text-fill-color`
    transparentes e `text-shadow: none`, `:119`; p95 sob a caixa do glifo). Acrescentar: (a) regra analítica para
    `-webkit-text-stroke ≥ 1 px` com cor explícita — texto × contorno ≥ 4,5:1 (pequeno) / 3:1 (grande) e contorno ×
    fundo p95 ≥ 1,5:1; (b) presets `--ys` por zona lidos de `luminancia.json`: S2 ~30 %, S3 ~60 %, S4 ~10 % e ~50 %, S5
    ~30 %, problema (título e `.conversa__visto`), e as 5 primeiras telas de cada zona; (c) `--reduzido` inalterado.
    `regressao-rodada2.mjs` (B1) **não muda** na fase 3.
11. **Superfície obrigatória para texto fora de card (lista nominal, 3b):** `RovFaz.astro:27` (`.rovfaz__intro`, sobre
    S3), `Modulos.astro:15` (`.modulos__intro`, sobre S4), `ComoFunciona.astro:35` (`.como__garantias`),
    `Solucoes.astro:40` (`.sol__nota`), `PorQue.astro:113` e `PraQuem.astro:19` (`.cta-leve-wrap`; `CtaLeve.astro:14-26`
    é 17 px/600 sublinhado só com sombra — ganha como padrão do componente a pílula de `Modulos.astro:57-65`, em 3a),
    `Contato.astro:14-21` (`.contato__intro`, `.contato__alternativa`), `Formulario.astro:25` (`.nota`; `.campo__erro`
    `:41` já fica dentro do CardVidro), `Rodape.astro:28` (sobre o crepúsculo). Mecanismo: faixa por linha (`--leitura`)
    para parágrafos curtos, `card-vidro` chapado (2e.7) para listas e tabelas. Medir cada bloco com `--ys` (2e.10).

### 2f. Movimento reduzido, celular, âncoras, chapter-nav, testes
- **prefers-reduced-motion:** `.zona--trecho` nunca é `display:none` nem `aria-hidden` (seções dentro dela); sem motor
  (`motor.ts:62-65` põe `motor-parado`) ela colapsa (`min-height:0; padding:0`) e cada seção mantém `min-height:100svh`,
  o keyframe (`index.astro:207-218`) e o véu estático (`:222-234`); nenhuma `--batida`. A zona vazia do hero continua
  `display:none`. B3 (`regressao-rodada2.mjs:143-177`) segue: `cenas.destroy` restaura; `scenes === 0`; hero visível;
  `responsivo-acessibilidade.mjs` (modo `reduce`) passa a conferir `.secao ≥ 100svh` e sem `--batida`.
- **Celular:** só `problema` mantém `cena--mobile-topo` (`cenas.ts:196-219`); o resto corre em fluxo sobre a zona com o
  mesmo mínimo (4 telas/8 s); conteúdos medidos cabem (rov-faz 2649 px = 3,1 telas; por-que+prova 3151 px = 3,7 telas:
  perto do mínimo — a zona cresce e o vídeo desacelera, previsto). Barra de endereço: com D15 o percurso e a meia tela
  vêm do `vh` CSS (estável); sem D15 o salto seria de 7–12 % em `t` (R13). `zonas-texto.mjs` roda o celular em 844 e 788.
- **Âncoras (B2/B4 não regridem):** regra D12; teste novo `qa/tests/zonas-texto.mjs` abre `#a-rov`, `#modulos`,
  `#como-funciona`, `#solucoes`, `#por-que`, `#pra-quem`, `#perguntas`, `#contato` em contexto novo (390/768/1440,
  direto na URL e via `irPara`) e exige: `rovMotor.estado().transicao === undefined`, título do destino visível com
  opacidade ≥ 0,95 e `rect.top ≥ header-h`, e nada escondido (`sectionState`, `regressao-rodada2.mjs:83-110`).
- **Chapter-nav:** `aria-current` por zona (2b) + design (2e.5).
- **Testes a atualizar (2c):** `responsivo-acessibilidade.mjs:107` (tirar `.fixa`; para seções dentro de
  `.zona--trecho` amostrar o topo da seção e o fim da zona), `:135-141` (3 módulos visíveis ao fim da **zona** do S4),
  `:158` (`.zona:not(.zona--trecho):visible === 0` e `.zona--trecho` com `padding 0`) + checagem do modo `reduce` acima;
  `regressao-rodada2.mjs:83-110` (`sectionState`/B2; o B1 `:14-80` não muda); `desempenho-transicao.mjs:63-70` ganha
  `QA_ZONAS=2` para continuar até o fim da 2ª zona (hoje para após a 1ª e nunca mede a saída L2 do S3, a única logo
  depois de texto); `qa/tests/README.md`; `run.mjs` inclui `zonas-texto.mjs`. `formulario.mjs` e `links-seo.mjs`
  inalterados.

---

## 3. Fases de execução

**Convenções.** Construtor = `claude -p --model sonnet --dangerously-skip-permissions < prompt`; design = `claude -p
--model opus …` com as skills de design instaladas; Argon = `agy --model gemini-4-argon-high` (escreve pouco; vê o
vídeo `referencias/pear-transicao/gravacao-pear.mp4` e as folhas `/tmp/v11-plano/pear-*.jpg`); revisão final = `codex
exec -m gpt-6.1-sol -c model_reasoning_effort="high"`.

**Onde cada agente trabalha.** Só o agente do motor (1a) e os agentes sequenciais pós-merge (2b, 2d, 3b, fase 4+)
trabalham no repositório principal `/home/user/rov`. Todo agente de T1 fora do motor trabalha numa worktree própria
criada pelo orquestrador a partir do commit da fase 0 (`F0`):
```
git worktree add /home/user/v11-<id> -b v11/<id> <F0>
for d in node_modules public/frames public/video public/keyframes; do ln -s /home/user/rov/$d /home/user/v11-<id>/$d; done
```
(mesma receita das worktrees da banca; `public/frames` é gerado e está no `.gitignore`). Cada agente faz **um commit na
própria branch** ao terminar (`v11 <id>: …`). O orquestrador integra com `git merge --no-ff v11/<id>` na ordem da seção
"Ordem", resolve conflitos (previstos: nenhum, arquivos disjuntos) e remove a worktree. Commits no principal sempre com
`git add` por caminho. Nunca dois agentes no mesmo arquivo ao mesmo tempo; `src/scripts/engine/` um agente por vez.

**Verificação padrão de toda fase (V):** `npm run build` sem warning novo; `npx astro check` 0 erros/0 warnings;
`python3 -m http.server 43xx -d dist` → screenshots Playwright 1440×900 e 390×844 de cada seção em
`qa/screenshots/v11-fase-N/{desktop,mobile}/` (pasta criada na hora; `scripts/qa.mjs --no-serve --url … --out
qa/screenshots/v11-fase-N`); `BASE_URL=http://127.0.0.1:43xx QA_OUT=qa/screenshots/v11-fase-N/tests node
qa/tests/run.mjs` (única falha tolerada: M9, 8 âncoras da privacidade, já conhecida); o orquestrador olha as screenshots
antes de dar a fase como pronta; encerrar o `http.server` ao fim.

### Fase 0 — Plano e preparação (orquestrador, sequencial, ~20 min)
- Entregar: este arquivo; `qa/tarefas/v11-argon.md` (já existe, untracked); `qa/screenshots/v11-base/luminancia.json`
  (tabela de 2e, gerada com `sharp` dos JPGs de `/tmp/v11-plano/`); `src/config/motion.ts`: `percursoVh: 200`,
  `loopPorSecao: { problema: 'L2' }`, `divisoresMeioTom = {}`, `travelVhPerSecond: 50`, `travelVhPerSecondSemTexto:
  40`, `placeholderNuvensAlpha: { desktop: 0.22, mobile: 0.12 }`, e as chaves novas de `transitions` (2a item 1; sem
  remover `feixesLuz`/`alphaLuz`); `src/styles/tokens.css`: `--preto-filme: #03060c`. `motion` é `as const`
  (`motion.ts:142`): chave inexistente é erro de tipo, por isso tudo isso entra antes de T1.
- Verificar: `npm run build` + `npx astro check` (estado intermediário de 2c é esperado). `git worktree list` (as 7
  worktrees da banca ficam intactas).
- Commit: `v11 fase 0: plano, parâmetros do Argon, valores de motion.ts e token do preto` → `F0`.

### Fase 1 — Transição preta (motor)
Paralelo em T1: **1a ∥ 1c ∥ 2a ∥ 2c ∥ 3a ∥ 3c** (arquivos disjuntos, ver matriz).

**1a. Construção do efeito — Sonnet #1, repositório principal.** Arquivos (lista exata): `src/scripts/engine/desintegrar.ts`,
`src/scripts/engine/pintor.ts`, `src/scripts/engine/motor.ts` (SÓ `:329-339`, `:448-457`, `:483-496`, `:609-624`),
`src/config/motion.ts` (SÓ o bloco `transitions`: remover `feixesLuz`/`alphaLuz`), `src/scripts/effects/hero-preso.ts`
(`:29-32`). Entradas: seção 2a itens 1–6 + `qa/tarefas/v11-argon.md`. Entregar: as cinco fases, `bmpFilme` como única
fonte de captura na faixa, flag `ultimaPinturaFoiLoop`, rampa vertical, semente, `filmeVisivel`, limite 0,5 com rampa
de 300 ms; sem `getImageData`/`filter`/alocação por quadro; comentários em pt-BR; `?debug=1` continua mostrando `pior ms`
(`debug.ts:35,58`).
Pronto (testável, com `capturas-transicao.mjs` do 1c): (1) em `t=0,05` o canvas difere < 1 % do canvas em `t=0`; em
`t∈[0,42;0,62]` tela preta (p95 da luminância do **canvas** < 0,02); em `t=0,95` difere < 1 % de `t=1`; (2) regras: com
`QA_PASSO=6` o `rov:quadro` do S1 fica em 0 durante toda a faixa de saída e o `<video data-loop="L0">` fica `paused`
com `currentTime` constante; na chegada, `video[data-loop="L2"].currentTime === 0` até `p>1` e `.ativo` só depois; (3)
reversível: ida e volta em 6 px produzem canvas idênticos (diff < 0,5 %) em `t = 0,3` e `t = 0,7`, nas três faixas,
**inclusive a chegada entrada de baixo para cima** (de `#problema` até `t = 0,3`, comparada com a entrada direta);
(4) rede lenta: com `QA_REDE_LENTA=1` (bloqueio de `/frames/S1/*` até `t = 0,8`) a tela segura o preto, nunca volta ao
loop, e ao liberar o destino nasce sem salto (3 capturas em 300 ms, diff monotônico); (5) desempenho: `BASE_URL=…
QA_OUT=qa/screenshots/v11-fase-1 node qa/tests/desempenho-transicao.mjs` dentro das metas de 2a; (6) V.

**1b. Consulta ao Argon — CONCLUÍDA** (`qa/tarefas/v11-argon.md`). Não repetir (é caro). O Argon só volta no 1e.

**1c. Script de capturas — Sonnet #2, worktree `v11/1c`.** Arquivo: novo `qa/tests/capturas-transicao.mjs` (não
depende do efeito novo: `rovMotor.estado().transicao.progresso` e `estadoExibido()` já existem, `motor.ts:726-727`).
Faz: enumera as faixas pelo DOM/manifest (nome = `<zona>-<sentido>`); acha por busca binária em `scrollY` os pontos
`t = 0,05, 0,15 … 0,95` (+ 0 e 1); em cada ponto espera `estadoExibido().transicao.progresso ===
estado().transicao.progresso` em dois `rAF` seguidos (o `yExibido` amortecido chega a `t = 0,4993` com 900 ms de
espera; sem a convergência as capturas comparam quadros diferentes); lê o canvas por `page.evaluate(() =>
canvas.toDataURL('image/png'))` (`alpha:false`, `pintor.ts:19`) — não o PNG da página, que inclui header
(`Header.astro:160-165`), chapter-nav e, com `?debug=1`, o painel de ~200×150 px que muda a cada quadro (`debug.ts`);
abre **sem** `?debug=1`; salva em `qa/screenshots/v11-fase-1/transicao/<faixa>-<t>.png` (1440×900 e 390×844); faz os
testes (1)–(4) do 1a com `sharp`; `QA_REDE_LENTA` por `page.route`. Pronto: roda contra o build de `F0` (efeito atual)
e produz o JSON sem erro (os critérios (1) e (4) reprovam no efeito atual — esperado).

**1d. QA do orquestrador** (capturas + desempenho, após o merge de 1c) → repassa as 12 capturas ao Argon.

**1e. Acabamento — Argon.** Vê as capturas (9 em 1440×900 + 3 em 390×844 por faixa) e devolve **no máximo 10
ajustes numéricos** (linha + valor); aplica ele mesmo SÓ em `src/scripts/engine/desintegrar.ts` e
`src/config/motion.ts` (`transitions`), ninguém mais nesses arquivos nessa janela; sem nova arquitetura, buffers,
`getImageData` ou `filter`. Depois: 1d de novo (custo não pode subir).

Commit (principal): `v11 fase 1: transição preta de 200vh (desintegrar, pintor, motor, hero-preso, capturas)`.
Reversão: `git revert` do commit; ou `motion.transitions.modo: 'nuvem'` como emergência.

### Fase 2 — Texto sobre as zonas, L2 só em "O problema", placeholder (Sonnet 5.5)
**2a. Layout e cenas — Sonnet #3, worktree `v11/2a` (T1; NÃO toca `motion.ts` nem `src/scripts/engine/`).** Arquivos:
`src/lib/filme.ts`, `src/pages/index.astro`, `src/components/ui/Secao.astro` (`:50-54` + variáveis),
`src/styles/base.css` (inteiro na fase 2: remover `:101-104`; acrescentar as margens do problema e as regras de
`.zona--trecho`; `.veu` `:59-84` e `.palavra` `:98-100` ficam como estão), `src/scripts/effects/cenas.ts`,
`src/scripts/effects/chapter-nav.ts`, `src/components/sections/RovFaz.astro`, `ComoFunciona.astro`, `Solucoes.astro`,
`PorQue.astro`, `PraQuem.astro`, `Contato.astro`, `Prova.astro`, `Perguntas.astro` (SÓ estrutura: invólucros `.cena`,
compactações, gaps provisórios de 60vh entre blocos — nada de design; `Modulos.astro` NÃO: é do 2d), `docs/MOTION.md`
(`:115-135`). Entregar: seção 2b (menos `irPara`, D15, placeholder e Módulos), 2c (texto do MOTION) e os contratos de
DOM: `.zona--trecho`, `--altura-min`, `--faixa-ini`, `--faixa-fim`, `--recuo-topo`, `--recuo-base`, `--cue-modulo-k`.
`motion.ts` já tem os valores (fase 0).
Pronto: `document.querySelectorAll('.zona--trecho [data-section]').length === 9` (só `#inicio` e `#problema` fora);
`.cena[data-cena]` só em `problema`; `zona.offsetHeight ≥ --altura-min` em 1440×900 e 390×844; nenhum `.fixa`;
`span.palavra` existe em todos os H2 das zonas no desktop (prova do `emFluxo`); `getComputedStyle(.cena[data-cena=
problema]).marginBottom === 60vh`; `astro check` 0/0; commit na branch.

**2b. Motor: âncoras, percurso em CSS e placeholder — Sonnet #4, repositório principal, DEPOIS do commit da fase 1 e do
merge de 2a.** Arquivos: `src/scripts/engine/motor.ts` (SÓ as funções `irPara`, `nuvensDaViagem` e o ramo placeholder
de `pintarEstado`), `src/scripts/engine/linha-do-tempo.ts` (novo `foraDaFaixa`; sonda de 100vh em `medir()`, D15).
Entregar: D10 (motor), D12, D15, crossfade do placeholder em 20 %. Pronto: teste de âncoras de 2f passa nos 3 tamanhos;
`linha.estado()` nunca devolve `transicao` para o destino de `irPara`; no celular emulado (390×844 e 390×788) `t` da
faixa do S3 no mesmo `scrollY` difere < 0,5 %; `zonas-texto.mjs` na zona do S5 em 30 % não vê quadro de vídeo.

**2c. Testes — Sonnet #5, worktree `v11/2c` (T1; só `qa/tests/`).** Arquivos: `qa/tests/responsivo-acessibilidade.mjs`,
`qa/tests/regressao-rodada2.mjs` (só `sectionState`/B2/B3, `:83-177`; não o B1), novo `qa/tests/zonas-texto.mjs`,
`qa/tests/desempenho-transicao.mjs` (`QA_ZONAS`), `qa/tests/run.mjs`, `qa/tests/README.md`. Entregar: 2f. Pronto: os
testes rodam contra o build de `F0` (reprovações esperadas onde a fase 2 ainda não existe, listadas no README) e reprovam
quando se força um erro (ex.: `--recuo-topo: 0` → texto na faixa); commit na branch.

**2d. Módulos por cue — Sonnet #6, worktree `v11/2d` a partir do merge de 2a.** Arquivo: só
`src/components/sections/Modulos.astro` (CSS do contrato `--cue-modulo-k`, `position: static` na seção dentro da
zona, cards absolutos, CTA no fim). Pronto: nos cues do S4 em 1440×900, `rect.top` do card k entre 0,35·vh e 0,65·vh e
`offsetTop/zona.offsetHeight ≈ frac` (±0,01); 3 módulos visíveis ao fim da zona; commit na branch.

Verificação da fase (orquestrador, após merges de 2a → 2d → 2c e 2b): V; `zonas-texto.mjs` (amostragem de 2b "Onde
medir"); `desempenho-transicao.mjs` com `QA_ZONAS=2` (a faixa do hero continua em `scrollY=2px`; a saída do S3 agora é
medida); screenshots de 5 pontos por zona (0 %, 25 %, 50 %, 75 %, 100 %) para ver o texto correndo, inclusive S5;
`document.documentElement.scrollHeight/innerHeight` (esperado ≈ 47 telas desktop).
Commit: `v11 fase 2: texto sobre as zonas de viagem, L2 só em O problema, Módulos por posição, âncoras`.
Reversão: revert do commit (traz de volta cenas presas e `.fixa`; `cenas.ts` volta inteiro).

### Fase 3 — Design (Opus 5.5 com skills de design; AA e marca obrigatórios)
Paralelo: **3a ∥ 3c** em T1 (worktrees); **3b** só depois do commit da fase 2 e do merge de 3a (mesmos arquivos de seção).

**3a. Sistema tipográfico e componentes — Opus #1, worktree `v11/3a`.** Arquivos: `src/components/ui/Titulo.astro`,
`Rotulo.astro`, `CardVidro.astro`, `ConversaWhatsApp.astro`, `ChapterNav.astro`, `CtaLeve.astro`, `Botao.astro`,
`src/styles/tokens.css` (a linha `--preto-filme` fica). **Sem `base.css`** (é do 2a em T1). Entregar: 2e itens 1, 2, 3,
5, 6, 7, 8 (tokens de espaço/medida/sombra/`--leitura`), pílula padrão do `CtaLeve` (2e.11). Pronto: `.titulo__linha`
continua `block` e tem `span.titulo__faixa` inline com `clone`; contorno com `@supports`; chapter-nav sem rótulo fixo e
com alvo 44×44; conversa sem card e `.conversa__visto` com etiqueta própria; `astro check` 0/0; screenshots de `#problema`
em 1440, 1518 e 1600 px de largura (reproduzir os prints: sem sobreposição do rótulo, "Ninguém respondeu." sem retângulo,
sem barra vazia antes das palavras no scrub); commit na branch. Merge pelo orquestrador logo após o commit da fase 2,
com commit próprio `v11 fase 3a: tokens, Titulo, Rotulo, ChapterNav, Conversa, CardVidro, CtaLeve, Botao`.

**3b. Seções, hero e ritmo — Opus #2, repositório principal (após o merge de 3a).** Arquivos:
`src/components/sections/Hero.astro`, `Problema.astro`, `RovFaz.astro`, `Modulos.astro`, `ComoFunciona.astro`,
`Solucoes.astro`, `PorQue.astro`, `Prova.astro`, `PraQuem.astro`, `Perguntas.astro`, `Contato.astro`, `Rodape.astro`,
`src/components/ui/Formulario.astro` (só `.nota`), `src/components/ui/Secao.astro` (ritmo), `src/components/ui/Header.astro`
(só se o header rolado precisar de ajuste, `:168-187`), `src/styles/base.css` (SÓ remover `.veu` `:59-84` depois que
nenhuma seção usar a classe). Entregar: remover todos os `.veu` (lista em 2e); superfícies obrigatórias da lista 2e.11;
batidas em svh dentro das zonas sob `html.motor-ativo` (uma ideia por tela; Módulos por cue); hero (2e.4) com
`.hero__texto::before` novo; alinhamentos (`.problema__topo` `Problema.astro:88-90`, `.rovfaz__topo`
`RovFaz.astro:128-132`, selo/scale de Soluções `Solucoes.astro:75-88,134-137`); mínimos de fonte; tabela/cards de PorQue
com superfície adequada sobre o degradê. Todo texto continua vindo de `src/content/copy.ts` (sem mudar texto). Pronto:
B1 passa (`QA_REGRESSIONS=B1 QA_CONTRAST_SAMPLES=14`); `scripts/contraste.mjs --passo 300` e `--ys` nas posições de
2e.10 sem reprovação (texto pequeno ≥ 4,5:1, grande ≥ 3:1) em 1440 e 390; `responsivo-acessibilidade.mjs` sem
sobreposição/corte e modo `reduce` com `.secao ≥ 100svh`; screenshots inspecionadas pelo orquestrador contra os prints.

**3c. Medição — Sonnet #7, worktree `v11/3c` (T1; só `scripts/contraste.mjs`).** Entregar: 2e.10 (regra analítica
para stroke, presets `--ys` lidos de `luminancia.json`). Pronto: rodando no build de `F0` o script reproduz os números
da banca ±0,2 nos mesmos pontos (sanidade) e reprova se `--leitura` for zerado por CSS injetado; commit na branch.
Merge logo após 3a, commit `v11 fase 3c: contraste.mjs com presets por zona e regra de contorno`.

**3d (leitura adaptativa pelo quadro): CORTADA** desta noite — contradiz a regra "sem `getImageData`" (`desintegrar.ts:41,376`)
e R5 já exige a faixa sempre ligada nas zonas. Fica anotada em PROGRESS como ideia futura.

Commit: `v11 fase 3: design — sem véus, faixas por linha, contorno no laranja, hero, conversa, ritmo`.
Reversão: revert dos commits 3, 3c, 3a (os tokens voltam; `.veu` volta).

### Fase 4 — Integração, QA completo, desempenho e documentação (orquestrador + Sonnet para correções)
- Rodar tudo: V; `node qa/tests/run.mjs` (inclui `zonas-texto.mjs`); `desempenho-transicao.mjs` final (`QA_ZONAS=2`)
  vs base; `scripts/contraste.mjs` normal, `--ys` e `--reduzido`; teclado (Tab pelo site inteiro, foco visível em cada
  controle); movimento reduzido em 390/768/1440 (B3); Lighthouse mobile (`npx -y lighthouse`,
  `CHROME_PATH=/opt/pw-browsers/chromium`) ≥ 85 (base 89) e desktop ≥ 95 (base 99).
- Correções: Sonnet, um agente por grupo de arquivos sem interseção, um commit por item.
- Documentar: `docs/MOTION.md` (`:115-135` layout, feito em 2a; `:161-186` transição preta substitui as quatro fases),
  `docs/BRAND.md` (exceção do preto `#03060C` só no canvas da transição; nova pilha de sombra no lugar de `:28`; tarja
  do destaque: contorno ou tarja clara), `DECISIONS.md` (D1–D15 com data, motivo, reversão; D6 marcado como desvio para
  o Tony confirmar; chapter-nav por zona intencional), `PROGRESS.md` (fases, como testar, "Para o Tony amanhã": S5–S9,
  vídeo do rodapé LF, semente laranja sim/não, hero sem véu, D6 40 vs 50, 3d cortada).
- Escrever `qa/tarefas/v11-codex-prompt.md` (prompt da revisão final, seção 6).
- Commit: `v11 fase 4: QA completo, desempenho e documentação`.

### Fase 5 — Revisão final independente (Codex GPT 6.1 Sol) → correções (Sonnet)
Ver seção 6. **Ordem de uso do Codex (mesma conta, limite ativo até 06:47 UTC, `fedef1c`):** 1º banca rodada 3 (5
testadores) a partir de 06:47 UTC; 2º revisão v11. Se o limite voltar a bater: esperar, nunca trocar de modelo.
Enquanto espera, o orquestrador faz a revisão de leitura própria e anota. Commit: `v11 fase 5: revisão final e correções`.

### Fase 6 — Publicação e aviso (orquestrador)
Regra da seção 6. Commit (se houver ajuste): `v11 fase 6: publicação`. Notificar o Tony com resumo e link.

**Ordem/paralelismo (resumo):** T0 fase 0 (`F0`) → T1 {1a (principal) ∥ 1c ∥ 2a ∥ 2c ∥ 3a ∥ 3c (worktrees)} → T2 {merge
1c → 1d → 1e → 1d → commit 1} → {merge 2a → 2d (worktree) ∥ 2b (principal, motor) → merge 2d → merge 2c → V → commit 2}
→ {merge 3a (commit 3a) → merge 3c (commit 3c) → 3b (principal) → commit 3} → T4 fase 4 → T5 fase 5 (após a banca r3) →
T6 fase 6. Nunca dois agentes no mesmo arquivo; motor (`src/scripts/engine/`) sempre um agente por vez.

---

## 4. Matriz de posse de arquivos por fase

| Arquivo | F0 orq. | F1a Sonnet#1 | F1c Sonnet#2 | F1e Argon | F2a Sonnet#3 | F2b Sonnet#4 | F2c Sonnet#5 | F2d Sonnet#6 | F3a Opus#1 | F3b Opus#2 | F3c Sonnet#7 | F4/F5 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `src/scripts/engine/desintegrar.ts` | | ✔ | | ✔ (após 1a) | | | | | | | | correções via orq. |
| `src/scripts/engine/pintor.ts` | | ✔ | | | | | | | | | | idem |
| `src/scripts/engine/motor.ts` | | ✔ (329-339, 448-457, 483-496, 609-624) | | | | ✔ (`irPara`, `nuvensDaViagem`, placeholder de `pintarEstado`) | | | | | | idem |
| `src/scripts/engine/linha-do-tempo.ts` | | | | | | ✔ | | | | | | idem |
| `src/config/motion.ts` | ✔ (valores + chaves novas) | ✔ (`transitions`: remover feixes/alphaLuz) | | ✔ (`transitions`) | | | | | | | | |
| `src/styles/tokens.css` | ✔ (`--preto-filme`) | | | | | | | | ✔ | | | |
| `src/scripts/effects/hero-preso.ts` | | ✔ | | | | | | | | | | |
| `src/scripts/effects/cenas.ts`, `chapter-nav.ts` | | | | | ✔ | | | | | | | |
| `src/lib/filme.ts`, `src/pages/index.astro` | | | | | ✔ | | | | | | | |
| `src/components/ui/Secao.astro` | | | | | ✔ (50-54) | | | | | ✔ (ritmo) | | |
| `src/styles/base.css` | | | | | ✔ (inteiro em T1) | | | | | ✔ (só remover `.veu`) | | |
| `src/components/ui/{Titulo,Rotulo,CardVidro,ConversaWhatsApp,ChapterNav,CtaLeve,Botao}.astro` | | | | | | | | | ✔ | | | |
| `src/components/ui/Formulario.astro` | | | | | | | | | | ✔ (`.nota`) | | |
| `src/components/sections/*.astro` (menos Hero, Modulos) | | | | | ✔ (estrutura) | | | | | ✔ (design) | | |
| `src/components/sections/Modulos.astro` | | | | | | | | ✔ | | ✔ (design, depois) | | |
| `src/components/sections/Hero.astro`, `Rodape.astro`, `ui/Header.astro` | | | | | | | | | | ✔ | | |
| `qa/tests/capturas-transicao.mjs` (novo) | | | ✔ | | | | | | | | | |
| `qa/tests/responsivo-acessibilidade.mjs`, `zonas-texto.mjs` (novo), `desempenho-transicao.mjs`, `run.mjs`, `README.md` | | | | | | | ✔ | | | | | |
| `qa/tests/regressao-rodada2.mjs` | | | | | | | ✔ (83-177) | | | | | B1 intocado |
| `scripts/contraste.mjs` | | | | | | | | | | | ✔ | |
| `docs/MOTION.md` | | | | | ✔ (115-135) | | | | | | | ✔ (161-186) |
| `docs/BRAND.md`, `DECISIONS.md`, `PROGRESS.md`, `BLOCKERS.md` | | | | | | | | | | | | orquestrador |
| `qa/screenshots/v11-base/luminancia.json` | ✔ | | | | | | | | | | | |
| `qa/tarefas/v11-argon.md`, `v11-codex-prompt.md`, `v11-revisao-codex.md` | ✔ (argon) | | | | | | | | | | | orq. (prompt) / Codex (revisão) |
| **Intocáveis:** `src/content/copy.ts` (texto não muda nesta tarefa), `src/config/site.ts`, `assets/**`, `public/frames/**`, `referencias/**`, `scripts/extract-frames.mjs`, `qa/banca/**`, worktrees `/home/user/banca-*`, servidor 4100. | | | | | | | | | | | | |

Sobreposições eliminadas: `base.css` é só do 2a em T1 (3a não o toca; 3b só remove `.veu` depois da fase 2);
`regressao-rodada2.mjs` é só do 2c (o B1 não muda); `motion.ts` fora de `transitions` só na fase 0; `Modulos.astro` sai
do 2a (vai para 2d, depois 3b); `Secao.astro` e as seções: 2a (estrutura) antes de 3b (design), nunca juntos.

---

## 5. Riscos, plano B e reversão por fase

| Risco | Onde | Plano B |
|---|---|---|
| R1 Captura de reserva pega o canvas preto/meio desintegrado como origem (resize, volta de aba, entrada reversa) | `pintor.ts:82-84`, `motor.ts:456`, `desintegrar.ts:179` | D3: na faixa o canvas nunca é fonte; reserva só com `ultimaPinturaFoiLoop`; origem/destino de `bmpFilme`; teste (3) do 1a cobre a chegada reversa. |
| R2 Seek pendente na chegada → captura do pôster e salto ao virar `.ativo` | `motor.ts:323-327`, `desintegrar.ts:112-113` | Capturar o destino da chegada só a partir de `t ≥ 0,5` (há ~1 tela de folga para o `seeked`) e recapturar quando a fonte passa de pôster para vídeo (`fonteEraPoster` na chave). |
| R3 Quadro 0 do S1 ainda na rede | `motor.ts:491-495`, `desintegrar.ts:165-166` | Segurar no preto (`t` efetivo ≤ 0,5), nunca voltar ao loop; ao liberar, rampa de 300 ms de 0,5 ao `t` real (única exceção ao "só scroll", comentada); vale também para `irPara(…, imediato)`; teste (4). |
| R4 Desempenho não bate a meta no celular | `desempenho-transicao.mjs` | Em ordem: desligar franja RGB; poeira 150→80; fatias 44→28; `resolucaoEfeito.mobile` 0,34→0,30; janela de preto 0,36–0,68. Se ainda falhar, `percursoVh` 160 (registrar). |
| R5 Contraste AA sobre S2–S4/placeholder com texto correndo | 2e | Faixa por linha sempre ligada nas zonas; lista 2e.11 obrigatória; se um bloco reprovar, `--leitura` 0,62→0,72 nele. |
| R6 Vídeo futuro de tema claro troca o tema no meio do texto | `aplicarTema` | Mover a troca para a borda da zona (`progresso` 0 do trecho seguinte) ou tema por bloco. Anotar em PROGRESS. |
| R7 Âncora cai dentro de uma faixa ou pousa com layout crescendo | `irPara`, `cenas.ts:282-301` | D12 + `zonas-texto.mjs`; se persistir, `padding-top` da zona passa de 260vh para 270vh. |
| R8 Módulos por posição não convence (cards isolados demais) | 2d | Reserva D9: Módulos sticky como hoje (`index.astro:39,166-177`, `.fixa`), zona +50vh/−50vh. |
| R9 Página longa demais / hero apagado por 10 telas | D6 | `travelVhPerSecondSemTexto` 40→33; ou indicador de scroll até 0,10 e rastro mais visível no S1 (`orange-trail`). Se o Tony exigir o mínimo também no hero: 50 (1211vh). |
| R10 Por-que+prova (3,7 telas no celular) passa do mínimo e o S7 fica lento demais | 2b | Aceito pelo briefing (página mais longa); se exagerar, dividir `prova` para a zona S8 (ordem em `index.astro:35-47`). |
| R11 Lenis `scrollTo` de 1,2 s atravessa 200vh em ~1 s (transição "toca" rápida na âncora) | `motor.ts:761` | É função de `t`, não quebra; se feio, `duration` proporcional à distância (máx. 2 s). |
| R12 Limite do Codex (revisão) | fase 5 | Banca r3 primeiro (06:47 UTC); esperar; nunca trocar de modelo. |
| R13 `innerHeight` muda (barra de endereço) ou `ResizeObserver` remede durante a leitura e `t` salta | `linha-do-tempo.ts:53,85`, `motor.ts:212-218` | Sem D15 o salto é de **7–12 %** em `t` (não < 1 %); com D15 o percurso é CSS. Se o `ResizeObserver` ainda incomodar, debounce de 120 ms em `medir()` fora de resize real. |
| R14 Memória: `loopChegada` em cw×ch (até 2160×1350) + buffers | `desintegrar.ts:125-126` | Remover `canais` (2lw×lh) e `feixes` compensa `destino`+`poeira`; `decoded` do celular (`motion.ts:114`) não mexer. |
| R15 Faixa inline anima mal (barras vazias) ou sobrepõe linhas | 2e.1 | Opacidade da faixa junto com as palavras; `line-height ≥ 1,22`; se persistir, faixa por bloco só no rótulo e H2 sem faixa com `--leitura` no `::before` do bloco (sem máscara esfumada). |

**Reversão por fase:** cada fase é um commit único (ou um commit por item nas correções); `git revert <sha>` na ordem
inversa (6→5→4→3→3c→3a→2→1→0). Nunca `push --force`, nunca reescrever histórico. Reversões parciais: D1
(`percursoVh`), D5 (`sementeLaranja`), D6 (taxas), D8 (`loopPorSecao`/divisores), D10 (alpha das nuvens) são valores em
`motion.ts`; D9 tem reserva sticky; `modo: 'nuvem'` é a saída de emergência da transição.

---

## 6. Revisão final independente (Codex GPT 6.1 Sol) e regra de publicação

**Escopo (só leitura; relatório em `qa/tarefas/v11-revisao-codex.md`, formato `SEVERIDADE | onde | o que acontece |
como reproduzir | correção`):**
1. `git diff 3d150bf..HEAD` inteiro contra o briefing (`qa/tarefas/v11-noite.md` §3), `docs/SPEC.md`, `docs/MOTION.md`
   (novo texto) e as regras fixas do CLAUDE.md (texto só em `copy.ts`, sem preço, sem números/depoimentos, pt-BR, AA,
   foco visível, nada do pear.no).
2. Motor: as regras de trava/100 %/chegada/reversão lidas no código (`motor.ts`, `linha-do-tempo.ts`,
   `desintegrar.ts`) e nos resultados de `capturas-transicao.mjs` e `desempenho-transicao.mjs` (comparar com
   `qa/screenshots/v11-base/desempenho-transicao.json`).
3. Linha: nenhum texto na tela durante faixas; vídeo não congela com texto; âncoras (B2/B4) e movimento reduzido (B3) nos
   JSONs de `qa/tests`; chapter-nav; teclado.
4. Design: screenshots `qa/screenshots/v11-fase-3`/`v11-fase-4` contra os prints do Tony; contraste nos relatórios de
   `scripts/contraste.mjs` e B1; mínimos de fonte; AA do botão principal.
5. Regressões: `qa/banca/melhorias-sugeridas.md` (M1–M20, L1–L9) — nada que estava corrigido pode voltar.
Comando: `codex exec -m gpt-6.1-sol -c model_reasoning_effort="high" -C /home/user/rov -o
/home/user/rov/qa/tarefas/v11-revisao-codex.md - < /home/user/rov/qa/tarefas/v11-codex-prompt.md`. GRAVE/ALTO bloqueiam
a publicação e vão para correção (Sonnet, um commit por item com o ID); MÉDIO/BAIXO vão para `PROGRESS.md`. Se o Codex
bater o limite: esperar (R12).

**Regra de publicação (todas obrigatórias):** (1) `npm run build` sem erro e sem warning novo em relação ao commit
`3d150bf`; (2) `npx astro check` 0 erros / 0 warnings; (3) verificação no navegador: `node qa/tests/run.mjs` com apenas
M9 falhando, `desempenho-transicao.mjs` dentro das metas, `contraste.mjs` sem reprovação, screenshots 1440×900 e 390×844
inspecionadas, Lighthouse mobile ≥ 85; (4) revisão do Codex sem GRAVE/ALTO abertos. Então: `npx vercel build --prod
--yes --token placeholder` e `npx vercel deploy --prebuilt --prod --yes --token placeholder` (mesmo link
`https://rov-ochre.vercel.app`; projeto já ligado em `.vercel/project.json`). Se qualquer item falhar: **não publicar**,
anotar em `PROGRESS.md` → "Para o Tony amanhã" o que falhou, por quê e como reproduzir. Em todos os casos: notificar o
Tony com o resumo e o link (do deploy ou do último deploy válido).

---

## 7. O que NÃO fazer
- Não copiar código, imagem ou texto do pear.no (só gramática de conceito; o roteiro da seção 2a é original).
- Nenhum texto dentro de vídeo, canvas ou imagem de fundo (a semente laranja é um traço, não texto).
- Nenhum preço; nenhum número, depoimento, cliente ou resultado inventado (`Prova.astro` continua atrás das flags de
  `src/config/site.ts:48-53`).
- Todo texto vem de `src/content/copy.ts` — esta tarefa **não altera texto**; números/links/flags só em
  `src/config/site.ts`.
- Português do Brasil em toda a interface e em todo comentário/documento novo.
- Contraste AA (4,5:1 texto pequeno, 3:1 texto grande ≥ 24 px ou ≥ 18,66 px negrito) medido, não presumido; foco visível
  em todo controle; labels no formulário; navegação por teclado.
- `prefers-reduced-motion`: sem filme, sem transição preta, keyframes parados com fade; nada de `aria-hidden` em zona
  com conteúdo.
- Sem contador regressivo, "últimas vagas", pop-up de saída.
- Não tocar em `assets/`, `referencias/`, `public/frames/`, `qa/banca/`, nas worktrees da banca nem no servidor 4100;
  não instalar serviços pagos, não criar contas, nenhuma chave no código; nunca `push --force`.
- Nunca dois agentes no mesmo arquivo ao mesmo tempo; `src/scripts/engine/` só por despacho do orquestrador, um agente
  por vez; commit ao fim de cada fase com a mensagem `v11 fase N: …`.

---

## Registro de melhorias (crítica Fable)

Quatro críticas adversariais (motor-regras, ritmo-âncoras, design-regras, execução), conferidas uma a uma no código em
`3d150bf`. **Tudo o que foi apontado era real**, exceto as redundâncias entre críticas; nada foi descartado por engano.

**Mudou (confirmado no código):**
1. **Texto de "O problema" na faixa de saída do S3** (motor A1, ritmo 1, execução A5) — real: a cena termina no topo da
   zona (`index.astro:101-104`, `base.css:106-122`) e a faixa começa em `topo − 50vh` (`linha-do-tempo.ts:85`); print
   `/tmp/v11-plano/critico/desktop-s3-saida-t0.1.png`. → D14: margens de 60vh na `.cena[data-cena="problema"]`
   (margin, não padding), recuo-topo 260vh (folga de 10vh para o atraso de `yExibido`, execução M12), amostragem do S3
   e da chegada desde `t = 0,05`, 2e.9 corrigido.
2. **Reversibilidade da chegada com D3** (motor A2) — real: `desintegrar.ts:179` captura do canvas e `:158-161` fixa
   `origemPronta`. → D3 ampliado: `bmpFilme` é a única fonte na faixa; chave inclui a identidade do bitmap; teste de
   chegada reversa no 1a.
3. **Reserva de `congelarSaida` capturando lixo** (motor M3, execução M9) — real: `motor.ts:456` chama antes de
   `dissolverLoops` sem `t`. → flag `ultimaPinturaFoiLoop`; `motor.ts:448-457` na posse do 1a.
4. **Critério de desempenho contraditório** (motor M1, ritmo 9, execução M6) — real (281 quadros por sentido no celular).
   → só percentuais: celular ≤ 29,5 % e p95 ≤ 65 ms, desktop ≤ 1 %; razão fora do portão; `QA_ZONAS=2` para medir a
   saída do S3 (`desempenho-transicao.mjs:63-70` parava após a 1ª zona).
5. **Medição frágil** (motor M2, execução B1) — real: painel `?debug=1` (`debug.ts`), header e chapter-nav no PNG;
   `estado()` ≠ `estadoExibido()` (`motor.ts:123-137,726-727`). → canvas via `toDataURL`, sem `?debug=1`, convergência
   em dois `rAF`; "`t=0,05` só o loop" virou diff < 1 % vs `t=0`.
6. **`innerHeight` no celular** (motor M4, ritmo 8, R13) — real: `linha-do-tempo.ts:53,85`; salto de 7–12 %, não < 1 %.
   → D15 (sonda de 100vh em `medir()`), teste em 844 e 788.
7. **Salto ao liberar o quadro 0 com `t ≥ 0,5`** (motor M5) — real. → rampa de 300 ms (única exceção ao "só scroll"),
   teste `QA_REDE_LENTA`.
8. **`filmeVisivel` da chegada desalinhado** (motor B1) e **celular borrado 0,62–0,78** (B6) — reais. → `integralChegada`
   0,10; `integralSaida` 0,78 desktop / 0,70 celular.
9. **"3 faixas" e `loopPorSecao` só na fase 2** (motor B2, execução A2) — real: `motion` é `as const` (`motion.ts:142`)
   e `filme.ts:56` precisa da chave nova. → fase 0 do orquestrador aplica todos os valores de `motion.ts` (D8 incluído),
   `capturas-transicao.mjs` enumera pelo DOM.
10. **Rampa horizontal** (motor B3) — real (`desintegrar.ts:74-83,278-284`). → `rampaV` 1×2048 pré-gerada.
11. **Notação "0,5vh"** (motor B4, ritmo 10a) — real. → nota de notação no topo; 50vh/150vh/260vh.
12. **3d contradiz "sem `getImageData`"** (motor B5) — real. → 3d cortada.
13. **`montar` não põe `emFluxo` fora de `.cena`** (ritmo 2, execução M5) — real (`cenas.ts:27,168,221,224-225`). →
    `montar` coleta `main h2.titulo` fora de `.cena`; critério `span.palavra` em todos os H2.
14. **`min-height:100%` + absolutos em Módulos** (ritmo 3, execução M4) — real (`Secao.astro:51,66` `relative`; zona só
    `min-height`). → `position: static` na seção e no conteúdo, zona como bloco contenedor, sem `min-height:100%`;
    teste `offsetTop/offsetHeight`.
15. **Último quadro do S4 congelado sob "Como funciona"** (ritmo 4) — real (`motor.ts:526-529`, alpha `1 − progresso`
    pela zona inteira). → crossfade nos primeiros 20 %, ramo placeholder na posse do 2b, S5 nas amostras.
16. **`Secao.astro` zerado sem escopo quebra o movimento reduzido** (ritmo 5) — real. → tudo sob `html.motor-ativo`;
    checagem no modo `reduce`.
17. **D6 (40 vh/s) contraria o mínimo do briefing** (ritmo 6) — real (`v11-noite.md:64-65`). → mantido 40 como desvio
    explícito, registrado em DECISIONS e "Para o Tony amanhã"; "regra do Tony" tirada da fórmula.
18. **Cues em % da altura mínima** (ritmo 7) — real. → `calc(var(--faixa-ini) + (100% − faixas) × frac)`.
19. **SSIM 0,645, chapter-nav intencional** (ritmo 10b/c, execução B6) — reais. → corrigidos/registrados.
20. **`base.css` com dois agentes em T1** (design 1, execução A1) — real (`:98-104` nas duas faixas). → `base.css` só do
    2a em T1; 3a sem `base.css`; `.veu` removido pelo 3b depois da fase 2.
21. **`.conversa__visto` sobre o peito do pássaro** (design 2) — real (p95 0,74–0,78; `ConversaWhatsApp.astro:111-119`).
    → etiqueta própria obrigatória; ponto de medição.
22. **Alpha 0,22 das nuvens não preserva AA** (design 3) — real (`motor.ts:589` 4,53:1 sem margem). → D10 duplo
    (metade direita no desktop, 0,12 no celular) + 2e.11 superfícies obrigatórias com lista nominal.
23. **Degradê do hero não atinge p95 ≤ 0,18 e `-100vw`** (design 4) — real (`Hero.astro:67,99-102`). → caixa do bloco,
    ≥ 0,62 até a linha mais larga do `.hero__sub`, fallback obrigatório.
24. **`.titulo__linha` inline quebra `y` e emenda as linhas; barras vazias antes das palavras** (design 5, execução M3) —
    real (`Titulo.astro:30,54-56`, `entradas.ts:57-70`, `cenas.ts:80-92`). → filho `span.titulo__faixa`, opacidade da
    faixa junto com as palavras, `line-height ≥ 1,22`; R15.
25. **Yardstick da sombra contraditório** (design 6) — real (`contraste.mjs:119`, `regressao-rodada2.mjs:40`). → portão
    AA continua com `text-shadow: none`; stroke por regra analítica; "anel" abandonado; B1 intocado (resolve também
    execução M1: 3c sem `regressao-rodada2.mjs`).
26. **`.cta-leve` e outros textos sem mecanismo** (design 7) — real. → 2e.11 e pílula padrão do `CtaLeve` (3a).
27. **Espaço de trabalho dos agentes / merges** (design 8, execução M2) — real. → receita de worktrees, ordem de merges,
    commits `3a` e `3c` próprios, 3b parte deles.
28. **Números de contraste e mapa não salvo** (design 9) — real (`--orange-cta` #E85F00 × #041E3E ≈ 4,8:1). → corrigido;
    tabela de luminância no plano e `luminancia.json` na fase 0.
29. **BRAND.md fora da documentação** (design 10) — real (`BRAND.md:28-29`). → fase 4 documenta; `--preto-filme` em
    `tokens.css` lido uma vez.
30. **`.manuscrita` e `cenas.ts:93`** (design 11) — real (`handwrite.ts:26-28,49`). → citado em 2b e 2e.3.
31. **Argon já respondeu** (execução A3) — real (`qa/tarefas/v11-argon.md`). → 1b concluído; valores do Argon na tabela
    de fases, D5 e `transitions`; D1 relaxado para permitir `suave`/`envelope` por camada.
32. **9 seções, não 10** (execução A4) — real (`index.astro:35-47`, `rodape` fora de `main`). → `=== 9`.
33. **1a e 2a grandes demais** (execução M7, M8) — real. → 1c (script de capturas) e 2d (Módulos) separados.
34. **Codex: banca r3 antes da revisão** (execução M10) — real (`fedef1c`, 06:47 UTC). → ordem escrita; prompt em
    `qa/tarefas/v11-codex-prompt.md` (fase 4).
35. **Linhas do motor para 2b** (execução M11) — real. → referência por função.
36. **Pastas vazias, `:28`, `:146`/`:42`, 4400** (execução B2–B5) — reais. → corrigidos.

**Descartado:** nenhum item foi descartado como falso. Duas sugestões não foram adotadas na forma proposta: (a) "manter o
limite `t=0,5` até o usuário rolar para trás de 0,62" (motor M5, alternativa) — deixaria a tela preta mesmo com o quadro
já carregado; escolhida a rampa de 300 ms; (b) "`placeholderNuvensAlpha: 0` em zona com texto" (design 3, alternativa
a) — apagaria as nuvens em todas as zonas placeholder (todas têm texto agora); escolhido metade direita + superfície
obrigatória.
