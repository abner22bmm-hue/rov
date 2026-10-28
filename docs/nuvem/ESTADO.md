# Viagem 3D — estado do despacho na nuvem

Atualizado pelo orquestrador a cada passo. Horários em UTC.

## Resumo (topo: pronto, falta, próximo comando)

- Pronto: `tela` integrada em `feat/porta-3d` (merge `0ecb083`, revisão PASS).
- Falta: `robos`, `ambiente`, `porta` (onda 1), `integracao` (onda 2), `estacoes` (onda 3), verificação final.
- Próximo comando: `/goal` (ver `docs/nuvem/PLANO-ORQUESTRADOR.md`, seção 11).

## Tarefas

| Tarefa | Status | Construtor | Último commit | Veredito | Correções | Hora | Nota |
|---|---|---|---|---|---|---|---|
| tela | integrada | GPT 6.1 Sol + Opus 5.5 | `e0b1788` (merge `0ecb083`) | PASS | 0 | 28/10 11:29 | 3 notas baixas, abaixo |
| robos | código sem verificação | GPT 6.1 Sol (local) | topo do branch | — | 0 | — | 7 arquivos commitados como o GPT entregou |
| ambiente | código parcial | GPT 6.1 Sol + Opus 5.5 parcial | topo do branch | — | 0 | — | continuação Opus interrompida (+502/−201 em 4 arquivos) |
| porta | código sem relatório | Opus 5.5 (local) | topo do branch | — | 0 | — | `8fa4cc2` + ajuste do check; verificação não confirmada |
| integracao | planejada | — | — | — | 0 | — | onda 2 |
| estacoes | planejada | — | — | — | 0 | — | onda 3 |

## Notas herdadas

- Revisão da `tela` (notas baixas, para a `integracao` considerar dentro dos próprios arquivos): no alto e no médio, ~94 MB de textura (usar as de 720 px no médio ou limitar a altura); em t = 1 a viagem termina no rodapé da página Contato (terminar numa chamada para ação); `AbortSignal.any` em `src/scripts/viagem/tela.js:850` sem teste de suporte (fora do escopo das tarefas restantes: só registrar).
- `robos`: o GPT mediu a cinemática fora do navegador (maior salto de velocidade 81,8°/s, limite 90°/s); build e links passaram; sem Chrome, sem prints, sem GPU, sem descarte medido.
- Folhas de teste dos clipes (`folhas/`) ficaram no PC; as métricas estão em `docs/nuvem/referencias/retarget-metricas.json`.
- Briefs em `docs/nuvem/briefs/` = briefs aprovados com caminhos e comandos trocados para Linux; escopo e critérios iguais.

## Perguntas ao usuário

- (28/10 08:29, herdada) O telão mostra a página real de Soluções, com "50% na entrada e 50% antes da publicação" (condição de pagamento que já está no site, não resultado). Padrão: manter. Se não quiser, a `estacoes` ou uma tarefa extra corta essa faixa.

## Pendências para o PC do usuário (sem GPU na nuvem)

Lista preenchida pelo orquestrador: por tarefa, o comando exato (Windows) da rodada com placa de vídeo e as metas de desempenho que só a placa AMD mede.
