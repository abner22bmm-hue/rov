# FASES — ordem de construção

Cada fase termina com: build ok, verificação (ver `CLAUDE.md`), atualização do `PROGRESS.md` e um commit. Não comece a fase seguinte com a anterior quebrada.

## Fase 0 — Base do projeto

- Projeto Astro + TypeScript, `npm` como gerenciador.
- Dependências: `gsap`, `lenis`, `@fontsource/cormorant-garamond`, `@fontsource/plus-jakarta-sans`, `@fontsource/allura`, `@fontsource/jetbrains-mono`; dev: `ffmpeg-static`, `sharp`, `@playwright/test` (se instalar), `opentype.js`.
- Estrutura de pastas do `CLAUDE.md`, `src/styles/tokens.css` com os tokens do `BRAND.md`, fontes carregadas.
- `src/content/copy.ts` com **todo** o texto do `SPEC.md`; `src/config/site.ts` e `src/config/motion.ts` com os placeholders.
- `vercel.json` (cabeçalhos de cache longos para `/frames/*` e `/video/*`).
- Criar `PROGRESS.md`, `DECISIONS.md`, `BLOCKERS.md`.
- Scripts npm: `dev`, `build`, `preview`, `check`, `frames`, `mask`, `qa`.

**Pronto quando:** `npm run build` e `npm run check` passam e a página abre em branco com as fontes certas.

## Fase 1 — Conteúdo e layout estático

- Todas as seções do `SPEC.md` (1 a 10, header e rodapé) com o texto final, **sem animação ainda**, sobre fundos estáticos (keyframes K0/K1 onde existem, degradês placeholder no resto).
- Componentes: botão (principal, contorno, pílula), card de vidro, card de conversa estilo WhatsApp, tabela comparativa (e versão em cards no mobile), acordeão, formulário.
- Responsivo de 360 px a 1920 px. Página `/privacidade`. SEO completo (meta, OG, JSON-LD, sitemap, robots).
- Blocos de prova com flags: portfólio e cases escondidos com listas vazias; demo e fundador visíveis.

**Pronto quando:** screenshots em 1440×900 e 390×844 de cada seção salvas em `qa/screenshots/fase-1/`, revisadas, sem texto cortado ou sobreposto; contraste AA.

## Fase 2 — Motor de scroll (só o orquestrador)

- Canvas fixo, Lenis + ScrollTrigger, zonas de viagem, leitura do manifest, carregamento por trecho, cache de no máximo 2 trechos, desenho `cover` com `focus`.
- **Modo placeholder** completo (crossfade K0→K1 no S1; degradês com nuvens de meio-tom no resto).
- Troca de `theme` do texto e do header por capítulo.
- `prefers-reduced-motion` e fallback sem JS.
- Painel `?debug=1`.

**Pronto quando:** dá para rolar o site inteiro de ponta a ponta, o fundo muda em todas as zonas de viagem, o texto entra e sai, e o painel de debug mostra os índices corretos. Sem erro no console.

## Fase 3 — Pipeline de mídia

- `scripts/extract-frames.mjs` (trechos → `.webp`, loops com crossfade → `.mp4`/`.webm`, pôsteres, manifest com `theme`, `tint`, `focus`).
- `scripts/make-bird-mask.py` (rembg sobre `K0.png`).
- **Teste de ponta a ponta sem os vídeos reais:** gerar com ffmpeg um vídeo de teste (`testsrc2`, 8 s, 1080p) como `S2.mp4` numa pasta temporária, rodar o pipeline apontando para ela, confirmar que o site passa a usar os quadros do S2, e depois **apagar os arquivos de teste** (nunca deixar vídeo de teste em `assets/videos/`).
- Documentar no `assets/videos/README.md` o comando para o Tony rodar.

**Pronto quando:** o pipeline roda do zero, é idempotente, e o manifest gerado é lido pelo motor sem mudar código.

## Fase 4 — Efeitos (dividir entre os agentes)

Um efeito por tarefa, cada um num arquivo próprio em `src/scripts/effects/`, com interface única `init(root, options) → { destroy() }`. Sugestão de divisão:

| Efeito | Quem | Arquivo |
| --- | --- | --- |
| 0 ROV em camadas + máscara | Orquestrador | `rov-layers.ts` |
| 1 Anéis de sinal | Codex Terra | `signal-rings.ts` |
| 2 Rastro laranja | Codex Terra | `orange-trail.ts` |
| 3 Nuvens de meio-tom | Codex Sol | `halftone-clouds.ts` |
| 4 Grade com estrelas | Codex Terra | `hairline-grid.ts` |
| 5 Navegação de capítulos | Codex Terra | `chapter-nav.ts` |
| 6 Palavra manuscrita | Codex Sol | `handwrite.ts` |
| 7 Croqui da andorinha | Codex Sol | `swallow-sketch.ts` |
| 8 Cards com parallax | Codex Terra | `faq-parallax.ts` |
| 9 Formulário-constelação | Codex Sol | `constellation-form.ts` |

O orquestrador integra e revisa cada efeito antes do commit.

**Pronto quando:** todos os efeitos funcionam, respeitam movimento reduzido, e o scroll continua liso (sem quadros acima de 16 ms no desktop).

## Fase 5 — Transições

- Hero → S1 com a nuvem de meio-tom (trava curta do scroll, troca por baixo, volta ao topo invertida).
- S9 → rodapé, versão curta sem travar.
- Fallback de "flash" branco para mobile fraco.

**Pronto quando:** rolar e voltar ao topo várias vezes não mostra nenhum "pulo" de imagem.

## Fase 6 — Conversão

- Links de WhatsApp (contato e demo) a partir do `site.ts`, com mensagens pré-preenchidas codificadas na URL.
- Formulário: validação, máscara de telefone brasileira, `POST` opcional para `PUBLIC_LEAD_WEBHOOK`, abertura do WhatsApp, estados de erro e sucesso.
- CTAs leves a cada duas seções.

**Pronto quando:** todos os botões levam ao destino certo e o formulário funciona com e sem webhook.

## Fase 7 — Acabamento e revisão

- Mobile: recorte com `focus`, tamanhos de texto, toque, menu.
- Acessibilidade: foco visível, ordem de tab, labels, `aria-live` no formulário, `alt` nos keyframes de fallback.
- Desempenho: Lighthouse mobile ≥ 85 com placeholders; imagens com tamanhos corretos; fontes só nos pesos usados.
- **Revisão independente:** um subagente que não escreveu o código confere o site contra `SPEC.md` (texto palavra por palavra), `BRAND.md` e `MOTION.md`, e lista divergências. Corrigir.
- `PROGRESS.md` com a seção **"Para o Tony amanhã"**.

**Pronto quando:** a revisão independente não encontra divergência relevante.
