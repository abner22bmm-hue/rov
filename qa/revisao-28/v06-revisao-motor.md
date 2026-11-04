# Revisão independente do motor (volta 06) — mudanças não commitadas

Testado no `dist/` existente, com preview na porta 4791 e Playwright/Chromium, em 1440×900 e 390×844.

> Nota do orquestrador: screenshots convertidas para `.jpg` (mesmo nome) para não pesar o repositório.
Screenshots em `qa/screenshots/volta-06/revisao-motor/`.

## Achados

Nenhum GRAVE. Nenhuma regressão funcional encontrada: sem erros de console, sem tela vazia, sem pulo nas emendas.

### 1. MÉDIO — Contraste AA do texto pequeno sobre o céu placeholder (S5–S9) e o rodapé
- Onde: `src/scripts/engine/motor.ts:338` (`degradeDoCapitulo`). O comentário promete "branco com contraste ≥ 3:1", mas o texto pequeno (13 px e 17 px) exige 4.5:1.
- Medido nas screenshots, com o véu `.veu` atrás:

| Elemento | Contraste |
|---|---|
| Rótulo "CAP. 08 — CONTATO" (13 px) | 3.65 |
| Lede de contato (17 px) | 3.4–3.7 |
| Rótulo "CAP. 04" (13 px) | 3.2 |
| "ROV SOLUÇÕES EM SERVIÇOS…", links do rodapé desktop | 3.6 |

- Causa: `#0099FF` (meio) tem luminância ≈ 0.30, então o `--cloud` fica em ≈ 2.9:1 sem véu. A base (`#36ADFF` / `#6CC4FF`) fica em 1.9–2.5:1. Só `#0077D9` passa de 4.5.
- O rodapé não piorou: já era ~3.6 antes. O topo do degradê é que ficou mais claro (`#0068C2` → `#0077D9`).
- Reproduzir: rolar até S9 parado (`scrollY` ≈ 22950 no desktop) e amostrar o pixel atrás do lede.
- Correção sugerida, uma destas:
  - escurecer o véu `--veu` nas seções placeholder;
  - usar só `#0077D9` e `#0089E6` até 0.75 da altura e jogar a base clara para além de 0.85;
  - dar fundo de vidro (`--glass-card`) ao lede e ao rodapé.
- Sobre cards de vidro e texto grande (≥ 24 px), o contraste passa. O texto de 57 px sobre o céu fica em 3.4–3.7 (≥ 3, OK).

### 2. MÉDIO — Scrub rápido ainda baixa o trecho atual inteiro
- Onde: `frames.ts:174-180` (`iniciar`) e `linha-do-tempo.ts:111`.
- O atual sempre entra como `completo=true`, com 6 downloads em paralelo, assim que a viagem começa.
- Medido (desktop, `mouse.wheel` rápido, 1.2 telas por 25 ms, descendo): 6.9 MB de quadros, de ≈ 25 MB no total.
- Ao subir de volta, o contador de Resource Timing chegou a 17.8 MB. Parte vem do cache HTTP, porque `encodedBodySize` conta acertos de cache, e não há medida exata de rede.
- Rolagem lenta baixa tudo (31 MB descendo; cada trecho 1× por passagem). Esperado.
- Sugestão: só promover a `completo` depois de ~300–400 ms no trecho, ou com velocidade de scroll baixa. Assim o scrub frenético fica no esparso.

### 3. BAIXO — Fragilidade de TDZ
- Onde: `motor.ts:140` chama `queueMicrotask(aoLoad)` antes das declarações `const nuvens` (linha 144) e `temPlaceholder` / `idNuvens`.
- Hoje funciona, porque não há `await` entre as linhas e o microtask só roda depois do trecho síncrono (testado, sem erro).
- Qualquer `await` inserido ali causa TDZ em `agendarNuvens`. Sugestão: mover as declarações das nuvens para antes de `aoLoad`.

### 4. BAIXO — `destruir()` deixa pendências
- Onde: `motor.ts:487-489`.
- Não cancela o `requestIdleCallback` / `setTimeout` das nuvens (`idNuvens`). Depois de `nuvens.liberar()`, o callback roda `preparar` e recria a folha (≈ 10 MB no desktop) sem dono.
- Também não remove o listener `load` (`{ once: true }`) quando o motor é destruído antes do load.
- Sugestão: guardar `idNuvens` e cancelar em `destruir()`, com uma flag `destruido` em `preparar`.

### 5. BAIXO — `nuvensDaViagem` pode regenerar a folha dentro do quadro
- Onde: `motor.ts` (função `nuvensDaViagem`), com `nuvens.preparar` síncrono.
- Se o tamanho mudar (redimensionar a janela), a chave `${l}x${a}` não bate e a folha é refeita a cada quadro de viagem até o idle terminar.
- Medido em condição normal (folha já pronta): pior quadro 42 ms, média 18 ms, ao rolar S5 no headless. Sem problema aparente.
- Sugestão: só regerar quando o tamanho estabilizar, e manter a folha antiga esticada até lá.

### 6. BAIXO — Folha de nuvens em px CSS, sem DPR
- A folha tem px CSS, mas o canvas usa até `maxDevicePixelRatio`. Os pontos são esticados 1×–2× e ficam levemente borrados em telas retina.
- Não é visível nas screenshots a DPR 1. Memória baixa: 1440×1800 ≈ 10 MB, 390×1688 ≈ 2.6 MB.

### 7. BAIXO — S1 completo aos 5 s para quem só olha o hero
- Previsto no desenho (D1: "primeira interação ou 5 s depois do load"), mas um visitante que abandona o hero paga o S1 inteiro (≈ 4.7 MB desktop) aos 5 s.
- Opção: aumentar o prazo ou só liberar com `document.visibilityState === 'visible'` e `navigator.connection.saveData` falso.

### 8. BAIXO — Falha de download nunca é refeita
- Onde: `frames.ts:191` (`if (!blob …) continue`).
- Um quadro com falha de rede fica sem arquivo até o trecho ser liberado e recarregado. O fallback "arquivo mais próximo" cobre o buraco.
- Não é regressão.

### 9. BAIXO — Pontos do divisor passam atrás do rótulo pequeno
- Em S7 e S9 parados (`d-S7-parado.png`, `d-S9-parado.png`), a faixa de pontos (densidade 0.4) cai na altura do rótulo "CAP. 05/08" de 13 px.
- Legível, mas competindo. Se o ajuste de contraste do item 1 não cobrir, baixar a densidade ou a altura (`divisoresMeioTom`) para essas seções.

## Lógica verificada (sem bug)

- **Laço de trabalhadores (`trabalhando`, `proximo`):**
  - cada trabalhador pega o índice antes do 1º `await`;
  - `finally` decrementa;
  - esparso→completo reaproveita `proximo`;
  - completo→esparso para limpo.
- **Liberação durante o download:** `AbortController` aborta, o trabalhador sai pelo `aborted`, e o objeto novo recomeça do zero sem dados cruzados.
- **Trechos que nunca completam:** não encontrei. Cada trecho tem sua fila, e o último e o primeiro entram primeiro.
- **Placeholder em `manter`:** ocupa slots de `maxTrechos=3`, mas não prejudica. Em S5 a lista é [S5, S6, S4] e S4 esparso mantém o último quadro para o crossfade.
- **Parado em `problema`:** o estado é `parado` (não `loop`), então S2 e S3 ficam completos. Só hero e rodapé são `loop`.
- **Emendas de placeholder:**
  - S4→S5, S5→S6, S6→S7, S7→S8, S8→S9 e S9→rodapé não têm corte. A diferença média das faixas de canvas nas emendas ficou ≤ 0.7, exceto onde o DOM mexe (botão, cards).
  - Os pixels do canvas em S9 parado e no rodapé são idênticos: (0,122,219), (0,128,224), (6,141,233), (50,171,253).
  - Em S9→rodapé o diff 12.6 vem do botão laranja, não do canvas.
- **Cores:** `coresEscuras` tem 3 itens (`#0077D9`, `#0089E6`, `#0099FF`) e `coresMedias` tem 3 (`#36ADFF`, `#4FB6FF`, `#6CC4FF`; esta última com luminância 0.499, no limite). Os índices `k%2` e `k%2+1` ficam dentro do array.
- **`suave` em `halftone-clouds.ts` e divisor em `Secao.astro`:** correto. `data-suave` sem valor é detectado, o pico fica na borda externa e o `z-index:1` fica entre o canvas e o conteúdo.
- **Pôster via `<img>`:** o L0 foi pedido 1×, pelo preload, sem duplicata. O L2 também 1×.
- **Salto (`scrollTo`) direto ao meio do S4:** com 19/95 arquivos aos 80 ms, o painel mostrou "quadro 48/95" pelo vizinho mais próximo, sem tela vazia. Aos 2.5 s, 95/95.
- **D2:** com o motor ativo, nenhum keyframe de seção é pedido na carga. Sem JS ou com `prefers-reduced-motion`, os keyframes continuam sendo pedidos (3 pedidos em cada).
- **Nuvens:** alfa 0 nas pontas, então só passam em viagem e não ficam sobre texto parado. Nenhum texto visível durante a viagem S5–S9.

## Números medidos (Resource Timing, `encodedBodySize`)

| | Desktop 1440×900 | Mobile 390×844 |
|---|---|---|
| Load + 2 s, sem interação | 1.40 MB no total | 0.54 MB no total |
| · quadros S1 | 19 arquivos, 593 KB (esparso; completo seria ≈ 4.7 MB) | 10 arquivos, 108 KB |
| · loop L0 + outros | 533 KB + 273 KB | 174 KB + 261 KB |
| Scrub rápido, descendo | 6.9 MB de quadros | 2.5 MB |
| Rolagem lenta, descendo | 31.4 MB de quadros (S1 145, S1b 145, S2 144, S3 190, S4 190, cada um 1×) | 5.7 MB |

- Erros de console: 0 nas rolagens rápida e lenta, descendo e subindo, nos dois tamanhos. Houve 404 de chunks `_astro` numa rodada, quando outro processo reconstruiu o `dist/` durante o teste. Não reproduziu depois.
- Frame time ao rolar S5 (desktop, headless): média 18 ms, pior 42 ms.

## OK

- D1/D5: ordem primeiro, último, 1 a cada 8, depois 2 e 1. O esparso do S1 no hero é liberado pela interação ou aos 5 s. Os listeners são removidos em `liberarS1` e em `destruir`.
- D2: fundo de reserva só do hero com o motor ativo.
- D8: céu com `motion.placeholderColors`, crossfade placeholder↔placeholder e nuvens.
- D9: rodapé idêntico ao fim do S9.
- Aderência a `MOTION.md` (placeholder: zoom 1.0→1.06, crossfade, degradê com a lista de cores, nuvens por scroll). Respeita `CLAUDE.md` (sem texto no fundo, textos em `copy.ts`).
