# STATUS — MÍDIA

Atualizado: 2026-10-24 03:55 · branch `agente/midia`

## Bloqueios / pendências externas
- Codex (imagens): limite de uso do ChatGPT até 07:36. Contagem: 0/45 (3 tentativas sem imagem, registradas em ASSETS.md). Para gerar depois de 07:36: `bash instagram/_studio/gerar-imagens.sh` (15 prompts em ordem de prioridade; 4 em paralelo; copia PNG, gera derivados, recompõe posts com foto e regenera ASSETS.md). Testado com um `codex` falso (fluxo ok, inclusive falha simulada).
- Avaliação visual dos vídeos por agy: 1ª chamada voltou sem análise (reinício do servidor do agy); 2ª em andamento via subagente.

## Feito (verificado com ffprobe/sharp)
- Marca em código (`instagram/_studio/build-brand.mjs`): logos SVG/PNG claro e escuro (132x40, 1320x400), símbolo SVG + 512, favicon.svg, favicon-32, apple-touch 180, icon-192, icon-512.
- Higgsfield Kling 4.0, texto-para-vídeo, 720p, 5 s: 6 gerações x 2,5 = 15 créditos de 60 (saldo 598,76 → 583,76). Brutos em `midia-originais/video/`.
- Hero: `public/media/video/hero-16x9.mp4` 1280x720 (686.845 B) e `hero-9x16.mp4` 720x1280 (570.838 B), H.264, sem áudio, faststart, loop ping-pong de 10 s; posters WebP do 1º frame nas mesmas dimensões.
- 7 imagens de seção em 800x500 e 1600x1000 WebP: PROVISÓRIAS (composição gráfica em código), trocadas automaticamente pela foto quando o Codex gerar.
- 11 OG 1200x630 JPG tipográficas.
- Instagram completo: arrobas.md, bio.md (138 caracteres), perfil-1080.png, 5 destaques 1080x1920, 12 posts (4 carrosséis 1080x1350, 4 únicos 1080x1350, 4 Reels 1080x1920 de 16,5 s com legendas queimadas e áudio silencioso + capa.jpg), grade-preview.png, legendas-e-hashtags.md, calendario-30-dias.md.
- Ferramentas em `instagram/_studio/` (package.json próprio): build-brand, derivar, assets, compose-og, compose-instagram, compose-reels (REEL_TESTE=1 renderiza com fundo liso para conferir legendas), gerar-imagens.sh.

## Próximos passos
1. Receber laudo do agy; se algum clipe for reprovado, nova tentativa (até 3 por ficha), teto 60 créditos.
2. Opcional com saldo: clipes exclusivos por Reel (hoje cada clipe aparece em 2 Reels).
3. Após 07:36 (orquestrador): rodar gerar-imagens.sh e commitar.
