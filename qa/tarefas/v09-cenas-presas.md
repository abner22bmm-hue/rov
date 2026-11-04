# v09 — Cenas presas: loop no fundo, palavras animadas pelo scroll

Status: PLANO v1 (orquestrador). Revisão: Gemini 4 Argon. Aplicação: Codex GPT 6.1 Sol.

## 1. Pedido do Tony (04/11/2026)

> "tem vezes que o fundo fica estático, mesmo com a pessoa rolando a página [...] ao invés do fundo ficar parado,
> o site mantenha o vídeo do pássaro se coçando em loop, enquanto uma animação de palavras acontece. [...] o vídeo
> NÃO é controlado por scroll, ele toca em loop sem som, mas fica travado na tela enquanto o usuário rola para baixo,
> e o que muda são as palavras e elementos da seção, numa animação de GSAP."

Já feito antes deste plano (commit `hero: fica preso na tela...`): o hero fica preso (`.prende`, sticky) enquanto o S1
anda com o scroll, igual ao pear.no; o texto do hero some ligado ao scroll (`effects/hero-preso.ts`).
Em paralelo (outro agente, antes do Codex): scrub mais lento e suave (`motion.travelVhPerSecond` maior, lerp de
progresso e mistura de quadros no motor). **As alturas das zonas vão mudar; não dependa de números fixos em vh.**

## 2. Diagnóstico (medido, 1440×900, scroll em passos de 20 px)

Estado do motor por faixa de rolagem (`window.rovMotor.estado()`), em telas:

| Faixa | Estado | Telas (desktop) | Telas (390×844) |
| --- | --- | --- | --- |
| hero | loop L0 | — | — |
| S1 (hero preso) | viagem | 1,00 | 1,00 |
| transicao ("mergulho", seção vazia) | **parado, sem loop** | 1,49 | 1,49 |
| S1b + S2 | viagem | 1,91 | 1,92 |
| problema | parado **com L2** | 1,00 | 1,14 |
| S3 | viagem | 1,51 | 1,54 |
| rov-faz | **parado, sem loop** | 1,67 | 3,67 |
| S4 | viagem | 1,40 | 1,40 |
| modulos (já `.fixa` no desktop) | **parado, sem loop** | 1,09 | 0 |
| S5..S9 (placeholder) | viagem | 1,44 cada | 1,42 cada |
| como-funciona / solucoes / por-que / pra-quem / contato | **parado, sem loop** | 1,29 / 1,02 / 2,42 / 2,22 / 1,09 | 1,99 / 1,56 / 4,29 / 2,65 / 1,26 |
| rodapé | loop LF (placeholder) | 0,49 | 0,52 |

≈ 12 telas no desktop (≈ 19 no celular) com o fundo congelado num quadro. É isso que o Tony vê como "fundo estático".

Loops que existem: `L0` (hero, 3 andorinhas), `L2` (andorinha no fio **se coçando**, é o vídeo que o Tony pediu),
`LF` (placeholder). S5–S9 são placeholder (degradê), ainda sem vídeo.

## 3. Proposta

### 3.1 Regra geral
**Nenhuma faixa de rolagem com fundo congelado.** O fundo está sempre em um de dois modos:
- **viagem**: trecho controlado pelo scroll (como hoje);
- **cena**: um loop de vídeo tocando sozinho (mudo, `playsinline`, sem scroll), e o que o scroll controla é o conteúdo
  da seção (palavras, cards, itens) numa linha do tempo GSAP com `scrub`.

O fundo já é um canvas `position: fixed` (`.palco`), então "o vídeo fica travado na tela" é automático. O trabalho é
(a) fazer o estado `parado` sempre ter um loop e (b) prender/sequenciar o conteúdo da seção.

### 3.2 Loop em toda seção parada (motor)
- Novo mapa em `src/config/motion.ts`: `loopPorSecao: Partial<Record<SectionId, 'L0' | 'L2' | 'LF'>>`. Padrão pedido
  pelo Tony: **`L2` em todas as seções que hoje param sem loop** (rov-faz, modulos, como-funciona, solucoes, por-que,
  pra-quem, contato). `problema` continua com `L2` (é o dono original). Quando chegarem loops novos (L3…), basta
  trocar o mapa.
- `LinhaDoTempo.loop(secao)` e `loopDaSecao()` em `motor.ts` passam a consultar o manifest (loop cuja `section` é a
  seção) **e depois** `motion.loopPorSecao`. Nada muda no manifest nem em `scripts/extract-frames.mjs`.
- A entrada e a saída do loop já são escondidas pela dissolução em meio-tom (`pintor.dissolver`, banda no fim da
  viagem que chega e no começo da que sai). Continuidade: o L2 é a andorinha no fio; depois do S3/S4 (voo sobre o
  campo) a imagem muda de cena. A dissolução em pontos é o "corte" assumido. **Revisor: avaliar se isso fica bom ou
  se é melhor uma alternativa (ver 5).**
- Tema do texto (`light-on-dark`/`dark-on-light`) na cena = tema do loop (`L2.theme`), como já acontece em problema.
- Só um `<video>` toca por vez; o L2 é o mesmo elemento reaproveitado (sem baixar de novo).

### 3.3 Reorganização do começo
- A seção `transicao` ("mergulho") é vazia (só respiro, 60svh) e é 1,49 tela de fundo congelado. Proposta: tirar a
  parada. `S1.section = null` em `chapters`, assim S1 + S1b + S2 viram **uma zona só** que chega em `problema`. O
  hero continua preso durante essa zona inteira (a câmera fica no hero; a andorinha mergulha nas nuvens e desce até o
  fio), e o texto do hero some no trecho do S1 (`hero-preso.ts` passa a usar a fração do S1 dentro da zona = peso do
  S1, não a zona inteira).
- Remover o item `{ secao: 'transicao', id: 'mergulho' }` de `ordem` em `index.astro`. Conferir `ChapterNav`,
  `SectionId`, `fundoEstatico`, keyframes e `docs/SPEC.md` (a transição não é uma das 10 seções numeradas; se for,
  manter só o id como âncora sem altura).
- Atenção: `npm run frames` NÃO deve ser necessário (a seção do trecho só muda o agrupamento das zonas em
  `lib/filme.ts`; o keyframe do S1 continua existindo). Se o pipeline exigir `section` não nulo no S1, registrar e
  manter `transicao` com altura mínima.

### 3.4 Cena presa (conteúdo)
Componente/estrutura comum: `<div class="cena" data-cena="problema">` envolvendo a seção, com `--passos` (número de
passos da linha do tempo). No desktop (≥ 820 px) e quando o conteúdo cabe em 100svh:
- `.cena` tem altura `100svh + passos × 45svh` (no fluxo, NÃO padding: sticky só segura dentro da área de conteúdo);
- `.cena__palco` é `position: sticky; top: 0; height: 100svh` e contém a seção;
- `effects/cenas.ts` (novo, registrado em `effects/index.ts`) cria uma `gsap.timeline` por cena com
  `ScrollTrigger({ trigger: .cena, start: 'top top', end: 'bottom bottom', scrub: 0.6 })`.

Animação de palavras: `SplitText` (incluso no GSAP 3.13+, gratuito; o projeto usa gsap 3.15.1) em palavras, com
`aria` preservado (o SplitText já põe `aria-label` no pai e `aria-hidden` nos pedaços; conferir). Efeito padrão:
"leitura guiada" — palavras começam em `opacity: 0.18` e acendem em sequência conforme o scroll; o destaque laranja
acende por último com leve `y`. Cards/itens entram um por passo (opacity + y 24px → 0), o anterior fica em 0,55 para
o foco ir para o atual.

Roteiro por seção (passos aproximados):
1. **problema** (L2, a mais importante): passo 1 o título "Seu cliente chamou às 21h47." acende palavra a palavra;
   passo 2 a bolha "Oi, vocês têm horário amanhã?" aparece com a hora; passo 3 "Ninguém respondeu." acende em laranja e
   o "visto há 14 h" aparece; passos 4–6 uma dor por passo.
2. **rov-faz**: passo 1 título; passo 2 texto; passos 3–8 a conversa avança uma mensagem por passo (cliente/agente);
   passos 9–12 as 4 funções. No celular a conversa é a parte presa; as funções rolam normalmente.
3. **modulos**: já é `.fixa` sincronizada com S4 (cues por quadro). **Não mexer na lógica de cues**; só garantir que
   depois do S4 o fundo vira o loop (3.2).
4. **como-funciona**: título com "medida" manuscrito (efeito `handwrite` existente) e as 5 etapas uma por passo,
   ligadas ao croqui (`swallow-sketch` existente já usa ScrollTrigger: integrar, não duplicar).
5. **solucoes**: título acende; os 3 cards entram um por passo; a nota "valores definidos no diagnóstico" no fim.
6. **por-que**: título; 4 diferenciais um por passo; a tabela rola normal (não prender tabela).
7. **pra-quem**: "Falamos não / mais do que sim." acende; lista "é pra você" e "não é" alternando item a item.
8. **contato**: só o título acende; o formulário NUNCA fica preso nem com opacidade reduzida (usabilidade).

Quando o conteúdo NÃO cabe em 100svh (celular na maioria das seções; desktop em por-que/pra-quem): não prender a
seção inteira. Prender só o bloco de abertura (rótulo + título) com a animação de palavras e deixar o resto rolar
normal, com entradas `scrub` simples. O fundo continua vivo porque o loop toca (3.2) — é o que resolve a queixa.

### 3.5 Regras que continuam valendo
- Todo texto vem de `src/content/copy.ts`; nada de texto novo, nada em vídeo. Sem números/depoimentos inventados.
- `prefers-reduced-motion`: nada preso, nada dividido em palavras, tudo visível, loops mostram o pôster parado
  (caminho atual do motor sem `motor-ativo`).
- Sem JS: `html` sem `motor-ativo` → seções em fluxo normal, todo texto visível (`.cena` só ganha altura e sticky sob
  `html.motor-ativo`).
- Contraste AA do texto sobre o L2 (tema do loop) e foco visível; elementos com `opacity` baixa não podem receber foco
  (`autoAlpha`/`inert` enquanto escondidos; nunca esconder o formulário nem CTAs depois de revelados).
- Âncoras do header/ChapterNav: ao pular para uma seção presa, o conteúdo deve aparecer inteiro (pular para o FIM da
  linha do tempo da cena ou `progress(1)` ao navegar por âncora; ver `navegandoPorAncora` em motor.ts e `entradas.ts`).
- `entradas.ts` já anima `[data-entra]` com ScrollTrigger: dentro de uma `.cena`, a cena manda; não animar o mesmo
  elemento em dois lugares.
- Performance: uma timeline por cena, `will-change` só durante a cena, sem blur novo. Meta Lighthouse mobile ≥ 85.

## 4. Arquivos (aplicação pelo Codex)
Pode criar/editar: `src/pages/index.astro`, `src/components/sections/*.astro`, `src/components/ui/Secao.astro` (se
precisar de um slot/atributo), `src/scripts/effects/cenas.ts` (novo), `src/scripts/effects/index.ts`,
`src/scripts/effects/hero-preso.ts`, `src/scripts/effects/entradas.ts` (só para excluir elementos dentro de `.cena`),
`src/config/motion.ts` (`loopPorSecao`, `chapters` S1), `src/lib/filme.ts`, `src/scripts/engine/linha-do-tempo.ts`
e `src/scripts/engine/motor.ts` (SÓ a resolução do loop por seção), `src/styles/*.css`, `DECISIONS.md`,
`docs/MOTION.md` (documentar o modo "cena").
Não pode: `scripts/`, `public/frames/`, `assets/`, `referencias/`, `copy.ts` (sem texto novo), `site.ts`.

## 5. Perguntas para o revisor
1. L2 (no fio) depois do voo do S3/S4 quebra a narrativa? Alternativas: (a) L2 em todas, como o Tony pediu;
   (b) L2 só onde a andorinha está "pousada" e, nas outras, segurar o quadro final com movimento sutil (Ken Burns lento
   no canvas + nuvens de meio-tom) até chegarem loops próprios; (c) congelar nunca: as zonas de viagem passam a
   cobrir a seção inteira (o vídeo anda devagar enquanto o conteúdo é lido). Recomende uma, considerando o pedido
   explícito do Tony.
2. 45svh por passo é um bom ritmo? Usar `snap` por passo?
3. Riscos com Lenis + sticky + ScrollTrigger + o motor (que mede zonas por `getBoundingClientRect` no `medir()`):
   alguma ordem de `refresh` a garantir?
4. O que falta neste plano para ficar no nível do pear.no (sem copiar nada dele)?
