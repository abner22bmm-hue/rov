# Viagem 3D — lançamentos de agentes

Um registro por lançamento (Codex ou Agent). Horários em UTC. Logs em `~/evid/<t>/` na máquina da nuvem.

| Hora | Tarefa | Modelo | Papel | Log ou id |
|---|---|---|---|---|
| 28/10 18:45 | teste de ambiente | GPT 6.1 Terra | teste do sandbox `workspace-write` (git status, node -v) | `~/evid/inicial/codex-terra-ws.log` |
| 28/10 18:46 | teste de ambiente | GPT 6.1 Sol | teste do sandbox `workspace-write` (commit, Chrome, localhost, node_modules: bloqueados) | `~/evid/inicial/codex-sol-ws.log` |
| 28/10 18:48 | teste de ambiente | GPT 6.1 Terra | teste do `--dangerously-bypass-approvals-and-sandbox` (tudo ok) | `~/evid/inicial/codex-terra-bypass.log` |
| 28/10 18:51 | robos | GPT 6.1 Sol (`gpt-6.1-sol`, high) | construtor, rodada 1 | `~/evid/robos/codex-1.log` |
| 28/10 18:51 | ambiente | GPT 6.1 Sol (`gpt-6.1-sol`, high) | construtor, rodada 1 | `~/evid/ambiente/codex-1.log` |
| 28/10 18:51 | porta | GPT 6.1 Terra (`gpt-6.1-terra`, high) | construtor, rodada 1 | `~/evid/porta/codex-1.log` |
| 28/10 19:39 | porta | Claude Opus 5.5 (Agent, high) | revisor 1 de `c07358b` | prompt `~/evid/porta/revisor-1.md` |
| 28/10 19:40 | robos | GPT 6.1 Sol (`gpt-6.1-sol`, high) | construtor, rodada 1b (a 1 caiu: "model at capacity") | `~/evid/robos/codex-2.log` |
| 28/10 19:44 | porta | GPT 6.1 Terra (`gpt-6.1-terra`, high) | construtor, correção 1 | `~/evid/porta/codex-2.log` |
| 28/10 19:45 | ambiente | Claude Opus 5.5 (Agent, high) | revisor 1 de `8ec472e` | prompt `~/evid/ambiente/revisor-1.md` |
| 28/10 19:41 | robos | (teste) GPT 6.1 Sol | teste de capacidade antes de relançar (respondeu "ok") | — |
| 28/10 20:19 | porta | Claude Opus 5.5 (Agent, high) | revisor 2 de `ab8b890` (correção 1) | prompt `~/evid/porta/revisor-2.md` |
| 28/10 20:27 | robos | Claude Opus 5.5 (Agent, high) | revisor 1 de `120f9ab` | prompt no transcript do orquestrador (modelo `~/bin/prompt-revisor.sh` + nota de movimento) |
| 28/10 20:39 | robos | GPT 6.1 Sol (`gpt-6.1-sol`, high) | construtor, correção 1 | `~/evid/robos/codex-3.log` |
| 28/10 20:39 | robos | GPT 6.1 Sol | construtor, correção 1: recusado na largada ("You've hit your usage limit", volta ~00:32) | `~/evid/robos/codex-3.log` |
| 28/10 20:42 | robos | Claude Opus 5.5 (Agent, high) | construtor, correção 1 (regra do limite: Sol → Opus) | prompt `~/evid/robos/prompt-3-claude.md` |
| 28/10 20:50 | robos | Claude Opus 5.5 (Agent) | construtor da correção 1 morreu com a interrupção da sessão; `base.js` parcial commitado em `addd0c8` | — |
| 28/10 21:31 | robos | Gemini 4 Argon High (`agy`, `gemini-4-argon-high`) | construtor, correção 1 (retomada de `addd0c8`) | `~/evid/robos/agy-4.log`; log do agy em `~/.gemini/antigravity-cli/log/` |
| 29/10 01:06 | robos | Gemini 4 Argon High (`agy`) | correção 1 terminou: `16e548d`, árvore limpa (a sessão do orquestrador reiniciou no meio; o construtor concluiu) | `~/evid/robos/agy-4.log` |
| 29/10 01:13 | (teste) | GPT 6.1 Sol | teste do Codex depois do limite: respondeu "ok" (voltou; fica de reserva atrás do Argon, pela ordem do usuário) | — |
| 29/10 01:17 | robos | Claude Opus 5.5 (Agent, high) | revisor 2 de `16e548d` (correção 1) | prompt no transcript (modelo `prompt-revisor.sh` + nota) |
| 29/10 01:26 | robos | Gemini 4 Argon High (`agy`) | construtor, correção 2 (última antes da escalada) | `~/evid/robos/agy-5.log` |
| 29/10 02:24 | robos | Gemini 4 Argon High (`agy`) | correção 2 parou: "Individual quota reached" (volta em ~41 h); parcial commitado em `af16a9f` | `~/evid/robos/agy-5.log` |
| 29/10 02:32 | robos | GPT 6.1 Sol (`gpt-6.1-sol`, high) | construtor, termina a correção 2 a partir de `af16a9f` | `~/evid/robos/codex-6.log` |
| 29/10 02:56 | robos | GPT 6.1 Sol (Codex) | correção 2 concluída: `6b0a67a`, árvore limpa | `~/evid/robos/codex-6.log` |
| 29/10 03:07 | robos | Claude Opus 5.5 (Agent, high) | revisor 3 de `6b0a67a` (correção 2) | prompt no transcript (modelo `prompt-revisor.sh` + nota) |
| 29/10 03:13 | integracao | GPT 6.1 Sol (`gpt-6.1-sol`, high) | construtor, rodada 1 (onda 2; Argon sem cota) | `~/evid/integracao/codex-1.log` |
| 29/10 03:38 | integracao | GPT 6.1 Sol (Codex) | rodada 1 parou: "You've hit your usage limit" (volta 05:51); 3 arquivos commitados em `6775fcf` | `~/evid/integracao/codex-1.log` |
| 29/10 03:45 | integracao | Claude Opus 5.5 (Agent, high) | construtor, continua de `6775fcf` (Codex no limite) | prompt `~/evid/integracao/prompt-2-claude.md` |
| 29/10 ~04:25 | integracao | Claude Opus 5.5 (Agent) | parou no limite de 5 h do Claude; parcial commitado em `6b271a6` | — |
| 29/10 09:33 | integracao | GPT 6.1 Sol (`gpt-6.1-sol`, high) | construtor, continua de `6b271a6` (Codex de volta) | `~/evid/integracao/codex-3.log` |
| 29/10 10:19 | integracao | GPT 6.1 Sol (Codex) | parou no limite de uso (volta 14:32), no meio da verificação final; parcial em `d89f643`; check órfão encerrado | `~/evid/integracao/codex-3.log` |
| 29/10 10:24 | integracao | Claude Opus 5.5 (Agent, high) | construtor, continua de `d89f643` | prompt `~/evid/integracao/prompt-4-claude.md` |
| 29/10 10:51 | integracao | Claude Opus 5.5 (Agent) | terminou sem mudar código: `d89f643` passa a Verification dele (8/8 exit 0); notas em `notas-viagem.json` no scratchpad | — |
| 29/10 11:09 | integracao | Claude Opus 5.5 (Agent, high) | revisor 1 de `d89f643` | prompt no transcript (modelo `prompt-revisor.sh` + nota) |
| 29/10 11:20 | integracao | Claude Opus 5.5 (Agent, mesmo construtor via SendMessage) | correção 1 (Codex no limite até 14:32) | achados `docs/nuvem/revisoes/integracao-revisao-1.txt` |
| 29/10 12:15 | integracao | Claude Opus 5.5 (Agent) | correção 1 concluída: `a930d8c` | — |
| 29/10 12:38 | integracao | Claude Opus 5.5 (Agent, high) | revisor 2 de `a930d8c` (correção 1) | prompt no transcript |
| 29/10 12:53 | estacoes | Claude Sonnet 5.5 (Agent, high) | construtor, rodada 1 (onda 3; Codex no limite até 14:32 → regra Terra → Sonnet) | prompt `~/evid/estacoes/prompt-1-claude.md` |
| 29/10 15:14 | estacoes | Claude Sonnet 5.5 (Agent) | parou com a interrupção da conversa; parcial (14 WebP + código) commitado em `fe169ab` | — |
| 29/10 15:18 | estacoes | GPT 6.1 Terra (`gpt-6.1-terra`, high) | construtor, continua de `fe169ab` (Codex de volta) | `~/evid/estacoes/codex-2.log` |
| 29/10 16:14 | estacoes | GPT 6.1 Terra (Codex) | rodada concluída: `38eaac2`, árvore limpa | `~/evid/estacoes/codex-2.log` |
| 29/10 16:41 | estacoes | Claude Opus 5.5 (Agent, high) | revisor 1 de `38eaac2` (check-viagem estourou o prazo de 19 min na verificação) | prompt no transcript |
| 29/10 16:49 | estacoes | GPT 6.1 Terra (`gpt-6.1-terra`, high) | construtor, correção 1 | `~/evid/estacoes/codex-3.log` |

## Rodada noturna (30/10)

Lançador: `~/evid/noite/lancar.sh` (Codex com sandbox workspace-write e git só leitura; agy em accept-edits
com lista de programas permitidos e push/merge/rm bloqueados). Logs em `~/evid/<tarefa>/`.

| Hora UTC | Tarefa | Ferramenta | Modelo | Papel | Log |
|---|---|---|---|---|---|
| 30/10 04:13 | movimento | Codex | GPT 6.1 Sol (high) | construtor | `~/evid/movimento/codex-1.log` |
| 30/10 04:13 | camera-luz | Codex | GPT 6.1 Terra (high) | construtor | `~/evid/camera-luz/codex-1.log` |
| 30/10 04:14 | cenario | agy | Gemini 3.8 Flash (high) | construtor (rodadas 1–2; cota esgotou) | `~/evid/cenario/agy-1.log`, `agy-2.log` |
| 30/10 04:22 | camera-luz | Codex | GPT 6.1 Terra (high) | construtor, rodada 2 | `~/evid/camera-luz/codex-2.log` |
| 30/10 04:48 | cenario | agy | Claude Opus 4.6 | construtor (rodadas 3–4; encerrou e cota esgotou) | `~/evid/cenario/agy-3.log`, `agy-4.log` |
| 30/10 05:01 | cenario | Claude Code (Agent) | Claude Opus 5.5 | construtor | transcrição do agente |
| 30/10 06:24 | vitrine | Claude Code (Agent) | Claude Sonnet 5.5 | construtor | transcrição do agente |
| 30/10 06:20 | luz | Claude Code (Agent) | Claude Opus 5.5 | construtor | transcrição do agente |
| 30/10 07:24 | home-3d | Claude Code (Agent) | Claude Sonnet 5.5 | construtor | transcrição do agente |
| 30/10 08:20 | final | Claude Code (Agent) | Claude Sonnet 5.5 | construtor | transcrição do agente |
| 30/10 08:57 | movimento-2 | Codex | GPT 6.1 Sol (high) | construtor | `~/evid/movimento-2/codex-1.log` |
| 30/10 09:08 | acabamento | Codex | GPT 6.1 Terra (high) | construtor | `~/evid/acabamento/codex-1.log` |
| 30/10 09:32 | transicoes | Codex | GPT 6.1 Terra (high) | construtor | `~/evid/transicoes/codex-1.log` |
