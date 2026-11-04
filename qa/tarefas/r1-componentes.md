# Banca R1 · Tarefa A — contraste e uso nos componentes (bloqueantes B1/B2 + médios baratos)

Você trabalha SOMENTE na worktree `/home/user/rov/.worktrees/r1-componentes`. Sem commit, sem push. `node_modules`, `public/frames`, `public/video` e `public/keyframes` são links para o repositório principal: não apague nem altere nada neles.

## Leia antes
- `CLAUDE.md`, regra 10.
- `qa/banca/rodada-1/chefe.md`, o veredito e os critérios de pronto.
- `qa/banca/rodada-1/usuario-mais-velho.md` e `usuario-confuso.md`.
- `src/styles/tokens.css` e `src/styles/base.css`. O orquestrador acabou de mudar o `.veu`, o `--glass-card` e o `--veu-texto`.

## Ferramenta de verificação
`node scripts/contraste.mjs --passo 450` (e com `--reduzido`). Ela serve o `dist/` da sua worktree, rola a página inteira em 1440×900 e 390×844 e lista cada texto abaixo de 4,5:1 (3:1 para texto grande), medido por pixel contra o fundo real. Rode `npm run build` antes.

Estado atual, com os números da varredura:
- **"mais do que sim."** (celular, 2,18) e **"Ninguém respondeu."** (desktop, 2,62): o laranja do título fica sem a caixa branca de marca-texto quando o capítulo está no tema claro (`dark-on-light`), sobre o vídeo.
- **"Quero ver qual combina com meu negócio" + "Agendar diagnóstico"** na seção Módulos (3,81 / 4,20): o CTA leve não tem véu.
- **Respostas do FAQ** (3,61–4,17; 4,12 no modo reduzido), em `--fg-soft`.
- **Números "01", "02"** do Como funciona (4,45), em `--fg-soft`.
- **Hero ao começar a rolar (B1):** o motor já foi corrigido, e o tema só troca na metade do S1. Mesmo assim, garanta que o texto do hero continue claro enquanto o véu dele existir, ignorando o tema.

## Arquivos que você pode editar (e só estes)
`src/components/sections/Hero.astro`, `Modulos.astro`, `Perguntas.astro`, `ComoFunciona.astro`; `src/components/ui/Titulo.astro`, `ConversaWhatsApp.astro`, `CtaLeve.astro`, `Header.astro`, `Botao.astro`.

## O que fazer
1. **Contraste:** zere a lista da varredura, no modo normal e no `--reduzido`.
   - **Titulo:** a caixa branca do marca-texto vale nos dois temas, sempre que houver laranja sobre o vídeo. A entrelinha de 1,2 dos títulos com caixa também vale nos dois temas.
   - **CTA leve dos Módulos:** dentro de um contêiner `.veu`, como em `PorQue.astro`/`PraQuem.astro`.
   - **Respostas do FAQ e números do Como funciona:** `--fg`.
   - **"21:47" e textos pequenos da `ConversaWhatsApp`:** confira se passam. Use `--ink-soft` dentro de balão branco.
2. **Hero (B1):** a cor do texto do hero (`--fg`, `--fg-soft`, `--fg-shadow` locais em `.hero__texto`) fica clara (`--cloud`) independente de `data-theme`, porque o véu do hero é sempre azul-marinho. Inclua o botão de contorno.
3. **Celular deitado (844×390, médio do Usuário confuso):** os botões do hero precisam aparecer na primeira tela. Use `@media (max-height: 500px)` em `Hero.astro`, com ROV e título menores, sem sobrepor.
4. **Menu do celular (médio):**
   - Com a gaveta aberta, a página por trás não rola: use `window.rovMotor?.lenis.stop()` ao abrir e `.start()` ao fechar. Sem motor, `overflow: hidden` no `<html>`.
   - A gaveta fica opaca o bastante para não mostrar texto por trás: fundo `--glass-card` mais um véu sólido, ou cor sólida do token.
   - Arquivo: `Header.astro`.
5. **Clique duplo (médio):** link externo (`Botao` com `externo`, que abre o WhatsApp) não abre 2 abas num clique duplo. Ignore cliques repetidos por ~800 ms, sem quebrar o clique normal nem o teclado.

## Critério de pronto
- `npm run build` sem erro e sem aviso novo; `npm run check` com 0 erros.
- `node scripts/contraste.mjs` e `node scripts/contraste.mjs --reduzido` com **0 textos abaixo da meta**. Cole a saída no relatório.
- Screenshots (JPEG) em `/home/user/rov/qa/screenshots/volta-07/componentes/`, em 1440×900 e 390×844:
  - hero no topo e em y=450;
  - Módulos com o CTA;
  - FAQ aberto;
  - gaveta aberta no celular;
  - hero em 844×390.
  **Olhe** as screenshots.
- Sem erro de console, sem rolagem horizontal em 390 e 360.
- Servidor de preview encerrado pelo PID, nunca com `pkill -f`. O preview do Astro 7 pode exigir `--ignore-lock`; o CLI fica em `node_modules/astro/bin/astro.mjs`.

## Relatório (curto, sem colar código)
- Arquivos alterados.
- O que mudou em cada item.
- Saída das duas varreduras.
- Resultado de build, check e QA.
- Caminho das screenshots.
- O que não conseguiu resolver.
