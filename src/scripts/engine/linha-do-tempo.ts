// Liga a posição do scroll ao filme. Lê do DOM as seções ([data-section]) e as zonas de viagem
// ([data-zona="S1b,S2"]), e responde: em que trecho e quadro estamos, ou em que seção paramos.
import { chapters as configTrechos, fluxo, motion, pontes, type SectionId } from '../../config/motion';
import type { Pedido } from './frames';
import type { ChapterEntry, LoopEntry, Manifest } from './types';

export interface Zona {
  el: HTMLElement;
  trechos: ChapterEntry[];
  /** Peso de cada trecho na zona (proporcional à duração), somando 1. */
  pesos: number[];
  loopInicio?: LoopEntry;
  loopFim?: LoopEntry;
  /** Fração (0..1) do percurso da zona reservada à transição inicial e final. */
  faixaInicio: number;
  faixaFim: number;
  /** Fração (0..1) em que o filme começa a andar (≥ faixaInicio). Entre as duas o quadro 0 fica parado (v12: a seção presa
   *  "Como funciona", que usa o quadro 0 do S5 como fundo e marca o fim com `iniciaEm`). */
  inicioFilme: number;
}

/** Posições (em scroll) do fundo depois do fim do trecho `fluxo.depoisDe` (v12 fase 3, ver `fluxo` em motion.ts). */
interface FluxoMedido {
  zona: Zona;
  trecho: ChapterEntry;
  loop: LoopEntry;
  fecharIni: number;
  fecharFim: number;
  aparecerIni: number;
  aparecerFim: number;
}

interface PonteMedida {
  depoisDe: string;
  zona: Zona;
  trecho: ChapterEntry;
  loop: LoopEntry;
  ini: number;
  fim: number;
}
export interface TransicaoViagem {
  /** 'saida' = loop congelado → quadro 0 do 1º trecho; 'chegada' = último quadro do trecho → 1º quadro do loop. */
  sentido: 'saida' | 'chegada';
  loop: LoopEntry;
  /** Progresso 0..1 exclusivo da faixa de transição. */
  progresso: number;
}

export type Estado =
  /** Loop em repouso. `aparecer` (v12 fase 3, só no L3): o loop emerge do branco, 0 = tela toda branca (e o vídeo já tocando,
   *  invisível), entre 0 e 1 = fade pelo scroll; ausente = loop inteiro. */
  | { tipo: 'loop'; loop: LoopEntry; secao: string; aparecer?: number }
  | { tipo: 'parado'; trecho: ChapterEntry; secao: string; loop?: LoopEntry }
  | {
      tipo: 'viagem';
      trecho: ChapterEntry;
      anterior?: ChapterEntry;
      progresso: number;
      zona: Zona;
      transicao?: TransicaoViagem;
    };

export class LinhaDoTempo {
  zonas: Zona[] = [];
  private limites: { inicio: number; fim: number }[] = [];
  private secaoApos: (string | null)[] = [];
  /** A partir daqui vale o loop do rodapé (LF). */
  private inicioRodape = Number.POSITIVE_INFINITY;
  private vhMedido = 900;
  private sondaVh?: HTMLElement;
  private fluxo: FluxoMedido | null = null;
  private pontes: PonteMedida[] = [];

  constructor(private readonly manifest: Manifest) {}

  /** Recalcula posições (chamar no load, resize e quando o layout muda). */
  medir(): void {
    const porId = new Map(this.manifest.chapters.map((c) => [c.id, c]));
    // O vh do layout é estável quando a barra do navegador muda só a viewport visível no celular.
    if (!this.sondaVh) {
      this.sondaVh = document.createElement('div');
      this.sondaVh.style.cssText = 'position:absolute;top:0;left:0;height:100vh;width:0;visibility:hidden;pointer-events:none';
      this.sondaVh.setAttribute('aria-hidden', 'true');
      document.body.append(this.sondaVh);
    }
    const vh = this.sondaVh.offsetHeight;
    const modoRolagem = motion.transitions.modo === 'rolagem';
    const percursoPx = modoRolagem ? (motion.transitions.percursoVh / 100) * vh : 0;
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
      const indice = this.zonas.length;
      const secaoAntes = indice === 0 ? 'hero' : this.secaoApos[indice - 1];
      const secaoDepois = trechos[trechos.length - 1]?.section ?? null;
      const cfg = configTrechos.find((c) => c.id === trechos[0]?.id);
      const loopInicio = modoRolagem
        ? (cfg?.loopInicio ? this.manifest.loops.find((l) => l.id === cfg.loopInicio && l.source === 'video') : undefined)
          ?? (secaoAntes ? this.loopVideo(secaoAntes) : undefined)
        : undefined;
      const loopFim = modoRolagem && secaoDepois ? this.loopVideo(secaoDepois) : undefined;
      // v12 (06/11): `data-zona-fim="topo"` = o filme termina quando o FIM da zona chega ao TOPO da tela (e não ao meio, como nas
      // outras): a seção que vem depois (Soluções) já está alinhada ao topo da tela com o último quadro parado. A zona ganha
      // meia tela de percurso (o do começo e o do fim; o do começo é coberto pelo marco `iniciaEm`).
      const fimNoTopo = el.dataset.zonaFim === 'topo';
      const rect = el.getBoundingClientRect();
      const spanPx = Math.max(1, rect.height + (fimNoTopo ? vh * 0.5 : 0));
      // Mede a altura real da zona: cada transição conserva seu percurso em vh CSS.
      // O restante mantém a distribuição dos trechos e dos cues, proporcional à duração do filme.
      const faixaInicio = loopInicio ? percursoPx / spanPx : 0;
      const faixaFim = loopFim ? percursoPx / spanPx : 0;
      // O filme só começa quando o elemento de `iniciaEm` chega ao topo da tela (antes, o quadro 0 fica parado).
      const marco = cfg?.iniciaEm ? el.querySelector<HTMLElement>(cfg.iniciaEm) : null;
      const topo = rect.top + window.scrollY;
      const inicioMarco = marco ? (marco.getBoundingClientRect().top + window.scrollY - (topo - vh * 0.5)) / spanPx : 0;
      const inicioFilme = Math.min(1 - faixaFim - 0.0001, Math.max(faixaInicio, inicioMarco));
      this.zonas.push({
        el,
        trechos,
        pesos: trechos.map((c) => c.seconds / total),
        loopInicio,
        loopFim,
        faixaInicio,
        faixaFim,
        inicioFilme,
      });
      // O vídeo anda do momento em que a seção anterior está meio fora até a próxima estar meio dentro
      // (ou até tocar o topo quando `data-zona-fim="topo"`). Usa `rect.bottom` (evita `offsetHeight` arredondado)
      // e `Math.floor` em `fimNoTopo` para que `scrollY` arredondado no topo da seção já encontre o quadro parado.
      const fimEl = rect.bottom + window.scrollY;
      this.limites.push({ inicio: topo - vh * 0.5, fim: fimNoTopo ? Math.floor(fimEl) : fimEl - vh * 0.5 });
      this.secaoApos.push(secaoDepois);
    }
    this.vhMedido = vh;
    this.fluxo = this.medirFluxo(vh);
    this.pontes = this.medirPontes(vh);
    const rodape = document.querySelector<HTMLElement>('[data-section="rodape"]');
    this.inicioRodape = rodape ? rodape.getBoundingClientRect().top + window.scrollY - vh * 0.5 : Number.POSITIVE_INFINITY;
  }

  /** Progresso 0..1 ao entrar no rodapé (entre o meio e o topo da tela). */
  progressoRodape(scrollY: number): number {
    if (!Number.isFinite(this.inicioRodape)) return 1;
    return Math.min(1, Math.max(0, (scrollY - this.inicioRodape) / Math.max(1, 0.5 * this.vhMedido)));
  }

  /** Mede as pontes diretas de chegada a loops intermediários (`S6 → L4`). */
  private medirPontes(vh: number): PonteMedida[] {
    const out: PonteMedida[] = [];
    for (const p of pontes) {
      const loop = this.manifest.loops.find((l) => l.id === p.loop && l.source === 'video');
      const zona = this.zonas.find((z) => z.trechos[z.trechos.length - 1]?.id === p.depoisDe);
      const trecho = zona?.trechos[zona.trechos.length - 1];
      const espaco = document.querySelector<HTMLElement>(p.faixa);
      if (!loop || !zona || !trecho || !espaco) continue;
      const topo = espaco.getBoundingClientRect().top + window.scrollY;
      const altura = espaco.getBoundingClientRect().height || espaco.offsetHeight;
      out.push({ depoisDe: p.depoisDe, zona, trecho, loop, ini: topo - vh * 0.5, fim: topo + altura - vh * 0.5 });
    }
    return out;
  }

  /** Estado numa ponte direta: parado antes da faixa → transição 'chegada' → loop em repouso. */
  private naPonte(idTrecho: string, scrollY: number): Estado | null {
    const p = this.pontes.find((x) => x.depoisDe === idTrecho);
    if (!p || scrollY < p.ini) return null;
    if (scrollY < p.fim) {
      return {
        tipo: 'viagem',
        trecho: p.trecho,
        progresso: 1,
        zona: p.zona,
        transicao: {
          sentido: 'chegada',
          loop: p.loop,
          progresso: Math.min(1, Math.max(0, (scrollY - p.ini) / Math.max(1, p.fim - p.ini))),
        },
      };
    }
    return { tipo: 'loop', loop: p.loop, secao: p.loop.section };
  }

  /** Mede as faixas do `fluxo` no DOM. Sem o L3 em vídeo, sem o espaçador ou sem o título: null (tudo parado no S1). */
  private medirFluxo(vh: number): FluxoMedido | null {
    const loop = this.manifest.loops.find((l) => l.id === fluxo.loop && l.source === 'video');
    const zona = this.zonas.find((z) => z.trechos[z.trechos.length - 1]?.id === fluxo.depoisDe);
    const trecho = zona?.trechos[zona.trechos.length - 1];
    const espaco = document.querySelector<HTMLElement>(fluxo.fechar);
    const alvo = document.querySelector<HTMLElement>(fluxo.aparecer.alvo);
    if (!loop || !zona || !trecho || !espaco || !alvo) return null;
    const topoEspaco = espaco.getBoundingClientRect().top + window.scrollY;
    // A altura de `.faixa-fechar` (em src/pages/index.astro) precisa coincidir com `motion.transitions.percursoVh` (120vh).
    const alturaEspaco = espaco.getBoundingClientRect().height || espaco.offsetHeight;
    const fecharIni = topoEspaco - vh * 0.5;
    const fecharFim = topoEspaco + alturaEspaco - vh * 0.5;
    const topoAlvo = alvo.getBoundingClientRect().top + window.scrollY;
    const aparecerIni = Math.max(fecharFim, topoAlvo - (fluxo.aparecer.deVh / 100) * vh);
    const aparecerFim = Math.max(aparecerIni + 1, topoAlvo - (fluxo.aparecer.ateVh / 100) * vh);
    return { zona, trecho, loop, fecharIni, fecharFim, aparecerIni, aparecerFim };
  }

  /** O fundo depois do fim do S1: parado → fecha em branco → branco → L3 aparece → L3 em repouso. null = ainda parado. */
  private noFluxo(scrollY: number): Estado | null {
    const f = this.fluxo;
    if (!f || scrollY < f.fecharIni) return null;
    if (scrollY < f.fecharFim) {
      return {
        tipo: 'viagem',
        trecho: f.trecho,
        progresso: 1,
        zona: f.zona,
        transicao: { sentido: 'chegada', loop: f.loop, progresso: Math.min(1, Math.max(0, (scrollY - f.fecharIni) / (f.fecharFim - f.fecharIni))) },
      };
    }
    const secao = f.loop.section;
    if (scrollY < f.aparecerIni) return { tipo: 'loop', loop: f.loop, secao, aparecer: 0 };
    if (scrollY < f.aparecerFim) return { tipo: 'loop', loop: f.loop, secao, aparecer: (scrollY - f.aparecerIni) / (f.aparecerFim - f.aparecerIni) };
    return { tipo: 'loop', loop: f.loop, secao };
  }

  /** Avança até depois da faixa, inclusive se a borda já pertencer à transição da próxima zona. */
  foraDaFaixa(scrollY: number): number {
    let destino = scrollY;
    // A faixa 'fechar' do fluxo (S1 → branco) e as pontes diretas (S6 → L4) não pertencem a uma zona: o destino é o fim do espaçador.
    if (this.fluxo && destino >= this.fluxo.fecharIni && destino < this.fluxo.fecharFim) destino = this.fluxo.fecharFim + 1;
    for (const p of this.pontes) {
      if (destino >= p.ini && destino < p.fim) destino = p.fim + 1;
    }
    for (let i = 0; i < this.zonas.length * 2; i++) {
      const estado = this.estado(destino);
      if (estado.tipo !== 'viagem' || !estado.transicao) return destino;
      const limite = this.limites[this.zonas.indexOf(estado.zona)];
      if (!limite) return destino;
      destino = estado.transicao.sentido === 'saida'
        ? limite.inicio + estado.zona.faixaInicio * (limite.fim - limite.inicio) + 1
        : limite.fim + 1;
    }
    return destino;
  }

  /** Estado do filme para a posição de scroll dada. */
  estado(scrollY: number): Estado {
    const loopRodape = this.loop('rodape');
    if (loopRodape && scrollY >= this.inicioRodape) return { tipo: 'loop', loop: loopRodape, secao: 'rodape' };
    const loopHero = this.loop('hero');
    const primeiro = this.limites[0];
    if (!primeiro || scrollY <= primeiro.inicio) {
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
      if (!proximo || scrollY < proximo.inicio || (scrollY === proximo.inicio && this.zonas[i + 1]!.faixaInicio > 0)) {
        const ultimo = zona.trechos[zona.trechos.length - 1];
        if (!ultimo) continue;
        const noFluxo = ultimo.id === fluxo.depoisDe ? this.noFluxo(scrollY) : this.naPonte(ultimo.id, scrollY);
        if (noFluxo) return noFluxo;
        const secao = ultimo.section ?? '';
        return { tipo: 'parado', trecho: ultimo, secao, loop: this.loop(secao) };
      }
    }
    const ultimaZona = this.zonas[this.zonas.length - 1];
    const ultimo = ultimaZona?.trechos[ultimaZona.trechos.length - 1];
    if (!ultimo) throw new Error('Manifest sem trechos');
    const noFluxo = ultimo.id === fluxo.depoisDe ? this.noFluxo(scrollY) : this.naPonte(ultimo.id, scrollY);
    if (noFluxo) return noFluxo;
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
    if (estado.tipo === 'loop') {
      if (estado.secao === 'hero') return pedido(lista[0], false);
      if (estado.secao === 'rodape') return pedido(lista[lista.length - 1], false);
      // Loops de meio (L3, L4): o trecho seguinte (quadro 0 da saída) e o anterior (para voltar) esparsos.
      const depoisId = estado.loop.id === fluxo.loop
        ? fluxo.depoisDe
        : pontes.find((p) => p.loop === estado.loop.id)?.depoisDe;
      const iLoop = depoisId ? lista.findIndex((c) => c.id === depoisId) : -1;
      return iLoop >= 0 ? [...pedido(lista[iLoop + 1], false), ...pedido(lista[iLoop], false)] : [];
    }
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
    const { faixaInicio, faixaFim, inicioFilme, loopInicio, loopFim, trechos } = zona;
    const anteriorZona = this.ultimoDaZona(indiceZona - 1);
    if (loopInicio && faixaInicio > 0 && p < faixaInicio) {
      const primeiro = trechos[0];
      if (!primeiro) throw new Error('Zona vazia');
      return {
        tipo: 'viagem',
        trecho: primeiro,
        anterior: anteriorZona,
        progresso: 0,
        zona,
        transicao: { sentido: 'saida', loop: loopInicio, progresso: Math.min(1, Math.max(0, p / faixaInicio)) },
      };
    }
    if (loopFim && faixaFim > 0 && p > 1 - faixaFim) {
      const ultimo = trechos[trechos.length - 1];
      if (!ultimo) throw new Error('Zona vazia');
      const anterior = trechos.length > 1 ? trechos[trechos.length - 2] : anteriorZona;
      return {
        tipo: 'viagem',
        trecho: ultimo,
        anterior,
        progresso: 1,
        zona,
        transicao: {
          sentido: 'chegada',
          loop: loopFim,
          progresso: Math.min(1, Math.max(0, (p - (1 - faixaFim)) / faixaFim)),
        },
      };
    }
    const spanViagem = Math.max(0.0001, 1 - inicioFilme - faixaFim);
    const pViagem = Math.min(1, Math.max(0, (p - inicioFilme) / spanViagem));
    let acumulado = 0;
    for (let k = 0; k < trechos.length; k++) {
      const peso = zona.pesos[k] ?? 0;
      const trecho = trechos[k];
      if (!trecho) continue;
      if (pViagem <= acumulado + peso || k === trechos.length - 1) {
        const local = peso > 0 ? Math.min(1, Math.max(0, (pViagem - acumulado) / peso)) : 1;
        const anterior = k > 0 ? trechos[k - 1] : anteriorZona;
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

  private loopVideo(secao: string): LoopEntry | undefined {
    const direto = this.manifest.loops.find((l) => l.section === secao && l.source === 'video');
    if (direto) return direto;
    const idMapa = motion.loopPorSecao[secao as SectionId];
    return idMapa ? this.manifest.loops.find((l) => l.id === idMapa && l.source === 'video') : undefined;
  }

  private loop(secao: string): LoopEntry | undefined {
    return this.loopVideo(secao) ?? this.manifest.loops.find((l) => l.section === secao);
  }
}
