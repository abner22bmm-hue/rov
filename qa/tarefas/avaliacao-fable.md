# Item 30 — Avaliação final do site da ROV (avaliador independente)

Você é um avaliador independente. Não escreveu nada deste site e **não altera nenhum arquivo do projeto**: só mede, observa e recomenda. Escreva apenas dentro de `/home/user/rov/qa/avaliacao-fable/`.

## Contexto
O site da ROV Soluções Inteligentes é uma página única (Astro estático) em que o fundo é um filme controlado pelo scroll: uma andorinha que voa do hero até o rodapé, desenhada num canvas fixo, com loops de vídeo no hero (L0) e na seção 2 (L2). Todo o texto é HTML por cima.

Leia:
- `CLAUDE.md`;
- `docs/BRAND.md`;
- `docs/MOTION.md`, sobretudo o orçamento de desempenho e as transições;
- `DECISIONS.md`, com os desvios registrados;
- o veredito da banca em `qa/banca/rodada-2/chefe.md`.

Situações conhecidas:
- Os trechos S5–S9 e o loop do rodapé (LF) ainda não têm vídeo e ficam em placeholder: céu azul desenhado com nuvens de pontinhos.
- O número do agente de demonstração e o Instagram são placeholders.
- Não há preço (regra 4).

## Como testar
- O build de produção está em `/home/user/rov/dist`. **Não rode `npm run build`.**
- Sirva com:

      cd /home/user/rov && node node_modules/astro/bin/astro.mjs preview --port <livre> --host 127.0.0.1 --ignore-lock

  Encerre o servidor pelo PID no fim, nunca com `pkill -f`.
- Use o Chromium do Playwright (`require('playwright')`; não instale nada; o binário está em `/opt/pw-browsers`). Teste em desktop 1440×900 e em celular 390×844 (`isMobile`, `hasTouch`).
- No celular, simule rede 4G lenta e CPU 4× mais lenta via CDP: `Network.emulateNetworkConditions` e `Emulation.setCPUThrottlingRate`.
- `?debug=1` mostra um painel com a seção, o trecho, os quadros e o custo de desenho. O motor fica em `window.rovMotor`. As medições `performance.measure('rov:desenho')` aparecem com `?debug=1`.
- Lighthouse: `npx lighthouse` com `--chrome-path` apontando para o Chromium do Playwright e `--chrome-flags="--headless --no-sandbox"`. Rode 3 vezes no mobile e informe a mediana. A máquina agora está ociosa; antes estava dividida com outros revisores.
- `scripts/contraste.mjs` existe como apoio (varredura de contraste); `scripts/qa.mjs` tira screenshots por seção.

## O que medir, sempre com números
1. **Peso:**
   - primeira carga (bytes até `load` + 2 s, sem interação);
   - quadros por trecho (desktop e mobile);
   - JS, CSS e fontes;
   - vídeos de loop;
   - os 10 maiores arquivos de `dist/`.
2. **Carregamento:**
   - Lighthouse mobile e desktop: Performance, LCP, CLS e TBT;
   - tempo até o hero aparecer;
   - tempo até o primeiro scroll responder.
3. **Suavidade:** rolagem de ponta a ponta gravando o desempenho:
   - tempo de quadro do canvas;
   - quadros acima de 16 ms;
   - tarefas longas;
   - quadros "pulados" nas zonas de viagem (o índice desenhado comparado ao pedido);
   - memória ao longo do scroll: o cache de trechos funciona?
4. **Transições:** hero → S1, entrada e saída do L2, S9 → rodapé, descendo e subindo. Há pulo de imagem?
5. **Beleza das animações:** grave um vídeo da rolagem completa em desktop e celular (`recordVideo` do Playwright) e avalie:
   - ritmo;
   - timing das entradas de texto em relação ao vídeo (cues);
   - exagero ou falta de movimento;
   - legibilidade;
   - coerência com BRAND e MOTION;
   - se o site chega ao nível premium.

   Extraia quadros-chave como folha de contato em JPEG.
6. **Celular:** recorte do vídeo, tamanho do texto, toque, menu, aquecimento ou travamento em uso prolongado (por exemplo, 5 rolagens completas seguidas medindo o tempo de quadro na 1ª e na 5ª).

## Entregáveis
- `qa/avaliacao-fable/RELATORIO.md`, em português:
  1. resumo;
  2. tabelas com todas as medições;
  3. **lista de melhorias ordenada por impacto**. Cada item com: problema, evidência (número, screenshot ou trecho do vídeo, com caminho), sugestão concreta, arquivos envolvidos, impacto esperado, esforço (baixo/médio/alto) e **tipo**: DESEMPENHO, que não muda nada visível, ou VISUAL/ANIMAÇÃO/RITMO/COR/TEXTO.
- **Gravações e screenshots** em `qa/avaliacao-fable/`. Para não pesar o repositório:
  - screenshots e folhas de contato em JPEG (qualidade 80);
  - vídeos em WebM com no máximo ~8 MB no total. Se ficarem maiores, guarde só as folhas de contato e trechos curtos.

Devolva como resposta final o resumo, as tabelas e a lista de melhorias, com o tipo e o esforço de cada uma.
