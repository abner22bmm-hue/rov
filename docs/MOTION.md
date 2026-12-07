# MOTION — motor de scroll, vídeos e efeitos

## Conceito

O fundo é um filme único: uma andorinha voando do hero até o rodapé. Ele é feito de **loops** (no hero, no rodapé e, quando a história pede, no meio da página) e de **trechos** controlados pelo scroll. O último quadro de um trecho é igual ao primeiro do próximo, então a emenda é invisível.

```
[L0] → S1 ─┬ (parado: "O problema") → fechar-branco → BRANCO → [L3] ─ papel → S5 (croqui → toca) → S5b → S6 (bando, "Soluções") ─ [L4] ("Por que", "Prova") ─ S7 (mergulho, "Pra quem", "Perguntas") → S8 (pouso "AGÊNCIA ROV", "Contato") → [LF]
hero  viagem  loja fechada             S1 fecha         título    mesa: "A ROV responde"      + "Voe mais alto."               "ROV" 3 andorinhas       floresta                         fachada                       crepúsculo (véu sobre S8-fim)
                                                                  + "Módulos"
```

Fluxo da v12 (fase 3): o fundo passa por estados amarrados ao DOM (ver "Fluxo da página" abaixo). Saíram do filme (os arquivos continuam em `assets/videos/`): `L2` (fio), `S3` e `S4`.

### Nomes e sufixos

- **Trechos** (`S…`): tocados pelo scroll. Podem ter sufixo de letra quando um trecho foi dividido ou inserido depois (ex.: `S1b`; na v11 a viagem do hero era `S1` + `S1b` + `S2`). A ordem é a da tabela de capítulos em `src/config/motion.ts`, não a ordem alfabética.
- **Loops** (`L…`): `<video>` em loop, independente do scroll. `L0` é o hero, `L3` (a mesa, v12 fase 3) acompanha "A ROV responde" e "Módulos" e `LF` é o rodapé. O `L2` (fio) saiu do fluxo.
- Dois ou mais trechos seguidos sem seção entre eles formam **uma zona de viagem só** (a altura é a soma das durações). Na v11 era o caso de `S1` + `S1b` + `S2`; desde a v12 a viagem do hero é um vídeo só (`S1`), sob o hero preso.

### A verdade são os vídeos

O **keyframe de cada seção é o último quadro do trecho que chega nela**, extraído do vídeo pelo pipeline. Os quadros extraídos ficam em `assets/keyframes/from-video/` (`S1-fim.png`, `S5-fim.png`…, `L0-inicio.png` / `L3-inicio.png` para os loops e `S5-inicio.png`, o croqui, que é o quadro 0 do S5). `K0.png` e `K1.png` ficam guardados como referência e só são usados se não houver vídeo.

### Situação atual dos vídeos

| Ordem | Id | Arquivo | Chega em | Situação |
| --- | --- | --- | --- | --- |
| 1 | L0 | `L0-hero-loop.mp4` | 1. Hero | vídeo |
| 2 | S1 | `S1.mp4` (nuvens → cidade → rua → pouso na placa da loja; 60 fps) | 2. O problema (o último quadro fica parado sob o texto) | vídeo |
| 3 | L3 | `L3-mesa-loop.mp4` (a andorinha na mesa ao lado do celular; fundo claro) | 3. A ROV responde + Módulos | vídeo |
| 4 | S5 | `S5.mp4` = quadros **0–240** (croqui → papel rasga → andorinha no poste; 30 fps) | 4. Como funciona (quadro 0) | vídeo |
| 5 | S5b | `S5.mp4` = quadros **240–480** (decola e voa sobre as nuvens; 30 fps) | 5. Reativação (quadro 480) | vídeo (recorte) |
| 6 | S6 | `S5.mp4` = quadros **480–720** (o bando se junta à andorinha; 30 fps) | 6. Soluções (quadro 720, H2 `"Voe mais alto."`) | vídeo (recorte) |
| 7 | L4 | `L4-rov-bando-loop.mp4` (cópia de `novos/L0b-loop-rov-bando-1080p.mp4`; 3 andorinhas + `"ROV"` 3D, fade `0,25 s`) | 7. Por que a ROV + 8. Prova | loop |
| 8 | S7 | `S7.mp4` (cópia de `novos/S-mergulho-nuvens-1080p.mp4`; 241 quadros, 24 fps nativos, sai de `L4` e mergulha até a floresta) | 9. Pra quem é + 10. Perguntas | vídeo |
| 9 | S8 | `S8.mp4` (cópia de `novos/S-pouso-agencia-rov-1080p.mp4`; 193 quadros, 24 fps nativos, copas até o pouso na `"AGÊNCIA ROV"`) | 11. CTA final (`#contato`) | vídeo |
| 10 | LF | — (`S8-fim` misturado ao véu crepuscular `#0077D9` → `#0B2540`) | Rodapé | placeholder |
| — | L2, S3, S4 | `L2-fio-loop.mp4`, `S3.mp4`, `S4.mp4` | fora do fluxo (v12 fase 3) | arquivos guardados, sem uso |

Sem emendas a fundir no filme novo: L0 → S1 e S1 → L3/S5 são cobertas pelas transições líquidas; o S5 tem `semEmenda` (o 1º quadro é o papel puro) e o S6 também (o quadro 160 é o último do S5 e o primeiro do S6: emenda contínua, SSIM 1,0 entre os WebP).

### S5 estendido ("Voe mais alto"): um arquivo, dois trechos (v12, 06/11)

`assets/videos/S5.mp4` (cópia de `assets/videos/novos/S5-estendido-1105_1.mp4`, que fica onde está; 1920×1080, **30 fps**, 14,43 s, 433 quadros) substitui o S5 de 24 fps e 143 quadros (guardado em `assets/videos/versao-anterior/v12a/S5.mp4`). Ele é dividido **por configuração**, sem cortar o arquivo, com dois campos genéricos de `ChapterConfig`:

- `arquivo`: nome do vídeo em `assets/videos/` quando difere do `id` (o S6 usa `arquivo: 'S5'`).
- `recorte: { de, ate }`: só os quadros `de`…`ate` (inclusivos, base 0) do vídeo normalizado, depois do `pularInicio` (no fps do normalizado; com `fps: 'nativo'` são os quadros do vídeo). O pipeline recorta com `trim` ao gerar a sequência e extrai os keyframes (`-inicio`, `-fim`) e o quadro de emenda do quadro certo do recorte. O hash do item inclui o recorte.

Corte no quadro **160** (5,33 s): é o mais parecido com o último quadro do S5 antigo entre os quadros 155–165 (SSIM 0,924; o vizinho 161 dá 0,888). S5 = 0–160 (161 quadros, 5,37 s, 456 vh a 85 vh/s); S6 = 160–432 (273 quadros, 9,1 s, 774 vh). O S6 tem `iniciaEm: '[data-subida-ini]'` (o quadro 160 segue parado até a "Reativação" sair inteira da tela) e a zona vazia leva `data-zona-fim="topo"`: o filme acaba quando o **fim da zona chega ao topo da tela** (nas outras zonas acaba no meio da tela), então "Soluções" fica com o **topo alinhado ao topo da tela** sobre o quadro 432 parado (contrato da variável `--sol-topo` em `Solucoes.astro`: os cards ficam abaixo do letreiro; o que passa da primeira tela rola por cima do quadro). Medido: a zona tem exatamente 774 vh, o filme anda os 774 vh. O `focus` dos dois é `[0.5, 0.5]` (o recorte do celular não pode saltar na emenda). O tema do S6 é fixo `light-on-dark` (links brancos). Peso (`public/frames`): S5 desktop 10,3 MB e celular 2,9 MB; S6 desktop 11,0 MB e celular 3,8 MB (celular a 30 fps também: é curto).

O letreiro "VOE MAIS ALTO" vem **dentro do vídeo** (exceção à regra 2, pedida pelo Tony, como o "ROV" do hero); o mesmo texto precisa existir em HTML acessível na seção Soluções (ver DECISIONS).

Visual: **claro e vibrante** (céu azul forte e saturado, nuvens brancas brilhantes). Cada trecho pode ter um clima de cor diferente; o texto se adapta pelo campo `theme` do manifest.

## Arquivos de entrada (o Tony coloca)

| Arquivo | Pasta | Observação |
| --- | --- | --- |
| `L0-hero-loop.mp4` | `assets/videos/` | Loop do hero; o loop perfeito é feito pelo script (crossfade) |
| `L3-mesa-loop.mp4` | `assets/videos/` | Loop da mesa ("A ROV responde" e "Módulos"); mesmo tratamento do L0 |
| `S1.mp4`, `S3.mp4` … `S9.mp4` | `assets/videos/` | Trechos; qualquer formato (ver normalização) |
| `LF-footer-loop.mp4` | `assets/videos/` | Mesmo tratamento do L0 |
| `K0.png`, `K1.png` | `assets/keyframes/` | Referência antiga; só usados se faltar o vídeo |
| `from-video/*.png` | `assets/keyframes/` | Gerados pelo pipeline a partir dos vídeos; não editar à mão |

Nenhum arquivo é obrigatório para o site funcionar: o que faltar cai no **modo placeholder**.

### Viagem do hero (v12): `S1` única, 60 fps

`assets/videos/S1.mp4` (original `2 (3) editado1.mp4`, 1920×1080, **60 fps**, 13,97 s, 838 quadros; trocado em 06/11 pela versão de melhor qualidade, a anterior está em `assets/videos/versao-anterior/v12a/`) substitui a viagem inteira da v11 (`S1` + `S1b` + `S2`, guardados em `assets/videos/versao-anterior/v11/`). Vai das nuvens à cidade ao pôr do sol, desce a uma rua de comércio e termina com a andorinha pousando na placa de uma loja de portas fechadas. Chega em "2. O problema" (`section: 'problema'`) e o último quadro fica parado sob o texto de "O problema"; depois ele fecha em branco (fluxo, abaixo).

Três campos novos em `ChapterConfig` (`src/config/motion.ts`), todos opcionais e lidos pelo pipeline e por `filme.ts`:

- `fps`: quadros por segundo extraídos **por tela** (`{ desktop, mobile }`, número ou `'nativo'`; o que faltar usa `motion.fps`). O S1 usa **60 no desktop (838 quadros, ~56 MB) e 30 no celular (419 quadros, ~9,5 MB)**: a 60 fps o celular passaria de 21 MB (limite de trabalho: ~12 MB). O manifest grava `chapters[].fps`; `seconds = quadros / fps`. O normalizado fica no maior dos dois fps. Os cues (`frame`) contam quadros do conjunto **desktop**; o celular converte por fração (`progresso × (quadrosDesktop − 1)`).
- `pularInicio`: quadros iniciais descartados na normalização (contados no fps do normalizado). O S1 anterior tinha 2 quadros pretos (luminância média 16/255) e usava `pularInicio: 2`; o S1 atual já começa com luminância ~178, então não usa `pularInicio` (sem isso, em vídeo com quadros pretos, a transição líquida do hero terminaria numa tela preta). O pipeline avisa (`AVISO … primeiro quadro está quase preto`) se o primeiro quadro gerado tiver luminância média < 25.
- `vhPorSegundo`: ritmo do trecho em vh de scroll por segundo de vídeo (sobrepõe `travelVhPerSecond[SemTexto]`). O S1 usa **85**: 13,97 s → ~1188 vh; com as duas faixas de transição (2 × 200 vh) a zona tem **1587 vh** (a página mede 1387 vh de zona + o espaçador `fechar`; ~10 700 px de filme a 900 px de altura = 12,8 px por quadro). Memória do motor inalterada (3 trechos comprimidos, 24 quadros decodificados no desktop, 48 no celular).

Cue `pouso-no-fio` (acende o "visto há 14 h" da conversa): quadro **740** do conjunto desktop (= quadro 740 do vídeo; o S1 não tem `pularInicio`), em que as garras tocam a placa (o S1 anterior usava o 844; o antigo S2, o 94). O rastro laranja (`orange-trail.ts`) está **desligado** (`src/config/trilha-s1.ts` vazio): a trilha medida era do S1 antigo; para religar é preciso medir a andorinha no vídeo novo.

### Normalização (o pipeline nunca rejeita um vídeo por formato)

Toda entrada passa por esta etapa antes de qualquer outra:
- corta para 16:9 pelo centro (ou pelo `focus` do capítulo) e redimensiona para **1920×1080**;
- converte para **24 fps** (vídeos em 30 fps, como o `S2.mp4`, são reamostrados);
- **descarta o áudio**;
- aceita qualquer codec que o ffmpeg leia (H.264, HEVC, VP9, ProRes…) e qualquer resolução.

O resultado intermediário fica em `.cache/normalized/` (fora do git) e é a base de tudo o que vem depois.

## Script `npm run frames` (`scripts/extract-frames.mjs`)

Use `ffmpeg-static` (devDependency) para não depender do ffmpeg do sistema. O script deve ser idempotente e só reprocessar o que mudou (comparar mtime ou hash).

0. **Normalização** de cada vídeo (ver acima).
1. **Trechos** (`S1`, `S3`…) → sequências `.webp`:
   - Desktop: `fps=24`, largura 1440, qualidade 80 → `public/frames/desktop/S1/0001.webp`…
   - Mobile: `fps=12`, largura 720, qualidade 70 → `public/frames/mobile/S1/0001.webp`…
   - **Fusão de emenda:** se a semelhança (SSIM) entre o último quadro de um trecho e o primeiro do seguinte ficar abaixo de 0,85, os 3 primeiros quadros do trecho seguinte são fundidos a partir do último quadro do anterior. A lista de emendas e notas vai para o manifest (`seams`).
2. **Loops** (`L0`, `L3`, `LF`) → loop sem emenda:
   - Crossfade de 1 s do fim para o começo (o vídeo final fica 1 s mais curto e o último segundo funde no primeiro).
   - Saída em `public/video/L0.mp4` (H.264, sem áudio, `+faststart`) e `public/video/L0.webm` (VP9), mais versões mobile com 720 px.
   - Pôster: primeiro quadro do loop final em `.webp`.
3. **Keyframes a partir dos vídeos:** último quadro de cada trecho e primeiro de cada loop → `assets/keyframes/from-video/*.png` (1920×1080) e `public/keyframes/*.webp` (1920 e 960 px). `K0.png`/`K1.png` só entram em `public/keyframes/` se não houver vídeo correspondente.
4. **Manifest** `public/frames/manifest.json`:

```json
{
  "version": 2,
  "fps": { "desktop": 24, "mobile": 12 },
  "loops": {
    "L0": { "section": "hero", "mp4": "/video/L0.mp4", "webm": "/video/L0.webm", "poster": "/video/L0.webp" },
    "L3": { "section": "rov-faz", "mp4": "/video/L3.mp4", "webm": "/video/L3.webm", "poster": "/video/L3.webp" },
    "LF": { "section": "rodape", "placeholder": true }
  },
  "chapters": [
    {
      "id": "S1", "order": 2, "section": "problema",
      "source": "video",
      "keyframe": "/keyframes/S1-fim.webp",
      "frames": { "desktop": 907, "mobile": 454 },
      "fps": { "desktop": 60, "mobile": 30 },
      "seconds": 15.12,
      "theme": "light-on-dark",
      "tint": "#BFE3FF",
      "focus": [0.62, 0.45]
    },
    { "id": "S3", "order": 4, "section": "rov-faz", "source": "video", "fps": { "desktop": 24, "mobile": 12 }, "…": "…" },
    { "id": "S5", "order": 8, "section": "como-funciona", "source": "placeholder" }
  ],
  "seams": [
    { "from": "S3", "to": "S4", "ssim": 0.61, "blended": 3 }
  ]
}
```

- `section: null` = o trecho não pousa numa seção; ele continua a zona de viagem com o trecho seguinte.
- `source`: `"video"` ou `"placeholder"`. O motor decide o desenho por este campo, nunca pelo nome do arquivo.

- `theme`: calculado pela luminância média do último quadro (`> 0.6` → `"dark-on-light"`, texto `--ink`; senão `"light-on-dark"`, texto branco). Pode ser sobrescrito em `src/config/motion.ts`.
- `tint`: cor média do último quadro (usada na grade, no header e nos cards de vidro).
- `focus`: ponto de interesse para o recorte `cover` no mobile (padrão centro-direita).

## Layout do scroll

- Um `<canvas>` fixo cobre a tela atrás de tudo (`position: fixed; inset: 0; z-index: 0`).
- As seções ficam no fluxo normal da página. **Entre duas seções existe uma "zona de viagem"** (espaçador) onde o trecho de vídeo é tocado pelo scroll.
- **v11: o texto corre sobre as zonas de viagem.** Cada seção (ou par: por-que + prova, pra-quem + perguntas) fica DENTRO de uma `.zona.zona--trecho[data-zona]`, em fluxo normal. O motor continua medindo `offsetHeight` real, então a zona cresce se o texto for maior que o mínimo. Contrato de DOM (variáveis CSS na zona): `--altura-min`, `--faixa-ini`, `--faixa-fim`, `--recuo-topo`, `--recuo-base` e `--cue-<nome>` (por exemplo `--cue-modulo-1`, posição do cue em `top` da zona, já descontadas as faixas).
- Altura mínima da zona = `faixaIni + seconds × taxa + faixaFim` (em vh), com `taxa = travelVhPerSecond` (50: 8 s = 4 telas) quando há texto e `travelVhPerSecondSemTexto` na viagem do hero. `faixaIni`/`faixaFim` = `transitions.percursoVh` (200) nas pontas ligadas a um loop de vídeo; hoje só a entrada da zona do S1 (saída do L0) e a da zona do S5 (saída do L3, `loopInicio`) têm faixa. Cálculo em `src/lib/filme.ts`; um `S5.mp4` novo muda a altura sem mexer em código.
- Recuo de texto (D14): `padding-top = faixaIni + 60vh` e `padding-bottom = faixaFim + 60vh` (só onde há faixa). Nenhum texto fica na tela durante uma faixa de transição, e como as zonas S6→S9 são adjacentes o vídeo nunca congela com texto na tela. "O problema" ganha `margin-top`/`margin-bottom` de 60vh pelo mesmo motivo.
- Com movimento reduzido ou sem JS (sem `motor-ativo`) a zona colapsa (`min-height: 0`, sem padding) e cada seção volta a ter `min-height: 100svh`, o keyframe parado e o véu estático.
- `motion.loopPorSecao` mapeia `rov-faz` e `modulos` para o `L3` (a mesa). Um loop próprio de vídeo no manifest tem prioridade; depois vem o vídeo mapeado; por último, o loop próprio em placeholder (como `LF`). As emendas S5→S6→…→S9 são diretas (sem faixa e sem loop).
- `modulos` (v12 fase 3): fora de qualquer zona, em fluxo normal sobre o L3; os cards entram por scroll (sem cues: o S4 saiu).
- O progresso do scroll dentro da zona de viagem → índice do quadro (`Math.round(p × (frames − 1))`). Desenhar com `drawImage` em modo `cover` com `focus`.
- Lenis para scroll suave; ScrollTrigger lê o scroll do Lenis.

### Leitura guiada pelo scroll (v11)

- Só "O problema" é cena presa: um `.cena[data-cena="problema"]` com `.cena__palco`. No desktop (a partir de 820px), `cenas.ts` aplica a compactação e só mantém `.cena--ativa` se o palco couber em `innerHeight + 4px`. O CSS usa `position: sticky; top: 0`, sem `pin` do GSAP, e um `::after` no fluxo cria o percurso extra (4 passos de 35svh). No celular, prende só o topo (título e conversa) com 3 passos de 30svh. A timeline dura 1: estabilização em 0–0,05, revelações até 0,86 e leitura final em 0,86–1, com `scrub: 0.5`.
- Todos os outros títulos de seção (`main h2.titulo` fora da cena) entram em fluxo (`emFluxo`): `SplitText` por palavra (`span.palavra`, `aria: 'none'`) revelado por scrub enquanto o título sobe pela tela. Destaques laranja e palavras manuscritas animam só a opacidade. O resto do conteúdo usa as entradas por fade de `entradas.ts` (alvos sem `data-cena-controlado`).
- Nada mais é preso: o texto corre em fluxo sobre as zonas de viagem (ver "Layout do scroll"). O croqui da andorinha (Como funciona) usa a própria seção como gatilho (`top bottom` → `60% center`).
- No resize (debounce de 180ms) e após a carga das fontes, o cabimento é medido novamente. Eventos internos `rov:cenas-desmontar` / `rov:cenas` liberam e remontam entradas e croqui. `ScrollTrigger.refresh()` roda ao montar e ao concluir essa troca.
- Âncoras: qualquer `#id` dentro de `main` é refeito (`irPara`) depois de reconstruções de layout enquanto a pessoa não rolar. A âncora do hero volta a 0. Foco de teclado dentro da cena do problema ainda incompleta leva ao platô final.
- Chapter-nav: a primeira seção de cada zona usa a zona inteira como caixa (o capítulo muda quando a zona cruza o meio da tela, antes do texto aparecer); `prova` e `perguntas` usam a própria seção.
- Movimento reduzido: nenhuma cena presa nem SplitText. Ao ativá-lo com a página aberta, o efeito mata timelines, remove marcas/classes e restaura o HTML original. Os fundos estáticos continuam usando `filme.ts`, sem consultar `loopPorSecao`.

### Carregamento

- Ao abrir: carrega só o pôster do hero e o loop L0. Os quadros do S1 começam a baixar depois do `load`.
- Quadros do S(n+1) começam a baixar quando o usuário passa da metade do S(n).
- Decodificar com `createImageBitmap` (em Web Worker se possível). Manter decodificados **no máximo 2 trechos** (atual + próximo); liberar os outros (`bitmap.close()`).
- Se o quadro pedido ainda não chegou, desenhar o mais próximo já carregado (nunca tela vazia).
- Limitar `devicePixelRatio` do canvas a 1.5. Escolher conjunto desktop/mobile por largura de viewport (`< 820px` → mobile).
- Pausar os `<video>` de loop quando estiverem fora da tela.

### Modo placeholder (trechos que ainda não têm vídeo)

Hoje apenas o `LF` permanece em placeholder. Para cada trecho com `source: "placeholder"`:
- No `#rodape` (`LF`), o canvas segura o último quadro real (`S8-fim`, fachada `"AGÊNCIA ROV"`) misturado ao degradê crepuscular azul conforme o rodapé entra na tela (`progressoRodape`), até existir `LF-footer-loop.mp4`. Se houver trechos de viagem ainda em `source: "placeholder"`, usa crossfade entre keyframes + zoom (1.0 → 1.06).
- Se só existir um, ou nenhum, desenhar um degradê de céu gerado no canvas usando a lista de cores de `src/config/motion.ts` (padrão vibrante: `#0099FF`, `#36ADFF`, `#E9F5FF`, `#6CC4FF`, `#0089E6`, `#FFFFFF`, `#4FB6FF`, `#BFE3FF`, `#0077D9`, `#A8D8FF`), com nuvens de meio-tom (efeito 3) animadas pelo scroll.
- Para um loop sem vídeo (hoje só o LF): o pôster parado com leve "respiração" (escala 1.00 ↔ 1.015 em 8 s); sem pôster, o degradê.

Assim o site inteiro é navegável e revisável hoje, e passa a usar os vídeos reais só com `npm run frames`.

### `prefers-reduced-motion` e sem JavaScript

- Sem canvas de scroll: cada seção usa o keyframe correspondente como `background-image` (ou o degradê placeholder), com fade simples entre seções.
- Loops viram o pôster parado. Efeitos 1, 2, 6, 7 e 9 mostram o estado final, sem animação.
- Todo o texto continua presente e legível no HTML.

## Fluxo da página (v12, fase 3)

O fundo é uma sequência de estados amarrados ao DOM. Tudo vem do scroll e é reversível (rolar para cima desfaz cada passo).

| # | Estado do fundo | O que está por cima | Como é decidido |
| --- | --- | --- | --- |
| 1 | `L0` em repouso | Hero | topo da página |
| 2 | Líquida `padrao` (abrir, `--ink`) L0 → S1 (faixa de 200 vh) | — | zona do S1 (`faixaIni`) |
| 3 | S1 toca (1188 vh a 85 vh/s) | — (hero preso) | zona do S1 |
| 4 | **Último quadro do S1 parado** | "O problema" (cena presa) | `parado` depois da zona |
| 5 | Líquida `fechar-branco` (o S1 fecha 100 % em branco) | — | espaçador `[data-faixa="fechar"]` (200 vh, `index.astro`): `viagem` S1 com `transicao` chegada → L3 |
| 6 | **Branco parado** (nenhum vídeo visível; o L3 já carrega e toca por baixo) | título de "A ROV responde" entra | `loop` L3 com `aparecer: 0` (respiro de 50 vh depois do espaçador) |
| 7 | O L3 aparece do branco (a opacidade do `<video>` = `aparecer`, pelo scroll) | título sobe; balões chegam | `loop` L3 com `aparecer` 0..1, ligado à posição de `[data-rovfaz-titulo]` (`fluxo.aparecer`: t = 0 com o topo a 42 vh, t = 1 a 12 vh (um pouco abaixo do header: a âncora #a-rov já pousa com o loop inteiro)) |
| 8 | **L3 toca em loop** | resto de "A ROV responde" e "Módulos" | `loop` L3 em repouso |
| 9 | Líquida `papel` (abrir; cobertura `#F4F4F0`, anel `--croqui-linha` + laranja sutil; centro na andorinha do L3) L3 → quadro 0 do S5 | — (respiro de 60 vh antes) | zona do S5 (`faixaIni`; `loopInicio: 'L3'`) |
| 10 | **Quadro 0 do S5 parado** (o croqui) | "Como funciona" (presa, 480 svh) | `viagem` S5 com progresso 0, de `faixaIni` até `[data-croqui-fim]` (`iniciaEm`) |
| 11 | **S5 toca** (quadros 0–160 do S5 estendido, 30 fps, 85 vh/s ≈ 456 vh) | — | zona do S5 depois do marco |
| 12 | **Quadro 160 parado** (o último do S5) | "Reativação" | `parado` S5 |
| 13 | **S6 toca** (quadros 160–432: a andorinha sobe e atravessa as nuvens; 85 vh/s ≈ 774 vh; começa com a Reativação já fora da tela e termina com "Soluções" alinhada ao topo) | — (zona vazia) | zona vazia `data-zona="S6"` em `index.astro` (`zonaVaziaAntes`); `iniciaEm: '[data-subida-ini]'` |
| 14 | **Quadro 432 parado** (o bando sobre as nuvens, com o letreiro "VOE MAIS ALTO" embutido) | "Soluções" | `parado` S6 |
| 15 | S6 → ponte L4 → S7 → S8 → LF | transição líquida `chegada-L4` (`120vh`) + loop `L4` + `saida-L4` (`120vh`) + mergulho `S7` + pouso `S8` + véu crepuscular no rodapé | zonas S7 e S8 + faixa `[data-faixa="L4"]` |

Peças do motor:
- `motion.ts`: `fluxo` (`depoisDe: 'S1'`, `loop: 'L3'`, `fechar`, `aparecer`), `chapters[].arquivo`/`recorte`/`iniciaEm`/`loopInicio`/`temaAte`/`semEmenda`/`keyframeInicio`, `loopPorSecao`, `temaDoLoop`, `transitions.liquida.porFaixa` e `centros.L3`.
- `linha-do-tempo.ts`: `Zona.inicioFilme` (fração em que o filme começa; antes disso o quadro 0 fica parado) e `noFluxo()`, que devolve os estados 5–8 depois do fim do S1. O `Estado` `loop` ganhou `aparecer?` (0 = branco, 0–1 = fade, ausente = loop inteiro).
- `motor.ts`: pinta o branco (`pintor.preencher`), conduz a opacidade do `<video>` (`style.opacity`), põe o tema (`temaDaFaixa`, `temaAte`, `temaDoLoop`) e a âncora de "Como funciona" pousa com a coreografia completa (82 % do percurso do croqui).
- `index.astro`: a zona do S5 envolve "Como funciona" (a seção presa) e o espaçador `.zona__filme` (altura do filme); a zona do S6 é um espaçador vazio (`.zona--vazia`, 774 vh, com `data-zona-fim="topo"`, lido em `linha-do-tempo.ts`: o limite final da zona é o fim dela no topo da tela em vez do meio, e a medida da zona ganha meia tela) entre "Reativação" e "Soluções"; "A ROV responde" e "Módulos" ficam fora de qualquer zona (o fundo vem do estado do fluxo).

**Tema do texto/header** (`<html data-theme>`): `dark-on-light` do `fechar-branco` (a partir de t = 0,25, porque a frente vem das bordas) até o papel rasgar no S5 (progresso 0,5; `temaAte`); `light-on-dark` (links brancos) sobre o céu azul do fim do S5, na "Reativação", durante toda a subida do S6 e em "Soluções" (o tema do S6 é fixo em `motion.ts`). Sem motor (movimento reduzido) o header acompanha a seção sob ele (`tema-estatico.ts`).

**Movimento reduzido:** "O problema" mostra o último quadro do S1; "A ROV responde" e "Módulos", o pôster do L3; "Como funciona", o quadro 0 do S5 (`keyframeInicio`; as anotações já aparecem desenhadas); "Reativação", o quadro 480 (`S5b-fim`); "Soluções", o quadro 720 (`S6-fim`); "Por que a ROV" e "Prova", o pôster do `L4` (`L4-inicio.png`); "Pra quem é" e "Perguntas", `S7-fim`; "Contato", `S8-fim` (`"AGÊNCIA ROV"`).

**Pipeline:** `npm run frames` agora também apaga o que gerou antes e já não está no filme (`public/frames/<tela>/<id>`, `public/video/<id>*`, `public/keyframes/<id>-(fim|inicio)-*`), para não ir ao deploy.

## Transição líquida (v12, WebGL), reutilizável e controlada por scroll

Substitui a transição PRETA da v11 como padrão (`motion.transitions.estilo: 'liquida'`). Arquivo: `src/scripts/engine/transicao-liquida.ts`. Baseada no componente `PageTransitionShader` do Great UI (MIT, Saurabh Sharma, crédito no topo do arquivo), modo "ripple" (`sin(π·t)`, onda `sin(dist·28 − time·8)·0,04`, anel em `smoothstep`) com a borda fluida (fbm) do modo "liquid". Origem e destino são as **imagens reais** como texturas (mesma conta de cover do pintor: o loop pelo `object-position`, o filme pelo `focus`), deformadas pela onda, com aberração cromática real (R/G/B deslocados, proporcional a `sin(π·t)`). Vale para todas as faixas loop ↔ filme, nos dois sentidos.

**Tudo pelo scroll:** `u_progress = t` e `u_time = t × tempoPorT`; sem relógio, sem rAF próprio, sem repintura parado, exatamente reversível (o shader não guarda estado). Sem salto em t = 0 nem em t = 1: nas pontas (±`extremo` = 1,2 %) o motor/ repouso pinta o quadro nítido e o shader já está sem onda. O GL desenha num canvas fora da tela e o resultado vai por `drawImage` ao canvas 2D no mesmo quadro (programa, buffers e texturas reaproveitados; sem alocação por quadro). A resolução do GL parte de `liquida.resolucao` (0,75 desktop / 0,6 celular) e **desce ×0,85 por vez** (mínimo 0,3) se a média móvel do tempo de CPU do desenho passar de `orcamentoMs` (6 ms), o que só acontece em GL por software; em GPU de verdade fica na resolução de partida.

### Como pedir uma transição (a API)

Cada faixa tem uma chave `<trecho>:<saida|chegada>:<loop>` (hoje `S1:saida:L0`, `S1:chegada:L3` e `S5:saida:L3`). Em `src/config/motion.ts`, `transitions.liquida`:

1. **Estilos nomeados** em `estilos` (tipo `EstiloLiquido`): `forma` (`'abrir'` | `'fechar'`), `cobertura` (cor da cobertura), `anel` (`[azul, laranja]`), `intensidadeAnel` (0–1) e `centro` (opcional). Cores = `'#rrggbb'` ou token do `tokens.css` (`'--ink'`, `'--cloud'`…).
2. **Qual faixa usa qual estilo:** `porFaixa: { 'S1:chegada:L3': 'fechar-branco' }`. Faixa que não está lá usa `padrao`.
3. **`forma: 'abrir'`** é a transição normal: a cobertura nasce no centro e engole a origem (0 → 0,44), tela toda na cor (0,44 → 0,56) e o mesmo anel revela o destino (0,56 → 1). **`forma: 'fechar'`**: a frente vem das bordas para o centro, fecha sobre a origem e **termina com a tela inteira na cor de cobertura** (t = 0: 100 % origem; t = 1: 100 % cor); não há destino e o filme extremo nem é pintado na saída. Reversível nas duas.
4. **Centro:** `centro` (fração da imagem do loop, ex.: `[0.44, 0.38]`) ou, sem ele, `liquida.centros[loop]` (L0 = `guideBird`, L3 = a andorinha na mesa, LF no meio). A conversão para a tela usa a mesma conta de cover do loop e fica presa a 6–94 % da tela.
5. **Estilos prontos:** `padrao` (abrir; cobertura `--ink` `#0b2540`; anel `--sky` → `--orange`), `fechar-ink` e **`fechar-branco`** (fechar; cobertura `--cloud` `#fdfdfe`; anel azul-claro `#6CC4FF` e laranja a 45 %: sutil), e **`papel`** (abrir; cobertura `#F4F4F0`, o papel do quadro 0 do S5; anel `--croqui-linha` com laranja a 28 %). Ligados na fase 3: `S1:chegada:L3` → `fechar-branco` e `S5:saida:L3` → `papel`. `EstiloLiquido.laranja` (0–1) controla quanto do anel vira a 2ª cor.

Tema do texto: cobertura escura em 'abrir' põe o texto claro-sobre-escuro entre `janelaTema` (0,34–0,66); cobertura clara nunca pede texto claro (`faixaEscuraLiquida`). A fase 3 deve decidir o tema perto de t = 1 de um 'fechar' branco (hoje não há regra: vale o tema normal do trecho).

**Debug:** `?liquida=fechar-branco` força um estilo em todas as faixas (qualquer chave de `estilos`); `?semwebgl` força a falta de WebGL (testa o fallback); `?debug=1` mostra `faixa  <sentido> t=…`.

**Fallback e reversão:** sem WebGL, com o shader sem compilar ou com `webglcontextlost`, o `Pintor` usa o `Desintegrador` (a transição preta da v11, abaixo), sem erro e sem recarregar. `desintegrar.ts` continua sendo a captura da saída congelada nos dois estilos. Para voltar tudo à v11: `transitions.estilo = 'preta'`.

Testes: `qa/tests/transicao-liquida.mjs` (capturas por t, `QA_FECHAR=1`, `QA_FALLBACK=1`, `QA_PERDA=1` perde o contexto no meio da faixa, `QA_REVERSO=1`, `QA_PERF=1`).

## Transições entre loop e scroll (v10)

### Modo atual: desintegração por rolagem (transição preta; fallback da líquida)

`motion.transitions.modo: 'rolagem'` usa Canvas 2D e **70vh exclusivos por transição** (`percursoVh`), somados por `filme.ts` sem sobrepor o filme. A antiga `bandaDissolucao: 0.22` foi removida: a velocidade da viagem continua definida por `travelVhPerSecond`. A altura efetiva da zona inclui os +50vh de `.fixa` no desktop; a faixa de transição é medida em pixels sobre essa altura, mantendo 70vh, e os cues continuam usando apenas o progresso central do S4.

- **Saída:** assim que entra na faixa, pausa o loop no quadro atual e guarda uma cópia do quadro inteiro. Durante os 70vh, o destino é exclusivamente o quadro 0 exato do primeiro trecho. Se ele ainda não chegou, segura o loop congelado, sem usar um quadro vizinho. Só depois da faixa o filme avança de 0 a 1.
- **Chegada:** o filme termina antes da faixa final. O último quadro exato (ou seu keyframe) é a origem; o loop fica pausado e busca `currentTime = 0`. Enquanto a busca não termina, usa seu pôster, nunca o quadro antigo. O destino também é capturado uma vez. O loop só toca fora da faixa, no repouso da seção.
- **Reversão:** o desenho depende apenas do progresso da rolagem. As duas pontas guardam capturas independentes, inclusive ao atravessar o centro e voltar: rebobinar o mesmo loop na chegada não apaga a saída. Ao voltar à seção de origem, restaura o instante congelado do vídeo e mantém a captura visível até o `seeked`, antes de retomar. Voltar ao repouso encerra as capturas; uma nova saída congela o novo instante do loop. O quadro bruto é preservado num resize e o recorte do loop continua igual ao CSS `object-position`. O ponto exato de início (`t = 0`) pertence ao repouso anterior; a junção S4 → S5 permanece contínua.
- **Parada:** o loop permanece pausado e o canvas só redesenha enquanto a posição suavizada muda ou quando chegam imagens/dados. Voltar à aba não pode tocar um vídeo durante a transição; um `play()` pendente também revalida o estado antes de continuar.
- **Hero e navegação:** texto/indicador seguem `rov:estado` e a mesma posição suavizada do filme. O texto some entre 6% e 78% da saída, quase invisível no clarão; anéis param ao sair do repouso, e o rastro só avança com os quadros reais do S1. Âncoras continuam pousando no platô da cena; `#inicio` restaura o hero e seu loop.

O efeito original da ROV (`desintegrar.ts`) tem quatro fases sobrepostas, apenas com inspiração de conceito da referência:

1. **0–0,48:** microfranja de 2 px junto ao foco, feita da própria imagem com canais vermelho e ciano deslocados; a diferença aparece nos contornos. Mantidos os grãos de 2–5 px, o espaçamento da trama e as 44/20 fatias de arrasto de 2–6 px, deslocadas 8–42 px (desktop/celular). A origem se abre da esquerda para a direita com uma máscara contínua, sem quantizar o progresso em centésimos. A entrada da resolução reduzida é suavizada nos primeiros 10%. Névoa `#F4FAFF` entra pela borda inferior esquerda a partir de 0,32.
2. **0,42–0,95 (pico 0,60):** névoa luminosa com núcleo `#FDFDFE`, bordas `#DCEEFF` e feixes finos de 4–20 px, comprimentos de 18%–60% da diagonal e ângulos irregulares, centrados em `focoLoop + [0.06, -0.02]`. Cada feixe perde intensidade ao longo do comprimento e nas duas bordas, sem cunhas opacas. Feixes e névoa focal formam um único sprite com alpha final limitado a **0,44**, mantendo a cena visível através da luz; a névoa inferior esquerda é uma camada separada, também translúcida.
3. **0,45–0,95:** todas as barras usam recortes reais da origem de 24–180 × 3–14 px, deslocados ±15–55 px. Cerca de 30% recebem uma sobreposição fraca dos próprios canais deslocados 1,5–2 px; não há pontas RGB sólidas. Só sementes acima de 0,94 recebem um véu branco de até 9,1% de alpha. Cada fatia contrai e desaparece com uma curva própria e contínua.
4. **0,65–0,95:** uma abertura suave limpa primeiro a esquerda, enquanto feixes e fatias encolhem em direção ao foco. A escala é o quadrado de `1 − smoothstep(0,65, 0,95, t)`, sem o antigo colapso concentrado em 0,62–0,72. Em 0,82 o sprite ocupa cerca de 16% da largura; o resíduo continua diminuindo até zero em 0,95. Os últimos 5% usam exclusivamente o destino nítido.

Textura, rampa de alpha e sprite de feixes/névoa são preparados fora do desenho recorrente. Os canais são separados por composição uma vez por captura, sem `getImageData`/`putImageData`. A erosão aplica textura e rampa diretamente na composição, dispensando o canvas intermediário de máscara; deixa de rodar aos 72%, quando já está transparente. Todas as camadas do efeito são desenhadas no buffer reduzido e ampliadas em **uma única chamada**, sobre o destino em resolução integral. Não há `filter`, `shadowBlur`, caminhos, novos gradientes, leitura do DOM nem alocação no desenho recorrente; o pintor guarda as medidas CSS ao redimensionar.

`motion.transitions` configura resolução **0,5× no desktop e 0,4× no celular**, 28/12 barras e 20/10 feixes. A área de cada buffer recorrente cai 75% no desktop e aproximadamente 72% no celular em relação à etapa 2 (1×/0,75×); isso não equivale a uma medição de tempo de quadro. Alvos: <4 ms no desktop, <2,5 ms no celular e scrub próximo da base fora da transição. O orquestrador deve repetir as capturas em 1440×900 e 390×844 e o scrub de 6 px por quadro, ida e volta, incluindo celular com CPU 4× mais lenta; o sandbox desta etapa não abre navegador. Parado na transição não há repintura contínua; o ticker compartilhado com Lenis/GSAP permanece sob gestão do motor. Movimento reduzido segue sem motor, com keyframes estáticos.

### Modo alternativo: nuvem por tempo

`modo: 'nuvem'` preserva o legado: cobertura de meio-tom branca, troca sob a cobertura e revelação. Hero: 350 + 450 ms, com trava do Lenis apenas na saída para baixo; loops intermediários e rodapé: 250 + 250 ms sem trava. Nesse modo não há faixa extra de rolagem. `percursoVh: 0` apenas desliga as faixas no modo `rolagem`, sem restaurar a antiga sobreposição.

## Efeitos (um arquivo por efeito em `src/scripts/effects/`)

Todos respeitam `prefers-reduced-motion`, param quando fora da tela e não bloqueiam a thread principal por mais de 4 ms por quadro.

**0. "ROV" gigante em camadas (hero).** O "ROV" em serifa fina fica por cima do vídeo, e as andorinhas que estão "na frente" das letras recortam o texto. Como no L0 os pássaros ficam parados no quadro (só batem as asas), uma **máscara estática** funciona:
- `scripts/make-bird-mask.py`: remove o fundo do primeiro quadro do L0 (`assets/keyframes/from-video/L0-inicio.png`; se não existir, `K0.png`) com a biblioteca `rembg`, modelo `u2net`, e gera `public/masks/L0-birds.png` em preto e branco, com dilatação de ~12 px para cobrir o bater das asas.
- A camada de texto usa `mask-image` com essa máscara invertida, recortando só a andorinha guia e a segunda (configurável). A terceira fica atrás das letras.
- Se o `rembg` não instalar ou não baixar o modelo, usar o texto com 85% de opacidade sem recorte, e registrar em `BLOCKERS.md`.

**1. Anéis de sinal (hero).** Círculos concêntricos pontilhados saindo da andorinha guia, como o "ping" de uma mensagem chegando: um anel a cada 2,4 s, raio até ~38vw, opacidade 0.5 → 0. Posição da andorinha guia em `src/config/motion.ts` (percentual do quadro; medir no `from-video/L0-inicio.png`).

**2. Rastro laranja (S1).** Uma linha fina laranja com leve brilho iridescente desenha o caminho do mergulho (do ponto da andorinha guia no `L0-inicio` ao ponto dela no `S1-fim`), ligada ao progresso do S1 via `stroke-dashoffset`. Some ao fim do trecho.

**3. Nuvens de meio-tom.** Nuvens feitas de pontinhos (ruído → grade de pontos com raio proporcional à densidade), em `--cloud`. Usadas na transição do hero, como divisores suaves nas bordas das seções e no rodapé. É a assinatura visual recorrente do site.

**4. Grade fina com estrelas.** Overlay fixo com 4 colunas de linhas de 1 px (`--hairline`) e estrelas de 4 pontas (✦, 7 px) nas interseções com uma linha horizontal a cada seção. Cor ajusta ao `theme` do capítulo. Opacidade baixa — é textura, não informação.

**5. Navegação de capítulos (lateral esquerda, desktop).** Risquinhos verticais, um por seção; o atual fica laranja e mostra o rótulo em JetBrains Mono (`CAP. 03 — COMO FUNCIONA`). Clicável (rola até a seção). Escondida no mobile.

**6. Palavra manuscrita.** As palavras `*medida*` (seção 4) e `*perguntar*` (seção 9) em Allura laranja "se escrevem" quando entram na tela. Preferência: converter a palavra em path no build (`opentype.js`) e animar `stroke-dashoffset`, depois preencher. Fallback: revelação com `clip-path` da esquerda para a direita.

**7. Croqui técnico (seção 4).** Uma andorinha em voo desenhada em linha fina (SVG, traço `--cloud` ou `--ink` conforme o tema) que se desenha com o scroll, com 5 chamadas numeradas ligadas a pontos do corpo. O contorno pode ser vetorizado a partir da máscara do K0 (`potrace`) ou desenhado à mão em SVG simples. Estilo: estudo de caderno técnico, linhas de construção e marcas de medida finas.

**8. Cards de vidro com parallax (seção 9).** Cada pergunta é um card de vidro em uma profundidade diferente (velocidades de parallax de 0.9× a 1.15×). Ao abrir, o card vem para a frente (escala 1.02, sombra maior). Um aberto por vez.

**9. Formulário-constelação (seção 10).** Três "estrelas" ligadas por linhas pontilhadas, uma por campo. Campo válido → a estrela acende (laranja) e a linha até a próxima se desenha. Ao enviar, um ponto laranja (a andorinha) percorre a constelação e o estado de sucesso aparece. Com movimento reduzido: só um ✓ por campo.

**10. Loop do rodapé.** `<video>` LF em loop atrás do "ROV" gigante do rodapé, com nuvens de meio-tom na base.

## Microinterações

- Botões: leve efeito magnético no hover (máx. 6 px), transição de cor 160 ms.
- Headlines das cenas: leitura por palavra com o SplitText disponível na versão instalada do GSAP; destaques entram inteiros. Fora das cenas, as entradas por linha continuam em `entradas.ts`.
- Cards: elevação de 2 px no hover. Nada de animação que atrase a leitura.

## Debug

`?debug=1` mostra um painel com: seção atual, trecho, índice do quadro, quadros carregados, fps do canvas e modo (vídeo/placeholder).

## Metas de desempenho

- LCP < 2,5 s no mobile (pôster do hero otimizado, fontes com `font-display: swap`, só as fontes usadas).
- Nenhum quadro acima de 16 ms no scroll em desktop médio.
- Primeira carga < 1,5 MB antes de qualquer interação.
