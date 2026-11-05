# Corretor · grupo movimento-ancora (B2, B3)
## Regras de todo corretor (obrigatórias)
- Você está na worktree **/home/user/corretor-movimento-ancora** (branch própria). Leia CLAUDE.md (regras do projeto) e o veredito em
  `qa/banca/rodada-1/veredito.md` (seus itens estão lá com o detalhe e a evidência dos testadores; os relatórios
  completos estão em `qa/banca/rodada-1/*.md`).
- Corrija SÓ os itens do seu grupo: B2, B3. Edite SÓ estes arquivos: `src/scripts/effects/hero-preso.ts`, `src/scripts/effects/cenas.ts`, `src/scripts/engine/motor.ts` (só o necessário para B2/B3). Não refatore o resto, não mude
  design, cores da marca ou texto além do que o item pede. Todo texto vem de `src/content/copy.ts` (não edite).
- Verifique: `npx astro check` (0 erros, 0 warnings) e `npm run build` (sem warnings novos). Para testar no
  navegador, sirva o SEU build com `python3 -m http.server 4202 -d dist` (em segundo plano) e use Playwright
  (`require('playwright')`, `chromium.launch()` sem opções). NÃO use `astro preview` (ele derruba o servidor da banca
  em http://localhost:4100, que não pode parar). Scripts temporários em /tmp/corretor-movimento-ancora/, nunca no repositório.
- Commits: um commit por item, com o ID no início da mensagem (ex.: `B1: ...`), terminando com a linha
  `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Adicione ao commit SÓ os arquivos que você editou
  (`git add <arquivo>`; nunca `git add -A` — `node_modules` e `public/frames|video|keyframes` são links simbólicos
  locais e não podem entrar no git). Não faça push. Não rode `npm run frames`.
- Responda no fim (português do Brasil): o que mudou por item (arquivo e linhas), como verificou (números), e o que
  não conseguiu resolver e por quê.


## Seus itens
**B2 · ALTO · Abrir o site por âncora direta esconde o conteúdo da cena.** Abrir `http://.../#solucoes` numa aba
nova (1440×900) posiciona no topo da cena presa (progresso 0): `.sol__item`, `.sol__rodape` etc. ficam em
`opacity: 0` e a seção parece vazia. Clicar no header funciona porque `motor.irPara` (src/scripts/engine/motor.ts)
leva ao FIM da cena (`.cena.cena--ativa`). Corrija o carregamento com hash (e o `hashchange`, se aplicável) para
pousar no mesmo ponto final, depois que `cenas.ts` ativou as cenas e mediu as alturas. Vale para todas as seções com
`.cena--ativa` (problema, a-rov, como-funciona, solucoes, por-que, pra-quem) e não pode quebrar `#inicio`,
`#contato` (que não é cena ativa no desktop), nem o celular (sem cenas presas).
**B3 · ALTO · Ativar "reduzir movimento" no meio da visita deixa o hero invisível.** Rolar até y≈1300, mudar a
preferência para `reduce` (Playwright: `page.emulateMedia({ reducedMotion: 'reduce' })`) e voltar ao topo:
`.hero__texto` fica `opacity:0; visibility:hidden` (src/scripts/effects/hero-preso.ts:31). Ao desligar por movimento
reduzido, a timeline do hero preso tem de ser desmontada e os estilos restaurados (`clearProps`); confira o mesmo para
`cenas.ts` (palavras, cards) e garanta que nada fica escondido. Teste a ida e a volta da preferência.
Verifique com Playwright as duas reproduções acima (antes falham, depois passam) em 1440×900 e 390×844.
