# STATUS — MÍDIA

Atualizado: 2026-10-24 (rodada 4) · branch `agente/midia`

## Bloqueios / pendências externas
- Codex (imagens): limite de uso do ChatGPT até 07:36. Contagem: 0/45 (3 tentativas sem imagem, registradas em ASSETS.md). Para gerar depois de 07:36: `bash instagram/_studio/gerar-imagens.sh` (15 prompts em ordem de prioridade; 4 em paralelo; copia PNG, gera derivados, recompõe posts com foto e regenera ASSETS.md). Testado com um `codex` falso (fluxo ok, inclusive falha simulada).
- Avaliação visual dos vídeos por agy: PENDENTE. 3 conversas sem análise real (o agy não conseguiu rodar ffprobe nem ler os arquivos: permissão negada no ambiente dele); relatórios genéricos descartados. Detalhes e triagem objetiva em VIDEOS.md.

## Feito (verificado com ffprobe/sharp)
- Marca em código (`instagram/_studio/build-brand.mjs`): logos SVG/PNG claro e escuro (132x40, 1320x400), símbolo SVG + 512, favicon.svg, favicon-32, apple-touch 180, icon-192, icon-512.
- Higgsfield Kling 4.0, texto-para-vídeo, 720p, 5 s: 13 gerações x 2,5 = 37,5 créditos de 60 (saldo 598,76 → 566,26). Brutos em `midia-originais/video/`.
- 04:00 bloqueio do SITE (texto gerado no hero 9:16) RESOLVIDO: F2 tentativa 2 limpa; hero-9x16.mp4 (481.012 B) e poster (23.554 B) refeitos; Reels 1 e 4 refeitos; todos os clipes conferidos sem texto legível.
- Hero: `public/media/video/hero-16x9.mp4` 1280x720 (686.845 B) e `hero-9x16.mp4` 720x1280 (481.012 B), H.264, sem áudio, faststart, loop ping-pong de 10 s; posters WebP do 1º frame nas mesmas dimensões.
- 7 imagens de seção: nenhuma publicada por enquanto (D12, rodada 2). `derivar.mjs` gera os WebP 800x500 e 1600x1000 assim que existir a foto do Codex; até lá o site usa as ilustrações SVG dele.
- 11 OG 1200x630 JPG tipográficas.
- Instagram completo: arrobas.md, bio.md (138 caracteres), perfil-1080.png, 5 destaques 1080x1920, 12 posts (4 carrosséis 1080x1350, 4 únicos 1080x1350, 4 Reels 1080x1920 de 16,5 s com legendas queimadas e áudio silencioso + capa.jpg; cada Reel com 3 clipes, só o F2 t2 repete em 2 Reels), grade-preview.png, legendas-e-hashtags.md, calendario-30-dias.md.
- Ferramentas em `instagram/_studio/` (package.json próprio): build-brand, derivar, assets, compose-og, compose-instagram, compose-reels (REEL_TESTE=1 renderiza com fundo liso para conferir legendas), gerar-imagens.sh.

## Verificação
`bash instagram/_studio/verificar.sh` → Falhas: 0 (caminhos, dimensões, ≤4 MB, sem áudio no hero, Reels 15–30 s, 12 posts).

## Próximos passos
1. Rodar o agy com permissão de ffprobe/ffmpeg e leitura dos vídeos; se reprovar algo, nova tentativa dentro do teto (restam 27,5 créditos; custo atual 2,5 por geração Kling 4.0 720p 5 s).
2. Após 07:36 (orquestrador): `bash instagram/_studio/gerar-imagens.sh` (instala dependências do _studio se faltarem; usa o Chrome do sistema para recompor posts) e commitar `midia-originais/img`, `public/media/img`, `instagram/posts`, `ASSETS.md`.

## Rodada 2 (REVISAO-2 e fix-round2.md)
- N8: VIDEOS.md agora diz 31.902 B para o poster 16:9, o tamanho do arquivo commitado (conferido com `stat`).
- N9: a etapa 2 do P10 (`conteudo.mjs`, slide 3 recomposto) e a legenda (`legendas-e-hashtags.md`) dizem: "Você valida o agente em um teste guiado e em um piloto, antes do aceite."
- D12: os 14 WebP provisórios de `public/media/img/` foram removidos. `derivar.mjs` só publica quando `midia-originais/img/<nome>.png` existe, e apaga qualquer sobra quando a foto não existe. `verificar.sh` marca a seção sem foto como "pend." e trata como ERRO um WebP sem foto de origem. Fluxo depois de 07:36, sem mudança: `bash instagram/_studio/gerar-imagens.sh` gera as fotos, `derivar.mjs` grava os WebP nos caminhos do contrato e o SITE mostra a foto sempre que o arquivo existe.
- Grade: as capas agora alternam 4 layouts. Blocos (P01, com a marca em bloco âmbar; P07, com blocos off-white e âmbar sobre grafite). Citação (P03 em âmbar, P09 em off-white). Número (P06 "22h"; P10 "3", com as etapas). Lista (P04 com marcadores em arco; P12 numerado com os próximos passos). Os 4 Reels mantêm a capa com foto. Nenhuma linha nem coluna repete layout lado a lado, e o arco grande saiu de todas as capas. Os textos continuam os mesmos e verdadeiros, sem preço, cliente ou resultado. Correção encontrada no caminho: a capa do P04 dizia "Quatro coisas", mas o carrossel tem três itens; agora diz "Três coisas".
- Plano de imagens do Codex: caiu de 15 para 11 (sai ig-noite, ig-porta, ig-recepcao-manha e ig-caderno), porque as capas dos layouts número e lista são só tipográficas. Nos layouts blocos e citação, as fotos que restam entram em blocos e faixas (formatos ajustados em `imagens.mjs`). Foram regenerados o ASSETS.md e os prompts.
- Nesta rodada não houve geração no Higgsfield nem chamada ao Codex. Contagem: 0 de 45 imagens e 32,5 de 60 créditos.
- Verificação: `bash instagram/_studio/verificar.sh` deu "Falhas: 0", com 7 "pend." (seções sem foto), 12 posts e Reels de 16,5 s. Abri `grade-preview.png` e os slides P07-1, P10-1, P10-3 e P12-1 para conferir. O perfil, os destaques e os slides que não mudaram saíram idênticos byte a byte (o git não mostra diferença).

## Rodada 3 (logo dos Reels em cenas claras)
- Problema: a marca pequena no topo dos Reels usava só a versão clara (on-dark) direto sobre o vídeo; em frames claros (ex.: P05 por volta de 6 s) quase sumia.
- Correção em `instagram/_studio/compose-reels.mjs`: a marca agora fica sobre um chip grafite liso, `rgba(23,20,15,.78)`, que é o mesmo tom das legendas, com raio de 18 px e cor chapada, sem gradiente. Ela continua em 46 px de altura, na mesma posição. Escolhi o chip em vez de alternar on-light/on-dark por clipe porque os clipes têm tons médios e crossfades em que nenhuma das duas versões fica boa sozinha.
- Re-renderizados os 4 `reel.mp4` (`node compose-reels.mjs`). As 4 `capa.jpg` saíram idênticas byte a byte, porque a marca da capa já fica sobre a faixa grafite a 80% e não mudou.
- Medição: a luminância (Y) dentro do chip, em todos os frames até 13,1 s, ficou no máximo em 34 (P02), 53 (P05), 73 (P08) e 57 (P11), contra cerca de 235 do logo off-white, o que dá contraste de aproximadamente 9:1 ou mais no pior caso. Conferi visualmente uma folha de recortes do canto superior esquerdo nos tempos 1, 3,5, 6, 8,5, 11 e 13 s, mais a capa, dos 4 Reels: a marca está legível em todos.
- `bash instagram/_studio/verificar.sh` → Falhas: 0.
- Nesta rodada não houve Claude in Chrome, Higgsfield nem Codex (o render das camadas usa o puppeteer headless já existente no _studio). Não mexi em `midia-originais/img/` nem em `gerar-imagens.sh`.

## Rodada 4 (loop sereno da página /sobre/)
- Ficha F13 adicionada a `plano-videos.md` antes de gerar: interior à noite, janela alta centralizada com cortina de voal, luz âmbar, sombras grafite quente, câmera fixa, sem texto, telas, pessoas ou logos. Kling 4.0, texto-para-vídeo, 16:9, 720p, 5 s.
- Higgsfield (Claude in Chrome): 2 gerações a 2,5 (orçamento de 3). t1 reprovada por movimento demais para o ping-pong; t2 aprovada. Total do projeto: **37,5 de 60 créditos** (saldo 566,26 → 561,26). Nada clicado sobre cobrança.
- Entregue: `public/media/video/sobre-16x9.mp4` (1280x720, H.264, sem áudio, faststart, ping-pong de 10 s, 642.420 B, SSIM da emenda 0,981) e `public/media/video/sobre-16x9-poster.webp` (1280x720, 1º frame, 13.832 B). Brutos: `midia-originais/video/f13-sobre-t1.mp4` e `f13-sobre-t2.mp4`; master em `midia-originais/video/master/`.
- `verificar.sh` agora também confere o vídeo e o poster de /sobre/ (dimensões, ≤ 2,5 MB, h264, sem áudio, poster ≤ 100 KB).
- Avaliação agy: pendente (igual aos outros vídeos). A conferência de texto, morphing e piscar foi feita pelo agente em frames.
- Nesta rodada não houve Codex.

## Geração Codex (orquestrador, 07:37-07:51)
- `gerar-imagens.sh` rodado pelo orquestrador: 11 de 11 imagens geradas (11/45). Derivados das 7 seções, perfil, destaques, posts com foto e grade refeitos. Créditos Higgsfield: 37,5/60.

## Rodada 5 (Reels: zona segura, quebras de linha, P02/P05, vapor do P11)
- Zona segura do Instagram em `compose-reels.mjs`: legendas ancoradas a 460 px da base (caixa termina em y = 1460, antes era 1520) e marca em chip grafite em `left:64px; top:240px` (antes 50/90, dentro da faixa de interface). Cartão final: marca de y = 150 para 240. Capas: marca em 260, título em 370 e "Reel" em 640, o que deixa tudo dentro do recorte 3:4 da grade (240 px cortados em cima). Antes a marca da capa ficava fora desse recorte.
- Quebras de linha: legendas com `text-wrap: balance`. Antes de renderizar, `conferir()` mede cada legenda no Chrome (com as fontes da marca carregadas) e para o render se a caixa sair da zona (topo 220, base 1500, laterais 60) ou se a última linha tiver uma palavra só. Resultado nos 4 Reels: nenhuma linha órfã. P08 agora quebra como "O agente de IA / responde na hora." (4+3). Caixas entre y 1190 e 1460.
- Texto: a frase "perguntando um horário" estava no Reel P02 ("A luz acesa"), não no P05. Ela passou a "Um cliente manda mensagem perguntando sobre o horário de atendimento.", em 3 linhas (4+3+3). `legendas-e-hashtags.md` não tinha a frase, então não mudou.
- P11: saiu o F11 (vapor artificial). Clipes agora: F12 fachada de manhã, F6 reunião com caderno (no trecho de Diagnóstico e Implantação) e F2 t2. A capa vem do F6 (novo campo `capa` em `conteudo.mjs`). Nada foi gerado. O F6 também aparece no P05, então agora repetem em 2 Reels o F2 t2 e o F6. A duração continua 16,5 s.
- Re-renderizados os 4 `reel.mp4` e as 4 `capa.jpg` (todos mudaram por causa da zona segura) e a `grade-preview.png`, porque as capas mudaram. O `compose-instagram.mjs` não alterou nenhum outro arquivo (conferido com `git status`).
- Conferência: ffprobe dos 4 Reels deu h264 1080x1920 e 16,5 s. Montei folhas de quadros (n = 48, 132, 216, 288 e 372, mais a capa) com a zona segura desenhada e olhei todas: legendas e marca dentro da zona e legíveis. No P11 não há vapor. Também olhei a grade. `bash instagram/_studio/verificar.sh` deu Falhas: 0.
- Nesta rodada não houve Chrome, Higgsfield nem Codex. Contagens sem mudança: 11/45 imagens e 37,5/60 créditos.

## Motion design (Reels em motion, 2026-10-24)
- Entregue ao lado dos originais, que não foram alterados (`reel.mp4` e `capa.jpg` continuam iguais no git): `instagram/posts/<pasta do reel>/reel-motion.mp4` e `capa-motion.jpg`.

  | Reel | Duração | Tamanho |
  |---|---|---|
  | P02 | 18,96 s | 4.562.620 B |
  | P05 | 20,08 s | 3.747.846 B |
  | P08 | 16,67 s | 5.074.073 B |
  | P11 | 19,42 s | 4.245.893 B |

  Todos em 1080x1920, H.264 High, yuv420p, BT.709, 24 fps, CRF 19, com faststart e uma faixa AAC estéreo silenciosa de 48 kHz. Não há música, e a faixa existe porque o Instagram recusa alguns arquivos sem áudio.
- Técnica: `instagram/_studio/compose-reels-motion.mjs`, `motion/cena.js` e `motion/roteiros.mjs` (o README do _studio explica como rodar). Cada quadro é desenhado em HTML/JS como função de t no Chrome headless, com o puppeteer-core já existente e um perfil temporário. O PNG de cada quadro vai direto para o stdin do ffmpeg. Não usei GSAP nem Remotion. Escolhi 24 fps porque é a cadência nativa dos clipes Kling: cada quadro de clipe vira um quadro de saída. A 30 fps seria preciso repetir quadros, o que causa judder.
- Linguagem visual:
  - Vinheta de cerca de 1 s. O contorno do arco se desenha, o âmbar sobe dentro dele e as letras R, O e V sobem por máscara.
  - No P02 e no P08, o arco do símbolo cresce e vira a porta do 1º clipe.
  - No P05 e no P11, há um cartão de título em Fraunces sobre grafite, com o logo indo para o canto, e uma porta em arco abre do centro.
  - Entre os clipes, as transições alternam painel grafite com filete âmbar e porta em arco com borda âmbar.
  - Push-in de 1,00 a 1,05 nos clipes.
  - Texto: uma ideia por cena, linhas reveladas por máscara (expoOut de 0,65 s) sobre um chip grafite liso de 86%.
  - Cartão final: o logo acende de novo, com "Agende um diagnóstico pelo WhatsApp" e (34) 99997-3777 em âmbar sobre grafite.
  - Tudo em cor chapada.
- Roteiros: o texto é o mesmo dos Reels originais, reorganizado em uma ideia por clipe.

  | Reel | Abertura | Clipes |
  |---|---|---|
  | P02 | direto do logo | f7, f4, f3, f2 t2 (4 clipes) |
  | P05 | cartão de título | f4, f8, f6 |
  | P08 | direto do logo | f5, f10, f9 |
  | P11 | cartão de título | f6, f10, f12 |

  - Clipes repetidos entre Reels: f4 (P02 e P05), f6 (P05 e P11) e f10 (P08 e P11).
  - Mudanças só de forma: no P11, "Diagnóstico: entendemos…" virou rótulo "Etapa 1", título "Diagnóstico." e apoio "Entendemos o seu atendimento hoje.", e o mesmo vale para as etapas 2 e 3. No P05, os três itens ganharam os rótulos "1 de 3", "2 de 3" e "3 de 3".
  - O F11 (vapor) não foi usado. Nenhum clipe novo foi gerado.
- Capas: janela em arco com borda âmbar mostrando um quadro do vídeo, com logo, "Reel" e título. Tudo fica entre y 300 e 1560, então a capa funciona no recorte 3:4 da grade.
- Conferências antes de cada render, que param o render se falharem:
  - Zona segura (220 no topo, 420 na base, 60 nas laterais).
  - Nenhuma palavra sozinha na última linha, com palavras curtas presas à seguinte.
  - Nenhuma linha passa da máscara.
  - Fontes da marca carregadas.
  - Nenhum clipe usado por mais de 5 s.
  - Leitura de no máximo 20 caracteres por segundo (o maior valor é 18,4, no P02).
  - Duração entre 15 e 30 s.
- O que conferi depois do render:
  - Olhei as folhas de contato dos 4 Reels, com um quadro a cada 0,5 s e a zona segura desenhada.
  - Vi recortes em resolução cheia dos chips, do cartão de título, do cartão final e das 4 capas no recorte 3:4.
  - Vi faixas de quadros consecutivos nas transições painel, porta, porta-logo e título→porta.
  - Rodei o `freezedetect`: só aparecem congelamentos nos primeiros 0,5 s da vinheta (o contorno desenhado muda pouca área do quadro), na pausa do cartão de título e na pausa final. Nos trechos de clipe não há quadro parado.
  - `bash instagram/_studio/verificar.sh` → Falhas: 0. O script agora confere também os 4 `reel-motion.mp4` (dimensão, 15 a 30 s, até 15 MB, h264 High yuv420p 24 fps, AAC estéreo e moov antes de mdat) e as 4 `capa-motion.jpg`.
- `legendas-e-hashtags.md` e `calendario-30-dias.md` agora indicam publicar `reel-motion.mp4` com `capa-motion.jpg`, a versão recomendada. A `grade-preview.png` não mudou e continua mostrando as capas originais.
- Pendências:
  - A avaliação visual pelo agy continua pendente, como nas rodadas anteriores.
  - Não houve Claude in Chrome, Higgsfield nem Codex. As contagens continuam em 11/45 imagens e 37,5/60 créditos.

## Motion design — rodada 2 (revisão `instagram/_studio/revisao-motion-1.md`, veredito "PRECISA DE AJUSTE")
Os 4 `reel-motion.mp4` foram renderizados de novo. Das capas, só a do P08 mudou, porque o clipe dela saiu do Reel. Os `reel.mp4` e `capa.jpg` originais não foram tocados. Nada foi gerado: não usei Chrome, Higgsfield nem Codex, só clipes que já existiam.

| Reel | Duração | Tamanho | 1º item na tela |
|---|---|---|---|
| P02 | 19,04 s | 4.542.659 B | 1,50 s |
| P05 | 18,13 s (antes 20,08) | 3.838.694 B | 2,25 s (antes 5,00) |
| P08 | 16,75 s | 3.974.122 B | 1,50 s |
| P11 | 18,46 s (antes 19,42) | 4.381.565 B | 2,25 s (antes 4,13) |

| Ponto da revisão | Correção |
|---|---|
| P05/P11: rótulos "1 de 3" e "Etapa N" pequenos e com pouco contraste | O rótulo (`.k`, a mesma classe nos 4 Reels) passou de 26 px/600 para 38 px/700 em Instrument Sans, caixa alta, âmbar sobre o chip grafite. O chip foi de 86% para 90% de opacidade. Pior caso teórico (chip sobre branco puro): 5,5:1. Medido no vídeo final, no meio da leitura, com a cor do texto contra o pixel mais claro do chip ao lado: P05 7,01, 5,78 e 5,90:1; P11 5,93, 5,93 e 5,87:1. O render para se der menos de 4,5:1 |
| P11: "Acompanhamento." justo no chip | A folga lateral do chip foi de 42 para 56 px (folga total 38/56/42). Nova conferência automática: folga ≥ 32 px entre a tinta do texto e a borda, nos 4 lados, em todos os chips. Menor folga nos 4 Reels: 36 px (base de "Quem responde?", P02). No "Acompanhamento.", a menor folga lateral é de 56 px |
| P05/P11: abertura longa (1º item aos ~4–5 s) | O cartão de título saiu. A pergunta/título entra no topo aos 0,5 s, durante a vinheta. A porta do logo abre aos 1,75 s, como nos outros Reels, e o 1º item entra aos 2,25 s. A pergunta fica como cabeçalho do 1º clipe e sai junto com o 1º item. Leitura: cabeçalho + 1º item juntos dão 18,8 car/s no P05 e 13,8 no P11; o pico dos 4 Reels é 18,8 (limite 20). O rótulo agora conta na velocidade |
| P08: sala de showroom (f9) aos ~9–12 s pouco ligada a site + agente | Troquei pelo f4 (mãos conversando no celular). Agora a sequência vai do site no notebook (f5, f10) à conversa no celular, sem repetir clipe dentro do P08. A capa saiu do f9 e passou para o f5 aos 2,0 s (notebook e café), sem texto legível na tela (conferido em recorte). O f4 agora aparece no P02, no P05 e no P08 |
| P02 ~8 s: resíduo apagado do texto anterior sobre o telefone | Confirmado em quadros seguidos: o texto saía 0,1 s depois de a porta começar e apagava junto com o chip, então ficava meio apagado, sem chip, por ~0,4 s. Agora a saída começa 0,05 s antes da transição, as linhas somem em 0,2 s e o chip só apaga depois (de 0,12 a 0,37 s). Nos quadros de 7,92 a 8,38 s, o texto some por completo aos 8,21 s (0,17 s depois do início da porta) e o chip aos 8,25 s. O mesmo vale para todas as transições dos 4 Reels |
| P05 ~1 s: linha de baixo do título cortada pela máscara | Era a entrada em andamento, e o cartão de título não existe mais. Nos quadros seguidos do novo cabeçalho (0,50 a 1,29 s), a 2ª linha ("faz no seu WhatsApp?", com o p descendo) fica inteira aos 0,71 s, ou seja, 0,21 s depois de começar a entrar. Nova conferência automática: a tinta assentada de cada linha (acentos e descendentes, pelas métricas reais da fonte) cabe inteira na máscara |

- Conferido depois do render:
  - Folhas de contato dos 4 Reels a cada 0,5 s, com a zona segura desenhada.
  - Quadros seguidos (24 fps) em P02 7,92–8,38 s, P05 0,50–1,29 s (cabeçalho) e P05 2,25–3,04 s (1º item).
  - Conferências embutidas sem erro: zona segura, palavra órfã, linha na máscara, tinta na máscara, folga ≥ 32 px, leitura ≤ 20 car/s, clipe ≤ 5 s, duração entre 15 e 30 s, fontes e contraste ≥ 4,5:1.
  - `freezedetect`: congelamentos só na vinheta (0–0,42 s), na pausa do logo com a pergunta (P05 1,13–1,79 s; P11 1,00–1,75 s) e no cartão final. Nenhum nos clipes.
  - ffprobe: 1080x1920, h264 High, yuv420p, 24 fps, AAC LC estéreo.
  - `bash instagram/_studio/verificar.sh` → Falhas: 0.
- Pipeline:
  - `compose-reels-motion.mjs` ganhou a opção `--quadros=t1,t2` (PNGs avulsos, sem codificar), a medição de contraste e a linha "1º item em".
  - `motion/cena.js` ganhou o cabeçalho (`topo`), as conferências de tinta e de folga e a nova saída do texto.
  - O README do `_studio` foi atualizado.
  - A Instrument Sans 700 (OFL, do `@fontsource` já instalado) entra só na página do motion.
- Também atualizados: as durações em `legendas-e-hashtags.md` e a nota do F9 em `VIDEOS.md`.
- Continua pendente: a avaliação visual pelo agy. As contagens seguem em 11/45 imagens e 37,5/60 créditos.
