// Dados da empresa: única fonte é rov.config.json (raiz do repositório).
import rov from '../../rov.config.json';

// N5: os valores viram href, mailto, tel, JSON-LD e tokens {{chave}} das páginas legais.
// O build falha se algum valor fugir do formato esperado (ex.: "javascript:", "data:", quebra de linha).
const URL_HTTPS = /^https:\/\/[A-Za-z0-9.-]+(?::\d+)?(?:\/[A-Za-z0-9._~%\/-]*)?$/;
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const E164 = /^\+[1-9]\d{7,14}$/;
const DOMINIO = /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/;

export function validarConfig(c: Record<string, unknown>): void {
  const erros: string[] = [];
  for (const [chave, valor] of Object.entries(c)) {
    // Quebras de linha, tabulações e outros caracteres de controle (inclusive U+2028/U+2029).
    if (typeof valor === 'string' && /[\u0000-\u001f\u007f\u2028\u2029]/.test(valor)) erros.push(`"${chave}" tem quebra de linha ou caractere de controle`);
  }
  const conferir = (chave: string, re: RegExp, formato: string) => {
    const v = c[chave];
    if (typeof v !== 'string' || !re.test(v)) erros.push(`"${chave}" precisa ser ${formato} (recebido: ${JSON.stringify(v)})`);
  };
  conferir('siteUrl', URL_HTTPS, 'URL https:// sem consulta nem âncora');
  conferir('whatsappUrl', URL_HTTPS, 'URL https:// sem consulta nem âncora (ex.: https://wa.me/55...)');
  conferir('email', EMAIL, 'um e-mail');
  conferir('emailPrivacidade', EMAIL, 'um e-mail');
  conferir('telefoneE164', E164, 'telefone E.164 (ex.: +5534999999999)');
  conferir('dominio', DOMINIO, 'um domínio (ex.: rov.ia.br)');
  if (erros.length) throw new Error(`[config] rov.config.json inválido:\n- ${erros.join('\n- ')}`);
}

validarConfig(rov as Record<string, unknown>);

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

/** Nota da etapa de diagnóstico com prints (D3): mesma nas Linhas 2 e 3. */
export const notaPrints = {
  nota: 'Antes do envio, você aceita um termo curto de confidencialidade. Esconda nomes e números de telefone sempre que puder e evite dados sensíveis, como os de saúde. Os prints servem só ao diagnóstico.',
  notaLink: {
    href: '/legal/politica-de-privacidade/#prints-de-conversas-enviados-para-o-diagnostico',
    rotulo: 'Política de Privacidade',
  },
};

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
