# v15 — três vídeos novos do Higgsfield no filme do site (tarefa de implementação)

Você é o agente de implementação desta tarefa. Trabalhe na branch `claude/festive-meitner-iw03tk` (worktree atual). Leia antes `CLAUDE.md`, `docs/MOTION.md`, `assets/videos/README.md`, `src/config/motion.ts` e as entradas mais recentes de `DECISIONS.md` (v14, 07/12). O Tony (dono) não está acordado: **não pare para perguntar**; escolha a opção mais coerente, registre em `DECISIONS.md` (data, decisão, motivo, como reverter) e siga.

## Os vídeos (já estão no repositório, em `assets/videos/novos/`; os originais nunca se apagam nem se sobrescrevem)

Todos 1080p, 24 fps, geradas e ampliadas pelo Tony no Higgsfield em 07/12/2026. Contact sheets e medidas estão em `assets/videos/README.md`.

| Arquivo | O que mostra | Duração |
| --- | --- | --- |
| `novos/L0b-loop-rov-bando-1080p.mp4` | **Loop.** Três andorinhas voando diante das letras 3D brancas "ROV", sobre o mar de nuvens. Nuvens passam da direita para a esquerda. O 1º e o último quadro são parecidos (SSIM 0,87), mas **não idênticos**: pode aparecer um salto no fechamento do loop. | 8,04 s, 193 quadros |
| `novos/S-mergulho-nuvens-1080p.mp4` | **Trecho.** O 1º quadro é o mesmo do loop (letras ROV + 3 andorinhas). A andorinha da frente mergulha, atravessa as nuvens (cena cinza de névoa no meio) e sai por baixo, sobre a floresta, em velocidade máxima até o último quadro (sem frear). | 10,04 s, 241 quadros |
| `novos/S-pouso-agencia-rov-1080p.mp4` | **Trecho.** O 1º quadro é o último do mergulho (emenda contínua, conferida visualmente). A andorinha rasa a copa das árvores e pousa no canto do telhado da loja "AGÊNCIA ROV" numa clareira da floresta (a câmera termina de frente para a loja). | 8,04 s, 193 quadros |

Já estão no site e **não devem ser refeitos**: o croqui → andorinha real com movimento de câmera (S5), o voo de lado sobre as nuvens (S5b) e o voo com o bando (S6, `novos/S6-voo-bando.mp4`: primeiro quadro com uma andorinha só, último com o bando atrás — é o vídeo "pássaro sozinho que termina em zoom out com outros pássaros", colocado na v14). Confirme que essa parte continua intacta.

## O que fazer

1. **Decidir o lugar de cada vídeo no filme.** A ordem pedida pelo Tony: depois do voo com o bando (S6 / "Soluções") vêm o loop das letras ROV, o mergulho pelas nuvens e o pouso na agência, nessa ordem de história (o mergulho nasce do 1º quadro do loop; o pouso nasce do último do mergulho). `docs/MOTION.md` prevê hoje S7 (Por que + Prova), S8 (Pra quem + Perguntas), S9 (CTA) como placeholders e o loop `LF` do rodapé "atrás do ROV gigante": o loop novo tem exatamente o "ROV" gigante, então avalie se ele é o `LF` (rodapé, o fim do filme) ou uma pausa depois de "Soluções", e como o mergulho e o pouso entram em S7/S8/S9. Escolha a combinação em que cada emenda seja visualmente contínua e nenhum texto fique na tela durante uma faixa de transição. **Registre a escolha e a alternativa descartada em `DECISIONS.md`.**
2. **Implementar sem mexer em mais nada do que o necessário:** `src/config/motion.ts` (ordem, recortes, `vhPorSegundo`, `semEmenda`, temas, loops), os arquivos de vídeo usados pelo pipeline (`npm run frames` lê `assets/videos/<id>.mp4`; vídeo novo entra como cópia com o nome do trecho, o original em `novos/` fica intacto), seções afetadas (`src/components/sections/`), `src/lib/filme.ts` e o motor (`src/scripts/engine/`) se for preciso um loop novo (`LoopId` hoje só aceita `L0`, `L3`, `LF`). Só você mexe no motor; ninguém edita os mesmos arquivos ao mesmo tempo.
3. **Loop sem salto:** o loop novo não fecha perfeitamente. Se o motor tocar com `<video loop>`, trate o fechamento (por exemplo um crossfade curto do fim para o começo preparado com ffmpeg, guardando o original) e confirme que não há salto visível.
4. **Cor e contraste:** meça o céu/nuvens sob o header e sob o texto em cada trecho novo (o método usado na v14 foi amostrar o topo do quadro e calcular o contraste de `--ink` e de branco; AA exige 4,5:1) e ajuste `theme`/`temaAte`. O mergulho passa por névoa cinza e termina na floresta escura; o pouso é mais escuro embaixo.
5. **Não inventar conteúdo:** nada de texto dentro de vídeo além do que já está no vídeo (a placa "AGÊNCIA ROV" é cenário do vídeo, como a placa da loja no S1). Seções com texto continuam usando `src/content/copy.ts` e `src/config/site.ts`.
6. **Atualizar a documentação e os testes:** `assets/videos/README.md` (tabela "Ordem do filme"), `docs/MOTION.md` (diagrama e tabela), `scripts/test-pipeline.mjs` (contagem de quadros), `qa/tests/v12-fluxo.mjs` e `qa/tests/v13-conteudo-continuo.mjs` onde dependerem da ordem, `PROGRESS.md` e `DECISIONS.md`.

## Verificação obrigatória (cole os resultados no relatório final)

- `npm run frames`, `npm run check` (0 erros), `npm run build`, `npm run test:pipeline`.
- Servir o build (`npm run preview`, porta 4329) e rodar `BASE_URL=http://127.0.0.1:4329 QA_OUT=<pasta> node qa/tests/v13-conteudo-continuo.mjs` e `node qa/tests/v12-fluxo.mjs`, em desktop 1440×900, mobile 390×844 e 360×780, e prefers-reduced-motion.
- Capturas de tela de cada emenda (quadro antes e depois do ponto de junção) e **olhe as imagens**. Salve-as em `qa/screenshots/v15-videos-higgsfield/` em WebP.
- Medidas de desempenho no celular: conferir o tamanho total dos novos quadros (`public/frames/`) e o orçamento do README (~12 MB por trecho no celular); se estourar, ajuste `fps`/`webp` do trecho.

## Entrega

Commit em português, mensagem clara, ao fim de cada etapa, e `git push -u origin claude/festive-meitner-iw03tk` (nunca `--force`, nunca reescrever histórico, nunca apagar arquivos de `assets/`). Termine com um relatório curto: onde cada vídeo entrou, o que foi decidido e por quê, o que ficou pendente, o resultado de cada comando acima e como reverter.
