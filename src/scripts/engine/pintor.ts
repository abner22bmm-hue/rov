// Desenho no canvas fixo: imagem em modo "cover" respeitando o ponto de interesse (focus),
// transição por desintegração loop ↔ filme e degradê de céu do modo placeholder.
import { Desintegrador } from './desintegrar';

type Imagem = CanvasImageSource & { width: number; height: number };

export class Pintor {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly desintegrador = new Desintegrador();
  private largura = 0;
  private altura = 0;
  private larguraCss = 0;
  private alturaCss = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly maxDpr: number,
  ) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D indisponível');
    this.ctx = ctx;
    this.redimensionar();
  }

  /** Ajusta o tamanho do canvas à janela (DPR limitado). Devolve true se mudou. */
  redimensionar(): boolean {
    const dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
    // Área sem a barra de rolagem (igual ao <video> e à máscara, que ocupam 100% do palco fixo).
    this.larguraCss = document.documentElement.clientWidth;
    this.alturaCss = document.documentElement.clientHeight;
    const w = Math.round(this.larguraCss * dpr);
    const h = Math.round(this.alturaCss * dpr);
    if (w === this.largura && h === this.altura) return false;
    this.largura = this.canvas.width = w;
    this.altura = this.canvas.height = h;
    return true;
  }

  /** Desenha `img` cobrindo o canvas, mantendo `foco` (0–1) visível; `zoom` ≥ 1; `alpha` 0–1. */
  cobrir(img: CanvasImageSource & { width: number; height: number }, foco: [number, number], zoom = 1, alpha = 1): void {
    const { largura: cw, altura: ch, ctx } = this;
    const escala = Math.max(cw / img.width, ch / img.height) * zoom;
    const dw = img.width * escala;
    const dh = img.height * escala;
    const dx = limitar(cw / 2 - foco[0] * dw, cw - dw, 0);
    const dy = limitar(ch / 2 - foco[1] * dh, ch - dh, 0);
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.globalAlpha = 1;
  }

  /** Cover com a mesma conta do CSS `object-position: x% y%` (para casar com o <video> e a máscara dos loops). */
  cobrirComoCss(img: Imagem, posicao: [number, number]): void {
    // As medidas reais do vídeo evitam usar o tamanho do elemento; a conta não aloca por desenho.
    const iw = img instanceof HTMLVideoElement ? img.videoWidth || img.width : img.width;
    const ih = img instanceof HTMLVideoElement ? img.videoHeight || img.height : img.height;
    const escala = Math.max(this.largura / iw, this.altura / ih);
    const w = iw * escala, h = ih * escala;
    this.ctx.drawImage(img, (this.largura - w) * posicao[0], (this.altura - h) * posicao[1], w, h);
  }

  /**
   * Transição preta: o loop congelado desaparece no preto e o filme nasce dele (`saida`), ou o último quadro do filme
   * desaparece e o loop nasce (`chegada`). `bmpFilme` é o quadro extremo do filme (única fonte de captura do lado
   * do filme, nunca o canvas); `focoFilme` é o foco do trecho. Sem `bmpFilme` na saída o preto segura em t = 0,5.
   */
  desintegrar(
    imgLoop: Imagem | null,
    posicao: [number, number],
    progresso: number,
    sentido: 'saida' | 'chegada',
    tela: 'desktop' | 'mobile',
    chave: string,
    bmpFilme: Imagem | null,
    focoFilme: [number, number],
  ): boolean {
    return this.desintegrador.desenhar(
      this.ctx, this.canvas, imgLoop, posicao, progresso, sentido, tela, chave, bmpFilme, focoFilme,
      this.larguraCss, this.alturaCss,
    );
  }

  /** A rampa de 300 ms (quadro 0 do filme chegou atrasado) pede redesenho mesmo sem rolagem. */
  transicaoAnimando(): boolean {
    return this.desintegrador.animando();
  }

  segurarPreto(): void {
    this.desintegrador.segurarPreto(this.ctx, this.largura, this.altura);
  }

  prepararTransicao(tela: 'desktop' | 'mobile', posicao: [number, number]): void {
    this.desintegrador.preparar(tela, posicao, this.larguraCss, this.alturaCss);
  }

  congelarSaida(imgLoop: Imagem | null, chave: string, usarReserva: boolean): boolean {
    return this.desintegrador.congelarSaida(imgLoop ?? (usarReserva ? this.canvas : null), chave);
  }

  /** Mantém a origem visível durante a busca do instante de retomada do vídeo. */
  mostrarSaidaCongelada(chave: string, posicao: [number, number]): boolean {
    const img = this.desintegrador.saidaCongelada(chave);
    if (!img) return false;
    this.cobrirComoCss(img, posicao);
    return true;
  }

  limparTransicao(): void {
    this.desintegrador.limparCongelamento();
  }

  /** Degradê vertical de céu entre duas cores-base, com uma faixa clara embaixo (nuvens). */
  degrade(topo: string, base: string, alpha = 1, fim = '#FFFFFF'): void {
    const { largura: cw, altura: ch, ctx } = this;
    const g = ctx.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, topo);
    g.addColorStop(0.62, base);
    g.addColorStop(1, fim);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);
    ctx.globalAlpha = 1;
  }

  /**
   * Camada transparente sobre o quadro (nuvens do placeholder): mostra a metade de `folha` que começa em
   * `desloc` (0 = topo, 1 = metade de baixo), esticada na tela inteira; `espelhar` inverte na horizontal.
   */
  camada(folha: HTMLCanvasElement, desloc: number, alpha: number, espelhar = false): void {
    const { largura: cw, altura: ch, ctx } = this;
    const meia = folha.height / 2;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (espelhar) {
      ctx.translate(cw, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(folha, 0, limitar(desloc, 0, 1) * meia, folha.width, meia, 0, 0, cw, ch);
    ctx.restore();
  }
}

function limitar(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}
