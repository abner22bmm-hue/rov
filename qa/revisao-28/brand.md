# Revisão 28 — Visual contra a BRAND e o mockup (revisor independente)

Build servido com `astro preview` (porta 4412). Screenshots em `qa/revisao-28/brand/`: `d-00..d-36.png` (1440x900), `m-00..m-42.png` (390x844), mais folhas de contato `sheet-d-*.png` e `sheet-m-*.png`. Nenhum arquivo do projeto foi editado.

> Nota do orquestrador: para não pesar o repositório, as screenshots que não tinham entrado no commit anterior (`m-25` a `m-42`, folhas `sheet-*`) foram convertidas para `.jpg` (mesmo nome).

## Resumo geral
Ponto forte: a marca está presente (azul vivo, Plus Jakarta 800, serifa fina no ROV, mono nos rótulos, Allura em "medida"/"perguntar"; nenhuma ocorrência de Fraunces, Instrument Sans, âmbar ou preto puro no código ou no build). Pontos fracos: o hero sai mais escuro e mais denso que o mockup, o ROV gigante colide com a headline, e do capítulo 3 ao rodapé o site vira um gradiente azul chapado com cards de vidro azul-marinho, muitas telas quase vazias e laranja em quase toda tela. "Premium claro e vibrante" só no trecho de céu e nuvens.

## GRAVE
(nenhum que quebre a marca de forma irreversível; os ALTOs abaixo são os que eu corrigiria antes de publicar)

## ALTO
1. **Hero: headline e eyebrow colidem com o ROV gigante** (`d-00.png`, `m-00.png`). "Quem lidera," fica sobreposta à perna do R e ao bojo do O, e "+ Agentes de IA no WhatsApp" corre por cima do R, ficando ilegível. No mockup `00` o ROV ocupa a metade de cima e a headline fica abaixo, sobre as nuvens. Sugestão: subir o ROV (ou reduzir a altura dele) e ancorar o bloco de texto mais baixo; garantir que o topo da headline não passe da base das letras. Arquivos: `src/components/sections/Hero.astro` (padding/`min-height` do `.secao__conteudo`) e `src/styles/efeitos.css` (posição do ROV, efeito 0).
2. **Hero e céu do cap. 1 mais escuros que o "claro e vibrante"** (`d-00.png`, `d-07.png`). O topo do hero é um azul-petróleo (~#0A6FB5) com sombra grande de vinheta, e o céu do mockup é #0099FF a azul-claro com nuvens. Os blobs escuros atrás do header ("manchas" azul-escuras em volta de Soluções, ROV, Perguntas) aparecem em todas as telas e parecem sujeira. Sugestão: tirar o halo escuro atrás dos itens do header (usar só o fundo de vidro claro) e clarear o gradiente/overlay do hero em `Hero.astro` e `Header.astro`.
3. **Laranja acima do limite em quase todas as telas.** O header tem sempre a pílula "Falar com a ROV" (texto laranja sobre branco no desktop, preenchida de laranja nos temas claros e no mobile) e o rail de capítulos tem um traço laranja ativo. Contagem por tela (além do botão do corpo):
   - Hero (`d-00`): destaque "primeiro." + botão "Agendar diagnóstico" + pílula do header + traço do rail = 4.
   - Problema (`d-07`): "Ninguém respondeu." + pílula + rail = 3.
   - A ROV faz (`d-10`): "Em segundos." + pílula + rail = 3.
   - Como funciona (`d-17`): "medida" (script laranja) + pílula + rail = 3.
   - Soluções (`d-21`, `d-22`): selo "Mais completo" (preenchido) + botão "Agendar diagnóstico" + pílula + rail = 4.
   - Por que (`d-24`): destaque "e só depois paga o restante." (a frase inteira em laranja) + pílula + rail = 3.
   - Prova (`d-26`): "Teste." + botão "Falar com nosso agente agora" + pílula + rail = 4.
   - Pra quem (`d-29`), Perguntas (`d-30`/`d-31`): destaque + pílula + rail = 3.
   - Contato (`d-35`): botão do formulário + pílula + rail = 3.
   - Mobile (`m-*`): pílula preenchida de laranja no header em todas as telas + destaque + botões = 3 a 4.
   Passam de "uma vez além do botão" todas as telas com título, ou seja, praticamente o site inteiro. Sugestão: pílula do header em branco/borda (ou vidro) fora do hero e sem laranja no texto; rail ativo em branco; selo "Mais completo" em branco/azul-profundo; o destaque da frase de "Por que" só na última palavra ("restante."), não na frase de ~35 caracteres. Arquivos: `src/components/ui/Header.astro`, `ChapterNav.astro`, `Titulo.astro`, `Solucoes.astro`, `copy.ts` (campo do destaque).
4. **Do cap. 3 ao rodapé o site vira azul chapado, com muitas telas vazias** (`d-18` a `d-34`: 12 de 37 telas só com gradiente e fio de hairline; `m-22`, `m-33`, `m-34`, `m-38`). Perde-se o céu, as nuvens e a andorinha que a BRAND promete ("atravessa o site inteiro"). O gradiente passa por azul-petróleo (~#0066C0) e os cards viram azul-marinho (rgba ~6,36,72), que é o oposto de "nuvens brancas brilhantes". Sugestão: manter nuvens/pássaro (ou ao menos textura de céu) nas telas de Soluções, Por que, Prova e Contato; encurtar os respiros (`.secao--respiro` em `Secao.astro`/`base.css`); para as seções azuis, usar `--glass-card` com mais branco ou card branco leitoso com texto `--ink` em vez de marinho. Esta parte depende dos quadros de S5 a S9 e LF, hoje em placeholder.

## MÉDIO
5. **Cards de vidro azul-marinho "escurecem" demais** (`d-08`, `d-12`, `d-21`, `d-26`, `d-35`). A decisão do vidro está registrada e garante contraste, mas o resultado é um bloco opaco de #0A4F94 a #063A75 sobre o azul vibrante. Há uma versão intermediária possível: `--glass-card` ~ rgba(8,60,120,.55) com borda de 1px branca 35%, ou alternar com card branco leitoso. Arquivo: `src/styles/tokens.css` (`--glass-card`), `CardVidro.astro`.
6. **Quadros do vídeo com banding/posterização visível** (`d-01` a `d-06`, `d-13` a `d-16`, `m-05`, `m-12`). O céu aparece em faixas e as nuvens em manchas chapadas, como se a paleta estivesse reduzida. É a diferença mais visível entre o mockup (céu liso, nuvens macias) e o site. Sugestão: revisar a compressão dos quadros (`scripts/extract-frames.mjs`: qualidade WebP/AVIF, sem redução de paleta) e comparar com um quadro original; se for só mais qualidade, aceitar ~60 KB por quadro.
7. **Dica de rolagem "ROLE PARA VER COMO" é uma pílula marinho opaca sobre as nuvens** (`d-00`, `d-01`, `m-00`), e o texto parece cortado (a frase "role para ver como…" termina sem objeto; vem da SPEC, `copy.ts` linha 29, `indicadorScroll`). Sugestão: texto "role para ver como funciona" (ou "role para ver"), e pílula de vidro claro com texto `--ink`. Arquivo: `Hero.astro` (`.hero__scroll`), copy da SPEC se o Tony autorizar.
8. **Rodapé: texto legal sobre o padrão de pontos ilegível** (`d-36`, `m-42`). A linha "ROV SOLUÇÕES EM SERVIÇOS LTDA · CNPJ …" cruza os pontos brancos do halftone e o link de e-mail também. Sugestão: mover o halftone para baixo da linha legal ou reduzir a opacidade dos pontos atrás do texto (`Rodape.astro`). O ROV do rodapé em si está bonito (Cormorant 300, translúcido), mas é azul-claro chapado, sem as andorinhas pousadas.
9. **Hero mobile: ROV pequeno** (`m-00`). O tamanho cai para ~25% da largura da tela quando a BRAND pede `clamp(12rem, ...)` (192 px, ~ metade da largura do viewport). Falta o efeito "gigante" no celular e a andorinha não passa por trás do ROV (sem a camada de trás/na frente). Arquivo: `src/styles/tokens.css` (`--fs-rov`) e `efeitos.css`.
10. **Header sobre céu claro**: no mobile o wordmark "ROV" e o botão ficam sobre faixa clara translúcida com manchas azuis (`m-01` a `m-05`), e no desktop o header fica azul translúcido sem contraste uniforme (`d-02` a `d-05`: "Soluções" e "Como funciona" quase invisíveis sobre as nuvens). Sugestão: fundo de vidro uniforme e ink para os links quando o tema do capítulo é claro. `Header.astro`.

## BAIXO
11. **Destaque em "caixa branca"** (decisão registrada): funciona no azul, mas no hero a caixa branca de "primeiro." é bem mais pesada que o laranja solto do mockup. Aceito pela decisão; vale testar só no hero o laranja solto sobre a nuvem branca, onde o contraste existe (a base do hero é clara).
12. **Linhas verticais (hairlines)** atravessam todas as telas, inclusive sobre o hero e os cards (`d-00`). Combinam com a grade da BRAND, mas somadas ao rail, ao halftone e ao croqui deixam o hero mais técnico/ruidoso que o mockup. Reduzir a opacidade no hero.
13. **Wordmark do header** ("ROV" Plus Jakarta 300, `letter-spacing` largo): correto e conforme BRAND. Tamanho pequeno demais no desktop (~24 px de altura de letra); o mockup usa uma serifa fina um pouco maior. Opcional: aumentar 15%.
14. **Cases ausente no menu**: o mockup tem "Cases"; o site tem "Perguntas". Provável decisão de copy, só para constar.
15. **Rótulos mono** ("CAP. 01 — O PROBLEMA", "LINHA 1", "PARA:") em JetBrains Mono 400, corretos, mas minúsculos (~11 px) sobre o azul médio; contraste justo. Subir para 12 px e opacidade 100%.

## Conferências sem divergência
- **Tipografia:** Cormorant 300 no ROV do hero e do rodapé; Plus Jakarta 800 nos títulos; 400/500/600 no corpo; Allura só em "medida" (cap. 3) e "perguntar" (cap. 7); JetBrains Mono nos rótulos de capítulo e números. As escalas `--fs-rov/h1/h2` estão como na BRAND. O H1 do hero (~84 px no desktop) tem a hierarquia correta, mas é menor que o do mockup.
- **Logo:** wordmark provisório correto (Plus Jakarta 300, espaçamento largo, em `Logo.astro`).
- **Site antigo:** `grep` no `src` e no CSS do `dist` não encontra Fraunces, Instrument Sans, âmbar, `#000`, `black` ou `rgba(0,0,0`. Fontes empacotadas: só allura, cormorant, jetbrains-mono e plus-jakarta-sans.
- **Tom de voz:** texto direto, verbos de ação, sem jargão de "sinergia/revolucionário". Pequenos termos técnicos vindos da SPEC (não alterei o julgamento): "lead esfria", "chatbot de menu", "Pós-venda", "CNPJ", "Piloto", "Aceite". Para o público (dono de negócio), "lead" e "piloto" podem pedir uma troca ("cliente em potencial", "teste real") — decisão do Tony, pois está no copy da SPEC. Fora da SPEC, só "role para ver como" (item 7) soa incompleto.

## Comparação com o mockup `00-hero-escolhido.png`
- **Mais forte que o mockup:** a andorinha em vídeo real (movimento, mergulho nas nuvens), a hierarquia headline/subtítulo/CTAs, o ROV em serifa fina (mais elegante que o sans pesado do mockup 00, e alinhado ao mockup 01).
- **Mais fraco:** céu escuro e com banding em vez de azul vivo uniforme; ROV pequeno e translúcido demais em relação à tela, sem as andorinhas passando entre as letras (aparecem à direita do V); headline sobreposta às letras; hero com mais elementos (eyebrow, rail, hairlines, dica de rolagem, CTA secundário) que o mockup limpo, então perde a calma.

## Impressão geral
O site tem boa estrutura, tipografia correta e identidade reconhecível, mas ainda não parece premium "claro e vibrante" como um todo: o primeiro terço (céu, nuvens, andorinha) chega perto, e o resto vira azul chapado com blocos marinho e laranja repetido no header, no rail e nos destaques. Para chegar lá: limpar o hero (item 1 e 2), tirar o laranja de header/rail (item 3), clarear o vidro (5) e dar céu/nuvens às seções finais (4, que depende dos quadros S5 a LF).
