# Plano de vídeos — ROV

Status: APROVADO — fonte: especificação do usuário, 2026-10-24 (brief MÍDIA do orquestrador: regime LOOP SERENO, Higgsfield via navegador, Kling 4.0, teto de 60 créditos, 720p e 5 s por geração).

## Decisões
- Regime do site: LOOP SERENO (lento, contínuo, plano único, câmera fixa ou deriva cíclica).
- Ferramenta: Higgsfield (higgsfield.ai, Claude in Chrome, conta já logada). Modelo: Kling 4.0 (presente no catálogo em 2026-10-24, sem substituição).
- Configuração fixa: 720p, 5 s, sem áudio no resultado final. Modo: texto-para-vídeo. Motivo: o gerador de imagens (Codex) está bloqueado por limite de uso até 07:36, então não há quadro A gerado; o brief do orquestrador (03:00) autorizou texto-para-vídeo. Quadro A = primeiro frame do vídeo aprovado (vira o poster).
- Teto financeiro: 60 créditos no total (saldo inicial lido: 598,76; parar se o saldo for ficar abaixo de 538,76). Custo lido na tela antes de cada geração.
- Duração editorial do loop (loop.md pede 6–10 s): o clipe de 5 s vira loop de ~8–10 s em código (ping-pong ou crossfade da cauda na cabeça), a validar na avaliação.
- Tentativas: até 3 por ficha, mudando uma variável por tentativa (registrada em VIDEOS.md).
- Avaliação: `mcp__agy__agy` (read_only) conforme regras.md §2; sem agy, avaliação visual fica pendente.

## Fichas

### F1 — hero-16x9 (prioridade 1)
- Uso: hero do site, desktop. Saída: `public/media/video/hero-16x9.mp4` 1280x720 + poster WebP.
- Proporção 16:9. Caixa calma para texto: terço esquerdo.
- Prompt (PT-BR):
  > Loop sereno. Fachada noturna de um pequeno negócio elegante no Brasil, uma clínica ou showroom boutique com porta e vitrine de vidro alto. O interior está aceso com luz âmbar quente, suave e uniforme; a rua ao redor está em penumbra grafite quente, sem tom azulado. Luz constante, sem piscar. O terço esquerdo do quadro é escuro e calmo, reservado para texto aplicado depois. Movimento: uma cortina de linho clara balança devagar dentro da vitrine e as folhas de uma planta na calçada se mexem levemente com a brisa. Câmera fixa, plano único, sem cortes. Movimento suave e cíclico; o último quadro coincide com o primeiro, sem pausa nas pontas. Preservar formas e materiais. Sem pessoas, sem texto, sem letreiros, sem logotipos, sem neon, sem deformações.
- Ajuste previsto para tentativa 2 (se houver deformação ou movimento excessivo): remover a planta e manter só a cortina. Tentativa 3: câmera com deriva lateral mínima em vez de fixa.

### F2 — hero-9x16 (prioridade 1)
- Uso: hero mobile. Saída: `public/media/video/hero-9x16.mp4` 720x1280 + poster WebP.
- Proporção 9:16. Caixa calma para texto: terço superior.
- Prompt: o mesmo de F1, trocando "O terço esquerdo do quadro é escuro e calmo" por "O terço superior do quadro é escuro e calmo" e enquadramento vertical da porta de vidro.
- Ajustes previstos: iguais aos de F1.

### F3 a F6 — material para 4 Reels (prioridade 2), 9:16, 5 s cada
Uso: base de vídeo dos Reels; tipografia e legendas são aplicadas em código. Sem pessoas identificáveis como clientes.
- F3 "luz acesa": balcão de recepção à noite, um celular sobre o balcão acende a tela (sem interface legível), luz âmbar suave, câmera fixa.
- F4 "atendimento": mãos digitando no celular em ambiente escuro e quente, tela sem texto legível, desfoque suave, câmera fixa.
- F5 "site": notebook aberto sobre mesa de madeira em estúdio claro de manhã, luz do dia off-white, vapor de café subindo, câmera com deriva lenta.
- F6 "processo": mesa de reunião com caderno e caneta, duas mãos conversando com gestos calmos (rostos fora do quadro), luz âmbar de fim de tarde, câmera fixa.
- Uma tentativa por ficha; segunda só se a primeira for inutilizável e houver saldo dentro do teto.

### Reserva
Qualquer crédito que sobrar dentro dos 60 fica sem uso, salvo nova necessidade registrada aqui.
