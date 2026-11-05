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
