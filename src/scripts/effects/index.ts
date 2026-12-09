// Registro dos efeitos (orquestrador). Para cada gancho presente na página, carrega o efeito sob demanda
// (import dinâmico = pedaço separado do JS) e chama init(root). Cada efeito segue o contrato
// init(root, opcoes?) → { destroy() } (qa/tarefas/v04-efeitos-comum.md).

interface Efeito {
  destroy(): void;
}
type Modulo = { init(root: HTMLElement, opcoes?: Record<string, unknown>): Efeito };

interface Registro {
  /** Seletor dos elementos que recebem o efeito; 'body' = um só, global. */
  seletor: string;
  carregar: () => Promise<Modulo>;
}

const registros: Registro[] = [
  { seletor: 'body', carregar: () => import('./cenas') },
  // v18: coluna livre (desktop) e janela de baixo (celular); escreve --livre-x/--livre-w, --corte-vp e [data-livre].
  { seletor: 'body', carregar: () => import('./coluna-livre') },
  // v18: altímetro do S7 (decorativo, na borda direita; lê o progresso do trecho S7).
  { seletor: '[data-altimetro]', carregar: () => import('./altimetro') },
  { seletor: 'body', carregar: () => import('./entradas') },
  { seletor: 'body', carregar: () => import('./botao-magnetico') },
  // v12: o ROV agora vem embutido no vídeo do hero; './rov-layers' ficou sem uso (arquivo e public/masks mantidos).
  { seletor: '[data-section="hero"]', carregar: () => import('./signal-rings') },
  { seletor: '.prende', carregar: () => import('./hero-preso') },
  { seletor: 'body', carregar: () => import('./orange-trail') },
  { seletor: '[data-chapter-nav]', carregar: () => import('./chapter-nav') },
  { seletor: '[data-meio-tom]', carregar: () => import('./halftone-clouds') },
  { seletor: '[data-handwrite]', carregar: () => import('./handwrite') },
  { seletor: '[data-croqui-anotacoes]', carregar: () => import('./croqui-anotacoes') },
  { seletor: '[data-voo-continuo]', carregar: () => import('./voo-continuo') },
  { seletor: '#perguntas .lista', carregar: () => import('./faq-parallax') },
  // v18: "constelação" das Perguntas (estrela por pergunta + fio, decorativa; lê as posições das caixas em parallax).
  { seletor: '#perguntas .lista', carregar: () => import('./constelacao-perguntas') },
  { seletor: 'form[data-constelacao]', carregar: () => import('./constellation-form') },
  { seletor: 'form[data-constelacao]', carregar: () => import('./formulario') },
];

const ativos: Efeito[] = [];
const importacoes = new Map<Registro, Promise<Modulo>>();
let geracao = 0;
let emAndamento: Promise<void> | null = null;

/** Antecipa os imports em paralelo, sem inicializar os efeitos nem repetir carregamentos. */
export function precarregarEfeitos(): void {
  for (const r of registros) {
    if (importacoes.has(r) || !document.querySelector(r.seletor)) continue;
    const promessa = r.carregar();
    // O import pode falhar antes de montar() chegar nele; o catch por efeito trata o erro depois.
    void promessa.catch(() => {});
    importacoes.set(r, promessa);
  }
}

/** Liga os efeitos (uma vez; chamadas simultâneas compartilham a mesma inicialização). */
export function iniciarEfeitos(): Promise<void> {
  emAndamento ??= montar(++geracao).finally(() => {
    emAndamento = null;
  });
  return emAndamento;
}

async function montar(minha: number): Promise<void> {
  precarregarEfeitos();
  for (const r of registros) {
    const alvos = r.seletor === 'body' ? [document.body] : [...document.querySelectorAll<HTMLElement>(r.seletor)];
    if (alvos.length === 0) continue;
    try {
      const modulo = await importacoes.get(r)!;
      // pararEfeitos() durante o import: não monta mais nada desta geração.
      if (minha !== geracao) return;
      for (const alvo of alvos) ativos.push(modulo.init(alvo));
    } catch (erro) {
      // Um efeito com problema não derruba os outros nem a página.
      console.error(`[efeitos] falhou: ${r.seletor}`, erro);
    }
  }
}

export function pararEfeitos(): void {
  geracao++;
  for (const e of ativos.splice(0)) e.destroy();
}
