# Volta 06 · Tarefa B — nuvens de meio-tom como divisores de seção (MOTION efeito 3, revisão 28 D7)

Você trabalha SOMENTE na worktree `/home/user/rov/.worktrees/v06-divisores`. Sem commit, sem push. `node_modules`, `public/frames`, `public/video` e `public/keyframes` são links para o repositório principal: não apague nem altere nada neles.

## Contexto
O `docs/MOTION.md` (efeito 3) diz que as nuvens de meio-tom, pontinhos em `--cloud` com raio proporcional à densidade, são "a assinatura visual recorrente do site". Elas devem ser usadas na transição do hero, **como divisores suaves nas bordas das seções** e no rodapé. Hoje só existem no rodapé (`Rodape.astro`, gancho `data-meio-tom`) e na transição do motor.

A revisão BRAND (`qa/revisao-28/brand.md`, item 4) também reclama que do cap. 3 ao rodapé o site vira "azul chapado". Veja `/home/user/rov/qa/revisao-28/brand/sheet-d-18.png` e `sheet-d-24.png`.

## Leia antes
`CLAUDE.md`, `docs/MOTION.md` (efeito 3 e orçamento de desempenho), `docs/BRAND.md`, `src/scripts/effects/halftone-clouds.ts`, `src/scripts/effects/index.ts` (registro: `[data-meio-tom]` já liga o efeito), `src/components/ui/Secao.astro`, `src/config/motion.ts` e `src/pages/index.astro` (só leitura).

## Arquivos que você pode editar (e só estes)
- `src/components/ui/Secao.astro`
- `src/config/motion.ts`: só acrescentar uma chave nova de configuração, sem mudar as existentes
- `src/scripts/effects/halftone-clouds.ts`, se precisar (por exemplo, opção de altura, máscara de borda ou desempenho)

## O que fazer
1. Acrescente em `motion.ts` uma configuração que diga em quais seções entra um divisor de meio-tom e em qual borda (`topo` ou `base`).
   - Sugestão: 3 ou 4 divisores no total, nas emendas onde o fundo fica mais liso: entrada de Soluções, Por que, Pra quem e Contato.
   - Escolha olhando as screenshots.
2. `Secao.astro` lê essa configuração pelo `secao` e, quando houver, renderiza um `<div data-meio-tom data-borda="…" aria-hidden="true">`.
   - Posição absoluta na borda certa da seção, com altura de ~18–28vh.
   - Atrás do conteúdo e acima do canvas: o canvas do motor fica em `--z-canvas`; o conteúdo, em `--z-content`.
   - Bordas que somem suavemente (sem corte reto) e nada de rolagem horizontal.
   - Densidade discreta: os pontos não podem passar atrás de texto pequeno a ponto de atrapalhar a leitura. Se a seção tiver texto encostado na borda, prefira a outra borda ou reduza a densidade.
3. Desempenho:
   - Cada instância só anima quando está visível. Confira que já é assim; se não for, corrija no efeito.
   - Com movimento reduzido, fica estática.
   - Meça o custo por quadro do efeito numa rolagem passando pelos divisores. Meta do MOTION: ≤ 4 ms por efeito.

## Critério de pronto
- `npm run build` sem erro e sem aviso novo; `npm run check` com 0 erros.
- Screenshots em 1440×900 e 390×844 das seções com divisor, em `/home/user/rov/qa/screenshots/volta-06/divisores/`. Use `node scripts/qa.mjs --out <pasta>` ou um script Playwright próprio. Porta livre; encerre o servidor pelo PID, nunca com `pkill -f`.
- **Olhe** as screenshots: o divisor deve parecer nuvem de pontinhos se dissolvendo, não uma faixa ou uma textura suja.
- Sem erro no console, sem rolagem horizontal em 390 e 360.

## Relatório (curto, sem colar código)
- Arquivos alterados.
- Onde entrou cada divisor e por quê.
- Custo medido por quadro.
- Resultado de build, check e QA.
- Caminho das screenshots.
