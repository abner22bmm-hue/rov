# STATUS — MÍDIA

Atualizado: 2026-10-24 04:50 · branch `agente/midia`

## Bloqueios / pendências externas
- Codex (imagens): limite de uso do ChatGPT até 07:36. Contagem: 0/45 (3 tentativas sem imagem, registradas em ASSETS.md). Para gerar depois de 07:36: `bash instagram/_studio/gerar-imagens.sh` (15 prompts em ordem de prioridade; 4 em paralelo; copia PNG, gera derivados, recompõe posts com foto e regenera ASSETS.md). Testado com um `codex` falso (fluxo ok, inclusive falha simulada).
- Avaliação visual dos vídeos por agy: PENDENTE. 3 conversas sem análise real (o agy não conseguiu rodar ffprobe nem ler os arquivos: permissão negada no ambiente dele); relatórios genéricos descartados. Detalhes e triagem objetiva em VIDEOS.md.

## Feito (verificado com ffprobe/sharp)
- Marca em código (`instagram/_studio/build-brand.mjs`): logos SVG/PNG claro e escuro (132x40, 1320x400), símbolo SVG + 512, favicon.svg, favicon-32, apple-touch 180, icon-192, icon-512.
- Higgsfield Kling 4.0, texto-para-vídeo, 720p, 5 s: 13 gerações x 2,5 = 32,5 créditos de 60 (saldo 598,76 → 566,26). Brutos em `midia-originais/video/`.
- 04:00 bloqueio do SITE (texto gerado no hero 9:16) RESOLVIDO: F2 tentativa 2 limpa; hero-9x16.mp4 (481.012 B) e poster (23.554 B) refeitos; Reels 1 e 4 refeitos; todos os clipes conferidos sem texto legível.
- Hero: `public/media/video/hero-16x9.mp4` 1280x720 (686.845 B) e `hero-9x16.mp4` 720x1280 (481.012 B), H.264, sem áudio, faststart, loop ping-pong de 10 s; posters WebP do 1º frame nas mesmas dimensões.
- 7 imagens de seção em 800x500 e 1600x1000 WebP: PROVISÓRIAS (composição gráfica em código), trocadas automaticamente pela foto quando o Codex gerar.
- 11 OG 1200x630 JPG tipográficas.
- Instagram completo: arrobas.md, bio.md (138 caracteres), perfil-1080.png, 5 destaques 1080x1920, 12 posts (4 carrosséis 1080x1350, 4 únicos 1080x1350, 4 Reels 1080x1920 de 16,5 s com legendas queimadas e áudio silencioso + capa.jpg; cada Reel com 3 clipes, só o F2 t2 repete em 2 Reels), grade-preview.png, legendas-e-hashtags.md, calendario-30-dias.md.
- Ferramentas em `instagram/_studio/` (package.json próprio): build-brand, derivar, assets, compose-og, compose-instagram, compose-reels (REEL_TESTE=1 renderiza com fundo liso para conferir legendas), gerar-imagens.sh.

## Verificação
`bash instagram/_studio/verificar.sh` → Falhas: 0 (caminhos, dimensões, ≤4 MB, sem áudio no hero, Reels 15–30 s, 12 posts).

## Próximos passos
1. Rodar o agy com permissão de ffprobe/ffmpeg e leitura dos vídeos; se reprovar algo, nova tentativa dentro do teto (restam 27,5 créditos; custo atual 2,5 por geração Kling 4.0 720p 5 s).
2. Após 07:36 (orquestrador): `bash instagram/_studio/gerar-imagens.sh` (instala dependências do _studio se faltarem; usa o Chrome do sistema para recompor posts) e commitar `midia-originais/img`, `public/media/img`, `instagram/posts`, `ASSETS.md`.
