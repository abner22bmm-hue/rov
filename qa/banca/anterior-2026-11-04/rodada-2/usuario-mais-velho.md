# Banca rodada 2 — Usuário mais velho

## Resumo
B1, B2, B3 e B4 foram cumpridos: o contraste passa em 1440×900 e 390×844 em toda a rolagem, em repouso e no modo movimento reduzido, e o teclado chega a todo o FAQ e ao formulário, que dá para enviar só com teclado.
Restam apenas itens médios/baixos: um parágrafo a 4,38:1 no fim de Módulos, o clarão branco de ~0,6 s nas transições, "role para ver como" ainda cortado, 12 px nos números 01–05/"21:47", botão do header quebrando em 195 px.
Nenhuma regressão grave ou alta encontrada. Nenhum arquivo do projeto foi alterado (só evidências em `qa/banca/rodada-2/usuario-mais-velho/`).

## Método
- `scripts/contraste.mjs --passo 450` (normal e `--reduzido`): 1132 e 1035 caixas, 0 abaixo da meta.
- Variante minha (cópia fora do projeto): espera de 350 ms em vez de 1600 ms, texto com opacidade ≥ 0,5 em vez de 0,9, passo de 150 px nas faixas pedidas (hero y = 0, 150, 300, 450, 600, 900; 3600 a 9900) e passo 300 no modo reduzido (1569 caixas, 0 falhas). Isso cobre os pontos cegos do script (transições e posições fora do passo de 450).
- Rolagem real por roda do mouse (120 px a cada 60 ms) com detecção de quadros brancos; Tab de ponta a ponta (desktop e celular), com espera de 250 ms e de 1100 ms; envio do formulário só com teclado interceptando `window.open`; zoom 200% (720×450 e 195×422 a escala 2); auditoria de tamanho de letra e alvos de toque.

## Critérios de pronto da rodada 1

**B1 (hero) — CUMPRIDO.**
- y = 0, 150, 300, 450, 600, 900 nos dois viewports: 0 falhas, na variante rápida e no script oficial. Screenshot `s-d-450-2000.jpg`: título, parágrafo e botões em branco sobre véu marinho, legíveis. Nunca texto escuro sobre véu escuro.
- Ressalva (ver achado 1): com salto instantâneo de rolagem, as medições a 350 ms em y=450 deram 1,00:1, mas é o clarão branco da transição, não o véu.

**B2 (módulos e problema) — CUMPRIDO, com um ponto no limite.**
- De 3600 a 9900 a cada 150 px, desktop e celular: tudo ≥ 4,5:1 em repouso, com uma exceção: desktop y=8700, parágrafo "Comece pelo atendimento e adicione os módulos…" a 4,38:1 (reproduzível em 350, 1200, 1600 e 2500 ms; `s-d-8700-1600.jpg`; legível a olho, mas a metade direita da frase passa da borda do halo). Não é o 9000 do critério.
- O link "Quero ver qual combina…" virou uma pílula escura: legível (`s-d-8700-1600.jpg`). Títulos e cartões de Problema (4350/4500, 4050 mobile) passam em repouso. `s-d-4350-2000.jpg`: ok.

**B3 (movimento reduzido) — CUMPRIDO.**
- 0 falhas em 1035 (oficial) e 1569 (minha) caixas; contato de todas as seções em `rm-folha-d.jpg` (texto branco sobre azul sólido/véu, "Abner", respostas do FAQ e "Prefere falar direto?" legíveis). Sem emenda reta visível; sem vídeo de scroll, só imagens paradas. O celular em modo reduzido foi coberto pela varredura de contraste, sem folha visual própria.

**B4 (teclado) — CUMPRIDO.**
- Tab do topo ao fim, desktop e celular: passa por todos os 7 `summary` do FAQ e por nome, WhatsApp, negócio e botão enviar, nessa ordem, com contorno laranja de 3 px. Nenhum foco em elemento `visibility:hidden` e nenhum fora da tela quando a rolagem suave termina (esperando 1100 ms; a 250 ms alguns itens ainda estão chegando por causa da rolagem suave, mas chegam).
- Formulário enviado só com teclado: o WhatsApp é aberto com texto escapado (`wa.me/…?text=Oi!%20Sou%20Maria…`), com a mensagem "Pronto! Abrimos o WhatsApp para você confirmar." (`form-enviado-d.jpg`). Envio vazio: erros claros e foco volta ao primeiro campo (`form-vazio-m.jpg`). 0 erros de console.

**Regressão.** Sem regressão grave. Layout intacto em 200% (sem rolagem horizontal).

## Achados (todos médios ou baixos)

1. **MÉDIO — Clarão branco de tela cheia nas transições (movimento).** Rolando com a roda: quadros brancos perto de y≈4445 e 5313 (desktop) e 433 e 5144 (celular), com o texto do hero quase apagado (`branco-m-433.jpg`). Dura em torno de 0,6 s (`motion.ts` flashInMs 250 + flashOutMs 400). Para quem é sensível a luz forte ou acompanha devagar, é desagradável e some o texto por um instante. Também explica as "falhas" de 1,00:1 nas medições logo após um salto de rolagem (cliques em âncora do menu). Correção: limitar a opacidade do clarão a ~0,6–0,7 (ou azul-claro) e preservar o texto. Arquivos prováveis: `src/scripts/engine/transicao.ts`, `nuvens.ts`.
2. **MÉDIO/BAIXO — "ROLE PARA VER COMO" ainda cortado**, com seta e em 15 px mono sobre pastilha clara (`s-d-450-2000.jpg`). `src/content/copy.ts:29`. Completar ("role para ver como funciona").
3. **BAIXO — Parágrafo de Módulos a 4,38:1** (item B2 acima): reforçar o halo `.veu` do parágrafo em y≈8700 (`Modulos.astro`).
4. **BAIXO — Letra pequena restante.** Rótulos ficaram em 15 px (ok). Ainda 12 px nos números 01–05 e "21:47" (decorativos/mock do chat) e 13,5 px nos "✦". Corpo 17 px; seria mais confortável 18 px (`tokens.css:60`).
5. **BAIXO — Alvos pequenos (desktop):** nav de capítulos lateral 26×24 px (secundária; duplicada pelo menu) e link "Política de privacidade" do rodapé com 21 px de altura. Celular: todos ≥ 44 px.
6. **BAIXO — Zoom 200% em 195 px:** botão "Falar com a ROV" do header continua em 3 linhas e estoura a altura do header (`zoom-folha-z-m.jpg`). Desktop 720 px ok. Inalterado desde a rodada 1.
7. **BAIXO — Celular:** o envio troca a aba para o WhatsApp na mesma aba (`formulario.ts:198`); funciona, mas "voltar" deve reabrir o site; vale avisar no texto. Não bloqueia.

## O que está bom
- Hero legível em todo o início da rolagem, com título, parágrafo de 20 px e botões grandes laranja e contorno.
- Pílula escura no link de Módulos; vidro/halos mais fortes em Problema e Módulos.
- Modo movimento reduzido legível em todas as seções, sem vídeo de scroll.
- Teclado completo e visível (FAQ e formulário), com link "Pular para o conteúdo"; formulário com labels, máscara, erros claros; envio só com teclado funciona.
- Sem rolagem horizontal em 200%; sem erros no console; sem preço.

Evidências: `/home/user/rov/qa/banca/rodada-2/usuario-mais-velho/` (`s-d-*`, `branco-*`, `rm-folha-d.jpg`, `kb-*`, `form-*`, `zoom-folha-*`).
