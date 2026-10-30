# Rodada noturna — regras comuns a todas as tarefas

Leia isto antes do brief da sua tarefa (`docs/nuvem/briefs/noite-<tarefa>.md`).

## O projeto

Site da ROV (agentes de IA no WhatsApp e sites para pequenas e médias empresas). Astro 7 estático, pt-BR,
three@0.186.1. A experiência principal é a viagem 3D guiada pela rolagem em `/teste-3d/viagem/`: a câmera
começa na porta da ROV, atravessa a porta, entra numa sala e passa por 4 robôs humanoides (Atendimento,
Pagamento em Dia, Agenda Sem Falta + Pós-venda, Rematrícula), cada um com um cartão HTML. No fim, um telão
mostra páginas reais do site.

Fonte única de trechos, estações e textos: `src/scripts/viagem/roteiro.js`.
Integração (câmera, carga, laço de quadros): `src/scripts/viagem3d.js`.
Robôs: `src/scripts/viagem/robos/` (`base.js` é comum aos quatro).

## O que o dono do site pediu (palavras dele, resumidas)

- O site inteiro deve ser 3D. A pessoa passa pela porta e, a partir daí, entra num ambiente bem trabalhado.
- A parede do lado de fora, onde fica a porta, deve ser branca.
- Os robôs só se mexem de acordo com a rolagem. Parados quando a rolagem para. Nunca movimentos bruscos ou
  rápidos. Movimentos o mais bonitos e humanos possível, trabalhando dedos, cotovelos, ombros.
- Tirar o reflexo branco dos robôs, que está estranho.
- A câmera que se aproxima dos robôs deve chegar mais perto: close na parte de cima do tórax e na cabeça.
- Uma luz de cima para baixo ilumina o robô e acende só quando a câmera controlada pela rolagem chega perto.
- Depois do telão do site, algo que mostre que a ROV também vende sites.

## Ambiente (nuvem Linux, sem GPU; WebGL roda no SwiftShader)

- Comece todo comando com `. ~/rov-env.sh &&` (Node 22.23.4, `CHROME_PATH`, `ROV_SEM_GPU=1`).
- Todo build e todo uso do Chrome passam pelo lock, um de cada vez:
  `flock /tmp/rov-pesado.lock timeout -k 30s 20m <comando>`.
- Build: `npm run build` dentro do seu worktree. Nunca `astro dev`.
- Tempos de quadro do SwiftShader não valem como medida de desempenho. O orçamento por quadro vale
  (`window.__viagemCena.info().render`: chamadas ≤ 70 e triângulos ≤ 350 000 no nível alto).

## Ferramentas prontas

- Prints da viagem: `node ~/evid/noite/fotos.mjs <worktree> <pasta> [p1,p2,...] [LxA]` (JPEG por progresso p).
- Portão de medidas: `node ~/evid/noite/gate.mjs <worktree> <pasta>` (grava `gate.json` e prints PNG/JPEG;
  exit 0 só se tudo passar). Leia o cabeçalho do arquivo: ele explica cada medida e os limites.
  Na sua tarefa, as medidas do seu escopo precisam passar; as outras não podem piorar por causa do seu código.
- Ganchos na página com `?verificar=1&manual=1&qualidade=alto`: `window.__viagem.progresso(p)`,
  `window.__viagemCena.esperarCargas()`, `.avancar(n)` (n passos de 1/60 s e um desenho), `.info()`, `.objetos()`.
- Abra você mesmo os prints com a ferramenta de imagem e julgue a aparência. As medidas não substituem o olho.

## Restrições

- Trabalhe só no seu worktree e só nos arquivos da lista "Pode mudar" do seu brief.
- Paleta: grafite #17140F, âmbar #D9952B, âmbar escuro #8F5A12, off-white #F6F1E7, cinza areia #B3A894,
  branco e preto. Sem azul, roxo ou verde.
- Textos visíveis só do `roteiro.js`. Sem percentual ou número de resultado, sem case.
- Sem dependência npm nova, sem mudar `package.json`, sem serviço pago, sem baixar modelos 3D da internet.
- Movimento reduzido (`prefers-reduced-motion`), WebGL ausente e perda de contexto continuam funcionando.
- Commits: Conventional Commits em português, só commits novos, árvore limpa no fim, terminando com o trailer
  do seu modelo (o prompt diz qual). Sem push, sem merge, sem criar outros agentes.
- Se algo do ambiente bloquear (Chrome, lock, build), diga exatamente o que e entregue o código assim mesmo.

## Saída obrigatória (no fim da sua resposta)

1. O que mudou, por arquivo, em poucas linhas.
2. Resultado do portão (`gate.json`: as medidas do seu escopo, valores antes e depois).
3. Caminhos dos prints que você abriu e o que viu neles, honestamente (o que ainda está feio também).
4. O que ficou faltando e por quê.
