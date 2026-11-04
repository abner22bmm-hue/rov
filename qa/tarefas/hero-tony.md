# Hero no estilo da imagem do Tony (aplicar nos arquivos, não só sugerir)

Imagem de referência: `referencias/mockups/06-hero-tony-nov.jpg` — abra e olhe.
Já existem mudanças parciais (não commitadas) de outro agente em `Hero.astro`, `Header.astro`, `copy.ts`, `rov-layers.ts`, `efeitos.css`: revise e continue a partir delas.

Pedido do Tony:
1. Hero parecido com a imagem. NÃO altere o vídeo em loop (L0) nem seu enquadramento.
2. "Quem lidera, chega primeiro." menor (~3,7vw no desktop) e no canto inferior esquerdo; "primeiro." laranja.
3. Subtítulo menor e resumido: "Agentes de IA no WhatsApp que respondem antes da concorrência." (chave `hero.subtitulo` em `src/content/copy.ts`).
4. Indicador "role para ver como" bem menor.
5. "ROV" gigante centralizado como na imagem: ~94–96vw de largura no desktop, topo logo abaixo do header, base ~65% da altura; no celular preenche a largura com folga dos gutters. Lógica em `src/scripts/effects/rov-layers.ts` (`dimensionar`) e `.rov-camadas*` em `src/styles/efeitos.css`. A máscara `public/masks/L0-texto.png` (andorinhas na frente) fica alinhada ao vídeo e não depende da posição do texto.
6. Nenhuma sombra no hero: sem véu atrás do texto (`.hero__texto::before`), sem `text-shadow` no texto do hero, sem o véu escuro embaixo do header no topo da página (`::after` em `Header.astro`); o vidro do header rolado pode ficar.

Pode editar só: `src/components/sections/Hero.astro`, `src/scripts/effects/rov-layers.ts`, `src/styles/efeitos.css` (bloco efeito 0), `src/components/ui/Header.astro` (véu/sombra), `src/content/copy.ts` (`hero.subtitulo`). Não mexa em `src/scripts/engine/`, vídeos, `motion.ts`, outras seções. Sem commit.

Verificação obrigatória:
- `npm run build` sem erro/aviso; `npm run check` 0/0/0.
- Screenshots JPEG do hero no topo em 1440×900, 1440×800, 1280×720, 1920×1080, 390×844, 360×740 em `qa/screenshots/hero-tony/` (sirva com `node node_modules/astro/bin/astro.mjs preview --port <livre> --host 127.0.0.1 --ignore-lock`, encerre pelo PID; Playwright via `require('playwright')`). OLHE as imagens, compare com a referência e ajuste. Sem sobreposição ROV×texto×botões, sem rolagem horizontal, sem erro de console.
- Contraste: o Tony quer sem sombra; não recoloque véu. Meça e informe com `node scripts/contraste.mjs --ys 0,150,300`.

Relatório final curto: arquivos, o que mudou, tamanhos finais, contraste medido, screenshots.
