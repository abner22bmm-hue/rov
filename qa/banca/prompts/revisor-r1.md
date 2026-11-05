# Revisor · banca rodada 1 (você NÃO participou das correções)

Worktree: /home/user/revisor-r1 (branch com tudo já juntado). Leia CLAUDE.md, `qa/banca/rodada-1/veredito.md` (itens
B1, B2, B3 e os grupos) e os relatórios dos testadores em `qa/banca/rodada-1/*.md`.
O diff da rodada é `git diff b638d8f..HEAD -- src/` (commits B1, B2, B3 e os merges).

Revise e responda, item por item:
1. Cada item (B1, B2, B3) foi resolvido DE VERDADE? Reproduza com Playwright (`require('playwright')`,
   `chromium.launch()` sem opções) contra o SEU build: rode `npm run build` e sirva com
   `python3 -m http.server 4203 -d dist` em segundo plano (NÃO use `astro preview`: derruba o servidor da banca em
   4100). B1: meça o contraste WCAG do texto do hero (subtítulo, "primeiro.", botões, título) em 390×844 e
   1440×900, com motor ligado (amostre vários momentos do loop) e com `reducedMotion: 'reduce'`. B2: abrir
   `/#solucoes` (e outra cena, ex. `/#por-que`) numa aba nova em 1440×900 e 390×844 — o conteúdo aparece inteiro?
   B3: rolar até y≈1300, `page.emulateMedia({ reducedMotion: 'reduce' })`, voltar ao topo — o hero está visível?
2. Alguma correção quebrou outra coisa? (ex.: o véu do hero cobre o "ROV" gigante ou as andorinhas, rolagem
   horizontal, foco/teclado, clique no menu do celular, âncoras #inicio/#contato, hashchange em loop, performance
   no carregamento, console com erro.) Rode também `node qa/tests/run.mjs` com `BASE_URL`/porta ajustados se o
   script permitir (veja qa/tests/README.md) — a falha conhecida das 8 âncoras da privacidade (M9) não conta.
3. Houve mudança fora do escopo (arquivos ou comportamentos que o item não pedia)?
4. `npx astro check` (0/0) e `npm run build` passam?

Escreva o resultado em **/home/user/rov/qa/banca/rodada-1/revisao.md** (caminho absoluto), em português do Brasil:
veredito da revisão (APROVADA ou REPROVADA), e para cada item: resolvido? evidência (números/prints em
/tmp/revisor-r1/); problemas novos no formato `SEVERIDADE | onde | o que acontece | como reproduzir | correção
sugerida`. Só reprove por problema real e verificado. Você só revisa: não corrige código, não faz commit nem push.
