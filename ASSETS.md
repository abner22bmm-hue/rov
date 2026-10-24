# ASSETS — imagens geradas (gerador nativo do Codex CLI)

Limite do projeto: 45 imagens (todas as gerações contam, inclusive testes). Gerador único permitido para imagens: Codex CLI (`codex exec`, ferramenta nativa de imagem).

## Contagem

- Imagens geradas com sucesso: **0** de 45.
- Tentativas sem imagem (não consomem o limite, registradas por transparência):
  - 2026-10-24 02:46 e 02:56, orquestrador, prompt do quadro do hero 16:9: a 1ª travou esperando stdin; a 2ª retornou "You've hit your usage limit ... try again at 7:36 AM". Nenhuma imagem.
  - 2026-10-24 02:59, MÍDIA, mesmo prompt com `-m gpt-6-luna`: mesmo erro de limite de uso. Nenhuma imagem.
- O quadro inicial do hero deixou de ser necessário: o hero foi gerado em texto-para-vídeo (ver VIDEOS.md) e o poster é o primeiro frame do vídeo.

## Como gerar o que está pendente

```bash
bash instagram/_studio/gerar-imagens.sh            # todas as pendentes, na ordem de ORDEM.txt, 4 em paralelo
bash instagram/_studio/gerar-imagens.sh problema contato   # só algumas
```
O script copia os PNG para `midia-originais/img/`, roda `derivar.mjs` (WebP 800x500 e 1600x1000 das 7 seções; recompõe posts do Instagram que usam foto) e regenera este arquivo.

## Lista (ordem = prioridade)

| # | Arquivo bruto | Uso | Formato | Status | Dimensões | Data |
|---|---|---|---|---|---|---|
| 1 | midia-originais/img/problema.png | site, seção "problema" (public/media/img/problema-800/1600.webp) | paisagem 16:10 | pendente (limite de uso do Codex até 07:36) |  |  |
| 2 | midia-originais/img/sobre.png | site, página Sobre (public/media/img/sobre-*.webp) | paisagem 16:10 | pendente (limite de uso do Codex até 07:36) |  |  |
| 3 | midia-originais/img/solucao-site.png | site, solução Site (public/media/img/solucao-site-*.webp) | paisagem 16:10 | pendente (limite de uso do Codex até 07:36) |  |  |
| 4 | midia-originais/img/solucao-agente.png | site, solução Agente de IA (public/media/img/solucao-agente-*.webp) | paisagem 16:10 | pendente (limite de uso do Codex até 07:36) |  |  |
| 5 | midia-originais/img/solucao-site-e-agente.png | site, solução Site + Agente (public/media/img/solucao-site-e-agente-*.webp) | paisagem 16:10 | pendente (limite de uso do Codex até 07:36) |  |  |
| 6 | midia-originais/img/agente-atendimento-whatsapp.png | site, página do agente de atendimento no WhatsApp (public/media/img/agente-atendimento-whatsapp-*.webp) | paisagem 16:10 | pendente (limite de uso do Codex até 07:36) |  |  |
| 7 | midia-originais/img/contato.png | site, página Contato (public/media/img/contato-*.webp) | paisagem 16:10 | pendente (limite de uso do Codex até 07:36) |  |  |
| 8 | midia-originais/img/ig-noite.png | Instagram, post único P06 "Seu cliente escreve às 22h" | retrato 4:5 | pendente (limite de uso do Codex até 07:36) |  |  |
| 9 | midia-originais/img/ig-porta.png | Instagram, post único P12 "Agende um diagnóstico" | retrato 4:5 | pendente (limite de uso do Codex até 07:36) |  |  |
| 10 | midia-originais/img/ig-vitrine.png | Instagram, capa do carrossel P01 "Prazer, ROV" | retrato 4:5 | pendente (limite de uso do Codex até 07:36) |  |  |
| 11 | midia-originais/img/ig-recepcao-manha.png | Instagram, capa do carrossel P04 "O que um agente de IA faz no WhatsApp" | retrato 4:5 | pendente (limite de uso do Codex até 07:36) |  |  |
| 12 | midia-originais/img/ig-mesa-dupla.png | Instagram, capa do carrossel P07 "Site + agente" | retrato 4:5 | pendente (limite de uso do Codex até 07:36) |  |  |
| 13 | midia-originais/img/ig-caderno.png | Instagram, capa do carrossel P10 "Como trabalhamos" | retrato 4:5 | pendente (limite de uso do Codex até 07:36) |  |  |
| 14 | midia-originais/img/ig-luminaria.png | Instagram, post único P03 "Visão" | retrato 4:5 | pendente (limite de uso do Codex até 07:36) |  |  |
| 15 | midia-originais/img/ig-atelie.png | Instagram, post único P09 "Missão" | retrato 4:5 | pendente (limite de uso do Codex até 07:36) |  |  |

Enquanto uma imagem de seção do site estiver pendente, `derivar.mjs` publica uma composição gráfica provisória feita em código (cores da marca, arco "porta acesa"), sem gerador de imagem, nos mesmos caminhos do contrato. Ela é substituída automaticamente quando o PNG existir.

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

### 8. ig-noite

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato retrato 4:5.
Cena: Celular sobre uma mesa de madeira escura à noite; a tela acende com luz suave, sem texto legível; ambiente em penumbra grafite quente, uma luminária âmbar desfocada ao fundo. Muito espaço escuro no terço superior.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como ig-noite.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 9. ig-porta

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato retrato 4:5.
Cena: Porta em arco de uma clínica boutique, aberta, com luz âmbar quente vindo de dentro; exterior em penumbra grafite. Enquadramento frontal e simétrico, espaço escuro no terço superior.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como ig-porta.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 10. ig-vitrine

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato retrato 4:5.
Cena: Rua tranquila de uma cidade brasileira à noite; uma única vitrine acesa com luz âmbar quente entre fachadas escuras. Calçada seca, sem pessoas, sem letreiros.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como ig-vitrine.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 11. ig-recepcao-manha

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato retrato 4:5.
Cena: Recepção de clínica odontológica de alto padrão vazia ao amanhecer, luz do dia suave em tons off-white, balcão claro, uma planta. Sem pessoas.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como ig-recepcao-manha.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 12. ig-mesa-dupla

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato retrato 4:5.
Cena: Notebook aberto e celular lado a lado sobre mesa de madeira clara, telas acesas e desfocadas, luz âmbar de abajur no fim da tarde.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como ig-mesa-dupla.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 13. ig-caderno

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato retrato 4:5.
Cena: Caderno aberto em branco, caneta e xícara de café em mesa de reunião de madeira, luz âmbar quente de fim de tarde entrando pela janela.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como ig-caderno.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 14. ig-luminaria

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato retrato 4:5.
Cena: Detalhe de uma luminária de parede acesa com luz âmbar quente em parede escura e texturizada de um showroom; muito espaço escuro ao redor.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como ig-luminaria.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

### 15. ig-atelie

```text
Use sua ferramenta nativa de geração de imagem para criar UMA imagem fotográfica, formato retrato 4:5.
Cena: Mãos de uma empreendedora organizando peças em uma pequena loja-ateliê pela manhã, luz do dia suave, rosto fora do quadro.
Estilo: Fotografia realista, calma e premium, de pequeno negócio brasileiro de alto padrão. Luz âmbar quente (tom próximo de #D9952B) contra penumbra grafite quente (#17140F), ou luz do dia suave em tons off-white (#F6F1E7) quando indicado. Sem texto legível, sem logotipos, sem letreiros, sem placas, sem interface de software legível, sem números, sem neon, sem tom azulado. Pessoas, quando aparecem, sem rosto em destaque e sem pose de cliente.
Salve o arquivo final como ig-atelie.png no diretório de trabalho atual e depois imprima o caminho absoluto e as dimensões em pixels.
```

## Imagens feitas em código (não contam no limite)

- Marca: `public/media/brand/*` (instagram/_studio/build-brand.mjs).
- Open Graph: `public/media/og/*.jpg` (instagram/_studio/compose-og.mjs), tipográficas.
- Instagram: perfil, destaques, carrosséis e posts tipográficos (instagram/_studio/compose-instagram.mjs).
- Posters do hero e capas dos Reels: frames extraídos dos vídeos (ffmpeg), não são gerações novas.
