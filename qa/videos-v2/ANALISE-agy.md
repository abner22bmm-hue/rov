Aqui está a análise comparativa completa entre os vídeos atuais em [`assets/videos/`](file:///home/user/rov/.worktrees/videos-v2/assets/videos/README.md), os quadros extraídos a 24 fps em [`public/frames/desktop/`](file:///home/user/rov/.worktrees/videos-v2/public/frames/manifest.json), os keyframes em `assets/keyframes/from-video/` e as duas novas partes em `assets/videos/novos/`.

---

### 1. Duração e taxa de quadros (FPS) das partes novas

| Arquivo | Conteúdo correspondente | Duração original somada (24 fps) | Duração da parte nova | Velocidade / FPS efetivo |
| :--- | :--- | :--- | :--- | :--- |
| [`rov-parte-1.mp4`](file:///home/user/rov/.worktrees/videos-v2/assets/videos/novos/rov-parte-1.mp4) | `S1` + `S1b` + `S2` | **18,08 s** (434 quadros: 145 + 145 + 144) | **10,83 s** | Acelerado em **~1,55× a 1,60×** (percorre ~36–38 quadros da fonte 24 fps por segundo; exportado a 24/30 fps com *time-stretch* + pequenos cortes de cauda) |
| [`rov-parte-2.mp4`](file:///home/user/rov/.worktrees/videos-v2/assets/videos/novos/rov-parte-2.mp4) | `S3` + `S4` | **15,84 s** (380 quadros: 190 + 190) | **10,78 s** | Acelerado em **~1,46× a 1,50×** (percorre ~35 quadros da fonte 24 fps/s em `S3` e 36 quadros/s em `S4`) |

---

### 2. Pontos de corte de cada trecho e relação com `L0` e `L2`

#### Em [`rov-parte-1.mp4`](file:///home/user/rov/.worktrees/videos-v2/assets/videos/novos/rov-parte-1.mp4) (total: **10,83 s**)
- **Relação com [`L0-hero-loop.mp4`](file:///home/user/rov/.worktrees/videos-v2/assets/videos/L0-hero-loop.mp4)**: **Sim**, começa em `0,00 s` exatamente na pose final/inicial de `L0` ([`L0-inicio.png`](file:///home/user/rov/.worktrees/videos-v2/assets/keyframes/from-video/L0-inicio.png) / `S1/0001.webp`, com as 3 andorinhas sobre as nuvens antes do mergulho).
- **Fim de `S1` (`0,00 s` → `3,42 s`)**: termina em **`3,42 s`**, batendo com [`S1-fim.png`](file:///home/user/rov/.worktrees/videos-v2/assets/keyframes/from-video/S1-fim.png) (`S1/0145.webp`, andorinha no clarão entre as nuvens vendo o campo/cidade lá embaixo).
- **Fim de `S1b` (`3,42 s` → `6,83 s`)**: termina em **`6,83 s`**. Os últimos ~15 quadros do [`S1b.mp4`](file:///home/user/rov/.worktrees/videos-v2/assets/videos/S1b.mp4) original (do quadro ~130 ao 145, onde chegava em [`S1b-fim.png`](file:///home/user/rov/.worktrees/videos-v2/assets/keyframes/from-video/S1b-fim.png)) foram aparados na emenda para entrar direto no voo rasante de `S2`.
- **Fim de `S2` (`6,83 s` → `10,83 s`)**: termina em **`10,83 s`** (fim do arquivo), cravado em [`S2-fim.png`](file:///home/user/rov/.worktrees/videos-v2/assets/keyframes/from-video/S2-fim.png) (`S2/0144.webp`).
- **Relação com [`L2-fio-loop.mp4`](file:///home/user/rov/.worktrees/videos-v2/assets/videos/L2-fio-loop.mp4)**: **Sim**, o último quadro de `rov-parte-1.mp4` (`10,83 s`) é a andorinha pousada no fio olhando para a esquerda, emendando direto no início de `L2` ([`L2-inicio.png`](file:///home/user/rov/.worktrees/videos-v2/assets/keyframes/from-video/L2-inicio.png)).

#### Em [`rov-parte-2.mp4`](file:///home/user/rov/.worktrees/videos-v2/assets/videos/novos/rov-parte-2.mp4) (total: **10,78 s**)
- **Relação com [`L2-fio-loop.mp4`](file:///home/user/rov/.worktrees/videos-v2/assets/videos/L2-fio-loop.mp4)**: **Sim**, começa em `0,00 s` exatamente na mesma pose do fim/início de `L2` ([`L2-inicio.png`](file:///home/user/rov/.worktrees/videos-v2/assets/keyframes/from-video/L2-inicio.png) / `S3/0001.webp`), no instante em que a andorinha se projeta para decolar do fio.
- **Fim de `S3` (`0,00 s` → `5,64 s`)**: termina em **`5,64 s`**, correspondente a [`S3-fim.png`](file:///home/user/rov/.worktrees/videos-v2/assets/keyframes/from-video/S3-fim.png) (`S3/0190.webp`, voo rasante sobre o capim dourado).
- **Fim de `S4` (`5,64 s` → `10,78 s`)**: termina em **`10,78 s`** (fim do arquivo), correspondente a [`S4-fim.png`](file:///home/user/rov/.worktrees/videos-v2/assets/keyframes/from-video/S4-fim.png) (`S4/0190.webp`, bando de 4 andorinhas em formação diagonal/V).

---

### 3. O que mudou em cada trecho

1. **`S1` (de `6,04 s` para `3,42 s`)**:
   - Foi acelerado (~1,7×) e teve enxugada aquela desaceleração/flutuação quase parada dentro do buraco de nuvem no terço final (`S1/0100` a `0145`). A passagem pelas nuvens ficou bem mais contínua.
2. **`S1b` (de `6,04 s` para `3,41 s`, entre `3,42 s` e `6,83 s`)**:
   - Acelerado em **1,58×** (38 quadros originais por segundo) e **aparado nos últimos ~15 quadros** (`S1b/0130..0145`). Antes, a andorinha nivelava totalmente de perfil sobre os telhados ([`S1b-fim.png`](file:///home/user/rov/.worktrees/videos-v2/assets/keyframes/from-video/S1b-fim.png)); agora o corte para `S2` acontece ~0,4 s antes, enquanto ela ainda termina a curva sobre as casas.
3. **`S2` (de `6,00 s` para `4,00 s`, entre `6,83 s` e `10,83 s`)**:
   - Acelerado de forma linear em exatos **1,50×** (36 quadros da fonte 24 fps por segundo, ou 45 quadros da fonte original de 30 fps por segundo), sem corte de conteúdo no pouso.
4. **`S3` (de `7,92 s` para `5,64 s`, entre `0,00 s` e `5,64 s` da Parte 2)**:
   - Acelerado em **~1,44×** (~34,5 quadros originais por segundo). Mantém toda a trajetória de saída do fio, mergulho e voo rasante na grama.
5. **`S4` (de `7,92 s` para `5,14 s`, entre `5,64 s` e `10,78 s` da Parte 2)**:
   - Acelerado em **1,50×** (36 quadros originais por segundo), preservando a entrada das 3 andorinhas extras até formar o bando de 4 aves no final.

---

### 4. Momentos-chave (Cues) nas partes novas

#### (a) Pouso no fio (`pouso-no-fio`) em [`rov-parte-1.mp4`](file:///home/user/rov/.worktrees/videos-v2/assets/videos/novos/rov-parte-1.mp4)
- **`9,50 s`** (equivale a `S2/0096.webp`, ou `4,00 s` do `S2` atual): **exato momento em que as garras tocam o fio** (asas ainda abertas freando).
- **`9,72 s`** (equivale a `S2/0104.webp`, ou `4,33 s` do `S2` atual — onde está o cue `pouso-no-fio` hoje em [`motion.ts`](file:///home/user/rov/.worktrees/videos-v2/src/config/motion.ts)): **corpo firmado no fio** recolhendo as asas.
- **`10,17 s`** (equivale a `S2/0120.webp`): asas totalmente fechadas na pose de repouso.

#### (b) Entrada de cada andorinha no bando em `S4` em [`rov-parte-2.mp4`](file:///home/user/rov/.worktrees/videos-v2/assets/videos/novos/rov-parte-2.mp4)
Verificando o que acontece nos quadros `54`, `100` e `150` do [`S4.mp4`](file:///home/user/rov/.worktrees/videos-v2/assets/videos/S4.mp4) atual (24 fps) e onde cada um cai na [`rov-parte-2.mp4`](file:///home/user/rov/.worktrees/videos-v2/assets/videos/novos/rov-parte-2.mp4):

1. **1ª entrada (`modulo-1`, quadro 54 de `S4` = `2,25 s` de `S4`)**:
   - *O que acontece no vídeo*: a **2ª andorinha** entra pela borda direita do quadro (cabeça, peito e asa já dentro do terço direito, emparelhando com a andorinha-guia).
   - *Instante em `rov-parte-2.mp4`*: **`7,10 s`** (`1,46 s` após o início de `S4`).
2. **2ª entrada (`modulo-2`, quadro 100 de `S4` = `4,17 s` de `S4`)**:
   - *O que acontece no vídeo*: a **3ª andorinha** já despontou mais ao fundo no centro-alto (ela surge por volta do quadro 84 / **`7,94 s`** da Parte 2) e, no quadro 100, a **4ª andorinha** aponta na borda extrema direita consolidando o grupo intermediário.
   - *Instante em `rov-parte-2.mp4`*: **`8,33 s`** (`2,69 s` após o início de `S4`).
3. **3ª entrada (`modulo-3`, quadro 150 de `S4` = `6,25 s` de `S4`)**:
   - *O que acontece no vídeo*: a **4ª andorinha** na direita entra de corpo inteiro no quadro com as asas erguidas, completando a formação final em V/diagonal com as **4 andorinhas** alinhadas.
   - *Instante em `rov-parte-2.mp4`*: **`9,67 s`** (`4,03 s` após o início de `S4`).

---

### 5. Riscos, cortes secos e pontos de atenção

1. **Redução de ~38% na quantidade de quadros e impacto na velocidade do scroll**:
   - Como as partes novas estão aceleradas em ~1,5× (`10,83 s` em vez de `18,08 s` na Parte 1; `10,78 s` em vez de `15,84 s` na Parte 2), extrair a 24 fps gerará **~260 quadros na Parte 1** (contra 434 atuais) e **~259 quadros na Parte 2** (contra 380 atuais).
   - Se o [`motion.ts`](file:///home/user/rov/.worktrees/videos-v2/src/config/motion.ts) mantiver `travelVhPerSecond = 18` calculado sobre a nova duração em segundos, as zonas de viagem ficarão ~38% mais curtas e o vídeo passará ainda mais rápido no scroll. Para manter a suavidade/densidade de quadros por vh, vale **desacelerar os trechos de volta ao tempo natural (~0,66× com `setpts` no ffmpeg)** ou **aumentar `travelVhPerSecond` (ex.: de 18 para ~26–28 vh/s)** ao fatiar.
2. **Corte seco mais curto na emenda `S1b → S2` (`6,83 s` da Parte 1)**:
   - Como os últimos ~15 quadros de `S1b` ([`S1b-fim.png`](file:///home/user/rov/.worktrees/videos-v2/assets/keyframes/from-video/S1b-fim.png)) foram cortados, a transição do sobrevoo das casas (`S1b/0129`) para a entrada lateral sobre o campo (`S2/0001`) em **`6,83 s`** acontece sem aquele final nivelado de `S1b`. Como `S1b` não tem parada de seção (`section: null`) e emenda direto em `S2`, convém aplicar `seamBlend` (3 quadros) exatamente no corte em `6,83 s`.
3. **Pulo de asa na emenda `S3 → S4` (`5,64 s` da Parte 2)**:
   - No vídeo bruto, a passagem de `S3` para `S4` (mesmo cenário de capim, mas outra geração de vídeo) tem diferença na fase de batida da asa (SSIM original `0,607`). Se `rov-parte-2.mp4` for fatiada em `S3` (`0,00–5,64 s`) e `S4` (`5,64–10,78 s`), o `seamBlend` de 3 quadros do [`extract-frames.mjs`](file:///home/user/rov/.worktrees/videos-v2/scripts/extract-frames.mjs) continuará suavizando essa emenda automaticamente; se for usada inteira sem fatiar, o pulo de asa em **`5,64 s`** ficará visível no scroll lento.
4. **Sem quadros congelados/repetidos**:
   - Não há quadros duplicados ou travados em nenhuma das duas partes; o movimento é contínuo do início ao fim (inclusive a parada lenta no clarão da nuvem no fim de `S1` foi limpa).

---

### Tabela final de cortes e cues

| Arquivo novo | Trecho / Cue | Início (s) | Fim (s) | Duração (s) | Quadro equivalente no acervo atual (24 fps) | Observação de emenda / ação |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| **`rov-parte-1.mp4`** | **`S1`** (Mergulho nas nuvens) | `0,00` | `3,42` | `3,42` | `S1/0001` → `S1/0145` (`S1-fim.png`) | Começa exatamente no fim/início de `L0` (`L0-inicio.png`) |
| **`rov-parte-1.mp4`** | **`S1b`** (Descida das nuvens) | `3,42` | `6,83` | `3,41` | `S1b/0001` → `S1b/0129` | Últimos ~15 quadros antes de `S1b-fim.png` foram cortados |
| **`rov-parte-1.mp4`** | **`S2`** (Voo baixo até o fio) | `6,83` | `10,83` | `4,00` | `S2/0001` → `S2/0144` (`S2-fim.png`) | Termina exatamente no início de `L2` (`L2-inicio.png`) |
| **`rov-parte-1.mp4`** | *Cue:* `pouso-no-fio` (toque das garras) | `9,50` | — | — | `S2/0096` (`4,00 s` de `S2`) | Garras tocam o fio (`2,67 s` dentro do novo `S2`) |
| **`rov-parte-1.mp4`** | *Cue:* `pouso-no-fio` (corpo firmado) | `9,72` | — | — | `S2/0104` (`4,33 s` de `S2`) | Equivalente exato ao quadro 104 atual (`2,89 s` dentro do novo `S2`) |
| **`rov-parte-2.mp4`** | **`S3`** (Saída do fio e rasante) | `0,00` | `5,64` | `5,64` | `S3/0001` → `S3/0190` (`S3-fim.png`) | Começa exatamente no fim/início de `L2` (`L2-inicio.png`) |
| **`rov-parte-2.mp4`** | **`S4`** (Formação do bando em V) | `5,64` | `10,78` | `5,14` | `S4/0001` → `S4/0190` (`S4-fim.png`) | Fatiar em `5,64 s` preserva o `seamBlend` entre `S3` e `S4` |
| **`rov-parte-2.mp4`** | *Cue:* `modulo-1` (2ª ave entra à dir.) | `7,10` | — | — | `S4/0054` (`2,25 s` de `S4`) | `1,46 s` após o início do novo `S4` |
| **`rov-parte-2.mp4`** | *Cue:* `modulo-2` (3ª/4ª ave no grupo) | `8,33` | — | — | `S4/0100` (`4,17 s` de `S4`) | `2,69 s` após o início do novo `S4` (3ª ave surge ao fundo em `7,94 s`) |
| **`rov-parte-2.mp4`** | *Cue:* `modulo-3` (4ª ave fecha o V) | `9,67` | — | — | `S4/0150` (`6,25 s` de `S4`) | `4,03 s` após o início do novo `S4` |
