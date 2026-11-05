# Banca — rodada 1 · veredito do chefe

**Veredito: REPROVADO** — 3 itens ALTO bloqueiam (nenhum GRAVE).

Build de produção: compila (astro check 0 erros / 0 warnings; build sem warnings).
Relatórios: `hacker.md` (0 G · 0 A · 1 M · 1 B), `usuario-confuso.md` (0 · 1 · 4 · 1), `usuario-mais-velho.md`
(0 · 1 · 4 · 1), `programador-senior.md` (0 · 2 · 4 · 1), `testador.md` (0 · 1 · 3 · 0).
Lighthouse antes das correções (13.6.0, build local): mobile **87** / 100 / 100 / 100 (LCP 3,32 s, TBT 245 ms,
CLS 0); desktop **99** / 100 / 100 / 100. Meta de Performance mobile ≥ 85 atingida.

## Correções obrigatórias (GRAVE e ALTO), da mais grave para a menos grave

### B1 · ALTO · Contraste do texto do hero sobre o céu/nuvens
- **Quem viu:** usuário mais velho (ALTO), testador (ALTO), usuário confuso (MÉDIO, só o botão secundário).
- **Onde:** `src/components/sections/Hero.astro` (`.hero__texto`: subtítulo, destaque laranja "primeiro.",
  botão secundário "Falar com nosso agente agora" — `src/components/ui/Botao.astro:56`), 390 e 1440 px, inclusive
  com movimento reduzido.
- **O que acontece:** medições de 1,04:1 a 2,25:1 (meta 4,5:1 texto pequeno, 3:1 texto grande) quando nuvens
  claras passam atrás do texto no loop L0.
- **Correção:** garantir superfície/realce de leitura com AA em todos os quadros do loop e no pôster estático
  (ex.: véu/degradê local atrás do bloco de texto, sombra de texto forte, botão secundário com fundo próprio),
  sem mudar textos nem a identidade (laranja `#FF6A00`, tipografia). Escopo: só o hero (não mudar a variante do
  botão nas outras seções).
- **Desempate:** o usuário confuso classificou o botão como MÉDIO; vale ALTO, porque o texto principal da primeira
  tela fica ilegível para quem enxerga pouco (exclui parte do público 60+ que o site quer atingir).

### B2 · ALTO · Abrir o site por âncora direta esconde o conteúdo da cena
- **Quem viu:** usuário confuso.
- **Onde:** `http://localhost:4100/#solucoes` (e as demais seções com `.cena--ativa`), 1440×900.
- **O que acontece:** o navegador posiciona no topo da cena presa (progresso 0), onde cards, nota e CTA estão em
  `opacity: 0`; a pessoa vê a seção vazia. Clicar no header funciona (vai ao fim da cena, `motor.irPara`).
- **Correção:** no carregamento com hash que aponta para uma seção com cena ativa (ou dentro dela), depois que o
  layout das cenas estiver pronto, levar ao mesmo ponto final usado pelo clique (fim da cena, tudo revelado).

### B3 · ALTO · Ativar "reduzir movimento" no meio da visita deixa o hero invisível
- **Quem viu:** programador sênior.
- **Onde:** `src/scripts/effects/hero-preso.ts:31` (e o desligamento do motor/efeitos quando a preferência muda).
- **O que acontece:** rolar até y≈1300, ativar `prefers-reduced-motion: reduce` e voltar ao topo:
  `.hero__texto` fica `opacity:0; visibility:hidden` — título e CTAs somem.
- **Correção:** ao desligar o motor por movimento reduzido, desmontar a timeline do hero preso e restaurar os
  estilos (`clearProps`); conferir o mesmo para as cenas (`cenas.ts`) — nada pode ficar escondido.

## Rebaixado (decisão do chefe)
- **Corrida na inicialização com movimento reduzido** (`motor.ts:74`, programador sênior marcou ALTO) → **MÉDIO**:
  só acontece se a pessoa mudar a preferência do sistema durante os ~100 ms em que o manifest carrega; o efeito é
  o filme tocar até recarregar, sem perda de conteúdo. Vai para `melhorias-sugeridas.md`.

Todo o resto (MÉDIO e BAIXO) está em `qa/banca/melhorias-sugeridas.md` e não é corrigido nesta banca.

## Grupos de correção (sem arquivo em comum)
- **hero-contraste** → B1. Arquivos: `src/components/sections/Hero.astro` (e, se indispensável, um estilo novo e
  isolado do hero; não alterar `Botao.astro` para as outras seções).
- **movimento-ancora** → B2, B3. Arquivos: `src/scripts/effects/hero-preso.ts`, `src/scripts/effects/cenas.ts`,
  `src/scripts/engine/motor.ts` (só o necessário para B2/B3).

## Testes novos trazidos para a branch
`qa/tests/` (do testador): `run.mjs`, `links-seo.mjs`, `formulario.mjs`, `responsivo-acessibilidade.mjs`,
`helpers.mjs`, `README.md`. Rodar com `node qa/tests/run.mjs` (servidor em http://localhost:4100). Hoje falha só
pelas 8 âncoras quebradas da política de privacidade (item MÉDIO M9, fora do escopo desta banca).
