# _studio — ferramentas de mídia da ROV

Ferramentas de composição da marca, das imagens Open Graph e do kit de Instagram. Não fazem parte do site e têm `package.json` próprio (o `node_modules` fica fora do git).

## Preparação

- Node 20 ou mais novo, ffmpeg e ffprobe no PATH, Google Chrome instalado (o `puppeteer-core` usa o Chrome do sistema com um perfil temporário).
- `cd instagram/_studio && npm install`

## Scripts

| Comando | O que faz |
|---|---|
| `node build-brand.mjs` | Logos, símbolo e favicons em `public/media/brand/` |
| `node derivar.mjs` | WebP das imagens de seção a partir de `midia-originais/img/` |
| `node compose-og.mjs` | 11 imagens Open Graph 1200x630 |
| `node compose-instagram.mjs` | Perfil, destaques, slides dos posts e `grade-preview.png` |
| `node compose-reels.mjs [r1 ...]` | Reels originais (`reel.mp4` e `capa.jpg`): clipes com crossfade e legendas |
| `node compose-reels-motion.mjs [r1 ...] [--plano] [--folha]` | Reels em motion design (`reel-motion.mp4` e `capa-motion.jpg`), veja abaixo |
| `bash verificar.sh` | Confere caminhos, dimensões, peso, áudio e duração de todos os entregáveis. Precisa terminar em `Falhas: 0` |

## Reels em motion design

Arquivos:

- `motion/roteiros.mjs`: o roteiro de cada Reel. Cada cena tem um clipe e uma ideia de texto (`k` rótulo, `h` título em Fraunces, `b` apoio em Instrument Sans). Também guarda a pergunta/título opcional (`titulo`), o tipo de transição e o quadro da capa.
- `motion/cena.js`: motor que roda dentro do Chrome. `ROV.seek(t)` desenha o quadro do instante `t`, sempre do mesmo jeito: não usa animação CSS nem relógio, então o mesmo `t` produz o mesmo quadro.
- `compose-reels-motion.mjs`: monta a linha do tempo, extrai os quadros dos clipes, renderiza quadro a quadro e codifica.

Linguagem visual:

- Vinheta de cerca de 1 s. O contorno do arco âmbar se desenha e o âmbar sobe dentro dele como uma luz acendendo. Depois as letras R, O e V sobem por trás de uma máscara, uma por vez.
- Transições:
  - `porta-logo`: o arco do símbolo cresce e vira a porta do primeiro clipe (em todos os Reels).
- Abertura com pergunta/título (`titulo`, P05 e P11): ele entra no topo aos 0,5 s, durante a vinheta, a porta do logo abre aos 1,75 s e o 1º item entra aos 2,25 s. A pergunta fica como cabeçalho do 1º clipe e sai junto com o 1º item.
  - `porta`: um arco com borda âmbar nasce no centro e abre para a cena seguinte.
  - `painel`: uma faixa grafite com um filete âmbar sobe, cobre a cena e sai pelo topo.
- Tipografia cinética. Há uma ideia por cena. Cada linha entra por uma máscara com `expoOut` em 0,65 s, com subida curta e opacidade, 0,5 s depois do início da transição. O texto fica sobre um chip grafite liso, com 90% de opacidade e folga interna de 38/56/42 px. Rótulos (`k`: "1 de 3", "Etapa 1") em Instrument Sans 700, 38 px, caixa alta, âmbar sobre o chip. A janela de leitura é de 17 caracteres por segundo (rótulo incluído) mais 0,6 s, com mínimo de 2,2 s, e o render para se algum texto passar de 20 caracteres por segundo (no cabeçalho, conta cabeçalho + 1º item juntos).
- Saída do texto: começa 0,05 s antes da próxima transição; as linhas somem em 0,2 s (escalonadas 0,025 s) e o chip só apaga depois (de 0,12 s a 0,37 s), então nunca sobra texto meio apagado sem chip sobre a cena nova.
- Push-in linear de 1,00 a 1,05 em cada clipe.
- O cartão final tem o logo acendendo de novo, a frase "Agende um diagnóstico pelo WhatsApp" e o telefone de `rov.config.json` (via `conteudo.mjs`).
- Usa só cores chapadas: sem gradiente, sem brilho e sem âmbar em texto sobre off-white.

Conferências automáticas (o render para se alguma falhar):

- Texto dentro da zona segura dos Reels (220 px no topo, 420 px na base e 60 px nas laterais).
- A tinta de cada linha assentada (acentos e descendentes, medidos com as métricas reais da fonte) cabe inteira na máscara da linha.
- Folga interna de pelo menos 32 px entre a tinta do texto e a borda do chip, nos 4 lados (o `--plano` imprime as folgas).
- Depois do render: contraste de cada rótulo medido no vídeo final, no meio da leitura (cor do texto contra o pixel mais claro do chip ao lado), mínimo 4,5:1.
- Nenhuma palavra sozinha na última linha. As duas últimas palavras andam juntas, e palavras de até 2 letras seguem com a palavra seguinte. Uma quebra manual pode ser feita com `\n` no roteiro.
- Fontes da marca carregadas.
- Nenhum clipe usado por mais de 5 s.
- Duração total entre 15 e 30 s.

Saída: 1080x1920 a 24 fps, a mesma cadência dos clipes Kling, então cada quadro de clipe vira exatamente um quadro de saída, sem repetição de quadros (o judder do 24 para 30). O vídeo sai em H.264 High, yuv420p, BT.709, CRF 19, preset slow, GOP de 2 s e `+faststart`. Leva uma faixa AAC estéreo silenciosa de 48 kHz, porque o Instagram recusa alguns arquivos sem áudio. Não há música.

Como rodar:

```bash
cd instagram/_studio
node compose-reels-motion.mjs --plano          # só a linha do tempo e a conferência dos textos (rápido)
node compose-reels-motion.mjs r2 --folha       # renderiza o Reel r2 e grava uma folha de contato em %TEMP%/rov-motion-folhas
node compose-reels-motion.mjs r2 --quadros=1,2.25  # só esses instantes em PNG, sem codificar (conferência rápida)
node compose-reels-motion.mjs                  # os 4 Reels (cerca de 2,5 min cada)
bash verificar.sh
```

Os quadros dos clipes, em 1080x1920 lanczos JPEG, ficam em cache em `%TEMP%/rov-motion-quadros/`.

Para fazer um Reel novo:

1. Acrescente um roteiro em `motion/roteiros.mjs`, com `post` igual ao id de um post do tipo reel em `conteudo.mjs`.
2. Rode `--plano` e ajuste o texto até não haver erro.
3. Renderize com `--folha` e confira a folha.

Bibliotecas: nenhuma além das do `package.json`. Não há GSAP nem Remotion, e as curvas de easing estão escritas em `motion/cena.js`.
