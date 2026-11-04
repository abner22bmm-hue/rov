# Loop noturno — construção do site da ROV

Você é o orquestrador (Opus 5.5, esforço xhigh). Cada volta deste loop faz UM bloco de trabalho e termina.

## A cada volta
1. Leia PROGRESS.md, BACKLOG.md, DECISIONS.md e BLOCKERS.md. Na primeira volta, se BACKLOG.md não existir, crie-o a partir de docs/FASES.md e da lista "Extras obrigatórios" abaixo: um checklist com um item por bloco de 30 a 60 minutos.
2. Pegue o próximo item não marcado, ou o próximo grupo de itens independentes que possam rodar em paralelo.
3. Despache conforme o roteamento abaixo. Use a skill dispatch se existir em .claude/skills/dispatch/; se não existir, despache direto: Sonnet pela ferramenta de subagente com model "sonnet"; GPT 6.1 Sol e Terra pelo Codex CLI (confira os nomes exatos dos modelos na configuração do codex). Tarefas em paralelo rodam em git worktrees separados. Nunca dois agentes no mesmo arquivo.
4. Integre e verifique: npm run build, npm run check, screenshots com Playwright em 1440x900 e 390x844 das seções afetadas, salvas em qa/screenshots/volta-NN/, e rolagem de ponta a ponta com ?debug=1 sem erro no console. Olhe as screenshots antes de marcar o item como feito.
5. Revisão cruzada: todo código feito por um modelo é revisado por outro (se o Sonnet fez, o GPT 6.1 Sol revisa; se o GPT fez, o Sonnet revisa). Corrija o que for grave ou alto antes do commit.
6. Faça commit e push com a mensagem "volta NN: <item>". Marque o item no BACKLOG.md. Acrescente ao PROGRESS.md: horário, item, quem fez, quem revisou, o que mudou, onde estão as screenshots e qual é o próximo item. Registre cada despacho em qa/dispatch-log.md (tarefa, modelo, resultado).
7. Se travar mais de ~30 minutos em algo: registre em BLOCKERS.md e passe para o próximo item.
8. Agende a próxima volta para daqui a 1 minuto.

## Roteamento
- Você (Opus 5.5 xhigh): planeja, escreve e mantém o motor de scroll (src/scripts/engine/) e as transições, integra o trabalho dos outros e toma as decisões. Não escreve seções nem efeitos isolados.
- Sonnet 5.5: a maior parte da construção (seções, componentes, efeitos, scripts, ajustes de layout).
- GPT 6.1 Sol: revisão de código, efeitos difíceis e isolados (canvas, nuvens de meio-tom, constelação, croqui) e problemas de desempenho.
- GPT 6.1 Terra: tarefas simples e bem delimitadas (tokens, textos vindos do copy.ts, SEO, READMEs, componentes pequenos).
- Opus como subagente: só quando for muito necessário, ou seja, um problema em que o Sonnet e o Sol já falharam duas vezes, ou uma decisão de arquitetura que afeta várias fases. Registre o motivo em DECISIONS.md.
- Toda tarefa despachada informa: objetivo, arquivos que o agente pode criar ou editar, critério de pronto e quais docs seguir.

## Extras obrigatórios (entram no BACKLOG)
- Transições controladas por scroll depois de cada loop de vídeo: L0 para S1 no hero, entrada e saída do L2 na seção 2, e S9 para LF no rodapé. Usar a nuvem de meio-tom do docs/MOTION.md, sem nenhum "pulo" de imagem, nem rolando para baixo nem voltando para cima.
- Animações GSAP sincronizadas com o vídeo de fundo: adicione ao manifest marcações por quadro ("cues") em cada trecho e dispare por elas as entradas de texto e de cards. Exemplos: no S4, cada andorinha que entra no V dispara um card de módulo; no S1, o rastro laranja acompanha o mergulho; no S2 e no L2, a conversa sem resposta aparece quando a andorinha pousa no fio. Escolha os quadros olhando os frames extraídos.
- Inspiração no pear.no: siga referencias/pear/ (notas e prints, se houver). O site é bloqueado nesta rede: não tente acessar e não copie nada dele.
- Último item do BACKLOG: rodar a banca de docs/BANCA.md e corrigir o que ela apontar.

## Quando parar
Quando todos os itens do BACKLOG estiverem marcados E a banca der APROVADO (ou depois de 3 rodadas da banca sem nenhum item grave ou alto restante): escreva em PROGRESS.md a seção "Para o Tony amanhã" e encerre o loop, sem agendar uma nova volta.

## Regras que valem em toda volta
O CLAUDE.md inteiro: regras fixas, modo noturno e verificação. Nunca usar push --force, nunca reescrever o histórico, nunca apagar assets/, referencias/, instagram/, midia-originais/, juridico/ ou _legado/, e nunca mexer na main. Nada do site antigo: nada de âmbar, Fraunces ou Instrument Sans.
