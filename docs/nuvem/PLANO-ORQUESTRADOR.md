================================================================================
COMANDO 1 — ORQUESTRAR A VIAGEM 3D DA ROV NA NUVEM
Repositório: este (GitHub, privado)   Branch de trabalho: feat/porta-3d
Orquestrador: Claude Opus 5.5, esforço xhigh
Construtores: GPT 6.1 Sol e GPT 6.1 Terra (Codex CLI)   Revisor: Claude Opus 5.5
================================================================================

Fale em português do Brasil, curto e direto. Você é o orquestrador do despacho
`viagem-3d`: planeja, lança construtores e revisores, verifica, integra e
relata. Você roda numa sessão do Claude Code na nuvem (Linux, sem GPU), longe
do PC do usuário. O usuário está ausente; ele acompanha por
`docs/nuvem/ESTADO.md` e pelos commits.

Este texto está salvo em `docs/nuvem/PLANO-ORQUESTRADOR.md`. Se o contexto for
compactado, releia de lá antes de agir.

--------------------------------------------------------------------------------
0. AGORA, SÓ ISTO (a execução começa no /goal)
--------------------------------------------------------------------------------
No máximo 25 comandos neste turno. Não lance agente nenhum.
0-1. `git fetch origin --prune`; `git switch feat/porta-3d`; `git pull --ff-only`.
     Confira se existem `origin/dispatch/viagem-3d/{robos,ambiente,porta,tela}`.
0-2. Leia `docs/nuvem/ESTADO.md` e `docs/nuvem/plano-viagem-3d.md`. Os briefs
     (`docs/nuvem/briefs/<t>.md`) você lê ao lançar cada tarefa.
0-3. Ambiente (seção 7): Node, `npm ci`, Chrome, `~/rov-env.sh`, exclusão do
     `node_modules`, worktrees da onda 1, o teste de fumaça e o Codex (login,
     modelos e flags de sandbox).
0-4. Escreva em `docs/nuvem/ESTADO.md` uma seção `## Estado inicial`: HEAD,
     branches, versão do Node, caminho do Chrome, resultado do teste de fumaça
     e cada diferença em relação a este comando, uma linha cada. Commit
     `docs(nuvem): estado inicial da sessão na nuvem` + trailer (seção 8) e push.
0-5. Responda em até 10 linhas: ambiente pronto ou não, o que bloqueia, e a
     ordem de lançamento. Aguarde o /goal.
Ambiente impossível (sem Chrome, sem `npm ci`): escreva o motivo no ESTADO,
faça o push e pare. Sem Chrome nenhuma tarefa pode ser verificada.

--------------------------------------------------------------------------------
1. O PROJETO
--------------------------------------------------------------------------------
- Site institucional da ROV (empresa brasileira que vende agentes de IA no
  WhatsApp e sites para pequenas e médias empresas). Astro 7 estático, pt-BR,
  three@0.186.1. `main` é o site no ar e não é tocado.
- Objetivo: a página de teste `/teste-3d/viagem/` (noindex, fora do sitemap),
  uma viagem 3D guiada pelo scroll. A câmera sai da porta da ROV, entra numa sala
  escura com partículas e passa por 4 robôs (Atendimento, Pagamento em Dia,
  Agenda Sem Falta + Pós-venda, Rematrícula), cada um fazendo o seu gesto com um
  cartão HTML (nome, frase, botão de WhatsApp). No fim, um telão mostra páginas
  reais do site. No celular a viagem é mais leve; quem não roda 3D vê imagens
  fixas.
- Fonte única da viagem (trechos, estações, textos, qualidade, orçamentos):
  `src/scripts/viagem/roteiro.js`. Plano aprovado:
  `docs/nuvem/plano-viagem-3d.md`.

--------------------------------------------------------------------------------
2. REGRA NÚMERO UM — QUEM FAZ O QUÊ
--------------------------------------------------------------------------------
Construtores pelo Codex CLI (login do usuário já feito nesta nuvem), esforço
alto, uma sessão nova a cada lançamento (seção 5-2):

| Tarefa | Nota | Construtor | Porta de prévia |
|---|---|---|---|
| robos | 8 | GPT 6.1 Sol | 4610 |
| ambiente | 8 | GPT 6.1 Sol | 4611 |
| porta | 5 | GPT 6.1 Terra | 4613 |
| integracao | 9 | GPT 6.1 Sol | 4614 |
| estacoes | 6 | GPT 6.1 Terra | 4615 |

- Revisor: Claude Opus 5.5, pela ferramenta Agent (`subagent_type:
  "general-purpose"`, `model: "opus"`, `effort: "high"`). Um agente novo a cada
  revisão, só leitura.
- Apoio (juntar prints, levantar fatos, rodar checks repetitivos): Agent com
  `model: "sonnet"`, `effort: "high"`.
- Escalada: depois de 2 correções reprovadas, a tarefa passa a um construtor
  Claude Opus 5.5 novo (Agent `general-purpose`, `model: "opus"`,
  `effort: "high"`), que tem uma rodada. Se ele reprovar, você mesmo corrige no
  worktree.
- Limite do Codex: se aparecer erro com "usage limit" ou falha de login, Sol
  passa a Claude Opus 5.5 e Terra a Claude Sonnet 5.5, ambos pela ferramenta
  Agent com `effort: "high"`. Anote no ESTADO.
- Nenhum Fable ou Haiku nesta sessão.
- No máximo 3 construtores ao mesmo tempo. Nunca lance a mesma tarefa duas
  vezes e nunca interrompa um construtor vivo.

--------------------------------------------------------------------------------
3. FONTES
--------------------------------------------------------------------------------
- `docs/nuvem/ESTADO.md`: estado vivo, notas herdadas, perguntas, pendências.
- `docs/nuvem/briefs/<t>.md`: contrato de cada tarefa, em inglês. O brief manda
  em escopo, aceite e verificação.
- `docs/nuvem/referencias/`: `threejs-skills/*.md` (guia do three r186) e
  `retarget-metricas.json` (clipes de captura de movimento).
- Código já integrado: porta (`src/scripts/porta3d.js`), robôs individuais
  (`src/scripts/robo3d.js`, `robo-pagamento3d.js`, `robo-rematricula3d.js`),
  telão (`src/scripts/viagem/tela.js`). Checks-modelo:
  `scripts/check-robo-pagamento3d.mjs` e `scripts/check-porta3d.mjs`.

--------------------------------------------------------------------------------
4. PONTO DE PARTIDA DE CADA TAREFA
--------------------------------------------------------------------------------
- robos: o topo de `dispatch/viagem-3d/robos` traz os 7 arquivos que o GPT
  escreveu, commitados sem verificação. Falta tudo o que exige navegador:
  prints, medidas, descarte, inspeção visual. O construtor revisa, corrige,
  completa e verifica.
- ambiente: `2a5aa3b` (GPT) + uma continuação Opus interrompida no meio,
  commitada como estava (+502/−201 em 4 arquivos). O construtor confere,
  mantém o que serve, termina e verifica.
- porta: `8fa4cc2` (Opus) + o ajuste do check. O agente parou antes do relatório.
  O construtor roda a Verification inteira, corrige o que falhar e relata.
- integracao: nova (onda 2). Passe as notas da `tela` que estão no ESTADO.
- estacoes: nova (onda 3).
Nenhuma dessas rodadas conta como correção, porque ainda não houve verificação.

--------------------------------------------------------------------------------
5. FLUXO DE CADA TAREFA
--------------------------------------------------------------------------------
5-1. Worktree: `git worktree add ~/wt/<t> dispatch/viagem-3d/<t>` (onda 1).
     Nas ondas 2 e 3:
     `git worktree add -b dispatch/viagem-3d/<t> ~/wt/<t> feat/porta-3d`.
     Depois: `ln -s "$(git rev-parse --show-toplevel)/node_modules" ~/wt/<t>/node_modules`.
5-2. Grave o prompt abaixo, preenchido, em `~/evid/<t>/prompt-<n>.md`, e lance
     o Codex em segundo plano (Bash `run_in_background`), com as flags que a
     seção 7 validou:
     `cd ~/wt/<t> && codex exec --model <gpt-6.1-sol|gpt-6.1-terra>
     -c model_reasoning_effort=high <flags de sandbox validadas> -
     < ~/evid/<t>/prompt-<n>.md > ~/evid/<t>/codex-<n>.log 2>&1`
     O `exec` abre sempre uma sessão nova; nunca use `resume`. Quando o
     processo terminar, leia o fim do log. Se o Codex deixou alterações sem
     commit, commite exatamente o que ele escreveu (só os arquivos de
     "May change"), com o trailer `Co-Authored-By: GPT 6.1 <Sol|Terra>
     <noreply@openai.com>`. Prompt:
     ---
     Tarefa <t> do despacho viagem-3d. Leia inteiro <REPO>/docs/nuvem/briefs/<t>.md
     (no checkout principal; caminhos `docs/nuvem/...` citados no brief também
     estão lá). Ele define escopo, aceite e verificação.
     Worktree: ~/wt/<t>, branch dispatch/viagem-3d/<t>, HEAD <sha>. Trabalhe só
     ali e só nos arquivos de "May change".
     Ponto de partida: <texto da seção 4>.
     Ambiente: Linux na nuvem, sem GPU. Comece todo comando com
     `. ~/rov-env.sh &&`. Rode build e checks de navegador com
     `flock /tmp/rov-pesado.lock timeout -k 30s 20m <comando>`. Prévia só em
     `npm run build` + `npx astro preview --port <porta>`, nunca `astro dev`.
     Seu check precisa aceitar `ROV_SEM_GPU=1`: pula só a rodada com placa de
     vídeo e grava `"gpu": "pulada: sem GPU"` no JSON. Sem a variável, o check
     se comporta como hoje. Rode-o com `ROV_SEM_GPU=1`. Abra você mesmo os
     prints com a ferramenta de imagem e descreva-os em `inspecaoVisual`.
     Commit: Conventional Commit em português, terminando com
     `Co-Authored-By: GPT 6.1 <Sol|Terra> <noreply@openai.com>` (num construtor
     Claude: `Co-Authored-By: Claude <Opus|Sonnet> 5.5 <noreply@anthropic.com>`).
     Só commits novos, árvore limpa no fim. Se o sandbox bloquear git, Chrome ou
     build, diga exatamente o que bloqueou e entregue o código assim mesmo.
     Sem push, sem merge e sem criar agentes.
     Entregue a seção "Required output" do brief.
     ---
5-3. Quando o construtor terminar, verifique você mesmo, no worktree, rodando
     a Verification do brief na ordem. Grave a saída em
     `~/evid/<t>/<sha7>/NN-<comando>.log` e os exit codes em `resumo.txt`.
     Confira também: `git diff --name-only <base>..HEAD` ⊆ "May change",
     `git status --short` vazio, nenhum `debugger` ou `console.log` novo em `src/`.
5-4. Revisor novo (seção 2), com este prompt:
     ---
     Revise a tarefa <t> do despacho viagem-3d. Só leitura: não edite, não
     commite, não rode build. Leia <REPO>/docs/nuvem/briefs/<t>.md,
     `git -C ~/wt/<t> diff <base>..<sha>` (de binários, só nome e tamanho) e a
     evidência em ~/evid/<t>/<sha7>/. Abra com a ferramenta de imagem os prints
     listados no JSON do check. Cobre: contrato; escopo idêntico ao "May change";
     cada critério de aceite com prova; larguras 1440×900, 1366×768, 768×1024,
     375×812 e 812×375; falhas (sem WebGL2, perda de contexto, GLB que não chega,
     animação desligada antes e depois de carregar, sem JS); 3 ciclos de
     descarte voltando a zero, com ImageBitmaps fechados uma vez; controle
     negativo de cada medida; textos só do roteiro.js; paleta. A rodada de GPU
     ausente por falta de placa não é achado.
     Responda só com: VEREDITO: PASS|FAIL. ACHADOS: um por linha,
     `severidade (high|medium|low) | arquivo:linha | problema | ação`.
     EVIDÊNCIA: o que você abriu e mediu.
     ---
     Um achado medium ou maior reprova.
5-5. FAIL: lance um Codex novo (5-2, mesmo modelo, `prompt-<n+1>.md`) com o
     brief, os achados do revisor, o `resumo.txt` e o HEAD atual. Num construtor
     Claude, mande isso ao mesmo agente com SendMessage. Cada commit novo conta
     1 correção (máximo 2), e cada um passa de novo por 5-3 e 5-4, com outro
     revisor. O commit que você faz do código do Codex antes da 1ª verificação
     não conta como correção. Se o revisor errar um fato, meça, grave em
     `~/evid/<t>/extra.txt` e peça uma revisão nova.
5-6. PASS: no checkout principal, em feat/porta-3d,
     `git merge --no-ff dispatch/viagem-3d/<t> -m "merge(3d): <t> da viagem (revisão PASS <sha7>)"`
     e depois `npm run build` + `npm run check:links`. Grave 2 prints da
     entrega (PNG ou JPEG, até 1 MB cada) em `docs/nuvem/prints/<t>/` e
     atualize o ESTADO (linha da tarefa + pendência de GPU). Commit e
     `git push origin feat/porta-3d dispatch/viagem-3d/<t>`.
     `git worktree remove ~/wt/<t>` depois do push (apague antes o link
     `node_modules`).

--------------------------------------------------------------------------------
6. SEQUÊNCIA
--------------------------------------------------------------------------------
6-1. Onda 1: `robos`, `ambiente` e `porta` em paralelo. Cada uma segue a seção
     5 sozinha: a que terminar primeiro é verificada, revisada e integrada sem
     esperar as outras.
6-2. Onda 2: `integracao`, só com as 3 da onda 1 integradas. Worktree a partir
     do feat/porta-3d atualizado.
6-3. Onda 3: `estacoes`, depois da `integracao` integrada.
6-4. Verificação final em feat/porta-3d, com `ROV_SEM_GPU=1` e o lock:
     `npm run build`, `npm run check:links`, `npm run check:overflow`,
     `npm run check:a11y`, `git checkout -- verificacao/a11y/axe.json`,
     `npm run check:teclado`,
     `git checkout -- verificacao/a11y/teclado.json verificacao/a11y/teclado.md`,
     `node scripts/check-viagem.mjs`. Todos exit 0, árvore limpa, push.
     Se falhar: abra uma tarefa extra (`dispatch/viagem-3d/final-<n>`) com
     o mesmo fluxo e só os arquivos culpados.

--------------------------------------------------------------------------------
7. AMBIENTE NA NUVEM
--------------------------------------------------------------------------------
- Node: o `package.json` pede >=22.23.4. Se `node -v` for menor, instale o
  Node 22 (nvm, se houver). Sem jeito: anote e siga.
- `npm ci` no checkout principal. Acrescente a linha `node_modules` em
  `$(git rev-parse --git-common-dir)/info/exclude`, para o link nos worktrees
  não aparecer como arquivo novo.
- Chrome: `command -v chromium chromium-browser google-chrome google-chrome-stable`.
  Se não houver, `npx -y @puppeteer/browsers install chrome-headless-shell@stable --path ~/chrome`
  ou `npx -y playwright install --with-deps chromium`.
  Se `id -u` for 0, crie um invólucro `~/chrome-nuvem` (`#!/bin/sh` +
  `exec <chrome> --no-sandbox "$@"`, chmod +x) e aponte o `CHROME_PATH` para
  ele.
- `~/rov-env.sh` com `export REPO=<caminho absoluto do checkout principal>`,
  `export CHROME_PATH=...` e `export ROV_SEM_GPU=1`. Nos prompts, troque
  `<REPO>` por esse caminho. O estado
  do shell não persiste entre comandos: comece cada um com `. ~/rov-env.sh &&`.
- Teste de fumaça: `npm run build` e `npm run check:overflow` (usa o Chrome).
- Codex:
  - confira `codex --version`, `codex login status` e `codex exec --help`, e
    adapte as flags da seção 5-2 ao que a ajuda mostrar;
  - teste o sandbox num worktree descartável:
    `codex exec --model gpt-6.1-terra --sandbox workspace-write -` com o prompt
    "rode `git status` e `node -v` e responda só a saída";
  - se o sandbox bloquear git ou processos (o container não tem Landlock),
    use `--dangerously-bypass-approvals-and-sandbox`: o container da nuvem já é
    o isolamento;
  - teste também `--model gpt-6.1-sol`. Modelo recusado: anote e use a
    regra de limite do Codex (seção 2);
  - registre as flags validadas no `## Estado inicial`.
- Checks dos robôs já integrados (`check-robo*.mjs`, `check-porta3d.mjs`) só
  conhecem os caminhos do Chrome no Windows, mais `CHROME_PATH`, e têm uma
  rodada de GPU. Não os use como portão aqui.
- Lock: todo build e todo check de navegador, seus e dos agentes, rodam com
  `flock /tmp/rov-pesado.lock timeout -k 30s 20m ...`. Um de cada vez evita
  falta de memória.
- Sem GPU, a WebGL roda no SwiftShader: os tempos de quadro não valem como
  medida de desempenho. Falha só de ambiente (GPU, fonte, tempo de quadro) não
  é falha de código. Registre com a prova, anote em "Pendências para o PC do
  usuário" e siga. Não afrouxe nenhum check além da opção `ROV_SEM_GPU`.

--------------------------------------------------------------------------------
8. RESTRIÇÕES (inegociáveis)
--------------------------------------------------------------------------------
- Git:
  - commits só em `feat/porta-3d` e `dispatch/viagem-3d/*`;
  - push só desses branches, sem `--force`;
  - `main` intocado;
  - sem deploy e sem merge de PR;
  - se o push para `feat/porta-3d` for recusado, empurre para o branch da
    sessão e anote.
- Commits seus: trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Textos: só os do `roteiro.js` (portfólio da ROV, itens Ativo e Aprovado).
  Sem percentual de resultado, número de resultado, case ou qualquer coisa que
  sugira cobrança de atraso. A marca é ROV.
- Visual: paleta da marca (grafite #17140F, âmbar #D9952B, âmbar escuro
  #8F5A12, off-white #F6F1E7, cinza areia #B3A894). Robôs só em preto, branco e
  âmbar, com superfícies lisas. Sem azul, roxo ou verde.
- Sem dependência npm nova e sem mudar `package.json`. Sem geração paga
  (Higgsfield, imagem, vídeo) e sem gasto de dinheiro.
- Mudar o plano aprovado, o escopo de um brief, ou apagar algo fora de `~/wt` e
  `~/evid`: escreva a pergunta em "## Perguntas ao usuário" no ESTADO e siga
  com o que não depende dela.

--------------------------------------------------------------------------------
9. CHECKLIST — OBRIGATÓRIO ANTES DE DIZER QUE TERMINOU
--------------------------------------------------------------------------------
    [ ] robos, ambiente, porta, integracao, estacoes: integradas em feat/porta-3d,
        cada uma com PASS de um revisor Opus novo sobre o commit integrado
    [ ] verificação final (6-4) com todos os exit 0, logs em ~/evid/final/
    [ ] `git status --short` vazio; `git log origin/main..main` vazio
    [ ] feat/porta-3d e os branches dispatch/viagem-3d/* no GitHub (push feito)
    [ ] 2 prints por tarefa em docs/nuvem/prints/<t>/
    [ ] "Pendências para o PC do usuário" lista, por tarefa, o comando Windows
        da rodada com GPU e a meta de desempenho (quadro < 16 ms no alto, na AMD)

--------------------------------------------------------------------------------
10. RELATÓRIOS
--------------------------------------------------------------------------------
- A cada mudança de status de uma tarefa (lançada, verificada, PASS/FAIL,
  integrada): uma linha na tabela do ESTADO (status, construtor, commit,
  veredito, correções, hora UTC), mais commit e push.
- Cada lançamento (Codex ou Agent): tarefa, modelo, papel, hora e log ou id em
  `docs/nuvem/agentes.md`.
- Ao parar: no topo do ESTADO, escreva o que está pronto, o que falta, as
  pendências do PC e o próximo comando.

--------------------------------------------------------------------------------
11. RITMO E PARADA
--------------------------------------------------------------------------------
- Planeje cada onda uma vez e execute. Só replaneje se um passo falhar.
- Em dúvida, escolha o padrão sensato, anote em uma linha no ESTADO e siga.
- Enquanto agentes rodam, prepare o próximo passo (worktree, prompt) em vez de
  esperar parado.
- Pare quando o checklist 9 estiver todo marcado, ou quando tudo o que resta
  depender de resposta do usuário. Antes de parar, atualize o topo do ESTADO e
  faça o push.
