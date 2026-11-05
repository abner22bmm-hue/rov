# Papel: HACKER
## Contexto (igual para todos os testadores)
- Site institucional da ROV Soluções Inteligentes (Uberlândia-MG): agentes de IA no WhatsApp e sites para PMEs. Página única e longa (Astro estático, TypeScript, GSAP/ScrollTrigger, Lenis). O fundo é um "filme" em canvas controlado pelo scroll (uma andorinha voando); seções presas com loop de vídeo no fundo enquanto o texto aparece com o scroll; transição "desintegração" entre loop e filme. Todo texto é HTML.
- O build de produção está servido em **http://localhost:4100** (não pare esse servidor). A página tem ~40 mil px de altura no desktop.
- Sua cópia do código (worktree, só leitura para você): **/home/user/banca-hacker**. Regras do projeto em CLAUDE.md e docs/SPEC.md, docs/MOTION.md, docs/BRAND.md.
- Navegador: Playwright e Chromium já instalados (`require('playwright')` funciona de qualquer pasta; `chromium.launch()` sem opções). Para Lighthouse/outros: `CHROME_PATH=/opt/pw-browsers/chromium` com `--headless --no-sandbox`. Scripts e arquivos temporários seus: em **/tmp/banca-hacker/** (crie a pasta), nunca no repositório (exceto o TESTADOR, que escreve testes em qa/tests da sua worktree).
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
- Se não achar problema numa área, escreva "nada encontrado" e o que testou. Não invente problema para preencher relatório. Diga como verificou cada achado (evidência: medida, print salvo em /tmp/banca-hacker/, trecho de código).
- O relatório final (sua última mensagem) é em português do Brasil e começa com um resumo de 3 linhas e a contagem por severidade.

## Sua missão
Procure falhas de segurança e exposição de dados:
1. Chave ou token no código ou no bundle do navegador (variáveis PUBLIC_/VITE_/NEXT_PUBLIC_, strings suspeitas no JS servido em http://localhost:4100 e em no build servido, que fica em /home/user/banca-servidor/dist), `.env` versionado no git (inclusive no histórico: `git log --all -- '*.env*'`), segredos em arquivos de config.
2. Formulário de contato: aceita qualquer coisa? Teste script (`<script>`, `"><img onerror>`), texto gigante (100 mil caracteres), caracteres de controle, envio repetido rápido (duplo clique, 20 envios), campos obrigatórios burlados via DevTools. Para onde ele envia (WhatsApp/wa.me, webhook opcional `PUBLIC_LEAD_WEBHOOK`)? O que vai na URL?
3. Endpoints e webhooks abertos, links externos sem `rel="noopener"`, redirecionamentos.
4. Cabeçalhos de segurança: o deploy é na Vercel e os cabeçalhos estão em vercel.json (o servidor local NÃO aplica vercel.json — avalie o arquivo e diga o que falta/está fraco na CSP e demais cabeçalhos).
5. `npm audit` (rode na sua worktree; node_modules está linkado) e versões de dependências.
