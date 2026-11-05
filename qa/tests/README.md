# Testes do build ROV

Requer Node e `require('playwright')` disponível com Chromium instalado. O build deve estar servido em `http://localhost:4100`; estes testes não iniciam, encerram ou alteram o servidor.

```sh
node qa/tests/run.mjs
```

Para executar separadamente:

```sh
node qa/tests/links-seo.mjs
node qa/tests/formulario.mjs
node qa/tests/responsivo-acessibilidade.mjs
node qa/tests/regressao-rodada2.mjs
node qa/tests/regressao-rodada3.mjs
node qa/tests/zonas-texto.mjs
```

`BASE_URL` muda o endereço; `QA_OUT` muda o diretório de relatórios JSON e screenshots (padrão `/tmp/banca-testador/novos`). Saída 1 indica falha, e cada suíte continua após uma asserção falhar. Execução completa leva alguns minutos.

Na suíte responsiva, `QA_WIDTHS=1440`, `QA_MOTION=no-preference` e `QA_SECTIONS=modulos` permitem repetir apenas as combinações/seções desejadas (verificações gerais continuam). Use outro `QA_OUT` para preservar a evidência da execução completa.

- `links-seo.mjs`: percorre os href das páginas internas, confere recursos e âncoras, valida apenas o formato dos externos; title, description, OG, canonical, lang, h1 e conteúdo sem JavaScript; robots e sitemap declarado, incluindo o índice padrão do Astro. `/sitemap.xml` é consultado e seu status registrado, mas um índice válido declarado em robots também é aceito.
- `formulario.mjs`: 390/768/1440 px, campos obrigatórios, espaços, telefone inválido, máscara com DDI, foco nos erros, URL e mensagem exata segundo SPEC, destino igual à configuração, reset e sucesso no desktop, alternativa sem JavaScript. Usa movimento reduzido para isolar a lógica do formulário; o layout com movimento normal também é exercitado na outra suíte.
- `responsivo-acessibilidade.mjs`: 390/768/1440 px, movimento normal e reduzido, todas as seções e privacidade; largura do documento, limites dos textos/controles, cortes por ancestrais, sobreposição entre blocos visíveis; screenshots para revisão humana; labels, alt, referências ARIA, nomes básicos, IDs, foco via Tab, menu e FAQ por teclado.
- `regressao-rodada2.mjs` (novo na rodada 2): B1 mede o contraste das linhas do título, subtítulo e botão secundário do hero, em 12 amostras do loop e 2 do pôster; B2 abre sete âncoras em contextos novos e exige conteúdo opaco no destino; B3 ativa movimento reduzido em y=1300/6000/12000 e exige hero e conteúdo restaurados, sem cenas presas ou palavras divididas. Tudo em 390/768/1440 px. `QA_REGRESSIONS=B1,B3`, `QA_WIDTHS=390` e `QA_CONTRAST_SAMPLES=12` filtram a execução. Mede percentis 5/95 do fundo sem texto, com tarja, véu e botão preservados; salva medidas e screenshots. É amostragem, não garantia de todos os frames. O botão principal é acompanhado pelos testes de contraste existentes (M17 já conhecido).
- `regressao-rodada3.mjs` (novo na rodada 3): B4 verifica a navegação por âncoras do menu (desktop 1440 px) e gaveta mobile (390 e 768 px) para as seções principais (`#solucoes`, `#como-funciona`, `#perguntas`, `#contato`), exigindo fechamento da gaveta e revelação com conteúdo opaco (≥0.95); valida o pouso direto em platôs móveis `.cena--mobile-topo` (`/#problema` e `/#a-rov`) e pouso final reconstruído em desktop (`/#pra-quem` > y=42000) com verificação de estabilidade (sem salto/oscilação após pouso).

As requisições externas do navegador são interceptadas. Nenhum contato é enviado ao WhatsApp ou webhook. Os testes do formulário usam dados sintéticos. Não exercitam um webhook real, leitor de tela ou todos os quadros do filme. A geometria é uma triagem e as screenshots precisam ser inspecionadas; contraste sobre vídeo deve ser medido separadamente. Asserções de foco verificam estilo e posição, sem garantir contraste do anel.

Testes já existentes, com saída fora do repositório:

```sh
TMPDIR=/tmp/banca-testador npm run test:pipeline
node scripts/qa.mjs --no-serve --url http://localhost:4100 --out /tmp/banca-testador/existente
node scripts/contraste.mjs --url http://localhost:4100 --ys 0,300,900 --out /tmp/banca-testador/contraste
```

## v11, fase 2 (texto sobre as zonas de viagem)

`run.mjs` agora inclui `zonas-texto.mjs`. Para o v11 sirva o build com `python3 -m http.server 43xx -d dist` (nunca a porta 4100) e passe `BASE_URL=http://127.0.0.1:43xx`.

- `zonas-texto.mjs` (novo; plano 2b "Onde medir" e 2f), em três perfis: desktop 1440x900, celular 390x844 e 390x788 (mesmo resultado nos dois alturas). Os pontos de rolagem vêm do próprio motor (`rovMotor.estado()` varrido de 20 em 20 px e refinado a 1 px), não do DOM.
  - `alturas`: `.zona--trecho` existe (>= 7), tem as 9 `[data-section]` dentro, nunca está em `aria-hidden` e `offsetHeight >= --altura-min` em vh.
  - `faixas`: em cada faixa de transição (hero-saída `saida-L0`, hero-chegada `chegada-L2`, S3-saída `saida-L2`) nenhum nó de texto de `main` com opacidade efetiva > 0,05 na tela; t de 0,35 a 0,95 na hero-saída e de 0,05 a 0,95 nas outras, passo 0,1. Reprova se alguma das 3 faixas não existir (evita passe vazio).
  - `cues` (só desktop): nos 3 cues do S4 o topo do card k fica entre 0,35 e 0,65 da altura da tela, a posição do card dentro da zona bate com a fração do cue (+-0,01) e o card já está opaco.
  - `s5`: no trecho S5 em 30% (placeholder) o canvas é praticamente igual ao de 60% (diferença média < 25/255 numa grade 24x14; `QA_S5_LIMITE` muda o limite, calibrado só em F0, onde dá 29-31), isto é, só degradê e nuvens, sem quadro do S4 por cima; `progresso exibido > 0,2`. Se um `S5.mp4` existir, vira "não se aplica".
  - `ancoras`: `#a-rov #modulos #como-funciona #solucoes #por-que #pra-quem #perguntas #contato`, direto na URL (contexto novo) e via `irPara`: `estado().transicao` indefinido, título (`h2`) com opacidade >= 0,95 e `top >= altura do cabeçalho`, nada oculto e sem rolagem horizontal.
  - `QA_PERFIS=desktop`, `QA_GRUPOS=faixas,cues` filtram. `QA_CSS='...'` injeta CSS (prova de que o teste reprova): `QA_CSS='.zona--trecho{--recuo-topo:0px!important}'` na fase 2 deixa texto dentro da faixa do S3 e `faixas` precisa falhar; `QA_CSS='main *{opacity:0!important}'` faz `faixas` passar mesmo no build de F0.
- `responsivo-acessibilidade.mjs`: seções dentro de `.zona--trecho` são amostradas no topo, no fim da seção e no fim da zona (os 3 módulos têm de estar visíveis na última amostra). O ramo `.fixa` só serve ao build de F0 (inerte na fase 2). No modo `reduce`: `.zona:not(.zona--trecho)` invisível, `.zona--trecho` colapsada (min-height e padding 0), `.secao` dentro das zonas com >= 100svh e nenhum `style` com `--batida` (só se confere o estilo em linha; se a fase 3b definir `--batida` por CSS, ajustar).
- `regressao-rodada2.mjs`: B1 intacto. `sectionState` agora devolve a transição do motor e o topo do título; B2 exige sem transição e título abaixo do cabeçalho; B3 exige zona do hero oculta e `.zona--trecho` colapsada (vazio no build de F0).
- `desempenho-transicao.mjs`: `QA_ZONAS=N` (padrão 1, comportamento anterior) continua até o fim da N-ésima zona; com `QA_ZONAS=2` mede a saída L2 do S3 (que termina 300 quadros de filme depois da saída) e o JSON ganha `porFaixa` (`saida-L0`, `chegada-L2`, `saida-L2`), `zonasPedidas` e `zonasFeitas`. O limite de amostras é 4000 por zona.

### Reprovações esperadas no build de F0 (fase 2 ainda não existe)

`zonas-texto.mjs`, todos os perfis: `alturas` (não há `.zona--trecho`); `faixas` (o texto do hero ainda aparece em t 0,35 a 0,65 da hero-saída e o conteúdo de "O problema"/"O que a ROV faz" fica sobre a S3-saída); `cues` (cards fora de `.zona--trecho` e ainda transparentes no cue; só desktop); `s5` (o crossfade do último quadro do S4 dura a zona inteira, não 20%); no celular 390 a âncora direta `/#modulos` pousa com o título transparente. As âncoras do desktop e as demais passam. O restante (`links-seo`, `formulario`, B1/B2/B3, responsivo) deve continuar como antes do v11. Na fase 2 tudo acima precisa passar.
