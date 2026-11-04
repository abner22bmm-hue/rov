# Avaliação final do site da ROV — avaliador independente (Fable 5.1)

Data: 2026-11-04. Build avaliado: `/home/user/rov/dist` (servido com `astro preview`, porta 4617, encerrado pelo PID ao fim). Nenhum arquivo do projeto foi alterado; só esta pasta.

Ferramentas: Chromium do Playwright 1.63 (`/opt/pw-browsers/chromium-1243`, headless, renderização por software — sem GPU), CDP para rede/CPU/memória/screencast, Lighthouse 13.6.0, ffmpeg. Desktop 1440×900 (DPR 1); celular 390×844 (`isMobile`, `hasTouch`, DPR 3, UA de iPhone), com rede "4G lenta" (1,6 Mbps ↓, 750 kbps ↑, 150 ms RTT) e CPU 4× mais lenta quando indicado. Scripts de apoio em `/tmp/claude-0/-home-user-rov/fe3bcb74-b324-5648-a275-c3de091e4e0c/scratchpad/fable/` (`carga.mjs`, `rolagem.mjs`, `transicoes.mjs`, `perfil.mjs`, `memoria.mjs`, `gravar.mjs`, `secoes.mjs`, `lighthouse.sh`).

> Aviso de método: o Chromium headless desta máquina rasteriza por software. Os tempos de quadro e as tarefas longas são **pessimistas** em relação a um navegador com GPU; o custo de desenho do motor (`rov:desenho`), os bytes, o LCP simulado e os saltos de quadro não dependem disso.

## 1. Resumo

O site está tecnicamente sólido e, na primeira metade (hero → módulos), chega perto do nível premium que a referência pede: o filme é contínuo, as emendas não pulam, o texto entra sincronizado com o vídeo (o título do capítulo 1 aparece no quadro 103, o pouso no fio é o cue 104; cada card de módulo entra com a andorinha correspondente) e o motor é barato (desenho mediano de 0,2 ms no desktop, 1,0 ms no celular com CPU 4×).

Números principais:

- **Peso:** primeira carga de **1,35 MB** no desktop e **0,53 MB** no celular (meta: < 1,5 MB). O `dist/` tem 42,5 MB, dos quais 29,9 MB são os quadros desktop; uma visita completa descendo baixa **31,9 MB** no desktop e **4,3 MB** no celular (4G lenta, conjunto esparso; 6,6 MB com tudo).
- **Lighthouse (mediana de 3):** celular **92** (LCP 3,34 s, TBT 80 ms, CLS 0); desktop **97** (LCP 1,22 s, TBT 0, CLS 0). O LCP do celular fica acima da meta de 2,5 s do MOTION: o elemento é o "ROV" gigante, criado por JavaScript depois do motor.
- **Hero visível:** vídeo do hero tocando aos 279–452 ms no desktop e 2,46–2,52 s no celular 4G lenta/CPU 4×; 1º scroll responde em 81–92 ms (desktop) e 85–158 ms (celular).
- **Suavidade:** desktop a 1200 px/s: 11 % dos quadros acima de 17 ms, 3,5 % acima de 33 ms, 4 tarefas longas na descida (todas de renderização, não de JS). Celular sem limite: 3 % acima de 17 ms, 0 tarefas longas. Celular com CPU 4×: 31–39 % acima de 17 ms e 110–150 tarefas longas por passada, **sem aquecimento** (1ª e 5ª passadas iguais: 24,1 ms e 24,4 ms de média). O JS responde por menos de 10 % da CPU; o resto é estilo/layout/pintura (44 elementos com `backdrop-filter`, sombras de texto, 8 canvases).
- **Memória:** heap JS estável (2,7 → 3,4 MB no desktop; 3,2 → 4,5 MB no celular em 10 passadas). RSS do renderizador oscila entre 330 e 660 MB no desktop e 215–390 MB no celular, com platô (sem vazamento). O cache de trechos funciona: da 2ª passada em diante a rede fica em ~50 KB por passada.
- **Transições:** nenhum pulo de imagem visível no hero ↔ S1, L2 (entrada e saída) e S9 → rodapé, nos dois sentidos; a troca fica escondida pela cobertura branca (~0,35 s coberta + 0,45 s de revelação no hero; ~0,25 + 0,25 s no L2). No celular desta máquina (4 núcleos) a nuvem de meio-tom vira o **flash branco** de reserva — é o "clarão" que a banca apontou, e vai acontecer em qualquer Android com ≤ 4 núcleos ou ≤ 3 GB.

O que impede o "premium" hoje é a **segunda metade da página**: de "Como funciona" até o rodapé (y 11 500 → 25 300 no desktop, 55 % da altura; 70 dos 130 s da descida no vídeo) o fundo é um azul chapado com a mesma onda de pontinhos repetida, e os véus retangulares atrás dos títulos viram manchas escuras sobre esse azul. É consequência conhecida dos placeholders S5–S9/LF, mas há ajustes baratos que melhoram muito antes de os vídeos chegarem. Há ainda um bug de ritmo (a seção de respiro depois do mergulho fica em 100 svh em vez de 60 svh: 900 px de quadro parado logo depois da cena mais bonita) e, no celular, a andorinha do hero fica escondida atrás do véu do texto.

## 2. Medições

### 2.1 Peso do `dist/` (42,5 MB, 1 344 arquivos)

| Grupo | Tamanho | Observação |
| --- | --- | --- |
| Quadros desktop (`frames/desktop`) | 29,9 MB | 814 `.webp`, 1440×810, 24 fps |
| Quadros mobile (`frames/mobile`) | 5,4 MB | 408 `.webp`, 720×405, 12 fps |
| Vídeos de loop (`video/`) | 4,48 MB | L0 e L2, mp4 + webm + pôster, desktop e mobile |
| `_astro/` (JS + CSS + fontes) | 1,2 MB | JS 202 KB (16 arquivos), CSS 52 KB, fontes woff2 304 KB (34) + woff 404 KB (34, só para navegadores antigos) |
| Keyframes | 556 KB | 14 `.webp` (1920 e 960 px) |
| HTML | 85 KB | `index.html` 60 KB + privacidade |
| Máscara do hero, OG | 54 KB + 54 KB | |

Quadros por trecho:

| Trecho | Desktop (quadros / peso / média / maior) | Mobile (quadros / peso / média / maior) |
| --- | --- | --- |
| S1 | 145 / 4,35 MB / 30,7 KB / 41,8 KB | 73 / 778 KB / 10,7 KB / 14,4 KB |
| S1b | 145 / 5,25 MB / 37,0 KB / 70,7 KB | 73 / 998 KB / 13,7 KB / 27,0 KB |
| S2 | 144 / 5,64 MB / 40,1 KB / 57,4 KB | 72 / 1,00 MB / 14,3 KB / 21,0 KB |
| S3 | 190 / 7,35 MB / 39,6 KB / 63,6 KB | 95 / 1,33 MB / 14,4 KB / 23,4 KB |
| S4 | 190 / 7,32 MB / 39,4 KB / 63,7 KB | 95 / 1,33 MB / 14,3 KB / 22,1 KB |
| S5–S9, LF | 0 (placeholder) | 0 (placeholder) |
| **Total** | **814 / 29,9 MB** | **408 / 5,4 MB** |

Vídeos de loop:

| Arquivo | Tamanho | Usado em |
| --- | --- | --- |
| `video/L0.mp4` | 1 364 KB | desktop, reserva (Chromium escolhe o WebM) |
| `video/L0.webm` | 488 KB | desktop (o que foi baixado nos testes) |
| `video/L0-m.webm` / `L0-m.mp4` | 158 KB / 224 KB | celular |
| `video/L2.mp4` / `L2.webm` | 1 010 KB / 885 KB | desktop |
| `video/L2-m.webm` / `L2-m.mp4` | 194 KB / 146 KB | celular |
| pôsteres (`L0.webp`, `L0-m.webp`, `L2.webp`, `L2-m.webp`) | 32 / 12 / 52 / 18 KB | |

Os 10 maiores arquivos de `dist/`:

| # | Arquivo | Tamanho |
| --- | --- | --- |
| 1 | `video/L0.mp4` | 1 364 KB |
| 2 | `video/L2.mp4` | 1 010 KB |
| 3 | `video/L2.webm` | 885 KB |
| 4 | `video/L0.webm` | 488 KB |
| 5 | `video/L0-m.mp4` | 224 KB |
| 6 | `video/L2-m.webm` | 194 KB |
| 7 | `video/L0-m.webm` | 158 KB |
| 8 | `_astro/index.astro_astro_type_script_index_0_lang.CiiBzi_c.js` | 155 KB (59 KB comprimido) |
| 9 | `video/L2-m.mp4` | 146 KB |
| 10 | `keyframes/S3-fim-1920.webp` | 91 KB |

### 2.2 Primeira carga (bytes até `load` + 2 s, sem interação; transferência comprimida, via CDP)

| Cenário | Total | HTML | CSS | JS | Fontes | Pôster | Loop L0 | Quadros S1 (esparso) | Máscara |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Desktop 1440×900 | **1,35 MB** | 10,8 KB | 10,1 KB | 84,7 KB | 129,4 KB (8 woff2) | 32,4 KB | 488,7 KB (webm) | 584 KB (20 de 145) | 35,8 KB |
| Celular 390×844 (4G lenta, CPU 4×) | **0,53 MB** | 10,8 KB | 10,1 KB | 84,7 KB | 117,1 KB | 11,9 KB | 158,7 KB (webm) | 108 KB (11 de 73) | 35,8 KB |

Duas rodadas por cenário deram bytes idênticos. Meta do MOTION (< 1,5 MB): cumprida. Observação: o S1 esparso (584 KB no desktop) entra antes de qualquer interação; é a maior fatia depois do loop.

### 2.3 Carregamento

Lighthouse 13.6 (3 rodadas; celular = Moto G Power simulado, 4G lenta, CPU 4×; desktop = preset desktop):

| | Rodada 1 | Rodada 2 | Rodada 3 | **Mediana** |
| --- | --- | --- | --- | --- |
| Celular — Performance | 92 | 89 | 92 | **92** |
| Celular — FCP | 904 ms | 1 145 ms | 903 ms | **904 ms** |
| Celular — LCP | 3 338 ms | 3 474 ms | 3 312 ms | **3 338 ms** |
| Celular — CLS | 0 | 0 | 0 | **0** |
| Celular — TBT | 80 ms | 131 ms | 4 ms | **80 ms** |
| Celular — Speed Index | 2 515 ms | 2 383 ms | 2 388 ms | **2 388 ms** |
| Desktop — Performance | 97 | 97 | 97 | **97** |
| Desktop — FCP / LCP | 244 / 1 223 ms | 295 / 1 255 ms | 244 / 1 224 ms | **244 / 1 224 ms** |
| Desktop — CLS / TBT | 0 / 0 | 0 / 0 | 0 / 0 | **0 / 0** |

Elemento do LCP (celular e desktop): `body > div.rov-camadas > span.rov-camadas__texto` (o "ROV" gigante), criado pelo efeito 0 depois do motor; "element render delay" de 402 ms (celular) e 535 ms (desktop). Outros apontamentos do Lighthouse: CSS bloqueante (`index.css` + `Base.css`, ~150 ms estimados), 27 KB de JS não usado no bundle principal, tarefa longa de 180 ms no script do header (reflow forçado de 88 ms) na carga do celular.

Tempos medidos no Playwright (média de 2 rodadas; ms desde o início da navegação):

| Cenário | `load` | LCP (headline) | motor pronto | 1º quadro do motor (`motor-pintou`) | vídeo L0 tocando | 1º scroll responde (scrollY muda) |
| --- | --- | --- | --- | --- | --- | --- |
| Desktop | 133–158 | 400–456 | 147–187 | 208–253 | 279–452 | **81–92 ms** após a roda |
| Celular 4G lenta + CPU 4× | 1 485–1 553 | 2 520–2 660 | 1 503–1 615 | 1 663–1 825 | 2 461–2 521 | **114–158 ms** após o toque |
| Celular sem limites | 119–133 | 264–292 | 130–143 | 189–202 | 204–271 | 85–152 ms |

Erros de console e de página: 0 em todos os cenários e em todas as rolagens.

### 2.4 Suavidade (rolagem de ponta a ponta, descendo e subindo)

Tempo de quadro (intervalo entre `requestAnimationFrame`), por passada completa:

| Cenário | Quadros | Média | p50 / p90 / p95 / p99 | > 17 ms | > 33 ms | > 50 ms | Tarefas longas (total) | fps médio |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Desktop, 1200 px/s, desce | 3 129 | 18,7 ms | 16,7 / 33,3 / 33,3 / 33,4 | 333 (11 %) | 108 (3,5 %) | 10 | 4 (413 ms, máx. 142 ms) | 53,6 |
| Desktop, 1200 px/s, sobe | 3 079 | 18,6 ms | 16,7 / 33,3 / 33,4 / 33,5 | 326 (11 %) | 90 (2,9 %) | 13 | 6 (412 ms, máx. 113 ms) | 53,7 |
| Celular sem limites, 1500 px/s, desce | 2 341 | 17,1 ms | 16,7 / 16,7 / 16,8 / 33,3 | 61 (3 %) | 10 (0,4 %) | 0 | 0 | 58,5 |
| Celular CPU 4× + 4G lenta, 1ª desce | 2 256 | 24,1 ms | 16,7 / 33,4 / 50,0 / 83,3 | 707 (31 %) | 297 (13 %) | 92 | 110 (6 984 ms, máx. 127 ms) | 41,5 |
| Celular CPU 4×, 1ª sobe | 2 133 | 25,1 ms | 16,7 / 33,4 / 50,1 / 83,3 | 740 (35 %) | 293 (14 %) | 107 | 121 (7 613 ms) | 39,9 |
| Celular CPU 4×, 5ª desce | 2 111 | 24,4 ms | 16,7 / 33,4 / 50,0 / 83,3 | 672 (32 %) | 286 (14 %) | 95 | 108 (7 033 ms) | 41,0 |
| Celular CPU 4×, 5ª sobe | 2 091 | 25,5 ms | 16,7 / 33,5 / 50,0 / 83,4 | 758 (36 %) | 364 (17 %) | 102 | 121 (7 983 ms) | 39,2 |

Custo de desenho do motor (`performance.measure('rov:desenho')`, com `?debug=1`):

| Cenário | Medições | p50 | p95 | Máx. | > 4 ms | > 16 ms |
| --- | --- | --- | --- | --- | --- | --- |
| Desktop, desce | 3 079 | 0,2 ms | 0,7 ms | 14,5 ms | 8 | 0 |
| Desktop, sobe | 3 044 | 0,1 ms | 0,7 ms | 10,8 ms | 7 | 0 |
| Celular CPU 4×, desce | 904 | 1,0 ms | 4,5 ms | 64,1 ms | 55 | 27 |
| Celular CPU 4×, sobe | 907 | 0,9 ms | 5,4 ms | 87,6 ms | 71 | 23 |

Por tipo de estado (desktop): viagem com vídeo p50 0,2–0,7 ms (máx. 14,5 ms no S1b); placeholder p50 0,2 ms (máx. 3,9 ms); parado 0,1 ms. No celular com CPU 4× os picos (> 16 ms) ficam nos trechos com vídeo (S1 máx. 87,6 ms; S1b 76,7; S4 48,2) e no loop do hero (44,8 ms) — é o primeiro `drawImage` de um bitmap recém-decodificado e o `close()` dos antigos; nos placeholders S6–S9 o máximo é 8,6 ms. O orçamento "≤ 4 ms por quadro" do MOTION é cumprido no desktop e no celular sem limite; com CPU 4× é ultrapassado em 6 % das medições.

Onde ficam as tarefas longas (desktop, 1200 px/s): 4 em sequência (72–142 ms) no fim do S6 (y ≈ 13 800, entrada da seção "Soluções"), 1 no S9 (55 ms), e na subida 2 no S1 ≈ 0,31 (113 e 74 ms, nuvem de cobertura do hero) e 2 no loop L0. O perfil de CPU (CDP Profiler) atribui 50–60 % a "(program)" (estilo/layout/pintura do Chromium) e 30–40 % a ocioso; o JS do site soma 4–5 % (`desenhar` 0,5 %, `halftone-clouds` 1,3 %, GSAP/Lenis ~1 %). No celular com CPU 4× (trecho Problema → A ROV): 60 % "(program)", 29 % ocioso, JS ≈ 10 % (motor 4,4 %, `createImageBitmap` 1 %, `close` 0,8 %, `fetch`/`blob` 1,4 %). Ou seja: as tarefas longas vêm da renderização (vidro com `backdrop-filter`, sombras de texto, canvases dos divisores), não do motor.

Quadros "pulados" nas zonas de viagem (índice desenhado × índice pedido, por amostra de estado):

| Cenário | Trecho | Amostras | Exato | ±1 | 2–4 | ≥ 5 | Maior diferença | Sem quadro |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Desktop desce | S1 | 129 | 128 | 1 | 0 | 0 | 1 | 0 |
| | S1b | 128 | 115 | 6 | 1 | 2 | 6 | 4 |
| | S2 | 138 | 112 | 5 | 8 | 8 | 11 | 5 |
| | S3 | 161 | 140 | 7 | 4 | 3 | 11 | 7 |
| | S4 | 156 | 130 | 14 | 0 | 3 | 11 | 9 |
| Desktop sobe | S4 / S3 / S2 / S1b / S1 | 159 / 158 / 118 / 123 / 122 | 157 / 158 / 110 / 102 / 116 | 2 / 0 / 3 / 13 / 3 | 0 / 0 / 4 / 5 / 3 | 0 / 0 / 1 / 0 / 0 | 1 / 0 / 5 / 4 / 2 | 0 / 0 / 0 / 3 / 0 |
| Celular 4G lenta, 1ª desce | S1 | 24 | 9 | 10 | 2 | 3 | 13 | 0 |
| | S1b | 28 | 8 | 14 | 6 | 0 | 4 | 0 |
| | S2 | 27 | 3 | 6 | 10 | 8 | 23 (de 72) | 0 |
| | S3 | 32 | 8 | 10 | 12 | 2 | 7 | 0 |
| | S4 | 31 | 15 | 15 | 1 | 0 | 2 | 0 |
| Celular 4G lenta, 5ª desce (tudo em cache) | S1 / S1b / S2 / S3 / S4 | 26 / 25 / 26 / 35 / 33 | 21 / 14 / 12 / 16 / 24 | 2 / 2 / 4 / 3 / 2 | 3 / 3 / 3 / 6 / 1 | 0 / 6 / 6 / 6 / 3 | 3 / 10 / 16 / 12 / 11 | 0 / 0 / 1 / 4 / 3 |

No desktop a 1200 px/s o quadro exato está na tela em 87–99 % das amostras e **nunca houve tela vazia**. No celular com 4G lenta a 1ª passagem anda aos saltos (esperado: 200 KB/s contra 1,0–1,3 MB por trecho), e na 5ª ainda há saltos de 10–16 quadros porque a janela decodificada (48) não acompanha os gestos de 400 px em 12 fps; a imagem continua coerente (vizinho mais próximo), mas a andorinha "tranca" por instantes no S1b/S2/S3.

Tempo real de cada trecho a 1200 px/s (desktop, descida): S1 3,0 s (121 quadros distintos desenhados de 145), S1b 2,1 s (112 de 145), S2 2,3 s (101 de 144), S3 2,9 s (137 de 190), S4 2,8 s (126 de 190), S5–S9 3,0–3,4 s cada. A 18 vh por segundo de vídeo, um trecho de 6 s ocupa 981 px: numa rolagem comum ele passa em 1–3 s, ou seja, o filme roda 2–6× mais rápido que o real.

Memória ao longo do scroll (RSS do processo de renderização, com GC forçado antes de cada amostra; heap JS por `performance.memory`):

| Momento | Desktop (3 passadas a 2500 px/s) | Celular CPU 4× (5 passadas) |
| --- | --- | --- |
| Após o load | 332 MB · heap 2,7 MB | 215 MB · heap 3,2 MB |
| Fim da 1ª descida / subida | 465 / 633 MB · 3,3 MB | 305 / 352 MB · 3,4 MB |
| Fim da 2ª descida / subida | 540 / 650 MB · 3,4 MB | 289 / 360 MB · 3,6 MB |
| Fim da 3ª descida / subida | 544 / 662 MB · 3,4 MB | 304 / 370 MB · 3,9 MB |
| 5ª descida / subida | — | 317 / 379 MB · 4,5 MB |
| Repouso 10 s no topo | 637 MB → 536 MB (10 s depois) | 379 MB |

Platô, sem vazamento: o heap JS não cresce e o RSS oscila com a janela de bitmaps e os caches do Chromium. Cache de trechos: na 1ª descida do desktop a rede somou 31,9 MB (cada quadro 1×); na subida, 0,3 MB — os 290 pedidos por trecho (145 quadros × 2 passagens) foram servidos do cache HTTP. No celular: 4,3 MB na 1ª descida, 1,7 MB na 1ª subida e **42–56 KB** em cada uma das 8 passadas seguintes. O motor descarta o trecho quando ele fica a mais de 3 de distância e o pede de novo ao voltar (em produção, `immutable` de 1 ano cobre isso).

### 2.5 Transições (screencast via CDP, 720 px; "dif" = diferença média de luminância 0–255 entre quadros consecutivos; a cobertura branca gera as maiores diferenças, por definição)

| Transição | Desktop: quadros / dif máx. / dif média | Celular: quadros / dif máx. / dif média | Pulo de imagem? |
| --- | --- | --- | --- |
| Hero → S1 (desce) | 247 / 43,6 / 5,2 | 138 / 34,9 / 5,6 | Não: a cobertura esconde a troca; o texto do hero fica visível sobre a nuvem |
| S1 → hero (sobe) | 266 / 38,4 / 4,9 | 256 / 32,0 / 4,0 | Não |
| Fim do S2 → L2 (desce) | 241 / 74,2 / 6,9 | 192 / 48,9 / 7,7 | Não; sob a nuvem, a andorinha muda de pose (S2-fim × 1º quadro do L2), invisível |
| L2 → fim do S2 (sobe) | 240 / 87,8 / 7,7 | 187 / 58,9 / 8,8 | Não |
| L2 → S3 (desce) | 234 / 40,6 / 7,9 | 163 / 46,2 / 7,6 | Não |
| S3 → L2 (sobe) | 235 / 49,4 / 7,8 | 154 / 44,4 / 7,8 | Não |
| S9 → rodapé (desce) | 213 / 12,5 / 4,0 | 124 / 58,4 / 8,9 | Não: canvas idêntico; no celular a diferença é o texto rolando em gestos de 400 px |
| Rodapé → S9 (sobe) | 197 / 12,4 / 4,6 | 139 / 58,5 / 9,9 | Não |

Duração da cobertura no desktop (hero → S1): tela totalmente branca de ~2 140 a ~2 500 ms do clipe (≈ 360 ms) e revelação até ~2 750 ms; total ≈ 0,8 s com o scroll travado. L2: ≈ 0,5 s sem travar. No celular desta máquina (`hardwareConcurrency` = 4) a classe `Transicao` entra em `modoFlash`: fade branco liso de 250 + 400 ms em vez da nuvem de pontos (`transicao-mobile-hero-S1-desce.jpg`, quadros #78–#90).

Folhas de contato: `transicao-desktop-*.jpg` e `transicao-mobile-*.jpg` (24 quadros cada, com o par de maior diferença marcado).

### 2.6 Beleza das animações (gravações)

- `rolagem-desktop.webm` (3:14, 720 px, 15 fps, 3,7 MB): descida a 700 px/s com pausa de 1,2 s em cada seção e volta a 1750 px/s. Folhas: `folha-video-desktop.jpg` (1 quadro a cada 4 s) e `folha-video-desktop-inicio.jpg` (1 a cada 1,5 s nos primeiros 70 s).
- `rolagem-mobile.webm` (1:48, 330 px, 15 fps, 1,8 MB), folha `folha-video-mobile.jpg` (1 a cada 2,5 s).
- Screenshots de cada seção parada: `secoes-desktop/`, `secoes-mobile/` e as folhas `folha-secoes-desktop.jpg` / `folha-secoes-mobile.jpg`.

Leitura das gravações (desktop, tempos do `rolagem-desktop.webm`):

| Tempo | O que acontece | Avaliação |
| --- | --- | --- |
| 0:00–0:07 | Hero com loop, anéis de sinal, ROV com as andorinhas na frente das letras; o texto do hero sobe por cima do ROV fixo antes da trava | Forte. O cruzamento do título com as letras do ROV (0:04–0:06) é a única sujeira |
| 0:07–0:09 | Nuvem de meio-tom cobre e revela; S1 começa | Bem resolvido; branco total por ~0,4 s |
| 0:09–0:16 | S1-fim parado durante a seção "mergulho" (900 px de quadro congelado) | **Quebra de ritmo**: a cena mais bonita termina num stall de ~2,5 s |
| 0:16–0:25 | S1b + S2: descida até o fio, contínua; título "Seu cliente chamou…" entra no quadro ~103, junto com o pouso (cue 104) | Excelente sincronia |
| 0:25–0:30 | L2 (andorinha se limpando) atrás dos cards de dor | Bom; cards de vidro escuro pesam um pouco sobre a foto clara |
| 0:31–0:43 | S3 decolagem + rasante; "A ROV responde" com a conversa | Bom |
| 0:45–0:55 | Módulos fixados; S4 por baixo; cada card entra com uma andorinha (cues 54/100/150) | Ótimo — é o momento mais "pear.no" do site |
| 0:55–1:03 | S5: bando congelado desbota para o azul, onda de pontinhos sobe | Aceitável como placeholder |
| 1:03–2:16 | S6–S9 + rodapé: azul chapado, a mesma onda de pontinhos a cada trecho, véus retangulares atrás dos títulos | **Monótono**: 73 s de fundo igual; o site "para de ser um filme" na metade |
| 2:16–3:14 | Volta rápida ao topo: emendas e transições ao contrário sem pulo | OK |

Critérios pedidos:
- **Ritmo:** excelente do hero aos módulos; cai na segunda metade. A seção de respiro e as zonas de viagem curtas (18 vh/s) fazem o filme ora parar, ora correr.
- **Timing das entradas (cues):** certos. Título do cap. 1 no pouso; cards de módulo nas andorinhas; "visto há 14 h" no pouso. Sem cue atrasado ou fora da tela no desktop; no celular os cards entram pelo fallback (seção não fixada), o que é o combinado.
- **Exagero / falta de movimento:** não há exagero; falta movimento nos placeholders (só a onda de pontos) e o croqui técnico (cap. 3) se desenha de forma tímida — é um traço esquemático com 3 chamadas visíveis em repouso, longe do "estudo de caderno técnico".
- **Legibilidade:** boa em repouso (contraste já verificado pela banca). Custo: véus e vidro escuro que, sobre o azul chapado, aparecem como caixas.
- **Coerência com BRAND/MOTION:** a primeira metade cumpre o "claro e vibrante"; a segunda fica mais escura e plana do que a BRAND pede (azul fundo #0077D9 + vidro marinho) — decisão registrada para o contraste AA, mas pode ser suavizada sem perder AA.
- **Nível premium:** sim no hero, no mergulho, no pouso e nos módulos; ainda não no conjunto. Com os vídeos S5–S9/LF e os ajustes abaixo, chega.

### 2.7 Celular

| Item | Resultado |
| --- | --- |
| Recorte do vídeo (cover, foco 0,62/0,45 e `object-position`) | A andorinha fica enquadrada em todos os trechos durante a viagem. Parada nas seções, porém, o **texto cobre a andorinha**: no hero a guia fica atrás do véu do bloco de texto (`carga-mobile-*-hero-load2s.jpg`, só a ponta da asa aparece) e no cap. 1 a andorinha no fio (L2) fica atrás do card de conversa e dos cards de dor, reduzida a um borrão (`secoes-mobile/03-problema.jpg`) |
| Tamanho do texto | Corpo 17 px, rótulos 15 px, títulos 40 px+; legível. Números 01–05 e "21:47" em 12 px (já apontado pela banca) |
| Toque | Botões ≥ 44 px; FAQ e formulário funcionam; a constelação do formulário vira três "✦" soltos em linha entre os campos e o botão (`secoes-mobile/12-contato.jpg`) |
| Menu | Gaveta abre/fecha, trava o scroll do Lenis; sem erro |
| Aquecimento / travamento | 5 rolagens completas seguidas com CPU 4×: 1ª descida 24,1 ms de média (41,5 fps), 5ª 24,4 ms (41,0 fps); 1ª subida 25,1 ms, 5ª 25,5 ms. Sem degradação; heap 3,2 → 4,5 MB; RSS 215 → 379 MB com platô |
| Rede 4G lenta | 1ª descida 4,3 MB em ~54 s (o motor privilegia o conjunto esparso); nenhuma tela vazia; LCP 2,5–2,7 s medido no Playwright e 3,3 s no Lighthouse |
| Transição | `modoFlash` ativo em aparelhos com ≤ 4 núcleos ou ≤ 3 GB: fade branco de tela cheia (0,65 s) no hero ↔ S1 e no L2 |

## 3. Melhorias, em ordem de impacto

Tipo: **DESEMPENHO** (não muda nada visível) ou **VISUAL / ANIMAÇÃO / RITMO / COR / TEXTO**.

### 1. Segunda metade chapada: dar vida aos placeholders (S5–S9 e LF) — COR / ANIMAÇÃO · impacto alto · esforço médio
- **Problema:** de "Como funciona" ao rodapé (55 % da altura; 1:03–2:16 do `rolagem-desktop.webm`) o fundo é #0077D9 liso com a **mesma** folha de pontinhos cruzando a tela em todos os trechos (só espelhada em trechos ímpares: `motor.ts → nuvensDaViagem`, `trecho.order % 2`). O site deixa de ser um filme na metade do funil (Desejo → Ação).
- **Evidência:** `folha-video-desktop.jpg` (1:12, 1:24, 1:44, 2:04 — a mesma onda), `folha-secoes-desktop.jpg` (6 das 13 telas iguais), `secoes-desktop/06…13`.
- **Sugestão:** (a) enquanto os vídeos não chegam, colocar imagens paradas de céu (geradas como os vídeos, 1920×1080) em `public/keyframes/` como K5–K9/F e deixar o motor usar o caminho de crossfade com zoom que já existe (`pintarEstado` → `fimDe`), em vez do degradê; (b) variar a folha de nuvens por trecho (semente por `order` em `NuvensMeioTom.preparar`, 2–3 folhas) e dar deriva horizontal lenta; (c) um gradiente vertical real (#0077D9 → #0099FF nos 30 % de baixo) mantendo 4,5:1 atrás dos blocos de texto via véu.
- **Arquivos:** `src/scripts/engine/motor.ts` (`degradeDoCapitulo`, `nuvensDaViagem`), `src/scripts/engine/nuvens.ts`, `src/config/motion.ts`, `assets/keyframes/`, `scripts/extract-frames.mjs` (aceitar keyframe sem vídeo).
- **Impacto esperado:** a metade final volta a parecer parte do mesmo filme; é o maior salto de "premium" possível antes dos vídeos.

### 2. No celular, o texto cobre a andorinha (hero e cap. 1) — VISUAL · impacto alto · esforço baixo/médio
- **Problema:** em 390×844 o véu azul-marinho de largura total do bloco de texto do hero cobre a andorinha guia; na primeira tela só aparece a ponta da asa atrás do subtítulo. No cap. 1, a andorinha no fio (loop L2) fica atrás do card de conversa e dos cards de dor, reduzida a um borrão. O símbolo da marca não é visto por quem chega pelo celular (maioria do tráfego de WhatsApp) nas duas telas que mais importam.
- **Evidência:** `carga-mobile-4g-cpu4x-hero-load2s.jpg`, `secoes-mobile/01-inicio.jpg` (`heroTexto` ocupa y 239–655 de 844), `secoes-mobile/03-problema.jpg`.
- **Sugestão:** no celular, mudar o foco dos loops (`motion.loopFocus.L0` → x ≈ 0,72, y ≈ 0,30; `L2` → y ≈ 0,25) para a andorinha ficar na faixa livre entre o "ROV" e o título (hero) e acima do card de conversa (cap. 1), ou encurtar o véu do hero (só atrás do título + subtítulo, não dos botões) e baixar sua opacidade para 0,4 com `text-shadow` mais forte; no cap. 1, deixar a conversa abaixo da dobra no celular. Conferir AA de novo com `scripts/contraste.mjs`.
- **Arquivos:** `src/config/motion.ts` (`loopFocus`), `src/components/sections/Hero.astro` (`.hero__texto::before`), `src/components/sections/Problema.astro`, máscara `public/masks/L0-texto.png` (mesmo recorte).

### 3. Seção de respiro em 100 svh em vez de 60 svh — RITMO · impacto médio/alto · esforço baixo
- **Problema:** `.secao--respiro { min-height: 60svh }` em `index.astro` perde para `.secao { min-height: 100svh }` (seletor com escopo do Astro, mais específico). Resultado: 900 px de quadro congelado (S1-fim) logo depois do mergulho; no vídeo, 0:09–0:16 é a mesma imagem.
- **Evidência:** `getComputedStyle(#mergulho).minHeight === '900px'` (desktop) e `'844px'` (celular); `folha-video-desktop-inicio.jpg` 0:09–0:15.
- **Sugestão:** `:global(.secao.secao--respiro)` ou `:where(.secao)` no `Secao.astro`; e considerar 40 svh.
- **Arquivos:** `src/pages/index.astro`, `src/components/ui/Secao.astro`.

### 4. Véus retangulares como "manchas" sobre o céu liso — COR / VISUAL · impacto médio · esforço baixo
- **Problema:** o `.veu` (retângulo marinho a 0,52 com bordas esfumadas) foi dimensionado para legibilidade sobre foto. Sobre o azul chapado dos placeholders ele vira uma caixa escura deslocada atrás de cada título (ex.: cap. 3, 5, 6, 8), e o vidro dos cards (0,62) idem.
- **Evidência:** `secoes-desktop/06-como-funciona.jpg`, `08-por-que.jpg`, `10-pra-quem.jpg`, `12-contato.jpg`.
- **Sugestão:** o motor já sabe a `source` do capítulo; publicar `data-fonte="placeholder|video"` no `<html>` (ao lado de `data-theme`) e, em placeholder, reduzir `--veu-texto` para ~0,15 e `--glass-card` para ~0,35, escurecendo o céu base para #0070CC (branco 5,0:1) para manter AA sem véu.
- **Arquivos:** `src/scripts/engine/motor.ts` (`aplicarTema`), `src/styles/tokens.css`, `src/styles/base.css`.

### 5. LCP do celular acima da meta (3,3 s; meta < 2,5 s) — DESEMPENHO · impacto médio · esforço baixo/médio
- **Problema:** o elemento do LCP é o "ROV" gigante, criado em JS por `rov-layers.ts` depois do motor (`iniciarMotor().finally(iniciarEfeitos)`), com fonte Cormorant não pré-carregada; render delay de 400–535 ms. CSS bloqueante (~150 ms) e o script do header com reflow forçado (88 ms) na carga.
- **Evidência:** Lighthouse `lcp-breakdown-insight` (3 rodadas), `render-blocking-insight`, `forced-reflow-insight`.
- **Sugestão:** renderizar o `<span class="rov-camadas__texto">` no HTML (dentro de `.hero__rov`, já existente) e deixar o JS só dimensionar e aplicar a máscara; `<link rel=preload>` para `cormorant-garamond-latin-300`; inline do CSS crítico do hero. Esperado: LCP −0,5 a −0,9 s no celular.
- **Arquivos:** `src/scripts/effects/rov-layers.ts`, `src/components/sections/Hero.astro`, `src/layouts/Base.astro`.

### 6. Flash branco de tela cheia em celulares de 4 núcleos — ANIMAÇÃO / COR · impacto médio · esforço baixo
- **Problema:** `Transicao.modoFlash` liga com `deviceMemory ≤ 3` **ou** `hardwareConcurrency ≤ 4`. Boa parte dos Androids de entrada e intermediários tem 4 núcleos (e o Safari do iPhone reporta 4 ou menos), então a nuvem de meio-tom vira um fade branco liso de 0,65 s — exatamente o "clarão" apontado por dois revisores da banca.
- **Evidência:** `transicao-mobile-hero-S1-desce.jpg` (#78–#90, branco liso) e `transicao-mobile-S2-L2-entra-desce.jpg`; neste Chromium `hardwareConcurrency` = 4.
- **Sugestão:** usar a nuvem também nesses aparelhos com `ESPACO` maior (24–28 px: 3–4× menos arcos), ou trocar o flash por um fade do `--cloud` com teto de 0,85 e tom levemente azulado (#EAF4FF). Decisão visual do Tony, como a banca registrou.
- **Arquivos:** `src/scripts/engine/transicao.ts`, `src/config/motion.ts` (`transitions`).

### 7. Custo de renderização no celular lento: vidro, sombras e canvases — DESEMPENHO · impacto médio · esforço médio
- **Problema:** com CPU 4×, 31–39 % dos quadros passam de 17 ms e há 110–150 tarefas longas por passada; o perfil mostra JS < 10 %. A página tem 44 elementos com `backdrop-filter` (12 px desktop / 8 px celular), `text-shadow` em todo texto claro, 8 canvases, e os divisores de meio-tom redesenham a 30 fps enquanto visíveis.
- **Evidência:** tabela 2.4 (celular CPU 4×), `perfil-mobile-lento-problema-rov.json` ("(program)" 60 %), `perfil-desktop-S6-solucoes.json`; tarefas longas de 72–142 ms na entrada de "Soluções" (cards de vidro).
- **Sugestão:** em telas < 820 px ou `modoFlash`, trocar `backdrop-filter` por preenchimento sólido (`--glass-card` a 0,62 já esconde quase todo o fundo), congelar os divisores de meio-tom (desenhar 1× e só reposicionar) e limitar `text-shadow` aos títulos. Validar em aparelho real; headless superestima.
- **Arquivos:** `src/styles/tokens.css`, `src/components/ui/CardVidro.astro`, `src/scripts/effects/halftone-clouds.ts`, `src/styles/base.css`.

### 8. Zonas de viagem curtas: o filme corre 2–6× — RITMO · impacto médio · esforço baixo (ajuste + teste)
- **Problema:** `travelVhPerSecond = 18` faz um trecho de 6 s caber em 981 px; a 1200 px/s (roda comum) o S1 passa em ~1 s de scroll efetivo (3,0 s com a inércia do Lenis), e o pouso no fio (S1b+S2, 12 s de filme) em 4,4 s. Na gravação a 700 px/s o resultado é bonito; mais rápido, a andorinha "teleporta".
- **Evidência:** `rolagem-desktop-1x-1200pxs.json` (tempo por trecho), `folha-video-desktop-inicio.jpg`.
- **Sugestão:** 24–28 vh/s (a página cresce ~2 000–3 300 px no desktop); se preferir não alongar tudo, só nos trechos de pouso/decolagem (S2, S3) via `seconds` ponderado. O item 3 (respiro) compensa parte da altura extra.
- **Arquivos:** `src/config/motion.ts`, `src/lib/filme.ts`.

### 9. Croqui técnico (cap. 3) aquém da referência — VISUAL / ANIMAÇÃO · impacto médio · esforço médio
- **Problema:** o desenho é um traço esquemático (silhueta simplificada) com 3 chamadas visíveis em repouso (01, 02, 03; 04 e 05 só com o scroll) e poucas linhas de construção; não transmite o "estudo de caderno técnico" do MOTION (efeito 7). No celular fica em ~290 px e perde o detalhe.
- **Evidência:** `secoes-desktop/06-como-funciona.jpg`, `secoes-mobile/06-como-funciona.jpg`.
- **Sugestão:** vetorizar a andorinha a partir da máscara real (`potrace` sobre `public/masks/L0-birds.png`, como o MOTION propõe), acrescentar cotas e linhas de centro finas, e ligar as 5 chamadas às 5 etapas com `stroke-dashoffset` na mesma escala do scroll.
- **Arquivos:** `src/components/ui/CroquiAndorinha.astro`, `src/scripts/effects/swallow-sketch.ts`.

### 10. Título do hero cruza o "ROV" fixo antes da trava — RITMO / VISUAL · impacto baixo/médio · esforço baixo
- **Problema:** o ROV gigante é camada fixa; o bloco de texto rola por cima dele nos primeiros ~450 px (até a trava em 0,5 tela), e por um instante "Quem lidera, chega primeiro." passa sobre as letras (0:04–0:06 do vídeo desktop; `folha-video-desktop-inicio.jpg` 0:04,5).
- **Sugestão:** atenuar a camada com o progresso (opacidade 1 → 0 entre 0 e 300 px de scroll) ou dar parallax de 0,3× ao ROV para subir junto do texto.
- **Arquivos:** `src/scripts/effects/rov-layers.ts`.

### 11. "role para ver como" e textos a revisar — TEXTO · impacto baixo · esforço baixo
- "role para ver como" continua soando cortado (apontado por 3 revisores): "role para ver como funciona". A FAQ "E os dados dos meus clientes?" está marcada `// REVISAR COM O TONY` em `copy.ts`. O número da demo e o Instagram são placeholders.
- **Arquivos:** `src/content/copy.ts`, `docs/SPEC.md`, `src/config/site.ts`.

### 12. Constelação do formulário no celular — VISUAL · impacto baixo · esforço baixo
- **Problema:** em 390 px as três estrelas da constelação ficam numa linha solta entre os campos e o botão ("✦ ✦ ✦"), sem as linhas pontilhadas; parece sobra de decoração.
- **Evidência:** `secoes-mobile/12-contato.jpg`.
- **Sugestão:** no celular, colocar a estrela à esquerda do rótulo de cada campo (acende ao validar) ou esconder a constelação e manter só o ✓ do campo.
- **Arquivos:** `src/components/ui/Formulario.astro`, `src/scripts/effects/constellation-form.ts`.

### 13. Fontes e JS na primeira carga — DESEMPENHO · impacto baixo · esforço baixo
- 8 woff2 (129 KB) antes do `load`: Jakarta 300 serve só ao wordmark (dá para usar 400 com `letter-spacing`), Allura (27 KB) para 2 palavras (subset por `unicode-range`), JetBrains Mono (21 KB) para rótulos. Bundle principal com 27 KB não usados (Lighthouse). Ganho: ~40–60 KB e ~100 ms de FCP no 4G lenta.
- **Arquivos:** `src/layouts/Base.astro`, `package.json` (fontsource), `src/components/ui/Logo.astro`.

### 14. Picos de `close()`/`drawImage` ao trocar a janela de bitmaps — DESEMPENHO · impacto baixo · esforço baixo
- Com CPU 4× o desenho passa de 16 ms em ~3 % das medições (máx. 64–88 ms no S1/S1b), concentrado no primeiro `drawImage` de um bitmap novo e no `bitmap.close()` em lote dentro de `manter()`/`limitar()`. Sugestão: fechar os bitmaps excedentes em `requestIdleCallback` (um por chamada) e pré-aquecer o próximo quadro com um `drawImage` de 1 px fora da tela. Mede-se de novo com `?debug=1`.
- **Arquivos:** `src/scripts/engine/frames.ts`, `src/scripts/engine/motor.ts`.

### 15. Cards de vidro escuro sobre fotos claras (cap. 1 e 2) — COR · impacto baixo · esforço baixo
- Os cards marinho a 0,62 pesam sobre o céu claro do L2/S3 (BRAND: "claro e vibrante"). Alternativa que mantém AA: vidro branco leitoso (`--glass-card` claro) com texto `--ink` quando o `theme` for `dark-on-light` ou quando o `tint` do capítulo for claro — a infraestrutura de tema já existe.
- **Evidência:** `secoes-desktop/03-problema.jpg`, `04-a-rov.jpg`.
- **Arquivos:** `src/styles/tokens.css`, `src/components/ui/CardVidro.astro`.

## 4. O que está bom (não mexer)

- Motor: desenho de 0,1–0,7 ms (p50–p95) no desktop; nunca tela vazia; quadro exato em 87–99 % das amostras a 1200 px/s; cache de trechos e janela de bitmaps funcionando (heap estável, rede ~50 KB por passada em cache).
- Primeira carga de 1,35 MB / 0,53 MB, CLS 0, 0 erros de console, Lighthouse 92/97.
- Emendas S1→S1b→S2 e S2→S3 invisíveis; S3→S4 com fusão; transições dos loops sem pulo nos dois sentidos.
- Sincronia dos cues (pouso no fio, bando dos módulos) e a seção de módulos fixada: é o ponto alto do site.
- Hero no desktop: ROV em camadas com as andorinhas na frente, anéis de sinal, texto legível — a tela de abertura está no nível premium.

## 5. Arquivos desta avaliação

- `RELATORIO.md` (este arquivo).
- Gravações: `rolagem-desktop.webm` (3,7 MB), `rolagem-mobile.webm` (1,8 MB).
- Folhas de contato dos vídeos: `folha-video-desktop.jpg`, `folha-video-desktop-inicio.jpg`, `folha-video-mobile.jpg`.
- Seções paradas: `secoes-desktop/01…13.jpg`, `secoes-mobile/01…13.jpg`, `folha-secoes-desktop.jpg`, `folha-secoes-mobile.jpg`.
- Transições: `transicao-desktop-*.jpg`, `transicao-mobile-*.jpg` (8 casos cada).
- Primeira carga (hero em `load` + 2 s): `carga-desktop-hero-load2s*.jpg`, `carga-mobile-4g-cpu4x-hero-load2s*.jpg`, `carga-mobile-sem-limite-hero-load2s*.jpg`.
- Dados brutos (fora do repositório): `/tmp/claude-0/-home-user-rov/fe3bcb74-b324-5648-a275-c3de091e4e0c/scratchpad/fable/` (`carga.json`, `rolagem-*.json`, `transicoes-*.json`, `memoria-*.json`, `perfil-*.json`, `lh/*.json`).

## 6. Aplicado pelo orquestrador depois desta avaliação (só desempenho, nada visível)

**Regra do item 30:** aplicar só melhorias de DESEMPENHO de impacto alto e esforço baixo/médio, que não mudam visual nem texto. Nenhuma das 4 melhorias de desempenho veio com impacto alto. O orquestrador aplicou só a parte segura do item 5, porque o LCP do celular descumpre a meta do `docs/MOTION.md` (< 2,5 s). Feito pelo GPT 6.1 Sol (Codex) e revisado pelo Opus.
- **Imports dos efeitos em paralelo e antecipados:** começam junto com o motor. Antes eram um depois do outro, só depois do motor. A ordem de inicialização ficou igual.
- **Preload da Cormorant Garamond 300** (latin, woff2), a fonte do "ROV" gigante, só na página inicial.
- **Fora do que foi aplicado:** renderizar o `span.rov-camadas__texto` no HTML, que é o maior ganho estimado (−0,5 a −0,9 s). Isso pode mudar o tamanho do ROV na carga, então vai para aprovação do Tony.

**Antes × depois** (Lighthouse 13.6, celular, 3 rodadas na mesma máquina ociosa, mesmo script):

| Métrica (mediana) | Antes | Depois |
|---|---|---|
| Performance | 90 (92/89/90) | **92** (92/92/92) |
| LCP | 3.503 ms (3.322/3.503/3.561) | **3.329 ms** (3.289/3.336/3.329) |
| TBT | 5 ms | 40 ms |
| FCP | 905 ms | 906 ms |
| Primeira carga (load + 2 s) | 1,38 MB desktop / 0,54 MB celular | igual (+ ~20 KB da fonte, que já era baixada depois) |

**Verificação depois da mudança:**
- `npm run check` 0/0/0.
- QA de 28 screenshots, 0 erros de console.
- Rolagem rápida e lenta de ponta a ponta, desktop e celular: 0 erros e canvas nunca vazio.
- Âncoras e teclado: critérios (a)–(e) da banca, rodada 2, cumpridos.
- Screenshots em `qa/screenshots/volta-08/`, visualmente iguais às de antes.

