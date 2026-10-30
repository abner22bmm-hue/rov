# Tarefa `camera-luz` — close no busto dos robôs e holofote de cima que acende na chegada

Leia antes `docs/nuvem/briefs/noite-comum.md`.

## Pode mudar

- `src/scripts/viagem3d.js` (caminho da câmera, enquadramento, laço de quadros)
- `src/scripts/viagem/ambiente.js`, **só as luzes**: `preenchimento`, `chave`, `recorte`, as luzes por estação,
  `luzTela` e o código que anima essas luzes. A geometria da sala (piso, reflexos, barras, partículas, névoa)
  é de outra tarefa que roda em paralelo: não mexa nela.
- Arquivo novo `src/scripts/viagem/holofote.js`, se quiser isolar o holofote.
- `src/pages/teste-3d/viagem.astro`: só o CSS dos cartões das estações (posição e tamanho), se o close exigir.
- `scripts/check-viagem.mjs`: só para acompanhar o enquadramento e as luzes novas.

Não mexa nos robôs (`src/scripts/viagem/robos/`), na porta, em `roteiro.js` nem nos textos.

## Objetivos

1. **Close.** Em cada estação a câmera chega bem mais perto: enquadramento de busto, cabeça e parte de cima do
   tórax, com a cabeça no terço de cima e o robô do lado oposto ao cartão. Hoje ela para longe (corpo
   inteiro) e o robô da Rematrícula sai pelo topo do quadro. Na aproximação e na saída de cada estação a
   câmera continua suave: sem salto de posição, sem mudança brusca de velocidade, sem atravessar robô,
   barra ou parede. Larguras: 1440×900, 1366×768, 768×1024, 375×812 e 812×375 (no retrato o cartão fica
   embaixo; o rosto não pode ficar atrás dele).
2. **Holofote de cima.** Uma luz de cima para baixo em cada robô (SpotLight acima da cabeça, quase vertical,
   focada em cabeça e ombros, penumbra macia, sombra no nível alto). Ela acende suave conforme a câmera
   controlada pela rolagem chega perto e apaga quando a câmera se afasta. É o momento de foco do robô: o
   resto da sala pode baixar um pouco nessa hora. Um cone de luz visível bem sutil é bem-vindo, se barato.
3. **Sem reflexo branco nos robôs.** As luzes da cena não podem criar realce branco estourado nos robôs.
   Revise `chave`, `recorte`, os pontos âmbar e o `RoomEnvironment` (`cena.environmentIntensity`). Os
   materiais dos robôs são de outra tarefa; a sua parte é a luz.
4. **Nada se mexe sem rolagem.** Tire a oscilação da câmera por tempo (`Math.sin(tempo * ...)`) e qualquer
   outro movimento por relógio que você encontrar no seu escopo. Rolagem parada, imagem parada.
5. **Orçamento.** Nível alto: ≤ 70 chamadas e ≤ 350 000 triângulos por quadro; o médio e o baixo mais leves
   (o baixo sem sombra).

## Aceite

- Portão (`~/evid/noite/gate.mjs`): `close` (cabeça→peito ≥ 22 % da altura e cabeça dentro do quadro) e
  `holofote` (aceso perto, ≤ 5 % do máximo longe) passam nas 4 estações; `reflexo` não piora em relação à
  linha de base. Movimento e dedos são de outra tarefa e podem falhar.
- Prints em 1440×900 e 375×812 de cada estação no close e no meio da aproximação. Abra e descreva.
- `node scripts/check-viagem.mjs` com `ROV_SEM_GPU=1` passa, ajustado ao enquadramento novo.
