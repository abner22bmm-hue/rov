# Banca rodada 1 - Chefe

## 1. Veredito

**REPROVADO.** A regra fixa 10 (contraste AA e navegação por teclado) falha de forma comprovada em três pontos (hero ao rolar, módulos/problema e modo movimento reduzido) e o teclado não chega ao FAQ nem ao formulário; segurança e código não têm nada grave.

Conferi a evidência (JPEGs) e o código. Os achados do Usuário mais velho se sustentam: em `c-desk-450.jpg` o título e o parágrafo do hero estão azul-marinho sobre halo azul-marinho; em `c-desk-9000.jpg` o link "Quero ver qual combina..." some no céu; em `rm2-desk-10500.jpg` o texto de "Vamos conversar?" é branco sobre azul-claro. Hacker e Programador sênior não têm item grave ou alto. O falso positivo do Hacker sobre "pelo WhatsApp ." na `/privacidade` está descartado (nota do orquestrador).

## 2. Lista única de correções

### Bloqueiam (grave/alto)

**B1. ALTO - Hero ao começar a rolar: texto escuro sobre véu escuro (1,6 a 2:1)**
- Onde: `src/scripts/engine/motor.ts:365-371` (`aplicarTema` troca `data-theme` para `dark-on-light` quando o S1 começa) e `src/components/sections/Hero.astro:62-90` (`.hero__texto::before`, véu fixo rgba(4,30,62,.64) que não muda com o tema).
- Causa: o tema do texto troca para escuro enquanto o véu continua marinho. Título 1,62:1, parágrafo 1,77:1, botão secundário 1,8-2,0:1 (desktop e celular).
- Correção: no hero, fixar o texto em branco (`color: var(--fg)`) e o botão de contorno com borda e texto claros enquanto o véu existir, ignorando `data-theme`; e fazer o véu (`.hero__texto::before`) e o `.hero__texto` sumirem juntos (opacity) até o tema virar, de modo que nunca haja texto escuro sobre véu escuro. Alternativa: o véu seguir o tema (claro quando `dark-on-light`). Escolher uma só.
- Origem: Usuário mais velho, achado 1.

**B2. ALTO - Módulos (saída) e Problema (entrada): texto branco sobre céu claro ou vidro fraco (1,4 a 3,4:1)**
- Onde: `src/styles/tokens.css:29` (`--glass-card` 42%), o link-texto "Quero ver qual combina..." da seção Módulos (`src/components/sections/Modulos.astro`), o título e os cards da seção Problema (`Problema.astro`), classe `.veu` em `src/styles/base.css`.
- Medido: link 1,38-1,63:1 e parágrafo 2,17:1 em y≈9000; título do Problema 2,34:1 (desktop, y≈4500) e 1,75:1 (celular, y≈4050); cards 2,8-3,4:1.
- Correção: `--glass-card` dos capítulos azuis com alfa de pelo menos 0,60; o link "Quero ver qual combina..." vira botão (fundo sólido ou vidro escuro) ou ganha `.veu` forte; `.veu` mais opaco em títulos e parágrafos soltos dessas duas seções, sobretudo nas faixas de transição.
- Origem: Usuário mais velho, achados 2 e 8 (juntados: o 8 é a mesma família, só 4,1-4,3:1 em repouso; sobe junto com este).

**B3. ALTO - `prefers-reduced-motion`: texto sobre keyframes claros e placeholders S5-S9 (1,5 a 2,9:1) e emenda dura entre imagens**
- Onde: `src/components/ui/Secao.astro` (fundo estático e `tema-claro`), `src/lib/filme.ts:57` (`temaEstatico`), `src/pages/index.astro` (regras de `.fundo-estatico`).
- Medido: "Quem constrói o seu agente..." e "Abner" 1,6-2,1:1; "30 minutos, sem compromisso..." 2,4-2,9:1; respostas do FAQ 1,5-2,1:1; "Prefere falar direto?" ~1,6:1. A regra 9 manda mostrar keyframes parados, e a 10 vale em qualquer modo.
- Correção: no modo reduzido (e no `motor-parado`/sem JS), cada `Secao` ganha um véu de camada inteira (`::before` com azul-marinho ~0,55-0,65, ou vidro mais opaco) que garanta 4,5:1 em qualquer keyframe. Suavizar a emenda entre keyframes com um fade de 300-400 ms (ou degradê de 15% na borda).
- Origem: Usuário mais velho, achado 3.

**B4. ALTO - Teclado não chega ao FAQ nem ao formulário (regra 10: navegação por teclado)**
- Onde: `src/scripts/effects/entradas.ts:47-56` (`autoAlpha: 0` deixa `visibility: hidden` nos itens de seções fora de vista); `src/components/ui/Header.astro` (âncoras).
- Rebaixado de MÉDIO para ALTO pelo orquestrador-chefe: a regra fixa 10 exige navegação por teclado, e quem só usa teclado não consegue enviar o formulário (o CTA principal do funil). Só se chega por Enter num "Agendar diagnóstico".
- Correção: não esconder com `visibility` o que contém foco possível: usar só `opacity` (sem `autoAlpha`) para o FAQ (`summary`) e o formulário, ou ouvir `focusin` no `document` e, ao receber foco em alvo escondido, rolar até ele e pôr `autoAlpha: 1` no bloco. Ao ativar âncora, mover o foco para o `h2` da seção.
- Origem: Usuário mais velho, achado 5.

### Melhorias sugeridas (médio/baixo, não bloqueiam)

Médios, em ordem:

1. **MÉDIO - Letras pequenas** (13 px em rótulos CAP., "Para:", "visto há 14 h", "role para ver como"; kicker "Agentes de IA no WhatsApp" em 13 px mono sobre a marca-d'água). `src/styles/tokens.css:56-57` (`--fs-label` .8125rem, `--fs-small` .9375rem) e `--fs-body` 1.0625rem. Corrigir: label ≥ 1rem, corpo 1.125rem; kicker do hero ≥ 1rem. Era ALTO no relatório; rebaixado porque não há regra de tamanho no CLAUDE.md, mas vale fazer junto com B1 (kicker). (Usuário mais velho 4)
2. **MÉDIO - Cache `immutable` de 1 ano em URLs sem hash** (`vercel.json` linhas dos headers `/frames`, `/video`, `/keyframes`; `src/scripts/engine/manifest.ts:55-60`). Ao trocar um vídeo existente, quem já visitou vê o antigo. Corrigir: hash de 8 caracteres no caminho (`S1-<hash8>/0001.webp`) via `scripts/extract-frames.mjs`. Fazer antes de o Tony trocar vídeos. (Programador A1)
3. **MÉDIO - CSP: `script-src 'unsafe-inline'` e `connect-src https:`** (`vercel.json`, header CSP). Duplicata de Hacker e Programador A8. Corrigir: `security.csp` do Astro (hashes) ou hashes `sha256-` no build; `connect-src 'self'` + origem exata do webhook quando existir. Sem vetor de XSS hoje, por isso não bloqueia. (Hacker; Programador A8)
4. **MÉDIO - CSP bloqueia fontes `data:`** (13 violações por carga) se a CSP for aplicada como está. Corrigir: `font-src 'self' data:` ou impedir o inline das fontes no build. Sem isso, a CSP real da Vercel gera ruído e pode derrubar fontes. (Hacker)
5. **MÉDIO - Webhook `PUBLIC_LEAD_WEBHOOK`** vai para o bundle (`src/config/site.ts`); hoje vazio. Quando configurar: endpoint com limite de taxa e validação no servidor, sem token na URL, e registrar em DECISIONS.md. (Hacker)
6. **MÉDIO - Menu do celular não trava o scroll e o painel é translúcido** (`src/components/ui/Header.astro`, `#gaveta`): `lenis.stop()` ao abrir/`start()` ao fechar e fundo mais opaco. (Usuário confuso 1)
7. **MÉDIO - Clique duplo no WhatsApp abre 2 abas** (`src/components/ui/Botao.astro`): debounce de ~800 ms nos links externos de WhatsApp. (Usuário confuso 2)
8. **MÉDIO - Flash branco na transição fio -> campo** (`src/scripts/engine/transicao.ts`, `nuvens.ts`): limitar a opacidade da nuvem a ~0,85 ou usar azul-claro. (Usuário confuso 3)
9. **MÉDIO - Celular deitado (844x390): botões do hero abaixo da dobra**: `@media (max-height: 500px)` em `Hero.astro` reduzindo ROV e título. (Usuário confuso 4)
10. **MÉDIO - "role para ver como" termina no meio da frase** (`src/content/copy.ts:29`; também no SPEC). Duplicata de Usuário confuso 5, Usuário mais velho 7. Corrigir para "role para ver como funciona" nos dois lugares.
11. **MÉDIO - "perguntar" em cursiva fina laranja no título do FAQ**: usar a fonte do título em negrito. (Usuário mais velho 6)
12. **MÉDIO - Configuração morta e "duas fontes da verdade"** em `src/config/motion.ts` (`maxDecodedChapters`, `posterBreath`, `transitions.heroLockMs/flashInMs/flashOutMs`) com literais em `motor.ts:92` e `transicao.ts:55-58`; apagar ou ligar. (Programador A2)
13. **MÉDIO - Conta de "cover" copiada em 3 lugares** com tamanho de quadro fixo (`pintor.ts`, `effects/orange-trail.ts:84-92`, `effects/signal-rings.ts:35-44`): exportar `retanguloCover` do engine e usar `manifest.sizes`. (Programador A3)
14. **MÉDIO/BAIXO - `pararEfeitos()` nunca chamado** (`src/pages/index.astro:104`; `motor.ts:73-78`): chamar junto com `destruir()`. (Programador A4)

Baixos:
- Mensagem de erro do formulário repetida (sob o campo e no rodapé do cartão), foco no campo errado após clique duplo, divisor "✦ ✦ ✦" sem função, campo "O que sua empresa vende?" sem exemplo (Usuário confuso 6; Usuário mais velho 9).
- Header em 195 px de largura: botão "Falar com a ROV" quebra em 3 linhas (Usuário mais velho 10).
- Três rótulos de contato diferentes: só observação (Usuário confuso 7).
- Cabeçalhos: `Cross-Origin-Opener-Policy`, HSTS `preload` (Hacker); privacidade deve dizer que a mensagem passa pelo WhatsApp/Meta (Hacker).
- Listeners do `Header.astro:57-108` sem remoção; `rAF` sem id em `transicao.ts:animar` (Programador A5).
- Fontes: importar só `latin-*.css` do fontsource, CSS cai pela metade (Programador A6).
- `_legado/` e `midia-originais/` (74 MB no git) fora da estrutura: registrar em DECISIONS.md (Programador A7).
- Descartado: "pelo WhatsApp ." sem número na `/privacidade` (falso positivo; é link `wa.me`).

## 3. Critérios de pronto dos itens bloqueantes

**B1 (hero).** Em 1440x900 e 390x844, com `rovMotor.lenis.scrollTo(y,{immediate:true})` em y = 0, 150, 300, 450, 600, 900: contraste p95 do fundo atrás de cada texto do hero (rótulo, título, parágrafo, os dois botões, "(abre em nova aba)") >= 4,5:1 (texto grande do título >= 3:1), medido com o mesmo método do relatório (texto escondido, foto da caixa, p95 do claro). Nenhum quadro em que a cor do texto e a do véu sejam ambas escuras. Screenshots `c-desk-450` e `c-mob-450` refeitos mostram o texto legível.

**B2 (módulos e problema).** Mesmo método, desktop e celular, em y = 4050, 4500, 6750, 8550, 9000 (e a cada 450 px de 3600 a 9900): todo texto com opacidade > 0,9 tem p95 >= 4,5:1; o link "Quero ver qual combina..." >= 4,5:1 (ou é botão); cards >= 4,5:1 em repouso. Revisão visual de `c-desk-9000`, `c-desk-4500`, `c-mob-4050`.

**B3 (movimento reduzido).** Com `prefers-reduced-motion: reduce`, desktop e celular, cada uma das 12 seções em repouso (rolagem até o topo de cada `section` e a 55% dela): todo texto >= 4,5:1 (p95), incluindo "Abner", "Fundador da ROV", subtítulo do contato, respostas do FAQ e "Prefere falar direto?". Sem emenda reta visível entre keyframes (fade ou degradê). Continua sem vídeo de scroll (só pôsteres/keyframes em `frames/`).

**B4 (teclado).** Com Tab a partir do topo, sem mouse, o foco passa por todo `summary` do FAQ e por nome, WhatsApp, negócio e botão de enviar do formulário, nessa ordem, e o elemento focado fica visível na tela (a página rola até ele). Teste automatizado: 0 elementos focáveis com `visibility:hidden` quando recebem foco; formulário enviável só com teclado (Tab, preencher, Enter) em desktop e celular. Foco visível mantido.

**Regressão (todos).** `npm run build` e `npm run check` sem erros; Lighthouse mobile Performance >= 85, Acessibilidade 100; console sem erros na rolagem completa; screenshots 1440x900 e 390x844 refeitas em `qa/screenshots/` e revisadas.
