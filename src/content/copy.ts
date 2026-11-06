/** Trecho de texto com destaque opcional. */
export type Trecho = string | { readonly texto: string; readonly destaque: 'laranja' | 'manuscrita' };
/** Uma linha de título é uma lista de trechos. */
export type Linha = readonly Trecho[];

export const copy = {
  meta: {
    titulo: 'ROV — Agentes de IA no WhatsApp para pequenas e médias empresas',
    descricao: 'Agentes de inteligência artificial que atendem, qualificam, agendam e reativam clientes no seu WhatsApp, 24 horas por dia. Uberlândia-MG.',
  },
  header: {
    links: [
      { rotulo: 'Soluções', ancora: '#solucoes' },
      { rotulo: 'Como funciona', ancora: '#como-funciona' },
      { rotulo: 'Perguntas', ancora: '#perguntas' },
      { rotulo: 'Contato', ancora: '#contato' },
    ],
    logo: 'ROV', logoRotulo: 'ROV — início', pilula: 'Falar com a ROV', menuAbrir: 'Abrir menu', menuFechar: 'Fechar menu',
    pularConteudo: 'Pular para o conteúdo', navRotulo: 'Principal', navRotuloDireita: 'Principal, continuação', navMobileRotulo: 'Menu principal',
    mensagemWhatsApp: 'Olá! Vim pelo site da ROV e quero falar sobre um agente de IA no WhatsApp.',
  },
  capitulos: { navRotulo: 'Capítulos', inicio: 'INÍCIO' },
  ctaLeve: { texto: 'Agendar diagnóstico →' },
  conversa: { rotulo: 'Conversa de exemplo no WhatsApp', autorCliente: 'Cliente:', autorAgente: 'Agente da ROV:', tiqueCinza: 'Enviada, ainda não lida', tiqueAzul: 'Enviada e lida' },
  hero: {
    rotulo: 'Agentes de IA no WhatsApp',
    titulo: [['Quem lidera,'], ['chega ', { texto: 'primeiro.', destaque: 'laranja' }]],
    subtitulo: 'Agentes de IA no WhatsApp que respondem antes da concorrência.',
    /* Exceção à regra 5, só no hero: o Tony pediu "Quero meu agente". Os outros CTAs seguem "Agendar diagnóstico". */
    ctaPrincipal: 'Quero meu agente',
  },
  problema: {
    capitulo: 'CAP. 01 — O PROBLEMA',
    titulo: [['Seu cliente chamou às 21h47.'], [{ texto: 'Ninguém respondeu.', destaque: 'laranja' }]],
    conversa: { mensagem: 'Oi, vocês têm horário amanhã?', hora: '21:47', visto: 'visto há 14 h' },
    dores: [
      { titulo: 'O lead esfria.', texto: 'Quem pergunta e não recebe resposta logo procura outra empresa.' },
      { titulo: 'O concorrente responde antes.', texto: 'No WhatsApp, quem responde primeiro sai na frente da venda.' },
      { titulo: 'A base fica parada.', texto: 'Clientes que já compraram de você nunca mais recebem uma mensagem.' },
    ],
  },
  rovFaz: {
    capitulo: 'CAP. 02 — A ROV',
    titulo: [['A ROV responde.'], [{ texto: 'Em segundos.', destaque: 'laranja' }]],
    texto: 'Um agente de inteligência artificial treinado com as informações do seu negócio, atendendo no seu WhatsApp 24 horas por dia, todos os dias.',
    /* v12: a mesma conversa do capítulo 1 (21:47), agora respondida em segundos. Só as respostas do agente viram balões
       na tela (`icone` escolhe o ícone); as falas do cliente ficam na lista para leitor de tela. */
    conversa: [
      { autor: 'cliente', texto: 'Oi, vocês têm horário amanhã?', hora: '21:47' },
      { autor: 'agente', texto: 'Oi! Temos sim 😊 Prefere de manhã ou à tarde?', hora: '21:47', icone: 'balao' },
      { autor: 'cliente', texto: 'De manhã.', hora: '21:47' },
      { autor: 'agente', texto: 'Perfeito. Tenho 9h ou 10h30. Qual fica melhor?', hora: '21:47', icone: 'relogio' },
      { autor: 'cliente', texto: '9h.', hora: '21:48' },
      { autor: 'agente', texto: 'Agendado para amanhã às 9h ✓ Te mando um lembrete antes.', hora: '21:48', icone: 'calendario' },
    ],
    pilulasRotulo: 'O que o agente faz',
    pilulaDetalhe: 'ver o detalhe',
    detalheRotulo: 'Detalhe de cada função',
    funcoes: [
      { id: 'atende', pilula: 'Atende', titulo: 'Atende.', texto: 'Tira dúvidas e envia informações, como alguém do seu time faria.' },
      { id: 'qualifica', pilula: 'Qualifica', titulo: 'Qualifica.', texto: 'Entende o que o cliente quer e separa quem está pronto para comprar.' },
      { id: 'agenda', pilula: 'Agenda', titulo: 'Agenda.', texto: 'Marca horários e reuniões direto na sua agenda.' },
      { id: 'reativa', pilula: 'Reativa', titulo: 'Reativa.', texto: 'Chama de volta clientes antigos e contatos que pararam de responder.' },
    ],
    rodape: 'Quando o cliente precisa de uma pessoa, o agente passa a conversa para o seu time, com o resumo do que já foi falado.',
  },
  modulos: {
    titulo: [['Um agente, vários trabalhos.']],
    texto: 'Comece pelo atendimento e adicione os módulos que o seu negócio precisa.',
    paraRotulo: 'Para:',
    cards: [
      { nome: 'Pagamento em Dia', texto: 'Lembra o cliente antes do vencimento e no dia, com link ou Pix. Menos esquecimento, sem constrangimento.', para: 'mensalidades e cobranças recorrentes.' },
      { nome: 'Agenda Sem Falta + Pós-venda', texto: 'Confirma horários, reduz faltas e, depois do atendimento, faz o pós-venda e pede a avaliação.', para: 'clínicas, estética e serviços com agenda.' },
      { nome: 'Rematrícula', texto: 'Lembra alunos e responsáveis da renovação na hora certa e tira as dúvidas do processo.', para: 'escolas e cursos.' },
    ],
    ctaLeve: { texto: 'Quero ver qual combina com meu negócio', botao: 'Agendar diagnóstico' },
  },
  comoFunciona: {
    capitulo: 'CAP. 03 — COMO FUNCIONA',
    croquiRotulo: 'Croqui de uma andorinha em voo com cinco chamadas numeradas, uma para cada etapa.',
    titulo: [['Feito sob ', { texto: 'medida', destaque: 'manuscrita' }, '.']],
    /* v12 (aprovada pelo Tony): frase de apoio em itálico serifado azul, abaixo de "medida.". */
    apoio: 'Do diagnóstico ao aceite, cada agente é construído e testado com você.',
    /* Decoração do croqui (aria-hidden): cotas de desenho técnico e anotações à mão. Não são dados nem promessas. */
    cotas: { asa: '34.2', corpo: '28.6', envergadura: '42.3', cabecaLargura: '12.4', cabecaAltura: '8.7', angulo: '45°' },
    anotacoes: { contexto: 'análise de contexto', arquitetura: 'arquitetura do agente', agilidade: 'agilidade e precisão' },
    etapas: [
      { numero: '01', titulo: 'Diagnóstico', texto: 'Uma reunião para entender como seu cliente chega, o que ele pergunta e onde você perde vendas.' },
      { numero: '02', titulo: 'Construção', texto: 'Montamos o agente com as informações, o jeito de falar e as regras do seu negócio.' },
      { numero: '03', titulo: 'Teste guiado', texto: 'Você conversa com o agente e pede ajustes antes de qualquer cliente falar com ele.' },
      { numero: '04', titulo: 'Piloto', texto: 'O agente começa a atender de verdade, com acompanhamento de perto.' },
      { numero: '05', titulo: 'Aceite', texto: 'Você aprova o resultado. Só então o projeto é dado como entregue.' },
    ],
    garantias: ['O número e a conta do WhatsApp Business ficam no CNPJ da sua empresa.', 'Você não precisa entender de tecnologia.', 'Seu time continua no controle das conversas.'],
  },
  reativacao: {
    capitulo: 'CAP. 04 — REATIVAÇÃO',
    titulo: [['Quem sumiu,'], [{ texto: 'volta.', destaque: 'laranja' }]],
    texto: 'O agente chama de volta os clientes que pararam de responder — sem você levantar um dedo.',
    /* Mesmo botão do hero (pedido do Tony): "Quero meu agente" com a seta, para #contato. */
    botao: 'Quero meu agente',
  },
  solucoes: {
    capitulo: 'CAP. 05 — SOLUÇÕES',
    /* v12: o letreiro "VOE MAIS ALTO" é parte do vídeo (exceção consciente à regra 2, como o "ROV" do hero). O mesmo texto
       entra no H2 só para leitor de tela e buscador (`tituloLetreiro`); a chamada visível fica pequena, acima dos cards. */
    tituloLetreiro: 'Voe mais alto.',
    titulo: [['Escolha por onde começar.']],
    cardsRotulo: 'Três formas de começar',
    /* Nome acessível do botão de seta de cada card: "Agendar diagnóstico: Site". */
    botaoCard: 'Agendar diagnóstico',
    cards: [
      { linha: 'Linha 1', nome: 'Site', texto: 'Um site premium, rápido e pensado para transformar visitante em conversa.', para: 'Para quem precisa de uma presença profissional à altura do negócio.' },
      { linha: 'Linha 2', nome: 'Site + Agente', texto: 'O site leva o cliente para o WhatsApp e o agente atende na hora. Agente de atendimento + os módulos que você escolher.', para: 'Para quem quer captar e atender sem deixar ninguém esperando.', destaque: true, selo: 'Mais completo' },
      { linha: 'Linha 3', nome: 'Agente', texto: 'Agente de atendimento no seu WhatsApp + os módulos que você escolher.', para: 'Para quem já tem site e quer parar de perder cliente na demora.' },
    ],
    nota: 'Os valores são definidos no diagnóstico, de acordo com o que o seu negócio precisa.', botao: 'Agendar diagnóstico',
  },
  porQue: {
    capitulo: 'CAP. 06 — POR QUE A ROV',
    titulo: [['Você testa, aprova'], [{ texto: 'e só depois paga o restante.', destaque: 'laranja' }]],
    diferenciais: [
      { titulo: 'Feito sob medida, não robô genérico.', texto: 'Cada agente é construído para o seu negócio, com o seu jeito de atender.' },
      { titulo: 'Risco baixo para você.', texto: 'Uma parte na contratação e o restante só depois que você testa e aprova o agente funcionando.' },
      { titulo: 'Tudo no seu nome.', texto: 'Conta e número do WhatsApp Business ficam no CNPJ da sua empresa. O que é seu continua seu.' },
      { titulo: 'Gente de verdade por trás.', texto: 'Atendemos de Uberlândia-MG, com acompanhamento direto de quem construiu o seu agente.' },
    ],
    tabela: {
      legenda: 'Comparação entre a ROV, um chatbot de menu e a contratação de um atendente',
      sim: 'Sim',
      nao: 'Não',
      colunas: ['', 'ROV', 'Chatbot de menu', 'Contratar atendente'],
      linhas: [
        { criterio: 'Atende 24 horas, todos os dias', valores: ['✓', '✓', 'Só no horário de trabalho'] },
        { criterio: 'Entende perguntas livres, não só opções de menu', valores: ['✓', '✗', '✓'] },
        { criterio: 'Construído e ajustado para o seu negócio', valores: ['✓ Feito por nós', 'Você configura', 'Você treina'] },
        { criterio: 'Folha, férias e substituição', valores: ['Não tem', 'Não tem', 'Tem'] },
        { criterio: 'Passa a conversa para uma pessoa quando precisa', valores: ['✓', 'Depende', '—'] },
      ],
    },
  },
  prova: {
    titulo: [['Não acredite na gente.'], [{ texto: 'Teste.', destaque: 'laranja' }]],
    demo: { titulo: 'Demo ao vivo', texto: 'Converse agora com o agente da ROV. Pergunte o que quiser — ele responde como responderia ao seu cliente.', botao: 'Falar com nosso agente agora', mensagemWhatsApp: 'Oi! Quero ver como o agente da ROV funciona.' },
    projetos: { titulo: 'Projetos entregues', segmento: 'Segmento', verProjeto: 'Ver projeto' },
    cases: { titulo: 'Cases', cliente: 'Cliente', segmento: 'Segmento', desafio: 'Desafio', solucao: 'O que foi feito', resultado: 'Resultado' },
    fundador: { frase: 'Quem constrói o seu agente é quem atende você.', cargo: 'Fundador da ROV', cidade: 'Uberlândia-MG' },
  },
  praQuem: {
    capitulo: 'CAP. 07 — PRA QUEM É', titulo: [['Falamos não'], [{ texto: 'mais do que sim.', destaque: 'laranja' }]],
    sim: { titulo: 'É pra você se:', itens: ['Seu negócio vende ou atende pelo WhatsApp.', 'Você perde cliente por demora para responder.', 'Você tem uma base de clientes que poderia comprar de novo.', 'Você quer um atendimento que soe como a sua empresa.'] },
    nao: { titulo: 'Não é pra você se:', itens: ['Você quer um robô genérico pronto em uma hora.', 'Ainda não chegam clientes pelo seu WhatsApp.', 'Você espera resultado sem participar do diagnóstico e do teste.'] },
  },
  perguntas: {
    capitulo: 'CAP. 08 — PERGUNTAS', titulo: [['Antes de você ', { texto: 'perguntar', destaque: 'manuscrita' }, '.']],
    itens: [
      { pergunta: 'Quanto custa?', resposta: 'Depende do que o seu negócio precisa: volume de conversas, módulos e integrações. Por isso o valor é definido no diagnóstico, numa reunião rápida e sem compromisso.' },
      { pergunta: 'Preciso trocar o número do meu WhatsApp?', resposta: 'Na maioria dos casos, não. No diagnóstico avaliamos a melhor forma de conectar o agente ao seu número, sempre com a conta do WhatsApp Business no CNPJ da sua empresa.' },
      { pergunta: 'E se o cliente quiser falar com uma pessoa?', resposta: 'O agente passa a conversa para o seu time, com o resumo do que já foi falado.' },
      { pergunta: 'Em quanto tempo fica pronto?', resposta: 'Depende do escopo. O prazo é combinado no diagnóstico, já com as etapas de construção, teste guiado e piloto.' },
      { pergunta: 'E se não funcionar como eu espero?', resposta: 'Por isso existem o teste guiado e o piloto: você testa e pede ajustes antes do aceite. O restante do pagamento só acontece depois que você aprova.' },
      { pergunta: 'Preciso entender de tecnologia?', resposta: 'Não. A gente cuida da parte técnica. Você só precisa conhecer o seu negócio — e isso você já conhece.' },
      { pergunta: 'Quem paga as mensagens da Meta?', resposta: 'O custo cobrado pela Meta vai direto no cartão da sua empresa, sem intermediário e sem margem nossa.' },
      // REVISAR COM O TONY
      { pergunta: 'E os dados dos meus clientes?', resposta: 'As conversas ficam na conta do WhatsApp Business da sua empresa. Usamos só o necessário para o atendimento, seguindo a LGPD.' },
    ],
  },
  contato: {
    capitulo: 'CAP. 09 — CONTATO', ancora: 'contato', titulo: [['Vamos conversar?']],
    texto: '30 minutos, sem compromisso. Você sai da reunião com um diagnóstico do seu atendimento, mesmo que não feche com a gente.',
    campos: { nome: { rotulo: 'Seu nome', placeholder: 'Seu nome' }, whatsapp: { rotulo: 'Seu WhatsApp', placeholder: '(34) 99999-9999' }, negocio: { rotulo: 'O que sua empresa vende?' } },
    botao: 'Agendar diagnóstico', nota: 'Usamos seus dados só para entrar em contato sobre o diagnóstico.',
    sucesso: 'Pronto! Abrimos o WhatsApp para você confirmar.',
    enviando: 'Abrindo o WhatsApp…',
    erros: { nome: 'Diga como podemos te chamar.', whatsapp: 'Digite um WhatsApp com DDD, por exemplo (34) 99999-9999.', negocio: 'Conte em poucas palavras o que sua empresa vende.' },
    mensagemWhatsApp: 'Oi! Sou {nome}, minha empresa vende {negocio}. Quero agendar um diagnóstico. Meu WhatsApp: {whatsapp}',
    alternativa: { texto: 'Prefere falar direto?', link: 'Chamar no WhatsApp →', mensagem: 'Olá! Vim pelo site da ROV e quero conversar.' },
    privacidadeLink: 'Política de privacidade',
  },
  rodape: {
    links: [
      { rotulo: 'Soluções', ancora: '#solucoes' }, { rotulo: 'Como funciona', ancora: '#como-funciona' },
      { rotulo: 'Perguntas', ancora: '#perguntas' }, { rotulo: 'Contato', ancora: '#contato' },
      { rotulo: 'Instagram', ancora: 'instagram' }, { rotulo: 'Política de privacidade', ancora: '/privacidade' },
    ],
    linhaLegal: '{razaoSocial} · CNPJ {cnpj} · {cidade} · {email}', privacidade: 'Política de privacidade',
    rotulo: 'Rodapé', navRotulo: 'Links do rodapé',
  },
} as const;
