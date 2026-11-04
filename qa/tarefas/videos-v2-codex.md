# Videos v2 — implementação (Codex / GPT 6.1 Sol)

Você trabalha nesta worktree (diretório atual). Sem commit, sem push. `node_modules` é um link para o repositório principal: não altere nada dentro dele. Não mexa em `src/scripts/engine/`, componentes, estilos, textos, loops (`L0-hero-loop.mp4`, `L2-fio-loop.mp4`), `scripts/extract-frames.mjs` e `src/config/motion.ts`, exceto os cues indicados abaixo.

## Contexto
O fundo do site é um filme em trechos (S1, S1b, S2, depois o loop L2, depois S3, S4), extraídos a 24 fps por `npm run frames` a partir de `assets/videos/<id>.mp4`.

O Tony reeditou o filme em duas partes, que estão em `assets/videos/novos/`:
- `rov-parte-1.mp4` = S1 + S1b + S2;
- `rov-parte-2.mp4` = S3 + S4.

Ambas têm 50 fps e 1932×1080. O normalizador do pipeline recorta para 16:9 pelo centro.

Um analista de vídeo (Gemini 4 Argon) assistiu e mediu (relatório em `qa/videos-v2/ANALISE-agy.md`). As partes foram **aceleradas ~1,5×** em relação aos trechos atuais. Ele achou estes cortes, em segundos de cada parte:

| Parte | Trecho | Início | Fim | Referência (último quadro do trecho atual) |
|---|---|---|---|---|
| 1 | S1 | 0,00 | 3,42 | `assets/keyframes/from-video/S1-fim.png` |
| 1 | S1b | 3,42 | 6,83 | (os ~15 quadros finais do S1b antigo foram aparados) |
| 1 | S2 | 6,83 | 10,83 (fim) | `S2-fim.png` |
| 2 | S3 | 0,00 | 5,64 | `S3-fim.png` |
| 2 | S4 | 5,64 | 10,78 (fim) | `S4-fim.png` |

**Decisão do orquestrador:** cada trecho é cortado da parte e **desacelerado uniformemente em 1,5×** (`setpts=1.5*PTS`).
- Mantém o ritmo interno da edição do Tony.
- Os trechos voltam a ter mais ou menos a duração e a densidade de quadros de antes, então a página e o scroll não mudam.
- O pipeline continua igual.

## O que fazer
1. **Ache os quadros exatos de corte** (a 50 fps) perto dos tempos da tabela (±0,15 s): onde a diferença de pixels entre quadros consecutivos salta (corte) ou onde o quadro bate com o keyframe de referência.
   - Use o `ffmpeg-static` do projeto (`node -e "console.log(require('ffmpeg-static'))"`) e o `sharp` para extrair e comparar.
   - Nenhum quadro pode ser perdido nem duplicado: o último quadro de um trecho e o primeiro do seguinte são vizinhos no original.
2. **Guarde os atuais sem apagar:** mova `assets/videos/S1.mp4`, `S1b.mp4`, `S2.mp4`, `S3.mp4` e `S4.mp4` para `assets/videos/versao-anterior/`.
3. **Gere os novos `assets/videos/S1.mp4`, `S1b.mp4`, `S2.mp4`, `S3.mp4` e `S4.mp4`:**
   - corte por quadro (`select`/`trim` por número de quadro) e `setpts=1.5*(PTS-STARTPTS)`;
   - H.264 `-crf 14 -preset slow -pix_fmt yuv420p`, sem áudio, mantendo os 50 fps do quadro de origem (o pipeline reamostra para 24).
4. **Pipeline:** `npm run frames -- --force` e depois `npm run test:pipeline`, ambos sem erro. Guarde no relatório as durações novas, o número de quadros de cada trecho e as emendas (`seams`) do log.
5. **Cues em `src/config/motion.ts`** (só os números `frame`; índice de quadro desktop, 24 fps, base 0, dentro do trecho):
   - `S2` / `pouso-no-fio`: o mesmo momento de antes (corpo firmado no fio, asas recolhendo). O analista estima 9,72 s da parte 1, cerca do quadro 104 do novo S2.
   - `S4` / `modulo-1`, `modulo-2`, `modulo-3`: os mesmos momentos dos quadros 54, 100 e 150 do S4 antigo. Estimativa: 7,10 / 8,33 / 9,67 s da parte 2, cerca dos quadros 53, 97 e 145 do novo S4.
   - **Confirme por comparação de imagem:** para cada cue antigo, pegue o quadro antigo em `assets/videos/versao-anterior/` (ou `public/frames/desktop/<id>/` antes do `--force`) e ache o quadro novo mais parecido em `public/frames/desktop/<id>/`.
6. **Rastro laranja** em `src/config/trilha-s1.ts`: o S1 mudou (a flutuação no fim foi cortada e o tempo mudou). Remapeie os pontos para os quadros do novo S1, sem medir de novo:
   - para cada quadro novo do S1, a cada 6, ache por diferença de pixels o quadro antigo mais parecido, em ordem crescente;
   - interpole a posição (x, y) da trilha antiga nesse quadro;
   - mantenha o formato do arquivo e atualize o comentário (diga que foi remapeado);
   - o último ponto é o último quadro do novo S1.

   Os quadros antigos do S1 estão em `public/frames/desktop/S1/` antes do `--force`. Copie-os antes para `/tmp/claude-0/-home-user-rov/fe3bcb74-b324-5648-a275-c3de091e4e0c/scratchpad/s1-antigo/` (crie a pasta), ou extraia de `assets/videos/versao-anterior/S1.mp4`.
7. `npm run build` sem erro e sem aviso; `npm run check` com 0 erros, 0 avisos e 0 hints.

## Relatório
Escreva `qa/videos-v2/RELATORIO.md`, curto, com:
- quadros de corte (a 50 fps) e durações antiga × nova de cada trecho;
- número de quadros desktop e mobile por trecho;
- emendas;
- cues antigos × novos e como foram confirmados;
- como a trilha foi remapeada;
- saída de frames, test:pipeline, build e check;
- riscos.

Coloque os quadros JPEG usados para decidir em `qa/videos-v2/`. Responda com o mesmo resumo.
