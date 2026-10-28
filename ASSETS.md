# ASSETS — imagens geradas (gerador nativo do Codex CLI)

Limite do projeto: 45 imagens (todas as gerações contam, inclusive testes). Gerador único permitido para imagens: Codex CLI (`codex exec`, ferramenta nativa de imagem).

## Contagem

- Imagens geradas com sucesso: **11** de 45.
- Tentativas sem imagem (não consomem o limite, registradas por transparência):
  - 2026-10-24 02:46 e 02:56, orquestrador, prompt do quadro do hero 16:9: a 1ª travou esperando stdin; a 2ª retornou "You've hit your usage limit ... try again at 7:36 AM". Nenhuma imagem.
  - 2026-10-24 02:59, MÍDIA, mesmo prompt com `-m gpt-6-luna`: mesmo erro de limite de uso. Nenhuma imagem.
- O quadro inicial do hero deixou de ser necessário: o hero foi gerado em texto-para-vídeo (ver VIDEOS.md) e o poster é o primeiro frame do vídeo.

## Como gerar o que está pendente

```bash
bash instagram/_studio/gerar-imagens.sh            # todas as pendentes, na ordem de ORDEM.txt, 4 em paralelo
bash instagram/_studio/gerar-imagens.sh problema contato   # só algumas
```
O script copia os PNG para `midia-originais/img/`, roda `derivar.mjs` (WebP 800x500 e 1600x1000 das seções que já têm foto), regenera este arquivo e recompõe os posts do Instagram que usam foto.

## Lista (ordem = prioridade)

| # | Arquivo bruto | Uso | Formato | Status | Dimensões | Data |
|---|---|---|---|---|---|---|
| 1 | midia-originais/img/problema.png | site, seção "problema" (public/media/img/problema-800/1600.webp) | paisagem 16:10 | ok | 1584x990 | 2026-10-24 07:44 |
| 2 | midia-originais/img/sobre.png | site, página Sobre (public/media/img/sobre-*.webp) | paisagem 16:10 | ok | 1584x990 | 2026-10-24 07:43 |
| 3 | midia-originais/img/solucao-site.png | site, solução Site (public/media/img/solucao-site-*.webp) | paisagem 16:10 | ok | 1584x990 | 2026-10-24 07:44 |
| 4 | midia-originais/img/solucao-agente.png | site, solução Agente de IA (public/media/img/solucao-agente-*.webp) | paisagem 16:10 | ok | 1600x1000 | 2026-10-24 07:44 |
| 5 | midia-originais/img/solucao-site-e-agente.png | site, solução Site + Agente (public/media/img/solucao-site-e-agente-*.webp) | paisagem 16:10 | ok | 1584x990 | 2026-10-24 07:47 |
| 6 | midia-originais/img/agente-atendimento-whatsapp.png | site, página do agente de atendimento no WhatsApp (public/media/img/agente-atendimento-whatsapp-*.webp) | paisagem 16:10 | ok | 1584x990 | 2026-10-24 07:46 |
| 7 | midia-originais/img/contato.png | site, página Contato (public/media/img/contato-*.webp) | paisagem 16:10 | ok | 1584x990 | 2026-10-24 07:48 |
| 8 | midia-originais/img/ig-vitrine.png | Instagram, capa do carrossel P01 "Prazer, ROV" (bloco superior 1080x700) | paisagem 3:2 | ok | 1536x1024 | 2026-10-24 07:47 |
| 9 | midia-originais/img/ig-mesa-dupla.png | Instagram, capa do carrossel P07 "Site + agente" (bloco 888x480) | paisagem 16:9 | ok | 1664x936 | 2026-10-24 07:50 |
| 10 | midia-originais/img/ig-luminaria.png | Instagram, post único P03 "Visão" (faixa superior 1080x560) | paisagem 16:9 | ok | 1536x864 | 2026-10-24 07:51 |
| 11 | midia-originais/img/ig-atelie.png | Instagram, post único P09 "Missão" (faixa superior 1080x500) | paisagem 16:9 | ok | 1664x936 | 2026-10-24 07:50 |

Enquanto uma imagem de seção do site estiver pendente, nada é publicado em `public/media/img/` e o site mostra as próprias ilustrações SVG (decisão D12). `derivar.mjs` gera os WebP do contrato assim que o PNG existir.

## Prompts completos

### 1. problema

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato paisagem 16:10.
Cena: Recepção de uma clínica boutique brasileira à noite, fechada e vazia. Sobre o balcão de madeira escura, um único celular com a tela acesa ilumina suavemente o entorno; o resto do ambiente está em penumbra grafite quente. Sensação de mensagem esperando resposta. Lente 35 mm, altura dos olhos, espaço negativo escuro no terço esquerdo.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como problema.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 2. sobre

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato paisagem 16:10.
Cena: Porta de entrada de um pequeno escritório elegante em uma cidade do interior do Brasil ao anoitecer; a porta aberta deixa sair uma luz âmbar quente e uniforme sobre a calçada; fachada em tons grafite quentes, uma planta em vaso ao lado da porta. Convidativo e calmo. Sem pessoas.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como sobre.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 3. solucao-site

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato paisagem 16:10.
Cena: Mesa de trabalho em estúdio claro pela manhã, paredes off-white, luz do dia suave pela janela. Um notebook aberto mostra uma página de site completamente desfocada, sem texto legível, ao lado de uma xícara de café e um caderno fechado. Composição limpa, muito espaço livre.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como solucao-site.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 4. solucao-agente

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato paisagem 16:10.
Cena: Balcão de mármore claro de uma clínica de estética de alto padrão no fim da tarde, luz âmbar quente. Um celular apoiado em pé mostra uma conversa totalmente desfocada, sem texto legível. Ao fundo, sala de espera elegante e vazia, fora de foco.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como solucao-agente.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 5. solucao-site-e-agente

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato paisagem 16:10.
Cena: Mesa de madeira em um showroom de móveis à noite, abajur com luz âmbar quente. Sobre a mesa, um notebook aberto e um celular ao lado, ambos com telas acesas e desfocadas, sem texto legível. Fundo em penumbra grafite quente.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como solucao-site-e-agente.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 6. agente-atendimento-whatsapp

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato paisagem 16:10.
Cena: Mão de uma pessoa segurando um celular em um ateliê elegante; a tela ilumina a mão com luz suave, interface desfocada sem texto nem números. Rosto fora do quadro. Luz âmbar quente ao fundo, profundidade de campo rasa.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como agente-atendimento-whatsapp.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 7. contato

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato paisagem 16:10.
Cena: Fachada de vidro de um pequeno negócio brasileiro ao anoitecer, porta entreaberta, interior aceso com luz âmbar quente; calçada limpa e seca com reflexo suave. Sensação de convite à conversa. Sem pessoas.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como contato.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 8. ig-vitrine

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato paisagem 3:2.
Cena: Rua tranquila de uma cidade brasileira à noite; uma única vitrine acesa com luz âmbar quente entre fachadas escuras. Calçada seca, sem pessoas, sem letreiros.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como ig-vitrine.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 9. ig-mesa-dupla

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato paisagem 16:9.
Cena: Notebook aberto e celular lado a lado sobre mesa de madeira clara, telas acesas e desfocadas, luz âmbar de abajur no fim da tarde.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como ig-mesa-dupla.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 10. ig-luminaria

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato paisagem 16:9.
Cena: Detalhe de uma luminária de parede acesa com luz âmbar quente em parede escura e texturizada de um showroom; muito espaço escuro ao redor.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como ig-luminaria.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 11. ig-atelie

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato paisagem 16:9.
Cena: Mãos de uma empreendedora organizando peças em uma pequena loja-ateliê pela manhã, luz do dia suave, rosto fora do quadro.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como ig-atelie.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

## Imagens feitas em código (não contam no limite)

- Marca: `public/media/brand/*` (instagram/_studio/build-brand.mjs).
- Open Graph: `public/media/og/*.jpg` (instagram/_studio/compose-og.mjs), tipográficas.
- Instagram: perfil, destaques, carrosséis e posts tipográficos (instagram/_studio/compose-instagram.mjs). Rodada 2: o plano caiu de 15 para 11 imagens, porque as capas de P04, P06, P10 e P12 passaram a layouts só tipográficos (número e lista).
- Posters do hero e capas dos Reels: frames extraídos dos vídeos (ffmpeg), não são gerações novas.

## Modelos 3D (Higgsfield, fora do limite de imagens)

### robo-atendimento (Agente de Atendimento)

- Referência: a imagem do robô escolhida pelo dono, com o visor e o símbolo do peito recoloridos de branco/violeta para o âmbar #D9952B só nos pixels dessas duas áreas (Python com PIL/numpy, sem gerador de imagem). Fonte salva em `midia-originais/3d/robo-atendimento-referencia.png` (1280x1280).
- Geração: 2026-10-26, uma chamada `generate_3d` com `meshy_v7_image_to_3d` (textura + PBR, malha de triângulos com alvo de 45 mil, `pose_mode: a-pose`, esqueleto humanoide e o clipe 50 `Phone_Call_Gesture`), **47,5 créditos** (prévia com `get_cost` antes). Nenhum vídeo gerado.
- Saída bruta: 13,6 MB, 46.373 triângulos, 24 ossos (sem ossos de dedos), texturas 2048 px (cor, normal, metal/rugosidade). Fica fora do repositório.
- Preparação: máscara emissiva preto e branco do visor e do símbolo tirada dos pixels âmbar da textura de cor (PNG sem perda, `emissiveTexture` com `emissiveFactor` #D9952B em linear), esses pixels repintados de âmbar na cor base, atributo TANGENT removido (o three.js calcula no shader).
- Otimização: `@gltf-transform/cli@4.5.1` via `npx` (sem entrar no package.json): dedup, prune, resample, texturas para 1024 px, WebP (cor q88, normal q90, metal/rugosidade e máscara sem perda), meshopt `high`. Sem simplify (a malha já cabe no orçamento).
- Publicado: `public/media/3d/robo-atendimento.glb`, 1.640.104 bytes, 46.373 triângulos, 4 texturas de 1024 px, 5 chamadas de desenho na cena (robô, celular em 2 partes, chão, sombra).
- Pose: o corpo usa um quadro do clipe (peso numa perna, braço esquerdo solto, cabeça levemente inclinada); o braço direito é posto em código (IK de dois ossos) e o scroll leva o celular, modelado em código, da mão à lateral do capacete. Sem ossos de dedos, os dedos da mão direita são dobrados uma vez na carga (deformação dos vértices além dos nós): o celular fica deitado sobre a palma, sob os dedos curvados, sobra para a frente rumo ao visor e encosta a tela na lateral do capacete sem atravessar a mão (medido por `check-robo3d.mjs`, com o encaixe antigo como controle).
- Visualizador de teste: `/teste-3d/robo/` (noindex), conferido por `node scripts/check-robo3d.mjs`.

### robo-agenda (Agenda Sem Falta + Pós-venda)

- Referência: 4 opções geradas com Nano Banana Pro (4 × 2 = **8 créditos**, 2026-10-27 ~17:53 UTC); o dono escolheu a opção 4. Salva sem alteração em `midia-originais/3d/robo-agenda-referencia.png` (2048x2048).
- Geração: 2026-10-27, uma chamada `meshy_v7_image_to_3d` com esqueleto humanoide (job `37715daf-290e-4564-ba3c-a64ec5b9cf1a`, 18:20 UTC), **44 créditos** (prévia com `get_cost` antes). Total do robô: **52 créditos**. Nenhum vídeo gerado.
- Publicado: `public/media/3d/robo-agenda.glb`, 1.855.644 bytes, 51.125 triângulos, 24 ossos (sem ossos de dedos), meshopt + WebP, máscara emissiva âmbar (`emissiveFactor` [0,6939, 0,3002, 0,0243]). O anel flutuante da cabeça é uma peça própria presa ao osso da cabeça; a Meshy acrescentou uma pequena lente âmbar na nuca.
- Pose: feita na viagem 3D (`src/scripts/viagem/robos/agenda.js`).

### robo-animacoes (clipes de captura de movimento)

- Biblioteca de animações da Meshy: 3 clipes a 8 créditos cada (**24 créditos**, 2026-10-27 19:50 UTC, ids 47, 34 e 314) + `Phone_Call_Gesture` sem custo adicional. Nenhum vídeo gerado.
- Publicado: `public/media/3d/robo-animacoes.glb`, 144.608 bytes, só esqueleto (as mesmas 24 juntas dos 4 robôs), meshopt (precisa de `setMeshoptDecoder`). Clipes: `ouvir` (Listening_Gesture, 9,37 s), `telefone` (Phone_Call_Gesture, 10,07 s), `relogio` (Checkout_Gesture, 6,5 s) e `mao-aberta` (Talk_with_Right_Hand_Open, 3,77 s).
- Uso: camadas de movimento dos robôs da viagem 3D (`src/scripts/viagem/robos/`).
