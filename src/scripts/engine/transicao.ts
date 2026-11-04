// Transição "nuvem de meio-tom" (MOTION.md) entre um loop de vídeo e o filme controlado pelo scroll.
// Uma nuvem de pontos brancos cresce da base e cobre a tela; por baixo dela o motor troca vídeo ↔ canvas;
// depois a nuvem se desfaz em pontos que sobem e se espalham. Fallback: flash branco (celular fraco).

export interface OpcoesTransicao {
  cobrirMs: number;
  revelarMs: number;
}

const ESPACO = 16; // distância entre pontos (px CSS)
const RAIO_MAX = ESPACO * 0.78; // pontos vizinhos se tocam: cobertura total

export class Transicao {
  private readonly ctx: CanvasRenderingContext2D;
  private largura = 0;
  private altura = 0;
  private dpr = 1;
  private ocupada = false;
  readonly modoFlash: boolean;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly cor: string,
    /** Duração do flash branco (celular fraco), em ms. */
    private readonly flashMs: { entrarMs: number; sairMs: number } = { entrarMs: 250, sairMs: 400 },
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D indisponível');
    this.ctx = ctx;
    const nav = navigator as Navigator & { deviceMemory?: number };
    this.modoFlash = window.innerWidth < 820 && ((nav.deviceMemory ?? 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4);
  }

  get emAndamento(): boolean {
    return this.ocupada;
  }

  /** Cobre a tela, chama `trocar` (pode ser assíncrona) com a tela coberta e revela. */
  async executar(trocar: () => void | Promise<void>, opcoes: OpcoesTransicao): Promise<void> {
    if (this.ocupada) {
      await trocar();
      return;
    }
    this.ocupada = true;
    this.medir();
    this.canvas.hidden = false;
    try {
      if (this.modoFlash) {
        await this.animar(this.flashMs.entrarMs, (t) => this.flash(t));
        await trocar();
        await this.animar(this.flashMs.sairMs, (t) => this.flash(1 - t));
      } else {
        await this.animar(opcoes.cobrirMs, (t) => this.cobrir(suave(t)));
        await trocar();
        await this.animar(opcoes.revelarMs, (t) => this.revelar(suave(t)));
      }
    } finally {
      this.ctx.clearRect(0, 0, this.largura, this.altura);
      this.canvas.hidden = true;
      this.ocupada = false;
    }
  }

  private medir(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.largura = this.canvas.width = Math.round(window.innerWidth * this.dpr);
    this.altura = this.canvas.height = Math.round(window.innerHeight * this.dpr);
  }

  private animar(ms: number, passo: (t: number) => void): Promise<void> {
    return new Promise((resolver) => {
      const inicio = performance.now();
      const quadro = (agora: number): void => {
        const t = Math.min(1, (agora - inicio) / ms);
        passo(t);
        if (t < 1) requestAnimationFrame(quadro);
        else resolver();
      };
      requestAnimationFrame(quadro);
    });
  }

  private flash(alpha: number): void {
    const { ctx } = this;
    ctx.clearRect(0, 0, this.largura, this.altura);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.cor;
    ctx.fillRect(0, 0, this.largura, this.altura);
    ctx.globalAlpha = 1;
  }

  /** t = 0 → nada; t = 1 → tela toda coberta. A frente sobe da base com borda irregular. */
  private cobrir(t: number): void {
    this.pontos((x, y) => {
      const borda = this.borda(x, 0) * 0.2;
      const frente = 1 - t * 1.35 + borda; // 0 = topo, 1 = base
      const d = (y / this.altura - frente) / 0.18; // >0 = abaixo da frente
      return { raio: RAIO_MAX * limitar(d, 0, 1), dx: 0, dy: 0 };
    }, t >= 1);
  }

  /** t = 0 → coberto; t = 1 → limpo. Pontos encolhem de baixo para cima, subindo e se espalhando. */
  private revelar(t: number): void {
    const cx = this.largura / 2;
    this.pontos((x, y) => {
      const borda = this.borda(x, 1.7) * 0.22;
      const frente = 1.2 - t * 1.45 + borda;
      const d = (frente - y / this.altura) / 0.22; // >0 = acima da frente (ainda coberto)
      const k = limitar(d, 0, 1);
      const solto = 1 - k;
      return {
        raio: RAIO_MAX * k,
        dx: ((x - cx) / cx) * solto * 40 * this.dpr,
        dy: -solto * 70 * this.dpr,
      };
    }, false);
  }

  /** Borda ondulada e suave (0–1), como o contorno de uma nuvem; `fase` muda o desenho. */
  private borda(x: number, fase: number): number {
    const u = x / this.dpr;
    const v = Math.sin(u * 0.0042 + fase) * 0.55 + Math.sin(u * 0.0113 + fase * 2.3) * 0.3 + Math.sin(u * 0.031 + fase * 4.1) * 0.15;
    return 0.5 + 0.5 * v;
  }

  private pontos(
    fn: (x: number, y: number) => { raio: number; dx: number; dy: number },
    cheio: boolean,
  ): void {
    const { ctx } = this;
    ctx.clearRect(0, 0, this.largura, this.altura);
    ctx.fillStyle = this.cor;
    if (cheio) {
      ctx.fillRect(0, 0, this.largura, this.altura);
      return;
    }
    const passo = ESPACO * this.dpr;
    ctx.beginPath();
    let col = 0;
    for (let x = passo / 2; x < this.largura + passo; x += passo, col++) {
      const desloc = col % 2 ? passo / 2 : 0;
      for (let y = desloc; y < this.altura + passo; y += passo) {
        const { raio, dx, dy } = fn(x, y);
        if (raio < 0.4) continue;
        const r = raio * this.dpr;
        ctx.moveTo(x + dx + r, y + dy);
        ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  }
}

function limitar(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function suave(t: number): number {
  return t * t * (3 - 2 * t);
}
