# Videos v2 — relatório

Executado em 04/11/2026, sem commit nem push. Originais preservados em `assets/videos/versao-anterior/`, conferidos byte a byte contra HEAD. Motor, pipeline, componentes, estilos, textos e fontes dos loops não foram editados.

## Cortes e quadros

Índices base 0; intervalos [início, fim exclusivo), na fonte de 50 fps. Cada parte tem 540 quadros (10,80 s de vídeo decodificado).

| Trecho | Parte | Intervalo fonte | Tempo fonte | Duração antiga → nova MP4 | Quadros MP4 50 fps | Desktop / mobile | Duração manifest |
|---|---|---|---|---|---|---|---|
| S1 | 1 | [0, 188) | 0.00–3.76 s | 06.04 → 05.64 s | 282 | 135 / 68 | 5.63 s |
| S1b | 1 | [188, 354) | 3.76–7.08 s | 06.04 → 04.98 s | 249 | 120 / 60 | 5 s |
| S2 | 1 | [354, 540) | 7.08–10.80 s | 06.00 → 05.58 s | 279 | 134 / 67 | 5.58 s |
| S3 | 2 | [0, 282) | 0.00–5.64 s | 07.93 → 08.46 s | 423 | 203 / 102 | 8.46 s |
| S4 | 2 | [282, 540) | 5.64–10.80 s | 07.93 → 07.74 s | 387 | 186 / 93 | 7.75 s |

Busquei diferenças absolutas médias (MAE) entre quadros RGB 192×108, com recorte central 1920×1080, usando ffmpeg-static e sharp. A janela inicial ±0,15 s não continha correspondências na parte 1; ampliei a busca por referência. Melhores quadros para S1-fim e S1b-fim: 187 (MAE 7,515) e 353 (5,824), contra 281 (11,767) para S3-fim. Os próximos trechos começam nos vizinhos 188, 354 e 282 (3,76 / 7,08 / 5,64 s). São divisões por keyframe de referência: não houve pico inequívoco de corte seco nesses limites. JPEGs vizinhos em `parte-*-quadro-*.jpg`, inspecionados visualmente.

As estimativas 3,42 e 6,83 s do analista não se confirmaram; desvio de +0,34 e +0,25 s. Cobertura integral: 188+166+186=540 e 282+258=540, sem lacuna ou sobreposição de índices. Codificação: trim por quadro, setpts=1.5*(PTS-STARTPTS), H.264 CRF 14/preset slow/yuv420p, sem áudio, saída CFR 50 fps. Nenhum quadro fonte descartado (drop=0); repetir quadros é necessário para desacelerar mantendo 50 fps (94/83/93/141/129 repetições na saída).

## Emendas

| De → para | SSIM | Quadros fundidos por conjunto |
|---|---|---|
| S1 → S1b | 0.883 | 0 |
| S1b → S2 | 0.833 | 3 |
| S2 → S3 | 0.892 | 0 |
| S3 → S4 | 0.645 | 3 |

## Cues e trilha

Cues comparados entre os WebP desktop antigos, copiados antes do force (índice base 0 corresponde ao nome índice+1), e todos os novos WebP desktop. Escolhido o menor MAE RGB 192×108; pares JPEG `cue-*-antigo.jpg` / `cue-*-novo.jpg` inspecionados visualmente: preservam pouso e poses de entrada no bando.

| Cue | Antigo → novo | MAE |
|---|---|---|
| pouso-no-fio | 104 → 94 | 1.526 |
| modulo-1 | 54 → 49 | 4.676 |
| modulo-2 | 100 → 95 | 3.950 |
| modulo-3 | 150 → 145 | 3.617 |

Trilha remapeada a cada 6 quadros novos e no último (134), com busca crescente por MAE no S1 antigo e interpolação linear de x/y nos pontos originais, sem medir novamente. Correspondências novo→antigo: 0→0, 6→6, 12→12, 18→18, 24→24, 30→30, 36→36, 42→42, 48→48, 54→54, 60→60, 66→66, 72→72, 78→78, 84→86, 90→91, 96→97, 102→103, 108→109, 114→115, 120→122, 126→129, 132→137, 134→140. Comentário e formato TypeScript atualizados. Backup dos quadros antigos em `/tmp/claude-0/-home-user-rov/fe3bcb74-b324-5648-a275-c3de091e4e0c/scratchpad/s1-antigo/`.

## Verificação


### npm run frames -- --force

```text
[frames] L0: vídeo, loop mp4+webm+pôster (desktop e mobile), 7.04s, tema light-on-dark, #6BA7D4 (30.5s)
[frames] S1: vídeo, 135 quadros desktop / 68 mobile, 5.63s, tema dark-on-light, #C2D4EA (17.2s)
[frames] S1b: vídeo, 120 quadros desktop / 60 mobile, 5s, tema light-on-dark, #A0AAAA, emenda S1→S1b SSIM 0.883 (0 fundidos) (16.8s)
[frames] S2: vídeo, 134 quadros desktop / 67 mobile, 5.58s, tema light-on-dark, #6C90A2, emenda S1b→S2 SSIM 0.833 (3 fundidos) (18.6s)
[frames] L2: vídeo, loop mp4+webm+pôster (desktop e mobile), 6.92s, tema light-on-dark, #7195A0 (23.6s)
[frames] S3: vídeo, 203 quadros desktop / 102 mobile, 8.46s, tema light-on-dark, #5A7868, emenda S2→S3 SSIM 0.892 (0 fundidos) (26.2s)
[frames] S4: vídeo, 186 quadros desktop / 93 mobile, 7.75s, tema light-on-dark, #859F9E, emenda S3→S4 SSIM 0.645 (3 fundidos) (25.6s)
[frames] S5: placeholder (sem vídeo) — 8s, tema light-on-dark
[frames] S6: placeholder (sem vídeo) — 8s, tema light-on-dark
[frames] S7: placeholder (sem vídeo) — 8s, tema light-on-dark
[frames] S8: placeholder (sem vídeo) — 8s, tema light-on-dark
[frames] S9: placeholder (sem vídeo) — 8s, tema light-on-dark
[frames] LF: placeholder (sem vídeo) — 0s, tema light-on-dark
[frames] manifest.json gravado (10 trechos, 3 loops, 4 emendas)
[frames] concluído em 165.2s
```

### npm run test:pipeline

```text
[teste] pasta temporária: /tmp/rov-pipeline-JK66rL
[teste] ok     vídeo de teste S5.mp4 gerado (8 s, 1080p, 30 fps, com áudio)
[teste] 1ª execução: código 0, 17.3s
[teste] ok     pipeline terminou sem erro
[teste] ok     manifest.json gerado
[teste] ok     S5 passou de placeholder para vídeo no manifest
[teste] ok     os demais trechos continuam placeholder
[teste] ok     quadros desktop = 8x24 = 192 (manifest: 192)
[teste] ok     quadros mobile = 8x12 = 96 (manifest: 96)
[teste] ok     arquivos .webp desktop em disco = 192
[teste] ok     arquivos .webp mobile em disco = 96
[teste] ok     keyframe S5-fim gerado (1920 e 960)
[teste] ok     áudio descartado (1 mp4 conferidos, 0 com áudio)
[teste] 2ª execução: código 0, 0.9s
[teste] ok     segunda execução saiu "inalterado" para S5
[teste] ok     segunda execução não reprocessou S5
[teste] pasta temporária apagada
[teste] tudo certo em 23.7s
```

### npm run build

```text
20:18:04 [build] Complete!
```

### npm run check

```text
Result (59 files): 
- 0 errors
- 0 warnings
- 0 hints
```

## Ambiente das verificações

Build e check iniciais falharam com EROFS no cache node_modules/.astro. Passaram com npm run build/check -- --config ../../../../../tmp/videos-v2/astro.config.mjs: configuração original importada, somente cacheDir do Astro/Vite redirecionado para .cache/astro-videos-v2 e .cache/vite-videos-v2. Nenhum arquivo de configuração do projeto ou node_modules foi alterado.

O test:pipeline inicial falhou na asserção de cache: o sandbox retorna EPERM e stdout vazio em spawnSync com pipes (reproduzido até com console.log isolado, embora o processo saia com código 0). Reexecução com NODE_OPTIONS='--require /tmp/videos-v2/spawn-files.cjs' npm run test:pipeline: adaptador temporário captura stdout/stderr em arquivos, preserva comandos/asserções e não altera teste/pipeline. Resultado acima corresponde a essa execução. Após remapear cues, npm run frames sem force atualizou o manifest com todos os vídeos inalterados.

## Riscos

- Edição reexportada tem quadros quase repetidos e poses intermediárias; o quadro visual mais próximo não é identidade de pixels. A divisão segue a referência de chegada, e não um corte seco comprovado.
- Desaceleração a 50 fps repete imagens; a normalização existente reamostra a 24/12 fps, sem interpolação de movimento.
- As durações alteram proporcionalmente as zonas de viagem existentes, sobretudo S1b (6,04→4,98 s); nenhum parâmetro de scroll foi alterado.
- Emendas abaixo do limiar são suavizadas automaticamente conforme a tabela; a revisão visual no navegador fica a cargo do orquestrador. S5–S9 e LF continuam placeholders.
