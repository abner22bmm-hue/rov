# Banca rodada 2 - Hacker

## 1. Resumo
- Nada GRAVE ou ALTO. Nenhuma regressão de segurança nas correções da rodada 1. `npm audit`: 0 vulnerabilidades.
- Com a CSP real do `vercel.json` aplicada no Playwright (desktop e celular, rolagem completa, envio do formulário): 0 violações e 0 erros ou avisos no console. O item "fontes data:" da rodada 1 está resolvido (canário confirmou que a CSP estava ativa).
- Seguem abertos, sem bloquear, os itens de CSP (`script-src 'unsafe-inline'`, `connect-src https:`) e do webhook público.

## 2. Achados

### MÉDIO (continua) - CSP com `'unsafe-inline'` em script-src e `connect-src https:`
- Melhorou: o HTML agora tem só 3 scripts de módulo externos (`/_astro/*.js`), o JSON-LD (dado, não executa) e um `<script>` inline estático. Dá para tirar o `'unsafe-inline'` com um hash fixo desse único bloco. Sem vetor de XSS hoje: não há `innerHTML`, `eval`, `document.write` nem `insertAdjacentHTML` em `src/`.
- Correção: `script-src 'self' 'sha256-...'` e `connect-src 'self'` mais a origem exata do webhook quando existir. `vercel.json`, header CSP.

### MÉDIO (condicional, continua) - `PUBLIC_LEAD_WEBHOOK` vai para o bundle
- Vazio hoje. Quando preenchido, é público: usar endpoint com limite de taxa e validação no servidor, sem token na URL (`src/config/site.ts`, `src/scripts/effects/formulario.ts`).

### BAIXO - Cabeçalhos opcionais
- Sem `Cross-Origin-Opener-Policy: same-origin` e sem `preload` no HSTS. A privacidade ainda não diz que a mensagem passa pelo WhatsApp/Meta.

### BAIXO (informativo) - `?v=` e cache `immutable`
- Sem risco. O valor é um sha1 cortado em 10 caracteres hexadecimais, gerado no build (`scripts/extract-frames.mjs`) e lido de `/frames/manifest.json`, mesma origem. Conferi todos os `?v=` do manifest: todos casam `^[0-9a-f]{10}$`. O valor nunca vem da URL da página nem de entrada do usuário, então não há injeção. Os servidores estáticos ignoram a query, então um `?v=` arbitrário só cria outra chave de cache para quem pedir essa URL; não envenena a URL canônica. Os trechos S5-S9 não têm `rev`: o código trata `rev` ausente sem `?v=`.

## Verificações (evidência)
Preview em 127.0.0.1:4571 (encerrado pelo PID). Playwright com o header CSP do `vercel.json` injetado em toda resposta de mesma origem. Scripts em `/tmp/.../scratchpad/h.js` e `s.js`, fora do projeto.
- **CSP real:** `securitypolicyviolation` = `[]` e console sem erro nem aviso, em 1440x900 e 390x844 (`isMobile`), depois de rolar toda a página em passos de 500 px e de enviar o formulário. Canário: carregar uma fonte `data:` com a mesma CSP gera `font-src`, então o instrumento detecta violação. `grep data:font dist/_astro/*.css` não acha nada (`assetsInlineLimit: 0` em `astro.config.mjs`).
- **Botões (`Botao.astro`):** os 3 links `target=_blank` renderizados têm `rel="noopener noreferrer"`. O `rel` é montado com `Set`, mescla o que o chamador passar e sempre acrescenta noopener e noreferrer. O debounce usa só `preventDefault` do clique repetido em 800 ms e não mexe em `href`, `rel` nem `target`. Três cliques seguidos via `.click()` deram defaultPrevented `[false, true, true]`, ou seja, abre uma aba só (1 página nova), nos dois tamanhos. O `href` é fixo e vem de `config/site.ts`.
- **Formulário (desktop e celular):** nome com `<script>alert(1)</script>"><img src=x onerror=alert(2)>&text=EVIL&phone=1` e negócio com 10.000 caracteres forçados via JS. Zero diálogos. A URL final tem um único parâmetro (`text`), 428 caracteres: `<`, `>`, `"` e `&` saem como `%3C %3E %22 %26`, e `&text=EVIL` não vira parâmetro. O negócio foi cortado em 160. Nada é inserido no DOM. `window.open` com `opener = null` e fallback `location.assign`; no celular usa `location.assign`. O envio duplo segue travado por `enviando` e `disabled`.
- **Segredos:** grep por padrões de chave e token em `src/`, `scripts/`, `vercel.json` e `dist/` (HTML, JS, CSS): nada. Os resultados com "token" são tokens de CSS. Sem `.env*` e sem `.map`.
- **Cabeçalhos do `vercel.json`:** nosniff, Referrer-Policy `strict-origin-when-cross-origin`, Permissions-Policy (camera, microfone, geolocalização, pagamento e usb negados), X-Frame-Options DENY, HSTS, e CSP com `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'` e `form-action` restrito. Inalterados e corretos. O cache `immutable` fica só nas pastas de mídia e `/_astro/`; o HTML e o `manifest.json` (`fetch` com `no-cache`) não ficam imutáveis.
- **`npm audit`:** found 0 vulnerabilities.

## 3. O que está bom
- Todas as correções da rodada 1 que tocam a segurança estão em vigor e sem regressão; a CSP real roda limpa.
- Escape, limites de tamanho e `rel` seguros nos links externos, inclusive depois do debounce.
- Sem segredo, sem source map, 0 vulnerabilidades, sem sink de XSS.
- `?v=` vem só do build, em formato fixo e de mesma origem.
