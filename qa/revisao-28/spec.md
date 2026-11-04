# Revisão 28 — site contra a SPEC (revisor independente)

Método: build `dist` servido com `astro preview` (porta 4411), Playwright 1440×900 e 390×844, `reducedMotion: reduce`. `innerText` de cada `[data-section]`, header e rodapé; `textContent` dos `<details>` do FAQ; todos os `href` decodificados; `<head>`, JSON-LD, OG e `/privacidade/`.

## Resultado: nenhuma divergência GRAVE ou ALTA. Texto da SPEC presente e idêntico em todas as seções.

### GRAVE
Nenhuma.

### ALTO
Nenhuma.

### MÉDIO
1. CTA leve não aparece "a cada duas seções" depois da seção 5.
   - SPEC: "A cada duas seções há um CTA leve em linha". Os "Agendar diagnóstico" renderizados são 3: hero, módulos (CTA leve) e soluções (botão). Entre soluções e o formulário (seções 6, 7, 8, 9) não há nenhum. A demo (seção 7) é só WhatsApp.
   - Arquivo: `src/components/sections/PorQue.astro`/`Prova.astro`/`PraQuem.astro`/`Perguntas.astro`, texto em `src/content/copy.ts`. A SPEC só fornece o texto de um CTA leve (módulos), então é decisão de produto: acrescentar um depois de "Pra quem é" (seção 8) com `<CtaLeve>`.

### BAIXO
1. Seta ausente no CTA leve dos módulos.
   - SPEC: `Quero ver qual combina com meu negócio → Agendar diagnóstico`.
   - Site: "Quero ver qual combina com meu negócio Agendar diagnóstico" (sem "→"). O rótulo `ctaLeve.texto` ('Agendar diagnóstico →', `copy.ts` linha 23) existe mas não é usado em lugar nenhum (código morto).
   - Arquivo: `src/components/ui/CtaLeve.astro` (sem seta entre texto e link) ou `src/content/copy.ts` linhas 23 e 70.
2. Instagram não aparece no rodapé.
   - SPEC: links "Soluções · Como funciona · Perguntas · Contato · Instagram · Política de privacidade". Site: sem Instagram. É intencional (`site.instagram` vazio e `flags.mostrarInstagram` false, TODO do Tony). Registro apenas.
3. Linha legal usa a razão social, não "ROV Soluções Inteligentes".
   - SPEC: `ROV Soluções Inteligentes · CNPJ … · Uberlândia-MG`. Site: "ROV SOLUÇÕES EM SERVIÇOS LTDA · CNPJ 55.420.123/0001-73 · Uberlândia-MG · contato@rov.ia.br". É o pedido desta revisão (razão social), então está correto. A marca "ROV Soluções Inteligentes" segue em `og:site_name` e no JSON-LD `name`.
4. `// REVISAR COM O TONY` existe só em `copy.ts` (linha 139, FAQ 8). Não vai ao HTML, conforme a SPEC. A página `/privacidade/` não mostra o marcador no HTML (ok, é comentário).

## Conferido e correto

**Ordem das seções** (`data-section`): hero, transição (vazia, sem texto), problema, a-rov (3A), módulos (3B), como-funciona, soluções, por-que (6), prova (7), pra-quem (8), perguntas (9), contato (10), rodapé.

**Header:** esquerda Soluções · Como funciona; centro "ROV" (→ #inicio); direita Perguntas · Contato · pílula "Falar com a ROV" (→ wa.me do contato, nova aba). Mobile: logo, pílula e botão "Abrir menu" (gaveta). Lateral de capítulos (INÍCIO, CAP. 01–08) presente.

**Textos:** hero (rótulo, H1, subtítulo, 2 botões, "role para ver como"), problema (rótulo, H2, conversa 21:47, "visto há 14 h", 3 cards), 3A (H2, texto, 6 mensagens com o 😊 e o ✓, 4 funções, linha de passagem para humano), 3B (H2, texto, 3 módulos com "Para:", Pagamento em Dia só com lembrete antes e no dia), 4 (rótulo, H2, 5 etapas, 3 garantias), 5 (rótulo, H2, 3 linhas, selo "Mais completo" no card 2, nota dos valores, botão), 6 (rótulo, H2, 4 diferenciais), 7 (H2, demo, fundador "Abner / Fundador da ROV · Uberlândia-MG"), 8 (rótulo, H2, 4 + 3 itens), 9 (rótulo, H2, 8 perguntas e respostas idênticas, inclusive travessão e a pergunta de custo sem valor), 10 (rótulo, H2, texto, 3 campos, botão, nota), rodapé. Palavras, acentos, pontuação e emojis idênticos.

**Destaques:** laranja em "primeiro.", "Ninguém respondeu.", "Em segundos.", "e só depois paga o restante.", "Teste.", "mais do que sim."; manuscrita laranja (Allura) em "medida" e "perguntar". Todos nas palavras certas.

**Tabela:** 5 linhas × 4 colunas (cabeçalho ROV / Chatbot de menu / Contratar atendente) com os valores da SPEC (✓ ✗ "Feito por nós", "Não tem", "Depende", "—"). No mobile (390px) a tabela é ocultada e aparecem 3 cards empilhados com ROV primeiro; sem scroll horizontal (scrollWidth 390).

**Provas:** demo e fundador visíveis; portfólio e cases ausentes do DOM (listas vazias); nenhuma `<img>` na página, nenhuma foto de rosto gerada.

**FAQ:** 8 `<details name="faq">` (um aberto por vez, acessível por teclado).

**Formulário:** 3 campos obrigatórios com `<label>` (Seu nome, Seu WhatsApp com máscara e placeholder (34) 99999-9999, O que sua empresa vende?), botão "Agendar diagnóstico", nota + link da política. Mensagem de sucesso e template do WhatsApp idênticos à SPEC (`copy.ts` 148 e 151). Webhook com `{nome, whatsapp, negocio, origem:"site", data}`.

**Links:**
- "Agendar diagnóstico" (hero, módulos, soluções) e o botão do formulário → `#contato`.
- "Falar com nosso agente agora" (hero e demo) → `https://wa.me/5534999973777?text=Oi! Quero ver como o agente da ROV funciona.` Mensagem correta; usa o número de contato, como esperado.
- Pílula do header → `?text=Olá! Vim pelo site da ROV e quero falar sobre um agente de IA no WhatsApp.`
- "Chamar no WhatsApp →" → `?text=Olá! Vim pelo site da ROV e quero conversar.`
- Âncoras #inicio, #problema, #a-rov, #como-funciona, #solucoes, #por-que, #pra-quem, #perguntas, #contato, #conteudo: todas existem. `/privacidade/` existe (`dist/privacidade/index.html`), `mailto:contato@rov.ia.br` ok. Nenhum link interno quebrado.

**SEO:** `<title>` e `description` exatos. Um único `<h1>`, headings em ordem (H1 → H2 → H3 sem salto). OG com `og:image` = `/og/rov-og.jpg` (JPEG 1200×630 confirmado), `og:image:width/height` 1200/630, `twitter:card` summary_large_image. JSON-LD `Organization` + `LocalBusiness` (Uberlândia, MG), sem telefone nem `telephone`. `robots.txt` e sitemap existem.

**Regras fixas:** sem "R$", "reais", "preço", "/mês" em `src/` nem no HTML da home. A única ocorrência de "reais" é "conversas reais com clientes" em `/privacidade/` (sentido de "verdadeiras", não preço). Sem contador, "últimas vagas" ou pop-up. Sem números, depoimentos ou clientes inventados. Português do Brasil.

Observação fora do escopo: a SPEC cita a ordem "Soluções · Como funciona · Perguntas · Contato" no rodapé e o site a segue (menos Instagram, ver BAIXO 2).
