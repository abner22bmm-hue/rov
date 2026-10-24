> RASCUNHO, revisar com advogado

# Premissas e checkpoints respondidos

Este arquivo registra (a) os fatos dados pelo dono da ROV, (b) tudo o que o agente jurídico precisou assumir para escrever os documentos e (c) as perguntas que as skills de método fariam ao usuário, com a resposta adotada. Toda premissa marcada **[confirmar]** depende de uma decisão do dono; toda premissa marcada **[revisar com advogado]** depende de análise jurídica.

Data de referência: 24/10/2026.

## A. Fatos dados pelo dono (não alterados)

| ID | Fato |
|---|---|
| F01 | Empresa: ROV SOLUÇÕES EM SERVIÇOS LTDA, CNPJ 55.420.123/0001-73, Rua Paraná, 130, Loja Comércio, Tibery, Uberlândia-MG, CEP 38.405-026, telefone e WhatsApp (34) 99997-3777. Domínio rov.ia.br e e-mail contato@rov.ia.br ainda **não registrados**. Fonte única: `rov.config.json`. |
| F02 | Linhas de serviço: Linha 1 site; Linha 2 site + agente; Linha 3 agente de IA para WhatsApp. Clientes: pequenas e médias empresas brasileiras (B2B). |
| F03 | A ROV é **controladora** dos dados de visitantes do site e dos seus próprios clientes e contatos (leads). É **operadora** dos dados dos clientes finais tratados pelos agentes em nome das empresas contratantes, que são as controladoras. |
| F04 | Fornecedores: Meta (WhatsApp Business Platform, Cloud API); provedores de IA Anthropic e OpenAI; hospedagem do site e dos agentes a definir. Há transferência internacional (EUA). |
| F05 | Site no lançamento: estático, sem analytics, sem cookies de marketing, sem formulários que enviem dados; contato por WhatsApp (wa.me), telefone e e-mail. Hospedagem ou CDN podem definir cookies técnicos estritamente necessários. |
| F06 | Agente: atende 24h, qualifica, agenda, passa para um humano no mesmo número (coexistência do WhatsApp), reconhece a equipe do cliente, envia relatórios ao dono pelo WhatsApp (inclusive em áudio), tem painel de controle. A IA pode errar; existe passagem para humano. |
| F07 | Site: entrada de 50% na assinatura; construção em cerca de 8 dias; 3 rodadas de alteração; publicação no domínio do cliente só após o pagamento final; até lá o site fica na hospedagem da ROV. |
| F08 | Agente: até 21 dias; 40% na assinatura e 60% só após o aceite; critérios de aceite objetivos; aceite tácito em 7 dias após aviso por escrito; mensalidade a partir do aceite, incluindo hospedagem, monitoramento, suporte e pequenos ajustes; a ROV pode pausar o agente por falta de pagamento, com aviso; o custo da Meta (conversas ou mensagens) é cobrado direto no cartão do cliente, na conta Meta dele; regras de coexistência (app e API no mesmo número). |
| F09 | Combo (Linha 2): um contrato só, com condição especial. |
| F10 | Nenhum valor em moeda em lugar nenhum; no contrato-modelo, apenas `R$ [valor]`. |

## B. Premissas assumidas pelo agente jurídico

### B1. Enquadramento da ROV

| ID | Premissa | Status |
|---|---|---|
| P01 | A ROV é microempresa ou empresa de pequeno porte, com receita bruta abaixo do limite do art. 3º, II, da LC 123/2006, e não pertence a grupo econômico acima desse limite. Seria, em tese, agente de tratamento de pequeno porte (Res. CD/ANPD nº 2/2022, art. 2º). | [confirmar] com o contador |
| P02 | Os agentes de IA usam "tecnologias emergentes ou inovadoras", que é critério **específico** de alto risco (Res. 2/2022, art. 4º, II, "a"). No lançamento, com poucos clientes, assume-se que o critério **geral** (larga escala ou efeito significativo sobre direitos) não está presente. Isso pode mudar com o crescimento da base ou com clientes de saúde (dados sensíveis, art. 4º, II, "d"). | [revisar com advogado] |
| P03 | Decisão conservadora: a ROV **não conta** com os prazos em dobro do pequeno porte. Adota 15 dias para pedidos de titulares (LGPD, art. 19, II) e 3 dias úteis para comunicar incidentes (Res. 15/2024, arts. 6º e 9º). | adotada |
| P04 | Recomenda-se indicar encarregado formalmente, mesmo que a dispensa do art. 11 da Res. 2/2022 venha a se aplicar. Nome ainda não definido. Até a indicação, a seção da Política de Privacidade se chama só "Canal de privacidade" (achado M4). Ver `encarregado.md`. | [confirmar] nome, antes do lançamento |

### B2. Papéis e fornecedores

| ID | Premissa | Status |
|---|---|---|
| P05 | Conta WhatsApp Business: cada cliente mantém a própria conta (WhatsApp Business Account e portfólio empresarial na Meta), aceita os termos da Meta e paga a Meta no próprio cartão. Pelos Termos da Meta para a Plataforma WhatsApp Business, a Meta atua como operadora da empresa cliente (e como controladora independente de alguns dados). A ROV atua como provedora de soluções autorizada pelo cliente. Por isso, nos documentos, a Meta aparece como **fornecedora contratada diretamente pelo cliente** no serviço de agente, e como fornecedora da própria ROV no canal de contato da ROV. | [revisar com advogado] |
| P06 | Suboperadores da ROV no serviço de agente: Anthropic e OpenAI (modelos de IA, via API comercial, EUA), provedor de nuvem dos agentes (a definir) e provedor de e-mail (a definir). | adotada |
| P07 | Hospedagem do site: serviço de hospedagem estática ou CDN (exemplos: Vercel, Cloudflare), com servidores que podem estar fora do Brasil. Nuvem dos agentes: a definir, com possibilidade de servidores nos EUA. Os documentos tratam ambos de forma genérica e devem ser atualizados quando o fornecedor for escolhido. | [confirmar] fornecedores |
| P08 | A ROV pode usar o próprio agente de IA no seu WhatsApp de contato. Nesse caso é controladora das conversas com contatos e os provedores de IA são operadores da ROV. A política foi escrita para valer com ou sem esse uso. | adotada |
| P09 | A ROV pode ter perfil no Instagram e receber mensagens diretas. Essas mensagens são tratadas como os demais canais de contato; a Meta é controladora independente da plataforma. | adotada |
| P10 | Painel de controle: as contas de acesso de funcionários do cliente e os registros de acesso ao painel são tratados pela ROV como **controladora** (segurança da aplicação e guarda de registros do art. 15 do Marco Civil). O conteúdo exibido no painel (conversas, agenda) é tratado como **operadora**. | [revisar com advogado] |
| P11 | Site do cliente hospedado pela ROV, antes do pagamento final (hospedagem provisória) ou depois, se a hospedagem for contratada: se esse site coletar dados pessoais (formulário, por exemplo), a ROV é operadora desses dados enquanto hospedar o site (achado B9). | adotada |
| P12 | Os provedores de IA, pelos termos públicos lidos em 24/10/2026, não usam dados da API para treinar modelos por padrão e apagam entradas e saídas em até 30 dias, com exceções (FONTES, seção 5). A ROV não usa dados de clientes finais para treinar modelos nem para finalidades próprias (também vedado pela seção 4.7 dos Termos da Meta). | adotada |
| P13 | Se os DPAs dos fornecedores não incorporarem as cláusulas-padrão da Res. 19/2024, na íntegra e sem alteração (art. 16), será preciso avaliar outro mecanismo do art. 33 da LGPD ou trocar de fornecedor. Não foi possível ler esses DPAs. Para contratos que já usavam cláusulas contratuais, o prazo de incorporação das cláusulas-padrão terminou em 23/08/2025 (Res. 19/2024, art. 2º, parágrafo único). Por isso os textos dizem que a transferência se apoia nas cláusulas-padrão ou em outro mecanismo válido, sem afirmar que algo já foi assinado (decisão D5). **Ação do dono antes de publicar**: confirmar ou adotar as cláusulas-padrão com Anthropic, OpenAI e hospedagem (README). | [revisar com advogado] |

### B3. Site, cookies e exclusão

| ID | Premissa | Status |
|---|---|---|
| P14 | Fontes, imagens e vídeos do site são servidos pelo próprio domínio (PLANO.md: fontes auto-hospedadas). Não há chamadas a Google Fonts, YouTube, pixels ou mapas incorporados no lançamento. | [confirmar] com o agente SITE |
| P15 | A ROV não grava cookies próprios no lançamento. Eventuais cookies técnicos são do provedor de hospedagem ou CDN (segurança, balanceamento, proteção contra robôs). | [confirmar] após escolher o provedor |
| P16 | A página `exclusao-de-dados` será informada à Meta como "URL de instruções de exclusão de dados" se a ROV registrar um app na Meta (como provedora de tecnologia). Não haverá callback automático no lançamento (site estático). O pedido é atendido por e-mail ou WhatsApp, com número de protocolo. | adotada |
| P18 | **Diagnóstico com prints de conversas reais** (decisão D3): antes de qualquer contrato, a empresa interessada é controladora das conversas e a ROV é operadora só para o diagnóstico. A empresa aceita o `termo-diagnostico-confidencialidade.md` antes de enviar; a ROV pede que nomes e números sejam escondidos e que dados sensíveis sejam evitados; os prints servem só para o diagnóstico e, se não houver contrato, são apagados em até 30 dias depois da apresentação da proposta (ou do último contato, se não houver proposta); com contrato, passam ao DPA. Assume-se que a ROV **pode** usar provedores de IA e nuvem na análise dos prints, e os textos foram escritos para cobrir esse uso. | [confirmar] uso de IA na análise; [revisar com advogado] base legal da empresa e dados sensíveis |
| P19 | Leads e representantes de empresas (A02) e de clientes (A03): base legal é o legítimo interesse (art. 7º, IX), porque o contrato é ou será com a pessoa jurídica; art. 7º, V só quando o titular é parte (MEI ou empresário individual). Mesmo critério nas duas atividades (achado M6). | [revisar com advogado] |
| P17 | Enquanto o domínio e o e-mail não estiverem registrados, o canal de privacidade não funciona por e-mail. **Pré-requisito de publicação**: registrar rov.ia.br e criar a caixa usada em `emailPrivacidade`. Recomenda-se uma caixa dedicada (ex.: privacidade@rov.ia.br), o que exige alterar `rov.config.json` (fora do escopo deste agente). | [confirmar] |

### B4. Prazos de guarda (iguais em todos os documentos)

| ID | Dado | Prazo | Fundamento |
|---|---|---|---|
| R01 | Registros de acesso (IP, data e hora). **Site**: ficam com o provedor de hospedagem, pelo prazo da política dele; a ROV não promete guarda própria. **Painel e agentes** (aplicação da própria ROV): 6 meses, guardados pela ROV (decisão D7) | site: prazo do provedor; painel e agentes: 6 meses | Marco Civil, art. 15 [revisar com advogado: se o art. 15 se aplicar ao site estático, a ROV terá de ligar a retenção ou exportação de registros no provedor] |
| R02 | Contatos que não viraram clientes (conversas, nome, telefone, e-mail, empresa) | 12 meses após o último contato | premissa de necessidade (LGPD, art. 6º, III) [confirmar] |
| R03 | Dados de clientes e representantes, contrato, propostas, comunicações | duração do contrato + 5 anos após o término | CC, art. 206, § 5º, I; CDC, art. 27 |
| R04 | Documentos fiscais e contábeis | pelo menos 5 anos, contados como manda a legislação tributária | CTN, arts. 173, 174 e 195, parágrafo único; CC, art. 1.194 |
| R05 | Dados tratados como operadora (conversas, agenda, relatórios, cadastro da equipe do cliente) | durante o contrato, ou prazo menor definido pelo cliente; após o término: 30 dias para o cliente pedir a exportação, eliminação em até 30 dias depois disso e eliminação das cópias de segurança no ciclo de rotação de até 90 dias | instruções do controlador (LGPD, art. 39) e art. 16 [confirmar ciclo de backup com a equipe técnica] |
| R06 | Pedidos de titulares e respostas | 5 anos após o atendimento | prova do cumprimento (LGPD, art. 6º, X); CC, art. 206, § 3º, V [revisar com advogado] |
| R07 | Registro de incidentes de segurança | mínimo 5 anos | Res. 15/2024, art. 10 |
| R08 | Dados nos provedores de IA | até 30 dias, segundo os termos de cada provedor, com as exceções deles | FONTES, seção 5 |
| R09 | Prints de conversas enviados para o diagnóstico (O00) | sem contrato: até 30 dias depois da apresentação da proposta (ou do último contato, se não houver proposta); a empresa pode pedir antes; com contrato: passam ao DPA | decisão D3; LGPD, art. 6º, III (necessidade) |

### B5. Prazos de atendimento (iguais em todos os documentos)

| ID | Situação | Prazo |
|---|---|---|
| T01 | Confirmação simplificada de que tratamos dados | imediata, quando possível (LGPD, art. 19, I) |
| T02 | Resposta completa a pedido de titular (acesso, correção, exclusão etc.) quando a ROV é controladora | até 15 dias corridos: prazo legal para confirmação e acesso (LGPD, art. 19, II), adotado pela ROV também para os demais direitos, cujo prazo depende de regulamento da ANPD (art. 18, § 5º) que não consta da lista de regulamentações da ANPD consultada em 24/10/2026 [revisar com advogado] |
| T03 | Pedido de titular que chega à ROV sobre dados de um cliente (ROV operadora) | repassar ao cliente controlador em até 2 dias úteis e avisar o titular quem é o controlador (LGPD, art. 18, § 4º, I) |
| T04 | ROV avisa o cliente controlador sobre incidente com dados do cliente | sem demora indevida e em até 24 horas da confirmação de que o incidente afetou dados pessoais do cliente |
| T05 | ROV como controladora comunica incidente relevante à ANPD e aos titulares | 3 dias úteis do conhecimento (Res. 15/2024, arts. 6º e 9º); complemento em até 20 dias úteis |
| T06 | Cliente pede exportação ao fim do contrato | até 30 dias após o término |
| T07 | Confirmação de recebimento de pedido de exclusão, com número de protocolo | até 2 dias úteis |

### B6. Termos comerciais completados no contrato-modelo

Os itens abaixo não foram dados pelo dono. Entram no contrato-modelo **entre colchetes**, como sugestão a confirmar.

| ID | Premissa | Status |
|---|---|---|
| C01 | Prazos em **dias corridos**. **Site** (decisão D6): cerca de 8 dias, contados do recebimento da entrada de 50% e dos materiais do cliente (textos, logo, fotos, acessos). **Agente** (decisão D1): até 21 dias, contados do dia em que a ROV recebe os materiais e acessos necessários (inclusive o acesso à conta Meta do cliente e ao número de WhatsApp) até a reunião de resultado e aceite; inclui construção, teste guiado com a equipe e piloto com clientes reais; atrasos causados pelo cliente **ou por análises da Meta** (verificação da empresa, registro ou migração do número para a API, análise de modelos de mensagem ou do aplicativo) pausam a contagem (decisão D10), e a ROV avisa o cliente quando cada pausa começa e termina. O site diz o mesmo em palavras simples: "atrasos causados pela sua empresa ou por análises da Meta pausam a contagem" (CDC, art. 30). | adotada (decisões do orquestrador) |
| C02 | Rodada de alteração = uma lista consolidada de ajustes enviada de uma vez, dentro do escopo; prazo para pedir cada rodada: [10] dias após a entrega da versão anterior; mudanças fora do escopo viram orçamento à parte. | [confirmar] |
| C03 | Saldo do site vence na aprovação final ou após a terceira rodada; site fica em endereço provisório da ROV por até [60] dias depois disso; sem pagamento, a ROV pode tirar o site do ar e guardar os arquivos por mais [30] dias. | [confirmar] |
| C04 | Hospedagem do site depois da publicação: na ROV ou no provedor do cliente, conforme o Anexo I. | [confirmar] |
| C05 | Aceite do agente (decisão D2): o contrato segue o processo vendido no site (diagnóstico, reunião de fechamento, construção, teste guiado com a equipe, piloto de [7] dias com clientes reais, reunião de resultado). Critérios objetivos em duas partes (Anexo II: A no teste guiado, B no piloto). Aviso escrito de que o agente atende aos critérios; 7 dias para aceitar ou apontar não conformidade específica; sem manifestação, aceite tácito; correção em [5] dias úteis e novo prazo de 7 dias só para os itens apontados. **O início do piloto nunca é aceite**; a antiga cláusula opcional 7.4(f) foi removida. 60% e mensalidade só depois do aceite. | F08 + decisão D2; números entre colchetes: [confirmar] |
| C06 | Pausa por falta de pagamento: depois de [10] dias de atraso, aviso escrito com prazo de [5] dias úteis para regularizar; a pausa desliga as respostas automáticas, mas o número continua funcionando no app WhatsApp Business do cliente; reativação em até [1] dia útil após a compensação. | F08 + [confirmar] |
| C07 | Encargos de atraso: multa de [2]%, juros de [1]% ao mês e correção pelo [IPCA]. | [confirmar] |
| C08 | Mensalidade do agente: vigência inicial de [12] meses a partir do aceite, renovação automática por períodos iguais, aviso de [30] dias para não renovar; reajuste anual pelo [IPCA]. Cada período fica abaixo do limite de 4 anos do art. 598 do Código Civil. | [confirmar] / [revisar com advogado] |
| C09 | "Pequenos ajustes" = mudanças em textos, respostas, horários, perguntas frequentes, regras de agenda e cadastro da equipe, até [4] pedidos por mês; integrações, fluxos e canais novos ficam fora. | [confirmar] |
| C10 | Custos dos provedores de IA estão dentro da mensalidade, observada a franquia de uso do Anexo I, se houver. | [confirmar] |
| C11 | Limite de responsabilidade: total pago pelo cliente nos [12] meses anteriores ao fato; sem lucros cessantes e danos indiretos. Violação de confidencialidade ou descumprimento da LGPD/DPA pela ROV: limite especial de [24] meses de valores pagos. Dolo e culpa grave: sem limite. | [revisar com advogado] (CDC, art. 51, I, se o cliente for tratado como consumidor) |
| C12 | Garantia do site: correção sem custo de falhas técnicas por [30] dias após a publicação. | [confirmar] |
| C13 | Propriedade intelectual: a ROV mantém plataforma, código, prompts, configurações, modelos e know-how; o cliente mantém sua marca, conteúdos e dados; após a quitação, o cliente recebe a cessão dos direitos patrimoniais sobre o layout e os textos criados exclusivamente para o seu site e licença perpétua e não exclusiva sobre componentes pré-existentes da ROV usados nele. | [revisar com advogado] (imagens geradas por IA) |
| C14 | Confidencialidade por [5] anos após o término. | [confirmar] |
| C15 | Suporte: canal por WhatsApp e e-mail, em dias úteis, horário comercial, primeira resposta em até [1] dia útil; monitoramento contínuo do agente sem compromisso de disponibilidade percentual (SLA). | [confirmar] |
| C16 | O contrato é empresarial e presumido paritário (CC, art. 421-A). Se o cliente for considerado consumidor (pessoa jurídica destinatária final), o CDC pode afastar ou reduzir o limite de responsabilidade e permitir arrependimento em 7 dias quando a contratação for fora do estabelecimento (CDC, art. 49). | [revisar com advogado] |
| C17 | Foro de Uberlândia-MG: sede da ROV, o que atende o art. 63, § 1º, do CPC (redação da Lei 14.879/2024). | adotada |
| C18 | Demais prazos sugeridos no contrato: materiais em [5] dias da assinatura; cada rodada do site entregue em [3] dias úteis; publicação em [2] dias úteis após pagamento e acesso ao domínio; cura de descumprimento em [15] dias; aviso de [30] dias para encerrar o agente antes do fim do período, com multa opcional; aviso escrito = e-mail **e** WhatsApp, recebido no dia útil seguinte. | [confirmar] |
| C19 | Desistência do cliente antes da entrega: a entrada fica com a ROV como remuneração do trabalho reservado e iniciado. | [revisar com advogado] (CDC, art. 49, se aplicável) |
| C20 | Portfólio: a ROV só cita o cliente com autorização escrita; resultados e números só com autorização específica (coerente com a regra de não inventar depoimentos, logos ou números). | adotada |
| C21 | Prazos sugeridos no DPA: aviso de [15] dias para novo suboperador, com direito de objeção; apoio a pedidos de titulares em [5] dias úteis; auditoria com [15] dias de aviso, no máximo uma vez por ano salvo incidente. | [confirmar] |

### B7. Produto e uso do agente

| ID | Premissa | Status |
|---|---|---|
| U01 | O agente se apresenta como assistente virtual da empresa e nunca finge ser uma pessoa. É regra de produto e da Política de Uso Aceitável. | [confirmar] |
| U02 | O agente reconhece pedidos para parar de receber mensagens (ex.: "SAIR", "PARAR") e passa a não enviar mensagens ativas ao número; o cliente é avisado. | [confirmar] com a equipe técnica |
| U03 | Passagem para humano: quando alguém da equipe do cliente responde pelo app no mesmo número, o agente deixa de responder naquela conversa pelo tempo configurado. | [confirmar] com a equipe técnica |
| U04 | Reconhecimento da equipe é feito pelo número de telefone cadastrado no painel, não por biometria. Áudios recebidos são transcritos por IA para entender o pedido; a voz não é usada para identificar ninguém (não é dado biométrico). Relatórios em áudio usam voz sintética. | [revisar com advogado] |
| U05 | Por padrão o agente não pede dados sensíveis, documentos de identidade nem número de cartão. Se o cliente for da área da saúde ou de outro setor que envolva dados sensíveis, isso deve constar do Anexo de Proteção de Dados, com salvaguardas extras e possível relatório de impacto. | [revisar com advogado] |
| U06 | Os serviços da ROV são para empresas. O site não é direcionado a crianças e adolescentes. Se o público do cliente incluir menores, o cliente deve informar; a ROV avalia caso a caso (ECA Digital, vigente desde 17/03/2026, e LGPD, art. 14). | [revisar com advogado] |
| U07 | A qualificação de contatos feita pelo agente organiza o atendimento e não toma decisões com efeito jurídico sobre a pessoa; a decisão comercial é do cliente. Ainda assim, o direito de revisão do art. 20 da LGPD é informado. | [revisar com advogado] |
| U08 | O agente não processa pagamentos e não pede número completo de cartão (Política de Mensagens do WhatsApp Business). | adotada |
| U09 | As medidas de segurança descritas (TLS, controle de acesso com login individual e segundo fator para a equipe da ROV, menor privilégio, registros de acesso, separação de dados por cliente, cópias de segurança, gestão de chaves e segredos) precisam existir de fato antes da publicação. | [confirmar] com a equipe técnica |

### B8. Forma dos documentos

| ID | Premissa | Status |
|---|---|---|
| D01 | Nos arquivos do site **não há notas internas**. O único comentário é a marca `<!-- RASCUNHO, revisar com advogado -->` na primeira linha do corpo. As notas para o advogado ficam em `juridico/notas-revisao-politicas-site.md` (decisão D4; antes ficavam em comentários HTML, que apareciam no código-fonte público). | adotada |
| D02 | Nos arquivos do site só são usados os 10 tokens autorizados. O renderizador do site (`src/lib/legal.ts` na branch do SITE) interrompe o build se encontrar token desconhecido, inclusive dentro de comentário. | verificado por leitura |
| D03 | O nome "ANPD" agora significa Agência Nacional de Proteção de Dados (Lei 15.352/2026). | verificado |

### B9. Decisões do orquestrador aplicadas (rodada de correções 1)

| ID | Decisão | Onde foi aplicada |
|---|---|---|
| D1 | 21 dias do agente: dos materiais e acessos (conta Meta e número) até a reunião de resultado e aceite; inclui construção, teste guiado e piloto; atrasos do cliente suspendem (complementada pela D10) | contrato, cl. 7.3; C01 |
| D2 | Contrato com o processo completo; 60% só após o aceite; aceite tácito em 7 dias após aviso escrito; piloto nunca é aceite | contrato, cl. 7.2, 7.5 e Anexo II; C05 |
| D3 | Prints do diagnóstico: empresa interessada controladora, ROV operadora; tarjar nomes e números; evitar dados sensíveis; exclusão em 30 dias sem contrato, contados da proposta (ou do último contato, se não houver proposta); com contrato, DPA | política de privacidade, exclusão de dados, mapeamento (O00), ROPA, bases legais, termo de diagnóstico, contrato cl. 12.4 e 15.4, DPA cl. 2.3, runbook; P18, R09 |
| D4 | Notas internas fora de `content/legal/` | `notas-revisao-politicas-site.md`; D01 |
| D5 | Transferência internacional sem afirmar cláusulas assinadas; ação do dono no README | política de privacidade, DPA cl. 9.2 e Anexo II, mapeamento, bases legais, README; P13 |
| D6 | 8 dias do site contados da entrada de 50% e dos materiais | contrato, cl. 6.2; C01 |
| D7 | Registros do site com o provedor de hospedagem; painel e agentes 6 meses (Marco Civil, art. 15) | política de privacidade, exclusão de dados, mapeamento, ROPA, bases legais; R01 |

### B10. Decisões do orquestrador aplicadas (rodada 2)

| ID | Decisão | Onde foi aplicada |
|---|---|---|
| D10 | A contagem dos 21 dias também pausa enquanto a ROV aguarda a Meta (verificação da empresa, registro ou migração do número para a API, análise de modelos de mensagem ou do aplicativo). Mesma ideia no site: "atrasos causados pela sua empresa ou por análises da Meta pausam a contagem" | contrato, cl. 7.3(a) a (c); C01; README item 5 |
| D11 | Todo rótulo curto do prazo diz "até a reunião de resultado e aceite", não "até o aceite" | contrato, cl. 7.3; C01 e D1 (já usavam essa forma); conferido por busca em `content/legal/` e `juridico/` |
| N3 | O prazo de 30 dias dos prints sem contrato tem sempre os dois marcos: "depois da apresentação da proposta (ou do último contato, se não chegarmos a apresentar proposta)" no site; "(ou do último contato, se não houver proposta)" no `juridico/` | política de privacidade (resumo, seção dos prints e tabela de guarda), exclusão de dados, termo 5.1, mapeamento O00, ROPA O00, P18, R09, README |

## C. Checkpoints das skills de método, respondidos

| Skill | Pergunta / pausa prevista | Resposta adotada |
|---|---|---|
| lgpd-privacy-policy | "Nunca publique sem revisão jurídica; salve como draft e pause." | Texto entregue como rascunho, com a marca exigida na primeira linha. Publicação real depende do advogado (ver README). Não houve pausa. |
| lgpd-privacy-policy | Quais finalidades, operadores, retenção, encarregado? | Respondido pelas tabelas B2, B4 e B5 e pelo `mapeamento-de-dados.md`. |
| lgpd-data-mapping | Quais sistemas e tabelas existem? | O sistema dos agentes ainda não tem esquema documentado. O mapeamento foi feito por funcionalidade (F06), não por banco de dados. Atualizar quando houver esquema. |
| lgpd-legal-basis | Para legítimo interesse, existe teste de balanceamento (LIA)? | Feito de forma resumida em `bases-legais.md` para as atividades com legítimo interesse. |
| lgpd-ropa | "Peça revisão do encarregado/jurídico antes de considerar v1 final." | ROPA entregue como v0.1 rascunho; revisão semestral sugerida. |
| lgpd-ropa | Modelo da ANPD para pequeno porte ou completo? | Usados os 8 blocos do modelo simplificado mais os campos adicionais do método (transferência, fonte, decisão automatizada), por causa da dúvida sobre alto risco (P02). |
| lgpd-dpo-encarregado | Quem será o encarregado? | Não definido. Recomendação e roteiro em `encarregado.md`. |
| lgpd-dpa | Existe DPA assinado com cada fornecedor? | Desconhecido. Listado como pendência no README; não há fichas por fornecedor. |
| lgpd-international-transfer | Qual hipótese do art. 33 para cada fornecedor? | Cláusulas-padrão da Res. 19/2024 (art. 33, II, "b") como mecanismo preferido; alternativa a avaliar: art. 33, IX, para dados necessários à execução de contrato. [revisar com advogado] |
| lgpd-incident-response | Modo preparatório ou emergencial? | Preparatório (runbook para uso futuro). |
| lgpd-retention-erasure | Prazos por categoria? | Tabela B4. |
| lgpd-dsar | Canais de pedido? | E-mail de privacidade, WhatsApp e telefone. Não há formulário nem área logada no site. |
| review-contract | De que lado estamos? Prazo? Foco? | Lado da ROV (prestadora). Sem prazo de negociação. Foco: proteção do recebimento, aceite objetivo, limite de responsabilidade, erros de IA, LGPD. |
| review-contract | Playbook da organização? | Não existe. Usadas posições gerais do direito brasileiro com sugestões entre colchetes. |
| briefing | Repositório `prof-ramos/LeXML-mcp`? | "Repository not found" no GitHub. Não usado. Leis lidas direto no Planalto e no DOU. |
