# Tarefa `final` — capturas atualizadas, caminho estático novo e verificação completa

Leia antes `docs/nuvem/briefs/noite-comum.md`.

## Pode mudar

- `src/scripts/viagem/roteiro.js`: só `PAGINAS_TELA` e `CAPTURAS_VITRINE` (quais páginas e recortes aparecem)
- `scripts/capturar-site-viagem.mjs`, `scripts/capturar-estacoes-viagem.mjs`
- `public/media/viagem/*.webp` (regerados pelos scripts, nunca à mão)
- `public/media/og/home.jpg` (imagem de compartilhamento da home), gerada a partir da cena
- `scripts/check-viagem.mjs`, só o controle `travessiaBaixo`, se a causa for o controle
- `src/scripts/viagem/porta.js` ou `ambiente.js`, só se a causa da falha `travessiaBaixo` for a cena
- `verificacao/a11y/*` (relatórios regenerados pelos checks)

## Problemas

1. A home (`/`) agora é a viagem 3D. O telão (`PAGINAS_TELA` inclui `'/'`) e o notebook da vitrine
   (`CAPTURAS_VITRINE`, recortes de `site-inicio-*.webp`) ainda mostram capturas da home antiga, que não existe
   mais. Troque `'/'` por uma página real que exista hoje (por exemplo `/solucoes/site/`), recapture com
   `scripts/capturar-site-viagem.mjs` e escolha recortes bons para a vitrine a partir das capturas novas.
   Recapturar `'/'` não serve: mostraria a própria viagem.
2. As imagens do caminho estático (`public/media/viagem/estacao-*.webp`) mostram a cena antiga. Ajuste
   `scripts/capturar-estacoes-viagem.mjs` aos trechos novos (o momento `tela` passa a ser
   `TRECHOS.tela[1] - 1e-4` e entra o momento `vitrine` em p = 1) e regere todas.
3. `node scripts/check-viagem.mjs` reprova só por `Controle negativo travessiaBaixo foi aceito` (fração de
   pixels com um canal em 255 de 0,0087 contra 0,0089). Descubra se a cena nova da travessia no nível baixo
   ficou perto demais do limite ou se o controle precisa de outra quebra. Corrija a causa, sem afrouxar o check.
4. A imagem de compartilhamento da home (`/media/og/home.jpg`) deve mostrar a cena da porta.

## Aceite

Verificação completa no seu worktree, todas com exit 0, nesta ordem: `npm run build`, `npm run check:links`,
`npm run check:overflow`, `npm run check:a11y`, `npm run check:teclado`, `node scripts/check-viagem.mjs`
(com `ROV_SEM_GPU=1`) e o portão `/root/evid/noite/gate.mjs`. Prints do telão, da vitrine e de 3 imagens
estáticas novas, abertos e descritos.
