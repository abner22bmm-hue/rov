# Tarefa `transicoes` — câmera entre estações sem silhueta do robô anterior

Leia antes `docs/nuvem/briefs/noite-comum.md`.

## Pode mudar

- `src/scripts/viagem3d.js`: só o caminho da câmera entre as estações (da travessia até a Rematrícula) e o
  esmaecimento (`fade`) dos robôs que já ficaram para trás. Não mexa no close de cada estação (posição final e
  mira), no trecho do telão nem na vitrine.
- `scripts/check-viagem.mjs`: uma medida nova para isto, com controle negativo.

Não mexa nos robôs, nas luzes, na sala, na porta nem no `roteiro.js`.

## Problema

Quando a câmera sai de uma estação e vai para a próxima, o robô anterior passa grande e escuro pela frente do
quadro, como um recorte (relato do construtor do movimento). A saída deve ser elegante: a câmera se afasta em
arco, o robô anterior sai de quadro pelo lado ou fica pequeno ao fundo, e o próximo robô ganha o quadro. Nada
de corte, salto ou mudança brusca de velocidade.

## Aceite

- Medida nova no `check-viagem.mjs`: em pelo menos 12 quadros entre cada par de estações, a fração do quadro
  coberta pelo robô anterior (diferença entre o quadro com e sem ele) fica abaixo de 20 %, com controle
  negativo provando que a medida reprova o caminho antigo.
- `node scripts/check-viagem.mjs` passa e o portão `/root/evid/noite/gate.mjs` passa (os dois passam hoje).
- Sequências de quadros de cada transição, em 1440×900 e 375×812, abertas e descritas.
