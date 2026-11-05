# v11 — Trabalho noturno: transição preta, texto sobre os vídeos, vídeos mais lentos e design das caixas

Briefing de passagem de bastão (sessão anterior → sessão nova, contexto zerado). Pedido do Tony em 05/11/2026,
com as respostas dele às perguntas de esclarecimento. **As decisões abaixo já foram tomadas pelo Tony: não pergunte
de novo, siga.** Modo noturno do CLAUDE.md vale (não parar para perguntar; registrar em DECISIONS.md; commit por fase).

## 1. Onde as coisas estão (estado em 05/11, ~02h UTC)
- **Branch principal de desenvolvimento:** `claude/festive-meitner-iw03tk` (último deploy na Vercel saiu dela:
  commit `8c9a5f8`, transição v10 por desintegração).
- **Banca de testes em andamento:** branch `qa/banca-2026-11-05` (criada a partir da principal). Comando completo
  da banca e regras: ver "Banca" abaixo. Estado:
  - Rodada 1: REPROVADO (B1, B2, B3 ALTO) → corrigidos → revisão APROVADA. `qa/banca/rodada-1/`.
  - Rodada 2: REPROVADO (B4 ALTO: âncora direta ainda escondia conteúdo no celular e em `#pra-quem`) → corrigido
    (commit `8820440`) → revisão em andamento; o resultado sai em `qa/banca/rodada-2/revisao.md`.
  - MÉDIO/BAIXO: `qa/banca/melhorias-sugeridas.md` (M1–M19, L1–L8). Não corrigidos na banca.
  - Testes automatizados: `qa/tests/` (`node qa/tests/run.mjs`; veja o README). Falha conhecida: M9 (8 âncoras da
    política de privacidade).
  - Lighthouse: mobile 87 → 89; desktop 99; acessibilidade/boas práticas/SEO 100.
- **Referências visuais desta tarefa:** `referencias/pear-transicao/` (vídeo do pear.no, quadros, estado atual da
  transição da ROV e os prints do Tony das caixas de texto ruins).
- **Ferramentas na máquina:** `codex` (GPT 6.1 Sol = `-m gpt-6.1-sol`; logado na conta ChatGPT do Tony; tem limite
  de uso — se bater, esperar o horário indicado, NÃO trocar por outro modelo), `agy` (Gemini 4 Argon =
  `--model gemini-4-argon-high`; `agy --help`), `claude -p --model sonnet|opus`, Playwright + Chromium
  (`require('playwright')`), Lighthouse (`npx -y lighthouse`, `CHROME_PATH=/opt/pw-browsers/chromium`), Vercel CLI
  (`npx vercel ... --token placeholder`: o token real é injetado pela rede do ambiente; projeto já ligado em
  `.vercel/project.json`, que é gitignored — se faltar, ver passo de deploy). Em máquina nova: talvez seja preciso
  `codex login --device-auth` e login do `agy`.
- **Servidor local:** `npx astro preview --port 4100 --host 127.0.0.1` (o `astro preview` desta versão é um daemon
  único: `astro preview stop|status`). Para testar builds de worktrees use `python3 -m http.server <porta> -d dist`.

## 2. Ordem do trabalho
1. **Terminar a banca** (`qa/banca-2026-11-05`): ler `qa/banca/rodada-2/revisao.md`. Se APROVADA → rodada 3 (último
   ciclo permitido: 5 testadores GPT 6.1 Sol em worktrees, veredito, correção Sonnet, revisão Sonnet). Ao fim: remover
   worktrees, parar servidor, `qa/banca/RESUMO.md` (veredito final, correções por rodada com ID, pendências e porquê,
   melhorias, Lighthouse antes/depois) e push só da branch da banca. Prompts prontos em `qa/banca/prompts/`
   (`*-r2.md` como modelo para a rodada 3).
2. **Juntar a banca na principal:** merge de `qa/banca-2026-11-05` em `claude/festive-meitner-iw03tk`. Nada na main.
3. **Plano (Fable 5.1 em ultracode):** o Fable só cria e melhora o plano desta tarefa (seção 3), com base no código
   real. Salvar em `qa/tarefas/v11-plano.md`. **Seguir direto, sem esperar aprovação do Tony.**
4. **Execução (você orquestra):** Sonnet 5.5 constrói; **agentes de design = Opus 5.5** (usando as skills de
   design disponíveis); **Argon 4** ajuda na transição (assiste ao vídeo de referência e orienta/acaba, escrevendo
   pouco — é caro); **Codex GPT 6.1 Sol** faz a **revisão final** independente. Nunca dois agentes no mesmo arquivo
   ao mesmo tempo. Commit por fase. QA com Playwright (screenshots 1440×900 e 390×844) antes de cada fase dar como pronta.
5. **Publicar:** na Vercel (mesmo link `https://rov-ochre.vercel.app`) **só se** `npm run build` sem warning novo,
   `npx astro check` 0/0 e a verificação no navegador passarem. Senão, não publicar e anotar em
   `PROGRESS.md` → "Para o Tony amanhã". Deploy: `npx vercel build --prod --yes --token placeholder` e
   `npx vercel deploy --prebuilt --prod --yes --token placeholder` (org `team_FndoYB2aFZiBT6FmRmu5Tvrc`, projeto
   `prj_xhMxfOn8Aq8e5zM0SG34tuqLs7aG`).
6. **Avisar o Tony** ao terminar (notificação), com o resumo e o link.

## 3. O que construir (pedido do Tony + decisões)
1. **Transição loop ↔ vídeo do scroll** (`src/scripts/engine/desintegrar.ts`, `motor.ts`, `linha-do-tempo.ts`,
   `motion.ts → transitions`):
   - mais parecida com a do pear.no (ver `referencias/pear-transicao/`), com **mais impacto**;
   - **PRETA:** a imagem se desintegra em partículas/glitch dentro de uma escuridão, e a cena seguinte **nasce do
     preto** (o preto é o momento principal; contrasta com o site claro);
   - **mais lenta, constante e suave:** percurso de **~2 telas** de rolagem (hoje 70vh), progresso **linear**;
   - manter as regras já implementadas: o loop TRAVA quando a transição começa; o vídeo do scroll só anda quando a
     transição chega a 100%; o mesmo na chegada (o loop só volta a tocar depois de 100%); reversível.
   - desempenho: hoje a transição tem ~10× mais quadros lentos que o resto no celular com CPU 4× (headless); não piorar.
2. **Vídeos do scroll mais lentos e suaves, e com TEXTO por cima:**
   - hoje as zonas de viagem são só filme (sem texto) e as seções ficam "paradas" depois. Agora **o texto do site
     corre pela tela enquanto o vídeo do scroll passa** (as seções/conteúdo ficam sobre as zonas de viagem);
   - **velocidade pelo tamanho do texto:** cada trecho dura o tanto de texto que passa por cima dele, com **mínimo
     de ~4 telas por 8 s de vídeo**; o vídeo nunca congela com texto na tela (a página fica mais longa — ok);
   - o conteúdo que hoje está nas "cenas presas" sobre o loop L2 (rov-faz, como-funciona, soluções, por-que,
     pra-quem, contato) pode ir para esses trechos.
3. **Loop do pássaro se coçando (L2) aparece UMA VEZ só: em "O problema"** (onde ele pousa no fio). Tirar o L2 das
   outras seções (`motion.loopPorSecao`); as outras seções correm sobre os vídeos do scroll.
4. **S5–S9 ainda não existem:** nessas partes (como-funciona, soluções, por-que, pra-quem, contato) o texto passa
   sobre o **degradê animado provisório**. Não inventar imagens; quando o Tony colocar os vídeos, `npm run frames`
   troca sozinho.
5. **Design (agentes Opus 5.5, liberdade total, mantendo contraste AA e as cores/tipos da marca):**
   - refazer as caixas de texto ruins (prints em `referencias/pear-transicao/print-tony-caixas-*.webp`): véu escuro
     com sombra feia atrás do título, "CAP. 01 — O PROBLEMA" do menu lateral (chapter-nav) sobrepondo o título,
     tarja branca enorme no "Ninguém respondeu.", card do WhatsApp com espaço vazio;
   - pode tirar as caixas escuras atrás dos títulos, inclusive o **véu do hero** colocado pela banca (B1; ver M16) —
     mas o contraste AA do texto do hero precisa continuar passando (a banca mediu; ver `qa/banca/rodada-1/`);
   - a tarja `.destaque-laranja` pode virar um realce mais fino;
   - **melhorar a formatação geral do site** (hierarquia, espaçamentos, alinhamentos, ritmo entre seções).
6. Regras fixas do CLAUDE.md continuam: sem texto em vídeo, sem preço, sem números/depoimentos inventados, todo
   texto de `copy.ts`, `prefers-reduced-motion` sem filme, AA, foco visível, pt-BR.

## Banca (comando original do Tony, resumido)
Orquestrador não escreve código do site. Testadores = 5 GPT 6.1 Sol (`codex exec --yolo -m gpt-6.1-sol -c
model_reasoning_effort="high" -C <worktree> -o <abs>/qa/banca/rodada-N/<papel>.md - < <abs>/qa/banca/prompts/<papel>.md`),
papéis hacker, usuario-confuso, usuario-mais-velho, programador-senior, testador; só testam e relatam; formato
`SEVERIDADE | onde | o que acontece | como reproduzir | correção`. Chefe escreve `veredito.md` (só GRAVE/ALTO
bloqueiam; MÉDIO/BAIXO → `melhorias-sugeridas.md`). Correção: Sonnet 5.5 por grupo sem arquivo em comum, cada um
na sua worktree (`claude -p --model sonnet --dangerously-skip-permissions < prompt`), um commit por item com o ID.
Revisão: Sonnet novo que não corrigiu → `revisao.md`. Máx. 3 rodadas. Final: remover worktrees, parar servidor,
push só da branch da banca, `RESUMO.md`. Se o Codex não responder: parar e avisar; não trocar testadores por Sonnet.
