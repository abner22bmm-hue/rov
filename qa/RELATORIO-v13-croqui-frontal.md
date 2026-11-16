# Relatório v13 — Croqui Frontal (`S5` novo + realocação de "Como funciona")

Branch: `agy/croqui-frontal`  
Data: 2026-11-16

---

## 1. Resumo das alterações

### Tarefa 1 — Novo vídeo `S5` e transição `S5 → S6`
- **Backup preservado:** o vídeo anterior foi copiado para `assets/videos/versao-anterior/v12b/S5.mp4` e o quadro 0 de perfil para `referencias/como-funciona-v12/S5-quadro0-perfil.png`.
- **Limpeza do vídeo fonte (`assets/videos/novos/S5-croqui-frontal.mp4`):**
  - Removida borda inferior escura de 2 px (linhas 1078–1079) com `crop=1914:1076:3:0,scale=1920:1080:flags=lanczos` simétrico ao centro.
  - Convertido de 24 fps para 30 fps com `-vf fps=30` (descartado `minterpolate` após teste visual detectar faixas escuras na borda do rasgo).
- **Montagem final de `assets/videos/S5.mp4`:**
  - H.264 Main (`yuv420p`, `bf=0`, `g=150`, `bt709`), 1920×1080, 30 fps, **513 quadros** (`0–512`, `17,10 s`).
  - **Trecho `S5` (`recorte: 0..240`):** **241 quadros** (`8,03 s`), indo do papel `#E0DDDF` com o croqui frontal até o fim do rasgo sobre nuvens e floresta com a andorinha frontal centralizada.
  - **Crossfade `S5 → S6`:** aplicado `tpad=stop_mode=clone:stop_duration=0.4` + `xfade=transition=fade:duration=0.4:offset=8.000` nos **quadros 240–252** (`0,4 s`) emendando aos quadros `160–432` da antiga subida S6.
  - **Trecho `S6` (`recorte: 240..512`, `arquivo: 'S5'`):** **273 quadros** (`9,10 s`), iniciando exatamente no quadro `240` e dissolvendo organicamente para a subida no céu azul sem corte seco nem quadro preto.
- **Configuração e pipeline:**
  - `src/config/motion.ts`: atualizados `S5` (`recorte: { de: 0, ate: 240 }`, `placeholderSeconds: 8.03`, `temaAte: { tema: 'dark-on-light', ate: 0.7 }`), `S6` (`recorte: { de: 240, ate: 512 }`, `placeholderSeconds: 9.1`) e `transitions.liquida.estilos.papel.cobertura: '#E0DDDF'`.
  - `assets/videos/README.md` e `scripts/test-pipeline.mjs` atualizados para o novo corte no quadro `240` (`241` + `273` quadros, total `513`).
  - `npm run frames` regenerou `public/frames/` e `public/frames/manifest.json` (`S5`: 241 quadros, `theme: "light-on-dark"`, `tint: "#8A939A"`, com `keyframeInicio`; `S6`: 273 quadros, `theme: "light-on-dark"`, `tint: "#8CC2E6"`).
- **Contraste em `Reativacao.astro`:** atualizado comentário para o novo fim do S5 e ajustados `--veu-a: 0.28` e `--halo-titulo: 0.45` para garantir leitura AA do título branco sobre as nuvens claras sem caixa dura.

---

### Tarefa 2 — Geometria simétrica e realocação de "Como funciona"
- **Quadro 0 extraído e medido** (`referencias/como-funciona-v12/S5-quadro0.png`, 1920×1080): centro `x=943`, topo do bico `(943, 216)`, cabeça `x=884..993, y=216..319`, ponta da asa esquerda `(408, 518)`, ponta da asa direita `(1481, 522)`, extremidades da cauda `(844, 983)` e `(1044, 983)`.
- **Mapeamento `etapa → parte do pássaro` (`src/components/ui/croqui-geometria.ts`):**

| Etapa | Parte do pássaro | `ancora` | `compacta` | `rotulo` | `lado` / `largura` / `tituloL` |
| --- | --- | --- | --- | --- | --- |
| `01 Diagnóstico` | Cabeça (lateral esquerda) | `[912, 252]` | `[943, 448]` | `[208, 156]` | `direita` / `270` / `182` |
| `02 Construção` | Asa esquerda (meio da asa) | `[620, 445]` | `[780, 475]` | `[195, 550]` | `direita` / `280` / `163` |
| `03 Teste guiado` | Asa direita (simétrica) | `[1266, 445]` | `[1106, 475]` | `[1435, 550]` | `esquerda` / `285` / `182` |
| `04 Piloto` | Pluma esquerda da cauda | `[870, 845]` | `[882, 742]` | `[515, 738]` | `direita` / `250` / `115` |
| `05 Aceite` | Pluma direita da cauda (simétrica) | `[1016, 845]` | `[1004, 742]` | `[1121, 738]` | `esquerda` / `250` / `115` |

- **Realocação de cotas e notas (`src/components/ui/CroquiAnotacoes.astro`):**
  - `12.4 × 8.7` (*arquitetura do agente*): desenho frontal estilizado reposicionado no vão superior do papel entre a cabeça da andorinha e o bloco de título.
  - *análise de contexto*: margem esquerda entre os passos `01` e `02`, livre da barra lateral de capítulos.
  - `34.2` (*agilidade e precisão*): canto inferior esquerdo livre.
  - `45°`: ângulo sob a curva interna da asa direita.
  - `28.6 × 42.3`: cota de envergadura no canto inferior direito livre, acima da faixa de garantias.
- **Contraste sobre o novo papel (`#E0DDDF`)**:
  - `src/styles/tokens.css`: `--papel` / `--papel-leitura` ajustados ao papel v13 e `--croqui-texto: #0854a0` (`>= 4.5:1`).
  - `src/components/sections/ComoFunciona.astro`: `.como__medida` em `var(--orange-text)` (`#b84700`, `>= 3.0:1`), `.como__bloco` ajustado para `right: 2.4cqw` / topo `82` e remoção do deslocamento antigo do detalhe 2.
- **Testes atualizados:** `qa/tests/como-funciona-geometria.mjs` passou a incluir `d1280x800` e testar `prefers-reduced-motion` nos perfis `d1440x900`, `d1280x720` e `m390x844` (13 perfis ao todo).

---

## 2. Verificação e resultados

### Build, checagem de tipos e pipeline
- `npm run check` (`astro check`): **0 erros, 0 avisos, 0 hints** em 69 arquivos (após a última edição).
- `npm run build` (`astro build`): concluído em **1.94 s** sem erros (após a última edição).
- `npm run test:pipeline`: **exit 0** em **66.6 s** (S5 `0–240` = 241 quadros, S6 `240–512` = 273 quadros, emenda contínua no quadro `240`).

### Contraste (`scripts/contraste.mjs --preset zonas --detalhe`)
- `#como-funciona` (**aprovado 100%**): `"medida."` **3.59** (meta 3.0); números e títulos `01..05` entre **5.05 e 5.22** (meta 3.0); textos de apoio e rótulo do capítulo entre **4.99 e 5.15** (meta 4.5).
- `#reativacao` (**aprovado 100%**):
  - Desktop (`y=32779`): `"volta."` **3.46** (meta 3.0), `"Quem"` **4.74** (meta 3.0), `"sumiu,"` **4.74** (meta 3.0), subtítulo **6.13** (meta 4.5), rótulo **7.87** (meta 4.5).
  - Mobile (`y=31467`): `"volta."` **3.88** (meta 3.0), `"sumiu,"` **4.76** (meta 3.0), `"Quem"` **6.03** (meta 3.0), subtítulo **6.71** (meta 4.5), rótulo **7.97** (meta 4.5).
- *Observação de linha de base:* nas 749 caixas globais do `--preset zonas`, 5 itens pré-existentes fora de `S5` permaneceram abaixo da meta (4 links do header em `y=2` sobre o Hero e `"21:48"` em `mobile y=16279` na seção `RovFaz`); nenhuma dessas seções foi alterada nesta entrega.

### Suítes de QA (contra preview do build final)
- `qa/tests/como-funciona-geometria.mjs`: **13/13 passaram** (`colisoes=0`, `recortes=0` em `1920x1080`, `1892x912`, `1440x900`, `1366x768`, `1280x800`, `1280x720`, `390x844`, `360x780`, `768x844`, `844x390` e nos 3 perfis com `prefers-reduced-motion`; `folgaE3` de `82 px` a `123 px`).
- `qa/tests/zonas-texto.mjs`: **63/63 passaram** (inclui quadro 0 de S5 preso e pouso direto em `#como-funciona`).
- `qa/tests/v12-fluxo.mjs`: **exit 0**, `0` falhas em desktop, mobile, volta (`problema: 0`) e `reduced-motion`.
- `qa/tests/transicao-liquida.mjs` (`QA_REVERSO=1`): **12/12 `ok: true`**, `difCanvasIdaVolta: 0`, `difCanvasDeDepois: 0` (inclui `S5-saida` em `t=0.3` e `t=0.7`).
- `npm run qa -- --no-serve`: **28 screenshots**, 0 erros de console/página, 0 HTTP `>= 400`, **Resultado: OK**.
- `qa/tests/v12-viagem.mjs`: **exit 0**, `regressoes: 0` em desktop e mobile.
- `qa/tests/run.mjs`:
  - `links-seo`: **89/89 passaram**
  - `formulario`: **13/13 passaram**
  - `responsivo-acessibilidade`: **100/100 passaram**
  - `zonas-texto`: **63/63 passaram**
  - `regressao-rodada2`: **21/36 passaram** (todos os casos `B2` de `#como-funciona` passaram em `390`, `768` e `1440`; `B1`/`B3` falham por `TypeError` ao buscar seletores legados da v11 como `.hero__titulo`/`.hero__sub` que não existem mais desde a v12).
  - `regressao-rodada3`: **15/17 passaram** (`B4` `1440` `#como-funciona` passou; em `390` e `768` via gaveta, os 5 `<li class="como__etapa">` de desktop permanecem no DOM com `opacity: 0` enquanto o modo compacto exibe `.como__ficha` e `.como__pino`, comportamento já herdado da v12).

### Inspeção visual (`qa/screenshots/v13-croqui-frontal/`)
Todas as 18 capturas geradas foram inspecionadas diretamente:
- `como-funciona-{inicio,meio,fim}-{1920x1080,1440x900,390x844}.png`: desenho frontal centralizado, linhas-guia ligadas com precisão às respectivas partes da andorinha, cotas e anotações legíveis em áreas livres, zero sobreposições entre etapas, título, notas e garantias.
- `reativacao-{1920x1080,1440x900,390x844}.png`: quadro final de S5 limpo (sem resquícios de papel), texto e CTA legíveis com halo navy esfumado sobre as nuvens.
- `s6-meio-subida-{1920x1080,1440x900,390x844}.png`: andorinha subindo limpa no céu azul em desktop e mobile.
- `s5-s6-crossfade-s6-{p00,p02,p04}-1440x900.png`: dissolução progressiva suave entre o fim do `S5` e o início do `S6` (luminância central medida `101 → 155 → 219`), sem corte seco e sem quadros pretos.

---

## 3. Briefing 2 — Voo nas nuvens e conteúdo contínuo (`S5 → S5b → S6`)

Data: 2026-11-16  
Branch: `agy/croqui-frontal` (sem push)

### Tarefa 1 — Inserção de `S5b-voo-nuvens.mp4` no trecho `S5.mp4`
- **Limpeza do vídeo fonte (`assets/videos/novos/S5b-voo-nuvens.mp4`):**
  - HEVC 1920×1080, 24 fps, 193 quadros (`8,04 s`), com a mesma borda escura inferior de 2 px (linhas 1078–1079) identificada em `S5-croqui-frontal.mp4`; removido o defeito com `crop=1914:1076:3:0,scale=1920:1080:flags=lanczos` simétrico ao centro.
  - Removido o quadro 0 de `S5b` (`trim=start_frame=1`) na junção com o quadro 192 de `S5-croqui-frontal.mp4` para evitar quadro duplicado na conversão a 30 fps (`MAD = 5,58`).
- **Montagem final de `assets/videos/S5.mp4`:**
  - Concatenação `[S5-croqui-frontal (0..192)] → (emenda direta) → [S5b-voo-nuvens (1..192)]` convertida a 30 fps (`0..480`), seguida de `tpad=stop_mode=clone:stop_duration=0.4` + `xfade=transition=fade:duration=0.4:offset=16.000` para os quadros `160–432` de `versao-anterior/v12b/S5.mp4`.
  - Especificação final (`ffprobe`): H.264 Main, `1920×1080`, `yuv420p`, `bt709`, `30 fps`, `bf=0`, `g=150`, sem áudio, **753 quadros** (`0–752`, `25,10 s`).
- **Recortes em `src/config/motion.ts` e manifesto (`public/frames/manifest.json`):**

| Trecho | `arquivo` | `recorte` | Quadros | Duração | `section` | `vhPorSegundo` | `theme` (manifesto / regra) | `tint` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S5` | `S5` | `0..240` | `241` | `8,03 s` | `null` | `60` | `dark-on-light` (`temaAte: { tema: 'dark-on-light', ate: 0.5 }`) | `#8A939A` |
| `S5b` | `S5` | `240..480` | `241` | `8,03 s` | `null` | `60` | `dark-on-light` | `#9EADBE` |
| `S6` | `S5` | `480..752` | `273` | `9,10 s` | `'solucoes'` | `60` | `light-on-dark` (herda `dark-on-light` em `< 0,5`) | `#8CC2E6` |

- Também atualizados `assets/videos/README.md` e `scripts/test-pipeline.mjs` (incluindo geração e limpeza do keyframe `S5b-fim`).

### Tarefa 2 — Conteúdo contínuo do rasgo de papel até `"VOE MAIS ALTO"`
- **Estrutura de zona e alinhamento (`src/pages/index.astro`, `src/lib/filme.ts`):**
  - `como-funciona` e `reativacao` agrupados na mesma `.zona--trecho` (`data-zona="S5,S5b,S6"`, `data-zona-fim="topo"`, total `2082 vh`); removida `zonaVaziaAntes` de `solucoes`.
  - Adicionado `display: flow-root;` em `:global(html.motor-ativo) .zona--trecho` para impedir colapso da margem negativa inferior de `#reativacao` para fora da zona, garantindo que `zona.bottom === #solucoes.top` e que `#solucoes` pouse sempre sobre o quadro `752` (`parado` no `S6`).
  - Adicionada `fundoEstaticoTrecho('S5b')` em `src/lib/filme.ts` como imagem estática de `#reativacao` em `prefers-reduced-motion` ou sem JS.
- **Coreografia e legibilidade (`src/components/sections/Reativacao.astro`, `src/scripts/effects/voo-continuo.ts`, `src/scripts/effects/index.ts`, `src/components/sections/Solucoes.astro`):**
  - `#reativacao` torna-se uma trilha sticky (`.reativacao__palco`) conduzida por GSAP + ScrollTrigger (100% reversível), alternando 4 blocos pelos cantos/terços livres da andorinha.
  - Em `Solucoes.astro`, removidos `data-entra` dos cards/rodapé e `position: absolute; top: 5.5rem` de `.sol__rotulo` abaixo de `820 px` para entrada contínua sem colisão com o Bloco 4 no mobile (`360×780` e `390×844`).
  - Textos usados **100% de `src/content/copy.ts`** (nenhum texto novo inventado; nenhum `[TODO]` necessário):

| `%` da zona (`[data-croqui-fim] → #solucoes`) | Trecho de vídeo | Bloco visível | Origem em `src/content/copy.ts` | Superfície e posição |
| --- | --- | --- | --- | --- |
| `0% – 24%` | `S5` (`0.00–0.75`, rasgo) | **Bloco 1** — `"Quem sumiu, volta."` + CTA `"Quero meu agente"` | `copy.reativacao` | Véu navy esfumado + halo (`--halo-volta`); esquerda (desktop) / terço superior (mobile) |
| `22% – 55%` | `S5` → emenda `240` → `S5b` (`0.00–0.75`) | **Bloco 2** — `"Feito sob medida, não robô genérico."` | `copy.hero.rotulo` + `copy.porQue.diferenciais[0]` | Cartão branco fosco 94% + rótulo `#a23d00`; topo direito (desktop) / terço inferior (mobile) |
| `52% – 78%` | `S5b` → crossfade `480` → `S6` (`0.00–0.34`) | **Bloco 3** — `"Quem constrói o seu agente é quem atende você."` | `copy.porQue.diferenciais[3].titulo` + `copy.prova.fundador.frase` | Cartão branco fosco 94% + rótulo `#a23d00`; base esquerda (desktop) / terço superior (mobile) |
| `75% – 96%` | `S6` (`0.34–0.90`, subida) | **Bloco 4** — `"Escolha por onde começar."` | `copy.solucoes.cardsRotulo` + `copy.solucoes.titulo` + `copy.solucoes.cards[1].para` | Cartão branco fosco 94% + rótulo `#a23d00`; base direita (desktop) / terço inferior (mobile) |
| `100%` | `S6` quadro `752` (`parado`) | `#solucoes` — `"VOE MAIS ALTO"` + cards `Site`, `Site + Agente`, `Agente` | `copy.solucoes` | Cards vidro claro 86% abaixo de `--sol-topo`, alinhados no topo |

### Verificação e resultados finais
- `npm run check` (`astro check`): **0 erros, 0 avisos, 0 hints** em 70 arquivos.
- `npm run build` (`astro build`): **2 páginas construídas em 1.47 s** sem erros nem avisos.
- `npm run test:pipeline`: **exit 0** em **127.4 s** (`S5` `0–240` = 241, `S5b` `240–480` = 241, `S6` `480–752` = 273; emendas contínuas em `240` e `480`).
- `qa/tests/v13-conteudo-continuo.mjs`: **exit 0**
  - `desktop` (`1440×900`): **51/51 passos** (`yIni=25732`, `yFim=39426`, `vazios=0`, `sobrepostos=0`, `cortes=0`, `parados=0`, `erros=0`).
  - `mobile` (`390×844`): **51/51 passos** (`yIni=24859`, `yFim=37707`, `vazios=0`, `sobrepostos=0`, `cortes=0`, `parados=0`, `erros=0`).
  - `mobile360` (`360×780`): **51/51 passos** (`yIni=23414`, `yFim=35296`, `vazios=0`, `sobrepostos=0`, `cortes=0`, `parados=0`, `erros=0`).
  - `reduzido` (`desktop` e `mobile`): **4/4 blocos visíveis, `overlaps=0`**, sem rolagem horizontal.
- `scripts/contraste.mjs`:
  - Varredura ao longo do trecho `S5/S5b/S6` (`--ys 25732..39426`, `148` caixas): **0 abaixo da meta** (`exit 0`; rótulos `.voo-card__rotulo` em `5.96–6.38 >= 4.5`; `"volta."` `3.24 >= 3.0`; `"Quero meu agente"` `3.40 >= 3.0`).
  - Varredura `--preset zonas` (`1107` caixas): **0 falhas em `#como-funciona`, `#reativacao` e `#solucoes`** (restaram apenas 5 ocorrências pré-existentes da linha de base no Hero `y=2` e `21:48` em `RovFaz`).
  - Varredura `--reduzido` em `#reativacao` e `#solucoes` (`127` caixas): **0 falhas em `#reativacao` e `#solucoes`** (apenas 2 ocorrências da linha de base na borda estática inferior de `#como-funciona`).
- Demais suítes no build final:
  - `qa/tests/v12-fluxo.mjs`: **exit 0** (0 falhas, 0 erros de página, ida/volta contínuas e `#solucoes` parada no quadro 752 de `S6` com `tema` coerente em todos os pontos).
  - `qa/tests/como-funciona-geometria.mjs`: **13/13 OK**.
  - `qa/tests/zonas-texto.mjs`: **69/69 passaram**.
  - `qa/tests/responsivo-acessibilidade.mjs`: **100/100 passaram**.
  - `qa/tests/links-seo.mjs`: **89/89 passaram**.
  - `qa/tests/transicao-liquida.mjs` (`QA_REVERSO=1`): **12/12 `ok: true`**, `difCanvasIdaVolta: 0`.
  - `scripts/qa.mjs --no-serve`: **28 screenshots**, 0 erros de console/página, `Resultado: OK`.
- **Inspeção visual (`qa/screenshots/v13-voo-nuvens/`)**: todas as 14 capturas (`{rasgo-papel,emenda-croqui-voo,meio-voo,crossfade-voo-s6,subida-s6-fim,voe-mais-alto,reduzido}-{desktop,mobile}.png`) inspecionadas diretamente, sem obstrução da andorinha, sem quadros vazios, sem colisões e com header em contraste adequado ao fundo (`dark-on-light` no papel e nuvens claras; `light-on-dark` no céu azul até `"VOE MAIS ALTO"`).

### Pendências / observações
- Os frames de vídeo em `public/frames/` continuam excluídos pelo `.gitignore` e são gerados via `npm run frames`.
- Não foi feito `git push` nem troca de branch (`agy/croqui-frontal`).
