// Carregamento e cache dos quadros (ImageBitmap) por trecho.
// Regras (MOTION.md): no máximo N trechos decodificados (atual + próximo); se o quadro pedido ainda não
// chegou, devolve o mais próximo já carregado; nunca tela vazia.
import { urlDoQuadro } from './manifest';
import type { ChapterEntry } from './types';

interface TrechoCarregado {
  id: string;
  quadros: (ImageBitmap | undefined)[];
  controle: AbortController;
  carregados: number;
}

const CONCORRENCIA = 6;

export class FrameStore {
  private trechos = new Map<string, TrechoCarregado>();
  private imagens = new Map<string, Promise<ImageBitmap | null>>();
  private imagensProntas = new Map<string, ImageBitmap>();
  /** Chamado quando chega um quadro novo (o pintor redesenha). */
  aoCarregar: () => void = () => {};

  constructor(
    private readonly tela: 'desktop' | 'mobile',
    private readonly maxTrechos: number,
  ) {}

  /** Garante que os trechos pedidos estão carregando e libera os demais. A ordem define a prioridade. */
  manter(lista: ChapterEntry[]): void {
    const ids = new Set(lista.slice(0, this.maxTrechos).map((c) => c.id));
    for (const [id, t] of this.trechos) {
      if (ids.has(id)) continue;
      t.controle.abort();
      for (const q of t.quadros) q?.close();
      this.trechos.delete(id);
    }
    for (const ch of lista.slice(0, this.maxTrechos)) this.iniciar(ch);
  }

  /** Quadro mais próximo de `indice` já decodificado, ou undefined se nenhum chegou. */
  quadro(ch: ChapterEntry, indice: number): ImageBitmap | undefined {
    const t = this.trechos.get(ch.id);
    if (!t) return undefined;
    const exato = t.quadros[indice];
    if (exato) return exato;
    for (let d = 1; d < t.quadros.length; d++) {
      const antes = t.quadros[indice - d];
      if (antes) return antes;
      const depois = t.quadros[indice + d];
      if (depois) return depois;
    }
    return undefined;
  }

  carregados(id: string): number {
    return this.trechos.get(id)?.carregados ?? 0;
  }

  /** Imagem avulsa (keyframe/pôster), com cache. Devolve a já pronta, ou null e dispara o carregamento. */
  imagem(url: string | undefined): ImageBitmap | null {
    if (!url) return null;
    const pronta = this.imagensProntas.get(url);
    if (pronta) return pronta;
    if (!this.imagens.has(url)) {
      this.imagens.set(
        url,
        baixar(url).then((bmp) => {
          if (bmp) {
            this.imagensProntas.set(url, bmp);
            this.aoCarregar();
          }
          return bmp;
        }),
      );
    }
    return null;
  }

  destruir(): void {
    this.manter([]);
    for (const bmp of this.imagensProntas.values()) bmp.close();
    this.imagensProntas.clear();
    this.imagens.clear();
  }

  private iniciar(ch: ChapterEntry): void {
    if (ch.source !== 'video' || this.trechos.has(ch.id)) return;
    const total = ch.frames[this.tela];
    if (!total) return;
    const t: TrechoCarregado = { id: ch.id, quadros: new Array(total), controle: new AbortController(), carregados: 0 };
    this.trechos.set(ch.id, t);
    void this.carregarTrecho(ch, t, total);
  }

  /** Ordem progressiva: primeiro 1 a cada 8 quadros (scrub funciona cedo), depois 1 a cada 2, depois o resto. */
  private async carregarTrecho(ch: ChapterEntry, t: TrechoCarregado, total: number): Promise<void> {
    const ordem: number[] = [];
    const vistos = new Set<number>();
    for (const passo of [8, 2, 1]) {
      for (let i = 0; i < total; i += passo) {
        if (!vistos.has(i)) {
          vistos.add(i);
          ordem.push(i);
        }
      }
    }
    if (!vistos.has(total - 1)) ordem.splice(1, 0, total - 1);
    let proximo = 0;
    const trabalhador = async (): Promise<void> => {
      while (proximo < ordem.length && !t.controle.signal.aborted) {
        const indice = ordem[proximo++];
        if (indice === undefined) break;
        const url = urlDoQuadro(ch, this.tela, indice);
        if (!url) continue;
        const bmp = await baixar(url, t.controle.signal);
        if (!bmp) continue;
        if (t.controle.signal.aborted) {
          bmp.close();
          return;
        }
        t.quadros[indice] = bmp;
        t.carregados++;
        this.aoCarregar();
      }
    };
    await Promise.all(Array.from({ length: CONCORRENCIA }, trabalhador));
  }
}

async function baixar(url: string, signal?: AbortSignal): Promise<ImageBitmap | null> {
  try {
    const resposta = await fetch(url, { signal });
    if (!resposta.ok) return null;
    return await createImageBitmap(await resposta.blob());
  } catch {
    return null;
  }
}
