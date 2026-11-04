# v10 — Transição loop ↔ filme no estilo "desintegração" (referência: gravação do Tony)

Fluxo pedido pelo Tony: **Gemini 4 Argon faz o grosso** (núcleo do efeito + regras de tempo) e escreve as
instruções para o GPT → **Codex GPT 6.1 Sol (xhigh)** melhora e corrige → orquestrador verifica (build + Playwright)
→ **Argon volta para finalizar** (ajustes curtos) → orquestrador verifica, commit e deploy.
O Argon é caro: deve escrever pouco código (o núcleo) e instruções objetivas; o volume fica com o GPT.

## Referência
- Vídeo: `referencia-pear.mp4` (gravação de tela do pear.no, 6,5 s, 1912×916). A transição acontece entre ~1,6 s e
  ~3,6 s. Folha de quadros: `quadros-1.6s-a-3.6s.jpg` (recorte da metade direita, 6 quadros/s).
- O que se vê, em ordem: (1) a imagem do loop vira uma trama de pontos/pixels pontilhada, com borrão/arrasto
  horizontal; (2) um clarão branco com névoa e raios saindo de um ponto toma parte da tela; (3) faixas horizontais
  deslocadas (glitch de linhas) e franja de cor RGB; (4) a imagem nova se recompõe nítida.
- **Inspiração de conceito apenas. Não copiar código, imagem ou texto do pear.no.** O efeito é nosso, em canvas 2D.

## Regras de tempo (pedido explícito do Tony — obrigatório)
1. **O loop TRAVA** (vídeo pausado no quadro em que estava) no instante em que a transição começa. A transição usa
   esse quadro congelado como imagem de origem.
2. **O filme controlado pelo scroll só começa a andar quando a transição chega a 100%.** Durante a transição o
   destino é o quadro 0 do trecho (fixo). Depois dela, o progresso do trecho vai de 0 a 1 normalmente.
3. Tudo ligado ao scroll e reversível: rolar para cima desfaz a transição; voltando a 0, o loop volta a tocar.
4. Simétrico na chegada (filme → seção com loop): o filme chega ao último quadro, então a transição leva desse
   quadro (fixo) ao loop (pausado no 1º quadro); o loop só volta a tocar quando a transição chega a 100%.
5. A transição tem **percurso próprio de scroll** (não rouba do filme): a zona ganha uma faixa extra
   (ex.: `motion.transitions.percursoVh`, sugestão ~70vh) no começo e/ou no fim quando há loop do lado
   correspondente. A velocidade do filme (`travelVhPerSecond`) não muda.

## Onde está hoje
- `src/scripts/engine/pintor.ts` → `dissolver()` (máscara de pontos de meio-tom) — efeito atual, a ser substituído.
- `src/scripts/engine/motor.ts` → `dissolverLoops()`, `loopsDaViagem()`, `loopsNecessarios()`, `gerirLoops*` (quem
  toca/pausa os `<video>`), `fonteDoLoop()`; `motion.transitions` em `src/config/motion.ts` (`modo: 'rolagem'`,
  `bandaDissolucao: 0.22`, que hoje SOBREPÕE o filme — é isso que muda).
- `src/scripts/engine/linha-do-tempo.ts` → `estado()` / `naZona()` (progresso por zona); `src/lib/filme.ts` →
  `zonasDeViagem()` (altura das zonas em vh).
- Hero: a 1ª zona (S1,S1b,S2) fica dentro de `.prende` (hero preso); `src/scripts/effects/hero-preso.ts` apaga o
  texto do hero na fração do S1 — com a faixa de transição na frente, o texto deve sumir DURANTE a transição.
- Seções com loop (L0 no hero; L2 em problema, rov-faz, como-funciona, solucoes, por-que, pra-quem, contato via
  `motion.loopPorSecao`): todas usam a mesma transição.

## Restrições
- Canvas 2D (WebGL só se indispensável). Custo por quadro baixo: alvo < 4 ms no desktop; no celular, versão leve
  (menos camadas) — o canvas de máscara já usa px CSS, siga isso. Nada de alocar por quadro.
- `prefers-reduced-motion`: nada disso roda (caminho atual, sem motor). Não mexer.
- Comentários em português do Brasil. Sem texto no canvas. Não rodar `npm run frames`. Sem commit/push.
- Arquivos permitidos: `src/scripts/engine/pintor.ts`, `src/scripts/engine/motor.ts`,
  `src/scripts/engine/linha-do-tempo.ts`, `src/scripts/engine/types.ts`, novo `src/scripts/engine/desintegrar.ts`
  (ou nome equivalente), `src/config/motion.ts` (objeto `transitions`), `src/lib/filme.ts`,
  `src/scripts/effects/hero-preso.ts`, `docs/MOTION.md`, `DECISIONS.md`, e as instruções em
  `qa/tarefas/v10-instrucoes-gpt.md`.
