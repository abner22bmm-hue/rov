> RASCUNHO, revisar com advogado

# Encarregado pelo tratamento de dados pessoais (DPO) — nota para a ROV

**Data** 24/10/2026 · Fontes: LGPD, arts. 5º, VIII, e 41; Res. CD/ANPD 2/2022, arts. 3º, 4º e 11; Res. CD/ANPD 18/2024 (todas conferidas no texto oficial, ver `FONTES.md`).

## 1. Resposta curta

- **A ROV é obrigada a indicar encarregado?** Como controladora, a regra geral é sim (LGPD, art. 41). Há uma dispensa para agentes de tratamento de pequeno porte (Res. 2/2022, art. 11), mas ela só vale se a ROV (a) for microempresa, empresa de pequeno porte ou startup dentro dos limites de receita e (b) **não** fizer tratamento de alto risco (Res. 2/2022, art. 3º). Como os agentes usam IA, que é "tecnologia emergente ou inovadora" (art. 4º, II, "a"), a dispensa depende de o tratamento não ser em larga escala nem capaz de afetar significativamente direitos (art. 4º, I). Hoje isso é defensável, mas pode deixar de ser com o crescimento. [revisar com advogado]
- **Como operadora** (nos agentes), indicar encarregado é facultativo e conta como boa prática de governança (Res. 18/2024, art. 6º).
- **Recomendação: indicar formalmente um encarregado agora.** Custo baixo, evita discutir o enquadramento, conta como boa prática (Res. 2/2022, art. 11, § 2º; Res. 18/2024, art. 6º) e é esperado por clientes empresariais que vão assinar o Anexo de Proteção de Dados.
- **Se decidir não indicar agora**, a ROV continua obrigada a manter um canal de comunicação com o titular (Res. 2/2022, art. 11, § 1º; Res. 18/2024, art. 3º, § 3º). O canal publicado nas políticas é o e-mail de privacidade, com WhatsApp e telefone como alternativas.

## 2. Quem pode ser

- Pessoa natural (sócio, funcionário ou alguém de fora) ou pessoa jurídica (Res. 18/2024, art. 12).
- Não precisa de certificação nem registro em entidade (art. 14).
- Precisa se comunicar com titulares e com a ANPD em português, de forma clara (art. 13).
- **Conflito de interesse** (arts. 18 a 21): pode haver conflito se o encarregado também toma as decisões estratégicas sobre o tratamento (art. 19, § 1º, II). Em empresa pequena, é comum o sócio acumular. Duas saídas:
  1. indicar um sócio ou funcionário, registrar por escrito a avaliação de conflito e as medidas para reduzi-lo (art. 21, parágrafo único, II); ou
  2. contratar um encarregado externo (pessoa ou empresa), o que elimina a discussão.
- Indicar também um substituto para ausências (art. 4º).

## 3. Como indicar (passo a passo)

1. **Ato formal**: documento escrito, datado e assinado pelo administrador da ROV, dizendo quem é o encarregado, as formas de atuação e as atividades (Res. 18/2024, art. 3º e § 1º). Guardar; só é entregue à ANPD se ela pedir (art. 3º, § 2º). Modelo no item 6.
2. **Avaliação de conflito de interesse**: declaração do indicado (art. 20) e registro da conclusão.
3. **Meios**: dar tempo, acesso direto aos sócios e às áreas, e autonomia técnica (art. 10).
4. **Divulgação no site**, em local de destaque e fácil acesso (art. 9º): nome completo (ou nome empresarial e nome do responsável, se for pessoa jurídica) e meios de contato que permitam exercer direitos e receber comunicações da ANPD (art. 9º, §§ 1º e 2º). Onde: seção "Canal de privacidade" da Política de Privacidade, que volta a se chamar "Canal de privacidade e encarregado", e, de preferência, também no rodapé do site.
5. **Canal**: e-mail de privacidade (`emailPrivacidade` em `rov.config.json`, hoje igual a contato@rov.ia.br). Recomenda-se uma caixa dedicada, como privacidade@rov.ia.br, quando o domínio for registrado. Mudar o valor no `rov.config.json` atualiza todas as páginas do site.
6. **Rotina**: o encarregado acompanha pedidos de titulares (prazo de 15 dias), incidentes (runbook), revisão semestral do ROPA e dos fornecedores.

## 4. O que precisa mudar no site quando houver encarregado

**Situação em 24/10/2026 (rodada de correções 1, achado M4)**: o encarregado não foi indicado e não existe chave para o nome dele em `rov.config.json`. Para não anunciar um encarregado sem nome, a seção da Política de Privacidade passou a se chamar só **"Canal de privacidade"**. A decisão é do dono e deve ser tomada **antes do lançamento**; a recomendação deste documento continua sendo indicar agora (item 1).

O renderizador do site só aceita tokens que existem em `rov.config.json`. Quando o encarregado for indicado, há duas opções para o orquestrador ou o dono:

- **Opção A (recomendada)**: criar a chave `encarregado` em `rov.config.json` (ex.: `"encarregado": "Nome Completo"`), voltar o título da seção para "Canal de privacidade e encarregado" e incluir a linha "Encarregado: `{{encarregado}}`" (Res. 18/2024, art. 9º). O arquivo `rov.config.json` está fora da pasta do jurídico; a mudança precisa ser feita pelo orquestrador ou pelo agente do site.
- **Opção B**: escrever o nome direto no arquivo `content/legal/politica-de-privacidade.md`.

Enquanto nada disso é feito, a política informa apenas o canal de privacidade, o que atende a Res. 2/2022, art. 11, § 1º, **se** a ROV estiver de fato dispensada. [revisar com advogado]

## 5. Atividades do encarregado (Res. 18/2024, arts. 15 e 16)

- Receber reclamações e comunicações de titulares, esclarecer e tomar providências.
- Receber comunicações da ANPD, encaminhar internamente e indicar quem representa a ROV em processos.
- Orientar sócios, funcionários e contratados.
- Ajudar no registro e na comunicação de incidentes, no ROPA, em relatórios de impacto, em contratos com fornecedores e clientes, em transferências internacionais e na adoção de privacidade desde a concepção nos produtos.

O encarregado não responde pessoalmente perante a ANPD pela conformidade da ROV; a responsabilidade é da empresa (Res. 18/2024, arts. 11 e 17).

## 6. Modelo de ato de indicação

> **ATO DE INDICAÇÃO DE ENCARREGADO PELO TRATAMENTO DE DADOS PESSOAIS**
>
> A ROV SOLUÇÕES EM SERVIÇOS LTDA, CNPJ 55.420.123/0001-73, com sede na Rua Paraná, 130, Loja Comércio, Tibery, Uberlândia-MG, CEP 38.405-026, por seu administrador abaixo assinado, nos termos do art. 41 da Lei nº 13.709/2018 e da Resolução CD/ANPD nº 18/2024, **indica** como encarregado pelo tratamento de dados pessoais [NOME COMPLETO / NOME EMPRESARIAL E RESPONSÁVEL], [qualificação], e como substituto [NOME COMPLETO].
>
> **Forma de atuação**: [interna / externa], com dedicação de [__] horas semanais, acesso direto à administração e autonomia técnica.
>
> **Atividades**: as do art. 41, § 2º, da LGPD e dos arts. 15 e 16 da Resolução CD/ANPD nº 18/2024, incluindo o atendimento aos titulares pelo canal [e-mail de privacidade], o acompanhamento do registro de operações, do plano de resposta a incidentes e dos contratos com operadores.
>
> **Conflito de interesse**: o indicado declarou [não haver conflito / a situação X, mitigada por Y], conforme declaração anexa.
>
> Uberlândia-MG, [data].
>
> ______________________________ [nome do administrador]
>
> Ciente: ______________________________ [nome do encarregado]
