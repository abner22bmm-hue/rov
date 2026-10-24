# VIDEOS — gerações no Higgsfield

Ferramenta: higgsfield.ai/ai/video?model=kling4_0 via Claude in Chrome (conta do usuário já logada). Modelo: Kling 4.0 (sem substituição). Modo: texto-para-vídeo (aba References vazia, sem quadros). Configuração de todas: 720p, 5 s.
Custo na tela: botão "Generate 13.75 2.5" (13,75 riscado, 2,5 cobrado). Cobrança conferida pelo extrato de créditos (ferramenta `transactions` do conector Higgsfield, só leitura): -2,5 por geração.
Teto: 60 créditos. Saldo inicial: 598,76.

| # | Ficha | Proporção | Prompt (resumo; texto completo em plano-videos.md) | Custo | Saldo antes → depois | Arquivo bruto | Veredito |
|---|---|---|---|---|---|---|---|
| 1 | F1 hero-16x9, tentativa 1 | 16:9 | prompt F1 completo | 2,5 | 598,76 → 596,26 | midia-originais/video/f1-hero-16x9-t1.mp4 (hf_20261024_060457) | usado no hero; avaliação visual agy pendente |
| 2 | F2 hero-9x16, tentativa 1 | 9:16 | prompt F2 completo | 2,5 | 596,26 → 593,76 | midia-originais/video/f2-hero-9x16-t1.mp4 (hf_20261024_060559) | usado no hero mobile; avaliação visual agy pendente |
| 3 | F4 atendimento | 9:16 | mãos digitando no celular, luz âmbar | 2,5 | 593,76 → 591,26 | midia-originais/video/f4-atendimento-t1.mp4 (hf_20261024_060722) | material de Reel; avaliação agy pendente |
| 4 | F3 luz acesa | 9:16 | balcão de recepção, celular acende | 2,5 | 591,26 → 588,76 | midia-originais/video/f3-luz-acesa-t1.mp4 (hf_20261024_060738) | material de Reel; avaliação agy pendente |
| 5 | F5 site | 9:16 | estúdio de manhã, notebook, café | 2,5 | 588,76 → 586,26 | midia-originais/video/f5-site-t1.mp4 (hf_20261024_060810) | material de Reel; avaliação agy pendente |
| 6 | F6 processo | 9:16 | sala de reunião, mãos e caderno | 2,5 | 586,26 → 583,76 | midia-originais/video/f6-processo-t1.mp4 (hf_20261024_060825) | material de Reel; avaliação agy pendente |
| 7 | F7 porta acesa | 9:16 | porta de vidro entreaberta ao anoitecer, luz na calçada | 2,5 | 583,76 → 581,26 | pendente | pendente |
| 8 | F9 showroom | 9:16 | showroom à noite, abajures, avanço lento | 2,5 | 581,26 → 578,76 | pendente | pendente |
| 9 | F8 agenda | 9:16 | agenda de papel, sombras de folhas | 2,5 | 578,76 → 576,26 | pendente | pendente |
| 10 | F10 notebook | 9:16 | mãos no touchpad, estúdio claro | 2,5 | 576,26 → 573,76 | pendente | pendente |
| 11 | F11 café na reunião | 9:16 | duas xícaras com vapor, caderno | 2,5 | 573,76 → 571,26 | pendente | pendente |
| 12 | F12 fachada de manhã | 9:16 | fachada de clínica de manhã | 2,5 | 571,26 → 568,76 | pendente | pendente |

Total gasto: **30,0 créditos de 60** (saldo 598,76 → 568,76, conferido pela ferramenta `balance` às 06:57 UTC). Todas as 12 gerações cobradas a 2,5 (extrato `transactions`).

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
- Entrega: `public/media/video/hero-16x9.mp4` 1280x720, H.264 CRF 22, GOP 96, 24 fps, sem áudio, faststart, 686.845 B; `hero-9x16.mp4` 720x1280, CRF 24, GOP 96, 570.838 B. (CRF abaixo do perfil 26/28 de encoding.md para reduzir banding em cena escura; ainda muito abaixo do teto de 4 MB.)
- Emenda medida no arquivo final (frame 239 → frame 0): SSIM 0,978 (16:9) e 0,968 (9:16).
- Posters: primeiro frame do vídeo final, WebP q80, 1280x720 e 720x1280.
- Avaliação visual por agy: pendente (1ª chamada voltou sem análise por reinício do servidor do agy; nova chamada em andamento). Rótulo esperado: LOOP-SERENO.
