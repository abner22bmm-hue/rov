// Desenho no canvas fixo: imagem em modo "cover" respeitando o ponto de interesse (focus),
// crossfade entre duas imagens e degradê de céu do modo placeholder.

type Imagem = CanvasImageSource & { width: number; height: number };

/** Distância entre os pontos da dissolução em meio-tom (px CSS). */
const ESPACO_PONTOS = 14;

export class Pintor {
  private readonly ctx: CanvasRenderingContext2D;
  private mascara: HTMLCanvasElement | null = null;
  /** Grade da dissolução (x, y, limiar) para o tamanho atual da tela; refeita quando o tamanho muda. */
  private pontos: Float32Array | null = null;
  private largura = 0;
  private altura = 0;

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
    const w = Math.round(document.documentElement.clientWidth * dpr);
    const h = Math.round(document.documentElement.clientHeight * dpr);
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
    const r = retanguloCss(img, this.largura, this.altura, posicao);
    this.ctx.drawImage(img, r.x, r.y, r.w, r.h);
  }

  /**
   * Loop de vídeo se desfazendo em meio-tom (troca loop ↔ filme no modo 'rolagem'): desenha `img` (o quadro atual
   * do vídeo do loop) só dentro de uma grade de pontos cujo raio depende de `cobertura` (1 = tela inteira, 0 = nada).
   * Cada ponto some num limiar próprio (ruído suave), então a imagem se esfarela de forma orgânica, não em faixas.
   */
  dissolver(img: Imagem, posicao: [number, number], cobertura: number): void {
    const c = limitar(cobertura, 0, 1);
    if (c <= 0.001) return;
    if (c >= 0.999) {
      this.cobrirComoCss(img, posicao);
      return;
    }
    // A máscara é feita em px CSS (não no DPR do canvas) e esticada no fim: ~2,25× menos pixels por quadro.
    const lw = Math.max(1, document.documentElement.clientWidth);
    const lh = Math.max(1, document.documentElement.clientHeight);
    const off = (this.mascara ??= document.createElement('canvas'));
    if (off.width !== lw || off.height !== lh) {
      off.width = lw;
      off.height = lh;
      this.pontos = null;
    }
    const octx = off.getContext('2d');
    if (!octx) return;
    const pontos = (this.pontos ??= gradeDePontos(lw, lh));
    const rMax = ESPACO_PONTOS * 0.75; // pontos vizinhos se sobrepõem: cobertura total em c = 1
    octx.globalCompositeOperation = 'source-over';
    octx.clearRect(0, 0, lw, lh);
    octx.fillStyle = '#fff';
    octx.beginPath();
    for (let k = 0; k < pontos.length; k += 3) {
      const r = rMax * limitar((c - (pontos[k + 2] ?? 0) * 0.75) / 0.25, 0, 1);
      if (r < 0.3) continue;
      const x = pontos[k] ?? 0;
      const y = pontos[k + 1] ?? 0;
      octx.moveTo(x + r, y);
      octx.arc(x, y, r, 0, Math.PI * 2);
    }
    octx.fill();
    octx.globalCompositeOperation = 'source-in';
    const r = retanguloCss(img, lw, lh, posicao);
    octx.drawImage(img, r.x, r.y, r.w, r.h);
    octx.globalCompositeOperation = 'source-over';
    this.ctx.drawImage(off, 0, 0, this.largura, this.altura);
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

/**
 * Grade hexagonal de pontos (px CSS) com o limiar 0–1 em que cada um some: ruído suave mais uma leve inclinação
 * de baixo para cima, para a imagem se esfarelar de forma orgânica, não em faixas.
 */
function gradeDePontos(lw: number, lh: number): Float32Array {
  const lista: number[] = [];
  const passo = ESPACO_PONTOS;
  let col = 0;
  for (let x = passo / 2; x < lw + passo; x += passo, col++) {
    const desloc = col % 2 ? passo / 2 : 0;
    for (let y = desloc; y < lh + passo; y += passo) {
      const ruido = 0.5 + 0.28 * Math.sin(x * 0.011 + Math.sin(y * 0.007) * 2) + 0.17 * Math.sin(x * 0.027 - y * 0.019 + 1.3);
      lista.push(x, y, limitar(0.62 * ruido + 0.38 * (y / lh), 0, 1));
    }
  }
  return new Float32Array(lista);
}

/** Retângulo de "cover" na semântica do CSS `object-position: x% y%`. */
function retanguloCss(img: Imagem, cw: number, ch: number, posicao: [number, number]): { x: number; y: number; w: number; h: number } {
  // <video>: o tamanho real do quadro está em videoWidth/videoHeight (width/height são o tamanho do elemento).
  const iw = img instanceof HTMLVideoElement ? img.videoWidth || img.width : img.width;
  const ih = img instanceof HTMLVideoElement ? img.videoHeight || img.height : img.height;
  const escala = Math.max(cw / iw, ch / ih);
  const w = iw * escala;
  const h = ih * escala;
  return { x: (cw - w) * posicao[0], y: (ch - h) * posicao[1], w, h };
}

function limitar(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}
