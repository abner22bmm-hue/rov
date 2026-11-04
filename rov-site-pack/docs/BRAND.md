# BRAND — ROV

## Essência

- **Visão:** ser a maior empresa de inteligência artificial para pequenas e médias empresas no Brasil.
- **Missão:** trazer para o Brasil o impacto que a inteligência artificial teve no mundo, com a melhor qualidade de serviço possível.
- **Símbolo:** a andorinha com a garganta laranja — o agente que chega primeiro e guia o bando. Ela aparece no hero, atravessa o site inteiro no vídeo de fundo e pousa no rodapé.
- **Promessa central:** responder o cliente antes da concorrência ("Quem lidera, chega primeiro.").

## Cores

Visual **claro e vibrante**: céu azul forte e saturado, nuvens brancas brilhantes, laranja intenso só onde importa.

| Token | Hex | Uso |
| --- | --- | --- |
| `--sky` | `#0099FF` | Cor dominante: céu, fundos de seção azuis, links |
| `--sky-deep` | `#0077D9` | Hover, gradientes, bordas sobre azul |
| `--cloud` | `#FDFDFE` | Fundo claro, texto sobre azul, cards |
| `--orange` | `#FF6A00` | **Acento único**: CTA principal, a palavra de destaque da headline, o pássaro guia, rastro de voo |
| `--orange-hover` | `#E85F00` | Hover do CTA |
| `--ink` | `#0B2540` | Texto sobre fundo claro (contraste AA) |
| `--ink-soft` | `#4A6280` | Texto secundário sobre fundo claro |
| `--glass` | `rgba(253,253,254,0.14)` + `backdrop-filter: blur(18px)` | Cards de vidro sobre o vídeo |
| `--hairline` | `rgba(253,253,254,0.35)` | Linhas finas da grade |

Regras:
- O laranja aparece **no máximo uma vez por tela** além do botão. Se aparecer em tudo, perde a força.
- Texto sobre o vídeo: branco `--cloud` com `text-shadow: 0 1px 24px rgba(0,40,90,.25)` quando o capítulo é azul; `--ink` quando o capítulo é claro. O capítulo informa isso pelo campo `theme` do manifest (ver `MOTION.md`).
- Nada de preto puro e nada de fundo escuro.

## Tipografia (Google Fonts, auto-hospedadas via `@fontsource`)

| Papel | Fonte | Peso | Referência |
| --- | --- | --- | --- |
| "ROV" gigante do hero e do rodapé | **Cormorant Garamond** | 300 (Light) | Serifa fina e alta, translúcida (`referencias/mockups/01-tipografia-serifa-ROV.png`) |
| Headlines | **Plus Jakarta Sans** | 800 | Como "Quem lidera, chega primeiro." no `00-hero-escolhido.png` |
| Texto corrido e UI | **Plus Jakarta Sans** | 400 / 500 / 600 | — |
| Palavra manuscrita animada (efeito 6) | **Allura** | 400 | Uma palavra por seção, no máximo |
| Rótulos de capítulo e números | **JetBrains Mono** | 400 | "CAP. 03 — COMO FUNCIONA" |

Escala (desktop → mobile): ROV gigante `clamp(12rem, 34vw, 34rem)`; H1 `clamp(2.6rem, 6vw, 5.5rem)`; H2 `clamp(2rem, 4vw, 3.75rem)`; corpo `1.0625rem`/`1.6`.

O "ROV" gigante do hero: serifa fina, branco com ~85% de opacidade e leve vidro, com as andorinhas passando **na frente e atrás** das letras (o vídeo/imagem fica entre duas camadas de texto; ver `MOTION.md`, efeito 0).

## Logo

Ainda não existe a versão vetorial final. Use um wordmark provisório "ROV" em Plus Jakarta Sans 300, espaçamento largo (`letter-spacing: .2em`), em `src/components/ui/Logo.astro`, fácil de trocar por SVG depois.

## Tom de voz

- Português do Brasil, direto e próximo. Fala com o dono de negócio, não com programador.
- Frases curtas. Verbos de ação. Sem "soluções disruptivas", "sinergia", "revolucionário".
- Concreto: "responde em segundos", "o número fica no seu CNPJ", "você testa antes de pagar o restante".
- Honesto: nada de números ou depoimentos inventados.
