# Corretor · grupo hero-contraste (B1)
## Regras de todo corretor (obrigatórias)
- Você está na worktree **/home/user/corretor-hero-contraste** (branch própria). Leia CLAUDE.md (regras do projeto) e o veredito em
  `qa/banca/rodada-1/veredito.md` (seus itens estão lá com o detalhe e a evidência dos testadores; os relatórios
  completos estão em `qa/banca/rodada-1/*.md`).
- Corrija SÓ os itens do seu grupo: B1. Edite SÓ estes arquivos: `src/components/sections/Hero.astro` (e, se indispensável, CSS isolado do hero em `src/styles/` — sem afetar outras seções). Não refatore o resto, não mude
  design, cores da marca ou texto além do que o item pede. Todo texto vem de `src/content/copy.ts` (não edite).
- Verifique: `npx astro check` (0 erros, 0 warnings) e `npm run build` (sem warnings novos). Para testar no
  navegador, sirva o SEU build com `python3 -m http.server 4201 -d dist` (em segundo plano) e use Playwright
  (`require('playwright')`, `chromium.launch()` sem opções). NÃO use `astro preview` (ele derruba o servidor da banca
  em http://localhost:4100, que não pode parar). Scripts temporários em /tmp/corretor-hero-contraste/, nunca no repositório.
- Commits: um commit por item, com o ID no início da mensagem (ex.: `B1: ...`), terminando com a linha
  `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Adicione ao commit SÓ os arquivos que você editou
  (`git add <arquivo>`; nunca `git add -A` — `node_modules` e `public/frames|video|keyframes` são links simbólicos
  locais e não podem entrar no git). Não faça push. Não rode `npm run frames`.
- Responda no fim (português do Brasil): o que mudou por item (arquivo e linhas), como verificou (números), e o que
  não conseguiu resolver e por quê.


## Seu item
**B1 · ALTO · Contraste do texto do hero sobre o céu/nuvens.** Em `.hero__texto` (subtítulo, destaque laranja
"primeiro.", botão secundário "Falar com nosso agente agora") o contraste cai para 1,04–2,25:1 quando nuvens claras
passam atrás, no loop L0 (motor ligado) e no pôster estático (movimento reduzido), em 390 e 1440 px.
Meta: ≥ 4,5:1 para texto pequeno (subtítulo, botões) e ≥ 3:1 para texto grande (título) em TODOS os quadros.
Abordagens aceitáveis (escolha a de menor impacto visual): véu/degradê local e suave atrás do bloco de texto (sem
caixa dura), sombra de texto/halo forte, botão secundário do hero com fundo próprio (vidro escuro). O "primeiro."
laranja pode ganhar a tarja/realce que o projeto já usa (`.destaque-laranja`) ou um halo — sem trocar o laranja
`#FF6A00` nem a tipografia. Mude a variante do botão SÓ no hero (não altere `Botao.astro`).
Verifique medindo: com Playwright, abra a página no topo em 390×844 e 1440×900 (motor ligado, espere alguns
segundos do loop; e com `reducedMotion: 'reduce'`), esconda o texto em memória, amostre a cor do fundo atrás de cada
linha (mínimo e médio) e calcule o contraste WCAG. Relate os números antes/depois.
