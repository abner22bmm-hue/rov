# Tarefa `movimento-2` — polimento: gestos mais bonitos e humanos

Leia antes `docs/nuvem/briefs/noite-comum.md` e `docs/nuvem/briefs/noite-movimento.md` (a primeira rodada).

## Pode mudar

Os mesmos arquivos da primeira rodada: `src/scripts/viagem/robos/*.js` (incluindo `movimento.js` e `dedos.js`),
`src/pages/teste-3d/lab/robos.astro` e `scripts/check-lab-robos.mjs`. **Não** mexa no bloco de materiais do
`base.js` (a tarefa `luz` acabou de calibrar o preto acetinado e o branco), nem em luzes, câmera ou sala.

## Onde estamos

A integração passa o portão inteiro: robôs parados sem rolagem, ≤ 86°/s na rolagem normal, ≤ 146°/s na rápida,
30 ossos de dedo por robô, close no busto com holofote de cima. Closes atuais: `/root/evid/noite/int4/close-*-v.jpg`
(mosaico em `/root/evid/noite/int4-closes.jpg`).

## O que ainda está feio (crítica do orquestrador)

1. **Movimento cortado pelo teto.** A velocidade máxima dá exatamente 86°/s nas 4 estações: o limitador está
   cortando, e um corte de velocidade parece mecânico (velocidade constante). Desenhe as curvas para que o pico
   fique naturalmente abaixo do limite, com perfil em sino (acelera, desacelera), em vez de depender do corte.
   O limitador fica só como rede de segurança e não deve atuar na rolagem normal.
2. **Braço livre duro.** O braço que não faz o gesto pende reto, com os dedos abertos e rígidos (Agenda e
   Atendimento). Mão relaxada de verdade: cotovelo levemente dobrado, curvatura dos dedos crescente do indicador
   ao mínimo, polegar solto ao lado do indicador, punho levemente girado.
3. **Corpo sem peso.** Falta contraposto: quadril levemente inclinado para o lado do pé de apoio, ombros em
   contrapeso, coluna em S suave. Uma respiração mínima no peito guiada pela rolagem.
4. **Olhar.** A cabeça antecipa o gesto (olha para o objeto um pouco antes de a mão chegar) e, no fim da
   estação, vira de leve para a câmera (contato), sempre pela rolagem, no máximo 12°.
5. **Telefone do Atendimento** quase não aparece no close: gire a mão e o aparelho para que ele seja lido.
6. **Sobreposição.** Ombro lidera, cotovelo, punho e dedos seguem com atraso de fase; nos dedos, cada um com
   seu atraso. Arcos, nunca linhas retas.

## Aceite

- Portão (`/root/evid/noite/gate.mjs`): passa inteiro, como hoje. Na rolagem normal, a velocidade máxima de
  todos os ossos fica abaixo de 80°/s (abaixo do teto, mostrando que o limitador não está cortando).
- Sequências de quadros de cada gesto (use `fotos.mjs` com vários p ao longo de cada estação) e closes,
  abertos e julgados: os gestos precisam parecer humanos, calmos e elegantes.
- `node scripts/check-lab-robos.mjs` passa.
