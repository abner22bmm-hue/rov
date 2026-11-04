# MOTION — motor de scroll, vídeos e efeitos

## Conceito

O fundo é um filme único: uma andorinha voando do hero até o rodapé. Ele é feito de **2 loops** (hero e rodapé) e **9 trechos** controlados pelo scroll (S1–S9). Cada trecho liga um keyframe ao seguinte, então o último quadro de um trecho é igual ao primeiro do próximo e a emenda é invisível.

```
[L0 loop] → (transição meio-tom) → S1 → S2 → S3 → S4 → S5 → S6 → S7 → S8 → S9 → (transição curta) → [LF loop]
   K0                               K0→K1 ... ...........................................K8→K9          F
```

Visual: **claro e vibrante** (céu azul forte e saturado, nuvens brancas brilhantes). Cada trecho pode ter um clima de cor diferente; o texto se adapta pelo campo `theme` do manifest.

## Arquivos de entrada (o Tony coloca)

| Arquivo | Pasta | Observação |
| --- | --- | --- |
| `L0-hero-loop.mp4` | `assets/videos/` | Gerado só com quadro inicial; o loop perfeito é feito pelo script (crossfade) |
| `S1.mp4` … `S9.mp4` | `assets/videos/` | 16:9, 1080p, 24 fps; durações variam (S1 tem 10 s, os outros ~8 s) |
| `LF-footer-loop.mp4` | `assets/videos/` | Mesmo tratamento do L0 |
| `K0.png` … `K9.png`, `F.png` | `assets/keyframes/` | Hoje existem só `K0.png` e `K1.png` |

Nenhum arquivo é obrigatório para o site funcionar: o que faltar cai no **modo placeholder**.

## Script `npm run frames` (`scripts/extract-frames.mjs`)

Use `ffmpeg-static` (devDependency) para não depender do ffmpeg do sistema. O script deve ser idempotente e só reprocessar o que mudou (comparar mtime ou hash).

1. **Trechos S1–S9** → sequências `.webp`:
   - Desktop: `fps=24`, largura 1440, qualidade 80 → `public/frames/desktop/S1/0001.webp`…
   - Mobile: `fps=12`, largura 720, qualidade 70 → `public/frames/mobile/S1/0001.webp`…
2. **Loops L0 e LF** → loop sem emenda:
   - Crossfade de 1 s do fim para o começo (o vídeo final fica 1 s mais curto e o último segundo funde no primeiro).
   - Saída em `public/video/L0.mp4` (H.264, sem áudio, `+faststart`) e `public/video/L0.webm` (VP9), mais versões mobile com 720 px.
   - Pôster: primeiro quadro do loop final em `.webp`.
3. **Pôsteres/fallbacks:** copiar `assets/keyframes/*.png` para `public/keyframes/*.webp` (1920 e 960 px).
4. **Manifest** `public/frames/manifest.json`:

```json
{
  "version": 1,
  "fps": { "desktop": 24, "mobile": 12 },
  "loops": {
    "L0": { "mp4": "/video/L0.mp4", "webm": "/video/L0.webm", "poster": "/video/L0.webp" },
    "LF": { "mp4": "/video/LF.mp4", "webm": "/video/LF.webm", "poster": "/video/LF.webp" }
  },
  "chapters": [
    {
      "id": "S1", "from": "K0", "to": "K1", "section": "transicao",
      "frames": { "desktop": 240, "mobile": 120 },
      "seconds": 10,
      "theme": "light-on-dark",
      "tint": "#BFE3FF",
      "focus": [0.62, 0.45]
    }
  ]
}
```

- `theme`: calculado pela luminância média do último quadro (`> 0.6` → `"dark-on-light"`, texto `--ink`; senão `"light-on-dark"`, texto branco). Pode ser sobrescrito em `src/config/motion.ts`.
- `tint`: cor média do último quadro (usada na grade, no header e nos cards de vidro).
- `focus`: ponto de interesse para o recorte `cover` no mobile (padrão centro-direita).

## Layout do scroll

- Um `<canvas>` fixo cobre a tela atrás de tudo (`position: fixed; inset: 0; z-index: 0`).
- As seções ficam no fluxo normal da página. **Entre duas seções existe uma "zona de viagem"** (espaçador) onde o trecho de vídeo é tocado pelo scroll.
- Altura da zona de viagem = `seconds × 18vh` (8 s → 144vh, 10 s → 180vh), configurável em `src/config/motion.ts`.
- Enquanto uma seção está na tela, o canvas fica parado no último quadro do trecho que chegou nela (o keyframe). O texto da seção entra e sai com GSAP (fade + leve subida, linhas uma a uma).
- O progresso do scroll dentro da zona de viagem → índice do quadro (`Math.round(p × (frames − 1))`). Desenhar com `drawImage` em modo `cover` com `focus`.
- Lenis para scroll suave; ScrollTrigger lê o scroll do Lenis.

### Carregamento

- Ao abrir: carrega só o pôster do hero e o loop L0. Os quadros do S1 começam a baixar depois do `load`.
- Quadros do S(n+1) começam a baixar quando o usuário passa da metade do S(n).
- Decodificar com `createImageBitmap` (em Web Worker se possível). Manter decodificados **no máximo 2 trechos** (atual + próximo); liberar os outros (`bitmap.close()`).
- Se o quadro pedido ainda não chegou, desenhar o mais próximo já carregado (nunca tela vazia).
- Limitar `devicePixelRatio` do canvas a 1.5. Escolher conjunto desktop/mobile por largura de viewport (`< 820px` → mobile).
- Pausar os `<video>` de loop quando estiverem fora da tela.

### Modo placeholder (enquanto os vídeos não existem)

Para cada trecho sem quadros no manifest:
- Se existirem os dois keyframes (`from` e `to`) em `public/keyframes/`, fazer crossfade entre eles no canvas conforme o scroll, com um leve zoom (1.0 → 1.06).
- Se só existir um, ou nenhum, desenhar um degradê de céu gerado no canvas usando a lista de cores de `src/config/motion.ts` (padrão vibrante: `#0099FF`, `#36ADFF`, `#E9F5FF`, `#6CC4FF`, `#0089E6`, `#FFFFFF`, `#4FB6FF`, `#BFE3FF`, `#0077D9`, `#A8D8FF`), com nuvens de meio-tom (efeito 3) animadas pelo scroll.
- Para o L0 sem vídeo: `K0.png` parado com leve "respiração" (escala 1.00 ↔ 1.015 em 8 s).

Assim o site inteiro é navegável e revisável hoje, e passa a usar os vídeos reais só com `npm run frames`.

### `prefers-reduced-motion` e sem JavaScript

- Sem canvas de scroll: cada seção usa o keyframe correspondente como `background-image` (ou o degradê placeholder), com fade simples entre seções.
- Loops viram o pôster parado. Efeitos 1, 2, 6, 7 e 9 mostram o estado final, sem animação.
- Todo o texto continua presente e legível no HTML.

## Transições entre loop e scroll

### Hero → S1 ("nuvem de meio-tom")

Problema: o loop do hero pode estar em qualquer quadro quando a pessoa rola, e o S1 começa sempre no K0. Sem disfarce a imagem "pula".

1. No primeiro movimento de scroll a partir do topo, travar o scroll por ~0,8 s (Lenis `stop()`).
2. Uma nuvem branca de pontos de meio-tom cresce a partir da base da tela e cobre tudo em ~350 ms (canvas por cima de tudo).
3. Com a tela coberta: pausar e esconder o `<video>` L0, mostrar o canvas no quadro 1 do S1.
4. A nuvem se desfaz em pontos que se espalham para cima e para os lados em ~450 ms. Liberar o scroll (`start()`).
5. Voltando ao topo: o mesmo efeito ao contrário, e o loop volta a tocar.

Fallback se ficar pesado no mobile: "flash" branco (`--cloud`) de 250 ms entrando e 400 ms saindo.

### S9 → rodapé (LF)

Mesma nuvem, versão curta (~500 ms no total) e **sem travar o scroll**.

## Efeitos (um arquivo por efeito em `src/scripts/effects/`)

Todos respeitam `prefers-reduced-motion`, param quando fora da tela e não bloqueiam a thread principal por mais de 4 ms por quadro.

**0. "ROV" gigante em camadas (hero).** O "ROV" em serifa fina fica por cima do vídeo, e as andorinhas que estão "na frente" das letras recortam o texto. Como no L0 os pássaros ficam parados no quadro (só batem as asas), uma **máscara estática** funciona:
- `scripts/make-bird-mask.py`: remove o fundo do `K0.png` (biblioteca `rembg`, modelo `u2net`), gera `public/masks/K0-birds.png` em preto e branco, com dilatação de ~12 px para cobrir o bater das asas.
- A camada de texto usa `mask-image` com essa máscara invertida, recortando só a andorinha guia e a segunda (configurável). A terceira fica atrás das letras.
- Se o `rembg` não instalar ou não baixar o modelo, usar o texto com 85% de opacidade sem recorte, e registrar em `BLOCKERS.md`.

**1. Anéis de sinal (hero).** Círculos concêntricos pontilhados saindo da andorinha guia, como o "ping" de uma mensagem chegando: um anel a cada 2,4 s, raio até ~38vw, opacidade 0.5 → 0. Posição da andorinha guia em `src/config/motion.ts` (percentual do quadro K0; medir no `K0.png`).

**2. Rastro laranja (S1).** Uma linha fina laranja com leve brilho iridescente desenha o caminho do mergulho (do ponto da andorinha guia no K0 ao ponto dela no K1), ligada ao progresso do S1 via `stroke-dashoffset`. Some ao fim do trecho.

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
- Headlines: entram por linha (dividir em linhas no build ou com utilitário próprio; não usar plugin pago).
- Cards: elevação de 2 px no hover. Nada de animação que atrase a leitura.

## Debug

`?debug=1` mostra um painel com: seção atual, trecho, índice do quadro, quadros carregados, fps do canvas e modo (vídeo/placeholder).

## Metas de desempenho

- LCP < 2,5 s no mobile (pôster do hero otimizado, fontes com `font-display: swap`, só as fontes usadas).
- Nenhum quadro acima de 16 ms no scroll em desktop médio.
- Primeira carga < 1,5 MB antes de qualquer interação.
