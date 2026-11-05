# Banca rodada 2 - Chefe

## 1. Veredito

**APROVADO.** Nenhum item grave ou alto nos quatro relatórios. B1 a B4 da rodada 1 foram cumpridos e confirmados por medição independente (Usuário mais velho: contraste 0 falhas em 1132 caixas normais, 1035 reduzidas e 1569 na variante rápida; Programador sênior: `check` 0/0/0, console limpo, sem vazamento; Hacker: CSP real sem violações, 0 vulnerabilidades). O achado mais sério, o `focusin` que briga com as âncoras (Programador sênior 1+2), é MÉDIO nos dois relatórios que o descrevem: a navegação funciona e o alvo certo é alcançado, mas há um efeito colateral real. Conferi no código (`entradas.ts:161-181`, `motor.ts:105, 402, 494-499`) e o mecanismo procede. Como o orquestrador já tem a correção pronta e ela é pequena, ela deve entrar antes da entrega, mesmo sem bloquear.

Clarão branco: concordo com a nota do orquestrador. A nuvem branca é especificada no MOTION.md para esconder a troca vídeo/canvas, dura 250 + 400 ms, não passa de 3 por segundo (sem risco de fotossensibilidade) e a medição em rolagem de 20 s achou 1 cobertura, não 7. Fica como melhoria, decisão visual do Tony. Ponto de atenção: o Usuário mais velho mostra o texto do hero quase apagado durante a nuvem (`branco-m-433.jpg`), mas isso é momentâneo, de 0,6 s, e não é leitura em repouso; não viola a regra 10.

## 2. Situação de B1 a B4

- **B1 (hero, texto escuro sobre véu escuro): RESOLVIDO.** y = 0, 150, 300, 450, 600, 900 nos dois viewports sem falhas; `data-theme` coerente; texto branco sobre véu marinho (`s-d-450-2000.jpg`, `h-desk-450.jpg`, `h-mob-450.jpg`).
- **B2 (Módulos e Problema): RESOLVIDO.** Varredura a cada 150 px de 3600 a 9900, desktop e celular, tudo >= 4,5:1 em repouso, exceto um parágrafo a 4,38:1 em y=8700 (baixo, ver melhoria 4). O link virou pílula escura legível.
- **B3 (movimento reduzido): RESOLVIDO.** 0 falhas em 1035 e 1569 caixas; `rm-folha-d.jpg` mostra Abner, FAQ e "Prefere falar direto?" legíveis; sem emenda dura; sem vídeo de scroll.
- **B4 (teclado): RESOLVIDO.** 120 Tabs em desktop e celular, 0 foco em elemento `visibility:hidden`, 7 `summary` e os 4 campos do formulário alcançados na ordem; envio só com teclado funciona. Ressalva: a correção trouxe a regressão do item M1 abaixo.

## 3. Lista única de correções

### Bloqueiam (grave/alto)

Nenhuma.

### Melhorias sugeridas (médio/baixo, não bloqueiam)

Ordem da mais grave para a menos grave. Recomendo aplicar M1 antes da entrega (correção já pronta).

**M1. MÉDIO (quase alto) - `focusin` sobrescreve o `irPara` das âncoras e deixa `navegandoPorAncora = true`; clique em item parcialmente visível faz a página saltar.**
- Arquivos: `src/scripts/effects/entradas.ts:161-181` (`aoFocar`); `src/scripts/engine/motor.ts:105, 402, 494-499`.
- Efeito: depois de qualquer clique em âncora, a trava de rolagem da transição do hero (`motor.ts:402`) deixa de funcionar; a seção pousa a 1/3 da tela em vez do alinhamento do `irPara`; clicar num `summary` do FAQ cortado na borda faz a página saltar uns 565 px.
- Correção (a do orquestrador): em `aoFocar`, rolar só se `(e.target as HTMLElement).matches(':focus-visible')` e nunca para alvo com `tabindex=-1` da âncora; em `motor.ts`, timeout de segurança que zera `navegandoPorAncora` se outro `scrollTo` interromper o `irPara` (ou zerar também em `lenis.isScrolling === false`).
- Origem: Programador sênior, achados 1 e 2.
- Verificação sugerida: clicar "Como funciona", voltar ao topo e rolar pelo hero: `lenis.isStopped` deve voltar a ser `true` durante a transição; Tab continua chegando ao FAQ e ao formulário; clique de mouse em `summary` cortado não move o scroll.

**M2. MÉDIO - Clarão branco nas transições (hero<->S1, L2).** `src/scripts/engine/transicao.ts`, `nuvens.ts`, `src/config/motion.ts:105-106`. É comportamento especificado; se o Tony quiser suavizar: teto de opacidade ~0,7-0,85 ou azul-claro. Decisão visual, não corrigir sem aprovação dele. Origem: Usuário confuso 1; Usuário mais velho 1.

**M3. MÉDIO - CSP: `script-src 'unsafe-inline'` e `connect-src https:`.** `vercel.json`, header CSP. Agora só há um `<script>` inline estático: usar hash `sha256-` e `connect-src 'self'` mais a origem do webhook. Sem vetor de XSS hoje. Origem: Hacker.

**M4. MÉDIO (condicional) - `PUBLIC_LEAD_WEBHOOK` vai para o bundle.** `src/config/site.ts`, `src/scripts/effects/formulario.ts`. Ao preencher: endpoint com limite de taxa e validação no servidor, sem token na URL, registrar em DECISIONS.md. Origem: Hacker.

**M5. MÉDIO/BAIXO - "role para ver como" cortado.** `src/content/copy.ts:29` e SPEC.md: completar para "role para ver como funciona". Origem: Usuário confuso 4; Usuário mais velho 2 (repete a R1).

**Baixos**
- Parágrafo de Módulos a 4,38:1 em y=8700: reforçar `.veu` em `src/components/sections/Modulos.astro` (Usuário mais velho 3).
- Letra pequena: 12 px nos números 01-05 e "21:47", 13,5 px nos "✦"; corpo 17 px, melhor 18 px em `src/styles/tokens.css:60` (Usuário mais velho 4).
- Alvos pequenos no desktop: nav lateral 26x24 e link de privacidade com 21 px de altura (Usuário mais velho 5).
- Header em 195 px (zoom 200%): botão "Falar com a ROV" em 3 linhas (Usuário mais velho 6; repete a R1).
- Celular deitado muito baixo (740x360) corta 7 px do botão; `@media (max-height: 380px)` em `Hero.astro`; véu com borda reta em 667x375 (Usuário confuso 3).
- Formulário: foco vai ao campo errado após clique duplo no desktop; mensagem repetida em status e sob o campo (`src/scripts/effects/formulario.ts`) (Usuário confuso 2). No celular o envio troca a aba (`formulario.ts:198`); avisar no texto (Usuário mais velho 7).
- Menu x transição do hero: `lenis.start()` do menu e o do `.finally` (`motor.ts:412`) não se coordenam; `aria-label` do botão não reseta no caminho da âncora (`Header.astro` ~125) (Programador sênior 4).
- `opacity` sem `visibility`: itens ainda transparentes ficam clicáveis e lidos por leitor de tela; aceito como preço do B4 (Programador sênior 3).
- `rev` só do vídeo: mudar tamanho ou qualidade sem trocar o vídeo mantém a URL e o cache de 1 ano; registrar em DECISIONS.md ou incluir a config no hash. `manifest.json` cai no `immutable` do `vercel.json`, coberto pelo `no-cache` do fetch (Programador sênior 5).
- Código morto e acoplamento: `temManifest` sem uso; `temaAnterior()` duas vezes por quadro em `aplicarTema`; `pararEfeitos()` sem chamada no `destruir()`; listeners de `Header.astro` e `Botao.astro` sem remoção; cover copiado em `orange-trail` e `signal-rings` (Programador sênior 6).
- Lighthouse mobile oscilou 74-92 (mediana 85, no limite da meta 85) por carga de outros revisores; LCP e peso iguais aos da R1. Reavaliar em máquina ociosa antes da entrega final.
- Cabeçalhos opcionais: `Cross-Origin-Opener-Policy: same-origin`, `preload` no HSTS; privacidade informar que a mensagem passa por WhatsApp/Meta (Hacker).

## 4. Critérios de pronto para bloqueantes novos

Não há bloqueante novo. Para M1, que recomendo aplicar mesmo assim, o critério é: (a) clicar em #como-funciona, #perguntas e #contato e esperar 1,5 s deixa a seção alinhada como o `irPara` define, sem segundo movimento de rolagem; (b) depois de qualquer âncora, voltar ao topo e rolar a roda pelo hero faz `lenis.isStopped` ficar `true` durante a transição, como sem âncora; (c) Tab de ponta a ponta continua alcançando os 7 `summary` e os 4 campos do formulário, com o elemento visível; (d) clicar com mouse num `summary` cortado na borda não altera `scrollY`; (e) `npm run build` e `npm run check` sem erros.
