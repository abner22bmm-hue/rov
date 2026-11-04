# BACKLOG — construção do site novo da ROV

Um item = um bloco de 30 a 60 minutos. Fonte: `docs/FASES.md` + "Extras obrigatórios" do `.claude/loop.md`. Quem faz segue o roteamento do loop (Sonnet constrói, Sol revisa/efeitos difíceis, Terra tarefas simples, Opus orquestra e escreve o motor).

## Fase 0 — Base
- [x] 01 · Base do projeto: Astro + TS, dependências, `tokens.css`, `copy.ts` (Terra), `site.ts`, `motion.ts`, `vercel.json`, scripts npm, `scripts/qa.mjs` (Sonnet), site antigo movido para `_legado/`

## Fase 1 — Conteúdo e layout estático
- [x] 02 · UI base: `Botao` (principal, contorno, pílula), `Logo`, `CardVidro`, `Titulo` (renderiza `Linha[]` com destaques), `Rotulo` (CAP.), `CtaLeve` — Sonnet
- [ ] 03 · `Header` fixo (links, pílula, tema por capítulo, menu em gaveta no mobile) + `Rodape` (ROV gigante, links, linha legal) — Sonnet
- [ ] 04 · Seções 1 Hero e 2 Problema (card de conversa WhatsApp sem resposta + 3 dores) — Sonnet
- [ ] 05 · Seções 3A O que a ROV faz (conversa respondida, 4 funções) e 3B Módulos (3 cards + CTA leve) — Sonnet
- [ ] 06 · Seções 4 Como funciona (5 etapas, 3 garantias; croqui depois) e 5 Soluções (3 cards de vidro, destaque) — Sonnet
- [ ] 07 · Seções 6 Por que (4 diferenciais + tabela que vira cards no mobile) e 7 Prova (demo, portfólio/cases por flag, fundador) — Sonnet
- [ ] 08 · Seções 8 Pra quem e 9 Perguntas (acordeão acessível, um aberto por vez) — Sonnet
- [ ] 09 · Seção 10 Contato (formulário com labels, sem efeito ainda) — Sonnet
- [x] 10 · `/privacidade` (base em `content/legal/politica-de-privacidade.md`, trecho do formulário reescrito e marcado) + SEO (OG 1200×630 do L0, JSON-LD Organization/LocalBusiness, robots, sitemap) — Terra
- [ ] 11 · Integração da fase 1 no `index.astro` sobre fundos estáticos (keyframes `from-video` e degradês), screenshots `fase-1`, contraste AA — Opus integra, Sol revisa

## Fase 2 — Motor de scroll (só o orquestrador)
- [x] 12 · Canvas fixo, Lenis + ScrollTrigger, zonas de viagem, leitura do manifest, desenho `cover` com `focus`
- [x] 13 · Carregamento por trecho (máx. 2 decodificados), modo placeholder, tema por capítulo, movimento reduzido / sem JS, painel `?debug=1`

## Fase 3 — Pipeline de mídia
- [x] 14 · `scripts/extract-frames.mjs`: normalização (1920×1080, 24 fps, sem áudio), frames `.webp` desktop/mobile, loops com crossfade, keyframes, manifest v2, fusão de emenda, idempotência — Sonnet; Sol revisa
- [ ] 15 · `scripts/make-bird-mask.py` (rembg) + teste de ponta a ponta com vídeo `testsrc2` temporário (apagado depois) + `npm run frames` real com os 7 vídeos — Sonnet

## Fase 4 — Efeitos (`src/scripts/effects/`, interface `init(root, options) → { destroy() }`)
- [ ] 16 · Efeito 0: ROV gigante em camadas + máscara — Opus
- [ ] 17 · Efeitos 1 anéis de sinal e 2 rastro laranja — Terra; Sonnet revisa
- [ ] 18 · Efeito 3 nuvens de meio-tom — Sol; Sonnet revisa
- [ ] 19 · Efeitos 4 grade com estrelas e 5 navegação de capítulos — Terra; Sonnet revisa
- [ ] 20 · Efeitos 6 palavra manuscrita e 7 croqui da andorinha — Sol; Sonnet revisa
- [ ] 21 · Efeitos 8 cards com parallax e 9 formulário-constelação — Sol; Sonnet revisa
- [ ] 22 · Integração dos efeitos + medição de quadros acima de 16 ms

## Extras obrigatórios
- [ ] 23 · Cues por quadro no manifest + animações GSAP sincronizadas com o vídeo (S1: rastro acompanha o mergulho; S2/L2: conversa sem resposta quando a andorinha pousa no fio; S4: cada andorinha que entra no bando dispara um card de módulo) — Opus (cues e motor) + Sonnet
- [ ] 24 · Transições controladas por scroll: L0 → S1 (meio-tom com trava), entrada e saída do L2 na seção 2, S9 → LF; flash no mobile fraco; sem "pulo" de imagem descendo ou subindo — Opus
- [ ] 25 · Passada de inspiração conceitual (`referencias/pear/README.md`): alternância suave de cor entre capítulos, ritmo do texto, "para quem não somos" — sem acessar nem copiar o pear.no — Sonnet; Opus revisa

## Fase 6 — Conversão
- [ ] 26 · Links de WhatsApp (contato e demo) com mensagem codificada, formulário (validação, máscara `(34) 99999-9999`, webhook opcional, abertura do WhatsApp, estados de erro e sucesso, `aria-live`), CTAs leves — Sonnet; Sol revisa

## Fase 7 — Acabamento
- [ ] 27 · Mobile (recorte com `focus`, toque, menu), acessibilidade (foco, ordem de tab, labels, alt), desempenho (Lighthouse mobile ≥ 85, só fontes usadas) — Sonnet + Sol
- [ ] 28 · Revisão independente contra `SPEC.md` (texto palavra por palavra), `BRAND.md` e `MOTION.md` + correções
- [ ] 29 · Banca de `docs/BANCA.md` (até 3 rodadas) e correções graves/altas; seção "Para o Tony amanhã" no `PROGRESS.md`
