# v12: fila de pedidos do Tony (05/11/2026)

Registro durável do que está combinado e ainda não foi implementado. Ordem = ordem de execução.
O orquestrador atualiza este arquivo quando cada item entra ou sai.

## 1. Em andamento: montagem do fluxo no scroll (agente do motor, fase 3)

1. Hero (L0) → líquida azul-marinho → S1 (viagem).
2. "O problema" sobre a loja (fim do S1) → líquida `fechar-branco` → branco.
3. Título de "A ROV responde" sobre o branco → L3 (mesa) sai do branco.
4. Resto de "A ROV responde" + "Módulos" sobre o L3 → líquida `papel` → quadro 0 do S5.
5. "Como funciona" (croqui com anotações) → S5 pelo scroll → "Reativação" sobre o último quadro.
6. Fora do fluxo: L2, S3 e S4 (arquivos guardados).
7. Último passo da fase: trocar o S1 por `2 (3) editado1.mp4` (melhor qualidade, 838 quadros, sem quadros pretos).

## 2. Compressão WebP (Haiku, fase 2; medição feita, relatório no scratchpad da sessão)

- Corrigir a dupla compressão de `fundirEmenda` (misturar a partir do PNG e codificar uma vez só). Melhora a fidelidade, peso ≈ igual.
- Keyframes e posters: sharp `effort: 6, smartSubsample: true` (−1,3% a −1,9%, sem perda).
- **Aguarda o Tony:** corrigir o desvio de cor do pipeline (`-pix_fmt bgra` em `gerarSequencia`). Fica mais fiel ao vídeo, com +1,5% de peso.
- Conclusão da medição: a codificação já está perto do ótimo; o peso vem dos 60 fps do S1.

## 3. FEITO (06/11): Soluções: "Voe mais alto" (pedido depois de tudo acima)

Implementado: S5 (0–160) e S6 (160–432) dividem `assets/videos/S5.mp4` por `recorte` em `motion.ts`; Reativação sobre o quadro 160 e Soluções (topo alinhado ao topo da tela) sobre o 432. Ver DECISIONS (06/11) e `docs/MOTION.md`.

- **Vídeo:** `assets/videos/novos/S5-estendido-1105_1.mp4` (1920×1080, **30 fps**, 14,43 s, 433 quadros) **substitui o S5 atual**. É o mesmo croqui → andorinha real, com uma extensão: a andorinha sai voando, atravessa as nuvens e chega a um bando acima delas com o letreiro "VOE MAIS ALTO".
- **Ponto de corte:** o quadro **160** (5,33 s) é igual ao último quadro do S5 atual (SSIM 0,953; `referencias/solucoes-v12/S5-estendido-quadro160-reativacao.png`).
  - Quadros 0–160: "Como funciona" (quadro 0 parado durante o croqui) → "Reativação" (quadro 160 parado).
  - Quadros 160–432: a andorinha sobe → **"Soluções" sobre o quadro 432** (`referencias/solucoes-v12/S5-estendido-quadro-final.png`).
  - Sugestão: dividir por configuração (recorte de quadros no `chapters`, ex.: S5 = 0–160 e S6 = 160–432, `section: 'solucoes'`), sem cortar o arquivo original.
- **Inspiração do visual:** `referencias/solucoes-v12/inspiracao-voe-mais-alto.webp`. Rótulo vertical "CAP. 05 — SOLUÇÕES" e três cards de vidro claro (Linha 1 Site, Linha 2 Site + Agente, Linha 3 Agente) com botão redondo laranja de seta, sobre as nuvens, abaixo do letreiro.
- **Textos:** os do site (`copy.solucoes`), não os da imagem. Sem preço (regra 4): a nota "Os valores são definidos no diagnóstico…" continua. O selo "Mais completo" da Linha 2 continua.
- **Atenção à regra 2 (texto no vídeo):** o letreiro "VOE MAIS ALTO" vem **dentro do vídeo**. Como no "ROV" do hero, o Tony fez isso de propósito. Pôr o mesmo texto em HTML acessível (ex.: H2 `sr-only`, ou o título da seção) para SEO e leitor de tela, e registrar a exceção no DECISIONS.
- Header sobre céu azul: tema escuro (links brancos).

## Decisões do Tony (respondidas em 05/11, todas "sim")

- "Como funciona": incluir a frase "Do diagnóstico ao aceite, cada agente é construído e testado com você." abaixo de "medida." → em andamento (agente de Soluções).
- "Reativação": suavizar o véu escuro atrás do texto, respeitando o mínimo AA → em andamento (agente de Soluções).
- WebP: aplicar a correção de cor (+1,5% de peso) → em andamento (Haiku, fase 2).

## Situação em 05/11, ~23h50

- Item 1 (fluxo no scroll): **feito e publicado**, exceto a troca do S1 pela versão `editado1`, que fica para o próximo agente do motor (o container reiniciou antes).
- Próximo agente do motor, depois do Haiku: (a) troca do S1; (b) S5 estendido dividido em S5 (0–160) e S6 (160–432) com Soluções sobre o último quadro.

## Situação em 06/11

- Itens 1 a 3 feitos. Troca do S1 (`editado1`) e S5 estendido dividido em S5/S6 prontos; seções novas (Soluções, frase do croqui, véu da Reativação) já juntadas.
