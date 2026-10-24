// Portfólio de agentes: content/agents.json (o dono adiciona agentes sem mexer no código).
// O esquema está documentado no README. O build falha com mensagem clara se faltar campo.
import dados from '../../content/agents.json';

export interface Capacidade {
  titulo: string;
  texto: string;
}

export interface MensagemDemo {
  de: 'cliente' | 'agente' | 'equipe';
  hora?: string;
  texto: string;
}

export interface Agente {
  slug: string;
  ordem?: number;
  nome: string;
  canal?: string;
  resumo: string;
  seo?: { title?: string; description?: string };
  introducao?: string[];
  capacidades: Capacidade[];
  imagem?: string;
  imagemAlt?: string;
  ogImage?: string;
  solucao?: string;
  mensagemWhatsapp?: string;
  demo?: {
    titulo?: string;
    contexto?: string;
    mensagens: MensagemDemo[];
    relatorio?: string;
  };
}

function validar(lista: unknown): Agente[] {
  if (!Array.isArray(lista)) throw new Error('[agentes] content/agents.json precisa de uma lista "agentes".');
  const vistos = new Set<string>();
  return (lista as Agente[]).map((a, i) => {
    const onde = `content/agents.json, agentes[${i}]`;
    for (const campo of ['slug', 'nome', 'resumo'] as const) {
      if (typeof a[campo] !== 'string' || !a[campo].trim()) throw new Error(`[agentes] Campo "${campo}" obrigatório em ${onde}.`);
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug)) {
      throw new Error(`[agentes] Slug "${a.slug}" inválido em ${onde}: use letras minúsculas, números e hífens.`);
    }
    if (vistos.has(a.slug)) throw new Error(`[agentes] Slug repetido: ${a.slug}.`);
    vistos.add(a.slug);
    if (!Array.isArray(a.capacidades) || a.capacidades.length === 0) {
      throw new Error(`[agentes] "capacidades" precisa de ao menos um item em ${onde}.`);
    }
    if (a.demo && !Array.isArray(a.demo.mensagens)) throw new Error(`[agentes] "demo.mensagens" precisa ser lista em ${onde}.`);
    return a;
  });
}

export const agentes: Agente[] = validar((dados as { agentes: unknown }).agentes).sort(
  (a, b) => (a.ordem ?? 99) - (b.ordem ?? 99) || a.nome.localeCompare(b.nome, 'pt-BR'),
);
