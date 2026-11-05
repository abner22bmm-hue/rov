# Corretor · grupo ancora-mobile (B4) · banca rodada 2

## Regras de todo corretor (obrigatórias)
- Você está na worktree **/home/user/corretor-ancora-mobile** (branch própria). Leia CLAUDE.md e o veredito em
  `qa/banca/rodada-2/veredito.md` (seu item B4 com a evidência; relatórios completos em `qa/banca/rodada-2/*.md`).
  Contexto da correção anterior (B2) em `qa/banca/rodada-1/veredito.md` e `revisao.md`.
- Corrija SÓ o B4. Edite SÓ: `src/scripts/effects/cenas.ts` e `src/scripts/engine/motor.ts` (só o necessário). Não
  refatore o resto, não mude design nem texto.
- Verifique: `npx astro check` (0 erros, 0 warnings) e `npm run build` (sem warnings novos). Para testar no
  navegador, sirva o SEU build com `python3 -m http.server 4204 -d dist` (em segundo plano) e use Playwright
  (`require('playwright')`, `chromium.launch()` sem opções). NÃO use `astro preview` (derruba o servidor da banca em
  http://localhost:4100). Scripts temporários em /tmp/corretor-ancora-mobile/, nunca no repositório. Há um teste
  pronto: `qa/tests/regressao-rodada2.mjs` (veja `qa/tests/README.md` para apontar para a sua porta).
- Commits: um commit com `B4:` no início da mensagem, terminando com a linha
  `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Adicione SÓ os arquivos que editou (`git add <arquivo>`;
  nunca `git add -A` — `node_modules` e `public/frames|video|keyframes` são links locais). Não faça push. Não rode
  `npm run frames`.
- Responda no fim (português do Brasil): o que mudou (arquivo e linhas), como verificou (números), e o que não
  conseguiu resolver e por quê.

## Seu item: B4 · ALTO · Âncora direta ainda esconde conteúdo
1. **Celular (390×844 e 768×1024):** `/#problema` e `/#a-rov` usam `.cena--mobile-topo` (só o bloco de topo fica
   preso no celular). `pousarNaAncora` (`cenas.ts:282`) e `irPara` (`motor.ts:738`) só consideram `.cena--ativa`,
   então a âncora pousa no início do percurso: "Ninguém respondeu.", "Em segundos." e as mensagens do cliente ficam
   `opacity: 0`. Corrija para pousar no fim do percurso preso do topo, com a revelação concluída (tudo o que aquela
   timeline revela com opacidade 1).
2. **Desktop 1440×900:** `/#pra-quem` pousa em y≈41304, mas o fim da cena fica em ≈42720 depois que o layout termina
   de se reconstruir (o pouso foi calculado antes da medida final). Reaplique o pouso depois da última reconstrução
   (alturas finais de cenas e zonas: ResizeObserver/refresh do ScrollTrigger/`medir()` do motor), sem laço e sem salto
   visível, e só enquanto a pessoa não rolou por conta própria.
Verifique em contexto novo (aba nova) e esperando 3,5 s: todas as âncoras do menu (`#problema`, `#a-rov`, `#modulos`,
`#como-funciona`, `#solucoes`, `#por-que`, `#pra-quem`, `#perguntas`, `#contato`, `#inicio`) em 390×844, 768×1024 e
1440×900 — nenhum título, card, mensagem ou item da seção alvo com opacidade < 0,99 na tela. E confirme que o clique
no menu (desktop e gaveta do celular) continua igual.
