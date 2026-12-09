# DECISIONS

Formato: data · decisão · motivo · como reverter.

## 2026-11-04 · Branch do site novo
- **Decisão:** a branch `claude/festive-meitner-iw03tk` parte da `rov-site-pack`; o pack foi movido de `rov-site-pack/` para a raiz (`CLAUDE.md`, `AGENTS.md`, `docs/`, `referencias/`, `assets/`). A `main` não muda.
- **Motivo:** aprovado pelo Tony (branch nova a partir da `rov-site-pack`, com o pack na raiz).
- **Reverter:** `git mv` de volta para `rov-site-pack/` ou recriar a branch a partir de `origin/rov-site-pack`.

## 2026-11-04 · Mapeamento dos vídeos (pelo conteúdo, não pelo nome)
| Item do Tony | Arquivo no repositório | Original |
| --- | --- | --- |
| S0, loop do hero | `assets/videos/L0-hero-loop.mp4` | `hf_20261104_031424_d5cd41a6-….mp4` |
| S1, mergulho | `assets/videos/S1.mp4` | `hf_20261104_033247_35c4b7c7-….mp4` |
| S1.5, descida | `assets/videos/S1b.mp4` | `hf_20261104_035724_5cdbb21f-….mp4` |
| S2, até o fio | `assets/videos/S2.mp4` | `hf_20261104_041202_82da34bc-….mp4` |
| Loop do fio | `assets/videos/L2-fio-loop.mp4` | `Barn_swallow_preening_on_wire_9a072dc6_1080p.mp4` |
| S3, decolagem e rasante | `assets/videos/S3.mp4` | `Barn_swallow_flying_over_meadow_116b9c19_1080p.mp4` |
| S4, formação do bando | `assets/videos/S4.mp4` | `Swallows_flying_in_formation_6a386fc7_1080p.mp4` |

- Não usado: `hf_20261104_032553_561af842-….mp4` (o mesmo S1 em 856×478, 30 fps).
- Os arquivos são **cópias** idênticas (conferidas por hash) dos originais enviados na conversa; os originais não foram alterados.
- Diferenças de conteúdo em relação à descrição: no S1 a guia entra nas nuvens, mas não vira de cabeça para baixo; o S4 termina com 4 andorinhas em fila diagonal, não em V.
- **Reverter:** renomear os arquivos em `assets/videos/` e rodar `npm run frames`.

## 2026-11-04 · Estrutura de trechos e loops
- **Decisão:** trechos podem ter sufixo de letra (`S1b`). Ordem: L0 → S1 → S1b → S2 → L2 (seção 2) → S3 → S4 → S5…S9 → LF. S1b e S2 formam uma zona de viagem só. S5–S9 e LF em placeholder.
- **Motivo:** vídeos gerados pelo Tony (itens D e E do inventário, ajustados à lista final de 7 vídeos).
- **Reverter:** editar a tabela de capítulos em `src/config/motion.ts` e a seção "Conceito" de `docs/MOTION.md`.

## 2026-11-04 · Loop no meio da página (L2)
- **Decisão:** o L2 toca enquanto a seção 2 está na tela; entrada e saída com a nuvem de meio-tom curta, sem travar o scroll.
- **Motivo:** o loop pode estar em qualquer quadro; sem disfarce a imagem pula.
- **Reverter:** marcar o L2 como desativado em `src/config/motion.ts`; a seção 2 fica parada no `S2-fim`.

## 2026-11-04 · Os vídeos são a verdade
- **Decisão:** o keyframe de cada seção é o último quadro do trecho que chega nela, em `assets/keyframes/from-video/`. `K0.png` e `K1.png` ficam só como reserva.
- **Motivo:** K0 × início do L0 = 0,83 e K1 × fim do S1 = 0,85 (não batem com os vídeos).
- **Reverter:** apontar os pôsteres de volta para `K0.png`/`K1.png` em `src/config/motion.ts`.

## 2026-11-04 · Normalização de toda entrada de vídeo
- **Decisão:** o pipeline corta e redimensiona para 16:9 1920×1080, converte para 24 fps e descarta o áudio; aceita qualquer codec. Nunca rejeita um vídeo por formato.
- **Motivo:** os vídeos chegam em 1928×1076, 1934×1080, 2048×1144, 24 e 30 fps, H.264 e HEVC.
- **Reverter:** ajustar os parâmetros em `scripts/extract-frames.mjs`.

## 2026-11-04 · Fusão na emenda S3 → S4
- **Decisão:** quando o SSIM entre o fim de um trecho e o início do seguinte for menor que 0,85, fundir os 3 primeiros quadros do seguinte. Hoje só a S3 → S4 (0,607) se enquadra.
- **Motivo:** a cena é a mesma, mas a batida de asa pula 1–2 quadros.
- **Reverter:** desligar `seamBlend` em `src/config/motion.ts`, ou o Tony gera o S4 de novo a partir de `assets/keyframes/from-video/S3-fim.png`.

## 2026-11-04 · Codex edita direto, Claude revisa
- **Decisão:** o Codex (GPT 6.1 Sol e Terra, logado com a conta ChatGPT do Tony) edita arquivos sozinho com `codex exec -s workspace-write -C <pasta> -m <modelo> "<tarefa>"`, sempre numa pasta ou worktree limitada à tarefa. O orquestrador revisa todo o diff antes do commit.
- **Motivo:** pedido do Tony para economizar tokens do Claude Code. A permissão está em `.claude/settings.local.json` (não versionado), liberando só comandos `codex exec`.
- **Observações:** nesta versão do Codex (0.166.0) a opção é `-s workspace-write`; `--full-auto` não existe. O login do Codex vale só enquanto esta máquina estiver ligada; numa sessão nova, refazer `codex login --device-auth`.
- **Reverter:** apagar as regras de `codex exec` de `.claude/settings.local.json`, ou rodar o Codex com `-s read-only` e aplicar os diffs à mão.

## 2026-11-04 · Site antigo em `_legado/`
- **Decisão:** o código, os relatórios e o QA do site antigo foram movidos com `git mv` para `_legado/` (`site-antigo/`, `docs/`, `verificacao/`). Ficaram na raiz só os dados reais reaproveitados: `rov.config.json` e `content/legal/`.
- **Motivo:** o site novo substitui o antigo nesta branch, sem apagar nada (pedido do Tony). `_legado/` está fora do build e do `tsconfig`.
- **Reverter:** `git mv` de volta, ou usar a `main`, que continua intacta.

## 2026-11-04 · Versões e ferramentas
- **Decisão:** Astro 7.4.5, TypeScript 6.0.3 (o `@astrojs/check` ainda não aceita o TS 7), GSAP 3.15.1, Lenis 1.3.27. Playwright usado pela instalação global (não entra no `package.json`). O `astro preview` do Astro 7 usa trava de arquivo; o `scripts/qa.mjs` passa `--ignore-lock` depois de conferir que a porta está livre.
- **Motivo:** versões estáveis mais recentes compatíveis entre si.
- **Reverter:** ajustar o `package.json`.

## 2026-11-04 · Demo sem número ainda
- **Decisão:** enquanto o número do agente de demonstração não existir, os botões "Falar com nosso agente agora" abrem o WhatsApp de contato, com a mensagem da demo.
- **Motivo:** o botão não pode ficar quebrado; o número da demo é TODO do Tony.
- **Reverter:** preencher `demoAgentNumber` em `src/config/site.ts`.

## 2026-11-04 · Contraste AA com o laranja da marca
- **Decisão:** o laranja da marca `#FF6A00` continua sendo o acento, mas o texto usa tons que passam no AA:
  - botão principal: fundo `--orange-cta` (`#E85F00`) com texto branco em 800 e ≥ 1.1875rem (texto grande, 3,5:1);
  - texto laranja pequeno e pílula do header no tema claro: `--orange-text` (`#B84700`, 5,3:1 sobre branco);
  - palavra em destaque dos títulos: `--orange-cta`; sobre os capítulos azuis ela ganha um "marca-texto" branco (laranja sobre azul não tem contraste de luminância nenhum, 1,1:1).
- **Motivo:** `#FF6A00` com branco dá 2,9:1 e sobre o azul `#0099FF` dá 1,1:1; a regra fixa 10 do CLAUDE.md exige AA. Achado da revisão do GPT 6.1 Sol.
- **Reverter:** em `Titulo.astro`, tirar o fundo do destaque e voltar a cor para `var(--orange)`; em `tokens.css`, apontar `--orange-cta` para `#FF6A00`.

## 2026-11-04 · Quadros comprimidos na memória, poucos decodificados
- **Decisão:** o motor guarda os quadros ainda comprimidos (~40 KB cada) dos 3 trechos mais próximos (atual, à frente e atrás na direção do scroll) e mantém decodificados só 24 quadros no desktop / 48 no mobile, ao redor do quadro atual. O último quadro desenhado nunca é liberado (continuidade).
- **Motivo:** um quadro desktop decodificado ocupa ~4,7 MB; um trecho inteiro passaria de 600 MB. A versão anterior (trechos inteiros decodificados) derrubaria navegadores fracos.
- **Reverter:** ajustar os limites em `montar()` (`new FrameStore(tela, 3, 24)`) em `src/scripts/engine/motor.ts`.

## 2026-11-04 · Frames gerados no build, não versionados
- **Decisão:** `public/frames/`, `public/video/` e `public/keyframes/` ficam fora do git; o `vercel.json` roda `npm run frames && npm run build` (≈ 3 min a frio). `assets/keyframes/from-video/*.png` (gerados pelo pipeline) continuam versionados porque são a referência visual dos keyframes.
- **Motivo:** ~43 MB de quadros gerados mudariam a cada ajuste do pipeline e incham o histórico.
- **Reverter:** tirar as linhas do `.gitignore` e versionar `public/frames` etc.; voltar o `buildCommand` para `npm run build`.

## 2026-11-04 · Fundo estático até a primeira pintura do motor
- **Decisão:** o `<head>` liga as zonas de viagem (`motor-ativo`) antes da pintura, mas os fundos estáticos de cada seção (keyframe/pôster) só somem quando o motor pinta o primeiro quadro (`motor-pintou`). Se o motor falhar, a página volta a ficar estática (`motor-parado`).
- **Motivo:** rede lenta não pode mostrar só o céu vazio; falha do motor não pode deixar a página sem fundo. Achado da revisão do GPT 6.1 Sol.
- **Reverter:** trocar `motor-pintou` por `motor-ativo` nos seletores de fundo em `src/pages/index.astro`.

## 2026-11-04 · Vidro dos cards e véu de leitura
- **Decisão:** cards com texto usam `--glass-card` (azul-escuro translúcido nos capítulos azuis; branco leitoso nos claros) em vez de `--glass` (14% branco). Blocos de texto sobre o vídeo usam a classe `.veu` (halo suave atrás do texto).
- **Motivo:** texto branco sobre céu claro com vidro 14% branco fica abaixo de 3:1; a regra 10 (contraste AA) vale para o texto sobre o fundo. O halo localizado preserva o visual claro (sem escurecer a tela inteira).
- **Reverter:** `CardVidro.astro` voltar a `var(--glass)`; remover `.veu` de `base.css` e dos componentes.

## 2026-11-04 · Como chamar o Codex
- **Decisão:** todo `codex exec` em segundo plano roda com `< /dev/null`; o QA visual (Playwright) das tarefas do Codex é feito pelo orquestrador na integração.
- **Motivo:** sem stdin fechado o `codex exec` fica parado em "Reading additional input from stdin" (perdemos ~15 min na volta 03); o sandbox `workspace-write` do Codex não deixa abrir porta local nem iniciar o Chromium.
- **Reverter:** nada a reverter; é só o jeito de chamar.

## 2026-11-04 · Fundo de reserva dentro do `Secao`
- **Decisão:** o componente `Secao` calcula sozinho o fundo estático (pôster do loop ou keyframe de chegada) e o tema do texto daquela seção, pelos helpers de `src/lib/filme.ts`.
- **Motivo:** cada seção nova ganha o fallback de movimento reduzido/sem JS sem precisar lembrar (achado da revisão do Sol nas seções 04–05).
- **Reverter:** voltar a passar `class`/`style` de fundo a partir do `index.astro`.

## 2026-11-04 · Cues de sincronia com o vídeo
- **Decisão:** cues definidos em `src/config/motion.ts` (escolhidos olhando os quadros): S2 `pouso-no-fio` no quadro 104; S4 `modulo-1/2/3` nos quadros 54, 100 e 150 (entrada da 2ª, 3ª e 4ª andorinhas). O pipeline copia para o manifest e o motor dispara `rov:cue` (com direção) ao cruzar cada quadro, inclusive em saltos.
- **Reverter:** apagar os `cues` em `motion.ts` e rodar `npm run frames`.

## 2026-11-04 · Seção de módulos fixada durante o S4 (desktop)
- **Decisão:** no desktop (≥ 820 px) a seção de módulos fica `sticky` enquanto o S4 toca por baixo (zona de viagem depois da seção, com `margin-top: -50vh` e `padding-bottom: 110vh` no invólucro), para cada card entrar quando a andorinha correspondente entra no bando. No celular, fluxo normal com entrada por scroll.
- **Motivo:** sem isso a seção só aparecia depois do S4 e os cues disparavam com os cards fora da tela (achado do Sonnet no item 23).
- **Reverter:** tirar `fixa: true` do item `modulos` em `src/pages/index.astro`.

## 2026-11-04 · Formulário sem JavaScript
- **Decisão:** campos e botão ficam num `<fieldset disabled>` habilitado pelo script; sem JS aparece só o link do WhatsApp (`<noscript>`).
- **Motivo:** site estático não recebe POST; sem JS o GET colocaria nome e telefone na URL (achado da revisão do Sol).
- **Reverter:** remover o `disabled` do fieldset em `Formulario.astro`.

## 2026-11-04 · Desfoque mais leve (desempenho da rolagem)
- **Decisão:** `--glass-blur` de 18 px para 12 px (8 px no celular) e o halo `.veu` sem `filter: blur` (o degradê radial já é suave).
- **Motivo:** medição da rolagem completa (Chromium headless, 1440×900): o desenho do motor custa 0,27 ms (mediana), mas os desfoques faziam 361 quadros acima de 17 ms e 27 tarefas longas. Véu sem filtro + vidro 12 px: 174 quadros > 17 ms e 1 tarefa longa (sem nenhum desfoque: 55 e 2). O visual muda muito pouco.
- **Reverter:** `--glass-blur: 18px` em `tokens.css` e `filter: blur(8px)` em `.veu::before` (`base.css`).

## 2026-11-04 · Codex sem limite de uso: Sonnet assume os papéis do GPT 6.1
- **Decisão:** enquanto o Codex estiver bloqueado pelo limite de uso (até ~10h26), revisões e os revisores "Hacker" e "Programador sênior" da banca usam Sonnet 5.5 em contexto novo, que não escreveu o código revisado. A revisão cruzada continua valendo (quem revisa nunca é quem fez).
- **Motivo:** o loop não pode parar (modo noturno); ver BLOCKERS.md.
- **Reverter:** voltar ao roteamento original quando o Codex responder (testar com `codex exec -m gpt-6.1-terra "ok"`).

## 2026-11-04 · Quadros em dois níveis (esparso e completo) e S1 só inteiro depois da 1ª interação
- **Decisão:** cada trecho baixa primeiro um conjunto esparso (primeiro, último e 1 a cada 8 quadros, ~1/8 do peso) e só depois o resto. Inteiro: o trecho atual; o da frente só depois da metade do atual (como pede o MOTION); parado numa seção, o próximo. O do outro lado fica esparso. No hero, o S1 baixa esparso depois do `load` e inteiro na primeira interação (roda, toque, clique, tecla) ou 5 s depois do `load`. Quando o quadro pedido ainda não chegou, o motor decodifica o arquivo baixado mais próximo (o scrub anda aos saltos curtos).
- **Motivo:** revisão 28 (D1/D5): a primeira carga do desktop era 5,42 MB, porque o S1 inteiro (4,4 MB) baixava logo após o `load`. Agora: 1,39 MB no desktop e 0,55 MB no celular até `load` + 2 s.
- **Reverter:** em `linha-do-tempo.ts → prioridade()`, devolver `completo: true` para todos; em `motor.ts`, `s1Completo = true` desde o início.

## 2026-11-04 · Fundo de reserva só no hero com o motor ligado
- **Decisão:** com `motor-ativo` e antes de `motor-pintou`, só a seção do hero carrega o keyframe de reserva. Se o motor falhar, `motor-ativo` sai e os outros fundos voltam.
- **Motivo:** revisão 28 (D2): os keyframes das outras seções (~250 KB) baixavam na carga sem nunca aparecer.
- **Reverter:** apagar a regra `.fundo-estatico:not([data-section='hero'])` em `src/pages/index.astro`.

## 2026-11-04 · Céu do placeholder: azul fundo da paleta com nuvens de meio-tom
- **Decisão:** os trechos sem vídeo usam o azul mais fundo de `motion.placeholderColors` (#0077D9) em toda a altura, com o topo um pouco mais fundo. Não usam o degradê com os azuis claros da lista. A luz e a variação vêm das nuvens de meio-tom (`engine/nuvens.ts`), que cruzam a tela durante a viagem subindo com o scroll e somem nas pontas, então nunca ficam atrás do texto parado. Entre dois placeholders há crossfade. O rodapé sem vídeo usa o mesmo céu do último trecho, sem corte na passagem S9 → rodapé.
- **Motivo:** revisões 28 (D8, D9) e do motor da volta 06. Com os azuis claros da paleta, o texto pequeno ficava com 3,2–3,7:1 nas seções 4–8 e no rodapé, abaixo do AA, que é regra fixa e vem antes da BRAND. Com #0077D9 o branco tem 4,5:1 mesmo fora do véu de leitura. O "azul chapado" que a revisão BRAND apontou fica atenuado pelas nuvens e pelos divisores de meio-tom, e some de vez quando os vídeos S5–S9 e LF chegarem.
- **Reverter:** `degradeDoCapitulo()` em `src/scripts/engine/motor.ts`.

## 2026-11-04 · Texto secundário e rótulos mais claros (contraste AA)
- **Decisão:** `--fg-soft` (texto secundário nos capítulos azuis) passa de 86% para 94% de branco. O rótulo "CAP. …", a linha do fundador e a linha legal do rodapé usam branco pleno (`--fg`).
- **Motivo:** medição por pixel (fundo p95 atrás de cada texto, com a transparência do texto composta): esses textos ficavam entre 3,8 e 4,4:1.
- **Reverter:** `tokens.css` (`--fg-soft`), `Rotulo.astro`, `Prova.astro` (`.fundador__meta`) e `Rodape.astro`.

## 2026-11-04 · Rolagem rápida baixa só o conjunto esparso
- **Decisão:** um trecho só é promovido a "completo" depois de 350 ms no mesmo estado. Quem atravessa o site voando fica com o conjunto esparso (1 a cada 8 quadros), que basta em alta velocidade.
- **Motivo:** revisão do motor (volta 06): numa rolagem rápida o desktop baixava 6,9 MB; agora baixa 5,6 MB. A rolagem lenta continua igual (todos os quadros, 0 erro).
- **Reverter:** `PERMANENCIA_MS = 0` em `src/scripts/engine/motor.ts`.

## 2026-11-04 · Desvios do MOTION mantidos (revisão 28)
- **Trava do hero em 0,5 tela, não "no primeiro movimento":** o S1 começa quando o hero está meio fora da tela. Assim a pessoa ainda lê e rola o próprio hero (subtítulo e botões) antes da nuvem cobrir. Reverter: `inicio: topo - vh` em `linha-do-tempo.ts → medir()`.
- **Conjunto de quadros (desktop/mobile) escolhido uma vez no carregamento:** trocar no meio da visita descartaria tudo que já foi baixado. Quem cruza 820 px girando um tablet continua com o conjunto inicial.
- **Normalização pelo centro:** o recorte do vídeo para 16:9 é feito pelo centro, e o `focus` do capítulo só vale no desenho (cover). Todos os vídeos atuais já são 16:9.
- **Orçamento ≤ 16 ms por quadro:** os números do Chromium headless (renderização por software) não servem de prova. A medição em navegador com GPU fica para a avaliação final (item 30).

## 2026-11-04 · Hero: ROV acima do texto e véu de leitura próprio
- **Decisão:** o tamanho do ROV gigante é calculado pelo efeito 0 (`rov-layers.ts`), medindo o topo do bloco de texto: a base das letras fica pelo menos 34 px acima do rótulo, com o teto da BRAND (`--fs-rov`; 44vw no celular). O bloco de texto do hero tem um véu próprio. No desktop é uma elipse azul-marinho (~0,64) embaixo à esquerda; no celular, uma faixa de largura total. A dica de rolagem saiu do fluxo no desktop (canto inferior direito, vidro claro).
- **Motivo:** revisão BRAND (alto): o título colidia com o ROV. Com o texto mais baixo, o subtítulo e o botão de contorno caíram sobre as nuvens brancas (1,3–3,1:1). Com o véu: 5,3–9,4:1.
- **Reverter:** `Hero.astro` (`.hero__texto::before`) e `dimensionar()` em `rov-layers.ts`.

## 2026-11-04 · Header: véu de largura total no lugar dos halos
- **Decisão:** sem o `.veu` radial atrás de cada item, que aparecia como manchas. No lugar, um véu único em degradê atrás do header inteiro, e vidro rolado mais transparente no tema azul (6% de `--tint`).
- **Motivo:** revisão BRAND (alto). Contraste medido por pixel em 20 posições de rolagem: ≥ 5,5:1 no desktop e ≥ 6,7:1 no celular.
- **Reverter:** `Header.astro` (`::after`).

## 2026-11-04 · Divisores de meio-tom por id de seção
- **Decisão:** `divisoresMeioTom` em `motion.ts` usa o id HTML da seção (`solucoes`, `por-que`, `pra-quem`, `contato`), não o `secao`, porque prova e perguntas compartilham o `secao` de por-que e pra-quem.
- **Reverter:** apagar as entradas da chave.

## 2026-11-04 · Versão do vídeo nas URLs de mídia (?v=)
- **Decisão:** o manifest leva um hash curto de cada vídeo (`rev`). As URLs de vídeo, pôster e keyframe saem do pipeline com `?v=<hash>`, e o motor acrescenta o mesmo `?v=` a cada quadro.
- **Motivo:** banca, rodada 1 (Programador sênior). O `vercel.json` guarda `/frames`, `/video` e `/keyframes` por 1 ano (`immutable`), e os nomes não mudam (`0001.webp`, `L0.mp4`). Se o Tony trocasse um vídeo já existente, quem já visitou continuaria vendo o antigo. Com o hash na URL, trocar o vídeo muda o endereço.
- **Reverter:** `rev`/`comV` em `scripts/extract-frames.mjs` e `urlDoQuadro` em `src/scripts/engine/manifest.ts`.

## 2026-11-04 · Contraste AA: véu retangular, vidro mais escuro, rótulos de 15 px (banca, rodada 1)
- **Decisão:**
  - O `.veu` deixa de ser um halo radial e vira um retângulo de bordas esfumadas, com `--veu-texto` a 0,52 nos capítulos azuis e 0,72 de branco nos claros. O halo radial sumia nos cantos do bloco de texto.
  - `--glass-card` passa de 0,42 para 0,62.
  - Rótulos passam de 13 para 15 px.
  - Na página parada (movimento reduzido ou sem JS): céu de reserva azul fundo, véu leve por seção e emendas suaves entre seções.
  - O 1º trecho herda o tema do loop do hero até a metade.
  - A varredura `scripts/contraste.mjs` mede todo texto visível por pixel, a cada 450 px de rolagem.
- **Motivo:** banca, rodada 1 (REPROVADO pela regra 10: B1–B3). A regra AA vem antes da BRAND ("claro e vibrante"): o site fica um pouco mais escuro atrás do texto.
- **Reverter:** `tokens.css`, `.veu` em `base.css` e as regras `.fundo-estatico` em `src/pages/index.astro`.

## 2026-11-04 · Foco: revelar sempre, rolar só no teclado (banca, rodada 2, M1)
- **Decisão:** quando um item ainda transparente recebe foco, ele aparece. A página só rola até ele se o foco veio do teclado (`:focus-visible`) e se ele não é o alvo de uma âncora (`tabindex=-1`), porque esse rolamento é do `irPara`. Se outro `scrollTo` interromper o `irPara`, um timeout de 1,6 s religa a trava do hero.
- **Motivo:** o rolamento do foco brigava com as âncoras do header. A seção pousava a 1/3 da tela, a trava do hero ficava desligada para sempre e um clique de mouse num item cortado fazia a página saltar 565 px.
- **Reverter:** o filtro `:focus-visible` em `aoFocar` (`entradas.ts`) e `fimAncora` em `motor.ts`.

## 2026-11-04 · Nuvem branca das transições mantida (banca, rodada 2, M2)
- **Decisão:** a cobertura branca de meio-tom na entrada e saída dos loops (hero↔S1, L2) fica como está, com cobertura total. No celular fraco ela vira um flash branco curto.
- **Motivo:** está especificada no MOTION.md e esconde a troca entre o vídeo e o canvas: com teto de opacidade, a troca apareceria. Ela dura 250–800 ms, aparece 1 vez por passagem e fica abaixo de 3 por segundo. Dois revisores acharam forte. Deixar azulada ou mais leve é decisão visual do Tony (ver PROGRESS, "Para o Tony amanhã").
- **Reverter / mudar:** a cor `'#FDFDFE'` passada à `Transicao` em `motor.ts`.

## 2026-11-04 · Avaliação final (Fable 5.1): só a parte segura do LCP foi aplicada
- **Decisão:**
  - Aplicadas: imports dos efeitos em paralelo e antecipados (iniciados junto com o motor) e preload da Cormorant 300 na página inicial.
  - Não aplicadas, porque mudam o visual ou o ritmo e vão para aprovação do Tony (PROGRESS, "Para o Tony amanhã"): as outras sugestões de desempenho, como renderizar o ROV no HTML e trocar o vidro por cor sólida no celular, e todas as de visual, ritmo, cor e texto.
- **Motivo:** regra do item 30. O LCP do celular (3,5 s) descumpria a meta de 2,5 s do MOTION; a parte segura o levou a 3,3 s.
- **Reverter:** `precarregarEfeitos()` em `src/scripts/effects/index.ts` e `src/pages/index.astro`; o preload `fonteRov` em `src/layouts/Base.astro`.


## 2026-11-04 · Vídeos de fundo trocados pelas versões editadas pelo Tony (partes 1 e 2)
- **Decisão:**
  - `S1`, `S1b` e `S2` vêm de `assets/videos/novos/rov-parte-1.mp4`; `S3` e `S4` vêm de `rov-parte-2.mp4`. Os cortes foram feitos por quadro e conferidos por semelhança com os keyframes de chegada.
  - Cada trecho foi **desacelerado uniformemente em 1,5×**, porque as partes vieram aceleradas cerca de 1,5×. Assim o ritmo interno da edição se mantém, e a página e o scroll ficam com mais ou menos o mesmo comprimento e a mesma densidade de quadros de antes.
  - Os vídeos anteriores estão em `assets/videos/versao-anterior/`.
  - Cues refeitos por comparação de imagem: pouso no fio 104 → 94; módulos 54/100/150 → 49/95/145. O rastro do S1 foi remapeado para os quadros novos.
  - `--veu-texto` passou de 0,52 para 0,56: uma nuvem mais clara atrás do rótulo do cap. 1 no celular deixava o texto em 4,0–4,3:1.
- **Quem fez:**
  - Gemini 4 Argon (Antigravity CLI), só lendo, assistiu aos vídeos e mapeou cortes e cues (`qa/videos-v2/ANALISE-agy.md`).
  - GPT 6.1 Sol (Codex) cortou, regenerou e ajustou (`qa/videos-v2/RELATORIO.md`).
  - Opus integrou e verificou: build e check 0/0/0, QA 0 erros, rolagem rápida e lenta sem erro, contraste AA 0 falhas no modo normal e no reduzido.
- **Reverter:** voltar os arquivos de `assets/videos/versao-anterior/` para `assets/videos/`, rodar `npm run frames` e restaurar os cues e `trilha-s1.ts` pelo git.

## 2026-11-04 · Troca loop ↔ filme pela rolagem, com dissolução em meio-tom (inspiração de conceito no pear.no)
- **Decisão:** novo modo `transitions.modo: 'rolagem'` (padrão).
  - Em repouso, o `<video>` do loop aparece como antes.
  - Na faixa de dissolução (`bandaDissolucao` = 22% do trecho vizinho a um loop), o canvas desenha o quadro atual do vídeo, no mesmo lugar, dentro de uma grade de pontos de meio-tom cuja cobertura segue a rolagem. O loop se esfarela em pontos e revela o filme, e se refaz ao voltar.
  - Sem trava, sem nuvem branca, sem clarão no celular fraco; reversível.
  - O modo antigo continua disponível (`modo: 'nuvem'`).
- **Motivo:** pedido do Tony, que apontou a troca do pear.no como referência. Do HTML enviado só tiramos o conceito (vídeo desenhado no mesmo canvas, troca guiada pela rolagem). Nenhum código, nome ou imagem do pear.no foi copiado (regra 1); a forma é a nossa, os pontos de meio-tom da marca. Também resolve o "clarão branco" apontado pela banca (M2) e pelo Fable (#6).
- **Revisão:** GPT 6.1 Sol (Codex) achou 1 alto e 2 médios, todos corrigidos:
  - dissolução também quando o quadro do trecho ainda não chegou;
  - novas tentativas de `play()` com autoplay bloqueado;
  - loop volta ao começo antes de ser desenhado.
- **Custo:** em repouso é zero, porque o próprio `<video>` aparece. Na faixa, cerca de 10 ms por quadro no Chromium sem GPU (vídeo no canvas 6,5 ms, máscara 2,9 ms). Validar num celular real.
- **Reverter:** `transitions.modo: 'nuvem'` em `src/config/motion.ts`.

## 2026-11-04 · Hero preso durante o S1 (câmera parada)
- **Decisão:** o hero fica preso na tela (`.prende` + `position: sticky`, desktop e celular) enquanto o S1 anda com o scroll; quando o trecho acaba, a página volta a rolar. A zona do S1 fica dentro do invólucro, absoluta, começando 2 px abaixo do topo: parado no topo continua o loop L0; o primeiro movimento já entra no S1. O percurso extra é um `::after` no fluxo (com `padding-bottom` o sticky não segura). O texto do hero some entre 12% e 50% do S1 (`effects/hero-preso.ts`, GSAP scrub), porque as nuvens brancas derrubariam o contraste AA.
- **Motivo:** pedido do Tony (gravação do pear.no). Análise do HTML do pear.no feita pelo Codex (GPT 6.1 Terra, só leitura): estrutura `.stage > .pin > canvas`; a lógica fica num bundle externo, nada copiado.
- **Reverter:** em `index.astro`, tirar `prende: true` do hero; apagar `effects/hero-preso.ts` e o registro em `effects/index.ts`.

## 2026-11-04 · Filme do fundo mais lento e mais suave
- **Decisão:**
  - `motion.travelVhPerSecond` de 18 para 33: cada trecho de 8 s passa de ~144vh para ~264vh de rolagem (1,8× mais lento). Zonas, hero preso e `filme.ts` já liam o valor; nada mais assumia 18.
  - Suavização no motor (`motion.suavizacao`): a posição de scroll usada para escolher estado e quadro (`yExibido`) persegue `window.scrollY` com amortecimento exponencial dependente de dt (tau 140 ms no desktop, 190 ms no celular), então um tranco da roda vira movimento contínuo. Ao chegar a menos de 0,4 px do alvo, encosta e para de pedir desenho.
  - Mistura entre quadros: o quadro N+1 é desenhado por cima do N com `globalAlpha` igual à fração, só se o vizinho já estiver decodificado (`FrameStore.decodificado`); senão desenha só o atual. Sem quadros extras na memória além da janela já existente.
  - Lenis: `lerp` 0,12 para 0,1 e `wheelMultiplier` 0,9 para 1 (`motion.lenis`).
  - Estado, tema, loops, dissolução em meio-tom, cues e `rov:quadro` passam a usar a posição exibida; `motor.estado()` continua devolvendo o alvo e `motor.estadoExibido()` é novo.
  - Revisão do orquestrador: mistura desligada no celular (`misturaQuadros.mobile: false`; a 12 fps aparecia asa "fantasma") e o texto do hero some mais cedo (4%–30% do S1).
- **Motivo:** reclamação do Tony ("os vídeos passam muito rápido"); o quadro seguia o scroll direto e pulava a cada tranco da roda, principalmente a 12 fps no celular.
- **Reverter:** `travelVhPerSecond: 18`; `suavizacao.tauMs` baixo (1) e `misturaQuadros: false` desligam a suavização; `lenis: { lerp: 0.12, wheelMultiplier: 0.9 }`.

## 2026-11-04 · v09: cenas presas e L2 durante a leitura
- **Decisão:** aplicar a seção executável v2 de `qa/tarefas/v09-cenas-presas.md`, com as notas do orquestrador tendo prioridade.
  - `S1.section = null` une S1, S1b e S2 sob o hero preso. O fade do texto continua limitado à fração real do S1, calculada pelas durações do manifest; não existe mais `#mergulho` no DOM.
  - `motion.loopPorSecao` mantém L2 nas sete seções de leitura e nos blocos que compartilham seus capítulos. A resolução prioriza vídeo próprio, vídeo mapeado e, na linha do tempo, placeholder próprio (LF). Placeholders S5–S9 também dissolvem os loops em meio-tom. Tema e tint do repouso vêm do loop.
  - Módulos permanece com os cues do S4, sem L2. A zona sustenta a fixação até S5, eliminando o padding que criava repouso sem vídeo.
  - As sete cenas usam wrappers explícitos nos componentes; `Secao.astro` permanece intacto. Isso permite manter a tabela de Por que fora do palco e prender só o topo de Problema/A ROV no celular, preservando IDs e fundos estáticos.
  - Desktop: 35svh por passo, de um a cinco passos conforme o roteiro, `scrub: 0.5`, platô de leitura nos 14% finais e cards acumulados em opacidade 1. O snap fica desativado por ausência da opção: os tipos da versão instalada do GSAP não aceitam `snap: false`.
  - Celular: Problema tem três passos de 30svh no topo e A ROV tem quatro, com o diálogo em pares; os cards ficam no fluxo. O diálogo de A ROV recebe espaçamento compacto. Se o palco não couber, há leitura guiada apenas no título, como nas demais seções móveis.
  - SplitText usa palavras em spans, `aria: 'none'` e ignora destaques/manuscritas/cola de pontuação. As linhas têm espaço real entre si. Formulário e alternativa não recebem animação de entrada; foco de teclado e âncoras pousam no platô final da cena.
  - Resize com debounce de 180ms e conclusão da carga das fontes reavaliam o cabimento. Os eventos internos `rov:cenas-desmontar` e `rov:cenas` remontam entradas/croqui com a nova posse dos alvos, sem dividir novamente títulos nem perder o SVG manuscrito. O croqui acompanha as cinco etapas entre 20% e 82% do percurso.
- **Motivo:** fazer cada rolagem conduzir a leitura enquanto o pássaro continua vivo ao fundo, sem congelamento entre capítulos, conflito entre efeitos ou controles transparentes.
- **Limites da execução:** não regenerar mídia; manter `filme.ts`, copy, configuração comercial e demais arquivos proibidos intactos. As verificações de navegador (critérios 2–7 do v2) ficam com o orquestrador, pois o sandbox não abre porta/Chromium. Sem commit ou push nesta aplicação.
- **Reverter:** restaurar pelo diff desta tarefa a configuração de movimento, os dois ajustes pontuais do motor, os wrappers/estilos e o registro dos efeitos; remover `cenas.ts`. Não é necessário regenerar frames para reverter.

## 2026-11-05 · v10: percurso exclusivo e desintegração reversível (etapa 2)
- **Decisão:** concluir o núcleo do Argon com as quatro fases originais em Canvas 2D. Cada ponta ligada a um loop de vídeo recebe `percursoVh: 70`, fora do filme; removida a configuração sem uso `bandaDissolucao`. O layout real de `.fixa` entra na medição sem limitar artificialmente a faixa a 40% da zona.
- **Correções:** guardar o quadro bruto de cada ponta independentemente, preservando as capturas ao atravessar o centro da viagem e no resize; retomar o instante original do vídeo ao recuar, mantendo a captura enquanto a busca termina; encerrar as capturas no repouso. O limite exato `t=0` retoma o loop, sem criar repouso na junção S4 → S5. Exigir extremos exatos do filme, segurando a saída enquanto o quadro 0 carrega; capturar a origem antes do filme, usando a última pintura como reserva sem vídeo/pôster disponível; não usar vídeo com busca pendente como destino da chegada. Metadados/dados/`seeked`, visibilidade da aba e promessas de `play()` respeitam o estado pausado. Sem manifest, o build não inventa faixas para loops placeholder. Texto do hero acompanha a mesma posição suavizada do fundo.
- **Desempenho:** texturas, gradientes e feixes reutilizados; sem ruído temporal nem alocação recorrente no efeito. Mobile em 0,75× também após resize, com menos barras/feixes e sem amostragem de bordas. A franja só é amostrada quando visível; máscara transparente deixa de ser composta aos 72%, e os últimos 10% dispensam as camadas. Parado na faixa, não mantém repinturas contínuas; o ticker compartilhado com Lenis/GSAP continua existindo.
- **Motivo:** regras explícitas do Tony: travar o loop no início, só avançar o filme depois de 100% e aplicar a mesma sequência na chegada, com reversão estável.
- **Validação:** 225 verificações locais da timeline e do motor reais com DOM/mídia simulados (incluindo limites de 70vh, cues de S4, reversão entre pontas, busca pendente, visibilidade, resize, âncoras, hero e ausência de repinturas após estabilizar); revisão independente somente de leitura. `astro check` e build nesta etapa. Medições reais de custo, screenshots e conferência visual dos mesmos cenários ficam com o orquestrador no Playwright, conforme o briefing. Não regenerar frames, não fazer commit/push nesta etapa.
- **Reverter:** restaurar o diff da etapa 2 para voltar ao núcleo do Argon; `transitions.modo: 'nuvem'` continua disponível para retornar ao comportamento por tempo sem regenerar mídia.

## 2026-11-05 · v10: luz translúcida, glitch da cena e recomposição contínua (etapa 3)
- **Decisão:** substituir cunhas brancas por um sprite de névoa e feixes finos, com queda de intensidade longitudinal e transversal e alpha conjunto limitado a 0,44. Todas as barras passam a deslocar fatias da própria origem; RGB vem de canais da imagem, com intensidade baixa, e o branco fica restrito a raros véus de até 9,1%. Remover a leitura de pixels para a franja, usando separação de canais por composição, uma vez por captura.
- **Recomposição:** limpar primeiro a esquerda e contrair luz/fatias ao foco ao longo de 0,65–0,95, com curvas contínuas e desaparecimento individual das barras. Trocar as 91 máscaras quantizadas por uma rampa pré-renderizada amostrada em posições fracionárias. Manter a trama granular, o arrasto, as capturas independentes e as regras de pausa/extremos/reversão; a resolução reduzida entra gradualmente nos primeiros 10%.
- **Desempenho:** configurar os buffers do efeito em 0,5×/0,4× CSS (desktop/celular), com 28/12 barras e 20/10 feixes. Compor tudo em resolução reduzida e ampliar uma única camada sobre o destino nítido. Aplicar a erosão diretamente nessa composição, eliminando o buffer intermediário de máscara. O pintor guarda as medidas CSS no resize e calcula o recorte sem criar um objeto. Nenhum caminho, gradiente, leitura de pixels/DOM, filtro, blur ou alocação no desenho recorrente; preparação/captura só ao mudar tamanho, foco ou transição.
- **Motivo:** o orquestrador viu feixes opacos, barras parecendo UI e salto entre 0,60 e 0,75. No scrub de 6 px/quadro, a etapa 2 teve 110/267 quadros acima de 33 ms no desktop e 105/249 no celular com CPU 4× lenta; fora da transição, 10/259 e 1/245. A área de cada buffer recorrente cai 75%/aproximadamente 72%; o ganho real de tempo precisa de nova medição.
- **Validação:** `npx astro check`: 62 arquivos, zero erros, avisos e sugestões; `npm run build` concluído sem avisos. Verificações com Canvas simulado passaram nos dois sentidos e tamanhos: extremos, saída sem quadro exato, reversibilidade e ausência de criação de canvas/gradientes/caminhos ou redimensionamento no scrub. Capturas, continuidade visual em passos vizinhos e tempos reais ficam com o orquestrador, pois o sandbox não abre navegador. Escopo limitado aos cinco arquivos autorizados; sem gerar frames, commit ou push.
- **Reverter:** restaurar apenas o diff da etapa 3 nesses cinco arquivos sobre o commit `de3d896` (v10 etapa 2). Os ajustes de resolução, quantidade de barras/feixes e alpha estão em `motion.transitions`; não é necessário regenerar mídia.

## 2026-11-05 · Banca rodada 2: revisão concluída pelo revisor já em andamento
- **Decisão:** a nova sessão encontrou o revisor Sonnet da rodada 2 (lançado pela sessão anterior com
  `qa/banca/prompts/revisor-r2.md`, worktree `/home/user/revisor-r2`) ainda rodando, perto do fim. Em vez de lançar um
  segundo Sonnet sobre o mesmo `revisao.md` (dois agentes no mesmo arquivo), ele foi deixado terminar. A worktree tinha
  o mesmo `src/` da branch da banca (diff vazio), e o revisor não participou da correção. Resultado: APROVADA.
- **Motivo:** mesmo prompt, mesmo critério ("Sonnet novo que não corrigiu"), sem perder 12 minutos de verificação.
- **Reverter:** apagar `qa/banca/rodada-2/revisao.md` e rodar de novo o prompt `revisor-r2.md` numa worktree nova.

## 2026-11-05 · v11 adiantado enquanto o Codex está no limite
- **Decisão:** com a rodada 3 da banca parada até 06:44 UTC (limite do Codex; não trocar de modelo), juntar já a banca
  (rodadas 1–2 aprovadas) na `claude/festive-meitner-iw03tk` e seguir o plano (Fable) e a execução do v11 em paralelo.
  A rodada 3 continua testando o commit `bd5100c`, servido de uma worktree própria em 4100. Ao fim da banca, o
  resultado (RESUMO.md e eventuais correções) é juntado de novo na principal.
- **Motivo:** modo noturno ("não parar"); a espera de ~4 h deixaria a noite parada. A banca não é afetada (código e
  servidor dela ficam congelados).
- **Reverter:** nada a reverter na banca; na principal, os commits do v11 são separados por fase.

## 2026-11-05 · v11 fase 0: plano do Fable, parâmetros do Argon e valores de motion.ts
- **Decisão:** plano de execução em `qa/tarefas/v11-plano.md` (Fable 5.1: 4 leitores → rascunho → 4 críticas → versão
  melhorada; segue sem aprovação, como pediu o Tony). Parâmetros da transição preta do Gemini 4 Argon em
  `qa/tarefas/v11-argon.md`. Valores aplicados em `src/config/motion.ts`: `percursoVh` 70 → 200; `loopPorSecao` só
  `problema: 'L2'`; `divisoresMeioTom` vazio; `travelVhPerSecond` 33 → 50; `travelVhPerSecondSemTexto: 50`;
  `placeholderNuvensAlpha` 0,22/0,12; chaves novas em `transitions` (`corPreto`, `janelaPreto`, `sementeLaranja`,
  `poeira`, `arrastoMaxPx`, `integralSaida`, `integralChegada`). Token `--preto-filme: #03060c`.
- **Desvio do plano (D6):** o plano sugeria 40vh/s na viagem do hero (sem texto) para encurtar a página, abaixo do
  mínimo do Tony (~4 telas por 8 s = 50vh/s). Como as decisões do Tony não se discutem e ele disse que a página mais
  longa está ok, ficou 50 também no hero. Se a viagem do hero parecer longa demais, baixar `travelVhPerSecondSemTexto`.
- **Notas do orquestrador no plano:** revisão final no Gemini 3.8 Flash High (agy), não no Codex (pedido do Tony);
  construtores como agentes de workflow (Sonnet 5.5 / Opus 5.5).
- **Reverter:** `git revert` do commit da fase 0 (os valores antigos voltam).
## 2026-11-05 · Banca rodada 3 e revisão final: Gemini 3.8 Flash (agy) no lugar do Codex
- **Decisão (pedido do Tony às ~02:45 UTC):** parar de usar o Codex. Os 5 testadores da rodada 3 e a revisão final
  independente do v11 passam a usar `agy --model gemini-3.8-flash-high`. Quando a cota do agy acabar, usar modelos
  baratos do Claude Code (Sonnet 5.5). A retomada agendada do Codex (06:47 UTC) foi cancelada; as sessões do Codex
  não foram retomadas e os relatórios da rodada 3 são inteiramente do Gemini.
- **Como roda:** `agy -p "<prompt>" --model gemini-3.8-flash-high --sandbox --add-dir /tmp/banca-<papel>
  --settings '{"permissions":{"allow":["command(*)"]}}'` dentro da worktree de cada testador (a regra de permissão vale
  só para a sessão; nada é salvo). Sondagem: curl em localhost:4100, Chromium e prints funcionam no sandbox.
  Prompts `*-r3.md` ajustados: build servido vem de `/home/user/banca-servidor` (commit `bd5100c`).
- **Reverter:** relançar os prompts `*-r3.md` com outro executor.

## 2026-11-05 · v11 executado: transição preta, texto sobre os vídeos, design
- **Ferramentas:** os agentes Claude (Sonnet/Opus) bateram o limite de 5 h no meio da execução; o Tony mandou seguir com
  Gemini 3.8 Flash e GPT 6.1 Sol. Construtores: Sonnet 5.5 (1c, 2a, 2c, 3c e início da 1a), GPT 6.1 Sol (1a, 2b, 3a,
  3b), Gemini 3.8 Flash (2d). Revisores independentes: Gemini 3.8 Flash (aprovou 2a, 2c, 1c, 3c). Revisão final: o
  Codex bateu o limite de novo (até 19:52 UTC) e foi feita pelo Gemini 3.8 Flash.
- **Correções do orquestrador:** cards de Módulos visíveis ao ligar reduzir movimento (regressão B3 da 2d); teste B4 de
  `#pra-quem` sem y fixo (a página mudou de altura).
- **Lighthouse:** medir com `astro preview` (servidor com compressão, como a Vercel e a banca): 88–89. Com
  `python -m http.server` o mesmo site dá ~77 e o build anterior ~80 — diferença do servidor, não do site.
- **Hero:** o véu foi reduzido a um apoio local; tirar tudo reprovou o AA (regra fixa 10).
- **Reverter:** `git revert` dos merges das fases (1: ecb8242; 2: a0d521b, 80cc3e0, d9528af, dd93dd3; 3: 8f0c0e1, 37f0ced, 6dc3c5c).

## 2026-11-05 · v12: hero com o vídeo novo (ROV embutido) e layout do print do Tony
- **Decisão 1, vídeo:** `assets/videos/L0-hero-loop.mp4` foi trocado por um vídeo novo (1928×1076, 24 fps, 10,04 s) que já traz
  o "ROV" gigante branco e 3 andorinhas. O ROV do vídeo é a marca, decorativa; o título e todo o resto continuam em HTML
  (regra 2). A camada ROV desenhada pelo site foi desligada (`data-rov-camadas` fora de `Hero.astro`; registro removido de
  `effects/index.ts`); `rov-layers.ts`, as regras `.rov-camadas` e `public/masks/` ficaram, sem uso. O original antigo está em
  `assets/videos/versao-anterior/`. `motion.loopFocus.L0` agora é `[0.6, 0.5]` e `guideBird` `{0.44, 0.38}` (origem dos anéis).
  No 1440×900 o ROV do vídeo (93 % da largura do quadro) é um pouco mais largo que o recorte cover (89 %): o corte é de ~30 px
  em cada ponta, inevitável sem mexer no motor.
- **Decisão 2, botão:** um só CTA no hero. O Tony pediu explicitamente "Quero meu agente" (exceção à regra 5 só nessa seção;
  os outros CTAs seguem "Agendar diagnóstico"), com seta "→", levando a `#contato`. O segundo botão saiu (o "Falar com a ROV"
  do header já abre o WhatsApp); `ctaSecundario` removida de `copy.ts` por não ter outro uso. Reverter: voltar
  `copy.hero.ctaPrincipal` para `'Agendar diagnóstico'` em `copy.ts`.
- **Decisão 3, indicador de scroll** ("role para ver como") removido do hero; `hero-preso.ts` e `copy.indicadorScroll` ajustados.
- **Contraste (regra 10; ajustado depois, ver o fim desta entrada):** sem a faixa/contorno, o branco e o laranja sobre as nuvens não passam; por isso há um véu azul-escuro
  só na base do hero e um véu fino no topo (links do header sobre as letras brancas). Medido com `scripts/contraste.mjs`: 0 abaixo
  da meta (laranja "primeiro." 4,3:1). Com véu mais leve o laranja caiu para 2,5:1. Os véus são `::before/::after` da seção.
- **Pendência:** `npm run frames` regravou `assets/keyframes/from-video/L0-inicio.png` (saída do script, agora do vídeo novo;
  a versão antiga está no git). A tabela de `assets/videos/README.md` precisa citar o novo original `hf_20261105_213701_d684e51b-….mp4`.
- **Reverter:** `git revert` do commit v12 e restaurar `assets/videos/versao-anterior/L0-hero-loop.mp4`, depois `npm run frames`.
- **Ajuste fino do hero (mesmo dia):** o degradê de largura total deixou o céu "noturno". Agora o escurecimento é uma elipse
  radial só no canto inferior esquerdo, atrás do texto (no celular, degradê só na base); o topo tem um véu curto e leve e os
  grupos de links do header (desktop) ganharam um vidro escuro sutil em pílula, sem faixa de ponta a ponta. `text-shadow` não
  conta no `contraste.mjs`, por isso a pílula. Contraste medido: laranja "primeiro." 4,4:1, subtítulo 6,3:1, links 5,8:1.
  Reverter: voltar os `::before/::after` e o bloco `.header__nav ul` de `Hero.astro` ao commit e2b598c.

## 2026-11-05 · v12 fase 1: viagem nova do hero (S1 única, 60 fps, scroll mais lento)
- **Decisão 1, um vídeo só:** `assets/videos/S1.mp4` (original `2 (3) editado.mp4`, 1920×1080, 60 fps, 15,1 s) substitui S1 + S1b + S2
  (movidos com `git mv` para `assets/videos/versao-anterior/v11/`). `S1` agora tem `section: 'problema'`; S1b e S2 saíram de
  `chapters`. Os keyframes `S1b-fim`/`S2-fim` ficam em `assets/keyframes/from-video/`, sem uso; `S1-fim.png` foi regravado.
- **Decisão 2, fps por trecho:** campo `fps` em `ChapterConfig` (`{ desktop, mobile }`, número ou `'nativo'`), lido por
  `scripts/extract-frames.mjs` (`planoDoTrecho`) e por `filme.ts`; o manifest grava `chapters[].fps`. S1: 60 fps no desktop
  (907 quadros, 56 MB) e **30 fps no celular** (454 quadros, 11 MB): a 60 fps o celular dava 21 MB, acima do limite de ~12 MB.
  O scrub no celular com CPU 4× ficou igual ao das outras zonas (p50 ~25 ms em S1, S3 e S4, ver PROGRESS), então 30 fps é
  por tamanho, não por engasgo. Qualidade e formato dos quadros (WebP q80/q70) não mudaram.
- **Decisão 3, quadros pretos:** `pularInicio: 2` (quadros 0 e 1: luminância 16; o 2 já tem 175). O pipeline avisa se o primeiro
  quadro gerado tiver luminância média < 25. Sobra 907 quadros (o vídeo tem 909).
- **Decisão 4, ritmo:** `vhPorSegundo: 85` por trecho (zona de 1685 vh: 200 de transição + 1285 de filme + 200 de transição).
  Teste de passos de 6 px (ida e volta, 2400 px no meio do filme): salto máximo de 1 quadro entre passos na ida e de 2 na volta,
  nenhuma regressão de quadro. Para mais lento/rápido, mude só esse número. Reverter para o ritmo antigo: `vhPorSegundo: 50`.
- **Decisão 5, cue:** `pouso-no-fio` foi para o quadro 844 (pouso na placa); acende o "visto há 14 h" pouco antes da transição para o L2.
- **Decisão 6, rastro laranja desligado:** `src/config/trilha-s1.ts` ficou vazio (a trilha era do mergulho do S1 antigo; com a
  lista vazia o efeito não monta). Religar: medir a andorinha no vídeo novo. A trilha antiga está no commit 2f642c9.
- **Decisão 7, véu do hero:** o véu azul-escuro da base (`.secao.hero::after`) escurecia a cidade inteira, porque o hero fica
  preso durante a viagem. `effects/hero-preso.ts` agora o apaga junto com o texto (variável `--veu-hero` + regra CSS injetada),
  sem mexer em `Hero.astro`. Reverter: remover o bloco "v12" de `hero-preso.ts`.
- **Outros ajustes:** painel `?debug=1` mostra `entregue N` (quadro realmente desenhado) e tem `id="rov-debug"`;
  `scripts/contraste.mjs` amostra S1 (30 % e 70 %) em vez de S2; `qa/tests/v12-viagem.mjs` (capturas + suavidade).
- **Atenção (peso):** o S1 desktop tem 56 MB de quadros e baixa inteiro 5 s após o load ou na primeira interação. A otimização
  (qualidade/formato) é de outro agente, como combinado.
- **Reverter:** `git revert` do commit da fase 1 e `npm run frames`.

## 2026-11-05 · v12 fase 2: transição líquida (WebGL), reutilizável e controlada por scroll
- **Decisão 1:** a transição padrão entre loop e filme passa a ser a LÍQUIDA (`motion.transitions.estilo = 'liquida'`;
  `transicao-liquida.ts`, baseada no PageTransitionShader do Great UI, MIT, Saurabh Sharma). A preta da v11 (`desintegrar.ts`,
  Canvas 2D) não foi apagada: é o fallback (sem WebGL, shader que não compila ou `webglcontextlost`) e a captura da saída
  congelada continua sendo dela. **Reverter: `estilo = 'preta'`.**
- **Decisão 2, API reutilizável (pedido do Tony: "vamos usar ela mais vezes"):** `EstiloLiquido` em `motion.ts` com forma
  (`abrir`/`fechar`), cor de cobertura, cores do anel, intensidade e centro; estilos nomeados em `liquida.estilos` e escolha
  por faixa em `liquida.porFaixa` (chave `<trecho>:<saida|chegada>:<loop>`). `fechar-branco` (cobertura `--cloud`, anel azul-claro
  e laranja sutil) está pronto e testado para a fase 3, mas não ligado. `?liquida=<estilo>` força um estilo (debug).
- **Decisão 3, centro do anel:** a andorinha do loop em fração da imagem (`liquida.centros`: L0 = `guideBird`; L2 = (0,66; 0,38),
  medido no `L2-inicio.png`), convertida pela conta de cover do loop (`object-position`). Não é o `loopFocus` (esse é o ponto
  de recorte, não a posição da ave).
- **Decisão 4, resolução adaptativa:** o GL parte de 0,75× (desktop) / 0,6× (celular) e desce ×0,85 por vez até 0,3× se o
  tempo de CPU do desenho (média móvel) passar de 6 ms. Motivo: o Chromium sem GPU (headless) roda GL por software e o
  custo cresce com a área (desktop a 0,75× = 85 ms por quadro; a 0,5× = 26 ms). Com GPU real o custo de CPU é só submissão
  e a resolução não desce. O orçamento de < 4 ms por quadro no desktop NÃO pôde ser verificado com GPU nesta máquina.
- **Decisão 5, ajustes visuais após olhar as capturas:** aberração cromática a 70 % da calculada (a 100 % as bordas das
  letras do vídeo ficavam arco-íris demais); anel e brilho por `mix` (não soma), para a cobertura branca não estourar;
  fbm de 3 oitavas e cor do anel sem `atan` (mais barato em GPU fraca).
- **Mudanças em `motor.ts` (mínimas):** (1) saiu o import de `filmeVisivel`; (2) nova função `chaveDaFaixa(estado)`;
  (3) `pintor.filmeVisivel(t, sentido, tela, chave)` no lugar do import; (4) `pintor.desintegrar(...)` recebe `loop.id` como
  2º argumento; (5) `naFaixaPreta` agora pergunta a `pintor.faixaEscura(t, chave)` (a janela de tema depende do estilo).
  Mudanças em `pintor.ts`: instancia a líquida, decide entre ela e o Desintegrador e expõe `liquidaAtiva`, `filmeVisivel`,
  `faixaEscura`. `debug.ts`: `semWebglForcado`, `estiloForcado` e a linha `faixa`.
- **Pendências:** ligar `fechar-branco` (fase 3, com o tema do texto perto de t = 1); medir o custo com GPU real.

## 2026-11-05 · v12 fase 3: o fluxo inteiro no scroll (branco, L3 da mesa, papel, croqui, S5)
- **Decisão 1, o fluxo (docs/MOTION.md, "Fluxo da página"):** hero (L0) → líquida `padrao` → S1 → o último quadro do S1 fica parado
  sob "O problema" → líquida `fechar-branco` (o S1 fecha 100 % em branco) → branco parado (título de "A ROV responde") → o L3 (a
  mesa) aparece do branco pelo scroll e toca em loop sob o resto de "A ROV responde" e "Módulos" → líquida `papel` → quadro 0 do
  S5 parado sob "Como funciona" (seção presa) → o S5 toca → o último quadro do S5 fica parado sob "Reativação" → S6–S9 e LF como antes.
  Saíram do `motion.ts` (arquivos guardados): L2, S3 e S4.
- **Decisão 2, modelo no motor:** em vez de transformar tudo em zonas de viagem, o que vem depois do fim do S1 é uma sequência
  amarrada ao DOM (`fluxo` em `motion.ts`, `noFluxo()` em `linha-do-tempo.ts`): (a) o espaçador `[data-faixa="fechar"]` (200 vh,
  `index.astro`) vira uma faixa `viagem` S1 com `transicao` chegada → L3 (a chave `S1:chegada:L3` escolhe `fechar-branco`); (b) um
  novo `Estado` `loop` com `aparecer` (0 = branco, 0–1 = fade, ausente = loop inteiro), ligado à posição do título
  `[data-rovfaz-titulo]` na tela (42 vh → 12 vh): o canvas fica branco e o `<video>` do L3, já tocando, sobe de opacidade (o
  crossfade é do próprio navegador; sem vídeo pronto, o pôster sobe no canvas); (c) o L3 em repouso. Reverter: tirar `fluxo`
  e voltar a pôr um loop em `loopPorSecao`/`chapters`.
- **Decisão 3, S5 parado e depois tocando:** `ChapterConfig.iniciaEm: '[data-croqui-fim]'` (o filme só começa quando o marco chega ao
  topo; antes, quadro 0 parado) e `loopInicio: 'L3'` (a faixa de saída parte do L3 mesmo que a seção anterior não tenha loop).
  `Zona.inicioFilme` é a fração do percurso em que o filme começa. O S5 tem `focus [0.5, 0.5]` (contrato do croqui: cover
  centralizado), `fps: 'nativo'` nas duas telas (24 fps, 143 quadros, ~9 MB no desktop), `vhPorSegundo: 85`, `semEmenda`
  (o pipeline não funde o 1º quadro com o fim do S1) e `keyframeInicio` (o quadro 0 vira `S5-inicio-*.webp`, fundo estático de
  "Como funciona" sem JS/movimento reduzido).
- **Decisão 4, estilo `papel`:** cobertura `#F4F4F0`, medida no quadro 0 do S5 (o token `--papel`, `#F8F6F7`, é um pouco mais claro
  e deixaria uma emenda visível ao fim da líquida), anel `--croqui-linha` com laranja a 28 % (`EstiloLiquido.laranja`, novo), centro
  `centros.L3 = [0.43, 0.5]` (corpo da andorinha da mesa). `fechar-branco` agora também tem laranja a 45 %.
- **Decisão 5, tema:** `data-theme="dark-on-light"` do `fechar-branco` (a partir de t = 0,25: a frente vem das bordas, onde ficam
  header e navegação) até o papel rasgar no S5 (`temaAte` 0,45 do progresso); `light-on-dark` sobre o céu do fim do S5 e na
  "Reativação". `motion.temaDoLoop.L3 = dark-on-light`. Sem motor (movimento reduzido), `tema-estatico.ts` põe o tema do header
  conforme a seção sob ele, e as seções `.tema-claro` levam vidro e faixa de leitura claros.
- **Decisão 6, seções (mínimo):** "Módulos" perdeu os cues do S4 (cards em fluxo normal, entram por scroll) e ganhou 60 vh de respiro
  depois (o texto sai da tela antes da faixa `papel`, regra D14). "O problema": o título voltou a ter faixa navy a 60 % (antes:
  só contorno, pensado para o céu do L2; sobre a loja o contorno não chega a 1,5:1 contra o fundo). "Como funciona": âncora
  `#como-funciona` pousa a 82 % do percurso (coreografia completa) e a seção ganhou o fundo estático do quadro 0. ChapterNav
  legível em `dark-on-light`. O override `:global` do header em `RovFaz.astro` ficou onde está (vale para qualquer seção clara).
- **Decisão 7, pipeline:** `npm run frames` apaga o que gerou antes e já não está no filme (frames, vídeos de loop, keyframes
  órfãos), nunca `assets/` nem arquivos que ele não gera. `public/frames` caiu de 107 MB para 79 MB. O `test-pipeline` cobre isso.
- **Testes:** `qa/tests/v12-fluxo.mjs` (percurso com screenshots, ida e volta, movimento reduzido); `zonas-texto.mjs` e
  `test-pipeline.mjs` adaptados ao fluxo novo (faixas `saida-L0`, `chegada-L3`, `saida-L3`; grupo `cues` virou o teste do fluxo
  do L3; grupo `s5` virou "quadro 0 parado e depois anda").
- **Reverter:** `git revert` dos commits da fase 3 e `npm run frames`.

## 2026-11-05 · v12: pipeline WebP sem dupla compressão e com cor fiel ao vídeo

- **Decisão 1, cor:** `gerarSequencia` passa `-pix_fmt bgra` ao libwebp. Antes o libwebp recebia o yuv420p do vídeo (BT.709)
  sem matriz, e o WebP saía com desvio de cor. Medido no S5 (143 quadros, média RGB da fonte sem perda como referência):
  antes +1,9 / +1,1 / +1,7; agora +1,2 / −0,4 / +1,2 (desktop), +0,5 / −0,9 / +0,4 (celular). Reduziu ~40 %, não zerou (resíduo
  de ~1 nível, não investigado). Contra o pipeline antigo, na amostra de 40 quadros: desktop SSIM 0,98837 → 0,98881 e PSNR
  39,6 → 44,4 dB; celular SSIM 0,98019 → 0,98034 e PSNR 38,2 → 41,4 dB. Custo: +1,6 % (desktop) e +1,1 % (celular) em bytes.
- **Decisão 2, `fundirEmenda`:** mistura a partir dos PNG sem perda dos primeiros `seamBlend.frames` quadros (gerados com o mesmo
  escalonamento) e codifica uma vez só. Antes: decodificava o WebP, misturava e recodificava (dupla compressão). Teste em 39 pares
  de quadros: desktop SSIM média 0,98706 → 0,98851 (mínima 0,98311 → 0,98549), PSNR 44,8 → 45,5; celular SSIM média 0,97549 →
  0,97830, PSNR 41,0 → 41,6. Custo: ~+1 % nos 3 quadros de cada emenda. Hoje o S5 tem `semEmenda`, então o ramo não roda no site;
  foi exercitado num espelho temporário com a flag desligada (3 quadros fundidos, direção correta).
- **Decisão 3, keyframes e posters:** sharp `effort: 6, smartSubsample: true`, mesmas qualidades (80 / 75). Tamanho −1,3 % (1920),
  −1,7 % (960), −1,9 % (poster celular); SSIM dentro de 0,0005 do atual. Codificação 2 a 3× mais lenta, só no fim de cada trecho.
- **Cache:** `VERSAO` 1.0.0 → 1.1.0 (invalida norm e todos os itens).
- **Peso (`public/`, `du -sb`):** frames desktop 65.718.224 → 66.623.568 bytes (+1,4 %); frames celular 12.651.936 → 12.785.616
  (+1,1 %); keyframes 650.126 → 641.498 (−1,3 %); vídeos 7.671.316 → 7.669.600. A subida é o custo da cor fiel, não da
  compressão. Nenhuma variante testada reduziu peso sem perder SSIM (ver a tabela de medição no relatório da fase 1).
- **Verificação:** `npm run test:pipeline` ok; `npm run frames -- --force` sem erro (`0 emendas`, como antes); `npm run build` sem
  warning; `npm run check` 0 erros e 0 avisos.
- **Reverter:** `git revert` do commit desta entrada e `npm run frames -- --force` (o `VERSAO` volta a invalidar o cache). Para
  devolver só a cor, tirar `'-pix_fmt', 'bgra'` de `gerarSequencia`.

## 2026-11-06 · v12: S1 trocado pela versão de melhor qualidade (`2 (3) editado1.mp4`, 838 quadros)
- **Decisão:** `assets/videos/S1.mp4` agora é `2 (3) editado1.mp4` (1920×1080, 60 fps, 13,97 s, 838 quadros, ~8 Mbps). O anterior foi
  para `assets/videos/versao-anterior/v12a/S1.mp4` (`git mv`; nada apagado). As cenas são as mesmas (ROV do hero → nuvens →
  cidade → rua → loja), com outro ritmo.
- **Sem quadros pretos:** medido com `signalstats`, a luminância (YAVG) é 177,8 já no quadro 0; por isso `pularInicio` saiu
  do S1 (eram 2 quadros no anterior). O quadro 0 é o ROV do hero e o último (837) é a loja com a andorinha na placa, quase
  igual ao último quadro do S1 anterior (a emenda com o `fechar-branco` não muda).
- **Cue `pouso-no-fio`:** quadro **740** (antes 844). Conferido quadro a quadro: no 738 as garras descem à placa e no 740 já a tocam
  (a andorinha ainda bate as asas e assenta até ~752). Como o S1 não tem `pularInicio`, o índice do conjunto desktop é o do vídeo.
- **`focus` mantido** (`[0.58, 0.38]`): a placa e a andorinha ficam em x ≈ 0,54–0,62 no último quadro, dentro do recorte do celular.
- **Ritmo mantido:** `vhPorSegundo: 85` (zona de 1188 vh de filme em vez de 1285).
- **Peso:** desktop 838 quadros, 56,2 MB (antes 907 quadros, 56 MB); celular 419 quadros (30 fps), 9,5 MB.
- **Cenário:** uma placa de loja da rua tem letras sem sentido. É parte da cena do vídeo, não texto do site (regra 2 não se aplica).
- **Reverter:** voltar `assets/videos/versao-anterior/v12a/S1.mp4` para `assets/videos/S1.mp4`, repor `pularInicio: 2` e o cue 844 em
  `motion.ts`, e rodar `npm run frames -- --force --only S1`.

## 2026-11-06 · v12: S5 estendido ("Voe mais alto") dividido em S5 e S6, Soluções sobre o quadro final
- **Decisão 1, o vídeo:** `assets/videos/S5.mp4` agora é o S5 estendido (cópia de `novos/S5-estendido-1105_1.mp4`, que continua lá; 1920×1080,
  30 fps, 433 quadros). O S5 de 24 fps e 143 quadros foi para `assets/videos/versao-anterior/v12a/S5.mp4` (`git mv`; nada apagado).
- **Decisão 2, divisão por configuração:** dois campos genéricos em `ChapterConfig`: `arquivo` (vídeo de outro nome) e `recorte: { de, ate }`
  (quadros inclusivos). S5 = quadros 0–160 (`section: 'reativacao'`); S6 = o mesmo arquivo, quadros 160–432 (`section: 'solucoes'`). O
  pipeline recorta com `trim` ao gerar a sequência e extrai keyframes e quadro de emenda do quadro certo; o recorte entra no hash do item.
- **Decisão 3, o corte:** quadro **160** (5,33 s), conferido por imagem contra o último quadro do S5 antigo (os quadros 157 e 163 ficam
  com a andorinha e as nuvens em outra posição; o 160 é o igual). Emenda S5 → S6 contínua: mesmo quadro nas duas pontas (`semEmenda`).
- **Decisão 4, ritmo e fluxo:** 30 fps nativo nas duas telas, 85 vh por segundo (S5: 456 vh; S6: 774 vh). "Reativação" fica sobre o quadro
  160 parado; depois vem uma zona vazia (`.zona--vazia`, 774 vh; `iniciaEm: '[data-subida-ini]'` segura o quadro 160 até a Reativação sair da tela) em que o S6 toca;
  "Soluções" fica sobre o quadro 432 parado.
- **Decisão 5, tema:** `light-on-dark` fixo no S6; `temaAte` do S5 passou de 0,45 para 0,5 (o papel agora domina até o quadro ~80 de 160). O
  tema claro do croqui não vaza para a Reativação nem para a subida (conferido no teste, `v12-fluxo.mjs` falha se vazar).
- **Decisão 6, regra 2:** o letreiro "VOE MAIS ALTO" está dentro do vídeo por pedido do Tony (como o "ROV" do hero). O texto acessível em
  HTML fica na seção Soluções.
- **Peso:** S5 desktop 10,3 MB e celular 2,9 MB; S6 desktop 11,0 MB e celular 3,8 MB.
- **Reverter:** devolver `versao-anterior/v12a/S5.mp4` a `assets/videos/S5.mp4`, tirar o S6 de `motion.ts` (voltar o placeholder `S6`), o `recorte` do
  S5, o espaçador `zonaVaziaAntes` de `index.astro` e rodar `npm run frames -- --force`.

## 2026-11-06 · v12: Soluções alinhada ao topo sobre o último quadro, merge das seções novas
- **Merge** de `worktree-agent-a85d692e3a1b8a9b3` sem conflito: `Solucoes.astro` (cards de vidro abaixo do letreiro, `BotaoSeta`), a frase nova de
  "Como funciona" (`croqui-anotacoes.ts`), o véu mais leve da "Reativação" e as chaves novas de `copy.ts`.
- **Decisão, contrato do `--sol-topo`:** antes, todas as zonas acabavam quando o fim delas chegava ao MEIO da tela (o filme anda "do momento em
  que a seção anterior está meio fora até a próxima estar meio dentro"), então "Soluções" ainda estaria com o topo no meio da tela quando o
  quadro 432 parasse e os cards cobririam o letreiro. Novo atributo genérico `data-zona-fim="topo"` numa zona (`linha-do-tempo.ts`): o limite
  final é o fim da zona no TOPO da tela, e a medida (`spanPx`) ganha meia tela para as frações de `inicioFilme`/faixas seguirem coerentes. Só a
  zona vazia do S6 usa. A folga de 50 vh que a primeira versão punha na zona saiu (o marco `iniciaEm` já segura o começo).
- **Limite conhecido:** como nas outras seções, a zona do S7 (placeholder) começa quando o topo do S7 passa do meio da tela, então a
  partir de meia tela de scroll em "Soluções" o fundo já começa a ir para o S7. Em celulares (seção mais alta que a tela) o quadro 432 segue parado.
- **Testes:** `v12-fluxo.mjs` falha se o topo de `#solucoes` não estiver em 0 px com o quadro 432 parado; `zonas-texto.mjs` (agora 4 zonas
  com texto e 6 seções, a Soluções fica fora) e `test-pipeline.mjs` (vídeo sintético de 433 quadros; confere S5 = 161, S6 = 273 e a emenda byte a byte).
- **Reverter:** tirar `data-zona-fim` de `index.astro` e o ramo `fimNoTopo` de `linha-do-tempo.ts`.

## 2026-11-13 · Troca do S1 por `novos/S1-novo-1105.mp4` (50 fps, 759 quadros) e suavidade do motor
- **Decisão 1, vídeo e preservação:** `assets/videos/S1.mp4` foi substituído por cópia de `assets/videos/novos/S1-novo-1105.mp4`
  (1920×1080, 50 fps, 15,18 s, 759 quadros, H.264; áudio AAC descartado na normalização). O `S1.mp4` anterior (v12b, 60 fps,
  838 quadros) foi movido para `assets/videos/versao-anterior/v12b/S1.mp4` e `novos/S1-novo-1105.mp4` foi mantido intacto.
- **Decisão 2, fps sem judder:** desktop usa **50 fps** nativo (todos os 759 quadros, `46,4 MB`); celular usa **25 fps** (380 quadros,
  `7,7 MB`), metade exata de 50 fps (`divisor 2`) para evitar pulos/duplicações irregulares e judder. A análise quadro a quadro do
  arquivo novo (`signalstats`) mostrou inclusive alternância típica de ~25 fps em pares consecutivos dentro do container de 50 fps,
  então 25 fps no celular preserva praticamente toda pose única mantendo o peso bem abaixo do teto de ~12 MB.
- **Decisão 3, início, cue `pouso-no-fio`, foco e ritmo:**
  - Sem quadros pretos no começo (`YAVG = 167,89` no quadro 0, cena do ROV com nuvens), mantendo `pularInicio` ausente.
  - Cue **`pouso-no-fio`** atualizado de `740` para **`685`** (base 0, ~13,70 s), conferido no recorte ampliado quadro a quadro:
    em 681–684 as garras descem perto da borda e em **685** tocam e firmam na quina da placa azul da loja.
  - `focus` mantido em `[0.58, 0.38]` (verificado no recorte retrato `390×844` tanto no pouso quanto no quadro final 758).
  - `vhPorSegundo` ajustado de `85` para **`80`** (`15,18 × 80 = 1214 vh ≈ 12,1 telas` de filme, mantendo o conforto de ~12 telas da versão anterior de 1188 vh).
- **Decisão 4, emendas (`L0 → S1` e `S1 → L3`):**
  - `L0 → S1`: quadro 0 mostra a mesma composição ROV + 3 andorinhas (`SSIM = 0,757` contra o quadro 0 normalizado de `L0`), coberta pela líquida `padrao`.
  - `S1 → L3` (`fechar-branco`): **o vídeo novo NÃO fecha em branco no arquivo** — o último quadro (758, `YAVG = 105,39`) mostra a andorinha
    pousada na placa da loja ao pôr do sol, igual à versão v12b. Como `#problema` rola sobre esse quadro 758 parado (`estado.tipo === 'parado'`),
    o fechamento em branco continua feito pela transição líquida WebGL `fechar-branco` (`'S1:chegada:L3'` sobre `[data-faixa="fechar"]`, cor `--cloud`).
    **Proposta caso se queira fechamento em branco nativo de vídeo:** manter assim enquanto `#problema` precisar da fachada da loja; se no futuro quiser
    fade branco filmado/renderizado, gerar uma cauda separada após o ponto de pausa de `#problema` (via `recorte` em `motion.ts`), sem inventar quadros neste MP4.
- **Decisão 5, suavidade máxima no motor e WebP:**
  - `scripts/extract-frames.mjs` (`VERSAO = '1.2.0'`): qualidade WebP elevada para `85` no desktop (`70 → 78` no celular) e keyframes para `85`
    (`smartSubsample: true`), reduzindo banding no céu/pôr do sol (SSIM do gradiente +0,75 dB no teste em `q=85`) ainda abaixo do peso v12b.
  - `src/config/motion.ts`: `suavizacao.tauMs` ajustado de `{ desktop: 140, mobile: 190 }` para `{ desktop: 60, mobile: 120 }`, removendo o
    atraso duplo sobre o `lerp: 0.1` do Lenis no desktop sem perder maciez em saltos de barra ou toque.
  - `src/scripts/engine/frames.ts`: `CONCORRENCIA_DECODIFICACAO` `3 → 4`, `PREFETCH` `6 → 12`, enfileiramento reverso (`k = PREFETCH..0`) antes
    de drenar para o quadro atual (`k = 0`) e o vizinho (`k = 1`) decodificarem primeiro na fila LIFO, e acesso promovendo a entrada no `Map` (LRU real dentro do teto `24 / 48`).
  - `src/scripts/engine/pintor.ts` e `motor.ts`: novo `pintarQuadro()` guarda o último quadro/mistura desenhado (com precisão de alpha de 8 bits) e só
    chama `ctx.drawImage` quando o quadro ou o peso realmente mudam (evitando repinturas em `parado`, fallbacks e subpassos idênticos).
- **Decisão 6, fronteira subpixel em `data-zona-fim="topo"` (`linha-do-tempo.ts`):** com o `S1` em `1214 vh` (+26 vh), no celular (`390×844`, `1 vh = 8,44 px`),
  `el.offsetHeight` arredondado (`6533`) somado ao topo ultrapassava `rect.bottom` da zona `S6` (`774 vh = 6532,56 px`) em ~`0,44 px`, fazendo `Math.round(ySol)`
  ficar `< 1 px` abaixo de `lim.fim` (mantendo `S6` em `viagem` em vez de `parado` no topo de `#solucoes`). Passou a usar `rect = el.getBoundingClientRect()`,
  `spanPx` sobre `rect.height`, `fimEl = rect.bottom + window.scrollY` e `fim = fimNoTopo ? Math.floor(fimEl) : fimEl - vh * 0.5`.
- **Verificação:** `npm run check` (0 erros), `npm run build` OK, `npm run test:pipeline` OK, `npm run qa` OK, `zonas-texto.mjs` 63/63, `transicao-liquida.mjs` OK, `v12-viagem.mjs` OK (`saltoMax 1` desktop e mobile, 0 regressões na ida), `v12-fluxo.mjs` OK (desktop e mobile sem falhas).
- **Reverter:** mover `assets/videos/versao-anterior/v12b/S1.mp4` de volta para `assets/videos/S1.mp4`, restaurar em `src/config/motion.ts` (`fps: { desktop: 60, mobile: 30 }`, `vhPorSegundo: 85`, `cue: 740`, `tauMs: { desktop: 140, mobile: 190 }`), `extract-frames.mjs` (`q: 80 / 70`, `VERSAO = '1.1.0'`) e `linha-do-tempo.ts` (`offsetHeight`), opcionalmente reverter `frames.ts`/`pintor.ts`/`motor.ts`, e rodar `npm run frames -- --force --only S1`.

## 2026-11-13 · Mais quadros e fluidez no S1 (50 fps no celular, avaliação de interpolação e ajustes no motor)
- **Análise da cadência real de `assets/videos/S1.mp4` (`tblend` + `signalstats`):**
  - Container a `50 fps` (`759` quadros, `15,18 s`), mas internamente contém `376` transições únicas e `382` repetições: `0..6 s` (`0..300`) e `8..14 s` (`400..700`) operam a `~24 fps` com cadência `2-2-…-3`, enquanto `6..8 s` (`300..400`) sobe para **`31–38` passos únicos/s** (`speed ramp`) e `14..15,2 s` (`700..758`) desacelera para o pouso (`0/8` nos últimos `8` quadros).
  - Por isso, no celular a `25 fps` (`380` quadros), a amostra por passo 2 perdia ~14 quadros únicos da rampa de velocidade `6..8 s` e sofria deriva de fase com os ciclos `2-2-2-3`, além de cada quadro cobrir `~27 px` de rolagem em `390×844` (vs `~13,5 px` a `50 fps`).
- **Decisão 1, rejeitar interpolação offline (`minterpolate` / `framerate` 100 fps):**
  - Testado `ffmpeg minterpolate` (`mi_mode=mci`) a `100 fps` com e sem `mpdecimate`, em múltiplos parâmetros (`epzs`/`umh`, `aobmc`/`obmc`, `bidir`/`bilat`, `vsbmc=0/1`, `search_param=32/64/128`, `scd=none/fdiff`). Sem desduplicação prévia, mantém `64/116` duplicatas no trecho rápido e cai em falso corte de cena durante o mergulho na rua (`YAVG ~ 30`). Com `mpdecimate`, os quadros intermediários inspecionados visualmente apresentaram **artefatos visíveis de warping em macroblocos 16×16** no poste em primeiro plano, beirais/fachadas das casas, metade da cauda da andorinha (`umh`), na letra `R` sob a asa nas nuvens e sobre o toldo no pouso.
  - Testado `framerate=fps=100` (mescla linear): gera **fantasma duplo** visível de postes, telhados e meio-fio nos quadros intermediários, além de dobrar o peso desktop (`46 MB → ~90+ MB`).
  - Seguindo a regra de não aceitar warping/fantasma visível, o projeto mantém o conjunto limpo de **759 quadros (`50 fps`)** sem gerar quadros intermediários sintéticos em `S1`, e preserva `assets/videos/S1.mp4` intacto.
- **Decisão 2, celular a `50 fps` (todos os 759 quadros) com `webp` por trecho:**
  - `src/config/motion.ts`: `ChapterConfig` ganha o campo opcional `webp?: { desktop?: { w?: number; h?: number; q?: number }; mobile?: { w?: number; h?: number; q?: number } }` para ajustar resolução/qualidade sem alterar `DESK` (`1440×810, q:85`) nem `MOB` (`720×405, q:78`) de `L0`, `L3`, `S5` e `S6`.
  - `S1`: `fps: { desktop: 50, mobile: 50 }` e `webp: { mobile: { w: 640, h: 360, q: 74 } }`. Total em disco: desktop **759 quadros / 44,28 MiB (`46,43 MB`)**, celular **759 quadros / 11,25 MiB (`11,80 MB`)** (comparado a `7,71 MB` em 380 quadros antes e abaixo do teto de ~`12 MB`, com bordas do `ROV` e fios mais nítidos na inspeção visual do que `720×405 q:64` em `12,29 MB` e ~21% menos pixels por `ImageBitmap` decodificado). Cue **`pouso-no-fio`** mantido em **`685`** (`~13,70 s`) e ritmo em **`vhPorSegundo: 80`** (`~12,1` telas).
  - `scripts/extract-frames.mjs`: `processarTrecho()` aplica `cfg.webp?.desktop` e `cfg.webp?.mobile` e `hashItem` inclui `cfg.webp` no hash, invalidando somente o trecho editado sem tocar nos demais.
- **Decisão 3, fluidez e resposta no motor sem atraso (`motion.ts`, `frames.ts`, `motor.ts`):**
  - `motion.suavizacao.tauMs`: reduzido de `{ desktop: 60, mobile: 120 }` para **`{ desktop: 45, mobile: 75 }`** (menor atraso exponencial composto sobre o `Lenis` no desktop e ~38% mais ágil ao toque no celular mantendo suavidade de saltos).
  - `misturaQuadros` mantido `{ desktop: true, mobile: false }`: no desktop segue o crossfade 60/120 Hz sobre `759` quadros; no celular `false` evita duplicar chamadas escaladas com `globalAlpha` em hardware/CPU modesto e evita dupla exposição caso pare no meio de movimentos rápidos de poste/asa.
  - `motion.frameCache.decoded` ampliado de `{ desktop: 24, mobile: 48 }` para **`{ desktop: 40, mobile: 56 }`** e `PREFETCH` em `src/scripts/engine/frames.ts` de `12` para **`18`**, evitando despejo imediato atrás do cursor ao inverter o sentido da rolagem.
  - `FrameStore.quadro()`: agora pré-decodifica também `indice - direcao` (evita falta do `vizinho` `base + 1` ao rolar para trás com `misturaQuadros`).
  - `FrameStore` (prioridade de rede por janela do cursor): após baixar o conjunto `esparsos` (passo 8), os workers priorizam uma janela deslizante à frente da posição atual (`PREFETCH_REDE = 48` + vizinhos atrás) antes de seguir `[2, 1]` global até o quadro 758, garantindo disponibilidade imediata dos quadros seguintes quando o usuário rola durante o carregamento.
  - `motor.ts`: chave de permanência (`PERMANENCIA_MS = 350`) usa `estado.trecho.id` (sem pausar na transição `viagem ↔ parado` do mesmo trecho) e não aplica o freio de `350 ms` no `S1` quando `s1Completo` já foi liberado pelo hero.
- **Reverter:** em `src/config/motion.ts` voltar `S1` para `fps: { desktop: 50, mobile: 25 }` sem `webp`, restaurar `tauMs: { desktop: 60, mobile: 120 }` e `frameCache.decoded: { desktop: 24, mobile: 48 }`; opcionalmente reverter `scripts/extract-frames.mjs`, `src/scripts/engine/frames.ts` e `src/scripts/engine/motor.ts`, e rodar `npm run frames -- --force --only S1`.

## 2026-11-13 · Correção de sobreposições no croqui de "Como funciona" (`#como-funciona`)
- **Diagnóstico das causas:**
  1. **Apoio sobre cota `12.4` em telas largas/baixas (`1892×912`):** `--u` usa `max(100cqw, 100cqh * 1,77778) / 1920` (`0,9854` em `1892×912`), enquanto o palco corta `77,25` unidades do SVG em cima e embaixo e `.como__bloco` travava em `top: max(5.5rem, ...)`, empurrando título+apoio até `y_svg ≈ 517` sobre `g-detalhe[data-detalhe='2']`.
  2. **Faixa `.como__garantias` cobrindo Passo 05, `34.2`, `"agilidade e precisão"`, `45°` e `42.3`:** em `1892×912`, a faixa inferior cobre `y_svg ≈ 919..1003`, invadindo `Aceite` (`y ≈ 920`), `detalhe 4` (`883..980`), `45°` (`919..964`) e `detalhe 5` (`924..966`); além disso, os textos dos detalhes inferiores ficavam baixos mesmo em `1440×900` e `1280×720`.
  3. **Passo 03 (`Teste guiado`) colado no bico/cabeça e marcador `01` invadido no celular:** `geo[2].rotulo` (`1212, 451`) ficava a apenas `46` unidades do anel da ancora `[1148, 506]` e invertia o cotovelo da guia (`ajustarGuias`); no compacto (`390×844` e `360×780`), `.como__bloco` cobria `marcador-1` (`790, 355`) e no `844×390` deitado a adição do apoio aproximava `.como__bloco` de `.como__garantias` e do marcador `03`.
- **Decisões tomadas:**
  - `src/components/sections/ComoFunciona.astro`: criado `--uh: min(var(--u), calc(100cqh / 1080))` em `.como__palco` para escalar `.como__titulo` e `.como__apoio` sem invadir `detalhe 2` nem o Passo 03 em telas baixas/largas; `.como__bloco` ajustado (`right: 3.2cqw; top: max(4.75rem, calc(50cqh + (96 - 540) * var(--u))); width: clamp(14.5rem, calc(var(--u) * 415), 27.5rem)`), `g-detalhe[data-detalhe='2']` em `translateY(82px)`, `.etapa` com largura mínima `8.5rem`, e `.como__garantias` em `bottom: 0.6rem; padding: 0.55rem 1rem`. No compacto (`@media (max-width: 1079px), (max-aspect-ratio: 149/100)`) e landscape (`max-height: 560px`), espaçamentos/tamanhos enxutos garantem folga acima dos marcadores e entre bloco e garantias.
  - `src/components/ui/croqui-geometria.ts`: atualizados `rotulo`/`largura` de `01` (`[311, 158], 250`), `02` (`[1040, 156], 282`), `03` (`[1236, 484], 294`), `04` (`[238, 578], 204`) e `05` (`[1244, 674], 286`), além de `compacta[0]` (`[785, 400]`), `compacta[1]` (`[915, 415]`) e `compacta[4]` (`[1085, 760]`).
  - `src/components/ui/CroquiAnotacoes.astro`: `detalhe 1` em `translate(0 -16)`; `detalhe 2` em `translate(-14 0)` com `dy="31"` em `y="662"`; `detalhe 3` com `45°` em `y=902..942` e estrela em `translate(1535 916)`; `detalhe 4` em `translate(-18 194) scale(0.74)` com `"agilidade / e precisão"` ao lado da asinha (`x="544" y="906"`, `-10°`); `detalhe 5` em `translate(-16 -116)` e cotas em `1012`/`1042` — mantendo todas as anotações e passos em `y_svg <= 901` (acima da faixa em todas as resoluções) e fora do contorno do pássaro em `S5-quadro0.png`.
  - Adicionado `qa/tests/como-funciona-geometria.mjs` para verificar `getBoundingClientRect()` e capturar screenshots em todas as resoluções alvo (`1920×1080`, `1892×912`, `1440×900`, `1366×768`, `1280×720`, `390×844`, `360×780`, `768×844`, `844×390` e `reducedMotion: 'reduce'`).
- **Contrato preservado:** fundo `S5` quadro 0 (`focus: [0.5, 0.5]`), `src/content/copy.ts` e `src/scripts/engine/` intocados.
- **Verificação:** no sandbox, `astro check` (`0` erros/avisos/dicas em `69` arquivos), `astro build` OK (`1,94 s`), simulação geométrica + checagem pixel a pixel sobre `S5-quadro0.png` (`0` colisões nas resoluções alvo). Pendente no host (sem Chromium no sandbox): `node qa/tests/como-funciona-geometria.mjs`, `zonas-texto.mjs`, `v12-fluxo.mjs`, `responsivo-acessibilidade.mjs` e `scripts/qa.mjs`.
- **Reverter:** restaurar `src/components/sections/ComoFunciona.astro`, `src/components/ui/CroquiAnotacoes.astro` e `src/components/ui/croqui-geometria.ts`, e remover `qa/tests/como-funciona-geometria.mjs`.

---

## 2026-11-14 · Correção de sobreposições em "Como funciona" (rodada 2: Piloto × detalhe 4 e 390×844 reduzido)

- **Diagnóstico (prints + `geometria-relatorio.json`):**
  1. Em `1440×900`, `1366×768`, `1280×720` e `1440×900-reduced`, o piso de `clamp(13px, calc(var(--u) * 19.3), 17px)` em `--t` manteve a fonte da `etapa-4` ("Piloto") maior que a escala do SVG (`largura: 204`), gerando quebra em 5 linhas até `y_svg ≈ 807–812` e colidindo com `detalhe-4` (`text3` `"34.2"`, `tspan4` `"agilidade"` e, em `1280×720`, a régua `path2`).
  2. Em `390×844-reduced`, o bloco empilhado estático de `.como` ultrapassava os `844 px` de altura da viewport (`como__garantias` chegava a `bottom: 945.1 px`), causando 1 recorte.
- **Mudanças aplicadas:**
  - `src/components/ui/croqui-geometria.ts`: `04 Piloto` ajustado de `rotulo: [238, 578], largura: 204` para `rotulo: [206, 574], largura: 238` (mantém a borda direita em `444`, livre da pluma superior da cauda, e evita a 5ª linha nas resoluções médias sem invadir o `ChapterNav`).
  - `src/components/ui/CroquiAnotacoes.astro`: `detalhe-1` deslocado de `translate(0 -16)` para `translate(0 -18)` e `detalhe-4` reposicionado/escalado de `translate(-18 194) scale(0.74)` para `translate(22 282) scale(0.66)`, com a nota `"agilidade e precisão"` movida de `rotate(-10 544 906)` (`y="906"`) para `rotate(-10 544 946)` (`y="946"`), mantendo folga acima de `.como__garantias` e à esquerda da cauda inferior.
  - `src/components/sections/ComoFunciona.astro`: compactados apenas os estilos estáticos/movimento reduzido no `@media (max-width: 1079px), (max-aspect-ratio: 149/100)` (`:global(html:not(.motor-ativo))` e `.como--estatico`) — espaçamentos, tipografia e padding dos cartões e de `.como__garantias` reduzidos para caber nos `844 px` de altura sem alterar o modo animado.
- **Escopo preservado:** `src/content/copy.ts`, `src/scripts/engine/` e demais seções intocados; sem commit.
- **Verificação:** no sandbox, conferência matemática das coordenadas/folgas em `1920×1080`, `1892×912`, `1440×900`, `1366×768` e `1280×720` e checagem de sintaxe CSS (chaves/parênteses). `astro check`, `npm run build` e `BASE_URL=http://127.0.0.1:4100 node qa/tests/como-funciona-geometria.mjs` não puderam rodar no sandbox (`/opt/node22` indisponível) e ficam pendentes no host (lembrando de reconstruir `dist/` antes se `127.0.0.1:4100` servir o preview).
- **Reverter:** desfazer as alterações não commitadas em `src/components/ui/croqui-geometria.ts`, `src/components/ui/CroquiAnotacoes.astro` e `src/components/sections/ComoFunciona.astro`.

## 2026-11-14 · Transição tecnológica: desempenho no celular (canvas reduzido durante o shader)
- **Diagnóstico** (perfil CDP no celular, CPU 4×, 390×844): o shader não era o gargalo (o buffer WebGL já é 0,25× = 98×211). O custo estava em `ctx.drawImage(glCanvas, 0, 0, cw, ch)`: reamostrar o buffer pequeno para o canvas principal inteiro (585×1266 com DPR 1,5) na CPU a cada quadro (~15 ms com CPU 4×). Sem essa cópia ampliada a faixa caía de ~33 ms para ~17 ms por quadro; a leitura do buffer WebGL em si custa ~1 ms.
- **Decisão:** no celular, enquanto o shader da faixa líquida desenha (`extremo < t`, e no modo `abrir` também `t < 1 − extremo`), o canvas principal `[data-motor-canvas]` desce para o tamanho exato do buffer WebGL (`liquida.resolucao.mobile`, 0,25×); a cópia passa a ser 1:1 e o compositor amplia o canvas por CSS (`width/height: 100%`), como já fazia. Fora disso (pontas, filme, loops, fallback 2D, contexto perdido) o canvas volta ao DPR integral. Liga/desliga em `motion.transitions.liquida.canvasReduzido` (`{ desktop: false, mobile: true }`). Código: `Pintor.ajustarFaixa()`/`aplicarTamanho()` (`pintor.ts`), chamado no início de `pintarEstado()` (`motor.ts`), antes de qualquer desenho do quadro. Shader, efeito e desktop inalterados.
- **Determinismo:** o tamanho do canvas é função só de `t`, da tela e do estilo da faixa (sem relógio nem estado acumulado); `QA_REVERSO` passa.
- **Visual:** o efeito já nascia em 0,25×; antes a ampliação era bilinear na CPU, agora é bilinear no compositor. Nas capturas de `qa/screenshots/otimizacao-transicao/mobile/` a matriz de pixels, as faixas com franja RGB, a varredura e o feixe estão iguais às de antes.
- **Medido** (`desempenho-transicao.mjs`, faixa saida-L0, 2 rodadas): celular 32–51 % lentos / p50 30,6–33,6 ms → **1,8 % / 1,2 %**, p50 **16,9 / 16,8 ms**, p95 22,6 / 22,2 ms; desktop 0,6 % / 0,6 %, p50 16,7 / 16,7 ms (sem regressão).
- **Reverter:** `canvasReduzido.mobile = false` em `src/config/motion.ts`.

## 2026-12-07 · v14: S6 trocado pelo voo com o bando (fim do salto para a cidade)
- **Decisão:** o trecho S6 (quadros 480–752 do `S5.mp4`: crossfade para a subida pelo céu azul, cidade e fio de poste, até o letreiro "VOE MAIS ALTO") foi substituído pelo vídeo `novos/S6-voo-bando.mp4`, enviado pelo Tony: a mesma andorinha do S5b segue de lado sobre as nuvens e o bando se junta a ela. `S5.mp4` foi remontado com os quadros 0–480 da v13 (recodificados, SSIM 0,99) + crossfade de 0,4 s + o vídeo novo (crop de 2 px embaixo, 24→30 fps): 721 quadros, 24,03 s. S6 = recorte 480–720 (241 quadros, 8,03 s), tema `dark-on-light` (céu claro sob o header: texto escuro 6,9:1, branco 2,25:1).
- **Motivo:** pedido do Tony; o S6 antigo saltava para uma cena sem ligação visual com o voo nas nuvens.
- **Consequências:** sem letreiro no vídeo, o "Voe mais alto." de Soluções virou H2 visível no céu do topo do quadro (regra 2 volta a valer sem exceção nesse trecho) e os cards descem para o fim da primeira tela; a saída do bloco 4 da Reativação passou a seguir o primeiro elemento visível de Soluções (rótulo/título), que agora começa logo abaixo do header. `qa/tests/v13-conteudo-continuo.mjs` conta o título como conteúdo; `qa/tests/v12-fluxo.mjs` espera `dark-on-light` até Soluções; `scripts/test-pipeline.mjs` espera 241 quadros no S6.
- **Reverter:** `git revert` do commit; o `S5.mp4` da v13 está em `assets/videos/versao-anterior/v13/S5.mp4` (voltar `recorte` do S6 para 480–752, `placeholderSeconds: 9.1`, `theme: 'light-on-dark'`).

## 2026-12-07 · v15: L4, mergulho (S7) e pouso na Agência ROV (S8) integram os 3 vídeos novos
- **Decisão:** os três vídeos entregues em `assets/videos/novos/` entraram na sequência do filme após o `S6` (`#solucoes`), preservando integralmente `S5`, `S5b`, `S6` e o H2 visível `"Voe mais alto."`:
  1. `assets/videos/L4-rov-bando-loop.mp4` (cópia de `novos/L0b-loop-rov-bando-1080p.mp4`): loop `L4` por trás de `#por-que` e `#prova`, com `fadeSegundos: 0.25` (6 quadros em vez do padrão de 1 s, pois o bater de asas fecha o ciclo de ~28 quadros e 1 s criava fantasma de asa dupla).
  2. `assets/videos/S7.mp4` (cópia de `novos/S-mergulho-nuvens-1080p.mp4`, 241 quadros a 24 fps nativos, `vhPorSegundo: 50`, `loopInicio: 'L4'`, `semEmenda: true`): sai da cena 3D "ROV" e mergulha pelas nuvens até a floresta, conduzindo `#pra-quem` e `#perguntas`. Tema `dark-on-light` com `temaAte: { tema: 'light-on-dark', ate: 0.07 }` para o céu inicial sob o header.
  3. `assets/videos/S8.mp4` (cópia de `novos/S-pouso-agencia-rov-1080p.mp4`, 193 quadros a 24 fps nativos, `vhPorSegundo: 50`): continua o último quadro do `S7` (`seamBlend` automático fundiu 3 quadros por `SSIM 0.738 < 0.85`), sobrevoa as copas e pousa na fachada `"AGÊNCIA ROV"`, conduzindo `#contato`. Tema `light-on-dark` com `temaAte: { tema: 'dark-on-light', ate: 0.09 }` para a borda clara das nuvens no início.
  - Ponte direta `S6:chegada:L4` (`pontes` em `motion.ts`, `[data-faixa="L4"]` de `120vh`) entre respiros de `60vh` (`respiroDepois` em `#solucoes` e `#prova`), seguida pela faixa `S7:saida:L4` antes de entrar no quadro 0 de `S7`. O placeholder `S9` foi removido (`S8` já pousa no destino final `#contato`), e `#rodape` (`LF` placeholder) segura `S8-fim` sobreposto suavemente por um véu crepuscular (`#0077D9` → `#0B2540`, alfa máximo `0,84`) controlado por `progressoRodape`.
  - Ajuste de contraste em `PraQuem.astro` e `Perguntas.astro`: com `S7` em `dark-on-light`, `.destaque-laranja` e `.manuscrita` do cabeçalho passaram a usar `--faixa-cor: var(--leitura-forte)`, `color: var(--orange-cta-hover)` e `-webkit-text-stroke: 0`, eliminando o contorno branco sobre tarja clara (`1.06 < 1.5` no contraste reduzido) no mesmo padrão de `#a-rov`.
- **Motivo e alternativas descartadas:** manter exatamente a ordem pedida pelo Tony (`S6 → L0b → mergulho → pouso`) e a continuidade real dos vídeos (`mergulho` frame 0 = mesma cena 3D de `L0b` frame 0; `pouso` frame 0 = último quadro de `mergulho`). Alternativa A (jogar `L0b` para `LF` no rodapé) inverteria a ordem, quebraria a ligação com o `S7`, teleportaria o visitante do chão da `"AGÊNCIA ROV"` de volta para as nuvens e chocaria visualmente com o `"ROV"` tipográfico do rodapé. Alternativa B (usar `L0b` como pausa vazia sem seções, deixando `#por-que`/`#prova` em `S7` e `#pra-quem`/`#perguntas` em `S8`) criaria telas vazias no scroll e deixaria `#contato` em placeholder azul (`S9`) depois de já ter pousado na agência.
- **Consequências:** os arquivos originais em `assets/videos/novos/` foram mantidos intactos. `PorQue.astro` e `Prova.astro` passaram a correr fora de `.zona--trecho` (sobre `<video data-loop="L4">`, com fallback em `--ritmo`). `src/scripts/engine/motor.ts` (`!cfg?.temaAte`), `src/scripts/engine/linha-do-tempo.ts`, `scripts/extract-frames.mjs` (`fadeSegundos` por loop), `scripts/test-pipeline.mjs`, `qa/tests/zonas-texto.mjs` e `qa/tests/v12-fluxo.mjs` foram atualizados para o novo fluxo.
- **Reverter:** `git revert` dos commits da `v15` (originais em `assets/videos/novos/` permanecem intactos) e rodar `npm run frames && npm run build`.

---

## 2026-12-07 · v16: L0b no Hero, Mergulho (`S1`) → Pouso na Agência ROV (`S1b`), remoção das 4 linhas verticais e 3 rodadas de suavidade/QA
- **Decisão:** por pedido direto do Tony, os 3 vídeos novos de `assets/videos/novos/` passaram para a abertura do site:
  1. `assets/videos/L0-hero-loop.mp4` (`novos/L0b-loop-rov-bando-1080p.mp4`, fade `0.25 s`, `loopFocus: [0.42, 0.5]`, `centros.L0: [0.39, 0.46]`): loop do hero com as letras `"ROV"` 3D e 3 andorinhas.
  2. `assets/videos/S1.mp4` (`novos/S-mergulho-nuvens-1080p.mp4`, 241 quadros, 24 fps nativos, `section: null`, `semEmenda: true`): entra imediatamente após a transição líquida `S1:saida:L0`, mergulhando das nuvens até a floresta.
  3. `assets/videos/S1b.mp4` (`novos/S-pouso-agencia-rov-1080p.mp4`, 193 quadros, 24 fps nativos, `section: 'problema'`, `seamBlend` de 3 quadros em `SSIM 0.738`, cue `pouso-no-fio` no quadro 156): entra imediatamente após o fim do mergulho (`S1`), raspa as copas e pousa na fachada `"AGÊNCIA ROV"`. `fluxo.depoisDe` e `porFaixa['S1b:chegada:L3']` passaram a apontar para `S1b`.
  4. **Remoção das 4 linhas verticais brancas:** `{ seletor: 'body', carregar: () => import('./hairline-grid') }` removido de `src/scripts/effects/index.ts` (arquivo `hairline-grid.ts` mantido intacto para fácil reversão).
  5. Os vídeos antigos da v15 (`L0-hero-loop.mp4` e `S1.mp4`) foram arquivados em `assets/videos/versao-anterior/v15/`. Os trechos finais (`S7–S9`) e o rodapé (`LF`) retornaram a placeholders azuis (`#0077D9`) em `light-on-dark` para não duplicar no fim da página os mesmos 3 vídeos agora exibidos na abertura. Originais em `assets/videos/novos/` permanecem intactos.
- **3 rodadas de revisão e melhoria de suavidade/contraste:**
  - **Rodada 1 (suavidade do motor, WebGL e contraste inicial):**
    - `src/scripts/engine/motor.ts`: cache de `ultimoTint`, extensão de `heroIds` para manter `S1`+`S1b` carregados na zona do hero, e salto de readback vídeo→canvas em `repouso` quando `<video class="ativo">` já cobre o canvas.
    - `src/scripts/engine/frames.ts`: `drenar()` só notifica `aoCarregar()` no quadro `0`, último quadro ou dentro de `±2` do foco.
    - `src/scripts/engine/transicao-liquida.ts`: pré-alocação de `uploadCvs` e slots em `preparar()`.
    - `Header.astro` (scroll throttle via `rAF`), `Problema.astro` (cache de `[data-header]`), `signal-rings.ts` (fade suave em `S1:saida:L0` `p = 0..0.28`), `Hero.astro` (degradê discreto no topo para legibilidade do header sobre `L0b`), `Solucoes.astro` (halo claro no H2 `"Voe mais alto."`), `PraQuem.astro`/`Perguntas.astro` (reversão de overrides claros para placeholder escuro).
  - **Rodada 2 (spike WebGL, `S7` tema/contraste AA e reflow zero):**
    - `src/config/motion.ts`: `S7.temaAte` alterado para `{ tema: 'light-on-dark', ate: 0.5 }` (eliminando tarja clara/`1.12` no mobile/desktop de `#por-que`); `Solucoes.astro` elevado para `rgba(253,253,254,0.88)`.
    - `BalaoVidro.astro`: `.balao__hora` em `#253d59` e fundo `.zona--trecho` `0.92..0.86` (`"21:48"` acima de 4,5:1 no mobile).
    - `ComoFunciona.astro` + `croqui-anotacoes.ts`: `#9e3a00` em `.como__medida` e janela `opacity: 0 → 1` ao iniciar `TITULO_EM + 0.04` (zerando medição falsa de `"medida."` antes da escrita).
    - `voo-continuo.ts`: substituição de `getComputedStyle` no `onUpdate` por `gsap.getProperty` + cache de `pointer-events`.
    - `transicao-liquida.ts`: `preparar()` aquece ambos os ramos do shader (`u_hasDest = 1`, `u_progress = 0.05` e `0.65`) e `desenhar()` pré-envia origem durante `t <= ext`.
    - `motor.ts`: sincronização de `direcao` em `suavizar()` (`regressoes: 0` no desktop e no celular).
  - **Rodada 3 (limpeza final, revisão independente e documentação):**
    - `voo-continuo.ts` limpa `ativoCache` no `limpar()`, `signal-rings.ts` declara `ringFade` antes de `draw`, limpeza de comentários/variáveis residuais (`motion.ts`, `v12-fluxo.mjs`) e keyframe órfão da v15 em `public/keyframes/`. Docs atualizados (`README.md`, `MOTION.md`, `DECISIONS.md`, `PROGRESS.md`).
- **Reverter:** `git revert` dos commits da `v16` (arquivos originais em `assets/videos/novos/` e backup `assets/videos/versao-anterior/v15/` preservados) + `npm run frames && npm run build`.

## v17 — 09/12/2026: suavidade por interpolação e dois vídeos novos depois de "Soluções"

- **Decisão:** nova opção `interpolar` (fps alvo) por trecho em `src/config/motion.ts`; o pipeline (`scripts/extract-frames.mjs`) gera quadros novos com `minterpolate` (compensação de movimento) no vídeo normalizado. Ligada a 48 fps no desktop em `S1`, `S1b`, `S7` e `S8`; o celular continua a 24 fps nativos. O cue `pouso-no-fio` passou de 156 para 312 (mesmo instante a 48 fps).
- **Motivo:** o Tony achou o mergulho/pouso "travado, com poucos quadros". O motor já misturava quadros vizinhos, mas a 24 fps o desfoque radial da floresta mostrava a troca; com quadros intermediários reais o scroll lento fica contínuo (teste visual sem deformação da andorinha).
- **Vídeos novos (originais intactos em `assets/videos/novos/`):** `S7-subida-ceu-profundo.mp4` (Higgsfield `hf_20261209_004045_09417a01`, 241 quadros) → `S7.mp4`, atrás de `#por-que`/`#prova`: começa no último quadro do S6 (o bando sobre as nuvens) e sobe até o azul profundo; `S8-ceu-estrelado-constelacoes.mp4` (Higgsfield `hf_20261209_010306_68ed88ae`, 192 quadros) → `S8.mp4`, atrás de `#pra-quem`/`#perguntas`: continua do fim do S7, o céu vira noite com estrelas e constelações. Emendas com fusão automática de 3 quadros (SSIM 0,707 e 0,686). `S9` (Contato) segue placeholder.
- **Contraste:** o S7 começa claro (`temaAte dark-on-light` até 20 %); o contorno do destaque laranja de "Por que" passou a seguir `--fg` (navy no claro, branco no escuro). `scripts/contraste.mjs --preset zonas`: 0 abaixo da meta.
- **Custo:** quadros desktop S1 25 MB, S1b 42 MB, S7 24 MB, S8 26 MB; celular 3,8–6,9 MB por trecho. O build da Vercel (`npm run frames`) fica ~15 min mais longo por causa da interpolação.
- **Como reverter:** remover `interpolar` dos trechos (e voltar o cue a 156); para tirar os vídeos, voltar S7/S8 a `{ id, section, placeholderSeconds: 8 }` e apagar só as cópias `assets/videos/S7.mp4`/`S8.mp4`.

## v18 — coluna livre e caixas por tema (09/12/2026, agente 1: sistema + Soluções)

Especificação: `qa/tarefas/v18-layout-passaros.md` (texto que nunca encosta no pássaro). Medição das áreas livres: `qa/analise-v18/`.

- **Decisão (sistema):** `src/scripts/effects/coluna-livre.ts` (registrado em `effects/index.ts`, seletor `body`) + `src/styles/coluna-livre.css` (importado em `Base.astro`).
  - **Modo A, "coluna livre"** (proporção da janela >= 1,2 e coluna >= 14rem): o contêiner `[data-coluna-livre]` vira UMA coluna à direita: `margin-left: var(--livre-x); width: var(--livre-w)`. `--livre-x` = x do quadro 0,67 (o maior x de qualquer pássaro, com margem, é 0,664) mapeado para a tela pelo mesmo cover + `focus` do pintor + 24 px; `--livre-w` = até o gutter direito, máx. 34rem. Escritos em `:root` no resize (não por quadro). Fallback sem JS: `67vw` / `min(30vw, 34rem)`. 1440×900: x = 1016 px, largura 376 px.
  - **Modo B, "janela de baixo"** (o resto: celular, retrato): contêiner em largura total no fluxo, com `mask-image` (transparente acima de `--corte-vp`, opaco 48 px abaixo). `[data-livre]` em `:root` diz o modo ('coluna' | 'janela').
  - Sem `getComputedStyle` por quadro: IntersectionObserver marca os contêineres na tela; um único `gsap.ticker` escreve `--topo-vp` (topo do contêiner, propriedade registrada com `@property`, não herdada) e `--corte-vp` só nos visíveis.
- **Desvios da especificação (e por quê):**
  1. **`--corte-vp` acompanha o quadro exibido, não é um número fixo por seção.** O cover do celular só mostra o miolo do quadro (26 % da largura em 390×844) e o bando muda de altura (a borda inferior do pássaro visível vai de 49 % a 82 % da altura da tela em S7). Um valor fixo por seção teria de ser o pior caso (82 %), deixando uma janela de 18 % da tela. Em vez disso, `src/data/corte-passaros-perfil.json` guarda, por quadro e por faixa vertical (144 faixas), a borda inferior do pássaro mais baixo (qualquer pássaro, com margem); o efeito escolhe as faixas visíveis na tela, converte para px e suaviza no tempo (a linha anda no máx. 3 % da altura por quadro, com antecedência: desce ANTES do pássaro). Entra no `rov:estado` do motor (quadro exibido). Vale para qualquer tamanho de tela e `focus`.
  2. **Dois arquivos de dados** em vez de um: `src/data/corte-passaros.json` (pequeno: `livre`, `secoes`, `resumo`, perfil do S6) e `src/data/corte-passaros-perfil.json` (80 KB, S7 e S8, baixado só no modo B). O desktop não baixa os 80 KB. Gerados por `python3 scripts/corte-passaros.py` a partir de `qa/analise-v18/mascaras`.
  3. **Usa qualquer pássaro (rótulo > 0), não só o "destaque"**: o destaque troca de pássaro entre quadros e some do cover do celular; a máscara com todos é um superconjunto estável.
  4. **A máscara só vale com o filme pintando** (`html.motor-pintou`). Com `prefers-reduced-motion` a página é estática: o keyframe é fundo de cada seção e rola junto com ela; uma linha fixa na tela não faria sentido e esconderia texto à toa. (A especificação dizia que a máscara continua no celular; sem motor não há linha fixa para respeitar.)
  5. **Coluna estreita demais** (< 14rem, p.ex. 1024×768 ou celular deitado) cai para o modo B, mesmo com proporção >= 1,2.
  6. `--corte-vp` fica nos contêineres `[data-coluna-livre]` (herdado pelos filhos), **não em `:root`**: mudá-lo no `:root` a cada quadro refaria o estilo da página inteira.
  7. O `.secao__conteudo` que contém um `[data-coluna-livre]` fica sem max-width/margem/padding horizontal (via `:has()`), para `--livre-x` (px da janela) valer; o contêiner deve ser filho direto de `.secao__conteudo` (ou ter só wrappers sem margem/padding).
- **Caixas por tema (seção C):** tokens `--caixa-*` em `tokens.css` (vidro escuro por padrão; vidro claro em `:root[data-theme='dark-on-light']`; `.tema-claro` na página estática), classe global `.caixa-vidro` (+ `--destaque`) em `coluna-livre.css` e `CardVidro.astro` **só dentro de `[data-coluna-livre]`** (Problema, A ROV, Módulos e Contato mantêm o vidro anterior, cujo contraste foi medido sobre os fundos deles). Troca animada em 400 ms (`--caixa-transicao`). Sem `backdrop-filter`, o fundo sobe para alfa 0,9. **No celular/retrato o desfoque sai** (o contêiner mascarado é uma raiz de backdrop: o vidro não enxerga o filme; e o blur sobre vídeo é o maior custo de pintura): o fundo fica 0,70 (em vez de 0,72/0,55) para o contraste.
- **Soluções (`Solucoes.astro`):** uma coluna (rótulo, título, 3 cards empilhados, nota, botão); o rótulo vertical da lateral esquerda e o título solto no céu saíram (o título cruzaria o bando durante a viagem do S6, que não tem máscara). No celular, o 1º bloco nasce em `--corte-solucoes` (corte do último quadro do S6, ~67 % da altura) e cada bloco grande fica a ~30 vh do seguinte.
- **Teste:** `qa/tests/sobreposicao-passaros.mjs` ganhou 1280×720 (`d1280`) e 1920×1080 (`d1920`), a regra do modo B (só conta a parte do elemento abaixo de `--corte-vp`, com a opacidade do degradê) e `MASCARAS=` (pasta das máscaras, independente de `SAIDA=`).
- **Como reverter:** tirar o atributo `data-coluna-livre` das seções (as regras do sistema só valem com ele), o `import '../styles/coluna-livre.css'` de `Base.astro` e a linha `./coluna-livre` de `effects/index.ts`; `Solucoes.astro` volta com `git checkout ebf61af^ -- src/components/sections/Solucoes.astro` (v17). Os tokens `--caixa-*` e os dois JSON podem ficar sem uso.
- **Contraste (ajuste depois da verificação final):** `node scripts/contraste.mjs --preset zonas` reprovou 32 textos. Três ajustes de cor (1, 2 e 5) e dois de método (3 e 4):
  1. **Vidro claro com alfa 0,82, não 0,72** (`--caixa-fundo` em `:root[data-theme='dark-on-light']` e em `.tema-claro`). Com 0,72 os textos dos cards de Soluções mediam 4,37 a 4,43:1 (meta 4,5) onde o verde do filme passa por trás. Desvio da especificação C (0,72), por causa do critério de aceite de contraste AA. O vidro escuro (0,55) não mudou.
  2. **`--caixa-laranja` do vidro claro = `#9c3d00`** (era `--orange-text` `#b84700`): o rótulo "LINHA 2" do card em destaque media 4,16:1. Só `Solucoes.astro` usa o token.
  3. **`scripts/contraste.mjs` entende a máscara do modo B**: o texto de um `[data-coluna-livre]` acima de `--corte-vp` (ou ainda dentro do degradê de 48 px, opacidade < 0,9) não é visto pelo leitor, como o texto com opacidade < 0,9, e deixa de ser medido. Antes a máscara não existia para o script e ele media o texto escondido sobre o céu (1,3 a 2,4:1, falso positivo).
  4. **`qa/tests/v13-conteudo-continuo.mjs`**: no modo B há um trecho curto (< 12 % da altura da janela) entre a saída do último bloco do voo e a entrada do título de Soluções pela borda de baixo, em que a tela só tem o filme. É por projeto (o conteúdo só vive abaixo do corte), então esse passo não conta como "vazio" quando o título está a menos de 12 % da altura de entrar.
  5. **`--caixa-texto-suave` do vidro claro = `--ink`** (era `--ink-soft`): o texto corrido dos cards de Soluções (`.sol__descricao`, `.sol__para`) media 3,66 a 4,15:1 na varredura por passo do celular (`--passo 300`, y de 37300 a 46000), com a floresta escura atrás do vidro. A hierarquia fica por tamanho e itálico, como em Por que (agente 2, `--fg`). A varredura por passo completa (1706 caixas) só reprova "A ROV responde. Em segundos." (`RovFaz.astro`, celular y=15000, meio do fade para o L3): é anterior à v18 e não usa os tokens `--caixa-*`.

## v18 — Por que e Prova na coluna livre; altímetro (09/12/2026, agente 2)

Especificação: `qa/tarefas/v18-layout-passaros.md` (seção E, agente 2). Usa a API do agente 1 (`data-coluna-livre`, `--livre-x`/`--livre-w`/`--corte-vp`, caixas `--caixa-*`).

- **Decisão (layout):** `PorQue.astro` e `Prova.astro` viram um único contêiner `[data-coluna-livre]` empilhado em uma coluna.
  - **Modo A (desktop, proporção >= 1,2):** tudo na coluna livre à direita do filme (1440×900: x = 1016 px, 376 px de largura). O título H2 encolhe para caber na coluna (`min(--fs-h2, --livre-w/10,5)`), os cards ficam compactos e o respiro entre blocos é o `--ritmo` das zonas (os textos andam com o filme, sem grandes vazios).
  - **Modo B (celular/retrato, "janela de baixo"):** largura total sob a máscara do agente 1; blocos grandes a `max(30svh, 12rem)` uns dos outros (cada bloco entra pela linha de corte, sobe, e o seguinte só aparece depois). Sem motor (página estática, `prefers-reduced-motion`) o respiro volta a `--space-4`.
  - As regras de modo A usam `:root:not([data-livre='janela'])` (e não só a media query de proporção), para continuarem coerentes com a decisão do `coluna-livre.ts` (coluna estreita demais cai no modo B).
- **Tabela comparativa (Por que):** uma única `<table>` semântica empilhada em um CardVidro (caption e cabeçalho só para leitor de tela; `role=table/rowgroup/row/rowheader/cell` explícitos, porque `display: grid` nas linhas tira a semântica nativa em alguns leitores). Cada linha tem o critério e, por coluna (ROV / chatbot de menu / atendente), o nome da coluna (`aria-hidden`, vem de `copy.ts`) e o valor com ✓/✗; a coluna da ROV é a única em laranja/negrito. Sem rolagem horizontal em nenhuma largura (360 px em diante). Nenhuma frase nova: só os textos de `copy.ts` reorganizados.
- **Prova:** o fundador deixa de ter caixa própria e passa a ser um CardVidro; grade de 1 coluna (casos, projeto, demo). O botão da demo mantém o corpo de 1,1875 rem (AA do botão laranja) e só reduz o padding.
- **Altímetro (S7), `Altimetro.astro` + `effects/altimetro.ts` (registrado em `effects/index.ts`, seletor `[data-altimetro]`):** linha vertical fina, decorativa (`aria-hidden`, sem texto), com 13 marcas (a cada ~8 %); enche de baixo para cima com o progresso do trecho S7 (`rov:estado`, `--alt` em `scaleY`), cor `--fg` com alfa 0,22 (linha/marcas) e 0,5 (preenchimento); a marca atual fica laranja. Só aparece com o S7 na tela (opacidade 0 → 1 em 400 ms) e fica cheio no `parado` pós-S7.
  - Desktop: `position: fixed` na borda direita (fora da coluna de texto). Celular: a mesma barra, mas só abaixo da linha de corte (`--alt-topo` = `--corte-vp` do contêiner visível + 6 px, lido de `style` sem `getComputedStyle` por quadro, no mesmo `gsap.ticker`); sem o filme pintando (`.motor-pintou` ausente) some no celular.
  - `prefers-reduced-motion`/sem motor: estático, cheio, visível enquanto `#por-que`/`#prova` estão na tela (IntersectionObserver); sem transições.
- **Contraste (achado):** a varredura de contraste por passo (`scripts/contraste.mjs --passo`, não só o preset `zonas`, que só cobre as 5 primeiras telas da zona) reprovou o texto dos diferenciais no início claro do S7 (3,8:1 no celular, 4,4:1 no desktop): o vidro claro (alfa ~0,7) fica sobre a floresta escura e o `--ink-soft` (cinza-azulado) não sustenta 4,5:1. O parágrafo dos diferenciais passou a usar `--fg` (azul-marinho, > 9:1 medido). Varredura densa (passo 140 px, 39000-40700, 1440×900 e 390×844): 0 abaixo da meta. Recomendação: manter `--fg` (e não `--ink-soft`) para texto corrido dentro de vidro claro. O mesmo problema vale para qualquer texto `--caixa-texto-suave` sobre vidro claro com fundo escuro atrás.
- **Ressalva conhecida (modo B):** ao saltar por âncora (`#por-que`, `#prova`), o título cai no topo da tela, acima da linha de corte, onde a máscara o deixa transparente; o leitor precisa rolar até o texto entrar na janela de baixo. É inerente ao desenho da janela (o texto só existe abaixo dos pássaros) e o `irPara` do motor (`src/scripts/engine/`, fora do escopo) não aceita deslocamento. Saída possível, se incomodar: `padding-top` de ~60 svh no primeiro bloco do modo B.
- **Teste:** `qa/tests/sobreposicao-passaros.mjs` (build próprio em `dist-a2`, porta 4332): 0 passos com sobreposição ao destaque **e** aos demais pássaros em todas as seções, 1440×900, 1280×720, 1920×1080, 390×844 e 360×780 (`por-que`: 114/136/101/155/159 passos; `prova`: 64/74/62/50/53). `zonas-texto.mjs` 69/69; `v12-fluxo.mjs` sem erros de página (ida, volta e movimento reduzido); `npm run check` 0 erros.
- **Como reverter:** `git revert` do commit do agente 2 (volta `PorQue.astro`/`Prova.astro` à v17 e tira o altímetro); ou só tirar `<Altimetro />` de `PorQue.astro` e a linha `[data-altimetro]` de `effects/index.ts` (o `Altimetro.astro` e o `altimetro.ts` ficam sem uso).
