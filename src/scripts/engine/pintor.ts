// Desenho no canvas fixo: imagem em modo "cover" respeitando o ponto de interesse (focus),
// transição loop ↔ filme (líquida em WebGL, ou a preta em Canvas 2D como fallback) e degradê de céu do modo placeholder.
import { motion, type LoopId } from '../../config/motion';
import { semWebglForcado } from './debug';
import { Desintegrador, filmeVisivel } from './desintegrar';
import { TransicaoLiquida, corCssDe, estiloDaFaixa, filmeVisivelLiquida, temaDaFaixaLiquida } from './transicao-liquida';
import type { Theme } from './types';

type Imagem = CanvasImageSource & { width: number; height: number };

export class Pintor {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly desintegrador = new Desintegrador();
  /** v12: transição líquida em WebGL; null quando o estilo é 'preta'. Sem WebGL ou com o contexto perdido, o
   *  Desintegrador (transição preta) assume sem quebrar. */
  private readonly liquida: TransicaoLiquida | null =
    motion.transitions.estilo === 'liquida' && !semWebglForcado() ? new TransicaoLiquida() : null;
  private largura = 0;
  private altura = 0;
  private larguraCss = 0;
  private alturaCss = 0;
  private dpr = 1;
  /** Canvas na resolução do buffer WebGL durante a faixa líquida no celular (ver `ajustarFaixa`). */
  private reduzida = false;
  private quadroAtual: {
    bmp: Imagem;
    fx: number;
    fy: number;
    vizinho: Imagem | null;
    pesoAlpha: number;
  } | null = null;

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
    this.dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
    // Área sem a barra de rolagem (igual ao <video> e à máscara, que ocupam 100% do palco fixo).
    this.larguraCss = document.documentElement.clientWidth;
    this.alturaCss = document.documentElement.clientHeight;
    return this.aplicarTamanho();
  }

  /** Buffer do canvas: DPR limitado, ou, numa faixa líquida reduzida, a resolução exata do buffer WebGL (cópia 1:1). */
  private aplicarTamanho(): boolean {
    const esc = this.reduzida ? motion.transitions.liquida.resolucao.mobile : this.dpr;
    const w = Math.max(1, Math.round(this.larguraCss * esc));
    const h = Math.max(1, Math.round(this.alturaCss * esc));
    if (w === this.largura && h === this.altura) return false;
    this.largura = this.canvas.width = w;
    this.altura = this.canvas.height = h;
    this.quadroAtual = null;
    return true;
  }

  /**
   * Celular (`liquida.canvasReduzido.mobile`): enquanto o shader da transição líquida desenha (fora das pontas
   * `extremo`), o canvas principal desce para o tamanho do buffer WebGL e o compositor o amplia por CSS, como já faz com
   * o canvas inteiro. Sem isso, cada quadro da faixa reamostrava o buffer de 0,25× para a tela inteira na CPU (~15 ms com
   * CPU 4× mais lenta). A imagem é a mesma (o efeito já nasce em 0,25×); as pontas e o filme voltam ao DPR integral.
   * Pura função de `t` e da tela: chamado pelo motor antes de qualquer desenho do quadro (`null` = fora de faixa).
   */
  ajustarFaixa(t: number | null, tela: 'desktop' | 'mobile', chave: string): void {
    let reduzir = false;
    if (t !== null && tela === 'mobile' && motion.transitions.liquida.canvasReduzido.mobile && this.liquidaAtiva()) {
      const ext = motion.transitions.liquida.extremo;
      const abrir = estiloDaFaixa(chave).forma === 'abrir';
      reduzir = t > ext && !(abrir && t >= 1 - ext);
    }
    if (reduzir === this.reduzida) return;
    this.reduzida = reduzir;
    this.aplicarTamanho();
  }

  private desenharCoberto(img: Imagem, foco: [number, number], zoom = 1, alpha = 1): void {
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

  /** Desenha `img` cobrindo o canvas, mantendo `foco` (0–1) visível; `zoom` ≥ 1; `alpha` 0–1. */
  cobrir(img: CanvasImageSource & { width: number; height: number }, foco: [number, number], zoom = 1, alpha = 1): void {
    this.quadroAtual = null;
    this.desenharCoberto(img, foco, zoom, alpha);
  }

  /** Desenha o quadro (e mistura opcional com o próximo), evitando `drawImage` quando nada mudou na tela. */
  pintarQuadro(img: Imagem, foco: [number, number], vizinho: Imagem | null = null, peso = 0): boolean {
    const pesoAlpha = vizinho && peso > 0 ? Math.min(255, Math.round(peso * 255)) : 0;
    const v = pesoAlpha > 0 ? vizinho : null;
    const ant = this.quadroAtual;
    if (ant && ant.bmp === img && ant.fx === foco[0] && ant.fy === foco[1] && ant.vizinho === v && ant.pesoAlpha === pesoAlpha) {
      return false;
    }
    this.desenharCoberto(img, foco, 1, 1);
    if (v) this.desenharCoberto(v, foco, 1, pesoAlpha / 255);
    this.quadroAtual = { bmp: img, fx: foco[0], fy: foco[1], vizinho: v, pesoAlpha };
    return true;
  }

  /** Cover com a mesma conta do CSS `object-position: x% y%` (para casar com o <video> e a máscara dos loops). */
  cobrirComoCss(img: Imagem, posicao: [number, number], alpha = 1): void {
    this.quadroAtual = null;
    // As medidas reais do vídeo evitam usar o tamanho do elemento; a conta não aloca por desenho.
    const iw = img instanceof HTMLVideoElement ? img.videoWidth || img.width : img.width;
    const ih = img instanceof HTMLVideoElement ? img.videoHeight || img.height : img.height;
    const escala = Math.max(this.largura / iw, this.altura / ih);
    const w = iw * escala, h = ih * escala;
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(img, (this.largura - w) * posicao[0], (this.altura - h) * posicao[1], w, h);
    this.ctx.globalAlpha = 1;
  }

  /** Preenche o canvas inteiro com uma cor (o branco do fluxo, v12 fase 3). */
  preencher(cor: string): void {
    this.quadroAtual = null;
    this.ctx.globalAlpha = 1;
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.fillStyle = cor;
    this.ctx.fillRect(0, 0, this.largura, this.altura);
  }

  /**
   * Transição loop ↔ filme. Líquida (WebGL) quando há WebGL; senão a preta: o loop congelado desaparece no preto e o filme
   * nasce dele (`saida`), ou o último quadro do filme desaparece e o loop nasce (`chegada`). `bmpFilme` é o quadro extremo
   * do filme (única fonte de captura do lado do filme, nunca o canvas); `focoFilme` é o foco do trecho. Sem `bmpFilme` na
   * saída a cobertura segura em t = 0,5. `chave` = `<trecho>:<saida|chegada>:<loop>` (também escolhe o estilo líquido).
   */
  desintegrar(
    imgLoop: Imagem | null,
    idLoop: LoopId,
    posicao: [number, number],
    progresso: number,
    sentido: 'saida' | 'chegada',
    tela: 'desktop' | 'mobile',
    chave: string,
    bmpFilme: Imagem | null,
    focoFilme: [number, number],
  ): boolean {
    this.quadroAtual = null;
    const estilo = estiloDaFaixa(chave);
    if (this.liquidaAtiva()) {
      // A saída continua sendo congelada pelo Desintegrador (mesma captura do fallback); a líquida só a lê.
      const congelado = sentido === 'saida' && this.desintegrador.congelarSaida(imgLoop, chave)
        ? this.desintegrador.saidaCongelada(chave) : null;
      if (sentido === 'chegada' || congelado) {
        return this.liquida!.desenhar(
          this.ctx, this.canvas, congelado, imgLoop, idLoop, posicao, progresso, sentido, tela, chave, bmpFilme, focoFilme,
          this.larguraCss, this.alturaCss, estilo,
        );
      }
      return false;
    }
    return this.desintegrador.desenhar(
      this.ctx, this.canvas, imgLoop, posicao, progresso, sentido, tela, chave, bmpFilme, focoFilme,
      this.larguraCss, this.alturaCss, estilo,
    );
  }

  /** Há transição líquida em uso agora (estilo 'liquida' com WebGL vivo). */
  liquidaAtiva(): boolean {
    return this.liquida !== null && this.liquida.ativa;
  }

  /** O motor deve pintar o quadro extremo do filme em resolução integral neste t? Depende do efeito em uso. */
  filmeVisivel(t: number, sentido: 'saida' | 'chegada', tela: 'desktop' | 'mobile', chave: string): boolean {
    const estilo = estiloDaFaixa(chave);
    return this.liquidaAtiva() ? filmeVisivelLiquida(t, sentido, estilo) : filmeVisivel(t, sentido, tela, estilo);
  }

  /** Tema do texto imposto pela cobertura neste t da faixa (escura: claro-sobre-escuro; clara: escuro-sobre-claro), ou
   *  null quando vale o tema normal do trecho. Tanto WebGL quanto fallback 2D seguem o mesmo estilo de faixa. */
  temaDaFaixa(t: number, chave: string): Theme | null {
    if (motion.transitions.estilo === 'liquida') return temaDaFaixaLiquida(t, estiloDaFaixa(chave));
    return t >= 0.2 && t <= 0.8 ? 'light-on-dark' : null;
  }

  /** A rampa de 300 ms (quadro 0 do filme chegou atrasado) pede redesenho mesmo sem rolagem. */
  transicaoAnimando(): boolean {
    return this.desintegrador.animando();
  }

  segurarPreto(): void {
    this.quadroAtual = null;
    this.desintegrador.segurarPreto(this.ctx, this.largura, this.altura);
  }

  /** Cor de reserva coerente com o estilo da faixa enquanto o quadro extremo ainda carrega da rede. */
  segurarTransicao(chave: string): void {
    this.quadroAtual = null;
    this.desintegrador.segurarCor(this.ctx, this.largura, this.altura, corCssDe(estiloDaFaixa(chave).cobertura));
  }

  prepararTransicao(tela: 'desktop' | 'mobile', posicao: [number, number]): void {
    if (this.liquidaAtiva()) {
      this.liquida!.preparar(tela, this.larguraCss, this.alturaCss);
      return;
    }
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
    this.liquida?.limpar();
    this.desintegrador.limparCongelamento();
  }

  destruir(): void {
    this.quadroAtual = null;
    this.liquida?.destruir();
    this.desintegrador.destruir();
  }

  /** Degradê vertical de céu entre duas cores-base, com uma faixa clara embaixo (nuvens). */
  degrade(topo: string, base: string, alpha = 1, fim = '#FFFFFF'): void {
    this.quadroAtual = null;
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
    this.quadroAtual = null;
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
