# Volta 04 — regras comuns para as tarefas de efeito

Você trabalha SOMENTE na sua worktree (`/home/user/rov/.worktrees/<sua>`). Sem commit, sem push. Nunca mexa em arquivos de outra tarefa nem em `src/scripts/engine/` (motor, só o orquestrador).

## Leia antes
`CLAUDE.md`, `docs/MOTION.md` (seção "Efeitos" — o seu efeito, e "Microinterações"), `docs/BRAND.md`, `src/styles/tokens.css`, `src/config/motion.ts`, `src/scripts/engine/motor.ts` (só para entender os eventos) e as seções em `src/components/sections/` onde o seu efeito entra.

## Contrato de um efeito
- Um arquivo por efeito em `src/scripts/effects/<nome>.ts`, TypeScript estrito, exportando:
  ```ts
  export function init(root: HTMLElement, options?: Partial<Opcoes>): { destroy(): void };
  ```
  `root` é o elemento com o gancho (`data-…`) que o efeito anima. O orquestrador escreve o registro (`src/scripts/effects/index.ts`) que chama `init` para cada gancho encontrado — você não precisa montar nada global; só exporte `init`.
- **`destroy()`** remove TUDO: listeners, `ResizeObserver`/`IntersectionObserver`, `requestAnimationFrame`, timelines/ScrollTriggers do GSAP (`kill()`), elementos criados.
- **Movimento reduzido:** se `matchMedia('(prefers-reduced-motion: reduce)').matches`, mostre o estado final, sem animação, e não registre loops de animação.
- **Fora da tela, parado:** use `IntersectionObserver` para pausar o loop de animação quando o `root` não está visível.
- **Orçamento:** no máximo 4 ms por quadro na thread principal. Nada de layout thrashing (leia medidas uma vez, no resize). Canvas com DPR limitado a 1.5.
- **Eventos do motor** (opcionais, no `window`):
  - `rov:estado` → `CustomEvent<Estado>` (tipos em `src/scripts/engine/linha-do-tempo.ts`): `{ tipo: 'loop' | 'parado' | 'viagem', trecho?, progresso?, secao? }`.
  - `rov:cue` → `CustomEvent<{ trecho, nome, direcao: 1 | -1 }>` (cues em `src/config/motion.ts`).
  - `rov:pronto` → `CustomEvent<Motor>`; `window.rovMotor` dá acesso ao Lenis (`rovMotor.lenis`) e a `irPara()`.
  - Sem motor (movimento reduzido ou falha), o efeito precisa funcionar sozinho (com `IntersectionObserver`/scroll nativo) ou mostrar o estado final.
- **GSAP/ScrollTrigger:** `import gsap from 'gsap'; import { ScrollTrigger } from 'gsap/ScrollTrigger'; gsap.registerPlugin(ScrollTrigger);` — o motor já sincroniza o ScrollTrigger com o Lenis.
- **Cores e fontes só por tokens** (leia com `getComputedStyle(document.documentElement).getPropertyValue('--orange')` quando precisar no canvas). Nada do site antigo.
- **Sem texto novo** fora de `src/content/copy.ts` (se precisar de rótulo, crie chave nova lá e informe).

## Para testar
- `npm run build` sem erro/aviso, `npm run check` 0/0/0.
- O sandbox do Codex não abre navegador: se você for o Codex, pare no build/check e descreva no relatório como testar. Se você for Claude (Sonnet), rode `node scripts/qa.mjs --out /tmp/claude-0/-home-user-rov/fe3bcb74-b324-5648-a275-c3de091e4e0c/scratchpad/qa-<sua>` (escolhe porta livre) e um teste Playwright do seu efeito (screenshots em momentos diferentes da animação); olhe as imagens.
- Para ver o efeito na página, você PODE editar `src/pages/index.astro` da sua worktree só para chamar o seu `init` num `<script>` (o orquestrador refaz a integração).

## Relatório (curto, sem colar código)
Arquivos criados/alterados, chaves novas no copy, resultado de build/check (e QA se rodou), como o efeito reage a movimento reduzido e ao sair da tela, custo medido ou estimado por quadro, e decisões.
