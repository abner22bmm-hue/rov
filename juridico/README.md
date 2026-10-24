> RASCUNHO, revisar com advogado

# Pacote jurídico da ROV

Rascunhos preparados em 24/10/2026 para a ROV SOLUÇÕES EM SERVIÇOS LTDA (CNPJ 55.420.123/0001-73). **Nenhum documento é peça jurídica final.** Todos precisam ser revisados por advogado antes de publicar ou assinar.

## Índice

### No site (`content/legal/`, publicados em `/legal/<slug>/`)

| Arquivo | Para quê |
|---|---|
| `politica-de-privacidade.md` | como a ROV trata dados como controladora e como operadora; bases legais, compartilhamento, transferência internacional (em destaque, Res. 19/2024, art. 17), prazos, direitos, canal de privacidade |
| `termos-de-uso.md` | regras de uso do site institucional |
| `politica-de-cookies.md` | fiel ao site estático do lançamento; o que muda se houver analytics |
| `exclusao-de-dados.md` | passo a passo de exclusão; serve como "URL de instruções de exclusão de dados" no app da Meta |
| `uso-aceitavel.md` | regras de uso dos agentes (opt-in, opt-out, regras do WhatsApp, usos proibidos, sanções) |

Nesses arquivos, os dados da empresa aparecem como tokens (`{{razaoSocial}}`, `{{emailPrivacidade}}` etc.), trocados pelo site a partir de `rov.config.json`. Notas para o advogado ficam em comentários HTML `<!-- [revisar com advogado] ... -->`, que não aparecem para o visitante.

### Uso interno (`juridico/`)

| Arquivo | Para quê |
|---|---|
| `contrato-modelo-prestacao-servicos.md` | contrato único para Linhas 1, 2 e 3, com Anexo I (preços `R$ [valor]`), Anexo II (critérios de aceite) e referência ao DPA |
| `anexo-protecao-de-dados-dpa.md` | Anexo III do contrato: ROV operadora, cliente controlador |
| `mapeamento-de-dados.md` | inventário de atividades (A01 a A08 como controladora, O01 a O08 como operadora) e fornecedores |
| `ropa.md` | registro das operações (LGPD, art. 37), com parte por cliente a preencher |
| `bases-legais.md` | base legal por atividade, teste de legítimo interesse e transferência internacional |
| `encarregado.md` | se a ROV precisa indicar encarregado, recomendação, passo a passo e modelo de ato |
| `runbook-incidente.md` | resposta a incidentes, prazos da Res. 15/2024, deveres da ROV como operadora, modelos de aviso |
| `PREMISSAS.md` | tudo o que foi assumido e os checkpoints das skills respondidos |
| `FONTES.md` | leis, resoluções e páginas consultadas, com URL e data de acesso |

## Antes de publicar o site (bloqueios)

1. **Registrar o domínio rov.ia.br e criar a caixa de e-mail** usada em `email` e `emailPrivacidade`. Sem isso, o canal de privacidade não funciona por e-mail (PREMISSAS P17). Recomenda-se uma caixa dedicada, como privacidade@rov.ia.br.
2. **Revisão do advogado** dos 5 textos do site.
3. **Escolher os fornecedores** de hospedagem/CDN, nuvem dos agentes e e-mail, e atualizar a tabela de compartilhamento da Política de Privacidade e a Política de Cookies (cookies técnicos reais do provedor).
4. **Confirmar com a equipe técnica** que as medidas de segurança descritas existem (PREMISSAS U09) e que o site não carrega fontes, vídeos ou scripts de terceiros (P14).

## O que revisar com o advogado (por prioridade)

1. **Enquadramento como agente de pequeno porte e alto risco** (P01, P02): IA é critério específico de alto risco (Res. 2/2022, art. 4º, II, "a"). Decide se a ROV pode usar as flexibilizações e se é obrigada a indicar encarregado.
2. **Encarregado**: decidir quem será e publicar o nome no site (`encarregado.md`, seção 4).
3. **Transferência internacional**: conferir se os contratos/DPAs da Anthropic, da OpenAI e dos provedores de nuvem, hospedagem e e-mail incorporam as cláusulas-padrão da Res. 19/2024, adotadas na íntegra (art. 16). Se não, definir outro mecanismo do art. 33 (P13).
4. **Papel da Meta** no serviço de agente (P05) e papel da ROV nas contas do painel (P10).
5. **Contrato**: limite de responsabilidade (C11) e risco de aplicação do CDC a cliente PME (C16, C19); aceite tácito em 7 dias (Código Civil, art. 111); prazo de vigência e art. 598 do Código Civil (C08); cessão de direitos sobre o site e obras geradas com IA (C13); valores entre colchetes (B6).
6. **Marco Civil, art. 15**: se a guarda de 6 meses de registros se aplica ao site estático e ao painel (R01).
7. **Dados sensíveis e menores** em clientes de saúde, educação ou com público infantil (U05, U06; ECA Digital).
8. **Decisão automatizada** na qualificação de contatos (U07; LGPD, art. 20).
9. **Regras da Meta**: reconferir Política de Mensagens, Termos da Plataforma e regras de coexistência na data da publicação; elas mudam com frequência.
10. **Normas de IA**: verificar se há lei ou regulamento de IA em vigor que exija algo além do que está aqui (não pesquisado; FONTES, seção 7).

## O que o dono precisa decidir (sem depender do advogado)

- Itens `[confirmar]` de `PREMISSAS.md`, principalmente: porte da empresa (P01), fornecedores (P07), retenção de leads em 12 meses (R02), ciclo de backup de 90 dias (R05), prazos e percentuais sugeridos no contrato (C01 a C21), funcionalidades de produto (U01 a U04).
- Se a ROV vai usar o próprio agente no WhatsApp de contato (P08).

## Manutenção

- Revisar `ropa.md`, `mapeamento-de-dados.md` e as políticas a cada 6 meses, e sempre que entrar um fornecedor, uma funcionalidade ou um tipo de cliente novo.
- Quando uma política do site mudar, atualizar o campo `updated` do arquivo e a seção "Histórico de versões" da Política de Privacidade.
- Registrar todos os incidentes, comunicados ou não, por 5 anos (`runbook-incidente.md`).
