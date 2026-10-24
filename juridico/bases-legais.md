> RASCUNHO, revisar com advogado

# Bases legais por atividade

**Versão** v0.1 · **Data** 24/10/2026 · Códigos das atividades: `mapeamento-de-dados.md`.

Regra usada: cada finalidade tem uma base legal do art. 7º da LGPD (dados comuns) ou do art. 11 (dados sensíveis). A ROV não usa dados sensíveis nas atividades em que é controladora. Legítimo interesse nunca é usado para dados sensíveis.

## 1. Atividades em que a ROV é controladora

| Código | Finalidade | Base legal | Por que esta base | Pode ser revogada? |
|---|---|---|---|---|
| A01 | entregar e proteger o site | legítimo interesse (art. 7º, IX) | o site precisa desses registros técnicos para funcionar e se defender de ataques; não há outro meio menos invasivo; dados mínimos | não; o titular pode se opor (art. 18, § 2º) |
| A01 | guardar registros de acesso por 6 meses | obrigação legal (art. 7º, II) — Marco Civil, art. 15 | dever do provedor de aplicações pessoa jurídica com fins econômicos | não [revisar com advogado: aplicabilidade a site institucional estático] |
| A02 | responder contatos, diagnóstico e proposta | procedimentos preliminares relacionados a contrato, a pedido do titular (art. 7º, V) | é o próprio titular que procura a ROV para conhecer ou contratar o serviço | não |
| A02 | retomar o contato com quem pediu proposta e ficou sem resposta | legítimo interesse (art. 7º, IX) | expectativa razoável de quem pediu proposta; contato limitado e com saída fácil | não; oposição a qualquer momento |
| A03 | executar o contrato com a empresa cliente | legítimo interesse (art. 7º, IX) para dados de representantes e contatos; execução de contrato (art. 7º, V) quando o titular for parte (ex.: empresário individual) | o contrato é com a pessoa jurídica; os dados de quem a representa são necessários para executá-lo [revisar com advogado] | não |
| A04 | notas, cobrança, contabilidade | obrigação legal (art. 7º, II) e execução de contrato (art. 7º, V) | legislação tributária e contábil | não |
| A05 | contas do painel e segurança | legítimo interesse (art. 7º, IX); registros de acesso: obrigação legal (art. 7º, II) — Marco Civil, art. 15 | controle de acesso é necessário para proteger os dados dos clientes | não |
| A06 | novidades da ROV a contatos | consentimento (art. 7º, I; art. 8º) | quem não é cliente só recebe se pedir | sim, a qualquer momento (art. 8º, § 5º) |
| A06 | novidades da ROV a clientes atuais | legítimo interesse (art. 7º, IX) | relação ativa e expectativa razoável; saída em um passo | oposição a qualquer momento |
| A07 | pedidos de titulares e autoridades | obrigação legal (art. 7º, II) | LGPD, arts. 18, 19 e 41 | não |
| A07 | defesa em processos | exercício regular de direitos (art. 7º, VI) | | não |
| A08 | registro e comunicação de incidentes | obrigação legal (art. 7º, II) | LGPD, art. 48; Res. 15/2024, art. 10 | não |

## 2. Teste de legítimo interesse (resumo)

Feito conforme o art. 10 da LGPD e o modelo `lia-template.md` do método. Revisar a cada 12 meses ou quando a atividade mudar.

| Código | Finalidade legítima e concreta (art. 10, I e II) | Necessidade (art. 10, § 1º) | Balanceamento | Salvaguardas (art. 10, § 2º) | Conclusão |
|---|---|---|---|---|---|
| A01 | segurança e funcionamento do site | só registros técnicos; sem analytics, sem perfil | expectativa alta (todo site faz); impacto baixo; nenhum dado sensível | política de cookies e de privacidade; retenção de 6 meses; acesso restrito | prevalece o interesse da ROV |
| A02 (retomada) | apoio às atividades da ROV: concluir uma negociação iniciada pelo titular | nome e canal já informados pelo titular; no máximo [2] tentativas | expectativa média a alta; impacto baixo | saída imediata ao primeiro pedido; prazo de 12 meses | prevalece, com oposição respeitada |
| A03 | executar contrato com a empresa | só dados de contato e de quem assina | expectativa alta; impacto baixo | acesso restrito; retenção definida | prevalece |
| A05 | proteger contas e dados dos clientes | só dados de login e acesso | expectativa alta; beneficia o próprio titular | segundo fator; perfis; 6 meses | prevalece |
| A06 (clientes) | promoção de atividades da ROV (art. 10, I) | nome e contato | expectativa média; impacto baixo | saída em um passo; sem compartilhamento | prevalece, com oposição respeitada |

Relatório de impacto: a ANPD pode pedir quando a base for legítimo interesse (art. 10, § 3º). Nenhuma dessas atividades envolve dados sensíveis, crianças, vigilância ou decisão automatizada; por isso não foi feito relatório de impacto nesta versão.

## 3. Transferência internacional (art. 33)

| Destino | Atividades | Hipótese legal (art. 7º) | Mecanismo (art. 33 e Res. 19/2024, art. 9º) |
|---|---|---|---|
| Provedores de IA (EUA) | A02 (se a ROV usar o próprio agente); O01 a O07 | a mesma da atividade | cláusulas-padrão da Res. 19/2024, adotadas na íntegra e sem alteração (art. 16), no contrato com cada fornecedor. Alternativa a avaliar: art. 33, IX, quando a transferência for necessária para a execução de contrato ou procedimentos preliminares (art. 7º, V) [revisar com advogado] |
| Hospedagem/CDN do site, nuvem, e-mail (se fora do Brasil) | A01 a A05; O01 a O08 | a mesma da atividade | idem |
| União Europeia | se algum fornecedor tratar dados na UE | a mesma da atividade | decisão de adequação da Res. CD/ANPD 32/2026 |

Transparência obrigatória: o controlador deve publicar, em português e de forma destacada, informações sobre a transferência (Res. 19/2024, art. 17, § 2º). A Política de Privacidade traz uma seção própria para isso. A íntegra das cláusulas deve ser entregue ao titular que pedir, em até 15 dias (art. 17, § 1º).

## 4. Atividades em que a ROV é operadora (orientação ao cliente)

A base legal é escolha do cliente controlador. A ROV orienta, no início do projeto, o seguinte (sem substituir o advogado do cliente):

| Situação no WhatsApp do cliente | Base provável | Observação |
|---|---|---|
| Cliente final manda mensagem pedindo informação, orçamento ou horário | procedimentos preliminares ou execução de contrato a pedido do titular (art. 7º, V) | o titular iniciou a conversa |
| Agendamento e lembrete do horário marcado | execução de contrato (art. 7º, V) | |
| Mensagem ativa de promoção ou retorno depois de muito tempo | consentimento (opt-in) ou legítimo interesse com saída fácil | a Política de Mensagens do WhatsApp Business exige opt-in para receber mensagens |
| Dados de saúde enviados à clínica | tutela da saúde por profissional ou serviço de saúde (art. 11, II, "f") ou consentimento específico (art. 11, I) | exige anexo específico e salvaguardas (U05) [revisar com advogado] |
| Cadastro da equipe do cliente | legítimo interesse ou execução do contrato de trabalho | responsabilidade do cliente |
