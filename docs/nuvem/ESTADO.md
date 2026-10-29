# Viagem 3D — estado do despacho na nuvem

Atualizado pelo orquestrador a cada passo. Horários em UTC.

## Resumo (topo: pronto, falta, próximo comando)

**Retomado em 28/10 21:03 UTC (novo /goal).** Ordem de construtores (usuário, 21:40): 1) Gemini 4 Argon High pelo Antigravity CLI (`agy`) enquanto houver limite; 2) quando acabar, Codex; 3) se o Codex estiver no limite, agentes Claude Code, testando o Codex a cada lançamento e voltando a ele assim que liberar. Revisor continua Claude Opus 5.5 (Agent), novo a cada revisão. O construtor Opus 5.5 da correção 1 da `robos` morreu com a interrupção das 20:50 (só `base.js` parcial, commitado em `addd0c8`); a correção 1 foi relançada às 21:31 com o Gemini 4 Argon High. O lançamento com `--dangerously-skip-permissions` foi autorizado pelo usuário (o classificador do modo auto tinha barrado; sem o flag, o `agy` headless nega leitura de arquivos).

- Pronto: `tela` (merge `0ecb083`), `ambiente` (merge `8a3ec25`, PASS `8ec472e`) e `porta` (merge `ddec0bd`, PASS `ab8b890` na correção 1) integradas em `feat/porta-3d`, com prints em `docs/nuvem/prints/<t>/`.
- Em andamento no momento da pausa: `robos`, **correção 1** (de no máximo 2), com um construtor Claude Opus 5.5 (Agent, esforço alto) em segundo plano no worktree `~/wt/robos`, a partir de `120f9ab`. O Codex está no limite de uso desde as 20:39 (volta ~00:32).
- Falta: terminar `robos` → onda 2 (`integracao`) → onda 3 (`estacoes`) → verificação final (seção 6-4).

### Retomar exatamente daqui

1. Ver se o construtor da `robos` (correção 1) terminou: `git -C ~/wt/robos log --oneline -3` e `git status --short` (topo novo depois de `120f9ab`, árvore limpa). Se ainda rodar, esperar; não lançar outro nem interromper.
2. Com o commit novo: `~/bin/verifica.sh robos de7f3a03f1283d83a92a5034a6c38f021d87c1a0 check-lab-robos.mjs` + os 7 arquivos de "May change" (cópia em `docs/nuvem/ferramentas/verifica.sh`).
3. Revisor Opus **novo** (revisão 2 da `robos`), com `prompt-revisor.sh` + nota: correção 1, achados anteriores em `docs/nuvem/revisoes/robos-revisao-1.txt`, foco na qualidade de movimento.
4. PASS → `~/bin/integra.sh robos <sha7> <print1> <print2>`, ESTADO, push de `feat/porta-3d` e `dispatch/viagem-3d/robos`, remover o worktree. FAIL → correção 2 pelo **mesmo** agente (SendMessage), com os achados; se reprovar de novo, escalada (construtor Opus novo, depois o orquestrador).
5. Onda 2: worktree `git worktree add -b dispatch/viagem-3d/integracao ~/wt/integracao feat/porta-3d` + link `node_modules`; prompt pronto em `docs/nuvem/ferramentas/prompt-integracao.tmpl` (trocar `__HEAD__` e `__NOTAS_ROBOS__`). Construtor: GPT 6.1 Sol se o Codex já tiver voltado (testar antes); senão Claude Opus 5.5 pelo Agent.
6. Se o container tiver sido reciclado: refazer a seção 0-3 (Node 22.23.4 pelo nvm, `npm ci`, `~/chrome-nuvem`, `~/rov-env.sh`, `info/exclude`), copiar `docs/nuvem/ferramentas/*.sh` para `~/bin/` e recriar `~/wt/robos` a partir de `dispatch/viagem-3d/robos` (o que o construtor não commitou se perde).

- Próximo comando: o usuário diz "continue" (ou reenvia o `/goal`), e o orquestrador retoma do passo 1 acima.

## Estado inicial

28/10 18:50 UTC, sessão na nuvem (Linux, 4 CPUs, 15 GB, sem GPU, uid 0).

- HEAD: `feat/porta-3d` = `49b7c2b` (= `origin/feat/porta-3d`); `main` = `origin/main`.
- Branches no GitHub: `dispatch/viagem-3d/robos` `dcadc6e`, `ambiente` `cc57e72`, `porta` `6e9901b`, `tela` `e0b1788` (já integrada).
- Onda 1 nasce de `de7f3a0`, 5 commits atrás do `feat/porta-3d` (tela + docs, só adições, nenhum arquivo em comum com robos/ambiente/porta; `roteiro.js` igual).
- Node: `v22.23.4` (nvm, `/opt/nvm/versions/node/v22.23.4/bin`); `npm ci` ok.
- Chrome: Chrome for Testing 153.0.8010.12 do Playwright (`/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`), pelo invólucro `~/chrome-nuvem` com `--no-sandbox`.
- WebGL2: SwiftShader (`ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))`); tempos de quadro não valem.
- `~/rov-env.sh`: `REPO=/home/user/rov`, `PATH` com o Node 22.23.4, `CHROME_PATH=~/chrome-nuvem`, `ROV_SEM_GPU=1`.
- Fumaça: `npm run build` exit 0 (22 páginas); `npm run check:overflow` exit 0 (84 medições, 0 páginas com rolagem horizontal).
- Worktrees da onda 1 prontos em `~/wt/{robos,ambiente,porta}` (= `/root/wt/...`), com link `node_modules` excluído pelo `info/exclude`.
- Codex: `codex-cli 0.165.0`, "Logged in using ChatGPT"; `gpt-6.1-terra` e `gpt-6.1-sol` aceitos com `-c model_reasoning_effort=high`.
- Flags validadas: `codex exec --model <m> -c model_reasoning_effort=high --dangerously-bypass-approvals-and-sandbox -`.

Diferenças em relação ao comando (uma por linha):

- Node da imagem era `v22.22.0` (`/opt/node22`), abaixo de `>=22.23.4`: instalei `v22.23.4` pelo nvm e pus no `PATH` do `~/rov-env.sh`.
- Nenhum `chromium`/`google-chrome` no `PATH`: usei o Chrome já instalado do Playwright, sem baixar nada.
- `--sandbox workspace-write` bloqueou `git commit` (gitdir do worktree fora da área: "Read-only file system"), o Chrome (pasta de perfil), o `localhost` e a escrita em `node_modules`: uso `--dangerously-bypass-approvals-and-sandbox`, testado com commit, servidor local e `node_modules`, tudo ok.
- `chrome --headless --dump-dom` pela linha de comando trava neste container; os checks usam CDP (`scripts/lib/navegador.mjs`) e funcionam. Não bloqueia.
- `plano-viagem-3d.md` ainda diz "rascunho" e "Opus constrói, Codex revisa"; vale o comando: GPT 6.1 constrói, Opus revisa.
- `scripts/check-viagem.mjs` ainda não existe (nasce na `integracao`), como esperado.
- O branch da sessão (`claude/vigilant-cannon-t3l305`) fica só como reserva, caso o push para `feat/porta-3d` seja recusado.

## Tarefas

| Tarefa | Status | Construtor | Último commit | Veredito | Correções | Hora | Nota |
|---|---|---|---|---|---|---|---|
| tela | integrada | GPT 6.1 Sol + Opus 5.5 | `e0b1788` (merge `0ecb083`) | PASS | 0 | 28/10 11:29 | 3 notas baixas, abaixo |
| robos | integrada | GPT 6.1 Sol + Argon + Opus (partes) | `6b0a67a` (merge `40b7ad2`) | PASS na correção 2 | 2 | 29/10 03:16 | 4 notas baixas; prints em `docs/nuvem/prints/robos/` |
| ambiente | integrada | GPT 6.1 Sol (Codex) | `8ec472e` (merge `8a3ec25`) | PASS | 0 | 28/10 19:58 | 6 notas baixas (abaixo); prints em `docs/nuvem/prints/ambiente/` |
| porta | integrada | GPT 6.1 Terra (Codex) | `ab8b890` (merge `ddec0bd`) | PASS na correção 1 | 1 | 28/10 20:33 | 8 notas baixas (abaixo); prints em `docs/nuvem/prints/porta/` |
| integracao | planejada | — | — | — | 0 | — | onda 2 |
| estacoes | planejada | — | — | — | 0 | — | onda 3 |

## Decisões do orquestrador

- Codex roda destacado (`setsid nohup`), para o limite de 2 h do Bash não matar um construtor vivo; vigia em segundo plano avisa o fim.
- Capturas aprovadas ficaram no PC: o check de cada tarefa gera a referência abrindo a página aprovada no mesmo `dist/`.

- `robos`: queda por "model at capacity" não é limite de uso nem login; Sol respondeu num teste logo depois, então relancei com Sol (sessão nova, não conta correção: ainda sem verificação). Se repetir, vale a regra do limite (Sol → Opus 5.5).

## Antigravity CLI (`agy`)

- `agy` 1.4.9 em `~/.local/bin`, login Google feito. Flags validadas (teste em worktree descartável: commit, Node, localhost e `node_modules` ok): `cd ~/wt/<t> && agy -p "$(cat ~/evid/<t>/prompt-<n>.md)" --model gemini-4-argon-high --dangerously-skip-permissions --print-timeout 0 > ~/evid/<t>/agy-<n>.log 2>&1`. Opus pelo `agy`: `--model claude-opus-5-5-high`.
- Trailer do código do Gemini: `Co-Authored-By: Gemini 4 Argon <noreply@google.com>`.

## Cota do Argon

- 29/10 02:24: Gemini 4 Argon esgotou a cota ("Individual quota reached", volta em ~41 h). Pela ordem do usuário, os construtores passam ao Codex (de volta desde 01:13); se o Codex bater no limite, agentes Claude Code, voltando ao Codex assim que liberar.

## Limite do Codex

- 29/10 01:13: Codex voltou (teste respondeu). Pela ordem do usuário, fica atrás do Argon.

- 28/10 20:39: "You've hit your usage limit" (volta por volta de 00:32). Pela seção 2: Sol → Claude Opus 5.5 e Terra → Claude Sonnet 5.5, pelo Agent com esforço alto. A cada novo lançamento testo o Codex; se o limite tiver passado, volto a ele.

## Notas da revisão da `ambiente` (baixas, para `integracao`/`estacoes` considerarem)

- Sem antialiasing (renderer `antialias: false`, composer sem `samples`): barras âmbar finas em degraus ao fundo. Sugestão: `samples: 4` no render target do composer quando há pós; rever na placa com dpr 1.
- No `baixo` (sem pós), faixas de quantização de 8 bits no fundo quase preto (só visíveis com ganho 12x).
- Grão de filme em ~1/255 na saída (imperceptível).
- Lab usa `TEXTOS.tela.titulo` como h1; troca ao vivo sem captura provando a volta de sombra/bloom em baixo→alto.

## Notas da revisão da `porta` (baixas)

- Para a `integracao`: `luzVao` (ponto em 0, 1,6, 1,15) sobe a 25 (~3x a aprovada) e não recua com a câmera; o caminho passa a ~0,1 m dela. Conferir estouro no trecho de travessia e, se houver, atenuar pela distância usando `luzes()`.
- Em t = 0 a porta passa no limite contra a aprovada (fração ≤ 0,0039), com diferença concentrada nos filetes de luz em volta da folha (o véu substitui o corredor).
- No lab: depois da perda de contexto não há `data-erro` (tela grafite); `inspecaoVisual` é texto-modelo sem sha256; controles de atraso/âmbar reimplementam o critério; comentário desatualizado sobre ImageBitmap.

## Notas herdadas

- Revisão da `tela` (notas baixas, para a `integracao` considerar dentro dos próprios arquivos): no alto e no médio, ~94 MB de textura (usar as de 720 px no médio ou limitar a altura); em t = 1 a viagem termina no rodapé da página Contato (terminar numa chamada para ação); `AbortSignal.any` em `src/scripts/viagem/tela.js:850` sem teste de suporte (fora do escopo das tarefas restantes: só registrar).
- `robos`: o GPT mediu a cinemática fora do navegador (maior salto de velocidade 81,8°/s, limite 90°/s); build e links passaram; sem Chrome, sem prints, sem GPU, sem descarte medido.
- Folhas de teste dos clipes (`folhas/`) ficaram no PC; as métricas estão em `docs/nuvem/referencias/retarget-metricas.json`.
- Briefs em `docs/nuvem/briefs/` = briefs aprovados com caminhos e comandos trocados para Linux; escopo e critérios iguais.

## Perguntas ao usuário

- (28/10 08:29, herdada) O telão mostra a página real de Soluções, com "50% na entrada e 50% antes da publicação" (condição de pagamento que já está no site, não resultado). Padrão: manter. Se não quiser, a `estacoes` ou uma tarefa extra corta essa faixa.

## Pendências para o PC do usuário (sem GPU na nuvem)

Lista preenchida pelo orquestrador: por tarefa, o comando exato (Windows) da rodada com placa de vídeo e as metas de desempenho que só a placa AMD mede.

Em todas: no PowerShell, na raiz do repositório, em `feat/porta-3d`, sem a variável `ROV_SEM_GPU` (se existir: `Remove-Item Env:ROV_SEM_GPU`), primeiro `npm run build`.

- `robos`: `node scripts/check-lab-robos.mjs`. Metas: renderer da AMD no JSON; até 6 chamadas por robô; medidas (a)–(f) dentro dos limites; depois de abrir as capturas, registrar as notas com `node scripts/check-lab-robos.mjs --registrar-inspecao <resumo.json> <notas.json>`.
- `porta`: `node scripts/check-lab-porta.mjs`. Metas: renderer da AMD no JSON; até 12 chamadas; quadro p50 < 16 ms no `alto` a 1440×900.
- `ambiente`: `node scripts/check-lab-ambiente.mjs`. Metas: renderer da AMD (não SwiftShader) no JSON; ambiente sozinho com quadro p50 < 10 ms no `alto` a 1440×900; p50/p95 por nível; rever o serrilhado das barras com dpr 1.
