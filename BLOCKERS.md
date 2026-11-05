# BLOCKERS

Itens em que o trabalho travou por mais de ~30 minutos. Formato: data · item · o que travou · o que foi tentado · o que falta (e se depende do Tony).



## 2026-11-04 ~07:00 UTC · Limite de uso do Codex (GPT 6.1 Sol e Terra)
- **O que travou:** o `codex exec` responde "You've hit your usage limit … try again at 10:26 AM". A conta ChatGPT do Tony chegou ao limite do plano.
- **O que foi feito:** os papéis do GPT 6.1 (revisão de código, Hacker e Programador sênior da banca, tarefas simples) passam para Sonnet 5.5 em contexto novo (que não escreveu o código revisado) até o limite liberar. Registrado em DECISIONS.md.
- **Depende do Tony:** se quiser o GPT 6.1 na banca, aumentar o limite do plano ou rodar a banca de novo depois das 10h26.

## 2026-11-04 ~09:05 UTC · Limite de 5 horas do Claude (Sonnet) no meio da banca, rodada 2
- **O que travou:** três revisores da rodada 2 (Usuário confuso, Usuário mais velho e Programador sênior) pararam com "You've hit your 5-hour limit · resets 9:30am (UTC)".
- **O que foi feito:** às 09h31 o limite reiniciou e os três foram retomados do ponto onde pararam, com o trabalho salvo. Nada se perdeu.
- **Depende do Tony:** não.

## 2026-11-05 · Banca rodada 2 parada: limite de uso do Codex
- **O que travou:** os 5 testadores GPT 6.1 Sol (codex exec) da rodada 2 receberam "You've hit your usage limit ...
  try again at 3:28 AM" logo no início; nenhum relatório foi gerado (`qa/banca/rodada-2/` vazio).
- **Decisão:** pelo pedido do Tony, NÃO trocar os testadores por Sonnet. A rodada 2 será relançada com os mesmos
  testadores (mesmos prompts `qa/banca/prompts/*-r2.md`, worktrees recriadas) depois que o limite liberar
  (retomada agendada para ~03:35 UTC).
- **Estado:** rodada 1 completa (REPROVADO → B1–B3 corrigidos → revisão APROVADA); build atual servido em
  http://localhost:4100; branch `qa/banca-2026-11-05` enviada.
