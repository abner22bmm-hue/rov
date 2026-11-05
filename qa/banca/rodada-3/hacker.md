Não foram encontradas novas falhas de segurança, vazamento de credenciais ou injeções exploráveis no build testado.  
A suíte completa de regressão para B1–B4 foi executada com 36 aprovações em 36 testes (390 px, 768 px e 1440 px), sem regressões.  
Os itens previamente catalogados (M6, L1 e M18) mantiveram comportamento idêntico sem agravamento e não foram recontados.  

**Novos achados: GRAVE 0 | ALTO 0 | MÉDIO 0 | BAIXO 0.**

---

### Regressão B1–B4 — nada encontrado de defeito ou regressão
- **O que foi testado:** Execução da suíte automatizada `qa/tests/regressao-rodada2.mjs` cobrindo B1 (contraste no hero com `reduce` e `no-preference`), B2/B4 (abertura por âncora direta em `#problema`, `#a-rov`, `#como-funciona`, `#solucoes`, `#por-que`, `#pra-quem` e `#contato`, percurso preso em `.cena--mobile-topo` e reposicionamento pós-layout) e B3 (ativação dinâmica de movimento reduzido em y=1300, y=6000 e y=12000), nas larguras 390 px, 768 px e 1440 px.
- **Evidência:** 36 de 36 testes passaram com código 0 de saída; ausência de erros de página no console; seções reveladas com opacidade ≥ 0,95 no pouso. Relatório e medidas em `/tmp/banca-hacker/hacker-audit-results.json`.

---

### 1. Chaves, tokens e segredos — nada encontrado
- **O que foi testado:**
  - Histórico git e versionamento: busca por arquivos de ambiente via `git log --all --name-status -- '*.env*'` (nenhum resultado) e `git status --ignored` (apenas `node_modules` ignorado).
  - Varredura de segredos no código-fonte (`src/`, `scripts/`, `public/`) e no bundle servido (`/home/user/banca-servidor/dist` e `http://localhost:4100`): 1.365 arquivos inspecionados com expressões regulares para chaves privadas, tokens AWS (`AKIA...`), GitHub (`ghp_...`), Slack, senhas e variáveis `PUBLIC_`, `VITE_` e `NEXT_PUBLIC_`.
  - Sourcemaps: busca por arquivos `.map` e comentários `sourceMappingURL` em `dist/`.
- **Resultado:** Nenhuma credencial ou chave privada exposta. A única referência encontrada é `PUBLIC_LEAD_WEBHOOK` em `src/config/site.ts:41` (variável de ambiente opcional para webhook público de leads, sem chave, atualmente com valor vazio `""`). Nenhum mapa de fonte (`.map`) está publicado ou referenciado no bundle servido.
- **Evidência:** Arquivos inspecionados e relatório em `/tmp/banca-hacker/hacker-audit-results.json` e `/tmp/banca-hacker/edge-form-results.json`.

---

### 2. Formulário de contato — nada encontrado de XSS ou injeção de parâmetros
- **O que foi testado:**
  - **Injeção de tags e XSS:** Envio de cargas maliciosas (`<script>alert(1)</script>`, `"><img src=x onerror=alert(1)>`, `"><svg/onload=alert(2)>`). O formulário trata os campos via `.textContent` no DOM e sanitiza a montagem da URL via `encodeURIComponent` na função `linkWhatsApp` (`src/config/site.ts:58`). Nenhum script foi executado (`isXssExecuted: false`).
  - **Sobrecarga de texto (100 mil caracteres):** Campos `nome` e `negocio` foram preenchidos com 100.000 caracteres cada. O corte rígido em 80 e 160 caracteres (`src/scripts/effects/formulario.ts:16`) limitou o tamanho imediatamente, sem travamento de interface ou estouro de memória.
  - **Caracteres de controle:** Caracteres nas faixas `\u0000-\u001F` e `\u007F-\u009F` são removidos por regex (`CONTROLE`), unificados com espaços e filtrados por `trim()`.
  - **Burlar validação client-side via DevTools:** Remoção dos atributos HTML5 (`required`, `maxlength`, `pattern`, `novalidate`) e submissão forçada via `form.requestSubmit()`. A validação JavaScript em `formulario.ts` manteve o bloqueio e sinalizou `aria-invalid="true"` para campos vazios, telefone curto, DDD inexistente e números compostos por dígitos repetidos (`999999999`).
  - **Envios rápidos e concorrência:** Duplo clique e 20 submissões simultâneas disparam apenas uma ação, sendo contidas pela flag `enviando = true` e desativação do botão de envio (`ocupado(true)`). O comportamento de revalidação de campos após reset com o formulário esvaziado corresponde ao item já conhecido M18 (sem agravamento).
  - **Emoji e pares substitutos (L1):** Confirmada a reprodução do item L1 via manipulação de DOM/DevTools (79 caracteres + emoji de 2 unidades UTF-16 cortado na posição 80 gerando `URIError: URI malformed`). Por exigir injeção artificial via console e não ocorrer na digitação regular, mantém-se como BAIXO sem alteração.
  - **Destino dos dados:** O formulário gera uma URL estrita para `https://wa.me/5534999973777?text=...`, com o número higienizado apenas com dígitos (`replace(/\D/g, '')`). No desktop, abre em nova aba anulando o `opener` (`janela.opener = null`, mitigando reverse-tabnabbing). No mobile (largura < 820 px), utiliza `location.assign` na mesma aba. A função de webhook (`enviarWebhook`) restringe a chamada exclusivamente para URLs que comecem com `https://`, omite credenciais (`credentials: 'omit'`) e opera sob timeout de segurança via AbortController de 6 segundos.
- **Evidência:** Testes automatizados com Playwright em `/tmp/banca-hacker/edge-form-test.mjs`, prints `/tmp/banca-hacker/edge-emoji-screenshot.png` e `/tmp/banca-hacker/double-click-screenshot.png`.

---

### 3. Endpoints, links externos e redirecionamentos — nada encontrado
- **O que foi testado:**
  - Requisições HTTP diretas para caminhos sensíveis: `/.env`, `/.env.local`, `/.git/HEAD`, `/.git/config`, `/.gitignore`, `/package.json`, `/rov.config.json`, `/vercel.json`, `/tsconfig.json`, `/api`, `/api/lead`, `/api/contato`, `/admin`, `/wp-admin`, `/wp-login.php`, `/server-status`. Todos responderam com status **404 Not Found**.
  - Parâmetros de redirecionamento aberto (`/?redirect=https://evil.com`, `/?url=https://evil.com`, `/?next=https://evil.com`): nenhuma resposta realizou redirecionamento (status 200 servindo a home).
  - Links externos: todos os links `<a>` na página principal e em `/privacidade/` com `target="_blank"` contêm rigorosamente `rel="noopener noreferrer"`.
- **Evidência:** Requisições gravadas em `/tmp/banca-hacker/hacker-audit-results.json`.

---

### 4. Cabeçalhos de segurança (vercel.json) — nada encontrado além dos já catalogados
- **O que foi avaliado:**
  - O arquivo `vercel.json` define cabeçalhos para o deploy na Vercel: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`, `X-Frame-Options: DENY`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
  - A CSP contém proteções essenciais como `frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'` e restrição de `form-action` ao domínio local e ao WhatsApp.
  - A presença de `'unsafe-inline'` em scripts e `connect-src https:` permanece como apontado no item MÉDIO **M6** (`melhorias-sugeridas.md`), sem novas alterações no arquivo desde a primeira rodada. A ausência de aplicação de cabeçalhos no servidor estático local de preview (porta 4100) é esperada pela arquitetura.
- **Evidência:** Histórico de commits de `vercel.json` e análise estática documentada em `/tmp/banca-hacker/RELATORIO-RODADA-3.md`.

---

### 5. Dependências e npm audit — nada encontrado: 0 vulnerabilidades
- **O que foi testado:** Execução de `npm audit` completo e `npm audit --omit=dev` no repositório com as dependências instaladas.
- **Resultado:** **0 vulnerabilidades conhecidas** encontradas em 371 dependências avaliadas (201 de produção, 121 de desenvolvimento e 76 opcionais). Versões principais: Astro 7.4.5, GSAP 3.15.1, Lenis 1.3.27, marked 18.1.3, sharp 0.35.5 e TypeScript 6.0.3.
- **Evidência:** Registro em `/tmp/banca-hacker/hacker-audit-results.json`.

---

Todos os scripts, capturas de tela e logs de teste foram salvos em `/tmp/banca-hacker/` (`RELATORIO-RODADA-3.md`, `hacker-audit-results.json`, `edge-form-results.json`). O repositório permanece limpo e o servidor na porta 4100 mantido ativo.
