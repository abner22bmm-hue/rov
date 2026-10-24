// Conteúdo do grid inicial do Instagram da ROV (12 posts). Fonte única para imagens, legendas e calendário.
// Sem preços, sem clientes ou resultados inventados; demonstrações levam o selo "exemplo ilustrativo".
// Capas em 4 layouts que se alternam na grade: blocos (P01, P07), citação (P03 âmbar, P09 claro), número (P06, P10), lista (P04, P12); Reels com foto.
export const WHATS = '(34) 99997-3777';

export const POSTS = [
  { id: 'p01', tipo: 'carrossel', titulo: 'Prazer, ROV', foto: 'ig-vitrine', slides: [
    { l: 'blocos', marca: true, h: 'Prazer, ROV.', b: 'Inteligência artificial para pequenas e médias empresas brasileiras.' },
    { l: 'texto', k: 'O nome', h: 'Rov, em hebraico, quer dizer abundância.', b: 'É o que queremos para quem toca um negócio de verdade: mais tempo, atendimento melhor e menos oportunidade perdida.' },
    { l: 'texto', k: 'Missão', h: 'Levar às PMEs o impacto que a IA já tem no mundo.', b: 'Com a melhor qualidade de serviço possível, do primeiro contato ao acompanhamento.' },
    { l: 'texto', k: 'O que fazemos', h: 'Agentes de IA e sites.', b: 'Agentes que atendem no WhatsApp. Sites claros e rápidos. Os dois juntos, quando fizer sentido para o seu negócio.' },
    { l: 'cta', h: 'Vamos conversar?', b: `Agende um diagnóstico pelo WhatsApp ${WHATS}.` },
  ] },
  { id: 'p02', tipo: 'reel', titulo: 'A luz acesa', reel: 'r1' },
  { id: 'p03', tipo: 'unico', titulo: 'Nossa visão', foto: 'ig-luminaria', slides: [
    { l: 'citacao', cor: 'amber', k: 'Nossa visão', h: 'Ser a maior empresa de inteligência artificial para pequenas e médias empresas do Brasil.' },
  ] },
  { id: 'p04', tipo: 'carrossel', titulo: 'O que um agente de IA faz no seu WhatsApp', slides: [
    { l: 'lista', cor: 'light', k: 'Agente de IA', h: 'O que um agente de IA faz no seu WhatsApp?', b: 'Três coisas, sem mistério.', itens: ['Responde na hora.', 'Agenda.', 'Sabe a hora de chamar alguém.'] },
    { l: 'texto', k: '1', h: 'Responde na hora.', b: 'Dúvidas frequentes, endereço, horários e formas de atendimento, com as informações que você aprovou.' },
    { l: 'chat', k: 'Exemplo ilustrativo', msgs: [
      ['c', 'Oi, vocês atendem no sábado?'],
      ['a', 'Olá! Atendemos aos sábados pela manhã. Quer que eu veja um horário para você?'],
      ['c', 'Quero, de manhã cedo.'],
      ['a', 'Tenho dois horários livres no início da manhã. Qual prefere?'],
    ] },
    { l: 'texto', k: '2', h: 'Agenda.', b: 'Oferece os horários livres e confirma o atendimento, sem ninguém da equipe parar o que está fazendo.' },
    { l: 'texto', k: '3', h: 'Sabe a hora de chamar alguém.', b: 'Quando o assunto pede uma pessoa, o agente passa a conversa para a sua equipe, com um resumo do que foi dito.' },
    { l: 'cta', h: 'Quer ver como ficaria no seu negócio?', b: `Agende um diagnóstico pelo WhatsApp ${WHATS}.` },
  ] },
  { id: 'p05', tipo: 'reel', titulo: 'Atendimento no WhatsApp', reel: 'r2' },
  { id: 'p06', tipo: 'unico', titulo: 'Quem responde?', slides: [
    { l: 'numero', cor: 'dark', pre: 'Seu cliente escreve às', n: '22h', h: 'Quem responde?', b: 'Um agente de IA da ROV pode atender no seu WhatsApp a qualquer hora, do jeito da sua empresa.' },
  ] },
  { id: 'p07', tipo: 'carrossel', titulo: 'Site + agente de IA', foto: 'ig-mesa-dupla', slides: [
    { l: 'blocos', h: 'Site + agente de IA.', b: 'O que muda quando os dois trabalham juntos.', pares: [['O site', 'apresenta.', 'site'], ['O agente', 'conversa.', 'chat']] },
    { l: 'texto', k: 'O site', h: 'Apresenta.', b: 'Quem você é, o que oferece e onde está. Claro e rápido no celular.' },
    { l: 'texto', k: 'O agente', h: 'Conversa.', b: 'Quem chega pelo site vai direto para o WhatsApp e é atendido na hora.' },
    { l: 'texto', k: 'Juntos', h: 'Nada fica sem resposta.', b: 'Contato fora do horário não espera até o dia seguinte para ser atendido.' },
    { l: 'cta', h: 'Seu site e seu atendimento, trabalhando juntos.', b: `Agende um diagnóstico pelo WhatsApp ${WHATS}.` },
  ] },
  { id: 'p08', tipo: 'reel', titulo: 'Site que trabalha junto', reel: 'r3' },
  { id: 'p09', tipo: 'unico', titulo: 'Nossa missão', foto: 'ig-atelie', slides: [
    { l: 'citacao', cor: 'light', k: 'Nossa missão', h: 'Trazer para as pequenas e médias empresas brasileiras o impacto que a inteligência artificial já está tendo no mundo, com a melhor qualidade de serviço possível.', small: true },
  ] },
  { id: 'p10', tipo: 'carrossel', titulo: 'Como trabalhamos', slides: [
    { l: 'numero', cor: 'light', n: '3', h: 'Como trabalhamos.', b: 'Três etapas, com você em todas elas.', itens: ['Diagnóstico', 'Implantação', 'Acompanhamento'] },
    { l: 'texto', k: 'Etapa 1', h: 'Diagnóstico.', b: 'Uma conversa para entender como o seu atendimento funciona hoje e onde ele pode melhorar.' },
    { l: 'texto', k: 'Etapa 2', h: 'Implantação.', b: 'Configuramos o agente e o site com as informações do seu negócio. Você valida o agente em um teste guiado e em um piloto, antes do aceite.' },
    { l: 'texto', k: 'Etapa 3', h: 'Acompanhamento.', b: 'Revisamos as conversas, ajustamos respostas e evoluímos junto com a sua operação.' },
    { l: 'cta', h: 'A proposta é apresentada em reunião, depois do diagnóstico.', b: `Agende pelo WhatsApp ${WHATS}.` },
  ] },
  { id: 'p11', tipo: 'reel', titulo: 'Como a ROV trabalha', reel: 'r4' },
  { id: 'p12', tipo: 'unico', titulo: 'Agende um diagnóstico', slides: [
    { l: 'lista', cor: 'amber', numerado: true, k: 'Próximo passo', h: 'Agende um diagnóstico.', itens: [`Mande uma mensagem pelo WhatsApp ${WHATS}.`, 'Conversamos sobre como o seu atendimento funciona hoje.', 'A proposta é apresentada em reunião.'] },
  ] },
];

// Reels: 3 clipes de 5 s (Kling 4.0) com crossfade de 0,5 s + cartão final tipográfico de 3 s.
export const REELS = {
  r1: { titulo: 'A luz acesa', clipes: ['f2-hero-9x16-t2', 'f3-luz-acesa-t1', 'f7-porta-acesa-t1'], legendas: [
    'São 22h. Sua loja já fechou.',
    'Um cliente manda mensagem perguntando sobre o horário de atendimento.',
    'Quem responde?',
    'Com a ROV, um agente de IA responde na hora, do jeito da sua empresa.',
  ] },
  r2: { titulo: 'Atendimento no WhatsApp', clipes: ['f4-atendimento-t1', 'f8-agenda-t1', 'f6-processo-t1'], legendas: [
    'O que um agente de IA faz no seu WhatsApp?',
    'Responde dúvidas com as informações que você aprovou.',
    'Oferece horários e agenda o atendimento.',
    'Quando precisa de uma pessoa, chama a sua equipe.',
  ] },
  r3: { titulo: 'Site que trabalha junto', clipes: ['f5-site-t1', 'f10-notebook-t1', 'f9-showroom-t1'], legendas: [
    'Seu site traz o contato.',
    'O agente de IA responde na hora.',
    'Sem formulário esquecido na caixa de entrada.',
    'Site e agente, feitos para trabalhar juntos.',
  ] },
  r4: { titulo: 'Como a ROV trabalha', clipes: ['f12-fachada-manha-t1', 'f6-processo-t1', 'f2-hero-9x16-t2'], capa: 'f6-processo-t1', legendas: [
    'Como a ROV trabalha.',
    'Diagnóstico: entendemos o seu atendimento hoje.',
    'Implantação: configuramos agente e site com você.',
    'Acompanhamento: ajustamos com base nas conversas.',
  ] },
};
export const FIM = { h: 'Agentes de IA e sites para pequenas e médias empresas.', b: `Agende um diagnóstico pelo WhatsApp ${WHATS}` };
