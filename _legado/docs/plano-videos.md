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

### F7 a F12 — clipes exclusivos por Reel (prioridade 3, adicionados às 03:57 dentro do teto aprovado)
Motivo: com F3–F6 cada clipe aparecia em dois Reels. Custo previsto 6 x 2,5 = 15 créditos (total 30 de 60). Uma tentativa por ficha. 9:16, 720p, 5 s, texto-para-vídeo.
- F7 porta acesa (Reel 1): Loop sereno. Vertical. Porta de vidro de um pequeno negócio elegante ao anoitecer, entreaberta, a luz âmbar quente do interior se espalha pela calçada seca; folhas de uma árvore se mexem levemente com a brisa. Câmera fixa, plano único, sem cortes, luz constante. Sem pessoas, sem texto, sem letreiros, sem logotipos, sem neon, sem deformações.
- F8 agenda (Reel 2): Close de uma agenda de papel aberta sobre um balcão de recepção claro pela manhã, uma caneta ao lado, luz do dia suave entrando pela janela, sombras de folhas se movendo devagar sobre a página em branco. Câmera fixa, plano único, sem cortes. Sem texto legível, sem logotipos, sem pessoas, sem deformações.
- F9 showroom (Reel 3): Showroom de móveis elegante à noite, abajures com luz âmbar quente acesos, sofá e mesa de madeira; câmera avançando muito devagar em linha reta, plano único, sem cortes, luz constante. Sem pessoas, sem texto, sem logotipos, sem neon, sem deformações.
- F10 notebook (Reel 3): Estúdio claro pela manhã, mãos de uma pessoa usando o touchpad de um notebook sobre mesa de madeira clara, tela desfocada e sem texto legível, luz do dia suave em tons off-white. Rosto fora do quadro. Câmera fixa, plano único, sem cortes. Sem logotipos, sem deformações nas mãos.
- F11 café na reunião (Reel 4): Mesa de reunião de madeira ao fim da tarde, duas xícaras de café com vapor subindo devagar ao lado de um caderno fechado, luz âmbar quente entrando pela janela, sombras suaves. Câmera fixa, plano único, sem cortes. Sem pessoas, sem texto, sem logotipos, sem deformações.
- F12 fachada de manhã (Reel 4): Fachada de uma pequena clínica elegante no início da manhã, luz do dia suave e quente, porta de vidro fechada e interior com luzes âmbar ainda acesas, folhas de uma planta se movendo levemente. Câmera fixa, plano único, sem cortes. Sem pessoas, sem texto, sem letreiros, sem logotipos, sem deformações.

### F13 — sobre-16x9 (rodada 4, LOOP-SERENO para a página /sobre/)
- Uso: vídeo da página `/sobre/` ("luz acesa", abundância sóbria). Saída: `public/media/video/sobre-16x9.mp4` 1280x720 (H.264, sem áudio, faststart, loop de 10 s, ≤ 2,5 MB) + `sobre-16x9-poster.webp` 1280x720 (≤ 100 KB, 1º frame). Brutos em `midia-originais/video/f13-sobre-tN.mp4`.
- Regime: LOOP SERENO. Proporção 16:9, assunto centralizado para que um recorte central 9:16 também funcione. Texto-para-vídeo, Kling 4.0, 720p, 5 s.
- Orçamento: até 3 gerações (7,5 créditos), total do projeto no máximo 40 de 60.
- Prompt (PT-BR):
  > Loop sereno. Interior calmo e elegante à noite, visto de frente: uma janela alta no centro do quadro, coberta por uma cortina de voal translúcido off-white que se move muito devagar com uma brisa leve. Atrás da cortina, uma luz âmbar quente e suave, constante, sem piscar. Ao redor, paredes lisas e sombras em grafite quente profundo, sem tom azulado. Câmera fixa, plano único, sem cortes. Movimento suave e cíclico; o último quadro coincide com o primeiro. Preservar formas e materiais. Sem pessoas, sem texto, sem letras, sem placas, sem telas, sem logotipos, sem neon, sem deformações.
- Reprovação: qualquer texto ou letra gerada, deformação (morphing) da janela ou da cortina, piscar ou salto de luz (conferido em frames pelo agente).
- Ajuste previsto para tentativa 2: tirar "visto de frente" e descrever "parede lisa sem nenhuma moldura, quadro ou objeto" (se aparecer objeto ou letra). Tentativa 3: "a cortina quase parada, apenas ondula" (se houver movimento excessivo ou flicker).
- Resultado (rodada 4): t1 limpa, mas com movimento demais (a cortina se abre e ainda se move no fim, o ping-pong daria um quique). Como a falha era de movimento, a tentativa 2 usou o ajuste de movimento (cortina "quase parada, que apenas ondula de leve, muito devagar, sem se abrir"), sem outras mudanças. t2 APROVADA e usada. 2 gerações, 5 créditos; a tentativa 3 não foi usada.

### Reserva
Qualquer crédito que sobrar dentro dos 60 fica para novas tentativas de F1/F2 se o agy reprovar o hero.
