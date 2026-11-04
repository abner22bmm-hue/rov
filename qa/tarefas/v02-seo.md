# Tarefa (item 10 do BACKLOG): página /privacidade + SEO

Leia antes: `CLAUDE.md`, `docs/SPEC.md` (seções "Rodapé" e "SEO"), `src/layouts/Base.astro`, `src/config/site.ts`, `src/content/copy.ts`, `rov.config.json`, `content/legal/politica-de-privacidade.md`.

## Arquivos que você pode criar ou editar (nenhum outro)
- `content/legal/politica-de-privacidade.md` (editar)
- `src/lib/legal.ts` (criar)
- `src/pages/privacidade.astro` (criar)
- `src/pages/robots.txt.ts` (criar)
- `src/components/seo/JsonLd.astro` (criar)
- `src/layouts/Base.astro` (editar só o `<head>` e as Props)
- `scripts/make-og.mjs` (criar) e `public/og/rov-og.jpg` (gerado por ele)
Não apague este `TAREFA.md`. Não mexa em `package.json` (a dependência `marked` já está instalada).

## 1. Política de privacidade
- O texto atual diz que o site "não usa formulários". O site novo **tem** um formulário (seção Contato) com três campos: nome, WhatsApp e "O que sua empresa vende?". Os dados servem para abrir uma conversa no WhatsApp da ROV com a mensagem pronta e, se configurado, são enviados a um webhook de registro de contatos (`PUBLIC_LEAD_WEBHOOK`), usado só para retornar o contato sobre o diagnóstico.
- Reescreva **apenas** os trechos que falam de formulário/coleta pelo site (resumo inicial e a tabela/seção de dados coletados, se houver) para refletir isso. Base legal sugerida: procedimentos preliminares a um contrato, a pedido do titular (art. 7º, V) e legítimo interesse (art. 7º, IX), no mesmo estilo do texto existente. Não mude o resto.
- Logo acima de cada trecho reescrito, insira o comentário HTML `<!-- REVISAR COM O TONY: trecho do formulário reescrito -->`.
- Mantenha os marcadores `{{chave}}` existentes.

## 2. `src/lib/legal.ts`
- Lê `content/legal/politica-de-privacidade.md` (via `node:fs` em tempo de build), separa o frontmatter YAML simples (`title`, `description`, se houver) sem dependência nova (parse manual das linhas `chave: "valor"`), troca `{{chave}}` pelos valores de `rov.config.json` (`marca` deve virar "ROV Soluções Inteligentes") e converte o markdown para HTML com `marked`.
- Exporte `carregarPolitica(): { titulo: string; descricao: string; html: string }`.
- Comentário `// REVISAR COM O TONY` no topo (texto provisório).

## 3. `src/pages/privacidade.astro`
- Usa `Base` com `title` e `description` da política e `path="/privacidade"`.
- Página simples e legível: fundo `var(--cloud)`, texto `var(--ink)` (redefina localmente `--fg: var(--ink)`), largura máxima ~44rem, tipografia de `tokens.css`, tabelas com rolagem horizontal no mobile, link "← Voltar ao site" para `/` no topo. Sem cores literais novas.

## 4. SEO
- `Base.astro`: adicione nas Props `ogImage?: string` (padrão `/og/rov-og.jpg`) e no `<head>`: Open Graph (`og:type` website, `og:locale` pt_BR, `og:site_name` "ROV Soluções Inteligentes", `og:title`, `og:description`, `og:url` canônica, `og:image` absoluta, `og:image:width` 1200, `og:image:height` 630, `og:image:alt`), Twitter card `summary_large_image`, `<link rel="icon">` só se existir arquivo (não crie favicon agora) e o componente `JsonLd`.
- `JsonLd.astro`: um `<script type="application/ld+json">` com `@graph` contendo `Organization` e `LocalBusiness` (nome "ROV Soluções Inteligentes", `legalName` da razão social, url, email, `address` com rua, bairro, cidade Uberlândia, UF MG, CEP, país BR, `areaServed` BR). **Sem telefone** (regra da SPEC até o Tony liberar). Use `set:html={JSON.stringify(dados)}`. Dados vêm de `src/config/site.ts` e `rov.config.json`, nunca hard-coded.
- `robots.txt.ts`: endpoint estático que libera tudo e aponta `Sitemap: <siteUrl>/sitemap-index.xml`.
- `scripts/make-og.mjs`: com `sharp`, gera `public/og/rov-og.jpg` (1200×630, JPEG qualidade 82) a partir de `assets/keyframes/from-video/L0-inicio.png` (recorte `cover`), com um véu azul translúcido na metade esquerda e texto em SVG sobreposto: "ROV" grande (fonte serifada; use `font-family="Cormorant Garamond, serif"` com fallback), e o título do hero "Quem lidera, chega primeiro." (com "primeiro." em `#FF6A00`) + o rótulo "Agentes de IA no WhatsApp". Leia os textos de `src/content/copy.ts` via import (o Node 22 executa `.ts` com type stripping) ou repita-os com comentário apontando a fonte. Rode o script e confira que o arquivo foi gerado.

## Critério de pronto
- `npm run build` sem erro/aviso e `npm run check` com 0 erros e 0 avisos (rode na worktree; `node_modules` é um link).
- `dist/privacidade/index.html` existe com o texto da política e os `{{…}}` todos substituídos (nenhum `{{` sobrando).
- `dist/robots.txt` existe; `dist/index.html` tem as tags OG e o JSON-LD válido (rode `node -e` para fazer `JSON.parse` do conteúdo do script).
- `public/og/rov-og.jpg` existe com 1200×630.
- Ao terminar, responda só com a lista de arquivos criados/alterados e o resultado das verificações.
