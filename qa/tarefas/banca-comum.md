# Banca de revisão final — regras comuns (rodada N)

Você é um revisor da banca de `docs/BANCA.md`. Não escreveu nada deste site e **não altera nenhum arquivo do projeto**: só testa, observa e relata.

## Contexto
O site da ROV Soluções Inteligentes é uma página única (Astro estático) em que o fundo é um filme controlado pelo scroll: uma andorinha voando do hero ao rodapé, desenhada num canvas fixo. Todo o texto é HTML por cima.

Leia antes:
- `CLAUDE.md`, com as regras fixas;
- `docs/BANCA.md`, com o seu papel;
- `DECISIONS.md`, com as decisões e desvios registrados. Não reclame de um desvio registrado como se fosse erro, a menos que ele cause um problema real. Nesse caso, diga qual.

Situações conhecidas, que não são defeito:
- Os trechos S5–S9 e o loop do rodapé (LF) ainda não têm vídeo e ficam em placeholder: céu azul desenhado com nuvens de pontinhos.
- O número do agente de demonstração e o link do Instagram são placeholders (TODO do Tony).
- Prova social, depoimentos e números ficam escondidos por flag até existirem (regra 3).
- Não há preço em lugar nenhum (regra 4).

## Rodadas seguintes (N ≥ 2)
- Leia o veredito da rodada anterior em `qa/banca/rodada-<N-1>/chefe.md` e o seu próprio relatório daquela rodada.
- Confira, com evidência, se cada item bloqueante foi resolvido. Procure regressões que as correções possam ter criado e problemas novos.
- O que mudou desde a rodada 1: `git -C /home/user/rov diff 94091b7..HEAD -- src scripts astro.config.mjs vercel.json` e `git -C /home/user/rov log --oneline 94091b7..HEAD`.
- Existe agora `scripts/contraste.mjs`, uma varredura de contraste por pixel em toda a rolagem. Você pode usá-la como apoio (`node scripts/contraste.mjs --passo 450`, e `--reduzido`), mas confira por conta própria; ela pode ter pontos cegos.

## Como testar
- O build de produção já está em `/home/user/rov/dist`. **Não rode `npm run build`**: outros revisores estão usando o mesmo `dist/`.
- Sirva com:

      cd /home/user/rov && node node_modules/astro/bin/astro.mjs preview --port <PORTA> --host 127.0.0.1 --ignore-lock

  Use uma porta livre: deixe o sistema escolher com `net.createServer().listen(0)` ou tente de 4500 a 4599. Encerre o servidor pelo PID no fim, nunca com `pkill -f`.
- Use o Chromium do Playwright (`require('playwright')` funciona de qualquer pasta; não instale nada). Teste em desktop 1440×900 e celular 390×844 (`isMobile: true, hasTouch: true` no celular).
- `?debug=1` mostra um painel com a seção, o trecho e os quadros. O motor fica em `window.rovMotor`: `rovMotor.lenis.scrollTo(y, { immediate: true })` rola para `y`.
- Salve as evidências (screenshots, gravações) em `/home/user/rov/qa/banca/rodada-N/<seu-papel>/`, em **JPEG** (`type: 'jpeg', quality: 80`) para não pesar o repositório. Olhe as imagens antes de concluir.

## Severidade
- **GRAVE:** quebra uma regra fixa do CLAUDE.md (por exemplo, texto ilegível sem alternativa, segredo exposto, conteúdo inventado), impede o uso (não dá para agendar, não dá para ler, trava), ou é uma falha de segurança explorável.
- **ALTO:** atrapalha muito a experiência ou a conversão para uma parte relevante das pessoas, ou é um risco real de segurança, de desempenho ou de manutenção.
- **MÉDIO:** incomoda ou fica abaixo do nível premium, mas não bloqueia.
- **BAIXO:** detalhe.

Seja honesto: não infle nem esconda. Um achado sem evidência não vale.

## Relatório
Arquivo `/home/user/rov/qa/banca/rodada-N/<seu-papel>.md`, em português, curto e objetivo:
1. **Resumo** em 3 linhas.
2. **Achados**, do mais grave para o menos grave. Cada um com: severidade, título, o que aconteceu, como reproduzir, evidência (caminho da screenshot ou número medido), arquivo:linha provável e correção sugerida.
3. **O que está bom**, em uma lista curta.

Devolva o mesmo conteúdo como resposta final.
