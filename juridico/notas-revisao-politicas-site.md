> RASCUNHO, revisar com advogado

# Notas de revisão das políticas do site

**Data** 24/10/2026 · Uso interno, **não publicar**.

As notas para o advogado e para a equipe que antes ficavam em comentários HTML dentro de `content/legal/*.md` foram movidas para cá (decisão D4 do orquestrador, achado A4 da revisão independente). Comentários HTML chegavam ao código-fonte público das páginas. Nos arquivos do site ficou só a marca `<!-- RASCUNHO, revisar com advogado -->`.

Regra daqui em diante: **nenhuma nota interna nos arquivos de `content/legal/`**. Toda dúvida, pendência ou admissão vai para este arquivo, com a seção da página a que se refere.

## 1. Política de Privacidade (`politica-de-privacidade.md`)

| Seção | Nota | Referência |
|---|---|---|
| Quais dados tratamos e por quê | Os registros técnicos de acesso ao site ficam com o provedor de hospedagem, pelo prazo da política dele. A ROV não promete guarda própria de 6 meses para o site estático (decisão D7). Se o advogado entender que o art. 15 do Marco Civil se aplica ao site institucional, a ROV terá de ligar a retenção ou exportação de registros no provedor e o texto volta a prometer 6 meses. [revisar com advogado] | PREMISSAS R01; FONTES §1 e §7 |
| Quais dados tratamos e por quê | Leads e representantes de empresas: base passou a ser legítimo interesse (art. 7º, IX); art. 7º, V só quando o titular é parte (MEI, empresário individual). Mesmo critério em A02 e A03 (achado M6). [revisar com advogado] | `bases-legais.md` §1 e §2 |
| Quais dados tratamos e por quê | Painel e agentes: registros de acesso guardados 6 meses pela ROV (Marco Civil, art. 15), porque o painel é aplicação da própria ROV. [revisar com advogado] | PREMISSAS R01, P10 |
| Prints de conversas enviados para o diagnóstico | Papéis da decisão D3: empresa interessada controladora, ROV operadora só para o diagnóstico. A base legal para a empresa repassar os prints é dela (provavelmente legítimo interesse para avaliar o próprio atendimento). Dados sensíveis não podem ter legítimo interesse como base: por isso a orientação é evitar prints com dados de saúde e tarjar nomes e números. Termo a ser aceito antes do envio: `termo-diagnostico-confidencialidade.md`. [revisar com advogado] | PREMISSAS P18, R09 |
| Prints de conversas enviados para o diagnóstico | "Podemos usar as ferramentas listadas em Com quem compartilhamos" cobre o caso de a ROV usar provedores de IA ou nuvem para analisar os prints. Se a ROV decidir analisar só manualmente, a frase pode sair. [confirmar] | PREMISSAS P18 |
| Dados que tratamos para empresas clientes | Papel da ROV como controladora das contas e registros do painel. Decisão automatizada e art. 20 da LGPD. [revisar com advogado] | PREMISSAS P10, U07 |
| Com quem compartilhamos | Atualizar a tabela quando os provedores de nuvem, hospedagem e e-mail forem escolhidos. Termos da Anthropic e da OpenAI conferidos em 24/10/2026. | PREMISSAS P07; FONTES §5 |
| Transferência internacional de dados | O texto diz que a ROV transfere com base nas cláusulas-padrão da ANPD ou em outro mecanismo válido do art. 33, sem afirmar que algo já foi assinado (decisão D5). **Antes de publicar**: confirmar ou adotar as cláusulas-padrão com Anthropic, OpenAI, hospedagem, nuvem e e-mail. O prazo para incorporar as cláusulas-padrão aos contratos que já usavam cláusulas contratuais venceu em 23/08/2025 (Res. 19/2024, art. 2º, parágrafo único: 12 meses da publicação, em 23/08/2024). As cláusulas valem só se adotadas na íntegra e sem alteração (Res. 19/2024, art. 16). Se um fornecedor não aceitar, o advogado escolhe outro fundamento do art. 33 (a hipótese do inciso IX está anotada em `bases-legais.md` §3) e este item passa a nomear o mecanismo real. [revisar com advogado] | PREMISSAS P13; FONTES §2 |
| Transferência internacional de dados | Pedido da íntegra das cláusulas: Res. 19/2024, art. 17, caput (dever) e § 1º (15 dias). Informações em destaque: art. 17, § 2º. | FONTES §2 |
| Canal de privacidade | A seção se chamava "Canal de privacidade e encarregado" sem nomear ninguém (achado M4). Passou a "Canal de privacidade" até a decisão do dono. Se o encarregado for indicado (recomendado em `encarregado.md`), criar a chave `encarregado` em `rov.config.json` (fora da pasta do jurídico), voltar o título para "Canal de privacidade e encarregado" e publicar o nome com o token `{{encarregado}}` (Res. 18/2024, art. 9º). Se não for indicado, o texto atual só basta se a dispensa da Res. 2/2022, art. 11, se aplicar à ROV. [revisar com advogado] | `encarregado.md` §4; PREMISSAS P04 |
| Segurança | As medidas listadas precisam existir antes da publicação. [confirmar com a equipe técnica] | PREMISSAS U09 |
| Crianças e adolescentes | Aplicação do ECA Digital (Lei 15.211/2025) a agentes de clientes com público infantil ou adolescente. [revisar com advogado] | PREMISSAS U06 |

## 2. Termos de Uso (`termos-de-uso.md`)

| Seção | Nota | Referência |
|---|---|---|
| Propriedade intelectual | Proteção autoral de imagens geradas por IA e uso de fontes tipográficas com licença OFL (créditos, se necessários). [revisar com advogado] | PREMISSAS C13 |
| Lei aplicável e foro | Foro de eleição (CPC, art. 63, § 1º, redação da Lei 14.879/2024) e proteção de quem for consumidor. [revisar com advogado] | FONTES §1 |

## 3. Política de Cookies (`politica-de-cookies.md`)

| Seção | Nota | Referência |
|---|---|---|
| O que usamos hoje | Depois de escolher o provedor de hospedagem ou CDN, confirmar quais cookies técnicos ele grava (nome, finalidade, duração) e incluir na tabela. Confirmar com o SITE que não há fontes, vídeos ou scripts de terceiros. Referência de boa prática: Guia orientativo da ANPD "Cookies e proteção de dados pessoais" (out/2022, fonte secundária). [revisar com advogado] | PREMISSAS P14, P15; FONTES §3 |

## 4. Instruções de Exclusão de Dados (`exclusao-de-dados.md`)

| Seção | Nota | Referência |
|---|---|---|
| Para que serve esta página | O texto diz que a ROV "informará" a página à Meta, porque ainda não há app registrado (achado B8). **Publicar só depois** de registrar o domínio rov.ia.br, criar a caixa de e-mail e, se houver app, informar esta URL no painel da Meta: a Meta exige URL pública que funcione. | PREMISSAS P16, P17 |
| Passo a passo | Requisitos da Meta para "Data Deletion Instructions URL" conferidos em 24/10/2026: a política de privacidade explica como pedir exclusão e esta página dá o passo a passo; não há callback automático no lançamento. | FONTES §4; PREMISSAS P16 |
| O que apagamos | Confirmar com a equipe técnica o ciclo de cópias de segurança de 90 dias. [confirmar] | PREMISSAS R05 |
| O que pode ser mantido | Registros do site com o provedor de hospedagem; registros do painel e dos agentes por 6 meses (decisão D7). [revisar com advogado] | PREMISSAS R01 |

## 5. Política de Uso Aceitável (`uso-aceitavel.md`)

| Seção | Nota | Referência |
|---|---|---|
| Regras do WhatsApp | Regras conferidas na Política de Mensagens do WhatsApp Business e nos Termos da Meta para a Plataforma WhatsApp Business, versões exibidas com data de 23/09/2026. Reconferir antes de publicar, porque a Meta muda essas regras com frequência. O reconhecimento automático de "sair" e "parar" depende do produto. [confirmar com a equipe técnica] | FONTES §4; PREMISSAS U02 |
| Usos proibidos | Itens 8, 9, 11 e 14 refletem regras da Meta (Política de Mensagens: bens restritos, setores regulamentados e uso político; Termos da Plataforma WhatsApp Business, seção 4.7). Item 13: LGPD, art. 20. | FONTES §4 |
