# Tarefa `cenario` — parede externa branca e uma sala bem trabalhada depois da porta

Leia antes `docs/nuvem/briefs/noite-comum.md`.

## Pode mudar

- `src/scripts/viagem/porta.js` (porta e parede externa)
- Arquivo novo `src/scripts/viagem/sala.js` (arquitetura da sala)
- `src/scripts/viagem/ambiente.js`, **só geometria e materiais**: piso, reflexos, barras, partículas, névoa,
  fundo, e a criação da sala nova. As luzes (`preenchimento`, `chave`, `recorte`, pontos das estações,
  `luzTela`) são de outra tarefa que roda em paralelo: não mexa nelas.
- `src/scripts/viagem/particulas.js`, `src/scripts/viagem/pos.js`
- `src/pages/teste-3d/viagem.astro`: só o CSS do cabeçalho e do cartão da porta (contraste sobre o branco).
- `scripts/check-lab-porta.mjs`, `scripts/check-lab-ambiente.mjs` e as páginas `src/pages/teste-3d/lab/porta.astro`
  e `ambiente.astro`, só para acompanhar o visual novo.

Não mexa em `viagem3d.js`, nos robôs, em `roteiro.js` nem nos textos.

## Hoje

A porta fica num fundo preto; depois dela a sala é um vazio preto com barras de luz âmbar e partículas.
Veja `~/evid/noite/antes-a.jpg`, `antes-b.jpg` e `antes-c.jpg`.

## Objetivos

1. **Parede externa branca.** A porta da ROV fica numa parede branca ou off-white (#F6F1E7), clara e limpa,
   com acabamento de arquitetura (painéis grandes, rodapé, junta, sombra de contato no chão), sem estourar o
   branco. A porta continua sendo o destaque (grafite e âmbar). Medida do portão `parede`: luminância média
   das faixas laterais em p = 0 ≥ 200. Cabeçalho e cartão da porta legíveis sobre o branco (contraste AA).
2. **Travessia.** Ao passar pela porta, a passagem do branco de fora para a sala escura é bonita e contínua.
3. **Sala bem trabalhada.** Nada de vazio preto: piso escuro com reflexo suave e uma grade ou frisos âmbar
   finos, paredes com painéis e frisos de luz, teto com linhas de luz ou sancas, colunas ou arcos ao longo do
   corredor, uma plataforma redonda e iluminada sob cada robô, profundidade com névoa leve, e o telão no fim.
   Sofisticado, escuro e quente, na paleta da marca. Os robôs continuam sendo o centro do quadro.
4. **Desempenho.** O orçamento é da viagem inteira: nível alto ≤ 70 chamadas e ≤ 350 000 triângulos por
   quadro. Use `InstancedMesh`, geometrias mescladas e texturas pequenas geradas em código; médio e baixo
   mais leves. Descarte completo (geometrias, materiais e texturas liberados).

## Aceite

- Portão: `parede` ≥ 200; o orçamento por quadro (`render` no `gate.json`) dentro do limite em todas as
  estações. As outras medidas são de outras tarefas.
- Prints em 1440×900 e 375×812: porta (p = 0 e 0,05), travessia (0,12 e 0,15), sala em cada estação e telão.
  Abra e descreva.
- `node scripts/check-lab-porta.mjs` e `node scripts/check-lab-ambiente.mjs` com `ROV_SEM_GPU=1` passam,
  ajustados ao visual novo.
