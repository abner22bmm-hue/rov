# REVISÃO 3: conferência das rodadas 2 e 3 (ROV)

Revisor: REVISOR independente. Não construiu nada e não fez as revisões anteriores. Data: 2026-10-24. Escopo: `git diff 1535118..81ea735`, com as correções do site (incluindo `src/middleware.ts`, a validação em `src/lib/legal.ts` e `src/lib/site.ts`, o layout das políticas e `scripts/check-overflow.mjs`), a rodada 2 do jurídico e o redesenho do Instagram. Só este arquivo foi escrito. Nada foi editado nem commitado, e a árvore continua limpa (`git status` vazio).

**Resultado:** os achados N1 a N9 e as decisões D10 a D12 estão resolvidos e batem entre site, políticas, `juridico/` e Instagram. Os 23 itens do DESIGN-QA foram corrigidos; os 2 recusados parcialmente têm justificativa. Não achei regressão de conteúdo: o texto visível das 16 páginas, comparado com o build de `1535118`, só mudou onde as correções pediam. **Achados novos:** crítico 0 · alto 0 · médio 0 · baixo 3 · detalhe 1.

## 1. Achados novos (por severidade)

| # | Sev. | Arquivo:linha | Problema | Correção exata |
|---|---|---|---|---|
| R1 | Baixo (risco AA 1.4.1) | `src/styles/global.css:918-924` | O DESIGN-QA 16(b) pediu para tirar o sublinhado só dos links das listas (`.rodape li a`). A rodada 3 tirou também dos links dentro de `<address>` ("Telefone e WhatsApp (34) 99997-3777" e o e-mail). Nesse bloco, as linhas comuns estão em `--nevoa` (#b3a894) e os links em `--papel` (#f6f1e7), com contraste de **2,09:1** entre eles. Sem sublinhado, o link só se distingue pela cor, abaixo dos 3:1 da técnica G183. | Tirar `.rodape address a` do seletor que zera o sublinhado: na linha 918 deixar só `.rodape li a {` com `text-decoration: none`. Criar uma regra `.rodape address a { display: inline-flex; align-items: center; min-height: 2.75rem; }`, que mantém o sublinhado âmbar herdado de `.noite a`. |
| R2 | Baixo | `src/components/Hero.astro:235-245` (e `:109`) | No celular, o controle compacto fica em `bottom: 0.75rem` do hero. O hero cresce além de `100svh` quando o texto não cabe, e o botão sai da primeira tela. Medido em Chrome headless com o vídeo tocando: em **360x640** o topo fica em 614 e a base em 658 (cortado); em **320x568**, 638 a 682 (invisível); em 375x667, a base fica em 661 (sobram 6 px, e com a barra do navegador num aparelho real deve cortar). De 390x844 para cima e no desktop, o botão aparece inteiro. O 2.2.2 continua atendido, porque o mecanismo existe, mas o vídeo começa a tocar sem controle visível nos celulares Android mais comuns. | Em telas baixas, prender o botão ao topo do hero, abaixo do cabeçalho, onde ele cabe sempre. Dentro de `@media (max-width: 1023.98px)`, acrescentar: `@media (max-height: 43.75rem) { .hero__controle { top: 5.25rem; bottom: auto; } .hero { padding-bottom: clamp(3rem, 2rem + 4vw, 6rem); } }`. Rodar de novo a medição em 320x568, 360x640 e 375x667. |
| R3 | Baixo | `src/lib/legal.ts:80-90` (comentário em `:69-71`) | A defesa em profundidade do N5 só lê `href`/`src` **entre aspas**. Testei numa cópia fora do repositório: HTML cru no markdown passa no build. Os casos foram `<a href=javascript:alert(1)>` (sem aspas) e `<button formaction="javascript:…">`, e os dois saíram iguais no `dist/`. Os tokens não abrem essa porta: o valor é escapado, e `title="{{razaoSocial}}"` com aspas e `onmouseover` saiu inerte. Também `validarConfig` barra os esquemas. Por isso o risco é baixo, mas o comentário promete mais do que o código cumpre ("todo href/src do HTML gerado"). | Nenhuma página em `content/legal/*.md` usa HTML cru (só o comentário RASCUNHO, removido antes). Então o mais simples é escapar o HTML cru no `marked`, em `renderizar` (`:157`): `marked.use({ renderer: { html: ({ text }) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') } })`. Também dá para ampliar o regex de `conferirEsquemas` para `\s(?:href|src|action|formaction|xlink:href|poster|data)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))`. |
| R4 | Detalhe | `STATUS-site.md:143` | A linha diz "lido dos JSON commitados": home com TBT 80 ms às 08:59:39 UTC e agente com TBT 0 ms às 09:00:03. O commit `9c69e1a` sobrescreveu os relatórios. Agora eles marcam home **98/100/100/100**, TBT 50 ms, às 09:05:25, e agente **100/100/100/100**, TBT 20 ms, às 09:05:58. As notas são as mesmas. | Atualizar horários e TBT, ou trocar "lido dos JSON commitados" por "medido no worktree antes do merge". |

## 2. Achados da REVISAO-2 (N1 a N9)

| # | Status | Evidência |
|---|---|---|
| N1 / D10 | **Resolvido** | Contrato `juridico/contrato-modelo-prestacao-servicos.md:119-127`: cl. 7.3 (a) atraso do cliente, (b) análises da Meta (verificação, registro ou migração do número para a API, coexistência, modelos de mensagem, aplicativo), (c) aviso de início e fim de cada pausa; a nota ao advogado foi mantida. Site: FAQ em `src/pages/solucoes/agente-de-ia.astro:77`, com os mesmos exemplos; `fatosNota` em `:67`; Home `index.astro:29`; `/solucoes/` `solucoes/index.astro:24`; `/agentes/` `agentes/[slug].astro:117-118`. PREMISSAS C01, D10 e README item 5 também foram atualizados. |
| N2 / D11 | **Resolvido** | `grep` por "até o aceite", "ao aceite" e "dos acessos ao" em `src/`, `content/`, `juridico/` e Instagram: 0. Todos os rótulos de prazo dizem "até a reunião de resultado e aceite". "60% depois do aceite" e "mensalidade a partir do aceite" continuam, porque falam de pagamento. |
| N3 | **Resolvido** | Os dois marcos aparecem em todos os lugares: política `:15,72,130`, exclusão `:52`, termo 5.1, ROPA O00, mapeamento O00 e item 5, P18, R09 e README itens 8 e linha do termo. Contrato, DPA, bases legais e runbook não citam o prazo (conferido). |
| N4 | **Resolvido** | `notaPrints` (`src/lib/site.ts:50-56`) é usado nas Linhas 2 e 3. O `fatosNota` do combo traz o custo da Meta (`site-e-agente.astro:65`), igual à cl. 8.3. |
| N5 | **Resolvido** (resta R3) | `validarConfig` (`site.ts:11-30`) e a checagem de `siteUrl` em `astro.config.mjs:8-10`. Testado em cópia: `whatsappUrl="javascript:alert(1)"` falha com `[config]`; `[x](java&#x09;script:…)` nas políticas falha com `[legal]`. Os 4 tokens usados em destinos de link (`whatsappUrl`, `siteUrl`, `email`, `emailPrivacidade`) passam pelo regex. |
| N6 / D12 | **Resolvido** | O limite de 8 KB saiu de `src/lib/media.ts:50-59`. `public/media/img/` foi removido; `derivar.mjs` só publica quando existe foto e apaga derivados órfãos. O `dist/` não referencia nenhuma `/media/img/`. `verificar.sh` marca as 7 seções como "pend." e mostra 0 falhas. |
| N7 | **Resolvido** para a rodada 2 (ver R4 para a 3) | Tabela de `STATUS-site.md:22`. |
| N8 | **Resolvido** | `VIDEOS.md:45` diz 31.902 B, igual ao arquivo. |
| N9 | **Resolvido** | `conteudo.mjs:49` e `legendas-e-hashtags.md:98`: "Você valida o agente em um teste guiado e em um piloto, antes do aceite." O slide 3 de P10 foi re-renderizado e conferido na imagem. Não sobra "aprova tudo" nem "antes de ir ao ar" no Instagram. |

## 3. DESIGN-QA (23 itens)

Todos foram aplicados. Conferi no código e, com captura em Chrome headless, os itens 1, 2, 3, 4, 5, 6, 8, 9, 10, 13, 14, 16, 19, 20 e 21.

- 1: `check:overflow` dá 0 em 320 e 375, com e sem menu.
- 2: logo e botão ficam a 16 px do topo nos dois estados; o ícone vira X; o rótulo troca para "Fechar", que é também o nome acessível, com `aria-expanded=true`; Esc fecha e devolve o foco.
- 3: a sequência ficou papel → dia-2 → papel → dia-2 → noite.
- 9: a tabela tem 880 px e o parágrafo 704 px, a 1440.
- 10: o sumário fica fechado a 375 e aberto a 1440.
- 7: o middleware pôs espaço não separável em 81 pares número-unidade e no CEP. Sobraram 0 com espaço comum no texto visível.
- 23: aspas curvas balanceadas nas 5 políticas, 6 pares. "e-mail" ganhou `.sem-quebra`, e a classe existe em `global.css:232`.

Recusas justificadas em `STATUS-site.md` (22e `<em>`, e 7 sem ocorrências no código) são aceitáveis. R1 é efeito colateral do item 16.

## 4. O que foi verificado e como

- **Build e checagens**: `npm run build` terminou com exit 0 (16 páginas). `npm run check:links` verificou 660 links internos, com 0 quebrados (58 externos ignorados). `npm run check:overflow` fez 64 medições em 16 páginas a 320 e 375 px, com 0 casos de rolagem horizontal. `bash instagram/_studio/verificar.sh` (só leitura, com ffprobe) terminou com 0 falhas: 12 posts, Reels de 16,5 s e 0 de 45 imagens do Codex.
- **Sem perda de texto**: extraí `1535118` com `git archive` para o scratchpad, compilei e comparei por palavra o texto visível dos 16 HTML. Para isso, igualei o espaço não separável ao espaço comum e as aspas curvas às retas. Todas as diferenças são intencionais: os textos de D10, D11, N3 e N4, os itens 11, 12, 13 e 22 do DESIGN-QA, o "Conhecer →" e a logo do rodapé no lugar do texto "ROV" (com `alt="ROV"`). Os metadados de SEO (title, description, canonical, OG e Twitter) só mudaram na caixa de "Agente de atendimento" e em "pessoa da equipe".
- **Transformações**: `semQuebra` e `tipografia` só trocam espaço por espaço não separável, aspas retas por curvas e acrescentam `<span class="sem-quebra">`. Não há `>` dentro de atributos nem `<` dentro de `<script>` no `dist/`, então a separação entre tag e texto não sai do lugar. Ressalva para o futuro: um script inline com `<` faria o middleware pular o espaço não separável no resto da página, sem perder texto. Os ids e âncoras dos títulos são calculados antes da tipografia (`check:links` confirma), e o sumário agora decodifica as entidades antes do escape do Astro.
- **Políticas no `dist/`**: as 5 políticas e `/legal/` têm exatamente 1 comentário, o `<!-- RASCUNHO, revisar com advogado -->`. Nas outras 10 páginas há 0. Não sobra token `{{…}}` nem `[revisar`, `[confirmar` ou `[conferir`. Os 12 arquivos de `juridico/` começam com o marcador RASCUNHO. Não há "R$" no `dist/` nem no Instagram.
- **SEO e acessibilidade no HTML**: JSON-LD válido nas 16 páginas, 1 `h1` por página, sem salto de nível de título, sem id duplicado e nenhuma `<img>` sem alt. A seta de `.link-seta` usa `content: '→' / ''`, e "Conhecer →" tem `aria-hidden`. O botão "Ligar" leva " para (34) 99997-3777" oculto, e `.visualmente-oculto` existe.
- **Controle do vídeo** (Chrome headless, perfil temporário, vídeo tocando): 44x44 abaixo de 1024 px e pílula com texto a 1024 e 1440. Não se sobrepõe aos botões de 320 a 1440. Na árvore de acessibilidade o nome é "Pausar vídeo"; depois do clique vira "Reproduzir vídeo" e o hero volta ao poster. O foco é um contorno âmbar sólido de 3 px (`.noite`), e o raio de 999px se mantém. A posição nas telas baixas está em R2.
- **Contraste dos novos textos**: "Conhecer →" (`--ambar-escuro` sobre papel) tem 5,13:1, e 4,73:1 sobre papel-2. O lead `.suave` da implantação, agora sobre dia-2, tem cerca de 6,3:1.
- **Textos**: as cópias novas batem com o contrato (cl. 7.3 e 8.3) e com PREMISSAS. Não há preço nem cliente, número ou resultado inventado. A capa do P04 passou de "Quatro coisas" para "Três coisas", que bate com os 3 itens do carrossel; antes estava errada. Abri `grade-preview.png`: 4 layouts alternados (blocos, citação, número, lista) e os Reels com foto, sem repetir a composição antiga.
- **Jurídico**: li o diff inteiro da rodada 2 (contrato 7.3, PREMISSAS, README, mapeamento, ROPA e termo). As remissões continuam válidas: 7.5, 8.4, 14.4(c) e Anexo II.

## 5. Não verificado

- O Lighthouse não foi rodado de novo; li os JSON commitados. Não testei com leitor de tela real nem em celular físico, e a barra do navegador num aparelho real deixa R2 um pouco pior que o medido.
- As fotos reais das seções e do Instagram ainda não existem, então a troca para foto nos layouts de P01, P03, P07 e P09 não foi testada.
