// Dados do site: números, links, CNPJ e flags. Nada disso fica hard-coded em componente.
// Os dados reais da empresa vêm de rov.config.json (fonte única, na raiz).
import rov from '../../rov.config.json';

export interface PortfolioItem {
  name: string;
  segment: string;
  image: string;
  url?: string;
}

export interface CaseItem {
  client: string;
  segment: string;
  challenge: string;
  solution: string;
  result: string;
}

/** Só dígitos, com DDI (ex.: 5534999973777). */
const contactNumber = rov.telefoneE164.replace(/\D/g, '');

// TODO Tony: WhatsApp do agente de demonstração. Vazio = os botões de demo usam o WhatsApp de contato.
const demoAgentNumber = '';

export const site = {
  domain: rov.siteUrl,
  marca: 'ROV Soluções Inteligentes',
  razaoSocial: rov.razaoSocial,
  cnpj: rov.cnpj,
  endereco: rov.enderecoCompleto,
  cidade: `${rov.cidade}-${rov.uf}`,
  email: rov.email,
  emailPrivacidade: rov.emailPrivacidade,
  telefone: rov.telefone,
  contactNumber,
  demoAgentNumber: demoAgentNumber || contactNumber,
  demoAgentConfigurado: demoAgentNumber !== '',
  instagram: '', // TODO Tony: link do Instagram. Vazio = o link não aparece no rodapé.
  /** Webhook opcional do formulário (variável de ambiente pública, sem segredo). */
  leadWebhook: (import.meta.env.PUBLIC_LEAD_WEBHOOK as string | undefined) ?? '',
  founder: { name: 'Abner', role: 'Fundador da ROV', photo: '' }, // TODO Tony: foto real (nunca gerada por IA)
  portfolio: [] as PortfolioItem[],
  cases: [] as CaseItem[],
};

/** Blocos de prova aparecem só quando há conteúdo real. */
export const flags = {
  mostrarPortfolio: site.portfolio.length > 0,
  mostrarCases: site.cases.length > 0,
  mostrarInstagram: site.instagram !== '',
  mostrarFotoFundador: site.founder.photo !== '',
};

/** Link wa.me com a mensagem codificada na URL. */
export function linkWhatsApp(numero: string, mensagem?: string): string {
  const base = `https://wa.me/${numero.replace(/\D/g, '')}`;
  return mensagem ? `${base}?text=${encodeURIComponent(mensagem)}` : base;
}

/** Troca marcadores {chave} de um template pelos valores dados. */
export function preencher(template: string, valores: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (marcador, chave: string) => valores[chave] ?? marcador);
}
