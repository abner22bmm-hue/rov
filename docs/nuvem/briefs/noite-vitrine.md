# Tarefa `vitrine` — depois do telão, uma cena 3D que mostra que a ROV cria sites

Leia antes `docs/nuvem/briefs/noite-comum.md`.

## Pode mudar

- `src/scripts/viagem/roteiro.js`: um trecho novo `vitrine` no fim de `TRECHOS` (redistribua os trechos sem
  encurtar as estações dos robôs; pode aumentar `TRILHA_TELAS`) e os textos novos em `TEXTOS.vitrine`.
- Arquivo novo `src/scripts/viagem/vitrine.js` (a cena nova).
- `src/scripts/viagem3d.js`: criar, carregar sob demanda, atualizar e descartar a vitrine; caminho da câmera
  do telão até ela.
- `src/pages/teste-3d/viagem.astro`: o cartão HTML da vitrine (e a imagem do caminho estático, se houver).
- `scripts/check-viagem.mjs`: acompanhar o trecho novo.

Não mexa nos robôs, na porta, em `ambiente.js` nem em `sala.js`.

## Objetivo

Depois do telão (que mostra páginas reais do site da ROV), a câmera segue para uma vitrine 3D que mostra,
pela rolagem, a ROV construindo um site: blocos de uma página (cabeçalho, título, imagem, cartões, botão
de WhatsApp) que entram no lugar um a um conforme a rolagem avança, e no fim a página pronta num notebook e
num celular em 3D, lado a lado, com as capturas reais do site (`public/media/viagem/site-*.webp`). Modelos de
aparelho feitos em código, lisos, na paleta (grafite, off-white, âmbar). Tudo guiado pela rolagem: parada a
rolagem, a cena para. Nada brusco: entradas com ease-in-out, sem saltos.

O cartão da vitrine: título e texto curtos sobre a criação de sites, com botões de WhatsApp e diagnóstico
(`links.whatsapp` e `links.diagnostico` de `src/lib/site.ts`). Os textos novos vão em `TEXTOS.vitrine` e
só podem afirmar o que já está escrito em `src/pages/solucoes/site.astro` ou na home (`src/pages/index.astro`,
item "Site institucional"). Sem número de resultado, sem percentual, sem case.

A viagem passa a terminar numa chamada para ação clara (hoje termina no rodapé da página Contato do telão).

## Aceite

- Prints em 1440×900 e 375×812 no começo, no meio e no fim da vitrine (abra e descreva).
- Orçamento no nível alto (≤ 70 chamadas e ≤ 350 000 triângulos) também na vitrine.
- Descarte completo da vitrine (geometrias, materiais e texturas).
- Caminho estático (sem WebGL) e movimento reduzido mostram o cartão da vitrine.
- `node scripts/check-viagem.mjs` com `ROV_SEM_GPU=1` passa; o portão (`~/evid/noite/gate.mjs`) não piora.
