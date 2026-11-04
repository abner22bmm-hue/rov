# STATUS — AGENTE SITE

Branch `agente/site`, worktree `.worktrees/site`, base `ba4085f`. Rodada de correções 1 sobre `main` c26975e, com merge autorizado de `main` 3170630 (correções do JURÍDICO). Situação: **rodada 7 (passe profundo de acessibilidade) concluída** sobre `main` 9ee2b8e, pronto para merge (detalhes na seção "Rodada 7", no fim).

## Entregue
- Astro 7.4.2 estático (`output: 'static'`, `trailingSlash: 'always'`, CSS inline), `@astrojs/sitemap`, fontes auto-hospedadas só no subconjunto latin (Fraunces opsz + Instrument Sans wght, `font-display: swap`, preload da Fraunces) com fallbacks de métricas ajustadas (fontTools, Georgia/Arial) para CLS 0 na troca de fonte.
- Rotas do contrato: `/`, `/sobre/`, `/solucoes/` + `site/`, `agente-de-ia/`, `site-e-agente/`, `/agentes/` + `/agentes/<slug>/` (de `content/agents.json`, esquema no README, validação no build), `/contato/`, `/legal/` + 5 políticas, `404`, `robots.txt`, `site.webmanifest`, `sitemap-index.xml`.
- Legal: lê `content/legal/<slug>.md`, troca `{{chave}}` no corpo e no frontmatter (token desconhecido para o build), descarta h1 repetido do markdown, âncoras em h2/h3, sumário "Nesta página", "Última atualização", e o template emite `<!-- RASCUNHO, revisar com advogado -->` em todas as páginas legais.
- Hero LOOP SERENO: `src/scripts/video-loop.js` = cópia literal do motor da skill (`diff` vazio), integrada por `src/scripts/hero.ts` (fonte anexada após load + ocioso; uma variante por viewport; poster = LCP com preload por media query; botão Pausar/Reproduzir, WCAG 2.2.2; saveData pede gesto; reduced-motion toca, como manda a skill para SERENO). Véu chapado, sem degradê: alpha 0,55 abaixo de 1024 px e 0,64 a partir de 1024 px (medição D9 na rodada 1). O Lighthouse aponta o parágrafo do hero como LCP (o Chrome não conta imagem de viewport inteira); o poster segue com preload e prioridade alta.
- Mídia ausente não quebra nada (`src/lib/media.ts`): ilustrações SVG chapadas da marca no lugar das fotos; OG cai para `default.jpg` ou some; favicon cai para `rov-symbol.svg`; proporção do logo lida do `viewBox`.
- Contato sem formulário e sem armazenamento no navegador (coerente com as políticas do JURÍDICO, que dizem "não há formulários" e "sem cookies"): atalhos por assunto abrem `wa.me` com mensagem pronta; telefone `tel:`, e-mail `mailto:`, endereço com link de mapa.
- SEO: title/description únicos, canonical (omitido no 404, que é `noindex`), OG + Twitter por página, JSON-LD `ProfessionalService` (endereço, telefone, CNPJ do `rov.config.json`) + `Service` nas páginas de solução/agente, `lang="pt-BR"`, `public/_headers` (cache e segurança).
- Scripts: `npm run check:links` (`scripts/check-links.mjs`), `npm run lighthouse` (`scripts/lighthouse.mjs`, Chrome headless com perfil temporário).

## Verificação executada (2026-10-24)
| Cenário | Build | check:links | Lighthouse mobile `/` (Perf/A11y/BP/SEO) | `/solucoes/agente-de-ia/` |
|---|---|---|---|---|
| Worktree, sem mídia (03:54) | 16 páginas, 0 erros | 0 quebrados (493) | 100/100/100/100, LCP 1,5 s | 99/100/100/100, LCP 1,5 s |
| Cópia temporária com mídia provisória (poster 125 KB, vídeo 3,8 MB, fora do repo) | ok | 0 quebrados (617) | 96/100/100/100, LCP 2,3 s | 98/100/100/100 |
| Prévia de integração em cópia temporária: `content/legal` do JURÍDICO (f3f2ccb) + `public/media` da MÍDIA (4abbee9) | ok | 0 quebrados (688) | 98/100/100/100, LCP 1,9 s, CLS 0 | 96/100/100/100, CLS 0 |
| Rodada 1, no worktree, com a mídia real da MÍDIA (posters 23/32 KB, vídeos 470/671 KB) e os textos finais do JURÍDICO (3170630) | 16 páginas, 0 erros | 0 quebrados (643) | 99/100/100/100, LCP 1,8 s, nesta execução; os relatórios commitados depois em `9595951` (rodados no `main`) marcam 98 | 100/100/100/100, LCP 1,6 s, nesta execução; `9595951` marca 99 |
| **Rodada 2, no worktree (`main` 1535118 + correções), relatórios commitados nesta rodada** | 16 páginas, 0 erros | 0 quebrados (680) | **99/100/100/100**, LCP 1,8 s, CLS 0, TBT 50 ms, 605 KiB (fetchTime 08:20:48 UTC) | **100/100/100/100**, LCP 1,6 s, CLS 0, TBT 0 ms, 109 KiB (08:21:12 UTC) |

- Relatórios: `verificacao/lighthouse/*.report.{json,html}` (rodada 2; os anteriores ficam no histórico do git), `verificacao/lighthouse/midia-provisoria/`, `verificacao/lighthouse/integracao-previa/`.
- A11y/SEO/BP do Lighthouse em todas as páginas (sem mídia): 100/100/100; o 404 tem SEO 66 só por ser `noindex` (intencional).
- Teste de estresse: poster de 440 KB de ruído derruba a Home para 84–87 (LCP 4,1 s). Manter o poster 9:16 abaixo de ~130 KB.
- Comportamento do hero (puppeteer + Chrome headless, perfil temporário, mídia provisória): desktop baixa só `hero-16x9.mp4`, mobile só `hero-9x16.mp4`; pausar volta ao poster e reproduzir retoma; saveData não baixa vídeo até o toque e mostra "Reproduzir vídeo"; reduced-motion toca (SERENO).
- Sem overflow horizontal em 320, 375, 390, 768, 1024 e 1440 px (capturas headless).
- `git diff --name-only ba4085f..HEAD`: só caminhos do SITE (`src/`, `scripts/`, `content/agents.json`, `public/_headers`, configs, README, STATUS, `verificacao/`).

## Para o orquestrador
- **Mídia:** o pseudotexto do 9:16 apontado na primeira entrega foi resolvido pela MÍDIA (poster 9:16 refeito; conferido visualmente nesta rodada, sem texto).
- Política de cookies (JURÍDICO) pede confirmação de que não há fontes, vídeos ou scripts de terceiros: confirmado, tudo é servido do próprio domínio; o único link externo além de `wa.me` é "Abrir no mapa" (link, não incorporação).
- Fotos de seção (D12): o site mostra a imagem sempre que o arquivo existe; sem arquivo, a ilustração SVG. Quando as fotos reais chegarem, basta `npm run build`.

## Não verificado
- Celular real e telas de 120 Hz (só emulação headless). Avaliação visual do vídeo pelo agy é da MÍDIA.
- `aprendizados.md` da skill não foi tocado (a pasta da skill é somente leitura para este agente).

## Rodada de correções 1 (REVISAO.md + fix-round1.md)

Commits: `4625f91` (renderizador, segurança, textos), merge `1992d2f` (main 3170630, autorizado pelo orquestrador), `81f2598` (contraste do hero, âncora D3, descrições) e o commit desta atualização.

| Achado | Correção (arquivo) |
|---|---|
| A1 / D1 (21 dias) | "Até 21 dias" passa a contar do recebimento dos materiais e acessos até a reunião de resultado e aceite, com construção, teste e piloto incluídos. Pergunta nova na FAQ: "Quando os 21 dias começam a contar?" (conta Meta Business e número do WhatsApp; atraso da empresa suspende a contagem). Arquivos: `index.astro`, `solucoes/index.astro`, `solucoes/agente-de-ia.astro` (lead, fato, FAQ), `agentes/[slug].astro`. |
| A2 / D2 (piloto e aceite) | O site já descrevia teste guiado, piloto, reunião de resultado, aceite e 60% depois do aceite. Acrescentado "diante dos critérios de aceite combinados no contrato" na etapa final. O lado contratual é do JURÍDICO. |
| A3 / D3 (prints) | Nota na etapa "Diagnóstico com prints" (`Etapas.astro` ganhou `nota` + `notaLink`): termo de confidencialidade antes do envio, esconder nomes e números, evitar dados sensíveis, prints só para o diagnóstico, link para `/legal/politica-de-privacidade/#prints-de-conversas-enviados-para-o-diagnostico` (âncora conferida pelo `check:links`). O prazo de 30 dias fica só na política, para não divergir do texto dela ("30 dias depois da proposta ou do último contato"). |
| A4 / D4 (notas internas) | `legal.ts` remove todo comentário HTML do markdown antes e depois do `marked`; o layout emite só a marca RASCUNHO. `grep -c "<!--"` = 1 em cada uma das 5 políticas e em `/legal/`. Teste em cópia temporária com comentário de linha, inline e multilinha: 0 vazamentos. |
| M1 / D7, M4, M6, A5 / D5, B7, B8, B9 | Arquivos do JURÍDICO, não do SITE. Conferido após o merge: a política usa "Canal de privacidade", e nenhum texto do site fala de guarda de registros. |
| M2 / D6 (8 dias) | "Cerca de 8 dias" contados do recebimento da entrada de 50% e dos materiais (textos, logo, fotos, acessos): etapas "Contrato e entrada" e "Construção", lead, fato e FAQ de `solucoes/site.astro`; `index.astro` e `solucoes/index.astro`. |
| M3 / D9 (contraste do hero) | Véu chapado (sem degradê) 0,64 a partir de 1024 px (era 0,38); 0,55 abaixo (mantido). Medição abaixo. |
| M5 / D8 (tokens) | No corpo, cada caractere de estrutura HTML ou markdown do valor de `{{token}}` vira referência numérica (`escaparValor` em `legal.ts`: & < > aspas, crase, barra invertida, colchetes, parênteses, * _ ~ pipe ! # chaves); no frontmatter o valor entra cru e o Astro escapa ao imprimir. Teste em cópia temporária com `telefone = (34) <img src=x onerror=alert(1)> "q" & 'a'` e `marca = ROV [x](javascript:alert(1)) **b** _i_ <b>`: saída `&lt;img ...&gt;`, nenhum `href="javascript`, nenhum negrito. Com os valores reais, o texto das 5 políticas ficou idêntico ao anterior (comparação normalizada). |
| B1 | JSON-LD com `<`, U+2028 e U+2029 escapados (`Base.astro`). Teste com `</script><script>alert(1)</script>` no `nome` de `agents.json`: 0 ocorrências cruas; sai escapado como `</script>`. |
| B2 | Botão de pausa sem `aria-pressed`; o rótulo visível (Pausar vídeo / Reproduzir vídeo) é o nome acessível (`Hero.astro`, `hero.ts`). |
| B3 | Último item da trilha é `<span aria-current="page">` (`Abertura.astro`, estilo em `global.css`). |
| B4 | Tabelas legais dentro de `<div class="tabela" role="region" tabindex="0" aria-label="Tabela: <título da seção>">`; a tabela voltou a `display: table` (`legal.ts`, `global.css`). |
| B5 | Descrições do SITE entre 110 e 160 caracteres: `/solucoes/agente-de-ia/` 148, `/solucoes/site/` 134, `/legal/` 140, 404 116. As das políticas (JURÍDICO) também estão na faixa depois do merge: 16/16 páginas. |
| B6 | `public/_headers`: `Strict-Transport-Security: max-age=31536000`, `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`. |
| B10 | "Na maioria dos casos, não. ... Conferimos isso no diagnóstico."; a etapa do número cita as condições da Meta. |
| B11 | `fatosNota`: "As mensagens cobradas pela Meta são pagas pela sua empresa direto na conta Meta." |
| B12 | Arquivos da MÍDIA, já integrados em `main`. Do lado do SITE, `media.ts` ignora imagem de seção cuja variante de 800 px tem menos de 8 KB (composição provisória: 1,4 a 2,1 KB; foto real passa disso com folga) e o `Figura` mantém a ilustração SVG. Troca sozinha quando a foto chegar. **Substituído na rodada 2 (D12): o limite saiu.** |

### Contraste do hero (D9), medido
- Método: Chrome headless (puppeteer-core em pasta temporária fora do repo, perfil temporário, `.mp4` bloqueado) mede as caixas de linha (`Range.getClientRects`) do h1, do parágrafo, do botão contorno, do botão de pausa e dos links do cabeçalho sobre o hero, em 35 viewports (320x640 a 3440x1440, inclusive paisagem de celular e alturas reais de navegador como 1366x657 e 1920x970). Python projeta cada caixa no arquivo de origem (object-fit cover + object-position computados) e usa o **envelope**: máximo de cada canal por pixel entre o poster e os 240 frames do vídeo da mesma proporção (cota superior conservadora). Composição em sRGB (véu, depois painel do botão quando existe, depois texto), luminância relativa e razão WCAG. Resultado por viewport: `verificacao/contraste-hero/resultado.json`.
- Antes (véu 0,38 no desktop): falhava em todos os 23 viewports a partir de 1024 px (h1 até 2,88:1; parágrafo até 2,96:1; botão contorno até 3,09:1; menu 2,23:1 em ultralarga). Alpha mínima medida: 0,50 abaixo de 1024 px; 0,55 a partir de 1024 px em proporções comuns; 0,61 em ultralarga (menu sobre as luzes da vitrine).
- Depois (0,55 abaixo de 1024 px; 0,64 a partir de 1024 px), pior caso entre os 35 viewports: **parágrafo 5,30:1** (mínimo 4,5; pior fundo bruto 236,187,142), **h1 3,61:1** (texto grande, mínimo 3; pior fundo bruto 255,255,255 no celular), **botão contorno 5,60:1**, **links do cabeçalho 5,00:1** (pior fundo 255,251,237 em 2560x1080), **botão de pausa 15,5:1**, CTA âmbar do cabeçalho 7,25:1 (fundo opaco). 35 de 35 aprovados.
- O Lighthouse aponta como LCP o parágrafo do hero, não o poster: o Chrome não conta como candidata a imagem que ocupa a viewport inteira. O poster continua com preload, `fetchpriority="high"` e `loading="eager"`; LCP 1,8 s.

### Verificação da rodada 1 (executada)
- `npm run build`: 16 páginas, 0 erros, 0 avisos. `npm run check:links`: 643 links internos, 0 quebrados (58 externos ignorados).
- Lighthouse mobile 13.5.0 (headless, perfil temporário) com a mídia real e os textos finais do JURÍDICO: `/` 99/100/100/100; `/solucoes/agente-de-ia/` 100/100/100/100 (tabela acima). Relatórios em `verificacao/lighthouse/`.
- Sem rolagem horizontal em 375 e 1440 px (Home) e 375 px (agente; política de cookies com tabela). Capturas conferidas: hero desktop e celular, nota dos prints, tabela legal.
- 0 tokens `{{...}}` sem resolver em `dist/`.

### Não verificado nesta rodada
- Leitor de tela real e celular físico. O contraste com o vídeo foi medido pelo envelope dos frames, não por captura de tela durante a reprodução.

## Rodada 2 (REVISAO-2.md + fix-round2.md)

Base `main` 1535118. Commits: `cd2c995` (N6/D12), `cd68ccc` (D10, D11, N4; inclui a validação de `src/lib/site.ts` do N5), `b9790af` (N5), `3e1b606` (controle do vídeo) e o commit desta atualização (relatórios Lighthouse + STATUS).

| Item | Correção (arquivo) |
|---|---|
| N1 / D10 (Meta pausa o prazo) | "Atrasos causados pela sua empresa ou por análises da Meta pausam a contagem" em todo lugar que fala dos 21 dias: FAQ "Quando os 21 dias começam a contar?" (com exemplos: verificação da empresa, registro ou migração do número para a API oficial, modelos de mensagem, aplicativo), `fatosNota` da página do agente, cartão da Home, fatos do cartão em `/solucoes/` e bloco de implantação de `/agentes/atendimento-whatsapp/`. Arquivos: `solucoes/agente-de-ia.astro`, `index.astro`, `solucoes/index.astro`, `agentes/[slug].astro`. |
| N2 / D11 (rótulos) | Todo rótulo do prazo diz "até a reunião de resultado e aceite": lead, fato "Prazo" e texto do processo do agente, Home, `/solucoes/`, `/agentes/`. No `dist/`: 0 ocorrências de "ao aceite", "até o aceite" e "até a reunião de aceite". "60% depois do aceite" e "mensalidade a partir do aceite" ficaram (são pagamento, não prazo). |
| N4 (Linha 2) | Etapa "Diagnóstico único" de `/solucoes/site-e-agente/` com a mesma nota e link dos prints (agora uma constante só, `notaPrints` em `src/lib/site.ts`, usada nas Linhas 2 e 3); `fatosNota` com "As mensagens cobradas pela Meta são pagas pela sua empresa direto na conta Meta." |
| N5 (esquema de URL) | `validarConfig` em `src/lib/site.ts` derruba o build se `siteUrl`/`whatsappUrl` não forem `https://` sem consulta nem âncora, se `email`/`emailPrivacidade` não forem e-mail, se `telefoneE164` não for E.164, se `dominio` não for domínio, ou se qualquer valor tiver quebra de linha ou caractere de controle. `astro.config.mjs` confere `siteUrl` antes (o Astro o usa primeiro). Defesa em profundidade: `conferirEsquemas` em `src/lib/legal.ts` decodifica cada `href`/`src` das páginas legais como o navegador e derruba o build se o esquema não for http, https, mailto ou tel. Como as URLs validadas não têm `&`, a dupla escapagem da autolinkagem GFM também não ocorre. |
| N6 / D12 | `src/lib/media.ts`: saiu o limite de 8 KB; a imagem de seção aparece sempre que o arquivo existe. README atualizado. Neste worktree as composições provisórias ainda existem (quem apaga é a MÍDIA), então o `dist/` daqui as mostra; depois do merge da MÍDIA volta a ilustração SVG até as fotos chegarem. |
| N7 | Tabela do topo corrigida: a linha da rodada 1 diz que os relatórios de `9595951` marcam 98 e 99; a linha da rodada 2 traz os números lidos dos JSON commitados agora. |
| Controle do vídeo | Abaixo de 1024 px, Pausar/Reproduzir vira um botão redondo de 44x44 só com ícone no canto inferior direito do hero (antes era uma pílula com texto no topo). O texto continua no DOM, visualmente oculto, e é o nome acessível. O botão de gesto do motor (economia de dados) usa o mesmo lugar e o mesmo formato. O hero ganhou `padding-bottom: 4.5rem` no celular, para o controle não encostar nos botões. A partir de 1024 px segue a pílula com ícone e texto, no canto inferior direito. Foco visível: contorno âmbar de 3 px. |

### Verificação da rodada 2 (executada)
- `npm run build`: 16 páginas, 0 erros. `npm run check:links`: 680 links internos, 0 quebrados (58 externos ignorados). O total subiu de 643 porque, sem o limite de 8 KB, as imagens provisórias da MÍDIA ainda presentes neste worktree passam a ser referenciadas.
- Lighthouse mobile 13.5.0 (headless, perfil temporário), lido dos JSON commitados: `/` **99/100/100/100** (LCP 1,8 s, CLS 0, TBT 50 ms); `/solucoes/agente-de-ia/` **100/100/100/100** (LCP 1,6 s, CLS 0, TBT 0 ms).
- N5, testado em cópia temporária fora do repo: `whatsappUrl = "javascript:alert(1)"` faz o build falhar com a mensagem `[config]`; `siteUrl = "data:text/html,x"` falha no `astro.config.mjs`; `razaoSocial` com quebra de linha e `email = "mailto:a@b.com"` falham juntos, com os dois listados. Nas políticas, `[a](&#106;avascript&#58;alert(1))`, `[a](java&Tab;script:alert(1))` e `![x](data:image/svg+xml,abc)` fazem o build falhar com `[legal] Link com esquema ... bloqueado`. Com o conteúdo original, o build passa.
- Controle do vídeo (puppeteer + Chrome headless, perfil temporário, vídeo tocando), em 320, 375, 430, 540, 600, 768, 915x412, 1024 e 1440 px: 44x44 abaixo de 1024 px; nome acessível "Pausar vídeo" na árvore de acessibilidade; nenhuma sobreposição com os botões do hero (inclusive a 540 px, onde os dois botões cabem numa linha); sem rolagem horizontal. Clicar muda o nome para "Reproduzir vídeo" e volta ao poster. Capturas com foco conferidas a 375, 540 e 1440 px.
- Contraste do hero medido de novo com o método do D9 (envelope dos frames, 35 viewports), porque o texto subiu no celular: 35 de 35 aprovados. Piores casos: parágrafo 5,30:1, h1 3,61:1 (texto grande), botão contorno 5,60:1, links do cabeçalho 5,00:1, ícone do controle 15,16:1 (mínimo 3). `verificacao/contraste-hero/resultado.json` atualizado.
- `dist/`: "análises da Meta pausam a contagem" na Home, em `/solucoes/`, na página do agente e em `/agentes/atendimento-whatsapp/`; a nota dos prints aparece nas Linhas 2 e 3; 0 "R$" e 0 tokens `{{...}}`.

### Não verificado nesta rodada
- Leitor de tela real e celular físico. A combinação com as fotos reais (chegam depois das 07:36) não foi testada.

## Rodada 3 (DESIGN-QA.md, QA visual)

Base `main` 1953f63. Commits: `155fb9b` (P1 + `check:overflow`), `f6ac9ce` (P2/P3), `0e498de` (contato, prosa, script robusto) e o commit desta atualização (relatórios Lighthouse, README, STATUS).

| Item | Correção (arquivo) |
|---|---|
| 1 (P1) rolagem horizontal nas políticas | `.legal { grid-template-columns: minmax(0, 1fr) }` abaixo de 64rem (`legal/[slug].astro`). Antes: privacidade 580 px a 375, cookies e exclusão estouravam a 320 (o `check:overflow` reproduziu exatamente esses números no build antigo); depois: 0. |
| 2 menu do celular | Margem em vez de `min-height` (logo e botão a 16 px do topo nos dois estados, medido); ícone vira X; rótulo troca "Menu"/"Fechar" (`Cabecalho.astro`); links alinhados à logo (17,6 px = 17,6 px); na Home o painel aberto cobre o hero (`min-height: 100svh`). |
| 3 duas seções escuras seguidas | Bloco de implantação do agente agora é `dia-2` (só quando há demo antes; sem demo fica papel, para não repetir o `dia-2` das capacidades). Regra `.implantacao + .chamada` removida. |
| 4 abertura vazia ≥60rem | Porta fechada em contorno (`.abertura::after`, `global.css`). |
| 5 porta da chamada flutuando | Porta acesa apoiada na linha do rodapé (`global.css`). |
| 6 cartões sem sinal de link | "Conhecer →" no pé de cada cartão (`index.astro`, `aria-hidden`; o link continua no h3); cartão em flex para alinhar os três sinais. |
| 7 número separado da unidade | `src/middleware.ts` (roda em cada página no build): `N dias/horas/meses/anos/dias úteis` e `CEP 38.405-026` com espaço não separável, só em texto (tags, atributos, script, style, pre, code intactos). Cobre site, `agents.json` e políticas; H2 do agente com `21&nbsp;dias`. |
| 8 botões empilhados desiguais | `.acoes > .botao { flex: 1 1 100% }` abaixo de 30rem. |
| 9 tabelas legais espremidas | `.legal .prosa` sem limite a partir de 64rem; o texto mantém 44rem e as tabelas usam a coluna (conferido em captura 1440). |
| 10 sumário legal longo no celular | `<details>` dentro do `nav`: fechado abaixo de 64rem por script inline logo após o elemento (sem salto de layout), aberto no desktop; sem JS fica aberto. Links sem sublinhado fixo (sublinha em hover/foco). |
| 11 regência | "Responde aos seus clientes" (`agents.json`). |
| 12 título do combo | Prop `condicoesTitulo` em `PaginaSolucao.astro` (padrão "Prazo e pagamento"); combo usa "Contrato e condições". |
| 13 número repetido no contato | Um item "WhatsApp e telefone": número uma vez + "Conversar no WhatsApp" (wa.me) e "Ligar" (tel:, com "para (34) 99997-3777" oculto para leitor de tela). |
| 14 cartão órfão | A partir de 72rem, último item sozinho na linha ocupa a linha inteira (1fr 2fr). |
| 15 última linha com uma palavra | `text-wrap: balance` em `.fato dd`, `.pergunta summary`, `.principio dt`, `.capacidade dt`; `.fatos` em 3 colunas só a partir de 60rem. |
| 16 rodapé | Logo `on-dark` (cai para o texto se o SVG faltar); links sem sublinhado fixo (sublinham em hover/foco); CEP inseparável (middleware); no celular as duas listas lado a lado. |
| 17 medida no tablet | Abaixo de 60rem: `.duas-colunas > .pilha` até 40rem e `.figura` até 36rem. |
| 18 colunas esquerdas vazias | Utilitário `.cabeca-fixa` (sticky ≥60rem) em Como funciona (Home), processo e perguntas (soluções) e Como trabalhamos (Sobre). |
| 19 Visão e Missão | Mesmo corpo nos dois (`clamp(1.5rem, 1.3rem + 1vw, 2.125rem)`, 28ch), lado a lado. |
| 20 links | `.link-seta::after` com "→" (texto alternativo vazio em `content`); 404 com ícone de conversa; "Outros documentos" sem sublinhado duplo (fica a borda). |
| 21 dois CTAs âmbar na Home | Acima de 52rem, o CTA do cabeçalho sobre o hero vira contorno (hover preenche papel). No celular o painel do menu mantém o âmbar. |
| 22 textos | (a) prazo do agente igual à Home em `/solucoes/` e no fato da Linha 3 ("do recebimento dos materiais e acessos até a reunião de resultado e aceite"); (b) "Passa para uma pessoa da equipe" (e a descrição SEO); (c) "Agente de atendimento no WhatsApp" em caixa de frase (nome, SEO, mensagem do WhatsApp, introdução, README); (d) demo: "**Na manhã seguinte.** Resumo para o dono: conversas da noite…"; (e) `Rov quer&nbsp;dizer abundância.` |
| 23 tipografia legal | Em `legal.ts`, só no texto: aspas retas viram “ ” (6 ocorrências: “Exclusão de dados” x2, “aceito”, “sair” x2, “parar”) e "e-mail" não quebra no hífen (`.sem-quebra`). O markdown do JURÍDICO não foi tocado. |

### Itens recusados (parcialmente)
- 22(e), `<em>Rov</em>` no H2 da Home: recusado. O site carrega só a Fraunces normal (sem itálico); o `<em>` sairia em itálico sintético, e carregar o itálico custaria um arquivo de fonte a mais. O espaço não separável foi aplicado.
- 7, "15 dias" e "2 dias úteis": não existem em `src/`; onde aparecem nas políticas, o middleware já trata.

### Guarda contra rolagem horizontal
`npm run check:overflow` (`scripts/check-overflow.mjs`): servidor estático próprio sobre `dist/`, Chrome headless com `--user-data-dir` temporário (criado em `os.tmpdir()`, apagado no fim; conferido: nenhuma pasta `rov-*` sobra), DevTools Protocol pelo `WebSocket` nativo do Node, sem dependência nova. Mede as 16 páginas a 320x640 e 375x812 (`mobile: true`, barras de rolagem ocultas), com e sem o menu aberto (64 medições), e falha com a lista de elementos que passam da borda. Rodado no build anterior à correção: 10 falhas, idênticas ao DESIGN-QA; depois: 0.

### Verificação da rodada 3 (executada)
- `npm run build`: 16 páginas, 0 erros. `npm run check:links`: 660 links internos, 0 quebrados (58 externos ignorados; +16 em relação a 644 = logo do rodapé em cada página). `npm run check:overflow`: 0 páginas com rolagem horizontal (64 medições).
- Lighthouse mobile 13.5.0 (headless, perfil temporário), medido no worktree antes do merge: `/` **98/100/100/100** (LCP 1,8 s, CLS 0, TBT 80 ms, 605 KiB; 08:59:39 UTC); `/solucoes/agente-de-ia/` **100/100/100/100** (LCP 1,6 s, CLS 0, TBT 0 ms, 108 KiB; 09:00:03 UTC). Esses JSON foram sobrescritos depois por `9c69e1a` (verificação pós-rodada 3 no `main`): `/` 98/100/100/100, TBT 50 ms, 09:05:25 UTC; agente 100/100/100/100, TBT 20 ms, 09:05:58 UTC. Mesmas notas. (Correção R4 da REVISAO-3; os JSON atuais são os da rodada 4.) Extra, fora do repo: política de privacidade, contato, agente e sobre com A11y/BP/SEO 100/100/100.
- Capturas headless conferidas: Home 375 com menu aberto (X, "Fechar", sem salto: logo e botão a 16 px nos dois estados), Home 1440 (CTA do cabeçalho em contorno), cartões com "Conhecer →" a 1440, agente 1440 (papel → dia-2 → noite, cartão final em linha inteira, porta da chamada no rodapé, porta em contorno na abertura), privacidade 375 (sumário fechado) e 1440 (tabelas na coluna inteira), Sobre 1440 (Visão e Missão iguais), contato 375 (botões de mesma largura, número único, rodapé em duas colunas), FAQ 375, 404, Home 768.
- `dist/`: 0 "R$", 0 tokens `{{...}}`; "CEP 38.405-026" e "21 dias" com espaço não separável.

### Não verificado nesta rodada
- Leitor de tela real e celular físico. Vídeo bloqueado nas capturas (só o poster).

## Rodada 4 (REVISAO-3.md)

Base `main` 10a93ad (o `main` atual, af80587, só muda `RELATORIO.md`). Um commit com código, relatórios Lighthouse e este STATUS.

| Item | Correção (arquivo) |
|---|---|
| R1 (1.4.1, rodapé) | Como sugerido. `.rodape li a` mantém `text-decoration: none`; `.rodape address a` ganhou regra própria (inline-flex, 44 px de altura) e manteve o sublinhado âmbar de `.noite a` (`global.css`). Medido em Chrome headless, `/contato/` a 375: telefone e e-mail com `underline` em rgb(217,149,43), 44 px; links das listas sem sublinhado, 44 px. Captura do rodapé conferida. |
| R2 (controle do vídeo em tela baixa) | Sugestão aplicada **com um ajuste**. Abaixo de 1024 px e até 700 px de altura (`max-height: 43.75rem`), o controle vai para `top: 5.25rem` e o hero volta ao `padding-bottom` original, como sugerido. Mas, nessas telas, o texto não cabe, o hero cresce e o h1 começa no `padding-top` (104 px). Com o controle entre 84 e 128 px, ele ficaria sobre a primeira linha do h1. Por isso, nessa mesma regra, `padding-top` foi para `9rem` (5,25 + 2,75 + 1). O controle fica 24 px abaixo do botão Menu e 16 px acima do h1 (`Hero.astro`). Custo: só a 320x568, o texto desce 40 px, e o primeiro botão do hero começa em 554 px (antes, 514). Está a uma rolagem curta. |
| R3 (HTML cru nas políticas) | As duas sugestões, em camadas (`legal.ts`). (1) O renderizador `html` do `marked` escapa o HTML cru, de bloco e inline, que aparece como texto. (2) `conferirEsquemas` agora lê `href`, `src`, `action`, `formaction`, `xlink:href`, `poster` e `data`, com ou sem aspas, só dentro de tags (fora delas, texto como "data = javascript:" não gera alarme falso). O comentário foi reescrito para dizer exatamente isso. |
| R4 (STATUS) | Linha da rodada 3 corrigida: "medido no worktree antes do merge", com os horários e TBT dos JSON de `9c69e1a`. |

### Verificação da rodada 4 (executada)
- `npm run build`: 16 páginas, 0 erros. `npm run check:links`: 660 links internos, 0 quebrados (58 externos ignorados). `npm run check:overflow`: 64 medições, 0 páginas com rolagem horizontal.
- **Lighthouse mobile 13.5.0** (`npm run lighthouse`, Chrome headless com perfil temporário, contra `npm run preview`): `/` **98/100/100/100** (LCP 1,8 s, CLS 0, TBT 50 ms, 605 KiB; 09:37:29 UTC); `/solucoes/agente-de-ia/` **100/100/100/100** (LCP 1,6 s, CLS 0, TBT 20 ms, 108 KiB; 09:37:54 UTC). Relatórios em `verificacao/lighthouse/`.
- **R2**: script CDP com Chrome headless, perfil temporário (apagado no fim), `dist/` servido com Range e vídeo tocando de fato (`currentTime` > 0,3 s, rótulo "Pausar vídeo"). Para cada tela, mediu se o botão cabe na primeira tela e se ele cruza o logo, o botão Menu, as linhas de texto do h1 e do parágrafo (`Range.getClientRects`) ou os dois botões do hero. Antes da correção, o resultado bateu com a REVISAO-3: 638 a 682 a 320x568 e 614 a 658 a 360x640, fora da primeira tela. Depois:

| Tela | Botão (topo a base, px) | Na 1ª tela | Sobreposição |
|---|---|---|---|
| 320x568 | 84 a 128 (h1 em 144) | sim | nenhuma |
| 360x640 | 84 a 128 | sim | nenhuma |
| 375x667 | 84 a 128 | sim | nenhuma |
| 375x812 | 756 a 800 (embaixo, como antes) | sim | nenhuma |
| 390x844 | 788 a 832 | sim | nenhuma |
| 812x375 (paisagem) | 84 a 128 | sim | nenhuma |
| 1024x600 | 543 a 587 (pílula) | sim | nenhuma |
| 1366x657 | 597 a 641 | sim | nenhuma |
| 1440x900 | 836 a 880 (pílula) | sim | nenhuma |

  Capturas conferidas a 320x568 (controle abaixo do Menu, acima do título) e a 375x812 (canto inferior).
- **R3**, testado numa cópia fora do repositório (scratchpad, `node_modules` por junção, removida depois). Com `<a href=javascript:alert(1)>` sem aspas, `<button formaction="javascript:…">` e `<div onclick=…>` no markdown, o build passa e o `dist/` tem 0 tags cruas e as três escapadas como texto. Com o escape desligado na cópia, o build falha com `[legal] Link com esquema "javascript:" bloqueado`, tanto para o `href` sem aspas quanto para o `formaction` sozinho. Texto corrido com "data = javascript:" e "href=javascript:x" passa. Com o conteúdo original, o build passa. No `dist/` real, cada uma das 5 políticas e `/legal/` tem exatamente 1 comentário (RASCUNHO).

### Não verificado nesta rodada
- Celular físico (barra do navegador real) e leitor de tela real.

## Rodada 5 (site-r5.md: loop SERENO na página Sobre)

Base `main` ce91eed (fast-forward; traz `public/media/video/sobre-16x9.mp4` e o poster da MÍDIA).

| Item | Implementação (arquivo) |
|---|---|
| Faixa de vídeo | `src/components/FaixaVideo.astro`, logo depois de "O nome" em `/sobre/` (`sobre.astro`). Título "A luz continua acesa." e uma linha: "É a ideia que guia a marca: uma porta com a luz acesa, a empresa que continua respondendo quando as outras já fecharam." A frase equivalente que fechava "O nome" saiu para não repetir. |
| Contrato do motor | Poster sempre renderizado (`loading="lazy"`, `decoding="async"`, 1280x720 explícitos); `<video data-loop data-src muted playsinline loop preload="none">` sem `src`; o motor (`video-loop.js`, cópia literal, `diff` vazio) anexa a fonte só perto da viewport (rootMargin 100%), toca com 25% visível, pausa fora da tela e com a aba oculta, `saveData` pede gesto, reduced-motion toca (regras.md: LOOP-SERENO toca), erro volta ao poster com o botão de tentar de novo. Variante única 16:9 em `object-fit: cover`, corte central. |
| Controle (WCAG 2.2.2) | O mesmo botão compacto do hero no celular: redondo, 44x44, só ícone, rótulo "Pausar vídeo"/"Reproduzir vídeo" visualmente oculto (nome acessível). Pausar desmonta o motor (volta ao poster). A lógica saiu de `hero.ts` para `src/scripts/loop-controle.ts` (`controlarLoop`), usada pelo hero e pela faixa; `Hero.astro` não mudou. |
| Layout | Abaixo de 1024 px: quadro 4:5 (4:3 a partir de 640 px, máx. 80svh), janela no centro, texto embaixo em grafite sólido. A partir de 1024 px: 16:9 (mín. 34rem, máx. 85svh), texto num painel chapado (grafite 0,8, filete âmbar em cima, sem degradê), preso à margem esquerda com largura `clamp(20rem, 30vw - margem, 27rem)`: na coluna centralizada, a 1920 px ou mais, o painel cobriria a janela acesa. |
| Sem mídia | `loopMidia()` em `src/lib/media.ts` checa os arquivos no build. Testado numa cópia fora do repo (scratchpad, `node_modules` por junção, removida): sem os dois arquivos, a seção vira só texto em grafite, 0 referências a `sobre-16x9`, `check:links` 0 quebrados; só com o poster, poster sem `<video>` nem botões, 0 quebrados. |

### Verificação da rodada 5 (executada)
- `npm run build`: 16 páginas, 0 erros. `npm run check:links`: 663 links internos, 0 quebrados (58 externos ignorados). `npm run check:overflow`: 64 medições, 0 páginas com rolagem horizontal; a faixa também foi medida sem rolagem horizontal nas 21 viewports abaixo.
- **Lighthouse mobile 13.5.0** (`npm run lighthouse`, Chrome headless com perfil temporário, contra `npm run preview`): `/sobre/` **100/100/100/100** (LCP 1,7 s, CLS 0, TBT 0 ms, 752 KiB, inclui o vídeo, que fica a menos de uma tela da primeira; 10:02:42 UTC); `/` **99/100/100/100** (LCP 2,0 s, TBT 0 ms, 605 KiB; 10:03:05 UTC); `/solucoes/agente-de-ia/` **100/100/100/100** (LCP 1,6 s, TBT 20 ms, 108 KiB; 10:03:28 UTC). Relatórios em `verificacao/lighthouse/`.
- **Contraste, método D9** (envelope = máximo por canal, por pixel, entre o poster e os 240 frames; caixas de linha do h2 e do parágrafo por `Range.getClientRects` e o ícone do controle, medidos em Chrome headless com perfil temporário e `.mp4` bloqueado; projeção object-fit cover 50% 50%; composição sRGB), 21 viewports de 320x640 a 3440x1440: **21 de 21 aprovados**. A partir de 1024 px, pior caso do parágrafo **15,06:1** (pior fundo bruto 85,55,33: o painel fica sobre a parede escura) e h2 15,17:1; abaixo de 1024 px o texto está em grafite sólido (16,32:1); ícone do controle no mínimo **13,26:1** (320x640, sobre a borda da janela; mínimo 3). Arquivo: `verificacao/contraste-sobre/resultado.json`.
- **Comportamento** (mesmo Chrome headless, `dist/` servido com Range; `verificacao/contraste-sobre/comportamento.json`): a 375x812 e a 1440x900, a fonte é anexada só depois do load + ocioso (a faixa já está a menos de uma tela), o vídeo fica parado até a faixa aparecer, toca na tela (`currentTime` > 0,3, estado `pronto`), Pausar volta ao poster sem `src` e com rótulo "Reproduzir vídeo", Reproduzir volta a tocar, e ao rolar para o topo o vídeo pausa. Reduced-motion: toca (SERENO). `saveData`: estado `ativar`, sem `src`, botão Reproduzir visível; depois do clique, toca. `.mp4` bloqueado: estado `erro`, poster visível, vídeo invisível, botão de tentar de novo.
- Hero conferido depois da refatoração (painel do navegador, `/`): toca, Pausar desmonta (`src` nulo, "Reproduzir vídeo"), Reproduzir volta a tocar. Capturas da faixa conferidas a 1440x900 (painel sobre a parede escura) e 375x812 (corte central com a janela inteira, controle no canto, texto embaixo).

### Não verificado nesta rodada
- Celular físico e leitor de tela real.

## Rodada 6 (REVISAO-4: M1 e B1)

Base `main` 6127971.

| Item | Correção (arquivo) |
|---|---|
| M1 (foco perdido com `saveData`) | `src/scripts/loop-controle.ts`: (1) em Reproduzir, se o motor novo nasce em `ativar`, o mesmo clique aciona o botão do motor (o gesto já autoriza o `saveData`; acabou o segundo clique). (2) Em `desenhar()`, se o Pausar com foco some (`ativar`/`erro`), o foco vai para o botão do motor, visível no mesmo lugar. (3) O inverso, que a medição revelou: ao acionar o botão "Reproduzir" do motor, ele some e o foco caía no `<body>`; agora vai para o Pausar. Vale para o hero e a faixa (código único). D1 junto: `quandoOcioso` deixou de ser exportada. |
| B1 (painel cobria a janela entre 1024 e ~1100 px) | `src/components/FaixaVideo.astro`: layout sobreposto só a partir de `72rem` (1152 px); abaixo, empilhado (texto em grafite sólido). Comentários atualizados. |

### Verificação da rodada 6 (executada)
- **M1**, Chrome headless com perfil temporário, `dist/` servido com Range, `saveData` por `Emulation.setDataSaverOverride` (`navigator.connection.saveData === true` conferido), só teclado (`Input.dispatchKeyEvent` Tab e Enter). Em `/` a 375x812 e 1440x900 e em `/sobre/` a 1440x900 e 375x812: início em `ativar` sem `src`; Enter no botão do motor: toca e o foco vai para o Pausar (antes: `<body>`); Enter em Pausar: poster, sem `src`, foco no botão com rótulo "Reproduzir vídeo"; Enter de novo: **toca sem segundo clique** (estado `pronto`, `currentTime` 2,8 s, `paused` false) e o foco fica no mesmo botão, agora "Pausar vídeo". 4 de 4 aprovados. Caminho de erro (`/sobre/` 1440, sem `saveData`): toca, Enter em Pausar, `.mp4` bloqueado e cache desligado, Enter em Reproduzir: estado `erro`, Pausar oculto e o **foco no botão do motor** (visível). Aprovado. Arquivo: `verificacao/contraste-sobre/rodada6.json`.
- **B1**, mesmo Chrome, `/sobre/` com altura 900 e `.mp4` bloqueado; janela acesa projetada do poster (x 415 a 845 de 1280, cover 50% 50%): 1024 e 1100 px **empilhado** (sem painel sobre o vídeo); 1152 px sobreposto, painel 41 a 361 px, janela a partir de 374 px (**folga 13 px**); 1440 px painel 48 a 432, janela a partir de 467 (**folga 35 px**). Linhas do h2 e do parágrafo dentro do painel (`Range.getClientRects`). Contraste: empilhado 16,32:1 (grafite sólido); sobreposto, pior caso teórico do painel (grafite 0,8 composto sobre branco puro, 69,67,63) **8,76:1**, AA em qualquer frame; a medição por envelope da rodada 5 (15,06:1) segue válida a 1440. Sem rolagem horizontal nas 4 larguras.
- `npm run build`: 16 páginas, 0 erros. `npm run check:links`: 663 internos, 0 quebrados (58 externos ignorados). `npm run check:overflow`: 64 medições, 0 páginas com rolagem horizontal.
- **Lighthouse mobile** (`npm run lighthouse`, Chrome headless com perfil temporário, contra `npm run preview`): `/` **98/100/100/100** (LCP 1,9 s, CLS 0, TBT 60 ms, 605 KiB); `/sobre/` **100/100/100/100** (LCP 1,7 s, TBT 0 ms, 752 KiB); `/solucoes/agente-de-ia/` **100/100/100/100** (LCP 1,6 s, TBT 0 ms, 108 KiB). Relatórios em `verificacao/lighthouse/`.

### Não verificado nesta rodada
- Leitor de tela real, celular físico e o caso `NotAllowedError` real (modo de pouca energia do iOS); o caminho de foco é o mesmo do estado `erro`, testado acima.

## Rodada 7 (passe profundo de acessibilidade, sem leitor de tela nem celular reais)

Base `main` 9ee2b8e.

| Item | Entrega (arquivo) |
|---|---|
| Auditoria axe | `npm run check:a11y` (`scripts/check-a11y.mjs`): axe-core **4.14.0** como devDependency exata (motivo: é o motor de regras do Lighthouse e da extensão axe; injetado na página, sem puppeteer). Todas as 16 páginas de `dist/`, a 375x812 com menu fechado e aberto e a 1440x900; conjuntos wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa e best-practice; falha em qualquer violação; lista sem falhar os itens "a revisar". Relatório `verificacao/a11y/axe.json`. |
| Teste de teclado | `npm run check:teclado` (`scripts/check-teclado.mjs`): teclas reais via DevTools em `/`, `/sobre/`, `/solucoes/agente-de-ia/`, `/contato/`, `/legal/politica-de-privacidade/`, a 1440x900 e 375x812. Ordem de Tab e resultados em `verificacao/a11y/teclado.md` e `teclado.json`. |
| Base comum | `scripts/lib/navegador.mjs`: servidor de `dist/` com Range (o vídeo toca) + Chrome headless com perfil temporário apagado ao fim (nunca o perfil do usuário). `check:overflow` ficou como estava. |
| Correção | `src/components/Cabecalho.astro`: o menu do celular fecha quando o foco sai do cabeçalho (`focusout` com destino fora do `<header>`). Antes, na Home a 375 px, Tab depois do último item levava o foco ao botão "Conversar no WhatsApp" do hero, **escondido sob o painel aberto** (WCAG 2.4.11). Sem armadilha de foco; Esc segue fechando e devolvendo o foco ao botão. |
| README | Comandos novos na tabela e seção "Acessibilidade: roteiro manual" (pt-BR) para NVDA, TalkBack e VoiceOver: hero, menu, botões de vídeo, links de WhatsApp e tabelas legais. |

### Verificação da rodada 7 (executada)
- `npm run check:a11y`: 48 execuções (16 páginas x 3 cenários), **0 violações** já na primeira rodada. "A revisar" (axe não decide): `color-contrast` em 51 nós, todos texto sobre poster/vídeo (h1, texto e botões do hero, itens do cabeçalho da Home a 1440, rótulo do botão do vídeo, painel da faixa da Sobre) ou células da tabela legal fora da área visível da caixa rolável a 375 px. Os de vídeo já foram medidos por envelope nas rodadas 1 e 5 (`verificacao/contraste-hero`, `contraste-sobre`); as células usam as mesmas cores do resto da tabela.
- `npm run check:teclado`: **0 falhas** nas 10 combinações. Link de pular é o 1º Tab, visível, e Enter leva o foco ao `<main>` (o Tab seguinte já está no conteúdo); foco visível, na janela e não coberto em todas as paradas (Home 29/25, Sobre 23/19, Agente de IA 30/26, Contato 31/27, Privacidade 70/48 paradas a 1440/375); nenhuma armadilha; 0 elementos interativos visíveis não alcançados; menu: Enter e Espaço abrem, 5 itens, Esc fecha e devolve o foco ao botão, Tab após o último item fecha o menu e o foco fica visível; vídeo (Home e Sobre, nas duas larguras): tocando, Pausar alcançado por Tab, Enter pausa (rótulo "Reproduzir vídeo"), Espaço retoma (rótulo "Pausar vídeo"), foco sempre num botão. Primeira execução: 1 falha real (menu da Home, corrigida acima); as outras eram artefato de medição (rolagem suave), resolvido esperando a rolagem parar.
- `npm run build`: 16 páginas, 0 erros. `npm run check:links`: 699 internos, 0 quebrados (58 externos ignorados). `npm run check:overflow`: 64 medições, 0 páginas com rolagem horizontal.
- **Lighthouse mobile** (`npm run lighthouse`, Chrome headless com perfil temporário, contra `npm run preview`): `/` **99/100/100/100** (LCP 1,9 s, CLS 0, TBT 10 ms, 623 KiB); `/solucoes/agente-de-ia/` **100/100/100/100** (LCP 1,7 s, CLS 0, TBT 0 ms, 141 KiB). Relatórios em `verificacao/lighthouse/`.

### Não verificado nesta rodada
- Leitor de tela real (NVDA, TalkBack, VoiceOver) e celular físico: roteiro manual no README para o dono executar.

## Rodada 8 (hero no celular: texto sobre a parede escura)

Base `main` fbbd993. Achado da avaliação visual (`verificacao/avaliacao-gpt-videos.md`): no `hero-9x16`, "texto e corte mobile" 2/5, porque o h1 e o parágrafo ficavam no meio/baixo do quadro, sobre a porta acesa, puxadores, cortinas e planta; a área calma é a parede escura no alto (y 0 a 405 de 1280; luminância máxima do envelope 26 nessa faixa, contra 254 nas luzes do batente).

| Item | Implementação (arquivo) |
|---|---|
| Composição "porta" | `src/components/Hero.astro`, só abaixo de 1024 px **em retrato** e com poster 9:16 (e vídeo 9:16, se houver vídeo): classe `hero--porta`. O hero vira grade (o padding vira a 1ª e a última linha), `.hero__conteudo` vira `display: contents`, e `[data-midia]` é uma subgrade do tamanho do hero. Poster e vídeo entram na linha dos botões, puxados para cima pela altura da parede (`margin-top: calc(2.25rem - 56.25%)`, margem percentual = largura) e com `margin-bottom: -177.78%` para não esticar as linhas. Resultado: h1 e parágrafo ficam sobre a parede escura (ou o grafite que a continua) em qualquer número de linhas; a porta começa na altura do botão âmbar, que esconde as luzes do batente; puxadores, cortinas e planta aparecem abaixo dos botões, sem texto por cima. `clip-path: inset(6.25% 0 0 0)` tira a faixa do beiral (y 0 a 80), mais escura que a parede. |
| Controles e motor | `[data-midia]` continua do tamanho do hero, com o botão Reproduzir do motor dentro (contrato do `video-loop.js` intacto); Pausar e Reproduzir ficam onde estavam (canto inferior direito; abaixo do Menu em telas de até 700 px de altura). |
| Sem mudança | Paisagem, >= 1024 px e navegador sem `subgrid` (fica a composição anterior). Véu 0,55 mantido. |

### Verificação da rodada 8 (executada)
- **Layout** (Chrome headless, perfil temporário, `.mp4` bloqueado, controle forçado visível; scripts no scratchpad, fora do repo). Topo e base em px:

| Tela | h1 | Parágrafo | Botões | Controle | Porta começa |
|---|---|---|---|---|---|
| 320x568 | 139-302 | 325-514 | 554-662 (1º visível a partir de 554, como antes) | 84-128 | 554 |
| 360x640 | 139-306 | 328-490 | 530-638 | 84-128 | 530 |
| 375x667 | 139-309 | 331-494 | 533-641 | 84-128 | 533 |
| 375x812 | 99-269 | 291-454 | 493-601 | 756-800 | 493 |
| 390x844 | 99-270 | 293-457 | 496-604 | 788-832 | 496 |
| 412x915 | 99-274 | 297-433 | 472-580 | 859-903 | 472 |

  Nenhuma sobreposição do controle com texto ou botões; sem rolagem horizontal. Altura do hero igual à de antes em todas as telas. Retrato de tablet conferido também (540x960, 768x1024). Com o vídeo tocando (375x812 e 360x640, estado `pronto`, `currentTime` > 1,2 s), o vídeo ocupa exatamente a caixa do poster.
- **Paisagem e desktop sem mudança**: capturas antes/depois a 812x375, 1024x768, 1440x900 e 1920x1080 idênticas pixel a pixel, exceto o controle (forçado visível só na segunda medição; a caixa da diferença é a caixa do controle).
- **Contraste, método D9** (envelope = máximo por canal entre o poster e os 240 frames de `hero-9x16.mp4`; caixas de linha por `Range.getClientRects`; véu 0,55; grafite fora do poster e na faixa recortada). Pior caso antes → depois, nas 6 telas de celular em retrato: **h1 3,61 → 16,32:1**; **parágrafo 5,30 → 16,01:1** (pior fundo bruto passou de 236,187,142 para a parede, ~25,22,19); botão contorno 7,10 → 6,10:1 (agora fica sobre as cortinas; mínimo 4,5); botão âmbar 7,25:1 (opaco); ícone do controle ≥ 13,21:1; Menu 16,32:1. Tablets: h1 16,01, parágrafo 16,01, contorno ≥ 6,43. Paisagem 812x375 igual a antes (h1 3,61, parágrafo 5,59, contorno 5,60). Arquivo: `verificacao/contraste-hero/rodada8.json` (antes e depois, com posições).
- `npm run build`: 16 páginas, 0 erros. `npm run check:links`: 699 internos, 0 quebrados (58 externos ignorados). `npm run check:overflow`: 64 medições, 0 páginas com rolagem horizontal. `npm run check:a11y`: 0 violações (48 execuções). `npm run check:teclado`: 0 falhas (5 páginas x 2 telas).
- **Lighthouse mobile** (`npm run lighthouse -- --base http://127.0.0.1:4322`, Chrome headless com perfil temporário; servidor estático simples do `dist/`, porque já havia um `astro preview` de outra sessão na 4321): `/` **98/100/100/100** (LCP 2,2 s, CLS 0, TBT 20 ms); `/solucoes/agente-de-ia/` **99/100/100/100** (LCP 1,8 s, TBT 0 ms). Relatórios em `verificacao/lighthouse/`. O servidor usado não comprime, o que explica parte do LCP maior que na rodada 7.

### Custo e não verificado
- Em celulares baixos (16:9: 320x568, 360x640, 375x667) o texto ocupa quase toda a primeira tela; a porta aparece só atrás dos botões e logo abaixo deles, ao rolar. Antes ela aparecia atrás do texto. Troca aceita: o critério era o texto não disputar com a porta.
- Celular físico, leitor de tela real e nova avaliação visual independente.
