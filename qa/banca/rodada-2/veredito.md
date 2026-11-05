# Banca — rodada 2 · veredito do chefe

**Veredito: REPROVADO** — 1 item ALTO bloqueia (B4). Nenhum GRAVE.

Relatórios (só achados novos; M1–M17/L1–L7 não recontados): `hacker.md` (0 · 0 · 0 · 0), `usuario-confuso.md`
(0 · 0 · 1 · 0), `usuario-mais-velho.md` (0 · 1 · 1 · 1), `programador-senior.md` (0 · 0 · 1 · 0), `testador.md`
(0 · 0 · 1 · 0).
Regressão das correções da rodada 1: **B1 segura** (menor contraste amostrado 4,51:1 no "primeiro.", texto grande;
6,49:1 no subtítulo; 12,97:1 no botão secundário), **B3 segura** (9/9), **B2 incompleto** (16/21 — ver B4).
Lighthouse (13.6.0, build local): mobile **89** / 100 / 100 / 100 (LCP 3,32 s, TBT 200 ms, CLS 0); desktop **99** /
100 / 100 / 100. `npm audit`: 0 vulnerabilidades. Console: 0 erros.

## Correções obrigatórias

### B4 · ALTO · Âncora direta ainda esconde conteúdo (continuação de B2)
- **Quem viu:** usuário mais velho (ALTO), programador sênior (MÉDIO), testador (MÉDIO).
- **Onde:** `src/scripts/effects/cenas.ts:282` (`pousarNaAncora` só considera `.cena--ativa`) e
  `src/scripts/engine/motor.ts:738` (`irPara`).
  1. Celular (390 e 768 px): `/#problema` e `/#a-rov` usam `.cena--mobile-topo` (topo preso no celular) e a âncora
     pousa no início do percurso: "Ninguém respondeu.", "Em segundos." e mensagens do cliente ficam `opacity: 0`.
  2. Desktop 1440 px: `/#pra-quem` pousa em y=41304, mas o fim da cena fica em ≈42720 depois que o layout termina de
     se reconstruir (a posição foi calculada antes da medida final).
- **Correção:** tratar também `.cena--mobile-topo` (pousar no fim do percurso preso do bloco de topo, com a revelação
  concluída) e reaplicar o pouso da âncora depois da última reconstrução de layout (alturas finais das cenas e
  zonas), sem laço e sem salto visível.
- **Desempate:** dois testadores marcaram MÉDIO ("rolar mais revela"). Vale ALTO por coerência com B2 (mesmo
  defeito, mesma severidade na rodada 1, também com contorno por rolagem): quem chega por um link compartilhado vê a
  seção sem o título-chave e com respostas sem contexto.

## Novos MÉDIO/BAIXO (para `melhorias-sugeridas.md`)
- M18 · Clique duplo/triplo no envio abre o WhatsApp, limpa o formulário e depois mostra 3 erros (parece falha)
  (`formulario.ts:229`). (usuário confuso)
- M19 · Header no celular com CSS `zoom: 2`: o botão do menu sai da tela (documento com 458 px). Em 720×450 passa.
  (usuário mais velho)
- L8 · Link "Política de privacidade" do formulário com alvo de 179×21 px. (usuário mais velho)

## Grupo de correção
- **ancora-mobile** → B4. Arquivos: `src/scripts/effects/cenas.ts`, `src/scripts/engine/motor.ts` (só o necessário).

## Testes trazidos para a branch
`qa/tests/regressao-rodada2.mjs` (novo: regressão de B1/B2/B3 em 390/768/1440) e `run.mjs`/`README.md` atualizados.
