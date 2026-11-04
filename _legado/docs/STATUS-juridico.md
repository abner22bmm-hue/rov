# STATUS — agente JURÍDICO

Branch `agente/juridico`, worktree `.worktrees/juridico`, base `ba4085f`. Data: 24/10/2026.

## Concluído
- [x] Leitura de `common.md`, `juridico.md`, `PLANO.md`, `rov.config.json`, stubs.
- [x] Método lido (somente leitura): `_ref/lgpd-skills` e `_ref/knowledge-work-plugins/legal`. Nenhum script executado. LeXML-mcp: não encontrado (registrado).
- [x] Fontes oficiais baixadas e conferidas (Planalto: LGPD, Lei 15.352/2026, Marco Civil, CDC, CC, CPC, CTN, ECA Digital; DOU: Res. CD/ANPD 2/2022, 15/2024, 18/2024, 19/2024; lista de atos da ANPD; Meta; Anthropic; OpenAI). Ver `juridico/FONTES.md`.
- [x] `juridico/`: PREMISSAS, FONTES, mapeamento-de-dados, bases-legais, ropa, encarregado, anexo-protecao-de-dados-dpa, runbook-incidente, contrato-modelo-prestacao-servicos, README; rodada 1: termo-diagnostico-confidencialidade, notas-revisao-politicas-site.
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

## Rodada de correções 1 (24/10/2026, base `main` c26975e)

Entrada: `REVISAO.md` + decisões D1 a D7 de `fix-round1.md` (D8 e D9 são do SITE). Achados do SITE não tocados: M3, M5, B1 a B4, B6, B10, B11, B12 e a parte do site de A1, A2, A3, A4, M2 e B5.

| Achado | Correção (arquivos do jurídico) |
|---|---|
| A1 (D1) | Contrato cl. 7.3: até 21 dias contados do recebimento dos materiais e acessos (conta Meta e número de WhatsApp) até a reunião de resultado e aceite; inclui construção, teste guiado e piloto; atrasos do cliente suspendem. Nota [revisar com advogado] sobre demoras da Meta e CDC, art. 30. PREMISSAS C01. |
| A2 (D2) | Contrato cl. 7.2 (etapas: diagnóstico, fechamento, construção, teste guiado, piloto de [7] dias, reunião de resultado), cl. 7.5 (aviso escrito, 7 dias, aceite tácito, não conformidade específica), 7.5(f) "o início do piloto nunca é aceite"; antiga 7.4(f) removida; 7.8 sem mensalidade antes do aceite; Anexo II em Parte A (teste guiado) e Parte B (piloto, critérios B1 a B7). PREMISSAS C05. |
| A3 (D3) | Política de privacidade: resumo, papéis e seção nova "Prints de conversas enviados para o diagnóstico" (âncora `#prints-de-conversas-enviados-para-o-diagnostico`) + prazo na tabela de guarda; exclusão de dados (rota ao controlador); mapeamento O00; ROPA O00; bases legais §4; novo `juridico/termo-diagnostico-confidencialidade.md`; contrato cl. 1.1, 7.2(a), 12.4 e 15.4; DPA cl. 2.3; runbook §3; PREMISSAS P18 e R09. O revisor sugeriu citar na cl. 4.2; ficou nas cl. 12.4 e 15.4, que tratam de dados e sigilo. |
| A4 (D4) | Todos os comentários de nota saíram de `content/legal/*.md` (1 comentário por arquivo, só o RASCUNHO) e foram para `juridico/notas-revisao-politicas-site.md`. README e PREMISSAS D01 atualizados. |
| A5 (D5) | Política: "transfere com base nas cláusulas-padrão... ou em outro mecanismo válido do art. 33", sem afirmar assinatura; pedido da íntegra só quando houver cláusulas. DPA cl. 9.2 e Anexo II "a confirmar antes do primeiro cliente". README, bloqueio 5: "Confirmar/adotar cláusulas-padrão com Anthropic, OpenAI e hospedagem antes de publicar". Prazo da Res. 19/2024, art. 2º, parágrafo único (23/08/2025) conferido no DOU. |
| M1 (D7) | Registros do site com o provedor de hospedagem, pelo prazo dele; painel e agentes 6 meses (Marco Civil, art. 15) [revisar com advogado]. Política, exclusão, mapeamento A01/A05, ROPA, bases legais, PREMISSAS R01. |
| M2 (D6) | Contrato cl. 6.2: cerca de 8 dias contados do recebimento da entrada de 50% (compensada) e dos materiais (textos, logotipo, fotos, acessos). |
| M4 | Encarregado continua sem nome (decisão do dono). Seção renomeada para "Canal de privacidade". Criar a chave `encarregado` em `rov.config.json` está fora da minha pasta: fica para o orquestrador ou o dono (`encarregado.md` §4, README bloqueio 6). |
| M6 | Leads e representantes: legítimo interesse em A02 e A03; art. 7º, V só para titular parte (MEI, empresário individual). Política, bases legais (com teste de LI de A02), ROPA, PREMISSAS P19. |
| B5 | Descrições das 5 políticas com 134 a 151 caracteres depois de trocar `{{marca}}` (contagem por script). A descrição de `agente-de-ia.astro` é do SITE. |
| B7 | DPA cl. 9.2 "art. 16"; cl. 9.3 e bases legais "art. 17, caput e § 1º". Conferido no DOU em 24/10/2026. |
| B8 | Exclusão de dados: "que a ROV informará à Meta". Publicar só depois de domínio, e-mail e app (notas e README, bloqueio 7). |
| B9 | "Hospedagem pela ROV (provisória ou contratada)" no contrato cl. 12.1, DPA (cabeçalho, 1.1, Quadro 1, Anexo II), mapeamento, ROPA O08 e PREMISSAS P11. |

Sem discordâncias com os achados. Fontes novas conferidas na origem em 24/10/2026: Res. CD/ANPD 19/2024, art. 2º, parágrafo único, e Anexo I, arts. 15, 16 e 17 (caput e §§ 1º e 2º) no DOU; CDC, art. 30, no Planalto (ver `juridico/FONTES.md`).

### Verificação executada nesta rodada
- `content/legal/*.md`: 1 comentário HTML por arquivo (só o RASCUNHO, linha 7); nenhum token fora dos 10 autorizados; descrições de 134 a 151 caracteres.
- Simulação da renderização (lógica de `src/lib/legal.ts`, `marked` do `node_modules` da main, script no scratchpad): 0 problemas; 0 comentários restantes depois de tirar o RASCUNHO; nenhuma nota interna visível; nenhuma âncora ou link `/legal/<slug>/` quebrado (inclusive a âncora nova dos prints).
- `juridico/*.md`: 12 arquivos, todos começam com `> RASCUNHO, revisar com advogado`. Nenhum `R$` fora de `R$ [valor]`; nenhum "em elaboração".
- Busca por sobras: nenhuma "hospedagem provisória" isolada no papel de operadora, nenhuma promessa de 6 meses para os registros do site, nenhum "arts. 15 e 16" da Res. 19/2024 nem 7.4(f) no contrato.

## Rodada 2 (24/10/2026, base `main` 1535118)

Entrada: `REVISAO-2.md` (N1 a N9) e `fix-round2.md` (D10 a D12). Parte do JURÍDICO: N1/D10, N3 e a forma do N2/D11 nos meus arquivos. N4 a N9 e D12 são do SITE e da MÍDIA (não tocados).

| Achado | Correção (arquivos do jurídico) |
|---|---|
| N1 (D10) | Contrato cl. 7.3: "Atrasos causados pelo CLIENTE ou por análises da Meta pausam a contagem pelo tempo que durarem", com (a) atrasos do cliente (inclusive documentos para a verificação da Meta), (b) análises da Meta (verificação da empresa, registro ou migração do número para a API, coexistência, modelos de mensagem ou app), (c) aviso da ROV por WhatsApp ou e-mail no início e no fim de cada pausa (escolha de redação minha, registrada em C01). Nota [revisar com advogado] reduzida a: recusa definitiva da Meta (hoje só 14.4(c)) e prazo do site igual ao do contrato (CDC, art. 30). PREMISSAS C01, D1 e nova seção B10 (D10, D11, N3); README, item 5 da lista do advogado. |
| N2 (D11) | Nos meus arquivos o prazo já termina em "até a reunião de resultado e aceite" (contrato 7.3, C01, D1). Busca por "até o aceite" e "ao aceite" em `content/legal/` e `juridico/`: 0 ocorrências fora da própria descrição da D11. As políticas do site não citam o prazo. |
| N3 | Mesmo marco em todo lugar. Site: "em até 30 dias depois da apresentação da proposta (ou do último contato, se não chegarmos a apresentar proposta)" no resumo da política, na seção dos prints, na tabela de guarda e na página de exclusão. `juridico/`: "(ou do último contato, se não houver proposta)" no termo 5.1, mapeamento O00 e item 5 dos cuidados, ROPA O00, PREMISSAS P18, R09 e D3, README (índice e bloqueio 8). |

### Verificação executada nesta rodada
- Cópia do commit `f377e1d` (git archive) no scratchpad, com `node_modules` da main por junção: `npm run build` exit 0, 16 páginas; `npm run check:links`: 643 links internos, 0 quebrados.
- HTML gerado: política de privacidade com 3 ocorrências do marco "ou do último contato, se não chegarmos a apresentar proposta" e exclusão de dados com 1; nas duas, 1 comentário (o RASCUNHO), 0 tokens `{{`, 0 `[revisar`.
- `juridico/*.md`: 12/12 começam com `> RASCUNHO, revisar com advogado`. `content/legal/*.md`: 1 comentário por arquivo; só os 10 tokens autorizados. Nenhum `R$` fora de `R$ [valor]`; nenhum "em elaboração".
- Arquivos alterados desde `1535118`: só `content/legal/` (2), `juridico/` (6) e este STATUS.
