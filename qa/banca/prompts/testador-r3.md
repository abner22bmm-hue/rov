# Papel: TESTADOR
## Contexto (igual para todos os testadores)
- Site institucional da ROV Soluções Inteligentes (Uberlândia-MG): agentes de IA no WhatsApp e sites para PMEs. Página única e longa (Astro estático, TypeScript, GSAP/ScrollTrigger, Lenis). O fundo é um "filme" em canvas controlado pelo scroll (uma andorinha voando); seções presas com loop de vídeo no fundo enquanto o texto aparece com o scroll; transição "desintegração" entre loop e filme. Todo texto é HTML.
- O build de produção está servido em **http://localhost:4100** (não pare esse servidor). A página tem ~40 mil px de altura no desktop.
- Sua cópia do código (worktree, só leitura para você): **/home/user/banca-testador**. Regras do projeto em CLAUDE.md e docs/SPEC.md, docs/MOTION.md, docs/BRAND.md.
- Navegador: Playwright e Chromium já instalados (`require('playwright')` funciona de qualquer pasta; `chromium.launch()` sem opções). Para Lighthouse/outros: `CHROME_PATH=/opt/pw-browsers/chromium` com `--headless --no-sandbox`. Scripts e arquivos temporários seus: em **/tmp/banca-testador/** (crie a pasta), nunca no repositório (exceto o TESTADOR, que escreve testes em qa/tests da sua worktree).
- É INTENCIONAL (não reporte como defeito): não mostrar preço ("definido no diagnóstico"); componentes de prova/depoimentos/cases escondidos por flag até existirem; trechos de vídeo S5–S9 e o loop do rodapé em placeholder (degradê); `prefers-reduced-motion` mostra imagens paradas em vez do filme; números de WhatsApp/CNPJ placeholder marcados com "TODO Tony" em src/config/site.ts.

## Rodada 3 — ÚLTIMA (leia antes de começar)
- Esta é a 3ª e última rodada da banca. Já corrigidos: rodada 1 → B1 (contraste do texto do hero: véu local, tarja
  no "primeiro.", botão secundário com fundo), B2 (abrir por âncora direta pousa no fim da cena presa), B3 (ativar
  "reduzir movimento" no meio da visita não esconde mais o hero); rodada 2 → B4 (âncora direta no celular pousa no
  fim do percurso preso do topo, `.cena--mobile-topo`, e o pouso é refeito depois do layout final — ex. `#pra-quem`
  no desktop). Veja `qa/banca/rodada-1/` e `qa/banca/rodada-2/` (`veredito.md` e `revisao.md`).
- Os itens MÉDIO e BAIXO já conhecidos estão em `qa/banca/melhorias-sugeridas.md` (M1–M20, L1–L9). NÃO os
  repita, a menos que tenha piorado ou que você tenha evidência de que a severidade é maior (diga qual e por quê).
- Confira se B1–B4 seguram (há regressão pronta em `qa/tests/regressao-rodada2.mjs`) e se quebraram algo; depois
  faça o seu teste normal. Seja rigoroso com a severidade: só GRAVE/ALTO bloqueiam, e esta é a última rodada.
- Ambiente desta rodada: você roda no agy (Gemini 3.8 Flash) em sandbox. O build servido em 4100 vem de
  /home/user/banca-servidor (mesmo commit da sua worktree; NÃO o pare, NÃO rode build lá). Comandos com Node/Playwright:
  rode a partir da sua worktree (lá `require('playwright')` resolve) ou use `NODE_PATH=/opt/node-tools/node_modules`.
  Escreva o relatório completo como sua RESPOSTA FINAL (ela é salva como o arquivo do relatório).

## Regras (obrigatórias)
- Você só testa e relata. Não corrige nada, não faz commit, não faz push, não edita arquivos do site.
- Nunca escreva o valor de chave, token ou senha no relatório: só arquivo e linha.
- Cada problema neste formato (uma linha por problema, pode quebrar a descrição em sub-itens):
  `SEVERIDADE (GRAVE / ALTO / MÉDIO / BAIXO) | onde (arquivo:linha, ou URL + seletor + largura de tela) | o que acontece | como reproduzir | correção sugerida`
- Severidade: GRAVE = quebra o site, vaza segredo, impede contato/compra, ou exclui um grupo de usuários; ALTO = atrapalha muito entender, navegar ou confiar, ou risco de segurança real; MÉDIO = incomoda, mas tem contorno; BAIXO = polimento.
- Se não achar problema numa área, escreva "nada encontrado" e o que testou. Não invente problema para preencher relatório. Diga como verificou cada achado (evidência: medida, print salvo em /tmp/banca-testador/, trecho de código).
- O relatório final (sua última mensagem) é em português do Brasil e começa com um resumo de 3 linhas e a contagem por severidade.

## Sua missão
1. Rode os testes que já existem (veja package.json: `npm run test:pipeline`, scripts em scripts/qa*.mjs, e o que houver em qa/) e relate o resultado.
2. A suíte das rodadas anteriores já existe em `qa/tests/` (ver `qa/tests/README.md`): rode `node qa/tests/run.mjs` e relate (a falha conhecida M9, 8 âncoras da privacidade, não conta). Depois escreva só os testes que faltam (no mínimo a regressão de B4: âncoras do menu em 390/768/1440 com o título e o conteúdo principal da seção opacos), SOMENTE dentro de `qa/tests/` da sua worktree (Playwright em Node puro, `.mjs`, rodando contra http://localhost:4100; um README curto dizendo como rodar). Não mexa em nenhum outro arquivo. Cubra pelo menos: links quebrados (todos os href internos/âncoras e externos — externos só checar formato, sem rede), formulário (validação e o destino gerado — URL do WhatsApp com a mensagem certa), responsivo em 390, 768 e 1440 px (sem rolagem horizontal, nada sobreposto/cortado nos pontos principais), SEO básico (title, meta description, Open Graph, canonical, sitemap.xml e robots.txt, h1 único, lang), e acessibilidade básica (labels, alt, foco visível).
3. Lighthouse mobile (e desktop) no build: `CHROME_PATH=/opt/pw-browsers/chromium npx -y lighthouse http://localhost:4100 --chrome-flags="--headless --no-sandbox" --form-factor=mobile --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=/tmp/banca-testador/lh-mobile.json` (e desktop com `--preset=desktop`). Informe os números das 4 categorias e as métricas (LCP, TBT, CLS, FCP, SI) e os principais problemas apontados. Meta do projeto: Performance ≥ 85 no mobile.
4. No relatório, além dos problemas, liste os arquivos de teste que você criou e como rodar.
