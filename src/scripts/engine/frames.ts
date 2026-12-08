// Quadros do filme. Memória (MOTION.md + revisão): um quadro desktop decodificado ocupa ~4,7 MB, então
// NÃO mantemos trechos inteiros decodificados. Guardamos os arquivos comprimidos (~40 KB) dos trechos
// próximos e decodificamos só uma janela pequena ao redor do quadro atual, na direção do scroll.
// Regra de continuidade: nunca tela vazia — se o quadro pedido não está pronto, usa o mais próximo
// decodificado do mesmo trecho e, em último caso, o último quadro desenhado (que nunca é liberado).
// Download em dois níveis (revisão 28, D1/D5): "esparso" (primeiro, último e 1 a cada 8, ~1/8 do peso) para
// trechos que talvez nem sejam vistos, e "completo" para o trecho atual e o da frente depois da metade.
import { urlDoQuadro } from './manifest';
import type { ChapterEntry } from './types';

interface Trecho {
  arquivos: (Blob | undefined)[];
  controle: AbortController;
  baixados: number;
  /** Índices já iniciados ou baixados pela rede (evita pedido duplo quando a janela do cursor antecipa `ordem`). */
  iniciados: Uint8Array;
  /** Último quadro pedido pelo motor e sentido de rolagem para priorizar a janela local no download. */
  foco: number;
  direcao: 1 | -1;
  /** Ordem de download: primeiro e último, 1 a cada 8, 1 a cada 2, o resto. */
  ordem: number[];
  proximo: number;
  /** Os primeiros `esparsos` itens de `ordem` formam o conjunto leve (o scrub já funciona, aos saltos). */
  esparsos: number;
  /** false = baixa só o conjunto esparso; true = baixa tudo. */
  completo: boolean;
  trabalhando: number;
}

/** Um trecho a manter e até onde baixá-lo (MOTION.md: o próximo trecho só baixa inteiro depois da metade). */
export interface Pedido {
  trecho: ChapterEntry;
  completo: boolean;
}

const CONCORRENCIA_REDE = 6;
const CONCORRENCIA_DECODIFICACAO = 4;
const PREFETCH = 18;
const PREFETCH_REDE = 48;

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
  manter(lista: Pedido[]): void {
    const escolhidos = lista.slice(0, this.maxTrechos);
    const ids = new Set(escolhidos.map((p) => p.trecho.id));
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
    for (const p of escolhidos) this.iniciar(p.trecho, p.completo);
  }

  /**
   * Quadro para desenhar agora. Pede a decodificação do exato e dos próximos na direção do scroll.
   * Devolve o exato, ou o decodificado mais próximo do mesmo trecho, ou undefined.
   */
  quadro(ch: ChapterEntry, indice: number, direcao: 1 | -1 = 1): ImageBitmap | undefined {
    const t = this.trechos.get(ch.id);
    if (!t) return undefined;
    if (t.arquivos.length > 0) {
      t.foco = Math.max(0, Math.min(t.arquivos.length - 1, indice));
      t.direcao = direcao;
    }
    // Também garante o vizinho imediatamente oposto (`indice - direcao`) para a mistura (`base + 1`) ao rolar para
    // trás ou inverter o sentido; enfileira antes de drenar em ordem reversa para k = 0 e k = 1 decodificarem primeiro.
    this.enfileirar(ch.id, t, indice - direcao);
    for (let k = PREFETCH; k >= 0; k--) this.enfileirar(ch.id, t, indice + k * direcao);
    this.drenar();
    // Arquivo do quadro pedido ainda não chegou (conjunto esparso ou download em curso): decodifica o
    // arquivo baixado mais próximo, para o scrub andar aos saltos curtos em vez de cair no primeiro/último.
    if (!t.arquivos[indice]) {
      for (let d = 1; d < t.arquivos.length; d++) {
        if (t.arquivos[indice - d]) {
          this.pedir(ch.id, t, indice - d);
          break;
        }
        if (t.arquivos[indice + d]) {
          this.pedir(ch.id, t, indice + d);
          break;
        }
      }
    }
    const exato = this.tocarDecodificado(`${ch.id}:${indice}`);
    if (exato) {
      this.indiceEntregue = indice;
      return exato;
    }
    for (let d = 1; d < t.arquivos.length; d++) {
      const antes = this.tocarDecodificado(`${ch.id}:${indice - d}`);
      if (antes) {
        this.indiceEntregue = indice - d;
        return antes;
      }
      const depois = this.tocarDecodificado(`${ch.id}:${indice + d}`);
      if (depois) {
        this.indiceEntregue = indice + d;
        return depois;
      }
    }
    return undefined;
  }

  /**
   * Quadro exato já decodificado (sem vizinho mais próximo), para a mistura entre quadros. Pede a decodificação
   * se o arquivo já foi baixado, mas nunca devolve outro quadro no lugar.
   */
  decodificado(ch: ChapterEntry, indice: number): ImageBitmap | undefined {
    const t = this.trechos.get(ch.id);
    if (!t || indice < 0 || indice >= t.arquivos.length) return undefined;
    this.pedir(ch.id, t, indice);
    return this.tocarDecodificado(`${ch.id}:${indice}`);
  }

  /** Mantém o Map em ordem LRU: quadros lidos recentemente ficam no fim e não são despejados antes de vizinhos frios. */
  private tocarDecodificado(chave: string): ImageBitmap | undefined {
    const bmp = this.decodificados.get(chave);
    if (!bmp) return undefined;
    this.decodificados.delete(chave);
    this.decodificados.set(chave, bmp);
    return bmp;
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
      void carregarImagem(url, controle.signal).then((bmp) => {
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

  private iniciar(ch: ChapterEntry, completo: boolean): void {
    if (ch.source !== 'video' || this.destruido) return;
    let t = this.trechos.get(ch.id);
    if (!t) {
      const total = ch.frames[this.tela];
      if (!total) return;
      const { ordem, esparsos } = ordemDeDownload(total);
      t = {
        arquivos: new Array(total),
        controle: new AbortController(),
        baixados: 0,
        iniciados: new Uint8Array(total),
        foco: 0,
        direcao: 1,
        ordem,
        proximo: 0,
        esparsos,
        completo,
        trabalhando: 0,
      };
      this.trechos.set(ch.id, t);
    }
    t.completo = completo;
    // Cada trabalhador pega o próximo índice antes do 1º await: o laço para assim que a fila do nível acaba.
    while (t.trabalhando < CONCORRENCIA_REDE && t.proximo < (t.completo ? t.ordem.length : t.esparsos)) {
      t.trabalhando++;
      void this.trabalhar(ch, t);
    }
  }

  private proximoIndice(t: Trecho): number | undefined {
    const total = t.arquivos.length;
    while (t.proximo < t.esparsos) {
      const idx = t.ordem[t.proximo++];
      if (idx !== undefined && !t.iniciados[idx]) {
        t.iniciados[idx] = 1;
        return idx;
      }
    }
    if (!t.completo) return undefined;
    // Prioriza uma janela deslizante à frente da posição atual (mais os vizinhos imediatos atrás) antes do passo global.
    const foco = t.foco;
    const dir = t.direcao;
    for (const offset of [0, -dir]) {
      const idx = foco + offset;
      if (idx >= 0 && idx < total && !t.iniciados[idx]) {
        t.iniciados[idx] = 1;
        return idx;
      }
    }
    for (let k = 1; k <= PREFETCH_REDE; k++) {
      const idx = foco + k * dir;
      if (idx >= 0 && idx < total && !t.iniciados[idx]) {
        t.iniciados[idx] = 1;
        return idx;
      }
    }
    for (let k = 2; k <= 4; k++) {
      const idx = foco - k * dir;
      if (idx >= 0 && idx < total && !t.iniciados[idx]) {
        t.iniciados[idx] = 1;
        return idx;
      }
    }
    while (t.proximo < t.ordem.length) {
      const idx = t.ordem[t.proximo++];
      if (idx !== undefined && !t.iniciados[idx]) {
        t.iniciados[idx] = 1;
        return idx;
      }
    }
    return undefined;
  }

  private async trabalhar(ch: ChapterEntry, t: Trecho): Promise<void> {
    const total = t.arquivos.length;
    try {
      while (!t.controle.signal.aborted) {
        const indice = this.proximoIndice(t);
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
    } finally {
      t.trabalhando--;
    }
  }

  private pedir(id: string, t: Trecho, indice: number): void {
    this.enfileirar(id, t, indice);
    this.drenar();
  }

  private enfileirar(id: string, t: Trecho, indice: number): void {
    if (indice < 0 || indice >= t.arquivos.length) return;
    const chave = `${id}:${indice}`;
    if (this.decodificados.has(chave) || this.emDecodificacao.has(chave)) return;
    const blob = t.arquivos[indice];
    if (!blob) return;
    this.emDecodificacao.add(chave);
    this.fila.push({ chave, blob });
  }

  private drenar(): void {
    while (this.decodificando < CONCORRENCIA_DECODIFICACAO && this.fila.length > 0) {
      // Mais recente primeiro: o pedido de agora vale mais que um prefetch antigo.
      const item = this.fila.pop();
      if (!item) break;
      this.decodificando++;
      void createImageBitmap(item.blob)
        .then((bmp) => {
          const [idTrecho, idxStr] = item.chave.split(':');
          const trecho = idTrecho ? this.trechos.get(idTrecho) : undefined;
          if (this.destruido || !trecho) return bmp.close();
          this.decodificados.set(item.chave, bmp);
          this.limitar();
          const idx = Number(idxStr);
          if (idx === 0 || idx === trecho.arquivos.length - 1 || Math.abs(idx - trecho.foco) <= 2) {
            this.aoCarregar();
          }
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

/** Primeiro e último quadros, depois 1 a cada 8 (o conjunto esparso), 1 a cada 2 e o resto. */
function ordemDeDownload(total: number): { ordem: number[]; esparsos: number } {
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
  for (let i = 0; i < total; i += 8) pôr(i);
  const esparsos = ordem.length;
  for (const passo of [2, 1]) for (let i = 0; i < total; i += passo) pôr(i);
  return { ordem, esparsos };
}

/**
 * Imagem avulsa (pôster, keyframe) por <img>: o pedido é o mesmo do <link rel=preload as=image> e do fundo
 * em CSS, então o navegador reaproveita o que já baixou (com fetch() o arquivo vinha duas vezes).
 */
async function carregarImagem(url: string, signal: AbortSignal): Promise<ImageBitmap | null> {
  const img = new Image();
  img.decoding = 'async';
  const abortar = (): void => img.removeAttribute('src');
  signal.addEventListener('abort', abortar, { once: true });
  img.src = url;
  try {
    await img.decode();
    if (signal.aborted) return null;
    return await createImageBitmap(img);
  } catch {
    return null;
  } finally {
    signal.removeEventListener('abort', abortar);
  }
}
