# Banca rodada 1 · revisão das correções B1, B2 e B3

**Veredito da revisão: APROVADA.** Os três itens ALTO estão resolvidos e verificados num build próprio, sem regressão bloqueante. Há problemas novos de severidade MÉDIO e BAIXO (abaixo) que não impedem a aprovação.

Método: `npx astro check` (0 erros, 0 avisos, 0 hints) e `npm run build` passaram. Servi `dist/` com `python3 -m http.server 4203`. Medi com Playwright. As evidências estão em `/tmp/revisor-r1/` (scripts `contr.cjs`, `b23.cjs`, `reg*.cjs` e as imagens). `node qa/tests/run.mjs` com `BASE_URL=http://localhost:4203` deu 169 OK. A única falha foi a das 8 âncoras da privacidade (M9, conhecida e fora do escopo). Resultado por suíte: links-seo 62/70, formulário 13/13, responsivo-acessibilidade 94/94.

## B1 · contraste do hero — RESOLVIDO (com ressalva)
Medi o pior caso entre o p95 e o p5 do fundo atrás de cada linha de texto. O fundo foi fotografado com o texto transparente. Foram 14 amostras ao longo do loop, a cada 0,8 s, e 3 amostras com `reducedMotion: 'reduce'`.

| Texto | 390 px (motor) | 1440 px (motor) | 390 px (reduzido) | 1440 px (reduzido) |
|---|---|---|---|---|
| subtítulo | 7,36 | 6,42 | 10,96 | 9,04 |
| "primeiro." (laranja, texto grande, meta 3) | 4,62 | 4,51 | 4,72 | 4,66 |
| botão secundário | 13,56 | 13,56 | 14,98 | 15,17 |
| título "Quem lidera, chega" | 5,25 | 5,68 | 8,16 | 9,05 |

Todos passam, e o mínimo anterior era 1,04 a 2,25. Não há rolagem horizontal: `scrollWidth` é igual a `innerWidth` em 390 e 1440. O console não teve erros.

Ressalva: o botão principal "Agendar diagnóstico" (branco sobre o laranja `#FF6A00`) mede **3,40:1** em todas as telas, e o texto tem ~16 px em negrito semibold. Isso não passa em AA (4,5:1). Não é regressão: o botão já estava assim e o veredito do chefe não o listava no B1. Já aparece como MÉDIO no relatório do usuário mais velho.

## B2 · âncora direta — RESOLVIDO
Abri cada URL numa aba nova (contexto novo) e esperei 3,5 s.

- `/#solucoes`: em 1440×900 pousa em y=29592, com os 19 elementos visíveis e opacos (título, 3 cards, nota e CTA). Em 390×844 pousa em y=26556, com 15 de 15 opacos.
- `/#por-que`, `/#como-funciona`, `/#perguntas` e `/#contato`: conteúdo inteiro em 1440 e em 390.
- `/#inicio`: y=0.
- Clique no menu do header: leva ao mesmo ponto, sem salto. A trajetória de scroll é monotônica até 29592 e fica estável.
- `replaceState` do header não dispara `hashchange`, então não há laço. Contei 7 navegações de frame no teste inteiro, sem repetição.
- Digitar `#contato` na barra (hashchange) pousa em y=48362 com o `#contato` no topo.

## B3 · reduzir movimento no meio da visita — RESOLVIDO
Rolei até y=1300, chamei `emulateMedia({reducedMotion:'reduce'})` e voltei ao topo, em 1440 e 390. `.hero__texto` e `.hero__scroll` ficam com `opacity:1; visibility:visible` e a classe `motor-ativo` sai. O mesmo vale para y=6000 e y=12000. Auditei todos os h1, h2, h3, p, li, a e button do `main`: **0 elementos escondidos** depois da troca, igual a carregar já em modo reduzido. Não houve erro no console.

## Problemas novos
- MÉDIO | `src/components/sections/Hero.astro` (`.hero__texto::before`) | O véu é uma faixa azul-escura com borda direita ainda visível, em torno de x≈770 px em 1440 e x≈365 px em 390, apesar do esfumado de 2 rem. Em 1280×720 ele sobrepõe a base do "R" do ROV gigante. Em 390 px ele escurece o corpo e as asas da andorinha. O comentário do próprio arquivo registra "Hero sem véu e sem sombra (pedido do Tony)", e o item B1 pedia "sem caixa dura". | Abrir `/` em 1280×720 ou 390×844 (prints `/tmp/revisor-r1/vp-1280.png`, `full-m.png`, `full-d.png`). | Esfumar também a borda direita (máscara radial ou degradê mais longo) e começar o véu abaixo da base do ROV. Se o Tony não quiser véu, usar só a tarja e o botão com fundo. Decisão estética do orquestrador, não bloqueia.
- MÉDIO | `Botao` principal no hero | "Agendar diagnóstico" mede 3,40:1 (texto pequeno semibold). Problema preexistente, citado na seção B1. | Medir o botão em qualquer viewport. | Escurecer o laranja do botão, por exemplo `#C95200` (≥4,5:1), ou usar texto grande ≥18,66 px em negrito.
- BAIXO | `src/scripts/effects/cenas.ts:278` (`pousarNaAncora`) | `decodeURIComponent` sem `try/catch`: um hash malformado dispara `URIError: URI malformed` não tratado no `hashchange`. Só o console reclama; a página continua funcionando e o carregamento com hash malformado não quebrou. | `location.hash = '#%E0%A4%A'` no console. | Envolver em `try/catch` e retornar.
- BAIXO | `#prova` (âncora direta) | Pousa no fim da cena de `#por-que` (a seção de prova divide a cena), com a prova fora da tela e 0 elementos visíveis em 1440. Não está no menu. Já era assim antes: o código do `irPara` não mudou para esse caso. | Abrir `/#prova` em 1440×900. | Fora do escopo; se virar link, tratar essa âncora como parte da cena de `por-que` ou rolar além do fim da cena.
- BAIXO | `hashchange` para `#inicio` | `location.hash='#inicio'` com a página rolada não leva ao topo (o `pousarNaAncora` sai cedo porque o hero não tem cena ativa e o Lenis engole o pulo nativo). Preexistente. O clique no link do header para `#inicio` funciona (vai a 0). | Rolar até 12000 e atribuir `location.hash='#inicio'`. | Em `pousarNaAncora`, tratar `#inicio` como `irPara(alvo, true)`.

## Mudanças fora do escopo
Nenhuma relevante. O diff de `src/` tem 4 arquivos: `Hero.astro` (B1), `cenas.ts` e `motor.ts` (B2, com o parâmetro opcional `imediato`, que não muda as chamadas existentes) e `hero-preso.ts` (B3). Não alteraram `Botao.astro`, o formulário nem as outras seções. O handler de `hashchange` e o listener de `matchMedia` são removidos no `destroy`.

## Outras verificações
- Foco e teclado: o Tab percorre campos, botões e links sem travar, e o foco do `#contato` fica visível. A suíte de acessibilidade passou 94/94.
- Menu do celular (390 px): abrir o menu e clicar em "Soluções" fecha a gaveta e rola para a seção.
- Rolagem horizontal: nenhuma em 390, 768, 1280 e 1440.
- Erros de console: nenhum, exceto o `URIError` provocado de propósito.
- Performance no carregamento: sem trabalho novo pesado. As mudanças são um `backdrop-filter` pequeno no botão, um pseudoelemento e dois listeners. Não rodei o Lighthouse.
