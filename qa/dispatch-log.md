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
