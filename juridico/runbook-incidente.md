> RASCUNHO, revisar com advogado

# Runbook de resposta a incidentes de segurança com dados pessoais

**Versão** v0.1 · **Data** 24/10/2026 · Base: LGPD, arts. 46 a 48; Res. CD/ANPD 15/2024 (conferida no texto oficial). Método: skill `lgpd-incident-response`, modo preparatório.

## 1. O que é incidente

Qualquer evento adverso **confirmado** que comprometa a confidencialidade, a integridade, a disponibilidade ou a autenticidade de dados pessoais (Res. 15/2024, art. 3º, XII). Exemplos no contexto da ROV:

- chave de API de provedor de IA ou da nuvem exposta (em repositório, mensagem, print);
- agente envia a um cliente final dados de outro cliente final, ou dados de um cliente da ROV aparecem para outro cliente;
- alguém de fora acessa o painel ou o banco de dados;
- celular da ROV com o WhatsApp comercial perdido ou roubado sem bloqueio;
- conta WhatsApp Business de um cliente sequestrada enquanto integrada ao agente;
- instrução maliciosa enviada ao agente (prompt injection) que faz ele revelar dados;
- exclusão ou perda de conversas e agendamentos sem cópia de segurança;
- incidente comunicado por um fornecedor (Anthropic, OpenAI, nuvem, hospedagem, Meta).

## 2. Quem faz o quê

| Papel | Quem | Contato |
|---|---|---|
| Coordenador do incidente | encarregado; até a indicação, o sócio-administrador | [nome, telefone] |
| Técnico responsável | [nome] | [telefone] |
| Advogado | [nome / escritório] | [telefone, e-mail] |
| Comunicação com clientes | sócio responsável pela conta | [nome] |

Manter esta tabela atualizada e impressa ou salva fora dos sistemas da ROV.

## 3. Dois papéis, duas obrigações

| A ROV é... | Dados afetados | Quem comunica ANPD e titulares | O que a ROV deve fazer |
|---|---|---|---|
| **Controladora** | visitantes, contatos, clientes da ROV, contas e registros do painel (A01 a A08) | **a ROV** | avaliar e, se for o caso, comunicar ANPD e titulares em **3 dias úteis** (Res. 15/2024, arts. 6º e 9º) |
| **Operadora** | dados tratados pelo agente para um cliente (O01 a O08) e prints de conversas recebidos no diagnóstico, antes do contrato (O00) | **o cliente** ou a **empresa interessada** que enviou os prints (controladores) | avisar o cliente (ou a empresa interessada) sem demora e em até **24 horas** da confirmação, ajudar e não comunicar terceiros em nome dele sem autorização (DPA, cláusula 8; termo de diagnóstico, item 6.2) |

Os dois papéis podem coexistir no mesmo incidente (ex.: invasão da nuvem expõe contas do painel e conversas de clientes).

Decisão P03: a ROV **não** usa o prazo em dobro de pequeno porte (Res. 15/2024, art. 6º, § 8º, e art. 9º, § 6º). Trabalha sempre com 3 dias úteis.

## 4. Linha do tempo

O relógio legal começa quando a ROV **sabe que o incidente afetou dados pessoais** (Res. 15/2024, art. 6º, § 1º). Anotar esse momento com data, hora e fuso.

### Hora 0 — Detecção

- [ ] Abrir registro do incidente (modelo no item 8) com: quem detectou, como, data e hora.
- [ ] Acionar coordenador e técnico imediatamente, por telefone.
- [ ] Não apagar nada. Não discutir o caso em grupos abertos.

### Até 4 horas — Contenção

- [ ] Revogar e trocar chaves de API, senhas e tokens envolvidos.
- [ ] Bloquear o acesso indevido (desativar usuário, fechar porta, tirar rota do ar).
- [ ] Se o agente estiver vazando dados: **pausar o agente** dos clientes afetados; o número continua funcionando no app WhatsApp Business do cliente (coexistência).
- [ ] Celular perdido: bloquear e apagar remotamente; desconectar sessões do WhatsApp em outros aparelhos.
- [ ] Preservar evidências: exportar registros, capturas de tela, horários.
- [ ] Acionar o fornecedor envolvido pelo canal de segurança dele.

### Até 24 horas — Avaliação e aviso aos clientes

- [ ] Quais dados, de quais titulares, quantos (estimativa), de quais clientes.
- [ ] Há crianças, adolescentes ou idosos? Dados sensíveis, financeiros, de autenticação, sob sigilo? Larga escala?
- [ ] Causa provável.
- [ ] **Avisar cada cliente afetado** (operadora), com o modelo do item 9.1, mesmo com informação incompleta.
- [ ] Aplicar o teste do item 5 para os dados em que a ROV é controladora.
- [ ] Registrar por escrito a decisão de comunicar ou não, com os motivos.

### Até 3 dias úteis — Comunicação (quando a ROV é controladora e o teste der "sim")

- [ ] **ANPD**: formulário eletrônico no site da ANPD (Res. 15/2024, art. 6º, § 4º), enviado pelo encarregado com documento que comprove o vínculo com a ROV, ou por representante com procuração (art. 6º, §§ 5º e 6º). Conteúdo: item 9.2.
- [ ] **Titulares**: comunicação direta e individual (WhatsApp, e-mail, telefone ou carta), em linguagem simples (art. 9º, § 1º). Conteúdo: item 9.3.
- [ ] Se não der para avisar individualmente: aviso no site, nas redes sociais e nos canais de atendimento, com fácil visualização, por **no mínimo 3 meses** (art. 9º, § 3º).
- [ ] Em até 3 dias úteis depois do prazo de comunicação aos titulares: juntar ao processo na ANPD a declaração de que os titulares foram avisados e por quais meios (art. 9º, § 4º).

### Até 20 dias úteis da comunicação — Complemento

- [ ] Complementar a comunicação à ANPD, de forma fundamentada, com o que a investigação revelou (art. 6º, § 3º).
- [ ] Atender pedidos de informação da ANPD (art. 8º).

### Depois — Correção e aprendizado

- [ ] Corrigir a causa; revisar o Anexo I do DPA.
- [ ] Reunião de lições aprendidas em até 15 dias; atualizar este runbook.
- [ ] Fechar o registro.

## 5. Teste: precisa comunicar ANPD e titulares? (Res. 15/2024, art. 5º)

Comunicar quando as **duas** respostas forem "sim":

1. O incidente **pode afetar significativamente** interesses e direitos fundamentais dos titulares? (Ex.: pode impedir o uso de um serviço, causar dano material ou moral, discriminação, roubo de identidade, exposição.)
2. Envolve **pelo menos um** destes: (I) dados sensíveis; (II) dados de crianças, adolescentes ou idosos; (III) dados financeiros; (IV) dados de autenticação em sistemas (logins, senhas, tokens); (V) dados sob sigilo legal, judicial ou profissional; (VI) dados em larga escala.

Se só uma for "sim" ou nenhuma: não comunicar, mas **registrar** (item 8). Na dúvida, falar com o advogado no mesmo dia.

## 6. Deveres da ROV como operadora (resumo do DPA)

- Avisar o cliente em até 24 horas da confirmação, com o que souber, e complementar depois.
- Dar ao cliente as informações de que ele precisa para comunicar a ANPD e os titulares em 3 dias úteis: natureza e categoria dos dados, número de titulares (separando crianças, adolescentes e idosos, se houver), medidas de segurança antes e depois, riscos, datas, causa, medidas para reduzir os efeitos, identificação da ROV como operadora.
- Conter, investigar e preservar evidências.
- Não falar com a ANPD, com titulares ou com a imprensa em nome do cliente sem autorização dele.
- Registrar o incidente também no registro da ROV.
- Se o incidente veio de um suboperador (Anthropic, OpenAI, nuvem), cobrar dele as informações e repassar ao cliente.

## 7. Prazos em um quadro

| Ação | Prazo | Fonte |
|---|---|---|
| Aviso da ROV ao cliente (ROV operadora) | até 24 horas da confirmação | DPA, cláusula 8.1 |
| Comunicação à ANPD (ROV controladora) | 3 dias úteis do conhecimento de que dados pessoais foram afetados | Res. 15/2024, art. 6º |
| Comunicação aos titulares | 3 dias úteis, mesmo marco | Res. 15/2024, art. 9º |
| Declaração de comunicação aos titulares | 3 dias úteis após o fim do prazo acima | Res. 15/2024, art. 9º, § 4º |
| Aviso público, se não der para avisar um a um | no mínimo 3 meses no ar | Res. 15/2024, art. 9º, § 3º |
| Complemento à ANPD | até 20 dias úteis da comunicação | Res. 15/2024, art. 6º, § 3º |
| Guarda do registro do incidente | mínimo 5 anos | Res. 15/2024, art. 10 |

## 8. Registro de incidente (obrigatório para todos, comunicados ou não)

Conteúdo mínimo do art. 10, § 1º, da Res. 15/2024. Guardar por 5 anos.

```
INC-AAAA-NNN
Data e hora em que a ROV soube do incidente:
Data e hora em que soube que dados pessoais foram afetados:
Papel da ROV: controladora / operadora (clientes: ...)
Descrição geral e circunstâncias:
Natureza e categoria dos dados afetados:
Número de titulares afetados (crianças / adolescentes / idosos):
Avaliação de risco e possíveis danos (teste do item 5):
Medidas de correção e mitigação:
Comunicação feita? Para quem, quando, por qual meio e com qual conteúdo:
Se não comunicado, motivos:
Clientes avisados (ROV operadora), data e hora:
Responsável pelo registro:
```

## 9. Modelos

### 9.1. Aviso da ROV ao cliente (ROV operadora)

> **Assunto: Aviso de incidente de segurança — [nome do cliente] — INC-[número]**
>
> Olá, [nome]. Identificamos em [data e hora] um incidente de segurança que afetou dados pessoais tratados pelo agente da [empresa do cliente].
>
> **O que aconteceu**: [descrição curta].
> **Quando**: ocorreu em [data, se conhecida]; confirmamos em [data e hora].
> **Dados e pessoas afetados**: [tipos de dados]; cerca de [número] pessoas [há / não há indícios de crianças, adolescentes ou idosos].
> **O que já fizemos**: [medidas].
> **Riscos que vemos**: [riscos].
> **O que sugerimos**: [medidas para o cliente].
>
> Como controladora, a [empresa do cliente] avalia se precisa comunicar a ANPD e os titulares em até 3 dias úteis (Resolução CD/ANPD nº 15/2024). Vamos mandar novas informações até [data e hora]. Contato direto: [nome, telefone].

### 9.2. Comunicação à ANPD (ROV controladora) — 12 informações (Res. 15/2024, art. 6º, § 2º)

1. Natureza e categoria dos dados pessoais afetados.
2. Número de titulares afetados, separando crianças, adolescentes e idosos, quando houver.
3. Medidas técnicas e de segurança usadas antes e depois do incidente.
4. Riscos e possíveis impactos aos titulares.
5. Motivos da demora, se a comunicação passar de 3 dias úteis.
6. Medidas adotadas ou a adotar para reverter ou reduzir os efeitos.
7. Data do incidente, se possível, e data em que a ROV soube.
8. Dados do encarregado ou de quem representa a ROV.
9. Identificação da ROV e, se for o caso, declaração de agente de pequeno porte.
10. Identificação do operador, quando houver.
11. Descrição do incidente e causa principal, se identificada.
12. Total de titulares cujos dados são tratados nas atividades afetadas.

### 9.3. Comunicação ao titular (ROV controladora) — 7 informações (Res. 15/2024, art. 9º)

> Olá, [nome]. Aqui é a ROV. Queremos avisar sobre um incidente de segurança que envolveu seus dados.
>
> **O que foi afetado**: [dados, em linguagem simples].
> **Como protegíamos esses dados**: [medidas].
> **Riscos para você**: [riscos].
> **O que fizemos e vamos fazer**: [medidas].
> **Quando soubemos**: [data].
> **O que recomendamos**: [ex.: desconfiar de mensagens pedindo dados ou pagamentos em nome da ROV].
> [Se houve atraso: por que o aviso demorou.]
>
> Dúvidas: [e-mail de privacidade], WhatsApp (34) 99997-3777. Você também pode procurar a ANPD (www.gov.br/anpd).

## 10. Exercício anual (simulação)

Uma vez por ano, simular um dos casos do item 1, cronometrar o tempo até o aviso ao cliente (meta: menos de 24 horas) e até a decisão de comunicar a ANPD (meta: menos de 2 dias úteis). Registrar o resultado e atualizar este runbook.
