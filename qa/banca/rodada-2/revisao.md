# Revisão da rodada 2 — correção B4 (revisor que não participou)

**Veredito: APROVADA.** B4 está resolvido nas três larguras, B1/B2/B3 seguem valendo, `astro check` 0/0/0 e `npm run build` passam. Nenhum problema novo causado pela correção. Dois defeitos antigos (idênticos ao commit 464c1f5) ficam registrados como não bloqueantes.

Build próprio servido em :4205 (`python3 -m http.server`); commit revisado 5110b38 (diff `464c1f5..HEAD -- src/`: `cenas.ts` +27/-4, `motor.ts` +9/-1, só o escopo do B4). Prints e scripts em `/tmp/revisor-r2/`.

## 1. B4 resolvido de verdade?

Aba nova por âncora, espera de 3,5 s, 3 larguras × 10 âncoras = 30 aberturas. Medi a opacidade efetiva (produto dos ancestrais) do título da seção e de todo texto dentro da viewport.

- **Título da seção alvo com opacidade 1 e dentro da tela em 30/30**, exceto `#modulos` a 1440 (ver problema novo 1, é antigo e fora do escopo).
- **`/#problema` e `/#a-rov` no celular (o defeito do B4):** 390 px `#problema` y=7318, título em 128 px, "Seu cliente chamou às 21h47. Ninguém respondeu." opaco, cards e mensagem do cliente opacos (print `390-problema.png`); `#a-rov` y=12843, "A ROV responde. Em segundos." opaco, nada escondido. 768 px: `#problema` e `#a-rov` iguais, títulos a 127/120 px, opacidade 1.
- **`/#pra-quem` a 1440 px:** pousa em y=42720 (antes 41304, o valor do defeito é o mesmo que a banca descreveu), título a 211 px, opacidade 1, nada fora do lugar. A 390 e 768 também ok.
- **Itens que ainda "entram" (não contam como defeito):** 390 px `#problema` "A base fica parada." (top 769 de 844), `#modulos` "Rematrícula" (815), `#pra-quem` dois cards (710 e 780); 768 px `#a-rov` chips "Agenda."/"Reativa." (1000 de 1024). Estão todos na faixa inferior da tela, são continuação do conteúdo que a rolagem revela, e o título e o corpo principal estão visíveis. Não ficam escondidos de forma confusa.
- **Estabilidade:** com âncora `#a-rov` a 390 px, y amostrado a cada 0,5 s por 6 s = 12843 constante (sem laço, sem oscilação).

## 2. B1, B2, B3

`node qa/tests/run.mjs` (BASE_URL=:4205) terminou com código 0: `responsivo-acessibilidade` 94/94 e `regressao-rodada2` 36/36 (B1 contraste, **B2 21/21** — antes 16/21 —, B3 9/9). As demais suítes (links-seo, formulário) não registraram falha. Console e `pageerror`: 0 erros em todos os meus testes.

## 3. A correção quebrou algo?

- **Rolar depois do pouso:** `/#pra-quem`, roda para cima 1500 px: 390 px 38298→36798; 1440 px 42720→41220; 3 s depois, sem mudança. Não puxa de volta (os eventos wheel/touch/teclado/pointer soltam a âncora). PageDown também funciona (37536 / 42007).
- **Recarregar** com hash: 390 px mantém y=37536 (posição lembrada pelo navegador); 1440 px volta à âncora 42720. Sem erro.
- **hashchange** (`location.hash='#contato'`): 43941 (390) e 48362 (1440), título visível.
- **Menu desktop (1440):** Soluções 29592, Como funciona 23796, Perguntas 43620, Contato 48362, todos com título opaco.
- **Gaveta no celular (390 e 768):** 4 links × 2 larguras, gaveta fecha, título a ≈141 px (390) / 163 px (768), opacidade 1, 0 erros.
- **Rolagem sem hash:** 390 px, 10 rodadas de 600 px, y=6000 exato, sem puxão.
- **Redimensionar/girar:** não há laço nem salto sem ação da pessoa; ver problema novo 2 (defeito antigo, não regressão).
- Comparação com o build do 464c1f5: giros que antes terminavam fora da seção (1440→1200: título a −3045 px; 768→1024: −10046 px; 390→430) agora terminam com o título visível (178, 158 e 120 px). Ou seja, o refazer do pouso melhorou o caso, não piorou nenhum.

## 4. Escopo e verificações

`npx astro check`: 0 erros, 0 avisos, 0 dicas. `npm run build`: completo, 2 páginas. Diff só em `cenas.ts` e `motor.ts`, como o grupo "ancora-mobile" autorizava.

## Problemas novos (nenhum bloqueia; os dois existem idênticos no 464c1f5)

MÉDIO | `#modulos`, 1440 px (`src/scripts/engine/motor.ts` `irPara`, painel dentro de `.fixa__secao`) | `/#modulos` pousa em y=13941 com a seção a 1440 px do topo (título a y=1548): a pessoa vê o fim de "A ROV responde" e nada de "Um agente, vários trabalhos". Em 390/768 está correto. Idêntico no build de 464c1f5. Nenhum link do site aponta para `#modulos` (menu e gaveta não têm), então só afeta link compartilhado à mão. | abrir `http://localhost:4205/#modulos` a 1440×900 e esperar 3,5 s | tratar painéis `.fixa__secao` em `irPara` pousando no ponto do percurso em que o painel está inteiro, ou não expor `#modulos` como âncora.

BAIXO | redimensionamento só de altura no celular (`cenas.ts` `aoRedimensionar`/`repousar`) | 390×844 → 390×700 depois de `/#solucoes`: y vai de 26556 para 25748 e o título fica a −3567 px (a pessoa vê a seção anterior). Idêntico ao 464c1f5. Giro para paisagem (844×390) também deixa a página no fim do trecho (sem cena ativa, `temCena` falso, não refaz o pouso) e a volta para retrato termina com o título a 2214 px. Não há laço nem salto enquanto a pessoa rola. | em Playwright: abrir `/#solucoes` em 390×844, `setViewportSize({width:390,height:700})`, esperar 4 s | refazer o pouso também quando a altura muda sem largura (e quando a seção alvo deixa de ter cena); ou guardar o id da seção e reancorar nela depois da reconstrução.
