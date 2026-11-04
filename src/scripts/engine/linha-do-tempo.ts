// Liga a posição do scroll ao filme. Lê do DOM as seções ([data-section]) e as zonas de viagem
// ([data-zona="S1b,S2"]), e responde: em que trecho e quadro estamos, ou em que seção paramos.
import { motion, type SectionId } from '../../config/motion';
import type { Pedido } from './frames';
import type { ChapterEntry, LoopEntry, Manifest } from './types';

export interface Zona {
  el: HTMLElement;
  trechos: ChapterEntry[];
  /** Peso de cada trecho na zona (proporcional à duração), somando 1. */
  pesos: number[];
}

export type Estado =
  | { tipo: 'loop'; loop: LoopEntry; secao: string }
  | { tipo: 'parado'; trecho: ChapterEntry; secao: string; loop?: LoopEntry }
  | { tipo: 'viagem'; trecho: ChapterEntry; anterior?: ChapterEntry; progresso: number; zona: Zona };

export class LinhaDoTempo {
  zonas: Zona[] = [];
  private limites: { inicio: number; fim: number }[] = [];
  private secaoApos: (string | null)[] = [];
  /** A partir daqui vale o loop do rodapé (LF). */
  private inicioRodape = Number.POSITIVE_INFINITY;

  constructor(private readonly manifest: Manifest) {}

  /** Recalcula posições (chamar no load, resize e quando o layout muda). */
  medir(): void {
    const porId = new Map(this.manifest.chapters.map((c) => [c.id, c]));
    const vh = window.innerHeight;
    this.zonas = [];
    this.limites = [];
    this.secaoApos = [];
    for (const el of document.querySelectorAll<HTMLElement>('[data-zona]')) {
      const trechos = (el.dataset.zona ?? '')
        .split(',')
        .map((id) => porId.get(id.trim()))
        .filter((c): c is ChapterEntry => Boolean(c));
      if (trechos.length === 0) continue;
      const total = trechos.reduce((s, c) => s + c.seconds, 0) || 1;
      this.zonas.push({ el, trechos, pesos: trechos.map((c) => c.seconds / total) });
      const topo = el.getBoundingClientRect().top + window.scrollY;
      // O vídeo anda do momento em que a seção anterior está meio fora até a próxima estar meio dentro.
      this.limites.push({ inicio: topo - vh * 0.5, fim: topo + el.offsetHeight - vh * 0.5 });
      this.secaoApos.push(trechos[trechos.length - 1]?.section ?? null);
    }
    const rodape = document.querySelector<HTMLElement>('[data-section="rodape"]');
    this.inicioRodape = rodape ? rodape.getBoundingClientRect().top + window.scrollY - vh * 0.5 : Number.POSITIVE_INFINITY;
  }

  /** Estado do filme para a posição de scroll dada. */
  estado(scrollY: number): Estado {
    const loopRodape = this.loop('rodape');
    if (loopRodape && scrollY >= this.inicioRodape) return { tipo: 'loop', loop: loopRodape, secao: 'rodape' };
    const loopHero = this.loop('hero');
    const primeiro = this.limites[0];
    if (!primeiro || scrollY < primeiro.inicio) {
      if (loopHero) return { tipo: 'loop', loop: loopHero, secao: 'hero' };
      const t = this.manifest.chapters[0];
      if (!t) throw new Error('Manifest sem trechos');
      return { tipo: 'parado', trecho: t, secao: 'hero' };
    }
    for (let i = 0; i < this.zonas.length; i++) {
      const lim = this.limites[i];
      const zona = this.zonas[i];
      if (!lim || !zona) continue;
      if (scrollY < lim.fim) {
        const p = Math.min(1, Math.max(0, (scrollY - lim.inicio) / (lim.fim - lim.inicio)));
        return this.naZona(zona, p, i);
      }
      const proximo = this.limites[i + 1];
      if (!proximo || scrollY < proximo.inicio) {
        const ultimo = zona.trechos[zona.trechos.length - 1];
        if (!ultimo) continue;
        const secao = ultimo.section ?? '';
        return { tipo: 'parado', trecho: ultimo, secao, loop: this.loop(secao) };
      }
    }
    const ultimaZona = this.zonas[this.zonas.length - 1];
    const ultimo = ultimaZona?.trechos[ultimaZona.trechos.length - 1];
    if (!ultimo) throw new Error('Manifest sem trechos');
    const secao = ultimo.section ?? '';
    return { tipo: 'parado', trecho: ultimo, secao, loop: this.loop(secao) };
  }

  /**
   * Trechos a manter baixados, em ordem, e até onde baixar cada um:
   * - viagem: o atual inteiro; o vizinho na direção do scroll inteiro só depois da metade do atual
   *   (MOTION.md), antes disso só o conjunto esparso; o do outro lado esparso (para voltar sem "pulo");
   * - parado numa seção: o que chegou nela e o próximo inteiros (já passamos da metade), o anterior esparso;
   * - loop: no hero, o S1 esparso (o motor libera o resto na primeira interação); no rodapé, o último esparso.
   */
  prioridade(estado: Estado, direcao: 1 | -1): Pedido[] {
    const lista = this.manifest.chapters;
    const pedido = (trecho: ChapterEntry | undefined, completo: boolean): Pedido[] => (trecho ? [{ trecho, completo }] : []);
    if (estado.tipo === 'loop') return pedido(estado.secao === 'hero' ? lista[0] : lista[lista.length - 1], false);
    const i = lista.findIndex((c) => c.id === estado.trecho.id);
    const atual = lista[i];
    const proximo = lista[i + 1];
    const anterior = lista[i - 1];
    if (!atual) return [];
    if (estado.tipo === 'parado') return [...pedido(atual, true), ...pedido(proximo, true), ...pedido(anterior, false)];
    const frente = direcao > 0 ? proximo : anterior;
    const tras = direcao > 0 ? anterior : proximo;
    const passouDaMetade = direcao > 0 ? estado.progresso > 0.5 : estado.progresso < 0.5;
    return [...pedido(atual, true), ...pedido(frente, passouDaMetade), ...pedido(tras, false)];
  }

  private naZona(zona: Zona, p: number, indiceZona: number): Estado {
    let acumulado = 0;
    for (let k = 0; k < zona.trechos.length; k++) {
      const peso = zona.pesos[k] ?? 0;
      const trecho = zona.trechos[k];
      if (!trecho) continue;
      if (p <= acumulado + peso || k === zona.trechos.length - 1) {
        const local = peso > 0 ? Math.min(1, Math.max(0, (p - acumulado) / peso)) : 1;
        const anterior = k > 0 ? zona.trechos[k - 1] : this.ultimoDaZona(indiceZona - 1);
        return { tipo: 'viagem', trecho, anterior, progresso: local, zona };
      }
      acumulado += peso;
    }
    throw new Error('Zona vazia');
  }

  private ultimoDaZona(i: number): ChapterEntry | undefined {
    const z = this.zonas[i];
    return z?.trechos[z.trechos.length - 1];
  }

  private loop(secao: string): LoopEntry | undefined {
    const direto = this.manifest.loops.find((l) => l.section === secao && l.source === 'video');
    if (direto) return direto;
    const idMapa = motion.loopPorSecao[secao as SectionId];
    const mapeado = idMapa && this.manifest.loops.find((l) => l.id === idMapa && l.source === 'video');
    if (mapeado) return mapeado;
    return this.manifest.loops.find((l) => l.section === secao);
  }
}
