# Volta 03 — regras comuns para as tarefas de seção

Você trabalha SOMENTE na sua worktree (`/home/user/rov/.worktrees/<sua>`). Sem commit, sem push. Nunca mexa em arquivos de outra tarefa.

## Leia antes
`CLAUDE.md`, `docs/SPEC.md` (a sua seção, palavra por palavra), `docs/BRAND.md`, `src/content/copy.ts`, `src/config/site.ts`, `src/config/motion.ts`, `src/styles/tokens.css`, `src/styles/base.css` (classe `.veu`), `src/components/ui/*` (use estes componentes; não os edite) e `src/pages/index.astro`.

## Contrato de um componente de seção
- Arquivo em `src/components/sections/<Nome>.astro`. Sem props obrigatórias: lê texto de `copy` e dados/links de `site`.
- Raiz: o componente `Secao` com `id` (âncora), `secao` (SectionId de motion.ts) e `rotuloId` apontando para o `id` do título.
- Títulos com `Titulo` (h1 só no Hero; h2 nas demais; h3 nos cards). Rótulo "CAP." com `Rotulo`. Botões com `Botao`. Cards com `CardVidro`.
- **Texto sobre o vídeo:** o bloco de texto principal (rótulo + título + parágrafo) fica num contêiner com a classe global `veu` (halo de leitura). Cards já têm vidro com contraste (`--glass-card`). Cor do texto sempre por tokens (`var(--fg)`, `var(--fg-soft)`), nunca fixa — o tema (claro/azul) muda por capítulo.
- **Nenhum texto fixo** no componente: tudo de `copy` (e de `site` para números/links). Se faltar um texto de interface (ex.: rótulo de acessibilidade), acrescente a chave no lugar certo de `src/content/copy.ts` — só chaves novas, nunca mude texto existente — e diga no relatório quais chaves criou.
- **Links de WhatsApp** com `linkWhatsApp(numero, mensagem)` de `site.ts`; mensagens com marcadores via `preencher()`.
- **Layout:** responsivo de 360 a 1920 px; mobile primeiro; nada de rolagem horizontal; área de toque ≥ 44 px. A seção ocupa no mínimo uma tela (`Secao` já faz isso). Composição editorial: texto à esquerda no desktop (o vídeo tem a andorinha à direita na maioria dos quadros), largura de texto ~36–40rem.
- **Animação:** nenhuma por enquanto (fase 1 é estática). Deixe os ganchos: cada card/item que deve "entrar" depois ganha `data-entra` (e, se fizer sentido, `data-entra-ordem="1..n"`). Títulos já têm `data-linha` por linha.
- **Acessibilidade:** headings em ordem, listas como `<ul>/<ol>`, foco visível (vem de base.css), `aria-*` só quando necessário. Contraste AA.
- **CSS:** escopado no componente, só tokens (nenhuma cor literal, exceto `rgba` de sombra suave). Sem Tailwind. Nada do site antigo (âmbar, preto, Fraunces, Instrument Sans).

## Para testar na sua worktree
- Edite `src/pages/index.astro` só para trocar, no array `ordem`, as entradas das SUAS seções pelo seu componente (ex.: renderize `<Hero />` no lugar do bloco provisório quando `item.id === 'inicio'`). O orquestrador refaz a integração final; esse ajuste é só para você ver o resultado.
- `npm run build` sem erro/aviso, `npm run check` 0 erros e 0 avisos.
- `node scripts/qa.mjs --out /tmp/claude-0/-home-user-rov/fe3bcb74-b324-5648-a275-c3de091e4e0c/scratchpad/qa-<sua>` → ok. **Olhe** as screenshots desktop e mobile das suas seções (Read nas PNGs) e corrija texto cortado, sobreposição, contraste ruim, rolagem horizontal.

## Relatório (curto, sem colar código)
Arquivos criados/alterados, chaves novas no copy.ts, resultado de build/check/qa, o que você viu nas screenshots e decisões tomadas.
