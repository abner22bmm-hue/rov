# STATUS — AGENTE SITE

Branch `agente/site`, worktree `.worktrees/site`, base `ba4085f`. Rodada de correções 1 sobre `main` c26975e, com merge autorizado de `main` 3170630 (correções do JURÍDICO). Situação: **rodada 1 concluída**, pronto para merge (detalhes na seção "Rodada de correções 1", no fim).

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
| **Rodada 1, no worktree, com a mídia real da MÍDIA (posters 23/32 KB, vídeos 470/671 KB) e os textos finais do JURÍDICO (3170630)** | 16 páginas, 0 erros | 0 quebrados (643) | **99/100/100/100**, LCP 1,8 s, CLS 0, TBT 50 ms, 604 KiB (inclui o vídeo 9:16) | **100/100/100/100**, LCP 1,6 s, CLS 0, 107 KiB |

- Relatórios: `verificacao/lighthouse/*.report.{json,html}` (rodada 1, mídia real; os da primeira entrega, sem mídia, ficam no histórico do git), `verificacao/lighthouse/midia-provisoria/`, `verificacao/lighthouse/integracao-previa/`.
- A11y/SEO/BP do Lighthouse em todas as páginas (sem mídia): 100/100/100; o 404 tem SEO 66 só por ser `noindex` (intencional).
- Teste de estresse: poster de 440 KB de ruído derruba a Home para 84–87 (LCP 4,1 s). Manter o poster 9:16 abaixo de ~130 KB.
- Comportamento do hero (puppeteer + Chrome headless, perfil temporário, mídia provisória): desktop baixa só `hero-16x9.mp4`, mobile só `hero-9x16.mp4`; pausar volta ao poster e reproduzir retoma; saveData não baixa vídeo até o toque e mostra "Reproduzir vídeo"; reduced-motion toca (SERENO).
- Sem overflow horizontal em 320, 375, 390, 768, 1024 e 1440 px (capturas headless).
- `git diff --name-only ba4085f..HEAD`: só caminhos do SITE (`src/`, `scripts/`, `content/agents.json`, `public/_headers`, configs, README, STATUS, `verificacao/`).

## Para o orquestrador
- **Mídia:** o pseudotexto do 9:16 apontado na primeira entrega foi resolvido pela MÍDIA (poster 9:16 refeito; conferido visualmente nesta rodada, sem texto).
- Política de cookies (JURÍDICO) pede confirmação de que não há fontes, vídeos ou scripts de terceiros: confirmado, tudo é servido do próprio domínio; o único link externo além de `wa.me` é "Abrir no mapa" (link, não incorporação).
- Fotos de seção: hoje a MÍDIA tem placeholders chapados; quando as fotos reais chegarem, basta `npm run build`.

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
| B12 | Arquivos da MÍDIA, já integrados em `main`. Do lado do SITE, `media.ts` ignora imagem de seção cuja variante de 800 px tem menos de 8 KB (composição provisória: 1,4 a 2,1 KB; foto real passa disso com folga) e o `Figura` mantém a ilustração SVG. Troca sozinha quando a foto chegar. Para desligar: `LIMITE_FOTO_BYTES = 0`. |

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
