# Revisor · banca rodada 2 (você NÃO participou das correções)

Worktree: /home/user/revisor-r2 (branch com a correção já juntada). Leia CLAUDE.md, `qa/banca/rodada-2/veredito.md`
(item B4) e os relatórios em `qa/banca/rodada-2/*.md`; contexto de B1–B3 em `qa/banca/rodada-1/`.
O diff da rodada é `git diff 464c1f5..HEAD -- src/` (commit B4).

Revise e responda:
1. B4 foi resolvido DE VERDADE? Com Playwright (`require('playwright')`, `chromium.launch()` sem opções) contra o SEU
   build (`npm run build`; sirva com `python3 -m http.server 4205 -d dist` em segundo plano — NÃO use `astro preview`,
   derruba o servidor da banca em 4100): abra numa aba nova e espere 3,5 s cada âncora do menu (`#problema`, `#a-rov`,
   `#modulos`, `#como-funciona`, `#solucoes`, `#por-que`, `#pra-quem`, `#perguntas`, `#contato`, `#inicio`) em
   390×844, 768×1024 e 1440×900. O título e o conteúdo principal da seção alvo estão visíveis (opacidade ≥ 0,99)?
   Itens no rodapé da tela que ainda vão "entrar" com o scroll (efeito de entrada normal) não contam como defeito, a
   menos que fiquem escondidos de forma confusa — julgue e explique.
2. B1, B2 e B3 continuam valendo (rode `node qa/tests/run.mjs` apontado para a sua porta, ver qa/tests/README.md; a
   falha conhecida das 8 âncoras da privacidade, M9, não conta)?
3. A correção quebrou algo? Atenção a: refazer o pouso depois de mudanças de layout (não pode puxar a página de volta
   enquanto a pessoa rola, nem entrar em laço), clique no menu (desktop e gaveta do celular), rolagem normal sem hash,
   recarregar a página, girar o celular, console sem erro.
4. Mudança fora do escopo? `npx astro check` (0/0) e `npm run build` passam?

Escreva em **/home/user/rov/qa/banca/rodada-2/revisao.md** (caminho absoluto), em português do Brasil: veredito da
revisão (APROVADA ou REPROVADA), evidências (números; prints em /tmp/revisor-r2/) e problemas novos no formato
`SEVERIDADE | onde | o que acontece | como reproduzir | correção sugerida`. Só reprove por problema real e
verificado. Você só revisa: não corrige código, não faz commit nem push.
