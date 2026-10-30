# Tarefa `home-3d` — a página inicial passa a ser a viagem 3D

Leia antes `docs/nuvem/briefs/noite-comum.md`.

## Pode mudar

- `src/pages/index.astro` (a home)
- Componente novo `src/components/Viagem.astro`, com o conteúdo de `src/pages/teste-3d/viagem.astro`
- `src/pages/teste-3d/viagem.astro` (passa a usar o componente; continua existindo para os checks)
- `src/layouts/Base.astro` e `src/components/Cabecalho.astro`, só o necessário para a home 3D
  (cabeçalho legível sobre a cena, `noindex` só nas páginas de teste)
- `scripts/check-viagem.mjs`, `scripts/check-links.mjs`, `scripts/check-a11y.mjs`, `scripts/check-teclado.mjs`,
  `scripts/check-overflow.mjs`, só para incluir a home nova
- `astro.config.mjs`, só o filtro do sitemap

Não mexa nos módulos da cena (`src/scripts/viagem/`, `src/scripts/viagem3d.js`).

## Objetivo

O dono do site quer o site inteiro em 3D: a home deixa de ser a página de fundo liso com imagens e passa a ser
a viagem (porta, sala, robôs, telão, vitrine). Uma única implementação: um componente usado pela home e pela
rota de teste. Na home, indexável (sem `noindex`), com título e descrição da home atual, link canônico e
sitemap. O caminho estático (sem WebGL, movimento reduzido, economia de dados) continua mostrando as imagens
das estações e os cartões, então ninguém fica sem conteúdo. As outras páginas (Soluções, Agentes, Sobre,
Contato, Legal) continuam como estão.

## Aceite

- `npm run build`, `npm run check:links`, `npm run check:overflow`, `npm run check:a11y` e
  `npm run check:teclado` passam (restaure os arquivos de relatório versionados que os checks reescrevem).
- `node scripts/check-viagem.mjs` passa na rota de teste; a home abre a mesma viagem (print em p = 0 e 0,3).
- Sem JS, a home mostra os cartões em ordem e os botões de WhatsApp.
