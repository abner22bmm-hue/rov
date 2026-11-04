# VIDEOS — gerações no Higgsfield

Ferramenta: higgsfield.ai/ai/video?model=kling4_0 via Claude in Chrome (conta do usuário já logada). Modelo: Kling 4.0 (sem substituição). Modo: texto-para-vídeo (aba References vazia, sem quadros). Configuração de todas: 720p, 5 s.
Custo na tela: botão "Generate 13.75 2.5" (13,75 riscado, 2,5 cobrado). Cobrança conferida pelo extrato de créditos (ferramenta `transactions` do conector Higgsfield, só leitura): -2,5 por geração.
Teto: 60 créditos. Saldo inicial: 598,76.

| # | Ficha | Proporção | Prompt (resumo; texto completo em plano-videos.md) | Custo | Saldo antes → depois | Arquivo bruto | Veredito |
|---|---|---|---|---|---|---|---|
| 1 | F1 hero-16x9, tentativa 1 | 16:9 | prompt F1 completo | 2,5 | 598,76 → 596,26 | midia-originais/video/f1-hero-16x9-t1.mp4 (hf_20261024_060457) | usado no hero; avaliação visual agy pendente |
| 2 | F2 hero-9x16, tentativa 1 | 9:16 | prompt F2 completo | 2,5 | 596,26 → 593,76 | midia-originais/video/f2-hero-9x16-t1.mp4 (hf_20261024_060559) | REPROVADO: texto ilegível gerado pelo modelo no canto superior esquerdo ("Suivkm", letreiro "Cur Onits"), achado na revisão do SITE. Remoção por `delogo` testada sem custo: deixou mancha retangular visível, descartada |
| 3 | F4 atendimento | 9:16 | mãos digitando no celular, luz âmbar | 2,5 | 593,76 → 591,26 | midia-originais/video/f4-atendimento-t1.mp4 (hf_20261024_060722) | material de Reel; avaliação agy pendente |
| 4 | F3 luz acesa | 9:16 | balcão de recepção, celular acende | 2,5 | 591,26 → 588,76 | midia-originais/video/f3-luz-acesa-t1.mp4 (hf_20261024_060738) | material de Reel; avaliação agy pendente |
| 5 | F5 site | 9:16 | estúdio de manhã, notebook, café | 2,5 | 588,76 → 586,26 | midia-originais/video/f5-site-t1.mp4 (hf_20261024_060810) | material de Reel; avaliação agy pendente |
| 6 | F6 processo | 9:16 | sala de reunião, mãos e caderno | 2,5 | 586,26 → 583,76 | midia-originais/video/f6-processo-t1.mp4 (hf_20261024_060825) | material de Reel; avaliação agy pendente |
| 7 | F7 porta acesa | 9:16 | porta de vidro entreaberta ao anoitecer, luz na calçada | 2,5 | 583,76 → 581,26 | midia-originais/video/f7-porta-acesa-t1.mp4 (hf_20261024_065357) | Reel 1; sem texto visível na conferência; fachada com leve tom azulado |
| 8 | F9 showroom | 9:16 | showroom à noite, abajures, avanço lento | 2,5 | 581,26 → 578,76 | midia-originais/video/f9-showroom-t1.mp4 (hf_20261024_065523) | Reel 3 (reel.mp4 original); sem texto visível. Fora do reel-motion do P08 desde a rodada 2 de motion (trocado por F4, mais ligado a site + agente) |
| 9 | F8 agenda | 9:16 | agenda de papel, sombras de folhas | 2,5 | 578,76 → 576,26 | midia-originais/video/f8-agenda-t1.mp4 (hf_20261024_065554) | Reel 2; sem texto visível |
| 10 | F10 notebook | 9:16 | mãos no touchpad, estúdio claro | 2,5 | 576,26 → 573,76 | midia-originais/video/f10-notebook-t1.mp4 (hf_20261024_065632) | Reel 3; tela com interface desfocada, sem texto legível |
| 11 | F11 café na reunião | 9:16 | duas xícaras com vapor, caderno | 2,5 | 573,76 → 571,26 | midia-originais/video/f11-cafe-reuniao-t1.mp4 (hf_20261024_065658) | sem texto visível; retirado do Reel 4 (P11) na rodada 5: vapor com curvas artificiais; fora de uso |
| 12 | F12 fachada de manhã | 9:16 | fachada de clínica de manhã | 2,5 | 571,26 → 568,76 | midia-originais/video/f12-fachada-manha-t1.mp4 (hf_20261024_065722) | Reel 4; sem texto visível |
| 13 | F2 hero-9x16, tentativa 2 | 9:16 | prompt F2 com UMA mudança: "O terço superior do quadro é uma parede lisa e escura, sem placas, sem letreiros e sem nenhuma letra" | 2,5 | 568,76 → 566,26 | midia-originais/video/f2-hero-9x16-t2.mp4 (hf_20261024_070153) | APROVADO na triagem: parede superior lisa, sem texto (conferido em 1º e último frame); SSIM 1º x último 0,951; 0 cortes; terço superior luma 34/255; maior salto de luma 0,034. Usado no hero mobile e nos Reels 1 e 4 |
| 14 | F13 sobre-16x9, tentativa 1 | 16:9 | prompt F13 completo (plano-videos.md) | 2,5 | 566,26 → 563,76 | midia-originais/video/f13-sobre-t1.mp4 (hf_20261024_094327) | REPROVADO para o loop (sem texto, sem deformação, sem piscar: maior salto de luma 0,13): a cortina se abre e ainda se move no último frame (YDIF 0,44, igual à média), então o ping-pong daria um "quique" visível na virada; movimento acima de "muito devagar" |
| 15 | F13 sobre-16x9, tentativa 2 | 16:9 | prompt F13 com UMA mudança: "cortina ... quase parada, que apenas ondula de leve, muito devagar, sem se abrir" | 2,5 | 563,76 → 561,26 | midia-originais/video/f13-sobre-t2.mp4 (hf_20261024_094802) | APROVADO: sem texto, letras, telas, pessoas ou logos (folha de 8 frames + recortes centrais em resolução nativa dos frames 0, 60, 100, 120); janela e maçaneta estáveis, sem morphing; maior salto de luma 0,035 (sem piscar); SSIM 1º x último 0,896; 0 cortes; movimento médio YDIF 0,15 (0,11–0,20 no fim, virada suave). Usado em sobre-16x9.mp4 |

Total gasto: **37,5 créditos de 60** (saldo 598,76 → 561,26). Todas as 15 gerações cobradas a 2,5 cada (extrato `transactions`, conferido após cada clique). Rodada 4 (F13, página /sobre/): 2 gerações de no máximo 3 permitidas, 5 de 7,5 créditos; custo lido na tela antes de cada clique (botão "Generate 13.75 2.5", Kling 4.0, 5s, 16:9, 720p) e saldo lido antes e depois pela ferramenta `balance`/`transactions` (só leitura).

Observações: (1) uma tentativa de clique em "Generate" para F3 (06:06) não disparou geração (o botão mudou de posição); nenhuma cobrança registrada. (2) Às 06:54 UTC um clique para F8 também não disparou (botão momentaneamente desativado); F8 foi reenviado depois e cobrado uma única vez. Prompts de F3–F12 enviados exatamente como em plano-videos.md (F3 com prefixo "Loop sereno.").

## Triagem objetiva (encoding.md §3–4, logs de texto, sem inspeção de frames pelo agente)

Todas as fontes: H.264 + AAC, 24 fps, 121 frames, 5,04 s; o áudio é descartado.

| Fonte | SSIM 1º x último frame | Cortes (scdet ≥10) | Observação |
|---|---:|---:|---|
| f1-hero-16x9-t1 | 0,912 | 0 | terço esquerdo: luma média 28/255 (escuro, bom para texto off-white); luz estável (maior salto de luma entre frames 0,06) |
| f2-hero-9x16-t1 | 0,952 | 0 | terço superior: luma média 32/255 |
| f3-luz-acesa-t1 | 0,878 | 0 | |
| f4-atendimento-t1 | 0,928 | 0 | |
| f5-site-t1 | 0,733 | 0 | deriva de câmera (esperado) |
| f6-processo-t1 | 0,947 | 0 | |

## Pós-processo do hero (loop sereno de 10 s)

- Ping-pong: frames 0→120 seguidos de 119→1 (240 frames, 10,0 s), sem duplicar as pontas. Masters: `midia-originais/video/master/hero-*-pingpong-master.mp4` (CRF 14).
- Entrega: `public/media/video/hero-16x9.mp4` 1280x720, H.264 CRF 22, GOP 96, 24 fps, sem áudio, faststart, 686.845 B; `hero-9x16.mp4` 720x1280, CRF 24, GOP 96, 481.012 B (refeito às 04:10 a partir de F2 tentativa 2; a versão anterior tinha texto gerado pelo modelo). (CRF abaixo do perfil 26/28 de encoding.md para reduzir banding em cena escura; ainda muito abaixo do teto de 4 MB.)
- Emenda medida no arquivo final (frame 239 → frame 0): SSIM 0,978 (16:9) e 0,971 (9:16).
- Posters: primeiro frame do vídeo final, WebP q80: 1280x720 (31.902 B) e 720x1280 (23.554 B, abaixo do teto de ~130 KB pedido pelo SITE).
- Avaliação visual por agy: PENDENTE (ver seção abaixo). Rótulo esperado: LOOP-SERENO.

## Conferência de texto gerado (pedido do orquestrador, 04:00)
O SITE achou texto ilegível gerado pelo modelo no hero 9:16 (F2 t1). Conferi frames reduzidos e recortes em resolução nativa (telas de notebook, fachadas) de todos os clipes usados: F1, F2 t2, F3, F4, F5, F6, F7, F8, F9, F10, F11, F12 — nenhum texto legível; F10 mostra interface de notebook desfocada, sem letras legíveis. F2 t1 saiu de todos os entregáveis (hero e Reels 1 e 4 refeitos com F2 t2). Esta conferência foi feita pelo agente (desvio de regras.md §2, que pede o agy; o agy não devolveu laudo até agora).

## Avaliação por agy (regras.md §2): PENDENTE
Três conversas `mcp__agy__agy` (read_only, effort medium): `21065e46-…` (03:14–03:40, voltou sem análise: "turno interrompido pelo reinício do servidor"), `9f2503f9-…` e `439f2202-…` (até ~04:45). Nas duas últimas o próprio agy declarou que a execução de ffprobe/ffmpeg e a leitura dos arquivos foram negadas no ambiente dele ("permission check failed"), e mesmo assim devolveu notas e vereditos genéricos, sem medição real. Esses relatórios foram DESCARTADOS: nenhuma nota ou veredito do agy foi usado. A avaliação visual oficial continua pendente e deve ser refeita com o agy autorizado a rodar ffprobe/ffmpeg e ler `midia-originais/video/` e `public/media/video/`.

Conferências objetivas feitas pelo agente enquanto isso (triagem, não substituem o agy): SSIM das pontas, scdet, luma das caixas de texto e saltos de luma (tabelas acima); busca de texto gerado em todos os clipes (só F2 t1 tinha, já substituído); recortes em resolução nativa de teclados (F5, F10: marcas de tecla minúsculas e ilegíveis), páginas da agenda (F8: em branco) e mãos (F4, F6, F10 em 3 instantes: sem dedos extras visíveis nas amostras). Pontos que o agy oficial deve olhar com atenção: mãos em movimento em F4/F6/F10 entre as amostras; tom levemente azulado da fachada em F7; vapor em F11 e câmera em F9 (usados só para a frente, sem ping-pong, nos Reels).

## Rodada 4 — loop da página /sobre/ (F13, LOOP-SERENO)
- Fonte: F13 tentativa 2 (`midia-originais/video/f13-sobre-t2.mp4`, 1280x720, 24 fps, 121 frames, 5,04 s; áudio AAC descartado).
- Ping-pong: frames 0→120 seguidos de 119→1 (240 frames, 10,0 s). Master: `midia-originais/video/master/sobre-16x9-pingpong-master.mp4` (CRF 14).
- Entrega: `public/media/video/sobre-16x9.mp4` 1280x720, H.264 high, CRF 22, GOP 96, 24 fps, yuv420p, sem áudio, faststart (moov no início), 642.420 B (teto 2,5 MB). Emenda medida no arquivo final (frame 239 → 0): SSIM 0,981; maior salto de luma no loop 0,084.
- Poster: `public/media/video/sobre-16x9-poster.webp` 1280x720, 1º frame do vídeo final, WebP q80, 13.832 B (teto 100 KB).
- Assunto centralizado: a janela ocupa x ≈ 416–845 de 1280, então um recorte central 9:16 (405x720, x 437–842) mostra a janela inteira na altura.
- Conferência visual de texto, morphing e piscar feita pelo agente (frames acima); avaliação agy (regras.md §2): PENDENTE, como nos demais vídeos.
