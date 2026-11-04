# Banca R1 · Tarefa B — navegação por teclado (bloqueante B4)

Você trabalha SOMENTE na worktree `/home/user/rov/.worktrees/r1-teclado`. Sem commit, sem push. `node_modules`, `public/frames`, `public/video` e `public/keyframes` são links para o repositório principal: não apague nem altere nada neles.

## Problema (banca, rodada 1, B4, regra 10 do CLAUDE.md)
Com Tab, sem mouse, o foco pula o FAQ e o formulário de contato. As entradas animadas (`src/scripts/effects/entradas.ts`) usam `autoAlpha: 0`, o que deixa `visibility: hidden` nos elementos que ainda não "entraram" (fora da tela ou antes do cue). Elemento invisível não recebe foco. Quem só usa teclado não consegue enviar o formulário, que é o CTA principal.

Leia:
- `qa/banca/rodada-1/chefe.md` (B4 e o critério de pronto);
- `qa/banca/rodada-1/usuario-mais-velho.md` (item 5);
- `src/scripts/effects/entradas.ts` e os efeitos que mexem no FAQ e no formulário (`faq-parallax.ts`, `constellation-form.ts`, `formulario.ts`);
- `src/components/sections/Perguntas.astro` e `Contato.astro`, só para ler.

## Arquivos que você pode editar (e só estes)
`src/scripts/effects/entradas.ts`, `src/scripts/effects/faq-parallax.ts`, `src/scripts/effects/formulario.ts`, `src/scripts/effects/constellation-form.ts`.

## O que fazer
- **Elementos que ainda não entraram continuam focáveis.** Use só `opacity` em vez de `autoAlpha` (nunca `visibility: hidden`), ou outra solução equivalente.
- **Revelar ao receber foco:** quando um elemento ainda transparente, ou um descendente dele, recebe foco (`focusin`), ele aparece na hora (opacidade 1, sem deslocamento) e a página rola até ele com o Lenis, se existir (`window.rovMotor?.lenis.scrollTo(el, { offset: -120 })`). Assim o foco nunca fica num elemento invisível ou fora da tela.
- **Movimento reduzido continua sem animação** (tudo visível).
- **Sem regressões nas entradas por scroll e pelos cues** do vídeo (`rov:cue`, `cuesPassados()`): as animações continuam iguais para quem usa mouse e toque.

## Critério de pronto
- Teste com Playwright, em 1440×900 e 390×844, com o build de produção da sua worktree (`npm run build`, depois `astro preview` numa porta livre):
  - Do topo da página, aperte Tab repetidamente, só com teclado.
  - O foco passa por todo `summary` do FAQ e pelos campos nome, WhatsApp, negócio e pelo botão de envio, em ordem.
  - A cada Tab, o elemento focado está visível na tela (dentro do viewport e com opacidade ≥ 0,9) e não tem `visibility: hidden`.
  - Formulário enviável só com teclado (Tab, preencher, Enter). Intercepte o `window.open` do WhatsApp para não abrir aba.
  - Cole no relatório o log da sequência de foco (elemento, se estava visível).
- `npm run build` sem erro e sem aviso novo; `npm run check` com 0 erros.
- Sem erro de console numa rolagem completa com `?debug=1`.
- Entradas por scroll e cue: compare screenshots antes e depois em Módulos (desktop, com o S4 tocando) e no Problema ("visto há 14 h"). Salve em JPEG em `/home/user/rov/qa/screenshots/volta-07/teclado/`. **Olhe** as screenshots.
- Servidor de preview encerrado pelo PID, nunca com `pkill -f`. O preview do Astro 7 pode exigir `--ignore-lock`; o CLI fica em `node_modules/astro/bin/astro.mjs`.

## Relatório (curto, sem colar código)
- Arquivos alterados.
- O que mudou.
- Log da sequência de Tab.
- Resultado de build, check e QA.
- Caminho das screenshots.
