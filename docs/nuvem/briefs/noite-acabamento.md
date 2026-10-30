# Tarefa `acabamento` — defeitos visuais que sobraram fora dos robôs

Leia antes `docs/nuvem/briefs/noite-comum.md`.

## Pode mudar

- `src/scripts/viagem/porta.js` (luminária da porta)
- `src/scripts/viagem/tela.js` e `src/scripts/viagem/vitrine.js` (brilho e legibilidade das telas)
- `src/scripts/viagem3d.js`: só o trecho do telão e da vitrine (caminho e enquadramento), não as estações
- `src/scripts/viagem/holofote.js`: só ajustes para o retrato (375×812, 768×1024), sem mudar o desktop
- `scripts/check-viagem.mjs`, só para acompanhar o que você mudar

Não mexa em `src/scripts/viagem/robos/` (outra tarefa, `movimento-2`, roda em paralelo ali), em `roteiro.js`,
nos textos nem nas imagens de `public/`.

## Defeitos relatados pelos construtores da noite

1. Na porta, a luminária do topo estoura em branco (veja `/root/evid/noite/int2/p0.000.jpg` e `p0.050.jpg`).
   Ela deve brilhar quente e macia, com detalhe, sem virar um retângulo branco chapado.
2. No telão e no notebook da vitrine, as áreas claras das páginas ficam cinza-claro (curva de tom ACES) e o texto
   fica pequeno e acinzentado. As telas devem parecer telas acesas: brancos limpos (sem estourar) e texto legível.
3. No retrato, os aparelhos da vitrine (notebook e celular) ocupam só a metade de cima e ficam pequenos.
   Devem ocupar bem a área livre acima do cartão.
4. No retrato, o robô da Rematrícula reaparece minúsculo, vindo da esquerda, no fim do telão. Não deve
   reaparecer.
5. No retrato, a placa do peito e as coxas do Atendimento puxam para cinza escuro no close; ajuste o holofote
   só no retrato para o robô ler como preto acetinado, como no desktop.

## Aceite

- Prints antes e depois de cada defeito, em 1440×900 e 375×812, abertos e descritos.
- `node scripts/check-viagem.mjs` e o portão `/root/evid/noite/gate.mjs` passam (os dois passam no HEAD).
