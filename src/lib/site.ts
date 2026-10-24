// Dados da empresa: única fonte é rov.config.json (raiz do repositório).
import rov from '../../rov.config.json';

export const config = rov;
export type RovConfig = typeof rov;

/** Link wa.me com mensagem pronta (sem backend). */
export function whatsapp(mensagem?: string): string {
  return mensagem ? `${rov.whatsappUrl}?text=${encodeURIComponent(mensagem)}` : rov.whatsappUrl;
}

export const mensagens = {
  geral: 'Olá! Vim pelo site da ROV e gostaria de conversar.',
  diagnostico: 'Olá! Vim pelo site da ROV e gostaria de agendar uma reunião de diagnóstico.',
  site: 'Olá! Vim pelo site da ROV e quero conversar sobre um site para a minha empresa.',
  agente: 'Olá! Vim pelo site da ROV e quero conversar sobre um agente de IA no WhatsApp da minha empresa.',
  combo: 'Olá! Vim pelo site da ROV e quero conversar sobre site e agente de IA juntos.',
  agenteAtendimento: 'Olá! Vim pelo site da ROV e quero saber mais sobre o Agente de Atendimento no WhatsApp.',
} as const;

export const links = {
  whatsapp: whatsapp(mensagens.geral),
  diagnostico: whatsapp(mensagens.diagnostico),
  telefone: `tel:${rov.telefoneE164}`,
  email: `mailto:${rov.email}`,
};

export const navegacao = [
  { href: '/solucoes/', rotulo: 'Soluções' },
  { href: '/agentes/', rotulo: 'Agentes' },
  { href: '/sobre/', rotulo: 'Sobre' },
  { href: '/contato/', rotulo: 'Contato' },
];

export const textos = {
  visao: 'Ser a maior empresa de inteligência artificial para pequenas e médias empresas do Brasil.',
  missao:
    'Trazer para as pequenas e médias empresas brasileiras o impacto que a inteligência artificial já está tendo no mundo, com a melhor qualidade de serviço possível.',
};

/** URL absoluta a partir de um caminho do site. */
export function absoluta(caminho: string): string {
  return new URL(caminho, rov.siteUrl).href;
}
