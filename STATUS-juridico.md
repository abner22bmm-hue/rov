# STATUS — agente JURÍDICO

Branch `agente/juridico`, worktree `.worktrees/juridico`, base `ba4085f`.

## Feito
- [x] Leitura de `common.md`, `juridico.md`, `PLANO.md`, `rov.config.json`, stubs.
- [x] Leitura do método: `_ref/lgpd-skills` (privacy-policy, dpa, ropa, data-mapping, legal-basis, dpo-encarregado, incident-response, international-transfer, retention-erasure, dsar, vendor-audit, normative-reference) e `_ref/knowledge-work-plugins/legal` (review-contract).
- [x] Fontes oficiais baixadas e conferidas (planalto: LGPD, Marco Civil, CDC, CC, CPC, CTN, ECA Digital, Lei 15.352/2026; DOU: Res. CD/ANPD 2/2022, 15/2024, 18/2024, 19/2024; lista de atos da ANPD; Meta; Anthropic; OpenAI).
- [x] Renderizador do site lido (só leitura, `.worktrees/site/src/lib/legal.ts`): token desconhecido `{{x}}` quebra o build, inclusive dentro de comentário HTML.

## Em andamento / a fazer
- [ ] juridico/PREMISSAS.md, FONTES.md
- [ ] juridico/mapeamento-de-dados.md, bases-legais.md, ropa.md, encarregado.md
- [ ] juridico/anexo-protecao-de-dados-dpa.md, runbook-incidente.md
- [ ] juridico/contrato-modelo-prestacao-servicos.md
- [ ] content/legal/*.md (5)
- [ ] juridico/README.md
- [ ] Verificação: tokens válidos, sem valores em moeda, primeira linha, consistência, `git diff --name-only ba4085f..HEAD`

## Decisões
Ver `juridico/PREMISSAS.md`.
