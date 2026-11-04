# Trocar os vídeos de fundo controlados por scroll pelas versões editadas pelo Tony

Você trabalha SOMENTE na worktree `/home/user/rov/.worktrees/videos-v2`. Rode tudo a partir dela. Sem commit, sem push. `node_modules` é um link para o repositório principal: não altere nada dentro dele.

## Contexto
O site da ROV (Astro estático) tem como fundo um filme controlado pelo scroll: uma andorinha que voa do céu até o campo. O filme é feito de **trechos**, que são vídeos convertidos em sequências de quadros WebP por `npm run frames` (`scripts/extract-frames.mjs`), e de **loops**, que são `<video>` em repetição. A ordem fica em `src/config/motion.ts`:

| Trecho/loop | Arquivo em `assets/videos/` | O que mostra (versão atual) |
|---|---|---|
| L0 (loop do hero) | `L0-hero-loop.mp4` | andorinhas voando no céu |
| S1 | `S1.mp4` | o mergulho |
| S1b | `S1b.mp4` | a descida |
| S2 | `S2.mp4` | até pousar no fio (cue `pouso-no-fio`, quadro 104) |
| L2 (loop da seção 2) | `L2-fio-loop.mp4` | a andorinha se coçando no fio |
| S3 | `S3.mp4` | decola, voa sobre o campo |
| S4 | `S4.mp4` | o bando em V (cues `modulo-1`, `modulo-2`, `modulo-3` nos quadros 54, 100 e 150: cada andorinha que entra no V) |

O Tony reeditou o filme em duas partes, já copiadas para a worktree:
- `assets/videos/novos/rov-parte-1.mp4`: **tudo antes da andorinha se coçando no fio** (deve corresponder a S1 + S1b + S2);
- `assets/videos/novos/rov-parte-2.mp4`: **tudo depois disso** (deve corresponder a S3 + S4).

Palavras dele: "os vídeos continuam iguais, apenas tirei algumas imperfeições e arrumei alguns cortes".

Leia `CLAUDE.md`, `docs/MOTION.md` (seções do pipeline e dos cues), `src/config/motion.ts`, `src/config/trilha-s1.ts` e `scripts/extract-frames.mjs`.

## O que fazer
1. **Assista aos vídeos.** As duas partes novas e os cinco trechos atuais (`S1`, `S1b`, `S2`, `S3`, `S4`), mais os loops `L0` e `L2`, para entender as emendas. Descubra:
   - Em que instante exato (segundo e número do quadro) de cada parte nova começa e termina o conteúdo que hoje é S1, S1b e S2 (parte 1) e S3 e S4 (parte 2).
     - Use como referência os keyframes de chegada atuais: `assets/keyframes/from-video/S1-fim.png`, `S1b-fim.png`, `S2-fim.png`, `S3-fim.png` e `S4-fim.png`.
     - Confirme por comparação de imagem (por exemplo, quadros extraídos com o `ffmpeg-static` do projeto e diferença de pixels com `sharp`), não só a olho.
   - Se a parte 1 começa no mesmo quadro em que o loop L0 do hero termina, e se o fim da parte 1 encaixa no começo do L2. Se a parte 2 começa onde o L2 termina.
   - O que mudou em cada trecho: cortes removidos, imperfeições, duração.
2. **Guarde os vídeos atuais sem apagar nada** (regra: nunca apagar arquivos de `assets/`). Mova `S1.mp4`, `S1b.mp4`, `S2.mp4`, `S3.mp4` e `S4.mp4` para `assets/videos/versao-anterior/`.
3. **Gere os novos `S1.mp4`, `S1b.mp4`, `S2.mp4` (da parte 1) e `S3.mp4`, `S4.mp4` (da parte 2)** com o `ffmpeg-static` do projeto (`node -e "console.log(require('ffmpeg-static'))"` mostra o caminho):
   - corte preciso por quadro, nos pontos encontrados no passo 1;
   - recodificação H.264 de alta qualidade (`-crf 14`, `-preset slow`, `yuv420p`), sem áudio;
   - **sem perder nem duplicar nenhum quadro** entre um trecho e o seguinte: o último quadro de um trecho e o primeiro do próximo devem ser quadros vizinhos do original.

   Mantenha as partes originais em `assets/videos/novos/`.
4. **Rode o pipeline.** `npm run frames -- --force` e `npm run test:pipeline` têm que passar. Confira no log as emendas (`seams`) e as durações novas.
5. **Atualize os cues** em `src/config/motion.ts` para os mesmos momentos da história no vídeo novo. Os índices são de quadro desktop (24 fps, base 0) dentro de cada trecho.
   - Antes, confira no vídeo atual o que acontece exatamente nos quadros 104 do S2 e 54, 100 e 150 do S4, para reproduzir o mesmo momento.
   - `pouso-no-fio`: o quadro em que a andorinha toca o fio.
   - `modulo-1`, `modulo-2`, `modulo-3`: o quadro em que cada andorinha entra no V.
   - Não mude mais nada em `motion.ts`.
6. **Rastro laranja.** Se o S1 mudou (duração ou movimento), meça de novo a trajetória da andorinha guia em `src/config/trilha-s1.ts`.
   - Mesmo formato e mesmo método do comentário do arquivo: máscara a cada 6 quadros, ponto no bico/cabeça, suavização [1,2,1], frações 0–1 do quadro desktop.
   - O `rembg` não está instalado. Você pode criá-lo num venv fora do projeto (`python3 -m venv /tmp/claude-0/-home-user-rov/fe3bcb74-b324-5648-a275-c3de091e4e0c/scratchpad/venv-rembg`, depois `pip install rembg onnxruntime`), ou usar a sua visão para marcar o bico.
   - Se o S1 não mudou, não mexa.
7. **Verifique:** `npm run build` sem erro e sem aviso, e `npm run check` com 0 erros, 0 avisos e 0 hints.

## Não mexa em
- `src/scripts/engine/` (motor);
- componentes, estilos, textos;
- `public/` à mão (só o `npm run frames` escreve lá);
- os loops `L0-hero-loop.mp4` e `L2-fio-loop.mp4`;
- git (sem commit).

## Relatório
Escreva `qa/videos-v2/RELATORIO.md`, curto, em português, com:
- **Tabela de cortes:** parte, trecho, início e fim (segundo e quadro), duração antiga × nova.
- **O que mudou** em cada trecho, segundo o que você viu.
- **Encaixes:** L0→S1, S2→L2, L2→S3, e se precisam de ajuste.
- **Cues:** antigos × novos, com o motivo de cada um.
- **Rastro:** se foi re-medido, e como.
- **Saída** de `npm run frames`, `test:pipeline`, `build` e `check`.
- **Qualquer dúvida ou risco.**

Coloque em `qa/videos-v2/` as imagens que usou para decidir os cortes e os cues (JPEG): quadros nos pontos de corte e nos cues.

Responda no fim com o mesmo resumo.
