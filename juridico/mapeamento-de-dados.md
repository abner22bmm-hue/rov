> RASCUNHO, revisar com advogado

# Mapeamento de dados pessoais — ROV

**Versão** v0.1 · **Data** 24/10/2026 · **Responsável** encarregado ou, até a indicação, o sócio-administrador da ROV SOLUÇÕES EM SERVIÇOS LTDA

Inventário de tudo o que a ROV faz com dados pessoais. É a base do `ropa.md`, do `bases-legais.md`, da Política de Privacidade e do Anexo de Proteção de Dados. Os códigos (A01, O00, O01...) são os mesmos em todos esses documentos. Premissas citadas como P.., R.., T.., U.. estão em `PREMISSAS.md`.

O sistema dos agentes ainda não tem esquema de banco de dados documentado. Este mapa foi feito por funcionalidade e deve ser revisto quando o sistema estiver pronto (método `lgpd-data-mapping`, modo greenfield).

## 1. Papéis

| Papel da ROV | Titulares | Quem decide |
|---|---|---|
| **Controladora** (LGPD, art. 5º, VI) | visitantes do site; contatos e leads; representantes e funcionários de clientes que falam com a ROV; usuários do painel (conta e registros de acesso) | a ROV |
| **Operadora** (LGPD, art. 5º, VII) | clientes finais que conversam com o agente no WhatsApp do cliente; equipe do cliente reconhecida pelo agente; pessoas cujos dados chegam pelo site do cliente durante a hospedagem pela ROV (provisória ou contratada) | a empresa cliente (controladora) |
| **Operadora**, antes do contrato (O00) | clientes, interessados e equipe que aparecem nos prints de conversas enviados para o diagnóstico | a empresa interessada (controladora), nos termos do `termo-diagnostico-confidencialidade.md` |

## 2. Fornecedores (operadores e suboperadores)

| Fornecedor | Papel | Finalidade | País do tratamento | Mecanismo de transferência |
|---|---|---|---|---|
| Anthropic | suboperadora da ROV nos agentes; operadora da ROV no atendimento próprio | modelos de IA para entender e gerar mensagens | EUA | a confirmar antes de publicar e do primeiro cliente: cláusulas-padrão da Res. CD/ANPD 19/2024 (LGPD, art. 33, II, "b"), adotadas na íntegra (art. 16), ou outro mecanismo do art. 33 [revisar com advogado] |
| OpenAI | suboperadora da ROV nos agentes; operadora da ROV no atendimento próprio | modelos de IA para entender e gerar mensagens, transcrever áudios e gerar áudio | EUA | idem |
| Provedor de nuvem dos agentes (a definir) | suboperador da ROV | servidores, banco de dados, cópias de segurança, registros técnicos | a definir; considerar EUA | idem, se fora do Brasil |
| Provedor de hospedagem e CDN do site (a definir, ex.: Vercel ou Cloudflare) | operador da ROV | entregar o site, proteger contra ataques, registros técnicos | EUA e rede global | idem |
| Provedor de e-mail (a definir) | operador da ROV | caixa de e-mail da ROV | a definir | idem, se fora do Brasil |
| Meta (WhatsApp) | no serviço de agente: contratada **diretamente pelo cliente**, na conta WhatsApp Business do cliente (operadora do cliente e controladora independente de alguns dados, segundo os termos da Meta); no contato com a ROV: fornecedora do canal da ROV | mensagens | EUA e outros | conforme os termos da Meta (P05) |

Nenhum fornecedor recebe autorização para usar dados de clientes finais para treinar modelos de IA (P12; Termos da Meta para a Plataforma WhatsApp Business, seção 4.7).

## 3. Atividades como controladora

### A01 — Navegação no site

| Campo | Conteúdo |
|---|---|
| Finalidade | entregar as páginas, manter o site seguro e disponível, investigar abusos |
| Titulares | visitantes do site |
| Dados | endereço IP, data e hora, página pedida, navegador e sistema (user agent), página de origem; cookies técnicos do provedor de hospedagem ou CDN, se houver |
| Fonte | coletados automaticamente pela hospedagem ao acessar o site |
| Sensíveis | não |
| Onde ficam | registros do provedor de hospedagem/CDN; a ROV não guarda cópia própria no lançamento |
| Compartilhamento | provedor de hospedagem/CDN; autoridades, só com ordem judicial (Marco Civil, art. 15, § 3º) |
| Transferência internacional | sim, possível |
| Retenção | com o provedor de hospedagem, pelo prazo da política dele (R01) |
| Segurança | HTTPS em todo o site; acesso ao painel do provedor com login individual e segundo fator |
| Alto risco | não |

### A02 — Atendimento de contatos e leads

| Campo | Conteúdo |
|---|---|
| Finalidade | responder quem procura a ROV, entender o negócio, agendar e fazer o diagnóstico, preparar e apresentar proposta |
| Titulares | contatos e leads (donos, sócios, gestores e funcionários de empresas) |
| Dados | nome, telefone, e-mail, empresa, cargo, segmento e cidade, conteúdo das mensagens (texto, áudio, imagens, arquivos), informações sobre o negócio, data e hora do contato, anotações do atendimento. Os prints de conversas da empresa com os clientes dela, enviados para o diagnóstico, não entram aqui: ver O00 |
| Fonte | o próprio titular, por WhatsApp, telefone, e-mail ou mensagem direta em rede social |
| Sensíveis | não pedidos; podem chegar se o titular enviar por conta própria (eliminados quando desnecessários) |
| Onde ficam | WhatsApp da ROV; caixa de e-mail; nuvem dos agentes, se a ROV usar o próprio agente (P08); planilha ou sistema comercial da ROV |
| Compartilhamento | Meta (WhatsApp/Instagram), provedor de e-mail, provedores de IA e nuvem (se usar o próprio agente) |
| Transferência internacional | sim |
| Retenção | 12 meses após o último contato, se não virar cliente (R02); se virar cliente, passa para A03 |
| Segurança | aparelho e contas da empresa com bloqueio e segundo fator; acesso só da equipe comercial |
| Alto risco | não |

### A03 — Contratação e gestão do contrato

| Campo | Conteúdo |
|---|---|
| Finalidade | formalizar e executar o contrato com a empresa cliente; reuniões, entregas, aceite, suporte e comunicações do contrato |
| Titulares | representantes legais, sócios, gestores e funcionários de contato do cliente |
| Dados | nome, CPF e cargo do representante que assina, e-mail, telefone, assinatura (inclusive eletrônica), mensagens e registros de reuniões, histórico de pedidos de suporte |
| Fonte | o titular ou a empresa cliente |
| Sensíveis | não |
| Onde ficam | contratos (arquivo digital), e-mail, WhatsApp, ferramenta de assinatura eletrônica (a definir) |
| Compartilhamento | provedor de e-mail, ferramenta de assinatura, contador da ROV (quando necessário) |
| Transferência internacional | possível (e-mail, assinatura) |
| Retenção | duração do contrato + 5 anos (R03) |
| Segurança | arquivos em nuvem com acesso restrito aos sócios |
| Alto risco | não |

### A04 — Faturamento, cobrança e obrigações fiscais e contábeis

| Campo | Conteúdo |
|---|---|
| Finalidade | emitir notas e cobranças, receber, cumprir obrigações fiscais e contábeis |
| Titulares | representantes do cliente; empresário individual ou MEI (quando o cliente é pessoa natural com CNPJ) |
| Dados | nome, CPF ou CNPJ, endereço, e-mail e telefone de cobrança, histórico de pagamentos |
| Fonte | a empresa cliente |
| Sensíveis | não |
| Onde ficam | sistema de emissão de notas, banco, contabilidade |
| Compartilhamento | contador, banco ou meio de cobrança, Fisco |
| Transferência internacional | não prevista |
| Retenção | pelo menos 5 anos, como manda a legislação tributária (R04) |
| Segurança | acesso restrito aos sócios e ao contador |
| Alto risco | não |

### A05 — Contas e registros de acesso ao painel

| Campo | Conteúdo |
|---|---|
| Finalidade | criar e controlar acessos ao painel do agente; segurança; guarda de registros de acesso |
| Titulares | funcionários do cliente com acesso ao painel; equipe da ROV |
| Dados | nome, e-mail, telefone, perfil de acesso, credenciais (senha guardada de forma cifrada ou login por provedor), IP, data e hora de acesso |
| Fonte | o cliente cadastra; registros automáticos |
| Sensíveis | não |
| Onde ficam | nuvem dos agentes |
| Compartilhamento | provedor de nuvem |
| Transferência internacional | possível |
| Retenção | conta: até ser removida ou até o fim do contrato; registros de acesso: 6 meses, guardados pela ROV (R01; Marco Civil, art. 15) [revisar com advogado] |
| Segurança | login individual, segundo fator recomendado ao cliente e obrigatório para a ROV, perfis de acesso |
| Alto risco | não |
| Observação | papel de controladora nesta atividade é premissa (P10) [revisar com advogado] |

### A06 — Comunicação de novidades da ROV

| Campo | Conteúdo |
|---|---|
| Finalidade | enviar conteúdos, convites e novidades da ROV |
| Titulares | contatos que pediram para receber; clientes atuais |
| Dados | nome, telefone, e-mail, empresa |
| Fonte | o titular |
| Sensíveis | não |
| Retenção | até o titular pedir para sair; depois disso, só o registro do pedido de saída |
| Observação | no lançamento não há envio em massa. Qualquer envio pelo WhatsApp segue a Política de Mensagens do WhatsApp Business (opt-in e saída) |
| Alto risco | não |

### A07 — Pedidos de titulares, autoridades e defesa de direitos

| Campo | Conteúdo |
|---|---|
| Finalidade | atender pedidos do art. 18 da LGPD, responder à ANPD e a outras autoridades, defender a ROV em processos |
| Titulares | quem faz o pedido; pessoas envolvidas em reclamações ou processos |
| Dados | nome, contato, conteúdo do pedido, documentos de verificação mínima, resposta dada |
| Retenção | 5 anos após o atendimento (R06) |
| Alto risco | não |

### A08 — Registro e resposta a incidentes de segurança

| Campo | Conteúdo |
|---|---|
| Finalidade | registrar, avaliar e comunicar incidentes (LGPD, art. 48; Res. 15/2024) |
| Dados | descrição do incidente, categorias e número de titulares afetados, medidas, comunicações |
| Retenção | mínimo 5 anos (R07) |
| Alto risco | não |

## 4. Atividades como operadora

### O00 — Diagnóstico com prints de conversas (antes do contrato)

| Campo | Conteúdo |
|---|---|
| Controladora | a empresa interessada que envia os prints (decisão D3 do orquestrador) |
| Instrumento | `termo-diagnostico-confidencialidade.md`, aceito antes do envio |
| Finalidade | entender as perguntas que chegam, o tom do atendimento e onde ele trava, para o diagnóstico e a proposta |
| Titulares | clientes e interessados da empresa; pessoas da equipe da empresa que aparecem nas conversas |
| Dados | prints de conversas: nome do perfil e número (quando não tarjados), conteúdo das mensagens, data e hora |
| Minimização | a ROV pede que nomes e números sejam escondidos sempre que possível e que conversas com dados sensíveis sejam evitadas |
| Sensíveis | não pedidos; podem aparecer (ex.: clínica). Orientação: tarjar ou descrever a situação em vez de enviar o print (P18) [revisar com advogado] |
| Onde ficam | WhatsApp e e-mail da ROV; nuvem e provedores de IA, se usados na análise (P18) |
| Compartilhamento | nenhum, além das ferramentas acima |
| Transferência internacional | possível, se a análise usar provedores de IA ou nuvem nos EUA |
| Retenção | sem contrato: até 30 dias depois da apresentação da proposta (ou do último contato, se não houver proposta); com contrato: passa ao DPA (R09) |
| Uso próprio pela ROV | proibido (inclusive treinar modelos e usar em portfólio) |

### O01 a O08 — Serviços contratados (controladora: a empresa cliente)

| Código | Atividade | Titulares | Dados | Fornecedores envolvidos |
|---|---|---|---|---|
| O01 | Atendimento automático 24h no WhatsApp do cliente: responder dúvidas, qualificar o contato | clientes finais do cliente | nome do perfil no WhatsApp, número, mensagens (texto, áudio, imagens, arquivos), transcrição de áudios, data e hora, respostas às perguntas de qualificação (interesse, necessidade, prazo, bairro ou cidade, preferências), classificação do contato | Meta (conta do cliente), provedores de IA, nuvem |
| O02 | Agendamento | clientes finais | nome, telefone, serviço, data e hora, observações | idem + ferramenta de agenda indicada pelo cliente (controlada pelo cliente) |
| O03 | Passagem para humano no mesmo número (coexistência) | clientes finais; equipe do cliente | histórico da conversa, marcação de atendimento humano | Meta (app WhatsApp Business do cliente), nuvem |
| O04 | Reconhecimento da equipe do cliente | funcionários do cliente | nome, número de telefone, função, permissões | nuvem |
| O05 | Relatórios ao dono pelo WhatsApp, inclusive em áudio | clientes finais citados; dono | resumos de conversas, nomes e números de contatos, agendamentos, pendências; áudio em voz sintética | provedores de IA, Meta, nuvem |
| O06 | Painel de controle (conteúdo) | clientes finais; equipe | conversas, contatos, agenda, indicadores | nuvem |
| O07 | Monitoramento, correção de erros e suporte | clientes finais; equipe | trechos de conversas e registros técnicos de execução do agente, acessados pela equipe da ROV só quando necessário | nuvem |
| O08 | Hospedagem do site do cliente pela ROV (provisória ou contratada) | visitantes do site do cliente | registros técnicos; dados de formulário, se o site do cliente tiver | hospedagem/CDN |

Para todas as atividades O01 a O08:

| Campo | Conteúdo |
|---|---|
| Base legal | definida pelo cliente controlador (normalmente procedimentos preliminares ou execução de contrato com o cliente final, art. 7º, V, e legítimo interesse, art. 7º, IX); a ROV trata conforme as instruções (art. 39) |
| Sensíveis | não pedidos por padrão; podem chegar espontaneamente (ex.: cliente de saúde). Se o cliente atuar em setor com dados sensíveis, isso entra no Anexo de Proteção de Dados (U05) |
| Crianças e adolescentes | não é o público previsto; o cliente deve informar se for (U06) |
| Decisão automatizada | a qualificação organiza o atendimento; não decide sozinha sobre direitos da pessoa (U07) [revisar com advogado] |
| Transferência internacional | sim (provedores de IA e, possivelmente, nuvem nos EUA) |
| Retenção | durante o contrato, ou prazo menor que o cliente definir; após o término, 30 dias para exportar, eliminação em até 30 dias depois disso e cópias de segurança em até 90 dias (R05). Nos provedores de IA, até 30 dias conforme os termos deles (R08) |
| Segurança | ver Anexo I do `anexo-protecao-de-dados-dpa.md` |
| Uso próprio pela ROV | proibido (inclusive treinar modelos) |

## 5. Pontos de atenção

1. **Alto risco** (Res. 2/2022, art. 4º): IA é critério específico. Se a base crescer muito ou houver clientes de saúde, o critério geral pode ser atingido. Reavaliar a cada 6 meses (P02).
2. **Transferência internacional**: depende de os contratos com os fornecedores conterem as cláusulas-padrão, adotadas na íntegra, ou de outro mecanismo do art. 33. Para contratos que já usavam cláusulas contratuais, o prazo de incorporação terminou em 23/08/2025 (Res. 19/2024, art. 2º, parágrafo único). Confirmar antes de publicar (P13; README).
3. **Fornecedores a definir**: nuvem, hospedagem do site, e-mail e assinatura eletrônica. Atualizar este mapa e as políticas quando forem escolhidos.
4. **Dados sensíveis espontâneos**: prever no produto um jeito de o cliente apagar conversas e de o agente não pedir esse tipo de dado.
5. **Prints do diagnóstico (O00)**: controlar a data de apresentação de cada proposta (ou do último contato, se não houver proposta) para cumprir a exclusão em 30 dias (R09).
