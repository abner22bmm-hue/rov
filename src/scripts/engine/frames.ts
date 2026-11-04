// Quadros do filme. Memória (MOTION.md + revisão): um quadro desktop decodificado ocupa ~4,7 MB, então
// NÃO mantemos trechos inteiros decodificados. Guardamos os arquivos comprimidos (~40 KB) dos trechos
// próximos e decodificamos só uma janela pequena ao redor do quadro atual, na direção do scroll.
// Regra de continuidade: nunca tela vazia — se o quadro pedido não está pronto, usa o mais próximo
// decodificado do mesmo trecho e, em último caso, o último quadro desenhado (que nunca é liberado).
import { urlDoQuadro } from './manifest';
import type { ChapterEntry } from './types';

interface Trecho {
  arquivos: (Blob | undefined)[];
  controle: AbortController;
  baixados: number;
}

const CONCORRENCIA_REDE = 6;
const CONCORRENCIA_DECODIFICACAO = 3;
const PREFETCH = 6;

export class FrameStore {
  private trechos = new Map<string, Trecho>();
  private decodificados = new Map<string, ImageBitmap>();
  private emDecodificacao = new Set<string>();
  private fila: { chave: string; blob: Blob }[] = [];
  private decodificando = 0;
  private fixado: ImageBitmap | null = null;
  private imagensProntas = new Map<string, ImageBitmap>();
  private imagensPendentes = new Map<string, AbortController>();
  private destruido = false;
  /** Índice do último quadro entregue por quadro() (pode ser o vizinho mais próximo do pedido). */
  indiceEntregue = -1;
  /** Chamado quando chega algo novo para desenhar. */
  aoCarregar: () => void = () => {};

  constructor(
    private readonly tela: 'desktop' | 'mobile',
    private readonly maxTrechos: number,
    private readonly maxDecodificados: number,
  ) {}

  /** Mantém baixados (comprimidos) os trechos da lista, em ordem de prioridade; libera os demais. */
  manter(lista: ChapterEntry[]): void {
    const escolhidos = lista.slice(0, this.maxTrechos);
    const ids = new Set(escolhidos.map((c) => c.id));
    for (const [id, t] of this.trechos) {
      if (ids.has(id)) continue;
      t.controle.abort();
      this.trechos.delete(id);
      for (const [chave, bmp] of this.decodificados) {
        if (chave.startsWith(`${id}:`) && bmp !== this.fixado) {
          bmp.close();
          this.decodificados.delete(chave);
        }
      }
    }
    for (const ch of escolhidos) this.iniciar(ch);
  }

  /**
   * Quadro para desenhar agora. Pede a decodificação do exato e dos próximos na direção do scroll.
   * Devolve o exato, ou o decodificado mais próximo do mesmo trecho, ou undefined.
   */
  quadro(ch: ChapterEntry, indice: number, direcao: 1 | -1 = 1): ImageBitmap | undefined {
    const t = this.trechos.get(ch.id);
    if (!t) return undefined;
    for (let k = 0; k <= PREFETCH; k++) this.pedir(ch.id, t, indice + k * direcao);
    const exato = this.decodificados.get(`${ch.id}:${indice}`);
    if (exato) {
      this.indiceEntregue = indice;
      return exato;
    }
    for (let d = 1; d < t.arquivos.length; d++) {
      const antes = this.decodificados.get(`${ch.id}:${indice - d}`);
      if (antes) {
        this.indiceEntregue = indice - d;
        return antes;
      }
      const depois = this.decodificados.get(`${ch.id}:${indice + d}`);
      if (depois) {
        this.indiceEntregue = indice + d;
        return depois;
      }
    }
    return undefined;
  }

  /** Marca o bitmap que acabou de ser desenhado: ele nunca é liberado enquanto for o último na tela. */
  fixar(bmp: ImageBitmap): void {
    this.fixado = bmp;
  }

  /** Último quadro desenhado (continuidade quando nada mais está pronto). */
  get ultimoDesenhado(): ImageBitmap | null {
    return this.fixado;
  }

  baixados(id: string): number {
    return this.trechos.get(id)?.baixados ?? 0;
  }

  /** Imagem avulsa (keyframe/pôster), com cache. Devolve a pronta, ou null e dispara o download. */
  imagem(url: string | undefined): ImageBitmap | null {
    if (!url || this.destruido) return null;
    const pronta = this.imagensProntas.get(url);
    if (pronta) return pronta;
    if (!this.imagensPendentes.has(url)) {
      const controle = new AbortController();
      this.imagensPendentes.set(url, controle);
      void baixarBitmap(url, controle.signal).then((bmp) => {
        this.imagensPendentes.delete(url);
        if (!bmp) return;
        if (this.destruido) return bmp.close();
        this.imagensProntas.set(url, bmp);
        this.aoCarregar();
      });
    }
    return null;
  }

  destruir(): void {
    this.destruido = true;
    this.aoCarregar = () => {};
    this.manter([]);
    for (const c of this.imagensPendentes.values()) c.abort();
    this.imagensPendentes.clear();
    for (const bmp of this.imagensProntas.values()) bmp.close();
    this.imagensProntas.clear();
    for (const bmp of this.decodificados.values()) bmp.close();
    this.decodificados.clear();
    this.fixado = null;
    this.fila = [];
  }

  private iniciar(ch: ChapterEntry): void {
    if (ch.source !== 'video' || this.trechos.has(ch.id) || this.destruido) return;
    const total = ch.frames[this.tela];
    if (!total) return;
    const t: Trecho = { arquivos: new Array(total), controle: new AbortController(), baixados: 0 };
    this.trechos.set(ch.id, t);
    void this.baixarTrecho(ch, t, total);
  }

  /** Ordem: primeiro e último quadros, depois 1 a cada 8 (scrub funciona cedo), 1 a cada 2, e o resto. */
  private async baixarTrecho(ch: ChapterEntry, t: Trecho, total: number): Promise<void> {
    const ordem: number[] = [];
    const vistos = new Set<number>();
    const pôr = (i: number): void => {
      if (i >= 0 && i < total && !vistos.has(i)) {
        vistos.add(i);
        ordem.push(i);
      }
    };
    pôr(0);
    pôr(total - 1);
    for (const passo of [8, 2, 1]) for (let i = 0; i < total; i += passo) pôr(i);
    let proximo = 0;
    const trabalhador = async (): Promise<void> => {
      while (proximo < ordem.length && !t.controle.signal.aborted) {
        const indice = ordem[proximo++];
        if (indice === undefined) break;
        const url = urlDoQuadro(ch, this.tela, indice);
        if (!url) continue;
        const blob = await baixarBlob(url, t.controle.signal);
        if (!blob || t.controle.signal.aborted) continue;
        t.arquivos[indice] = blob;
        t.baixados++;
        // O primeiro e o último quadros já ficam decodificados (pousos e começo da viagem).
        if (indice === 0 || indice === total - 1) this.pedir(ch.id, t, indice);
        this.aoCarregar();
      }
    };
    await Promise.all(Array.from({ length: CONCORRENCIA_REDE }, trabalhador));
  }

  private pedir(id: string, t: Trecho, indice: number): void {
    const chave = `${id}:${indice}`;
    if (this.decodificados.has(chave) || this.emDecodificacao.has(chave)) return;
    const blob = t.arquivos[indice];
    if (!blob) return;
    this.emDecodificacao.add(chave);
    this.fila.push({ chave, blob });
    this.drenar();
  }

  private drenar(): void {
    while (this.decodificando < CONCORRENCIA_DECODIFICACAO && this.fila.length > 0) {
      // Mais recente primeiro: o pedido de agora vale mais que um prefetch antigo.
      const item = this.fila.pop();
      if (!item) break;
      this.decodificando++;
      void createImageBitmap(item.blob)
        .then((bmp) => {
          if (this.destruido || !this.trechos.has(item.chave.split(':')[0] ?? '')) return bmp.close();
          this.decodificados.set(item.chave, bmp);
          this.limitar();
          this.aoCarregar();
        })
        .catch(() => {})
        .finally(() => {
          this.emDecodificacao.delete(item.chave);
          this.decodificando--;
          this.drenar();
        });
    }
    // Pedidos velhos demais saem da fila (o scroll já passou por eles).
    if (this.fila.length > PREFETCH * 4) {
      for (const velho of this.fila.splice(0, this.fila.length - PREFETCH * 4)) this.emDecodificacao.delete(velho.chave);
    }
  }

  /** Libera os decodificados mais antigos além do limite (nunca o fixado). Map mantém ordem de inserção. */
  private limitar(): void {
    for (const [chave, bmp] of this.decodificados) {
      if (this.decodificados.size <= this.maxDecodificados) break;
      if (bmp === this.fixado) continue;
      bmp.close();
      this.decodificados.delete(chave);
    }
  }
}

async function baixarBlob(url: string, signal: AbortSignal): Promise<Blob | null> {
  try {
    const resposta = await fetch(url, { signal });
    return resposta.ok ? await resposta.blob() : null;
  } catch {
    return null;
  }
}

async function baixarBitmap(url: string, signal: AbortSignal): Promise<ImageBitmap | null> {
  const blob = await baixarBlob(url, signal);
  if (!blob) return null;
  try {
    return await createImageBitmap(blob);
  } catch {
    return null;
  }
}
