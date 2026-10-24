// Roteiros dos Reels em motion design. Mesma mensagem e mesmo texto dos Reels originais (conteudo.mjs),
// reorganizado em uma ideia por cena. Sem preços, sem clientes ou resultados inventados.
//
// Campos:
//   post       pasta de destino em instagram/posts/ (prefixo pNN)
//   titulo     pergunta/título opcional: entra no topo durante a vinheta e fica como cabeçalho do 1º clipe, saindo junto
//              com o 1º item (o 1º item entra em ~2,3 s). Em todos os Reels o arco do logo vira a porta do 1º clipe.
//   cenas[]    um clipe Kling (midia-originais/video/<clipe>.mp4, 5 s) por ideia; beat = { k: rótulo, h: título Fraunces, b: apoio }
//              transicao: 'porta' (arco) ou 'painel' (faixa grafite); sem o campo, alterna painel/porta
//              foco: transform-origin do push-in lento (padrão '50% 50%')
//   capa       clipe e instante (s) do quadro usado em capa-motion.jpg
import { WHATS } from '../conteudo.mjs';

export const CTA = { b: 'Agende um diagnóstico pelo WhatsApp', fone: WHATS };

export const ROTEIROS = {
  r1: {
    post: 'p02', titulo_reel: 'A luz acesa',
    cenas: [
      { clipe: 'f7-porta-acesa-t1', beat: { h: 'São 22h.', b: 'Sua loja já fechou.' } },
      { clipe: 'f4-atendimento-t1', beat: { b: 'Um cliente manda mensagem perguntando sobre o horário de atendimento.' } },
      { clipe: 'f3-luz-acesa-t1', beat: { h: 'Quem responde?' } },
      { clipe: 'f2-hero-9x16-t2', beat: { b: 'Com a ROV, um agente de IA responde na hora, do jeito da sua empresa.' } },
    ],
    capa: { clipe: 'f2-hero-9x16-t2', t: 1.5 },
  },
  r2: {
    post: 'p05', titulo_reel: 'Atendimento no WhatsApp',
    titulo: { h: 'O que um agente de IA faz no seu WhatsApp?' },
    cenas: [
      { clipe: 'f4-atendimento-t1', beat: { k: '1 de 3', b: 'Responde dúvidas com as informações que você aprovou.' } },
      { clipe: 'f8-agenda-t1', beat: { k: '2 de 3', b: 'Oferece horários e agenda o atendimento.' } },
      { clipe: 'f6-processo-t1', beat: { k: '3 de 3', b: 'Quando precisa de uma pessoa, chama a sua equipe.' } },
    ],
    capa: { clipe: 'f4-atendimento-t1', t: 2.0 },
  },
  r3: {
    post: 'p08', titulo_reel: 'Site que trabalha junto',
    cenas: [
      { clipe: 'f5-site-t1', beat: { h: 'Seu site traz o contato.', b: 'O agente de IA responde na hora.' } },
      { clipe: 'f10-notebook-t1', beat: { b: 'Sem formulário esquecido na caixa de entrada.' } },
      // rodada 2: a sala de showroom (f9) saiu; a conversa no celular liga o site (f5, f10) ao agente
      { clipe: 'f4-atendimento-t1', beat: { b: 'Site e agente, feitos para trabalhar juntos.' } },
    ],
    capa: { clipe: 'f5-site-t1', t: 2.0 },
  },
  r4: {
    post: 'p11', titulo_reel: 'Como a ROV trabalha',
    titulo: { h: 'Como a ROV trabalha.' },
    cenas: [
      { clipe: 'f6-processo-t1', beat: { k: 'Etapa 1', h: 'Diagnóstico.', b: 'Entendemos o seu atendimento hoje.' } },
      { clipe: 'f10-notebook-t1', beat: { k: 'Etapa 2', h: 'Implantação.', b: 'Configuramos agente e site com você.' } },
      { clipe: 'f12-fachada-manha-t1', beat: { k: 'Etapa 3', h: 'Acompanhamento.', b: 'Ajustamos com base nas conversas.' } },
    ],
    capa: { clipe: 'f6-processo-t1', t: 1.5 },
  },
};
