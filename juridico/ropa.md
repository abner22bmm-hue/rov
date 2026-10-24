> RASCUNHO, revisar com advogado

# Registro das Operações de Tratamento de Dados Pessoais (LGPD, art. 37)

| | |
|---|---|
| Agente | ROV SOLUÇÕES EM SERVIÇOS LTDA · CNPJ 55.420.123/0001-73 |
| Endereço | Rua Paraná, 130, Loja Comércio, Tibery, Uberlândia-MG, CEP 38.405-026 |
| Contato | (34) 99997-3777 · contato@rov.ia.br (caixa ainda não ativa, ver P17) |
| Encarregado | a indicar (ver `encarregado.md`); canal de privacidade: contato@rov.ia.br |
| Pequeno porte | em tese sim (P01), sem uso dos prazos em dobro (P03) |
| Versão | v0.1 · 24/10/2026 · próxima revisão: 24/04/2027 ou antes, a cada novo fornecedor ou atividade |

Formato: os 8 blocos do modelo simplificado da ANPD para agentes de pequeno porte (Res. CD/ANPD 2/2022, art. 9º) mais transferência internacional, fonte e decisão automatizada. O art. 37 vale para controlador **e** operador, por isso há duas partes. Detalhes por atividade: `mapeamento-de-dados.md`. Bases legais: `bases-legais.md`.

## Histórico

- v0.1 (24/10/2026): primeira versão, antes do lançamento do site e do primeiro cliente.

## Parte I — Operações como controladora

| Código | Operação e finalidade | Base legal | Titulares | Dados | Compartilhamento | Transferência internacional | Guarda | Medidas de segurança | Observações |
|---|---|---|---|---|---|---|---|---|---|
| A01 | navegação no site: entregar páginas e proteger o site | art. 7º, IX | visitantes | IP, data e hora, página, navegador, origem; cookies técnicos do provedor | hospedagem/CDN | sim, possível | com o provedor de hospedagem, pelo prazo dele [revisar com advogado: Marco Civil, art. 15] | HTTPS; acesso ao provedor com segundo fator | sem analytics e sem cookies de marketing no lançamento |
| A02 | atendimento de contatos e leads, diagnóstico e proposta | representantes de empresas: art. 7º, IX (inclusive retomada); titular parte (MEI, empresário individual): art. 7º, V [revisar com advogado] | contatos e leads | nome, telefone, e-mail, empresa, cargo, mensagens, áudios, arquivos, dados do negócio (prints de conversas com clientes da empresa: O00) | Meta (WhatsApp, Instagram), e-mail, provedores de IA e nuvem se a ROV usar o próprio agente | sim | 12 meses após o último contato | contas da empresa com segundo fator; acesso só da equipe comercial | se virar cliente, passa para A03 |
| A03 | contratação e gestão do contrato | art. 7º, IX (representantes); art. 7º, V (titular parte) | representantes e contatos do cliente | nome, CPF e cargo de quem assina, e-mail, telefone, assinatura, mensagens | e-mail, assinatura eletrônica, contador | possível | contrato + 5 anos | arquivo em nuvem com acesso restrito | |
| A04 | faturamento, cobrança, obrigações fiscais e contábeis | art. 7º, II e V | representantes; empresário individual ou MEI | nome, CPF/CNPJ, endereço e contatos de cobrança, pagamentos | contador, banco ou meio de cobrança, Fisco | não prevista | pelo menos 5 anos, conforme legislação tributária | acesso restrito | |
| A05 | contas e registros de acesso ao painel | art. 7º, IX; registros: art. 7º, II (Marco Civil, art. 15) | funcionários do cliente; equipe da ROV | nome, e-mail, telefone, perfil, credenciais, IP, data e hora | nuvem | possível | conta até remoção ou fim do contrato; registros 6 meses | login individual, segundo fator, perfis | papel de controladora é premissa (P10) |
| A06 | novidades da ROV | contatos: art. 7º, I; clientes: art. 7º, IX | contatos que pediram; clientes | nome, telefone, e-mail, empresa | Meta, e-mail | possível | até o pedido de saída | lista com saída registrada | sem envio em massa no lançamento |
| A07 | pedidos de titulares, autoridades e defesa de direitos | art. 7º, II e VI | solicitantes | nome, contato, pedido, verificação mínima, resposta | assessoria jurídica | não | 5 anos após o atendimento | pasta restrita | |
| A08 | registro e resposta a incidentes | art. 7º, II | titulares afetados | descrição do incidente, categorias, número de titulares, medidas | ANPD, titulares, clientes afetados | não | mínimo 5 anos | pasta restrita | Res. 15/2024, art. 10 |

Fonte dos dados: o próprio titular (A02, A03, A06, A07), a empresa cliente (A03, A04, A05) ou coleta automática (A01, A05).
Decisão automatizada: nenhuma das operações A01 a A08 toma decisão unicamente automatizada.
Dados sensíveis, crianças e adolescentes: não tratados como controladora.

## Parte II — Operações como operadora

Controladora em cada caso: a empresa cliente que assinou o contrato e o Anexo de Proteção de Dados (`anexo-protecao-de-dados-dpa.md`); na O00, a empresa interessada que aceitou o termo de diagnóstico (`termo-diagnostico-confidencialidade.md`). Esta parte é preenchida por cliente, em uma linha por contrato, quando o primeiro cliente assinar. Os diagnósticos sem contrato ficam em controle próprio, com a data da proposta e a data da exclusão.

| Código | Operação (finalidade definida pelo cliente) | Titulares | Dados | Suboperadores | Transferência internacional | Guarda | Medidas de segurança |
|---|---|---|---|---|---|---|---|
| O00 | diagnóstico com prints de conversas, antes do contrato (controladora: a empresa interessada; termo de diagnóstico) | clientes, interessados e equipe da empresa que aparecem nos prints | prints de conversas, com nomes e números tarjados sempre que possível | provedores de IA e nuvem, se usados na análise | possível (EUA) | sem contrato: até 30 dias depois da apresentação da proposta (ou do último contato, se não houver proposta); com contrato: DPA | acesso só da equipe do diagnóstico; contas com segundo fator |
| O01 | atendimento automático 24h e qualificação no WhatsApp do cliente | clientes finais | perfil, número, mensagens, áudios e transcrições, imagens e arquivos, respostas de qualificação | provedores de IA, nuvem (Meta contratada pelo cliente) | sim (EUA) | contrato, ou menos se o cliente pedir; fim: 30 + 30 dias, cópias até 90 dias | Anexo I do DPA |
| O02 | agendamento | clientes finais | nome, telefone, serviço, data e hora | idem + agenda do cliente | sim | idem | idem |
| O03 | passagem para humano no mesmo número | clientes finais; equipe | histórico, marcação de atendimento humano | nuvem (app WhatsApp Business do cliente) | sim | idem | idem |
| O04 | reconhecimento da equipe | funcionários do cliente | nome, número, função | nuvem | possível | idem | idem |
| O05 | relatórios ao dono, inclusive em áudio | clientes finais citados; dono | resumos, nomes e números, agendamentos; voz sintética | provedores de IA, nuvem | sim | idem | idem |
| O06 | painel (conteúdo) | clientes finais; equipe | conversas, contatos, agenda, indicadores | nuvem | possível | idem | idem |
| O07 | monitoramento, correção de erros e suporte | clientes finais; equipe | trechos de conversa, registros técnicos | nuvem | possível | idem | idem |
| O08 | hospedagem do site do cliente pela ROV (provisória ou contratada) | visitantes do site do cliente | registros técnicos; dados de formulário, se houver | hospedagem/CDN | possível | hospedagem provisória: até a publicação no domínio do cliente ou retirada do ar; hospedagem contratada: durante o contrato | HTTPS |

### Registro por cliente (preencher)

| Cliente (controlador) | CNPJ | Contrato e data | Linha | Atividades | Dados sensíveis? | Menores? | Prazo de guarda definido pelo cliente | Devolução/eliminação no fim |
|---|---|---|---|---|---|---|---|---|
| [razão social] | [CNPJ] | [nº / data] | [1, 2 ou 3] | [O01...] | [sim/não] | [sim/não] | [prazo] | [data e atestado] |

## Parte III — Resumo

- Operações como controladora: 8 (A01 a A08). Com legítimo interesse: A01, A02 (representantes e retomada), A03, A05, A06 (clientes); teste resumido em `bases-legais.md`.
- Operações como operadora: 9 tipos (O00 antes do contrato; O01 a O08 por cliente).
- Dados sensíveis: só como operadora e só se o cliente for de setor que os envolva (U05).
- Crianças e adolescentes: fora do público previsto (U06).
- Transferências internacionais: provedores de IA (EUA); hospedagem, nuvem e e-mail a definir.
- Contratos de proteção de dados com fornecedores e mecanismo de transferência: pendentes de confirmação antes de publicar (P13; Res. 19/2024, arts. 2º, parágrafo único, e 16).
- Relatório de impacto: não elaborado nesta versão; reavaliar se o critério de alto risco for atingido (P02) ou se houver cliente de saúde.
