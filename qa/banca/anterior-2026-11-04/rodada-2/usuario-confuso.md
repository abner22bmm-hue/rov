# Banca rodada 2 — Usuário confuso

## Resumo
Os 3 itens pedidos da rodada 1 foram corrigidos e verificados com evidência: menu do celular trava a rolagem e tem fundo opaco, clique duplo no WhatsApp abre 1 aba, e no celular deitado os botões do hero ficam na primeira tela. Sem regressão grave ou alta; console sem erros, canvas nunca vazio, âncoras/voltar/recarregar/girar corretos, `scripts/contraste.mjs` (passo 450): 1132 caixas, 0 abaixo da meta.
Permanece o flash branco total nas transições (MÉDIO, já apontado na R1, não corrigido) e alguns detalhes baixos.

## Conferência dos itens da rodada 1
- **Menu do celular (resolvido).** 390×844, toque. Com o menu aberto: arrasto de dedo e roda deixam scrollY em 0 (html com `lenis-stopped`); no meio da página (23885) também não rola. Fechando (botão, Esc ou link), a rolagem volta. 5 aberturas/fechamentos rápidos e girar com o menu aberto não deixam a rolagem travada. Painel agora é opaco (gradiente + rgb(10,42,82)); nada aparece por trás. Evidência: `m-02-menu-open-after-swipe.jpg`, `m-04-menu-mid.jpg`.
- **Clique duplo no WhatsApp (resolvido).** `dblclick`/duplo toque em "Falar com nosso agente agora" e na pílula do topo: 1 aba (antes 2). Três cliques seguidos: 1 aba. Dois cliques separados por 1 s: 2 abas (esperado). No formulário válido, `dblclick` no envio abre 1 aba. No celular o envio navega na mesma aba (decisão do código, `formulario.ts:198`); ao voltar, a página reabre na mesma posição com o formulário limpo (`m-form-voltar.jpg`).
- **Celular deitado (resolvido).** Botões do hero dentro da dobra: 844×390 (298–342), 667×375 (291–335), 932×430 (338–382). Evidência: `m-land-844x390.jpg`, `m-land-667x375.jpg`.

## Achados

### MÉDIO 1 — Flash branco total em toda transição de capítulo (persiste da R1)
- Ao rolar em velocidade normal de roda (100 px/40 ms) ou parar nas fronteiras, a nuvem de meio-tom cobre a tela inteira de branco puro (média de brilho 253) por cerca de 0,2 a 0,4 s, cobrindo também cabeçalho e texto. Medido em vídeo: 7 flashes em ~20 s de rolagem (3,1 s; 5,0 s; 6,4 s; 10,9 s; 12,6 s; 16,0 s; 19,3 s). Ao final ele sempre termina (jitter em 11 pontos: canvas `transicao` oculto, palco ok), então não trava. Os flashes são graduais e menos de 3 por segundo, portanto sem risco claro de fotossensibilidade, mas a sensação é de piscada.
- Reproduzir: 1440×900, rolar com a roda de 3800 para baixo. Evidência: `v-5.0.jpg`, `v-10.8.jpg`, `w-5200.jpg` (tela branca; scroll imediato a 5200).
- Provável: `src/scripts/engine/transicao.ts` / `nuvens.ts`; `git diff` mostra que só foi adicionado `flashMs`, sem limitar a opacidade. Correção: teto de opacidade ~0,85 ou azul-claro em vez de branco puro, e manter o cabeçalho acima da nuvem.

### BAIXO 2 — Formulário: foco no campo errado no desktop após clique duplo e mensagem repetida
- Envio vazio com `dblclick` no desktop: foco termina em "O que sua empresa vende?" (`contato-negocio`), não no primeiro campo inválido (no celular termina em `contato-nome`). A mensagem "Diga como podemos te chamar." também aparece na linha de status, além do erro sob o campo (o status é aria-live, aceitável). Telefone "123": erro claro; letras são descartadas; "3499999000" é aceito como fixo, "34999990000" formata e envia. Evidência: `desk-form-vazio.jpg`, `mob-form-vazio.jpg`. Arquivo: `src/scripts/effects/formulario.ts`.

### BAIXO 3 — Celular muito baixo (740×360) corta 7 px do botão do hero
- Botões em 323–367 com `innerHeight` 360. Só em telas deitadas menores que ~375 px de altura. Em 667×375 o véu do texto mostra borda reta sobre a marca-d'água ROV (`m-land-667x375.jpg`). Fix: reduzir mais o hero em `@media (max-height: 380px)`.

### BAIXO 4 — "role para ver como" continua cortado (R1 5)
- `copy.ts:29` e SPEC. Visível em `h-mob-450.jpg`.

### Observações
- Âncoras: 5 no desktop e 4 no menu do celular, clicadas em ordem inversa, repetidas e embaralhadas: terminam em `#como-funciona` a 300 px (desktop) e 281 px (celular) do topo, ou seja, o alvo certo com compensação do cabeçalho; `#inicio` em 0. Voltar volta ao topo sem hash, avançar e recarregar mantêm `#contato` e a posição. Há requisições de quadros S4 canceladas durante rajadas (esperado, sem erro).
- Hero em 0/300/450/700 px legível em desktop e celular (`h-desk-450.jpg`, `h-mob-450.jpg`).

## O que está bom
- Rajadas de roda para cima e para baixo (3×40 passos) sem canvas vazio, sem erro de console, desktop e celular.
- Menu: trava, destrava, fecha com Esc e ao tocar em link, e rola ao destino.
- Clique duplo protegido (debounce) no WhatsApp; formulário com validação em português, foco no primeiro erro (celular) e máscara.
- Girar o celular preserva posição; botões do hero na primeira tela.
- Contraste: varredura sem pontos abaixo da meta.

Evidências em `/home/user/rov/qa/banca/rodada-2/usuario-confuso/`.
