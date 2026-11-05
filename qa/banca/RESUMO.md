# Banca de testes — resumo final (05/11/2026)

**Veredito final: APROVADO na rodada 3** (última permitida). Nenhum item GRAVE ou ALTO aberto. Branch:
`qa/banca-2026-11-05`; código testado na rodada final: commit `bd5100c` (o mesmo que foi juntado na
`claude/festive-meitner-iw03tk` antes do v11).

## Como a banca rodou
- **Testadores** (só testam e relatam; formato `SEVERIDADE | onde | o que acontece | como reproduzir | correção`):
  hacker, usuário confuso, usuário mais velho, programador sênior e testador, cada um numa worktree própria, contra o
  build de produção servido em `http://localhost:4100`, em 390/768/1440 px.
  - Rodadas 1 e 2: **GPT 6.1 Sol** (`codex exec`, raciocínio alto).
  - Rodada 3: **Gemini 3.8 Flash High** (`agy`), por pedido do Tony às ~02h45 UTC (o Codex tinha batido o limite de uso
    logo no início da rodada; a retomada agendada foi cancelada).
- **Chefe:** o orquestrador escreve o veredito; só GRAVE/ALTO bloqueiam; MÉDIO/BAIXO vão para
  `melhorias-sugeridas.md`.
- **Correção:** Sonnet 5.5 por grupo de arquivos sem interseção, um commit por item com o ID.
- **Revisão:** um Sonnet novo, que não corrigiu, confere num build próprio → `revisao.md`.

## Correções por rodada
| Rodada | Veredito | Itens que bloquearam | Correção (commits) | Revisão |
|---|---|---|---|---|
| 1 | REPROVADO | **B1** ALTO — contraste do texto do hero sobre o céu; **B2** ALTO — abrir por âncora direta escondia o conteúdo da cena; **B3** ALTO — ligar "reduzir movimento" no meio da visita deixava o hero invisível | B1 `d869c5d`, `732c1d0` · B2 `eedad24` · B3 `5713d46` | APROVADA (`rodada-1/revisao.md`) |
| 2 | REPROVADO | **B4** ALTO — âncora direta ainda escondia conteúdo no celular (topo preso de `#problema`/`#a-rov`) e em `#pra-quem` no desktop (continuação do B2) | B4 `8820440` | APROVADA (`rodada-2/revisao.md`; 30/30 aberturas) |
| 3 | **APROVADO** | nenhum | — | — |

Regressão final (rodada 3): B1 4,51:1 no pior ponto (texto grande, meta 3:1) · B2 21/21 · B3 9/9 · B4 17/17
(`qa/tests/regressao-rodada3.mjs`, novo). Suítes: responsivo/acessibilidade 94/94, formulário 13/13; 0 erros de
console; `npm audit` 0 vulnerabilidades.

## Lighthouse (13.6.0, build local)
| Momento | Mobile (Perf / Acess. / Boas práticas / SEO) | Desktop | LCP mobile |
|---|---|---|---|
| Antes das correções (rodada 1) | **87** / 100 / 100 / 100 | 99 / 100 / 100 / 100 | 3,32 s |
| Rodada 2 | **89** / 100 / 100 / 100 | 99 / 100 / 100 / 100 | 3,32 s |
| Rodada 3 (final) | **90** / 100 / 100 / 100 | 99 / 100 / 100 / 100 | 3,4 s |

Meta de Performance mobile ≥ 85 atingida em todas as rodadas. As medições da rodada 3 foram feitas com outros testes
rodando na mesma máquina.

## Pendências e porquê
- **MÉDIO e BAIXO não foram corrigidos na banca** (regra: só GRAVE/ALTO bloqueiam). Estão em
  `qa/banca/melhorias-sugeridas.md`: M1–M23 e L1–L14. Os mais visíveis para quem usa o site:
  - M16/M17: véu do hero (introduzido pelo B1) e botão principal com 3,40:1 — a decidir no redesenho do v11 (o Tony
    liberou tirar o véu, desde que o contraste AA do hero continue passando).
  - M9: 8 links da política de privacidade para âncoras que não existem (única falha conhecida da suíte).
  - M10/M7/M8/L9: histórico, recarregar e girar o celular em algumas seções.
  - M15: LCP do celular acima de 2,5 s.
- Vários itens do motor e das cenas (M2, M21–M23, L5–L7, M20) tocam código que o v11 vai reescrever; revalidar
  depois do v11.

## Arquivos
- Relatórios: `qa/banca/rodada-{1,2,3}/*.md`; vereditos em `veredito.md`; revisões em `revisao.md`.
- Prompts: `qa/banca/prompts/` (`*-r2.md`, `*-r3.md`, corretores e revisores).
- Testes: `qa/tests/` (`node qa/tests/run.mjs`; ver `qa/tests/README.md`).
- Decisões e bloqueios da noite: `DECISIONS.md` e `BLOCKERS.md`.
