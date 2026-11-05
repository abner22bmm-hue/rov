# Banca rodada 1 - Hacker

## 1. Resumo
- Nenhum segredo no código, no histórico do git nem no `dist/`. `npm audit` (online e offline): 0 vulnerabilidades. Formulário seguro: nenhuma injeção, link do WhatsApp bem escapado, sem JS nada vai para a URL.
- Nada GRAVE ou ALTO. O ponto mais relevante é que a CSP é fraca onde importa (`script-src 'unsafe-inline'`, `connect-src https:`) e, aplicada de verdade, gera 13 violações de fonte a cada carregamento.
- O webhook do formulário está vazio no build. Se for configurado, ele é público por natureza (PUBLIC_) e precisa de defesa no lado do servidor.

## 2. Achados

### MÉDIO - CSP com `'unsafe-inline'` em script-src e `connect-src https:` aberto
- O que: `vercel.json` (linha da CSP) permite qualquer script inline e conexões a qualquer HTTPS. Um XSS futuro seria executável e poderia exfiltrar dados para qualquer domínio. Hoje não achei vetor de XSS: não há `innerHTML`/`eval`/`document.write` em `src/`, e o conteúdo digitado nunca é inserido no DOM.
- Evidência: o HTML tem 3 `<script>` inline: o JSON-LD (não executa, não precisa de CSP), um de 248 bytes (estático, dá para usar hash) e um módulo inline de 1804 bytes (o script do header, que o Astro embute e cujo hash muda a cada build).
- Correção: (a) usar `security.csp` do Astro (gera hashes no build) ou trocar por hashes `sha256-...` calculados no build; (b) restringir `connect-src` a `'self'` mais a origem exata do webhook, quando existir; (c) manter `style-src 'unsafe-inline'` (há 18 atributos `style=` e estilos via JS, risco menor).
- Não bloqueia: a CSP não tem brecha explorável hoje.

### MÉDIO - A CSP bloqueia fontes `data:` (13 violações por carga, ruído no console)
- Reproduzir: servir `dist/` aplicando o header da CSP do `vercel.json` (fiz via interceptação no Playwright) e abrir `/`. Resultado: 13 eventos `securitypolicyviolation` com `font-src data` e 13 avisos "Loading the font 'data:font/woff2...' violates CSP".
- Causa: o Vite embute subsets pequenos de Plus Jakarta Sans e JetBrains Mono (cirílico e vietnamita) como `data:` em `dist/_astro/Base.Cf2atH6_.css`. Esses subsets não são usados em português, então o visual não quebra. Mesmo assim, a produção real (Vercel) terá esse erro em todo carregamento, e o preview local não mostra porque não aplica o `vercel.json`.
- Correção: acrescentar `data:` ao `font-src`, ou `vite.build.assetsInlineLimit: 0` em `astro.config.mjs`. A segunda opção é melhor, porque não afrouxa a CSP.
- Fora isso, a CSP não quebrou nada: o formulário enviou normalmente, sem outras violações (imagem, mídia, worker, canvas).

### MÉDIO (condicional) - Webhook de leads, se for configurado
- `src/config/site.ts` lê `import.meta.env.PUBLIC_LEAD_WEBHOOK`. Toda variável PUBLIC_ vai literalmente para o bundle. Hoje está vazio (não há `.env*`, nem a URL no `dist/`), então não há exposição agora.
- Quando o Tony colocar uma URL, qualquer pessoa poderá ler e fazer POST direto, sem passar pelo site: spam, leads falsos, inundação ou custo no serviço. `formulario.ts` só aceita URL `https://` e envia JSON `{nome, whatsapp, negocio, origem, data}`, sem token.
- Correção: não colocar nenhum token de API na URL. Usar um endpoint com limite de taxa, validação de tamanho e campos no servidor, e um honeypot ou captcha invisível se houver abuso. Documentar isso em DECISIONS.md. Se preferir, deixar o webhook desligado e usar só o WhatsApp.

### BAIXO - Link do WhatsApp na privacidade
- Em `/privacidade/`, o texto extraído mostra "pelo WhatsApp ." (o número aparece vazio no resumo, na parte "Você pode pedir ... pelo e-mail contato@rov.ia.br ou pelo WhatsApp"). Parece um link cujo texto não aparece ou depende de marcação. Conferir em `src/pages/privacidade.astro` se o número foi renderizado.

### BAIXO - Cabeçalhos
- HSTS sem `preload` (opcional). Falta `Cross-Origin-Opener-Policy: same-origin` (opcional, defesa em profundidade). `X-Frame-Options: DENY` e `frame-ancestors 'none'` estão corretos e redundantes.
- O `form-action` permite wa.me/api.whatsapp.com, mas o formulário nunca envia nativamente (ver abaixo), então é inofensivo.

## Testes feitos (evidência)
Servi `dist/` (porta 4562) e rodei Playwright 1440x900 com a CSP do `vercel.json` aplicada. O encerramento foi pelo PID.
- Campos vazios: "Diga como podemos te chamar.", foco no nome, nada enviado, URL inalterada.
- Telefone inválido ("123"): mensagem de erro do WhatsApp; a máscara deixou "(12) 3". Nada enviado.
- `<script>alert(1)</script>"><img src=x onerror=alert(2)>&text=EVIL&phone=1` em nome e negócio: nenhum `alert`, nenhum diálogo, nada inserido no DOM. O link gerado foi `https://wa.me/5534999973777?text=...` com **um único parâmetro** (`text`): `<`, `>`, `"`, `&` saíram como `%3C %3E %22 %26`, e `&text=EVIL` virou `%26text%3DEVIL`. Não há injeção de parâmetros. Quebras de linha e caracteres de controle são trocados por espaço (`limpar`).
- Texto enorme: o nome é limitado a 80 caracteres (`maxlength` e `slice`). Forcei 10.000 caracteres no campo "negócio" via JS (ignorando o `maxlength`): o envio cortou em 160, e a URL final ficou com cerca de 800 caracteres.
- Emoji: 200 emojis no nome cortaram em 80 (cerca de 40 emojis, por pares substitutos); o link ficou válido e escapado. Não houve quebra em par substituto visível.
- Envio duplo (`dblclick` mais clique forçado): abriu o WhatsApp **uma vez** (`enviando` trava e o botão fica `disabled`).
- Sem JavaScript: o `<fieldset data-campos disabled>` já vem desabilitado no HTML, então nenhum campo é submetido e nenhum dado vai para a URL (`method="get" action=""` fica sem efeito). O `<noscript>` mostra o link para o WhatsApp com texto fixo.
- Links externos: todos os `wa.me` com `target="_blank"` têm `rel="noopener noreferrer"`. Os links do header e do rodapé que não abrem em outra aba não têm `target`. O código de `Botao.astro`, `Rodape.astro` e `Prova.astro` também aplica `noopener noreferrer`. `window.open` ainda zera `opener`.
- Segredos: `grep` por chaves e tokens em `src/ scripts/ vercel.json package.json astro.config.mjs rov.config.json`, em `dist/` e no histórico do git (`git grep`): nada. `.env*` está no `.gitignore` e não existe. Não há `.map` no `dist/`. Os URLs no `dist/` são só wa.me, schema.org, w3.org, gov.br/anpd e rov.ia.br.
- `npm audit`: found 0 vulnerabilities (online e `--offline`).
- Privacidade (`/privacidade/`): coerente com o formulário. Lista nome, WhatsApp e "o que sua empresa vende", base legal, prazo de 12 meses, diz que não há ferramentas de análise nem cookies de publicidade e que o webhook só existe "se configurado". Falta mencionar explicitamente que a mensagem pronta passa pelo WhatsApp/Meta (a seção de transferência internacional cita fornecedores nos EUA; não verifiquei se o WhatsApp consta).

## 3. O que está bom
- Escape correto (`encodeURIComponent`, `preencher` com função, limite de tamanho e remoção de controle no cliente).
- Sem sink de XSS em todo o código (`innerHTML`, `eval` e afins).
- Sem segredo, sem source map, 0 vulnerabilidades de dependência, versões fixadas no `package.json`.
- Formulário degrada com segurança sem JS e não envia envio duplo.
- Cabeçalhos presentes: nosniff, Referrer-Policy, Permissions-Policy, XFO, HSTS, `frame-ancestors`, `object-src 'none'`, `base-uri 'self'`.
