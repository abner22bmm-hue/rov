# Registro de despachos

| Volta | Tarefa | Modelo | Resultado |
| --- | --- | --- | --- |
| 01 | `src/content/copy.ts` com todo o texto da SPEC | GPT 6.1 Terra (Codex) | feito; 149 linhas |
| 01 | Revisão do `copy.ts` contra a SPEC | Sonnet 5.5 | sem grave/alto; 4 baixos (2 aplicados: seta no "Chamar no WhatsApp →", tipos readonly) |
| 01 | `scripts/qa.mjs` (screenshots + rolagem + erros) | Sonnet 5.5 | feito; teste com servidor estático ok |
| 01 | Revisão do `scripts/qa.mjs` | GPT 6.1 Sol (Codex, só leitura) | 2 altos (processo órfão, prontidão falsa) + 4 médios → devolvido ao Sonnet |
| 02 | Item 02 · componentes de UI base | Sonnet 5.5 | feito; revisão do Sol: 2 altos (contraste da pílula e do destaque) + 2 médios → corrigidos pelo Sonnet |
| 02 | Item 10 · /privacidade + SEO (OG, JSON-LD, robots) | GPT 6.1 Terra (Codex) | feito; revisão do Sonnet: sem grave/alto; médios aplicados pelo Opus (canônica com barra, comentários fora do HTML) |
| 02 | Item 14 · pipeline `extract-frames.mjs` | Sonnet 5.5 | feito (197 s a frio, 11 s inalterado); revisão do Sol: 1 alto (cache aceita saída parcial) + 3 médios → devolvido ao Sonnet |
| 02 | Motor de scroll (itens 12–13) | Opus | escrito; revisão do Sol em andamento |
| 02 | Correções do pipeline (1 alto + 3 médios + 1 baixo) | Sonnet 5.5 | feito; `--only S2 --force` e reexecução "inalterado" ok |
| 02 | Revisão do motor (itens 12–13) | GPT 6.1 Sol (Codex, só leitura) | 3 altos + 4 médios + 1 baixo → corrigidos pelo Opus (o alto "transição dos loops" é o item 24); Opus achou e corrigiu também o uso de memória (quadros decodificados) |
| 03 | Item 03 · Header + Rodapé | Sonnet 5.5 | feito; revisão do Sol: 1 alto (contraste sem véu) + 2 médios → corrigidos pelo Sonnet |
| 03 | Itens 04–05 · Hero, Problema, RovFaz, Módulos, ConversaWhatsApp | Sonnet 5.5 | feito; revisão do Sol: 1 alto (fundo estático — resolvido pelo Opus no `Secao`) + 3 médios → corrigidos pelo Sonnet |
| 03 | Itens 06–07 · Como funciona, Soluções, Por que, Prova | Sonnet 5.5 | feito; revisão do Sol: 1 alto (contraste do selo) + 2 médios → aplicados pelo Opus (1 linha cada) |
| 03 | Itens 08–09 · Pra quem, Perguntas, Contato, Formulário | GPT 6.1 Terra (Codex) | 1ª tentativa travou esperando stdin (relançado com `< /dev/null`); feito; QA feito pelo Opus (o sandbox do Codex não abre porta nem Chromium); revisão do Sonnet em andamento |
| 04 | Item 15 · máscara das andorinhas (rembg, separação por "peeling") + teste de ponta a ponta do pipeline | Sonnet 5.5 | feito; teste ok (35 s) |
| 04 | Item 23 · entradas GSAP por linha/`data-entra` + cues + botão magnético | Sonnet 5.5 | feito; revisão do Sol: 2 altos (cues perdidos, movimento reduzido ao vivo) → devolvido ao Sonnet |
| 04 | Item 17 · anéis de sinal + rastro laranja | GPT 6.1 Terra | feito; revisão do Sonnet em andamento |
| 04 | Item 18 · nuvens de meio-tom | GPT 6.1 Sol | feito (0,2 ms/quadro de cálculo); revisão do Sonnet em andamento |
| 04 | Item 19 · grade com estrelas + navegação de capítulos | GPT 6.1 Terra | feito; revisão do Sonnet em andamento |
| 04 | Item 20 · palavra manuscrita + croqui da andorinha | GPT 6.1 Sol | feito; revisão do Sonnet em andamento |
| 04 | Item 21 · parallax do FAQ + formulário-constelação | GPT 6.1 Sol | feito; revisão do Sonnet em andamento |
| 04 | Item 16 · efeito 0 (ROV em camadas), registro dos efeitos, seção de módulos fixada no S4 | Opus | feito; revisão do Sol: 2 médios corrigidos |
| 04 | Correção das entradas (cues perdidos, movimento reduzido ao vivo) | Sonnet 5.5 | feito; testado (âncora, restauração de scroll, cues em ordem) |
| 04 | Revisão dos efeitos 1–5 (Codex) | Sonnet 5.5 | 1 alto (área de clique da navegação) + 3 médios → corrigidos pelo Opus (CSS/1 linha); rastro do S1 vai para a próxima volta |
| 04 | Revisão dos efeitos 6–9 (Codex) | Sonnet 5.5 | sem grave/alto; médios aplicados pelo Opus (etapas acendendo, pontuação colada ao destaque) |
| 04 | Revisão do item 26 (Sonnet) | GPT 6.1 Sol (Codex, só leitura) | 2 altos (sem JS, espera sem limite) + 3 médios → corrigidos pelo Sonnet e testados |
| 05 | Rastro laranja com a trajetória medida da andorinha guia (rembg em 25 quadros do S1) | Sonnet 5.5 | feito; rastro preso à cabeça da andorinha, mas curto (a câmera acompanha a andorinha); revisão do Sol em andamento |
| 05 | Item 22 · medição do desempenho da rolagem; desfoque mais leve; foco dos loops alinhado (vídeo, pôster, máscara, anéis); --tint animável | Opus | desenho do motor 0,27 ms; quadros > 17 ms 361 → 174 com o desfoque mais leve |
| 05 | Item 27 · acessibilidade, mobile, carregamento, Lighthouse | Sonnet 5.5 | feito; Lighthouse 100 (mobile e desktop), axe 0 violações; revisão do Sol: sem grave/alto, 2 médios aplicados pelo Opus |
| 05 | Revisão do rastro e das mudanças do Opus | GPT 6.1 Sol (Codex, só leitura) | sem grave/alto; 3 médios + 1 baixo aplicados pelo Opus |
| 06 | Revisão independente contra o MOTION | GPT 6.1 Sol → **limite de uso do Codex**; refeita por Sonnet 5.5 (contexto novo) | sem grave; 1 alto (primeira carga 5,42 MB no desktop) + 8 médios → `qa/revisao-28/motion.md` |
| 06 | Revisão independente contra a BRAND | Sonnet 5.5 (contexto novo) | sem grave; 4 altos (ROV × título no hero, manchas no header, laranja demais, azul chapado do cap. 3 em diante) → `qa/revisao-28/brand.md` |
| 06 | Motor: quadros em dois níveis, fundo de reserva só no hero, céu e nuvens do placeholder, rodapé sem corte | Opus | primeira carga desktop 5,42 → 1,39 MB; mobile 1,31 → 0,55 MB |
| 06 | Divisores de meio-tom nas bordas de 4 seções (efeito 3) | Sonnet 5.5 (worktree) | feito; 0,09 ms/quadro por divisor |
| 06 | Correções da revisão BRAND (hero sem sobreposição, header sem manchas, laranja, rodapé) + 2ª rodada (contraste do hero sobre as nuvens, header mais leve) | Sonnet 5.5 (worktree) | feito; hero 5,3–9,4:1 (era 1,3–3,1), header 5,5–6,7:1 |
| 06 | Revisão cruzada do motor e dos divisores | Sonnet 5.5 (contexto novo, no lugar do GPT 6.1 Sol) | sem grave/alto; 2 médios (contraste no céu placeholder, rolagem rápida) + 2 baixos → corrigidos pelo Opus |
| 07 | Banca rodada 1 · Hacker | GPT 6.1 Sol → **limite de uso do Codex**; Sonnet 5.5 (contexto novo) | concluído (ver qa/banca/rodada-1/) |
| 07 | Banca rodada 1 · Usuário confuso | Sonnet 5.5 | concluído (ver qa/banca/rodada-1/) |
| 07 | Banca rodada 1 · Usuário mais velho | Sonnet 5.5 | concluído (ver qa/banca/rodada-1/) |
| 07 | Banca rodada 1 · Programador sênior | GPT 6.1 Sol → **limite de uso do Codex**; Sonnet 5.5 (contexto novo) | concluído (ver qa/banca/rodada-1/) |
| 07 | Banca R1 · Chefe (veredito) | Sonnet 5.5 (contexto novo) | **REPROVADO**: 4 altos de acessibilidade (B1 hero ao rolar, B2 Módulos/Problema, B3 movimento reduzido, B4 teclado) |
| 07 | Banca R1 · correções de contraste base (véu, vidro, tema do hero, página parada), ?v= nas mídias, config morta | Opus | feito; varredura de contraste 78 → 14 → 0 |
| 07 | Banca R1 · componentes (marca-texto nos 2 temas, CTA dos Módulos, FAQ, croqui, hero claro, celular deitado, menu, clique duplo) | Sonnet 5.5 (worktree) | feito; varredura normal 0 e reduzida 0 abaixo de AA |
| 07 | Banca R1 · teclado (B4) | Sonnet 5.5 (worktree) | feito; Tab passa por FAQ e formulário, envio só com teclado |
| 07 | Banca rodada 2 · Hacker, Usuário confuso, Usuário mais velho, Programador sênior (este também revisa o código das correções da R1) | Sonnet 5.5 (contexto novo; Codex no limite até 10h26) | concluído; 3 retomados depois do limite de 5 h do Claude (09h30) |
| 07 | Banca rodada 2 · Chefe (veredito) | Sonnet 5.5 (contexto novo) | **APROVADO**; B1–B4 resolvidos; 1 médio recomendado (M1, âncora × focusin) |
| 07 | M1: focusin só rola para foco de teclado; trava do hero volta depois de âncora interrompida | Opus | feito; critérios (a)–(e) do Chefe testados; revisão do Sonnet: sem grave/alto/médio, 1 baixo aplicado (Safari < 15.4) |
| 08 | Item 30 · avaliação final independente (só mede e recomenda) | Fable 5.1 | feito: `qa/avaliacao-fable/RELATORIO.md`; 15 melhorias (4 de desempenho, nenhuma de impacto alto) |
| 08 | LCP do celular: imports dos efeitos antecipados em paralelo + preload da Cormorant 300 | GPT 6.1 Sol (Codex) | feito; revisado pelo Opus; LCP 3.503 → 3.329 ms, Performance 90 → 92 |
| v2 | Vídeos editados: análise dos cortes e cues | Gemini 4 Argon (Antigravity, só leitura) | feito |
| v2 | Vídeos editados: cortes, pipeline, cues, trilha | GPT 6.1 Sol (Codex) | feito; integrado e verificado pelo Opus |
| pear | Troca loop ↔ filme pela rolagem (dissolução em meio-tom) | Opus (motor) | feito; revisão do GPT 6.1 Sol: 1 alto + 2 médios corrigidos |
