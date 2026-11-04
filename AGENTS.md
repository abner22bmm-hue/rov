# AGENTS.md — instruções para o Codex

> Mesmo conteúdo do `CLAUDE.md`. Se você é o Codex: implemente só os arquivos que a tarefa enviada pelo orquestrador permitir, e não mexa em `src/scripts/engine/`.


Você está construindo o site da **ROV Soluções Inteligentes**, empresa de Uberlândia-MG que vende **agentes de IA no WhatsApp** e **sites** para pequenas e médias empresas brasileiras. O dono é o Tony (os clientes o chamam de Abner). Este arquivo vale para o Claude Code; o `AGENTS.md` tem o mesmo conteúdo para o Codex.

## Leia antes de qualquer coisa

1. `docs/BRAND.md` — cores, tipografia, tom de voz.
2. `docs/SPEC.md` — as 10 seções do site, com o texto final de cada uma.
3. `docs/MOTION.md` — motor de scroll, vídeos, transições e os efeitos.
4. `docs/FASES.md` — ordem de construção e critério de "pronto" de cada fase.
5. `referencias/` — imagens de referência (ver README de cada pasta).

Se dois documentos se contradisserem, a ordem de prioridade é: `SPEC.md` > `MOTION.md` > `BRAND.md` > mockups.

## O que o site é

Uma página única, longa, em que o **fundo é um filme contínuo controlado pelo scroll**: uma andorinha (a ROV) que voa do céu azul do hero até o crepúsculo do CTA final. O conceito é inspirado no site pear.no, mas **nenhum código, imagem ou texto do pear.no pode ser copiado**. Toda informação (textos, cards, botões, formulário) é HTML por cima do fundo, nunca dentro do vídeo.

O site segue um funil de oferta: **Atenção → Interesse → Desejo → Ação**.

## Stack (decidida, não troque)

- **Astro** (saída estática) + TypeScript.
- **GSAP + ScrollTrigger** para animações ligadas ao scroll; **Lenis** para scroll suave.
- Canvas 2D para a sequência de frames do fundo e para os efeitos (anéis, rastro, meio-tom, constelação). WebGL só se um efeito realmente exigir.
- CSS próprio com variáveis (tokens em `src/styles/tokens.css`). Sem Tailwind, sem biblioteca de componentes.
- Deploy na **Vercel**. Node 20+.
- Scripts de mídia com **ffmpeg** (`scripts/`).

## Estrutura de pastas esperada

```
src/
  pages/index.astro
  components/sections/   # uma seção por arquivo: Hero.astro, Problema.astro, ...
  components/ui/         # botões, cards, chapter-nav, formulário
  scripts/engine/        # motor de scroll (canvas, loader de frames, manifest)
  scripts/effects/       # um efeito por arquivo
  styles/tokens.css
  content/copy.ts        # TODO o texto do site num lugar só
  config/site.ts         # números de WhatsApp, links, CNPJ (placeholders)
public/frames/           # gerado pelo script, não editar à mão
assets/videos/           # vídeos originais que o Tony coloca
assets/keyframes/        # imagens paradas K0..K9, F
scripts/extract-frames.mjs
docs/  referencias/
```

## Regras fixas (não negociáveis)

1. **Não copiar nada do pear.no.** Inspiração de conceito apenas.
2. **Nenhum texto dentro de vídeo ou imagem de fundo.** Todo texto é HTML (SEO e edição).
3. **Não inventar números, depoimentos, clientes ou resultados.** Onde a prova ainda não existe, o componente fica pronto e escondido por flag em `config/site.ts`.
4. **Não mostrar preço** em nenhum lugar. "Quanto custa" é respondido com "definido no diagnóstico".
5. **CTA principal: "Agendar diagnóstico".** CTA secundário: "Falar com nosso agente agora" (abre o WhatsApp do agente de demonstração).
6. **Nada de táticas manipuladoras**: sem contador regressivo falso, sem "últimas vagas", sem pop-up de saída.
7. **Português do Brasil** em toda a interface. Tom: direto, próximo, confiante, sem jargão técnico.
8. Todo texto vem de `src/content/copy.ts`; números, links e flags de `src/config/site.ts`. Nada hard-coded em componente.
9. `prefers-reduced-motion`: sem scroll de vídeo; mostra os keyframes parados com fade.
10. Acessibilidade: contraste AA no texto sobre o fundo, foco visível, formulário com labels, navegação por teclado.

## Como os agentes dividem o trabalho

- **Claude Code (Opus 5.5) é o orquestrador e dono do motor**: planeja, cria a estrutura, escreve `scripts/engine/`, `tokens.css`, `copy.ts`, revisa todo o código que entra, roda build e verificações.
- **Codex (GPT 6.1 Sol para tarefas difíceis, Terra para tarefas simples)** implementa peças isoladas: uma seção, um efeito, um componente de UI. Cada tarefa enviada ao Codex deve dizer exatamente quais arquivos ele pode criar ou editar.
- **Nunca dois agentes no mesmo arquivo ao mesmo tempo.** O motor de scroll (`scripts/engine/`) só o orquestrador mexe.
- Se a skill de despacho de agentes (dispatch) estiver instalada, use-a para rotear as tarefas.

## Modo noturno (sem o Tony acordado)

O Tony pode deixar a sessão rodando sozinha. Nesse caso:

- **Não pare para perguntar.** Tome a decisão mais razoável, siga e registre em `DECISIONS.md` (data, decisão, motivo, como reverter).
- Mantenha `PROGRESS.md` atualizado ao fim de cada fase: o que foi feito, o que falta, como testar.
- Se algo travar por mais de ~30 minutos de tentativa, registre em `BLOCKERS.md` e passe para a próxima tarefa.
- **Faça commit ao fim de cada fase** com mensagem clara (`fase 2: seções 1-5 com texto final`). Nunca `push --force`, nunca reescrever histórico, nunca apagar arquivos de `assets/` ou `referencias/`.
- Não instale serviços pagos, não crie contas, não coloque chaves de API no código.
- Ao terminar (ou ao acabar o que dá para fazer sem os vídeos), deixe em `PROGRESS.md` uma seção **"Para o Tony amanhã"** com: o que ver primeiro, o que depende dele, e o comando para rodar localmente.

## Verificação (obrigatória antes de dar uma fase como pronta)

- `npm run build` sem erro e sem warning novo.
- Checagem de tipos (`astro check`).
- Se houver navegador headless disponível (Playwright), tire screenshots em 1440×900 e 390×844 de cada seção e salve em `qa/screenshots/fase-N/`. Olhe as screenshots e corrija o que estiver quebrado antes de seguir.
- Lighthouse (se disponível) no build: meta de Performance ≥ 85 no mobile com os frames placeholder.
- Para trabalho grande, peça a um subagente que **não escreveu o código** para revisar a fase contra `SPEC.md` e `MOTION.md`.

## Status dos vídeos

Já existem em `assets/videos/`: `L0-hero-loop.mp4`, `S1.mp4`, `S1b.mp4`, `S2.mp4`, `L2-fio-loop.mp4`, `S3.mp4` e `S4.mp4` (mapeamento em `assets/videos/README.md` e `DECISIONS.md`). **S5–S9 e LF ainda não existem e ficam em placeholder** (ver `docs/MOTION.md`, seção "Modo placeholder"). Os vídeos são a verdade: o keyframe de cada seção é o último quadro do trecho que chega nela (`assets/keyframes/from-video/`). Quando o Tony colocar novos `.mp4` em `assets/videos/`, o comando `npm run frames` deve gerar os frames e o site passar a usá-los sem mudar código.
