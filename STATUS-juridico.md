# STATUS — agente JURÍDICO

Branch `agente/juridico`, worktree `.worktrees/juridico`, base `ba4085f`. Data: 24/10/2026.

## Concluído
- [x] Leitura de `common.md`, `juridico.md`, `PLANO.md`, `rov.config.json`, stubs.
- [x] Método lido (somente leitura): `_ref/lgpd-skills` e `_ref/knowledge-work-plugins/legal`. Nenhum script executado. LeXML-mcp: não encontrado (registrado).
- [x] Fontes oficiais baixadas e conferidas (Planalto: LGPD, Lei 15.352/2026, Marco Civil, CDC, CC, CPC, CTN, ECA Digital; DOU: Res. CD/ANPD 2/2022, 15/2024, 18/2024, 19/2024; lista de atos da ANPD; Meta; Anthropic; OpenAI). Ver `juridico/FONTES.md`.
- [x] `juridico/`: PREMISSAS, FONTES, mapeamento-de-dados, bases-legais, ropa, encarregado, anexo-protecao-de-dados-dpa, runbook-incidente, contrato-modelo-prestacao-servicos, README.
- [x] `content/legal/`: politica-de-privacidade, termos-de-uso, politica-de-cookies, exclusao-de-dados, uso-aceitavel.

## Verificação executada
- Primeira linha de todos os arquivos `juridico/*.md` = `> RASCUNHO, revisar com advogado` (10/10).
- Frontmatter dos 5 arquivos do site com `title`, `description`, `updated: 2026-10-24`, `order` 1 a 5; primeira linha do corpo = `<!-- RASCUNHO, revisar com advogado -->`.
- Tokens nos arquivos do site: só os 10 autorizados; nenhum token em `juridico/` (exceto menção textual no README).
- Sem `R$` nos arquivos do site; em `juridico/` só `R$ [valor]`. Sem "em elaboração". Sem H1 nos arquivos do site.
- Renderização simulada com a mesma lógica de `src/lib/legal.ts` da branch SITE (marked + yaml do node_modules do SITE, script no scratchpad): 0 problemas; nenhuma âncora ou link `/legal/<slug>/` quebrado; nenhuma marca `revisar com advogado` visível fora de comentário; nº de h2 renderizados = nº de `## ` no fonte.
- Prazos conferidos entre documentos (6 meses, 12 meses, 5 anos, 15 dias, 2 dias úteis, 24 horas, 3 dias úteis, 30/30/90 dias).

## Pendências que dependem de terceiros
- Domínio e e-mail não registrados (canal de privacidade por e-mail não funciona até lá).
- Fornecedores de nuvem, hospedagem/CDN, e-mail e assinatura a definir.
- Nome do encarregado (exige chave nova em `rov.config.json` ou texto direto).
- Revisão do advogado (lista priorizada em `juridico/README.md`).

## Decisões
Ver `juridico/PREMISSAS.md`.
