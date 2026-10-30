# Tarefa `luz` — robôs bem iluminados no close, holofote visível, preto acetinado

Leia antes `docs/nuvem/briefs/noite-comum.md`.

## Pode mudar

- `src/scripts/viagem/ambiente.js` (luzes e o brilho das barras)
- `src/scripts/viagem/sala.js`: só intensidades e cores de emissão (barras, frisos, nichos), não a arquitetura
- `src/scripts/viagem3d.js`: só o enquadramento das 4 estações (posições, miras, `setViewOffset`) e a ligação
  das luzes; **não** mexa no trecho do telão nem no que vem depois (outra tarefa, `vitrine`, roda em paralelo ali)
- `src/scripts/viagem/robos/base.js`: só o bloco que ajusta os materiais carregados
- Arquivo novo `src/scripts/viagem/holofote.js`, se ajudar

Não mexa no movimento dos robôs (`movimento.js`, `dedos.js`, gestos), na porta, no `roteiro.js` nem nos textos.

## Hoje (integração `claude/vigilant-cannon-t3l305`)

Prints: `/root/evid/noite/int2-a.jpg`, `int2-b.jpg`, `int2-c.jpg` e os closes do portão em `/root/evid/noite/int1/`.
O movimento, os dedos, o close e o holofote passam no portão, mas o resultado visual está ruim:

- Os robôs pretos viraram silhuetas: luminância média do robô no close entre 6 e 31 (o Pagamento está em 6,6).
- O holofote de cima não aparece: cabeça e ombros não recebem luz de cima de forma visível.
- O robô branco do Agenda fica cor de areia e laranja, não branco.
- O acabamento fosco deixou os robôs pretos com cara de plástico cinza no laboratório.
- As barras de luz âmbar perto da câmera dominam o close: 1,3 % a 3,3 % do quadro estourado.

## Objetivos

1. **Holofote de cima visível e bonito.** No close, a luz que desce de cima é a luz principal do robô:
   brilho claro e macio no alto do capacete, nos ombros e no peito, sombra embaixo do queixo, branco quente
   (#F6F1E7), não âmbar. Acende suave conforme a câmera chega (como já faz) e apaga quando ela se afasta.
   Um cone de luz bem sutil no ar e um círculo de luz na plataforma ajudam a ler a direção.
2. **Robô legível.** Uma luz de preenchimento fraca e uma luz de recorte nas costas para separar o robô do
   fundo. O visor âmbar continua sendo o ponto mais quente do rosto.
3. **Materiais.** Robôs pretos em **preto acetinado**: realces largos e macios que desenham a forma, sem pontos
   brancos e sem cara de plástico cinza. Robô branco do Agenda em off-white de verdade. Detalhes âmbar mantidos.
4. **Barras não dominam o close.** Quando a câmera está perto de um robô, as barras e frisos próximos baixam ou
   saem do quadro: no máximo 1 % do quadro com luminância ≥ 240.
5. **Enquadramento.** Mantenha o close de busto (cabeça e parte de cima do tórax), com margem acima do capacete
   e o robô na área livre, sem o cartão por cima. Saída da estação suave.

## Aceite

Portão (`/root/evid/noite/gate.mjs`, leia o cabeçalho: ele ganhou medidas novas), nas 4 estações:
`exposicao` ≥ 40, `margemTopo` ≥ 0,05, `quadroEstourado` ≤ 0,01, `reflexo` (≥ 245 em até 0,02 % e ≥ 220 em
até 0,5 % dos pixels do robô), e continuam passando `close`, `holofote`, `parado`, `normal`, `rapida`, tranco
e `dedos`. Prints do close de cada robô em 1440×900 e 375×812, abertos e descritos com olho crítico: o robô
precisa parecer bonito, com volume e acabamento, não uma silhueta.
`node scripts/check-viagem.mjs` passa (ajuste só o que for do seu escopo).
