Revisão concluída com um achado novo na navegação por âncora no celular.  
Contagem: **GRAVE 0 · ALTO 0 · MÉDIO 1 · BAIXO 0**.  
B1 e B3 passaram; B2 passou nas âncoras do menu, mas tem a lacuna abaixo. Worktree intacta.

MÉDIO | [cenas.ts:282](/home/user/banca-programador-senior/src/scripts/effects/cenas.ts:282) e [motor.ts:738](/home/user/banca-programador-senior/src/scripts/engine/motor.ts:738), 390×844 | O tratamento de âncoras ignora `.cena--mobile-topo`: `/#problema` abre com a conversa e “Ninguém respondeu.” invisíveis; `/#a-rov` esconde a apresentação e as perguntas do cliente, deixando respostas sem contexto | Abrir essas URLs e aguardar 3,5 s; os elementos permanecem com `opacity:0`. Mais 777–1.030 px de rolagem revelam tudo. Evidências: [Problema](/tmp/banca-programador-senior/rodada-2/extra-390-problema.png), [A ROV](/tmp/banca-programador-senior/rodada-2/extra-390-a-rov.png), [medições](/tmp/banca-programador-senior/rodada-2/confirm.json) | Incluir o percurso mobile nas duas funções e pousar no fim do sticky, com a revelação concluída.

Classifiquei como MÉDIO porque continuar rolando recupera o conteúdo, sem impedir contato. Os itens conhecidos M1–M17/L1–L7 não foram recontados.

- **B1:** nada encontrado nos elementos corrigidos. No loop, os menores contrastes medidos foram 6,50:1 no subtítulo, 4,51:1 no destaque grande e 12,97:1 no botão secundário. Movimento reduzido também passou.
- **B3:** nada encontrado. Testei a troca após y=1300, 6000 e 12000 nas duas larguras: hero visível e nenhum texto auditado escondido.
- **Console:** nada encontrado durante rolagem integral, ida e volta, em 1440×900 e 390×844: zero erros, avisos ou `pageerror`.
- **Tipos:** `npx --no-install astro check --noSync` verificou 61 arquivos: zero erros, warnings e hints.
- **Recursos:** nenhum vazamento novo comprovado. Após desativar movimento, foram fechados todos os bitmaps instrumentados: 79/79 desktop e 80/80 mobile; vídeos pausados. Após estabilização, houve zero desenhos em 1,8 s parado.
- **Manutenção:** 64 arquivos e 8.122 linhas em `src/`. Maiores: motor, 823; desintegração, 419; cenas, 310; frames, 307. Não encontrei `any` explícito, supressões TypeScript ou problema adicional relevante de nomes e duplicação.

Por quadro, o motor atualiza Lenis e suaviza a posição; desenha somente quando marcado como sujo. O desenho administra cache/vídeos, compõe o fundo e publica tema/cues. Desktop pode misturar dois frames; a desintegração reutiliza buffers reduzidos. O [relatório completo](/tmp/banca-programador-senior/rodada-2/relatorio.md) detalha custos e limitações das medições headless.

| Bundle | Arquivos | Bytes | Gzip |
|---|---:|---:|---:|
| JS | 18 | 239.660 | 92.487 |
| CSS | 3 | 56.283 | 10.623 |

Os tamanhos de **cada JS/CSS**, com nome e gzip, estão no [CSV](/tmp/banca-programador-senior/rodada-2/bundles.csv) e no relatório completo. O servidor continuou respondendo HTTP 200.