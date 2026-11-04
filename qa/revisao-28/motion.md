# Revisão independente: implementação x docs/MOTION.md

Revisor: Sonnet 5.5 em contexto novo (não escreveu o código). Nenhum arquivo do projeto foi editado.
Base: `dist/` estava atualizado (nenhum fonte mais novo que `dist/index.html`), então não rebuildei. Preview em `127.0.0.1:4413` (derrubado ao final). `npm run test:pipeline` rodou e passou (29,5 s).
Limite de método: Chromium headless com renderização por software; os números de fps valem como indício, não como prova em "desktop médio".

## Medições

### 1. Primeira carga (load + 2 s, sem interação). Bytes na rede (CDP `encodedDataLength`, com gzip do preview)

| Viewport | Total | Sem os quadros do S1 | Quadros do S1 baixados |
| --- | --- | --- | --- |
| 1440×900 | **5,42 MB (5550 KB), 180 requisições** | 1,03 MB | 145 quadros, 4,39 MB |
| 390×844 | **1,31 MB (1346 KB), 107 requisições** | 0,55 MB | 73 quadros, 0,78 MB |

Antes do evento `load` (sem os quadros do S1): ~481 KB no desktop; ~331 KB no mobile com 4G lenta e CPU 4x.

O que entra, no desktop: quadros S1 4493 KB · `L0.webm` 489 KB · keyframes de fundo de seção `S3-fim` 91 + `S1-fim` 54 + `S4-fim` 53 KB · `L2.webp` 52 KB · máscara `L0-texto.png` 2× 36 KB · `L0.webp` 2× 32 KB · JS do motor 57 KB (+ ~17 KB de efeitos em chunks e `formulario` 7 KB) · 6 fontes woff2 (~130 KB: Allura, Cormorant, JetBrains Mono, Jakarta 300/400/500/600/800) · CSS 26 KB · HTML 11 KB · manifest 1,2 KB.
No mobile é a mesma lista com `L0-m.webm` 159 KB, keyframes 960 e `L0-m.webp`/`L2-m.webp`.

Conclusão: a meta "< 1,5 MB antes de qualquer interação" falha no desktop (5,4 MB) e passa por pouco no mobile (1,31 MB). Ver D1 e D2.

### 2. Movimento reduzido (1440×900 e 390×844; também com rolagem da página inteira no desktop)
**Zero** requisições a `/frames/*` e **zero** a `/video/*.mp4|webm` (nem o manifest). A página fica em `motor-parado`, sem zonas de viagem, só keyframes/pôsteres estáticos (~0,55 MB desktop / 0,38 MB mobile). Sem JavaScript: também zero, com texto completo (6432 caracteres) e fundos estáticos aplicados. CONFORME.

### Outras medições
- LCP: 1,03 s no mobile com 4G lenta e CPU 4x (elemento: `p.hero__sub`); 0,16 s no desktop sem throttle. Meta < 2,5 s: CONFORME.
- Rolagem completa no desktop (1415 quadros, rolagem por roda): mediana 16,7 ms, p95 33,4, p99 50, máx 83 ms; **202 quadros > 17 ms**, 22 > 34 ms, 10 > 50 ms; 5 tarefas longas (56–87 ms). Custo do desenho do motor: mediana 0,10 ms, p99 12,6, máx 20,3 ms; 58 desenhos > 4 ms.
- Hero → S1: nuvem visível por 914 ms (`hidden=false` em 867 ms, `true` em 1781 ms), scroll parado em 455 px durante todo esse tempo. L2 entra/sai: 532–633 ms, sem trava (`lenis.isStopped` falso). Volta ao topo: 975 ms, L0 volta a tocar. Nenhuma nuvem em S9 → LF (LF é placeholder).

## Resultado item a item

Legenda: C = CONFORME · D = DIVERGENTE · R = DESVIO REGISTRADO.

### Conceito, nomes, arquivos, normalização
| Item | Resultado |
| --- | --- |
| Loops + trechos + emendas; ordem L0→S1→S1b→S2→L2→S3→S4→S5..S9→LF; S1b+S2 uma zona só (`data-zona="S1b,S2"`, 217vh) | C. Sufixo S1b e L2 no meio são R (DECISIONS "Estrutura de trechos e loops", "Loop no meio da página") |
| Keyframe = último quadro do trecho (`assets/keyframes/from-video/`), K0/K1 só sem vídeo | C (R "Os vídeos são a verdade") |
| Normalização 1920×1080, 24 fps, sem áudio, qualquer codec, cache em `.cache/normalized` | C (`extract-frames.mjs:84-93`). Ver D12 sobre o `focus` |
| Modo placeholder quando falta arquivo | C |

### `npm run frames`
| Item | Resultado |
| --- | --- |
| Idempotente (hash) | C (teste: 2ª execução 1,2 s, "inalterado") |
| Desktop 24 fps / 1440 / q80; mobile 12 fps / 720 / q70 | C |
| Fusão de emenda SSIM < 0,85 → 3 quadros (S3→S4 0,609, 3 fundidos) | C (R "Fusão na emenda S3 → S4") |
| Loops: crossfade de 1 s, mp4 H.264 faststart + webm VP9, versões `-m` 720 px, pôster webp | C (`:268-335`) |
| Keyframes 1920/960 + PNG 1920×1080 | C. Nomes são `S1-fim-1920.webp`, não `S1-fim.webp`; ver D13 |
| Manifest com theme / tint / focus / cues / seams | C. Formato difere do exemplo do doc (loops em array, `keyframe`/`mp4` por tela, `path`); ver D13 |
| theme por luminância > 0,6 e sobrescrita por `motion.ts` | C (`:150`, `:525`) |

### Layout do scroll
| Item | Resultado |
| --- | --- |
| Canvas fixo `inset:0; z-index:0` atrás de tudo | C (`index.astro:108-120`) |
| Zonas = segundos × 18vh (S1 109vh, S1b+S2 217vh, S3 143vh…) | C. Alturas lidas do manifest em build |
| Texto entra e sai com GSAP (fade + subida, linha a linha, reverse ao voltar) | C (`entradas.ts`) |
| progresso → `Math.round(p*(frames-1))`, `drawImage` cover com focus | C (`motor.ts:382`, `pintor.ts:391`) |
| Lenis + ScrollTrigger lendo o Lenis | C (`motor.ts:266-269`) |
| Seção de módulos fixada durante o S4 | R ("Seção de módulos fixada durante o S4") |

### Carregamento
| Item | Resultado |
| --- | --- |
| Ao abrir só pôster e L0; S1 depois do `load` | **D** (D1: baixa o S1 inteiro logo após o load) |
| S(n+1) começa na metade do S(n) | **D** (D5: começa ao entrar no S(n), e baixa também o anterior) |
| `createImageBitmap` | C na main thread (`frames.ts:178`); o doc diz "em Worker se possível" |
| No máximo 2 trechos decodificados; `bitmap.close()` | R ("Quadros comprimidos na memória": 3 trechos comprimidos, 24/48 decodificados; `new FrameStore(tela,3,24/48)` confere) |
| Quadro mais próximo, nunca tela vazia | C (`frames.ts:55-70`, `continuidade()`) |
| DPR ≤ 1,5 | C (`pintor.ts:380`) |
| Desktop/mobile `< 820 px` | C na carga; D6 (não reavalia no resize) |
| Pausar loops fora da tela | C (`trocarLoop` pausa ao sair; pausa em `document.hidden`) |

### Placeholder (S5–S9, LF)
| Item | Resultado |
| --- | --- |
| S5 parte do `S4-fim`, crossfade com zoom 1.0→1.06 | C (`motor.ts:392-397`) |
| Degradê com as cores de `motion.ts` | **D** (D8): o motor usa 4 pares azuis fixos em `degradeDoCapitulo`, e `motion.placeholderColors` não é lido |
| Nuvens de meio-tom animadas pelo scroll no degradê | **D** (D8): não existem |
| LF sem vídeo: pôster com respiração 1,000↔1,015, ou degradê | C para "sem pôster → degradê"; `posterBreath` é config morta (BAIXO) |

### `prefers-reduced-motion` e sem JS
Sem canvas de scroll, fundos por seção (pôster do loop ou keyframe), loops viram pôster, texto no HTML, zero requisições de vídeo/quadros: C (medido). Efeitos 1, 2, 6, 7, 9 mostram estado final ou nada: C (`signal-rings`/`orange-trail` saem, `handwrite`/`swallow-sketch` chamam `finalizar()`, constelação mostra ✓). Fade simples entre seções: sem implementação dedicada (o fundo muda por seção sem fade); BAIXO, ver D14.

### Transições
| Item | Resultado |
| --- | --- |
| Hero → S1: trava ~0,8 s (`lenis.stop`), nuvem 350 + 450 ms, troca L0 → canvas S1 quadro 1 | C na duração (914 ms) e na ordem. **D** (D3): dispara em `scrollY` = 0,5vh (455 px), não "no primeiro movimento de scroll" |
| Volta ao topo: efeito ao contrário e L0 volta | C (975 ms) |
| L2: entrada/saída com nuvem curta (500 ms = 250+250), sem travar, nos dois sentidos | C (532–633 ms medidos; sem `STOP`) |
| L2 com movimento reduzido: pôster parado | C |
| S9 → LF com nuvem curta, sem travar | C no código (mesmo caminho `aplicarLoop`); **D** (D9): hoje o LF é placeholder, então não há nuvem e a troca é corte seco no canvas |
| Fallback flash (250 ms in / 400 ms out) | C (`transicao.ts:46-49`, só mobile < 820 com ≤ 3 GB ou ≤ 4 núcleos) |

### Efeitos 0 a 10
| # | Efeito | Resultado |
| --- | --- | --- |
| 0 | ROV em camadas + máscara das andorinhas | C. Arquivos: o script gera `L0-birds.png` e `L0-texto.png` (invertida, RGBA) e o código usa o segundo; coerente, mas o doc cita só `L0-birds.png` (D13). rembg u2net, dilatação 12 px, `--quantas 2`: C |
| 1 | Anéis de sinal (2,4 s, raio 38vw, opacidade 0,5→0, pontilhados, só no hero) | C |
| 2 | Rastro laranja do S1 | **D** (D10): usa caminho medido (`trilha-s1.ts`) com cauda de 40 quadros, não `stroke-dashoffset` do caminho inteiro. Segue o quadro realmente desenhado, some ao fim. BAIXO |
| 3 | Nuvens de meio-tom | **D** (D7): `halftone-clouds.ts` (30 fps, para fora da tela) só é usado no rodapé (`[data-meio-tom]` 1 ocorrência). Faltam os "divisores nas bordas das seções"; a transição usa o `Transicao` próprio |
| 4 | Grade 4 colunas + estrelas ✦ 7 px por seção, some no mobile | C (não há linha horizontal desenhada, só as estrelas; BAIXO) |
| 5 | Navegação de capítulos (≥ 1100 px, rótulo mono, clique via Lenis) | C. Escondida abaixo de 1100 px (o doc diz "mobile") |
| 6 | Palavra manuscrita | C com o fallback `clip-path` previsto; `opentype.js` está no `package.json` e não é usado |
| 7 | Croqui técnico, 5 chamadas, desenha com o scroll | C |
| 8 | Cards de vidro com parallax, escala 1,02, um aberto por vez (`<details name="faq">`) | C (velocidades aproximadas por `translate`) |
| 9 | Formulário-constelação, ✓ com movimento reduzido | C |
| 10 | Loop do rodapé + nuvens na base | C como placeholder (R: LF sem vídeo); nuvens de meio-tom na base presentes |
| – | Um arquivo por efeito; reduced-motion; para fora da tela | C (13 arquivos; todos checam `matchMedia`; IntersectionObserver/ScrollTrigger desligam) |
| – | ≤ 4 ms por quadro | **D** (D4): não comprovado. Desenho do motor passou de 4 ms em 58 casos (máx 20,3 ms) e há 5 tarefas longas na rolagem |

### Microinterações
| Item | Resultado |
| --- | --- |
| Botão magnético ≤ 6 px, só mouse, sem reduced-motion | C (`botao-magnetico.ts:5`). O botão do formulário não é `Botao`, então não tem o efeito (BAIXO) |
| Cor 160 ms | C (`--dur-fast`, `Botao.astro:39-42`) |
| Headlines por linha (`data-linha`, stagger 0,09) | C |
| Cards elevação 2 px no hover | C (`CardVidro.astro:31`) |

### `?debug=1`
Painel mostra seção, trecho, quadro, baixados, tela, loop, fps, pior ms e modo: C. O "fps" conta redesenhos (cai a 0 parado; mostrou 51 ao fim da rolagem), não fps do canvas. BAIXO.

### Metas
| Meta | Resultado |
| --- | --- |
| LCP < 2,5 s | C (1,03 s mobile throttled) |
| Nenhum quadro > 16 ms no desktop médio | **D** (D4): 202 de 1415 quadros acima de 17 ms no headless por software. DECISIONS ("Desfoque mais leve") já admite 174 e reduz o escopo; a meta segue não atendida e sem registro de desvio |
| Primeira carga < 1,5 MB | **D** (D1): 5,42 MB desktop / 1,31 MB mobile |

## Divergências

Nenhuma GRAVE.

### ALTO
**D1. Primeira carga estoura a meta no desktop (5,42 MB contra 1,5 MB).**
`src/scripts/engine/linha-do-tempo.ts:255-260` (`prioridade()` devolve `[S1]` no hero) + `src/scripts/engine/frames.ts:104-129` (`baixarTrecho` baixa o trecho inteiro, 6 em paralelo) + `motor.ts:279-284,314`. Logo após o `load` os 145 quadros do S1 (4,39 MB) descem, mesmo sem ninguém rolar. O doc manda começar depois do `load` e também manda ficar < 1,5 MB antes de qualquer interação; as duas regras só valem juntas se o S1 não for baixado inteiro.
Correção: no hero baixar só o necessário para o scrub começar (primeiro, último e 1 a cada 8, ~20 quadros ≈ 0,6 MB) e liberar o resto no primeiro `scroll`/`pointerdown`/`touchstart` ou na ociosidade (`requestIdleCallback` após 3 s). Em `baixarTrecho`, parar depois do passo 8 enquanto `estado.tipo === 'loop'`.

### MÉDIO
**D2. Fundos estáticos de seções fora da tela são baixados na primeira carga (~250 KB desktop, ~100 KB mobile).**
`src/components/ui/Secao.astro:201-214` + `src/pages/index.astro:166-175`. Cada `Secao` carrega seu `--fundo-d` por `background-image` até `motor-pintou`; o navegador busca `S1-fim`, `S3-fim`, `S4-fim` e `L2.webp` na hora, e não só o do hero. Isso também é parte do estouro de D1 no mobile (1,31 MB perto do teto).
Correção: aplicar o `background-image` só quando a seção estiver perto da tela (IntersectionObserver com margem) ou, enquanto `motor-ativo` e sem `motor-pintou`, só na seção do hero; o resto fica para movimento reduzido/sem JS (`<noscript>` ou `:not(.motor-ativo)`).

**D3. A travada e a nuvem do hero começam depois de meia tela de scroll, não "no primeiro movimento".**
`linha-do-tempo.ts:201` (`inicio: topo - vh*0.5`). Medido: o estado muda para `viagem` em `scrollY` = 455 px (0,5vh), e é aí que `aplicarLoop` trava o scroll. Até lá o L0 segue tocando enquanto o hero rola.
Correção: para a zona do S1, `inicio = topo - vh` (ou limiar de poucos px do topo) e deixar a nuvem cobrir logo; ou registrar o desvio no DECISIONS se o meio-tom da tela for intencional.

**D4. Orçamento de quadro não comprovado (≤ 16 ms por quadro; ≤ 4 ms por efeito).**
Rolagem completa: 202/1415 quadros > 17 ms, p99 50 ms, 5 tarefas longas de 56–87 ms; desenho do motor > 4 ms em 58 casos (máx 20,3 ms, provavelmente primeiros quadros após troca/decodificação e `esperarPintura`, `motor.ts:514-525`, que redesenha em laço dentro de `rAF`). O headless por software exagera, mas DECISIONS "Desfoque mais leve" mostra o mesmo padrão (174 quadros) e a meta continua sem desvio registrado.
Correção: medir em Chrome real com GPU (Performance panel) numa máquina média; se persistir, reduzir `backdrop-filter` nos cards durante a viagem, limitar a decodificação concorrente (`CONCORRENCIA_DECODIFICACAO` 3 → 2 durante a rolagem) e registrar a meta real no DECISIONS.

**D5. Pré-carga do trecho seguinte começa cedo demais e também baixa o anterior.**
`linha-do-tempo.ts:253-271`: em `viagem`, `prioridade` devolve `[atual, frente, trás]` desde o primeiro pixel do trecho; o doc manda iniciar o S(n+1) ao passar da metade do S(n). O limite de 3 trechos comprimidos é R, mas o gatilho da metade não está no DECISIONS.
Correção: devolver `frente` só quando `estado.progresso > 0.5` (ou registrar no DECISIONS que a antecipação é intencional).

**D7. Nuvens de meio-tom (efeito 3) não aparecem como divisores nas bordas das seções.**
`grep data-meio-tom` → só `Rodape.astro:44`. O doc pede também divisores suaves nas bordas das seções.
Correção: incluir `<div data-meio-tom data-borda="topo|base">` na base/topo de `Secao` (ou nas seções-chave) com `densidade` baixa.

**D8. Placeholder: faltam as cores de `motion.ts` e as nuvens de meio-tom animadas pelo scroll.**
`motor.ts:441-451` usa 4 pares azuis fixos em código; `motion.placeholderColors` (`motion.ts:85`) nunca é lido; não há nuvens no degradê (S5–S9 e LF). Correção: ler `motion.placeholderColors` no `Pintor.degrade` e desenhar nuvens do `halftone-clouds` (ou um campo de pontos leve no canvas) conforme o progresso.

**D9. S9 → LF sem nuvem de transição enquanto o LF é placeholder.**
`motor.ts:471` (`loopAlvo` só existe para `source === 'video'`): o degradê do S9 vira o degradê do rodapé (`:373`) por corte seco. Quando houver vídeo do LF funciona (caminho curto). Correção: tratar o rodapé como "loop" também no placeholder e rodar `transicao.executar` com a versão curta.

### BAIXO
- **D6.** `tela` (desktop/mobile) é decidida uma vez em `montar()` (`motor.ts:252`); girar o aparelho ou redimensionar cruzando 820 px não troca o conjunto. Reavaliar no `resize` ou documentar.
- **D10.** Rastro (`orange-trail.ts`): caminho medido com cauda (40 quadros), não `stroke-dashoffset`; visual coerente com o pedido. Documentar.
- **D11.** Duplicatas na primeira carga: `L0.webp` e `L0-texto.png` vêm 2× (~68 KB desktop). Causa: `fetch()` do `FrameStore.imagem` e `new Image()` mais o `mask-image` do CSS não compartilham cache com o `<link rel=preload>`/pôster. Usar `crossorigin` igual ou `fetchpriority` único.
- **D12.** Normalização corta sempre pelo centro (`extract-frames.mjs:89`); o doc diz "ou pelo `focus` do capítulo". Hoje todas as entradas são quase 16:9, sem efeito visível.
- **D13.** Divergências de documentação: nomes `S1-fim-1920.webp`/`-960.webp`, manifest com `loops` em array e `mp4/webm/poster/keyframe` por tela, máscara `L0-texto.png` além de `L0-birds.png`; `motion.maxDecodedChapters: 2` e `posterBreath` são configs mortas (`motion.ts:81,83`). Atualizar `MOTION.md` ou limpar a config.
- **D14.** Movimento reduzido: o doc cita "fade simples entre seções"; não há (cada seção traz seu fundo e corta). A grade (efeito 4) não desenha a linha horizontal por seção, só as estrelas. Botão de envio do formulário sem efeito magnético. O `fps` do `?debug=1` conta redesenhos, não quadros do canvas.

## Desvios registrados confirmados no código
Sufixo S1b e zona S1b+S2 · L2 no meio com nuvem curta · fusão de emenda (SSIM 0,609, 3 quadros) · quadros comprimidos (3 trechos, 24/48 decodificados) · seção de módulos fixada no S4 (`.fixa`, `margin-top:-50vh`, `padding-bottom:110vh`, só ≥ 820 px) · desfoque 12/8 px e `.veu` sem blur · fundo de reserva até a primeira pintura (`motor-pintou`/`motor-parado`) · cues S2/S4 · frames gerados no build (`vercel.json`: `npm run frames && npm run build`, cache imutável em `/frames`, `/video`, `/keyframes`). Todos conferem com o código; o foco dos loops (`motion.loopFocus`) é usado de forma coerente por vídeo, canvas, máscara e anéis.
