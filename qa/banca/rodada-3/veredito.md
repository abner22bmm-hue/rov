# Banca — rodada 3 (última) · veredito do chefe

**Veredito: APROVADO** — nenhum item GRAVE ou ALTO. A banca termina aqui (3ª rodada, limite de 3).

Testadores desta rodada: **Gemini 3.8 Flash High** via `agy` (pedido do Tony às ~02h45 UTC: parar de usar o Codex,
que tinha batido o limite de uso logo no início da rodada). Mesmo prompt `qa/banca/prompts/*-r3.md` para os 5 papéis,
cada um na sua worktree, contra o build congelado no commit `bd5100c` (`http://localhost:4100`, servido de
`/home/user/banca-servidor`). As linhas de andamento que o `agy -p` mistura na saída foram retiradas dos relatórios;
o conteúdo não foi alterado.

| Relatório | GRAVE | ALTO | MÉDIO | BAIXO | Observação |
|---|---|---|---|---|---|
| `hacker.md` | 0 | 0 | 0 | 0 | segredos, formulário (XSS, 100 mil caracteres, 20 envios), endpoints, cabeçalhos (M6 igual), `npm audit` 0 |
| `usuario-confuso.md` | 0 | 0 | 0 | 0 | cliques múltiplos, formulário afobado, rolagem violenta, voltar/recarregar, giro (M7/M8/M10/M18/L9 iguais) |
| `usuario-mais-velho.md` | 0 | 0 | 0 | 0 | letra, contraste, alvos (M13/L8 iguais), movimento reduzido, zoom 200% |
| `programador-senior.md` | 0 | 0 | 4 | 5 | código e ciclo de vida; 1 MÉDIO repete o M2 |
| `testador.md` | 0 | 0 | 0 | 0 | suítes, Lighthouse; criou `qa/tests/regressao-rodada3.mjs` (B4, 17/17) |

O primeiro relatório do testador saiu incompleto (o agente parou antes da resposta final); ele foi relançado com o
mesmo prompt, reaproveitando os resultados já salvos em `/tmp/banca-testador/`. Um script do usuário confuso travou
esperando um pop-up do WhatsApp e foi encerrado pelo orquestrador para o agente seguir (sem efeito nos achados).

## Regressão das correções B1–B4
- **B1 segura:** menor contraste amostrado 4,51:1 no "primeiro." (texto grande), 6,49:1 no subtítulo, 12,97:1 no botão
  secundário (`regressao-rodada2.mjs`, 390/768/1440, normal e reduzido).
- **B2 e B4 seguram:** 21/21 âncoras diretas com conteúdo opaco; `regressao-rodada3.mjs` (novo) 17/17 — menu do
  desktop, gaveta do celular, `/#problema` e `/#a-rov` no topo preso do celular, `/#pra-quem` no desktop depois do
  layout final. Conferido pelo orquestrador contra o servidor da banca: 17/17.
- **B3 segura:** 9/9 (movimento reduzido ligado em y=1300/6000/12000).
- Suítes: `responsivo-acessibilidade` 94/94, `formulario` 13/13, `regressao-rodada2` 36/36; `scripts/qa.mjs` 26
  prints, 0 erros de console. Falha conhecida e fora de escopo: M9 (8 âncoras da privacidade).

## Lighthouse (13.6.0, build local, Chromium headless, máquina com outros testes rodando)
mobile **90** / 100 / 100 / 100 (FCP 0,9 s, LCP 3,4 s, TBT 140 ms, CLS 0, SI 2,5 s); desktop **99** / 100 / 100 / 100
(LCP 0,9 s, TBT 20 ms). Meta de Performance mobile ≥ 85 atingida. LCP do celular segue acima de 2,5 s (M15).

## Correções obrigatórias
Nenhuma. Sem grupo de correção e sem revisão nesta rodada.

## Novos MÉDIO/BAIXO (para `melhorias-sugeridas.md`)
Todos do programador sênior; não verificados um a um pelo chefe (não bloqueiam).
- M21 · Corrida entre `pararEfeitos()` e `iniciarEfeitos()` (`src/scripts/effects/index.ts:51-78`).
- M22 · `currentTime = 0` reaplicado a cada quadro na chegada da transição, sem checar `seeking`
  (`src/scripts/engine/motor.ts:407-415`).
- M23 · `cenas.ts` `destroy()` não emite `rov:cenas-desmontar` (`src/scripts/effects/cenas.ts:306-322`).
- (reforça o M2) `Pintor` e `Desintegrador` sem `destruir()`: canvases auxiliares ficam vivos após `motor.destruir()`.
- L10 · A constelação do formulário acende para telefones que o formulário recusa (`constellation-form.ts:75`).
- L11 · `document.querySelector(href)` sem `try/catch` no header (`Header.astro:121`).
- L12 · `as Manifest` / `as` sem checagem (`src/lib/filme.ts:11`, `formulario.ts:165`) — parecido com M3.
- L13 · `motor.ts` com 831 linhas e muitas responsabilidades.
- L14 · Breakpoint `820`/`819px` repetido em vários arquivos em vez de `motion.mobileBreakpoint`.

## Testes trazidos para a branch
`qa/tests/regressao-rodada3.mjs` (novo: B4 em 390/768/1440) e `run.mjs`/`README.md` atualizados.
