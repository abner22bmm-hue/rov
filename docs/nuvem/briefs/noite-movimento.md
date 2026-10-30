# Tarefa `movimento` — robôs que só se mexem com a rolagem, com dedos, cotovelos e ombros

Leia antes `docs/nuvem/briefs/noite-comum.md`.

## Pode mudar

- `src/scripts/viagem/robos/*.js` (`base.js`, `atendimento.js`, `pagamento.js`, `agenda.js`, `rematricula.js`)
- `src/pages/teste-3d/lab/robos.astro` e `scripts/check-lab-robos.mjs` (para acompanhar o novo comportamento)
- Um script novo em `scripts/` se você gerar dados (por exemplo, poses de mão) a partir dos GLB.

Não mexa em `viagem3d.js`, `roteiro.js`, `ambiente.js`, `porta.js` nem nos GLB em `public/`.
A integração chama, por estação: `posar(t)` com o progresso local da estação (0 a 1), `destacar(valor)` e
`atualizar(dt)` a cada quadro. Esse contrato fica igual.

## Linha de base medida (portão, Atendimento)

| Medida | Hoje | Limite |
|---|---|---|
| Giro de um osso com a rolagem parada | 18,8° | ≤ 0,05° |
| Velocidade máxima, rolagem normal (2 s por estação) | 216°/s (mão direita) | ≤ 90°/s |
| Velocidade máxima, rolagem rápida (0,4 s por estação) | 362°/s (antebraço) | ≤ 150°/s |
| Tranco (variação de um quadro para o outro) | 59°/s por quadro | ≤ 12 |
| Ossos de dedo | 0 | ≥ 20 por robô |

## Objetivos

1. **Só a rolagem move o robô.** Hoje o idle `ouvir`, o pulso de atenção e a fase andam pelo relógio.
   Tudo passa a ser função do progresso da rolagem (suavizado): rolar para a frente e para trás reproduz as
   mesmas poses; com a rolagem parada, o robô assenta e fica imóvel. Uma suavização que converge é permitida
   (mola criticamente amortecida, constante maior que a atual 0,18 s), desde que assente em menos de 1 s.
2. **Nunca brusco nem rápido.** Limite a velocidade angular de cada osso, inclusive numa rolagem rápida, e
   tire os trancos. Arcos naturais, acelerar e desacelerar suave (ease-in-out), sem estalo de pose.
3. **Dedos.** Os GLB têm só 24 ossos (sem dedos). Crie ossos de dedo na carga (auto-rig):
   - para cada mão, pegue os vértices com peso no osso da mão, leve ao espaço local dela, ache o eixo dos
     dedos, separe palma e dedos e agrupe os 5 dedos (polegar e 4);
   - crie 3 falanges por dedo como `THREE.Bone` filhos da mão, com nomes `LeftHandThumb1..3`,
     `LeftHandIndex1..3`, `LeftHandMiddle1..3`, `LeftHandRing1..3`, `LeftHandPinky1..3` (e `Right...`);
   - refaça `skinIndex`/`skinWeight` (até 4 influências, pesos suaves entre falanges vizinhas) e o
     `Skeleton` (`boneInverses`), sem rasgar a malha.
   Se a malha de algum robô tiver dedos fundidos que não separam bem, faça mãos mecânicas procedurais
   (falanges articuladas, preto, branco e âmbar, superfícies lisas) presas ao osso da mão e esconda a mão
   original. Diga no relatório qual caminho cada robô usou e por quê. A mão precisa ficar bonita em close.
4. **Mãos vivas nos gestos.** Mão relaxada por padrão (dedos levemente curvados, polegar oposto, nada de mão
   espátula). Atendimento fecha os dedos em volta do telefone; Pagamento mexe os dedos ao olhar o relógio;
   Agenda abre e espalha os dedos na mão aberta; Rematrícula sustenta o tablet com a palma e o polegar.
   Os dedos acompanham o gesto com leve atraso (sobreposição), não todos juntos como um bloco.
5. **Ombros, cotovelos e punhos.** Movimento em cadeia: o ombro (osso `Shoulder`) lidera quando o braço sobe,
   cotovelo e punho seguem com atraso de fase; o punho gira suave; o cotovelo nunca hiperestende nem estala;
   o tronco e a cabeça acompanham de leve. Respiração e peso no corpo também guiados pela rolagem.
6. **Sem reflexo branco.** Ajuste os materiais carregados (rugosidade, metalicidade, `envMapIntensity`,
   especular, clearcoat) para não haver realce estourado: medida `reflexo` do portão: luminância ≥ 245 em no máximo 0,02 % dos pixels do
   robô (e luminância ≥ 220 em no máximo 0,5 % deles). Mantenha as cores (preto, branco, âmbar) e o visor âmbar.

## Aceite

- Portão (`~/evid/noite/gate.mjs`): em todas as 4 estações, `parado`, `normal`, `rapida`, tranco,
  assentamento, `dedos` (≥ 20) e giro dos dedos (≥ 20°) passam; `reflexo` passa (≥ 245 em até 0,02 % e ≥ 220 em até 0,5 % dos pixels do robô).
  `close` e `holofote` são de outra tarefa e podem falhar.
- Prints em close das mãos e do busto de cada robô (a câmera atual fica longe: no laboratório
  `/teste-3d/lab/robos/` ou com a câmera aproximada só no seu script de captura). Abra e descreva.
- `node scripts/check-lab-robos.mjs` com `ROV_SEM_GPU=1` passa, ajustado ao comportamento novo.
- Movimento reduzido: pose fixa, sem animação.
