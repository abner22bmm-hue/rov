# BACKLOG — construção do site novo da ROV

Um item = um bloco de 30 a 60 minutos. Fonte: `docs/FASES.md` + "Extras obrigatórios" do `.claude/loop.md`. Quem faz segue o roteamento do loop (Sonnet constrói, Sol revisa/efeitos difíceis, Terra tarefas simples, Opus orquestra e escreve o motor).

## Fase 0 — Base
- [x] 01 · Base do projeto: Astro + TS, dependências, `tokens.css`, `copy.ts` (Terra), `site.ts`, `motion.ts`, `vercel.json`, scripts npm, `scripts/qa.mjs` (Sonnet), site antigo movido para `_legado/`

## Fase 1 — Conteúdo e layout estático
- [x] 02 · UI base: `Botao` (principal, contorno, pílula), `Logo`, `CardVidro`, `Titulo` (renderiza `Linha[]` com destaques), `Rotulo` (CAP.), `CtaLeve` — Sonnet
- [x] 03 · `Header` fixo (links, pílula, tema por capítulo, menu em gaveta no mobile) + `Rodape` (ROV gigante, links, linha legal) — Sonnet
- [x] 04 · Seções 1 Hero e 2 Problema (card de conversa WhatsApp sem resposta + 3 dores) — Sonnet
- [x] 05 · Seções 3A O que a ROV faz (conversa respondida, 4 funções) e 3B Módulos (3 cards + CTA leve) — Sonnet
- [x] 06 · Seções 4 Como funciona (5 etapas, 3 garantias; croqui depois) e 5 Soluções (3 cards de vidro, destaque) — Sonnet
- [x] 07 · Seções 6 Por que (4 diferenciais + tabela que vira cards no mobile) e 7 Prova (demo, portfólio/cases por flag, fundador) — Sonnet
- [x] 08 · Seções 8 Pra quem e 9 Perguntas (acordeão acessível, um aberto por vez) — Sonnet
- [x] 09 · Seção 10 Contato (formulário com labels, sem efeito ainda) — Sonnet
- [x] 10 · `/privacidade` (base em `content/legal/politica-de-privacidade.md`, trecho do formulário reescrito e marcado) + SEO (OG 1200×630 do L0, JSON-LD Organization/LocalBusiness, robots, sitemap) — Terra
- [x] 11 · Integração da fase 1 no `index.astro` sobre fundos estáticos (keyframes `from-video` e degradês), screenshots `fase-1`, contraste AA — Opus integra, Sol revisa

## Fase 2 — Motor de scroll (só o orquestrador)
- [x] 12 · Canvas fixo, Lenis + ScrollTrigger, zonas de viagem, leitura do manifest, desenho `cover` com `focus`
- [x] 13 · Carregamento por trecho (máx. 2 decodificados), modo placeholder, tema por capítulo, movimento reduzido / sem JS, painel `?debug=1`

## Fase 3 — Pipeline de mídia
- [x] 14 · `scripts/extract-frames.mjs`: normalização (1920×1080, 24 fps, sem áudio), frames `.webp` desktop/mobile, loops com crossfade, keyframes, manifest v2, fusão de emenda, idempotência — Sonnet; Sol revisa
- [x] 15 · `scripts/make-bird-mask.py` (rembg) + teste de ponta a ponta com vídeo `testsrc2` temporário (apagado depois) + `npm run frames` real com os 7 vídeos — Sonnet

## Fase 4 — Efeitos (`src/scripts/effects/`, interface `init(root, options) → { destroy() }`)
- [x] 16 · Efeito 0: ROV gigante em camadas + máscara — Opus
- [x] 17 · Efeitos 1 anéis de sinal e 2 rastro laranja — Terra; Sonnet revisa
- [x] 18 · Efeito 3 nuvens de meio-tom — Sol; Sonnet revisa
- [x] 19 · Efeitos 4 grade com estrelas e 5 navegação de capítulos — Terra; Sonnet revisa
- [x] 20 · Efeitos 6 palavra manuscrita e 7 croqui da andorinha — Sol; Sonnet revisa
- [x] 21 · Efeitos 8 cards com parallax e 9 formulário-constelação — Sol; Sonnet revisa
- [x] 22 · Integração dos efeitos + medição de quadros acima de 16 ms

## Extras obrigatórios
- [x] 23 · Cues por quadro no manifest + animações GSAP sincronizadas com o vídeo (S1: rastro acompanha o mergulho; S2/L2: conversa sem resposta quando a andorinha pousa no fio; S4: cada andorinha que entra no bando dispara um card de módulo) — Opus (cues e motor) + Sonnet
- [x] 24 · Transições controladas por scroll: L0 → S1 (meio-tom com trava), entrada e saída do L2 na seção 2, S9 → LF; flash no mobile fraco; sem "pulo" de imagem descendo ou subindo — Opus
- [x] 25 · Passada de inspiração conceitual (`referencias/pear/README.md`): alternância suave de cor entre capítulos, ritmo do texto, "para quem não somos" — sem acessar nem copiar o pear.no — Sonnet; Opus revisa

## Fase 6 — Conversão
- [x] 26 · Links de WhatsApp (contato e demo) com mensagem codificada, formulário (validação, máscara `(34) 99999-9999`, webhook opcional, abertura do WhatsApp, estados de erro e sucesso, `aria-live`), CTAs leves — Sonnet; Sol revisa

## Fase 7 — Acabamento
- [x] 27 · Mobile (recorte com `focus`, toque, menu), acessibilidade (foco, ordem de tab, labels, alt), desempenho (Lighthouse mobile ≥ 85, só fontes usadas) — Sonnet + Sol
- [x] 28 · Revisão independente contra `SPEC.md` (texto palavra por palavra), `BRAND.md` e `MOTION.md` + correções
- [x] 29 · Banca de `docs/BANCA.md` (até 3 rodadas) e correções graves/altas; seção "Para o Tony amanhã" no `PROGRESS.md` — **APROVADO na rodada 2** (`qa/banca/rodada-2/chefe.md`)

## Avaliação final (depois da banca)
- [x] 30 · **Avaliação final com Fable 5.1** — só quando a banca der APROVADO. Subagente Fable 5.1 (model "fable"), avaliador independente que não escreveu nada e NÃO altera código: mede, observa e recomenda, no build de produção servido localmente, no Chromium do Playwright, em desktop 1440×900 e em celular 390×844 com rede 4G lenta e CPU 4× mais lenta. Mede, sempre com números: (1) peso — primeira carga, frames por trecho (desktop e mobile), JS, CSS, fontes, vídeos de loop, 10 maiores arquivos; (2) carregamento — Lighthouse mobile e desktop (Performance, LCP, CLS, TBT), tempo até o hero aparecer e até o primeiro scroll responder; (3) suavidade — rolagem de ponta a ponta gravando o desempenho: tempo de quadro do canvas, quadros acima de 16 ms, tarefas longas, quadros "pulados" nas zonas de viagem, memória ao longo do scroll (cache de trechos funcionando?); (4) transições — hero → S1, entrada e saída do L2, S9 → rodapé, descendo e subindo: há pulo de imagem?; (5) beleza das animações — vídeo/GIF da rolagem completa em desktop e celular avaliando ritmo, timing das entradas de texto em relação ao vídeo (cues), exagero ou falta de movimento, legibilidade, coerência com `docs/BRAND.md` e `docs/MOTION.md`, nível de site premium; (6) celular — recorte do vídeo, tamanho do texto, toque, menu, aquecimento ou travamento em uso prolongado. Relatório em `qa/avaliacao-fable/RELATORIO.md` com as medições e melhorias ordenadas por impacto (problema, evidência, sugestão concreta, arquivos, impacto esperado, esforço baixo/médio/alto); gravações e screenshots em `qa/avaliacao-fable/`. Depois: o orquestrador aplica sozinho só melhorias de DESEMPENHO de impacto alto e esforço baixo/médio que não mudam visual nem texto (roteamento normal: Sonnet ou GPT 6.1 constroem, outro modelo revisa), mede de novo e acrescenta a tabela "antes × depois" ao relatório; sugestões de visual, animação, ritmo, cor ou texto NÃO são aplicadas e vão para o `PROGRESS.md`, em "Para o Tony amanhã", como "Sugestões do Fable para aprovar", cada uma com link para a evidência; por fim build, check e rolagem de ponta a ponta, commit e push.
