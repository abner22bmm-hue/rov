# SPEC — seções e texto final

Página única. Cada seção fica "pousada" sobre um keyframe do vídeo de fundo (o último quadro do trecho que chega nela; ver `docs/MOTION.md`); entre uma seção e a próxima, o trecho de vídeo correspondente é tocado pelo scroll (detalhes em `MOTION.md`). Todo o texto abaixo vai para `src/content/copy.ts` exatamente como está. Trechos entre `*asteriscos*` são a palavra de destaque (laranja ou manuscrita, conforme indicado).

## Visão geral

| # | Seção | Etapa do funil | Keyframe | Trecho que chega nela | Tema do texto |
| --- | --- | --- | --- | --- | --- |
| 1 | Hero | Atenção | L0-inicio | L0 (loop) | claro sobre azul |
| — | Transição | Atenção | S1-fim | S1 | — |
| 2 | O problema | Interesse | S2-fim (+ loop L2) | S1b + S2 | definido pelo manifest |
| 3A | O que a ROV faz | Interesse | S3-fim | S3 | manifest |
| 3B | Módulos | Interesse | S4-fim | S4 | manifest |
| 4 | Como funciona | Interesse | K5 | S5 | manifest |
| 5 | Soluções | Interesse → Desejo | K6 | S6 | manifest |
| 6 + 7 | Por que a ROV + Prova | Desejo | K7 | S7 | manifest |
| 8 + 9 | Pra quem é + Perguntas | Desejo → Ação | K8 | S8 | manifest |
| 10 | CTA final | Ação | K9 | S9 | manifest |
| — | Rodapé | Ação | F | LF (loop) | manifest |

**CTA contínuo:** o botão "Falar com a ROV" fica fixo no header. A cada duas seções há um CTA leve em linha ("Agendar diagnóstico →"). Quem se convenceu cedo não precisa rolar até o fim.

## Header (fixo)

- Esquerda: `Soluções` · `Como funciona` (âncoras).
- Centro: logo "ROV" (wordmark provisório).
- Direita: `Perguntas` · `Contato` · botão pílula **Falar com a ROV** (abre o WhatsApp de contato).
- Sobre capítulos azuis: links brancos, pílula branca com texto laranja. Sobre capítulos claros: links `--ink`, pílula laranja com texto branco.
- Mobile: logo à esquerda, pílula à direita, menu em gaveta.

Lateral esquerda (desktop): **navegação de capítulos** (efeito 5 do `MOTION.md`).

---

## 1. Hero — Atenção

Gera no cliente: *"Que bonito, isso é sério e é pra mim."*

- Fundo: loop L0 (3 andorinhas voando, nuvens passando). Pôster: `assets/keyframes/from-video/L0-inicio.png`.
- "ROV" gigante em serifa fina atravessando a largura da tela, com as andorinhas passando na frente e atrás das letras (efeito 0).
- Rótulo pequeno: `Agentes de IA no WhatsApp`
- H1: **Quem lidera, chega *primeiro*.** (`primeiro.` em laranja)
- Subtítulo: Agentes de inteligência artificial que respondem seu cliente no WhatsApp em segundos, a qualquer hora — antes da concorrência.
- Botão principal: **Agendar diagnóstico** → âncora `#contato`
- Botão secundário (contorno): **Falar com nosso agente agora** → WhatsApp do agente de demonstração
- Indicador de scroll: `role para ver como`
- Efeito 1 (anéis de sinal) saindo da andorinha guia.

## 2. O problema — Interesse

Gera: *"Isso acontece comigo."*

- Fundo: a andorinha desce das nuvens (S1b + S2) e pousa no fio; enquanto a seção está na tela, toca o loop L2 (andorinha no fio coçando a asa). Entrada e saída do loop com a nuvem de meio-tom curta (ver `MOTION.md`).

- Rótulo: `CAP. 01 — O PROBLEMA`
- H2: **Seu cliente chamou às 21h47.** / ***Ninguém respondeu.*** (segunda linha em laranja)
- Componente visual em HTML (não no vídeo): um card de conversa estilo WhatsApp, com a mensagem do cliente "Oi, vocês têm horário amanhã?" às 21:47, dois tiques cinza e nenhuma resposta. Um indicador "visto há 14 h" aparece com o scroll.
- Três cards de dor:
  - **O lead esfria.** Quem pergunta e não recebe resposta logo procura outra empresa.
  - **O concorrente responde antes.** No WhatsApp, quem responde primeiro sai na frente da venda.
  - **A base fica parada.** Clientes que já compraram de você nunca mais recebem uma mensagem.

## 3A. O que a ROV faz — Interesse

Gera: *"Dá pra resolver."*

- Rótulo: `CAP. 02 — A ROV`
- H2: **A ROV responde.** / ***Em segundos.*** (segunda linha em laranja)
- Texto: Um agente de inteligência artificial treinado com as informações do seu negócio, atendendo no seu WhatsApp 24 horas por dia, todos os dias.
- Componente visual: a mesma conversa da seção 2, agora respondida. As mensagens do agente entram uma a uma conforme o scroll:
  1. Cliente: "Oi, vocês têm horário amanhã?"
  2. Agente: "Oi! Temos sim 😊 Prefere de manhã ou à tarde?"
  3. Cliente: "De manhã."
  4. Agente: "Perfeito. Tenho 9h ou 10h30. Qual fica melhor?"
  5. Cliente: "9h."
  6. Agente: "Agendado para amanhã às 9h ✓ Te mando um lembrete antes."
- Quatro funções (cards com ícone simples de linha):
  - **Atende.** Tira dúvidas e envia informações, como alguém do seu time faria.
  - **Qualifica.** Entende o que o cliente quer e separa quem está pronto para comprar.
  - **Agenda.** Marca horários e reuniões direto na sua agenda.
  - **Reativa.** Chama de volta clientes antigos e contatos que pararam de responder.
- Linha de rodapé da seção: Quando o cliente precisa de uma pessoa, o agente passa a conversa para o seu time, com o resumo do que já foi falado.

## 3B. Módulos — Interesse

Gera: *"Cresce junto com o meu negócio."*

- H2: **Um agente, vários trabalhos.**
- Texto: Comece pelo atendimento e adicione os módulos que o seu negócio precisa.
- Três cards de módulo. Cada card, ao entrar na tela, corresponde a uma andorinha que se junta à formação em V do vídeo (o vídeo mostra o bando se formando; o card entra sincronizado):
  - **Pagamento em Dia** — Lembra o cliente antes do vencimento e no dia, com link ou Pix. Menos esquecimento, sem constrangimento. *Para:* mensalidades e cobranças recorrentes.
  - **Agenda Sem Falta + Pós-venda** — Confirma horários, reduz faltas e, depois do atendimento, faz o pós-venda e pede a avaliação. *Para:* clínicas, estética e serviços com agenda.
  - **Rematrícula** — Lembra alunos e responsáveis da renovação na hora certa e tira as dúvidas do processo. *Para:* escolas e cursos.
- Importante: o texto do Pagamento em Dia fala **só** de lembrete antes e no dia do vencimento. Nada de cobrança depois do vencimento.

CTA leve: `Quero ver qual combina com meu negócio → Agendar diagnóstico`

## 4. Como funciona — Interesse

Gera: *"É simples e eu não perco o controle."*

- Rótulo: `CAP. 03 — COMO FUNCIONA`
- H2: **Feito sob *medida*.** (`medida` manuscrita em laranja, efeito 6)
- Visual: croqui técnico em SVG de uma andorinha em voo, desenhado em linha fina conforme o scroll (efeito 7), com 5 chamadas numeradas ligadas a partes do pássaro:
  - **01 Diagnóstico** — Uma reunião para entender como seu cliente chega, o que ele pergunta e onde você perde vendas.
  - **02 Construção** — Montamos o agente com as informações, o jeito de falar e as regras do seu negócio.
  - **03 Teste guiado** — Você conversa com o agente e pede ajustes antes de qualquer cliente falar com ele.
  - **04 Piloto** — O agente começa a atender de verdade, com acompanhamento de perto.
  - **05 Aceite** — Você aprova o resultado. Só então o projeto é dado como entregue.
- Três garantias em linha:
  - O número e a conta do WhatsApp Business ficam no CNPJ da sua empresa.
  - Você não precisa entender de tecnologia.
  - Seu time continua no controle das conversas.

## 4B. Reativação — Interesse

Gera: *"Quem some não está perdido."*

- Fundo: o vídeo S5 (o croqui da andorinha vira uma andorinha real voando sobre a cidade) termina e o **último quadro fica parado** atrás da seção: céu azul, uma andorinha voando e duas pousadas no fio. O texto ocupa o céu livre do canto superior esquerdo, com escurecimento esfumado só atrás dele.
- Rótulo: `CAP. 04 — REATIVAÇÃO` · âncora `#reativacao`
- H2: **Quem sumiu,** / ***volta.*** (segunda linha em laranja; mesmo estilo grande e pesado do título do hero)
- Texto: O agente chama de volta os clientes que pararam de responder — sem você levantar um dedo.
- Botão principal (o mesmo do hero, com a seta →): **Quero meu agente** → âncora `#contato`

## 5. Soluções — Interesse → Desejo

Gera: *"Tem a opção certa pra mim."*

- Rótulo: `CAP. 05 — SOLUÇÕES`
- H2: **Escolha por onde começar.**
- Três cards de vidro:
  - **Linha 1 · Site** — Um site premium, rápido e pensado para transformar visitante em conversa. *Para quem precisa de uma presença profissional à altura do negócio.*
  - **Linha 2 · Site + Agente** — O site leva o cliente para o WhatsApp e o agente atende na hora. Agente de atendimento + os módulos que você escolher. *Para quem quer captar e atender sem deixar ninguém esperando.* (card em destaque, borda laranja fina, selo "Mais completo")
  - **Linha 3 · Agente** — Agente de atendimento no seu WhatsApp + os módulos que você escolher. *Para quem já tem site e quer parar de perder cliente na demora.*
- Nota: Os valores são definidos no diagnóstico, de acordo com o que o seu negócio precisa.
- Botão: **Agendar diagnóstico**

## 6. Por que a ROV — Desejo

Gera: *"É a escolha óbvia e o risco é baixo."*

- Rótulo: `CAP. 06 — POR QUE A ROV`
- H2: **Você testa, aprova** / ***e só depois paga o restante.***
- Quatro diferenciais:
  - **Feito sob medida, não robô genérico.** Cada agente é construído para o seu negócio, com o seu jeito de atender.
  - **Risco baixo para você.** Uma parte na contratação e o restante só depois que você testa e aprova o agente funcionando.
  - **Tudo no seu nome.** Conta e número do WhatsApp Business ficam no CNPJ da sua empresa. O que é seu continua seu.
  - **Gente de verdade por trás.** Atendemos de Uberlândia-MG, com acompanhamento direto de quem construiu o seu agente.
- Tabela comparativa (cabeçalho: ` ` | **ROV** | Chatbot de menu ("digite 1, digite 2") | Contratar atendente):

| | ROV | Chatbot de menu | Contratar atendente |
| --- | --- | --- | --- |
| Atende 24 horas, todos os dias | ✓ | ✓ | Só no horário de trabalho |
| Entende perguntas livres, não só opções de menu | ✓ | ✗ | ✓ |
| Construído e ajustado para o seu negócio | ✓ Feito por nós | Você configura | Você treina |
| Folha, férias e substituição | Não tem | Não tem | Tem |
| Passa a conversa para uma pessoa quando precisa | ✓ | Depende | — |

Mobile: a tabela vira três cards empilhados, ROV primeiro.

## 7. Prova — Desejo

Gera: *"Funciona, e outros já confiaram."*

- H2: **Não acredite na gente.** / ***Teste.***
- **Bloco A — Demo ao vivo (sempre visível, é a peça mais importante do site):** card grande: "Converse agora com o agente da ROV. Pergunte o que quiser — ele responde como responderia ao seu cliente." Botão **Falar com nosso agente agora** → `wa.me/{DEMO_AGENT_NUMBER}?text=Oi! Quero ver como o agente da ROV funciona.`
- **Bloco B — Projetos entregues:** grade de cards vinda de `config.portfolio[]` (nome, segmento, imagem, link). Se a lista estiver vazia, o bloco não aparece.
- **Bloco C — Cases:** componente pronto para `config.cases[]` (cliente, segmento, desafio, o que foi feito, resultado). Lista vazia = bloco escondido. **Nunca preencher com exemplo inventado.**
- **Bloco D — Quem está por trás:** "Quem constrói o seu agente é quem atende você." Nome de `config.founder.name` (padrão: "Abner"), cargo "Fundador da ROV", cidade "Uberlândia-MG". Foto de `config.founder.photo`; se vazia, mostra só o texto (nunca gerar rosto com IA).

## 8. Pra quem é — Desejo

Gera: *"Eles são seletivos, então vale mais."*

- Rótulo: `CAP. 07 — PRA QUEM É`
- H2: **Falamos não** / ***mais do que sim.***
- Coluna **É pra você se:**
  - Seu negócio vende ou atende pelo WhatsApp.
  - Você perde cliente por demora para responder.
  - Você tem uma base de clientes que poderia comprar de novo.
  - Você quer um atendimento que soe como a sua empresa.
- Coluna **Não é pra você se:**
  - Você quer um robô genérico pronto em uma hora.
  - Ainda não chegam clientes pelo seu WhatsApp.
  - Você espera resultado sem participar do diagnóstico e do teste.

## 9. Perguntas — Desejo → Ação

Gera: *"Não tenho mais motivo pra não falar com eles."*

- Rótulo: `CAP. 08 — PERGUNTAS`
- H2: **Antes de você *perguntar*.** (`perguntar` manuscrita, efeito 6)
- Acordeão em cards de vidro com parallax (efeito 8). Um aberto por vez, acessível por teclado (`<details>`/`<summary>` ou ARIA equivalente):
  1. **Quanto custa?** Depende do que o seu negócio precisa: volume de conversas, módulos e integrações. Por isso o valor é definido no diagnóstico, numa reunião rápida e sem compromisso.
  2. **Preciso trocar o número do meu WhatsApp?** Na maioria dos casos, não. No diagnóstico avaliamos a melhor forma de conectar o agente ao seu número, sempre com a conta do WhatsApp Business no CNPJ da sua empresa.
  3. **E se o cliente quiser falar com uma pessoa?** O agente passa a conversa para o seu time, com o resumo do que já foi falado.
  4. **Em quanto tempo fica pronto?** Depende do escopo. O prazo é combinado no diagnóstico, já com as etapas de construção, teste guiado e piloto.
  5. **E se não funcionar como eu espero?** Por isso existem o teste guiado e o piloto: você testa e pede ajustes antes do aceite. O restante do pagamento só acontece depois que você aprova.
  6. **Preciso entender de tecnologia?** Não. A gente cuida da parte técnica. Você só precisa conhecer o seu negócio — e isso você já conhece.
  7. **Quem paga as mensagens da Meta?** O custo cobrado pela Meta vai direto no cartão da sua empresa, sem intermediário e sem margem nossa.
  8. **E os dados dos meus clientes?** As conversas ficam na conta do WhatsApp Business da sua empresa. Usamos só o necessário para o atendimento, seguindo a LGPD. *(marcar no `copy.ts` com `// REVISAR COM O TONY`)*

## 10. CTA final — Ação

Gera: *"É um passo pequeno e fácil."*

- Rótulo: `CAP. 09 — CONTATO` · âncora `#contato`
- H2: **Vamos conversar?**
- Texto: 30 minutos, sem compromisso. Você sai da reunião com um diagnóstico do seu atendimento, mesmo que não feche com a gente.
- Formulário-constelação (efeito 9), três campos:
  - `Seu nome` (obrigatório)
  - `Seu WhatsApp` (obrigatório, máscara brasileira `(34) 99999-9999`)
  - `O que sua empresa vende?` (obrigatório)
  - Botão: **Agendar diagnóstico**
  - Nota abaixo: Usamos seus dados só para entrar em contato sobre o diagnóstico.
- Envio: se `PUBLIC_LEAD_WEBHOOK` estiver definido, faz `POST` JSON `{nome, whatsapp, negocio, origem: "site", data}`; em seguida (ou se não houver webhook) abre `wa.me/{CONTACT_NUMBER}` com a mensagem: "Oi! Sou {nome}, minha empresa vende {negocio}. Quero agendar um diagnóstico. Meu WhatsApp: {whatsapp}". Estado de sucesso: "Pronto! Abrimos o WhatsApp para você confirmar."
- Alternativa: Prefere falar direto? **Chamar no WhatsApp** →

## Rodapé

- Fundo: loop LF (andorinha pousada no fio, crepúsculo). Pôster: `assets/keyframes/F.png` quando existir.
- "ROV" gigante em serifa fina na largura da tela.
- Links: Soluções · Como funciona · Perguntas · Contato · Instagram · Política de privacidade
- Linha legal: `ROV Soluções Inteligentes · CNPJ {config.cnpj} · Uberlândia-MG` · `contato@rov.ia.br`
- Página `/privacidade` simples, com texto provisório marcado `// REVISAR COM O TONY`.

## `src/config/site.ts` (placeholders a criar)

```ts
export const site = {
  domain: "https://rov.ia.br",
  contactNumber: "55XXXXXXXXXXX",     // TODO Tony: WhatsApp comercial
  demoAgentNumber: "55XXXXXXXXXXX",   // TODO Tony: WhatsApp do agente de demonstração
  cnpj: "XX.XXX.XXX/0001-XX",         // TODO Tony
  email: "contato@rov.ia.br",
  instagram: "https://instagram.com/", // TODO Tony
  founder: { name: "Abner", role: "Fundador da ROV", photo: "" },
  portfolio: [] as Array<{ name: string; segment: string; image: string; url?: string }>,
  cases: [] as Array<{ client: string; segment: string; challenge: string; solution: string; result: string }>,
};
```

## SEO

- `<title>`: ROV — Agentes de IA no WhatsApp para pequenas e médias empresas
- `description`: Agentes de inteligência artificial que atendem, qualificam, agendam e reativam clientes no seu WhatsApp, 24 horas por dia. Uberlândia-MG.
- Open Graph com imagem 1200×630 gerada a partir do K0 (aqui pode ter texto, pois é imagem de compartilhamento).
- JSON-LD `Organization` + `LocalBusiness` (Uberlândia-MG, sem telefone até o Tony preencher).
- Um único `<h1>`. Headings em ordem. Texto real em HTML, legível sem JavaScript.
- `sitemap.xml` e `robots.txt`.
