# Plano: viagem 3D da ROV (porta → sala escura → 4 robôs → telão de sites)

Status: **rascunho para aprovação**. Nada será construído antes do OK.

## Decisões já tomadas
- Local: página de teste **/teste-3d/viagem/** (noindex, fora do sitemap). A home atual não muda. Depois da aprovação, outra rodada leva a viagem para a home.
- Robôs: **4**, na ordem Atendimento → Pagamento em Dia → Agenda Sem Falta + Pós-venda (robô novo) → Rematrícula.
- Texto: cada robô ganha nome do agente + uma frase do portfólio + botão de WhatsApp. A oferta da ROV aparece na porta e no telão.
- Celular: a mesma viagem, mais leve. Aparelho fraco ou com animação desligada recebe imagens fixas de cada momento.
- Quem constrói: agentes **Opus 5.5 com esforço alto**, todos, via skill de despacho. O **Codex (GPT 6.1 Sol) só revisa**. Eu (orquestrador) escrevo os contratos, integro e confiro.
- Revisões do Codex: esforço **alto** (suposição; troco para extra alto se você preferir).

## Roteiro da câmera (fonte única: `src/scripts/viagem/roteiro.js`)
O scroll vira um número p de 0 a 1. Cada trecho tem início e fim fixos no roteiro:

| Trecho | p | O que acontece |
|---|---|---|
| Porta | 0,00 – 0,10 | Câmera do lado de fora; oferta da ROV (título + botões) sobre a porta fechada. Ao rolar, a porta abre e a luz âmbar cresce. |
| Travessia | 0,10 – 0,16 | A câmera atravessa o vão e entra na sala escura. As partículas aparecem. |
| Robô 1, Atendimento | 0,16 – 0,32 | Robô à frente; ao rolar, leva o telefone ao capacete e a câmera avança até destacá-lo. Cartão: nome + frase + botão. |
| Robô 2, Pagamento em Dia | 0,32 – 0,48 | Levanta o pulso e olha o relógio âmbar. |
| Robô 3, Agenda + Pós-venda | 0,48 – 0,64 | Toca um anel de horários flutuante e acende o horário vazio. |
| Robô 4, Rematrícula | 0,64 – 0,80 | Levanta o tablet e toca a tela. |
| Telão de sites | 0,80 – 1,00 | A câmera recua e revela um telão grande ao fundo, rolando páginas reais do site da ROV. Cartão final: "A ROV também entrega o seu site" + botões. |

Entre um robô e outro a câmera desliza de lado (travelling) e o robô seguinte acende. Scroll para cima refaz tudo de trás para frente.

## Movimento dos robôs (pedido em 27/10)
- Respiração e troca de peso contínuas, cada robô no seu ritmo, pés sempre firmes no chão.
- Gesto com antecipação, movimento em arco, partes do corpo saindo em cascata (tronco, ombro, cotovelo, punho) e assentamento suave com leve passada do ponto.
- O capacete olha para o objeto (telefone, relógio, horário, tablet) antes da mão chegar; o braço livre compensa.
- Quando a câmera chega, o robô vira levemente a cabeça para o visitante e volta à tarefa.
- O movimento segue o scroll com uma mola suave: sem trancos na rodinha do mouse, igual na ida e na volta.
- Medido no teste: continuidade da velocidade de cada articulação, pés parados, cabeça antes da mão, passada do ponto até 3°.

## Ambiente
- Sala quase preta, chão fosco com reflexo suave, paredes que somem na névoa.
- Luz: um recorte frio por trás de cada robô e uma luz principal que o acompanha, com sombra suave (uma luz com sombra por vez). Âmbar só nas peças acesas.
- Partículas: milhares de pontos brancos (alguns âmbar) flutuando em várias profundidades, com desfoque nas de perto, desenhados direto na placa de vídeo.
- Pós-processamento: brilho (bloom) no âmbar, vinheta, grão leve e tons de cinema (ACES).
- Três níveis de qualidade (alto, médio, baixo) escolhidos pelo aparelho e corrigidos pela guarda de desempenho. Celular começa no médio ou no baixo.

## Textos (só do portfólio, sem inventar)
- Porta: título e texto atuais da home + "Conversar no WhatsApp" e "Agendar diagnóstico".
- Atendimento: "Responde todo contato no WhatsApp em segundos, 24 horas por dia."
- Pagamento em Dia: "Lembra o cliente antes do vencimento e no dia, com link de pagamento ou Pix."
- Agenda Sem Falta + Pós-venda: "Confirma o horário, remarca na hora e oferece a vaga cancelada para quem está na lista de espera. Depois do atendimento, pergunta a nota e convida para avaliar no Google."
- Rematrícula: "Envia o link de rematrícula, lembra quem ainda não concluiu e mostra ao diretor, todo dia, quantas famílias faltam." + "Para escolas e cursos que já são clientes da ROV."
- Telão: "A ROV também entrega o seu site" + "Um site rápido e claro, que apresenta a sua empresa e leva o visitante direto para o WhatsApp."
Nada de percentual, número de resultado ou case. Nada que sugira cobrança de atraso.

## Fase 0: fechar o despacho atual (eu)
- Terminar as revisões da página da porta e do robô do Atendimento e integrar.
- Revalidar a cena da porta com o teste de navegador da página e integrar.
- Resultado: `feat/porta-3d` com porta + 3 robôs aprovados.

## Tarefas (despacho, todas com Opus 5.5 esforço alto)

| # | Tarefa | Tipo | Nota | Onda | Depende de | Arquivos (exclusivos) |
|---|---|---|---|---|---|---|
| 0 | Contratos e roteiro | contrato | 4 | 0 (eu) | Fase 0 | `src/scripts/viagem/roteiro.js` |
| A1 | Referência do robô da Agenda | mídia | 3 | 1 | 0 | `midia-originais/3d/robo-agenda-referencia.png` (4 opções; **você escolhe** antes do 3D) |
| A2 | Modelo 3D do robô da Agenda | 3D | 7 | 1b | A1 + sua escolha | `public/media/3d/robo-agenda.glb` |
| B | Base comum dos robôs + poses dos 3 existentes | 3D/código | 8 | 1 | 0 | `src/scripts/viagem/robos/base.js`, `atendimento.js`, `pagamento.js`, `rematricula.js` |
| C | Ambiente: sala, luz, sombras, partículas, pós-processamento, níveis de qualidade | visual | 8 | 1 | 0 | `src/scripts/viagem/ambiente.js`, `particulas.js`, `pos.js` |
| D | Telão de sites com páginas reais da ROV | visual | 6 | 1 | 0 | `src/scripts/viagem/tela.js`, `scripts/capturar-site-viagem.mjs`, `public/media/viagem/site-*.webp` |
| E | Porta adaptada para a viagem | 3D | 5 | 1 | 0 | `src/scripts/viagem/porta.js` |
| F | Pose do robô da Agenda | 3D | 6 | 2 | A2, B | `src/scripts/viagem/robos/agenda.js` |
| G | Integração: câmera, carga progressiva, página, textos, acessibilidade, testes | integração | 9 | 2 | B, C, D, E | `src/scripts/viagem3d.js`, `src/pages/teste-3d/viagem.astro`, `scripts/check-viagem.mjs` |
| H | Imagens fixas de cada momento + ajuste fino de desempenho | visual | 6 | 3 | F, G | `scripts/capturar-estacoes-viagem.mjs`, `public/media/viagem/estacao-*.webp`, ajustes em `src/scripts/viagem/ambiente.js` (passa a H na onda 3) |

Onda 1 roda em paralelo (até 3 agentes escrevendo ao mesmo tempo, regra do despacho): B, C e D primeiro, depois E e A2. Cada tarefa tem o próprio worktree e só mexe nos seus arquivos.

Créditos da Higgsfield: só A1 + A2, **até 60 créditos** (4 opções de referência a 2 cada + 1 modelo 3D com esqueleto a 44). Saldo atual: cerca de 386.

## Contrato de cada robô (`viagem/robos/*.js`)
`criarRobo(cena, { url, qualidade }) → { carregar(): Promise, posar(t), destacar(t), descartar() }`, com `t` de 0 a 1 dentro da estação. A base cuida de carregar o GLB (meshopt), emissão âmbar, sombra, descarte completo (geometrias, texturas, ImageBitmaps, esqueleto) e encaixe de objetos na mão.

## Desempenho (metas)
- Até 70 chamadas de desenho e 350 mil triângulos visíveis no nível alto; metade no baixo.
- GLBs carregados em sequência: o robô seguinte começa a baixar quando o atual entra em cena. Primeira tela sem 3D bloqueando: porta e oferta em HTML/SVG primeiro.
- Placa de vídeo do seu PC (AMD Radeon): quadro mediano abaixo de 16 ms no nível alto. Guarda de desempenho troca o nível (alto → médio → baixo → imagens fixas) sem pular a página.
- A animação contínua das partículas só roda com a seção visível e a aba ativa.

## Como cada entrega é conferida (aprendido na rodada anterior)
Cada brief já nasce com a lista de prova que o revisor exige, para evitar idas e voltas:
- Larguras 1440×900, **1366×768**, 768×1024, 375×812 e 812×375 (celular deitado). Corrige o problema atual das telas de 768 px: o texto se ajusta, o 3D não desliga.
- Falhas: sem WebGL2, perda de contexto, GLB que não chega, animação desligada antes e depois de carregar, sem JavaScript.
- Memória: 3 ciclos montar/descartar voltando a zero.
- Prova visual: prints em cada trecho, que o revisor abre e confere; contraste do texto medido; inspeção visual registrada.
- Desempenho: rodada com placa de vídeo (renderer registrado) e rodada lenta simulada.
- Revisão do Codex com o pacote sem binários, recibos de crédito e imagens anexadas.

## Resultado final esperado
Uma página em que, ao rolar, a pessoa sai da frente da porta da ROV, entra numa sala escura cheia de partículas e passa por quatro robôs, um por agente, cada um fazendo o seu gesto enquanto a câmera se aproxima e um cartão diz o que ele faz, com botão de WhatsApp. No fim, um telão mostra o site da ROV rodando e convida para conversar. Funciona no computador e no celular, leve, com versão em imagens para quem não pode rodar 3D, acessível por teclado e sem nada inventado no texto.

## Fora deste plano
- Levar a viagem para a home (rodada seguinte, depois da sua aprovação).
- A linha do tempo das Etapas (ideia da MaxSom).
- Publicação.
