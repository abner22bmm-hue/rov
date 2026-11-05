// Transição reversível em quatro fases. Toda a variação depende do scroll, nunca do relógio.
type Imagem = CanvasImageSource & { width: number; height: number };
type Tela = 'desktop' | 'mobile';

export class Desintegrador {
  private readonly loop = document.createElement('canvas');
  private readonly loopChegada = document.createElement('canvas');
  private readonly origem = document.createElement('canvas');
  private readonly comp = document.createElement('canvas');
  private readonly mascara = document.createElement('canvas');
  private readonly feixes = document.createElement('canvas');
  private readonly franja = document.createElement('canvas');
  private readonly amostra = document.createElement('canvas');
  private readonly nevoa = document.createElement('canvas');
  private readonly lctx = this.loop.getContext('2d')!;
  private readonly lcctx = this.loopChegada.getContext('2d')!;
  private readonly octx = this.origem.getContext('2d')!;
  private readonly cctx = this.comp.getContext('2d')!;
  private readonly mctx = this.mascara.getContext('2d')!;
  private readonly fctx = this.feixes.getContext('2d')!;
  private readonly rgb = this.franja.getContext('2d')!;
  private readonly actx = this.amostra.getContext('2d', { willReadFrequently: true })!;
  private textura: CanvasPattern | null = null;
  private erosao: CanvasGradient[] = [];
  /** [x, y, largura, altura, deslocamento, semente] em pixels do buffer. */
  private barras = new Float32Array(0);
  /** [y, altura, deslocamento] em pixels do buffer. */
  private fatias = new Float32Array(0);
  private chave = '';
  private chaveSaida = '';
  private chaveChegada = '';
  private origemPronta = false;
  private franjaPronta = false;
  private largura = 0;
  private altura = 0;
  private focoX = -1;
  private focoY = -1;
  private tela: Tela = 'desktop';

  constructor() {
    // A névoa é uma textura pequena reutilizada; nenhum gradiente ou ponto é alocado no desenho.
    this.nevoa.width = this.nevoa.height = 192;
    const ctx = this.nevoa.getContext('2d')!;
    const g = ctx.createRadialGradient(96, 96, 0, 96, 96, 96);
    g.addColorStop(0, '#FDFDFE');
    g.addColorStop(0.35, '#F4FAFF');
    g.addColorStop(0.65, 'rgba(220,238,255,0.65)');
    g.addColorStop(1, 'rgba(220,238,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 192, 192);
    this.amostra.width = 160;
    this.amostra.height = 100;
  }

  limparCongelamento(): void {
    this.chave = '';
    this.chaveSaida = '';
    this.chaveChegada = '';
    this.origemPronta = false;
  }

  /** Captura antes de pintar o filme: sem vídeo/pôster, conserva a imagem que já estava visível. */
  congelarSaida(fonte: Imagem | null, chave: string): boolean {
    return this.congelarLoop(fonte, chave, 'saida');
  }

  saidaCongelada(chave: string): HTMLCanvasElement | null {
    return this.chaveSaida === chave ? this.loop : null;
  }

  private congelarLoop(fonte: Imagem | null, chave: string, sentido: 'saida' | 'chegada'): boolean {
    const anterior = sentido === 'saida' ? this.chaveSaida : this.chaveChegada;
    if (anterior === chave) return true;
    if (!fonte) return false;
    const w = fonte instanceof HTMLVideoElement ? fonte.videoWidth : fonte.width;
    const h = fonte instanceof HTMLVideoElement ? fonte.videoHeight : fonte.height;
    if (!w || !h) return false;
    const buf = sentido === 'saida' ? this.loop : this.loopChegada;
    const ctx = sentido === 'saida' ? this.lctx : this.lcctx;
    buf.width = w; buf.height = h;
    ctx.drawImage(fonte, 0, 0, w, h);
    if (sentido === 'saida') this.chaveSaida = chave;
    else this.chaveChegada = chave;
    return true;
  }

  /** Prepara texturas no tempo ocioso, antes de o usuário entrar na transição. */
  preparar(tela: Tela, foco: [number, number]): void {
    const escala = tela === 'mobile' ? 0.75 : 1;
    this.garantirBuffers(
      Math.max(1, Math.round(document.documentElement.clientWidth * escala)),
      Math.max(1, Math.round(document.documentElement.clientHeight * escala)),
      tela, foco,
    );
  }

  /** O canvas já contém o extremo EXATO do filme. Sem ele, a saída segura o loop congelado. */
  desenhar(
    ctx: CanvasRenderingContext2D,
    canvasDestino: HTMLCanvasElement,
    fonteLoop: Imagem | null,
    focoLoop: [number, number],
    progresso: number,
    sentido: 'saida' | 'chegada',
    tela: Tela,
    chaveTransicao: string,
    filmePronto: boolean,
  ): boolean {
    const cw = canvasDestino.width, ch = canvasDestino.height;
    if (cw <= 0 || ch <= 0) return false;
    if (this.chave !== chaveTransicao) {
      this.chave = chaveTransicao;
      this.origemPronta = false;
    }
    // Duas pontas independentes: rebobinar L2 na chegada não pode apagar a captura da saída.
    if (!this.congelarLoop(fonteLoop, chaveTransicao, sentido)) return false;
    const loop = sentido === 'saida' ? this.loop : this.loopChegada;
    if (sentido === 'chegada' && !filmePronto) return false;
    const t = filmePronto ? limitar(progresso, 0, 1) : 0;
    if (t === 0) {
      if (sentido === 'saida') desenharCoverCss(ctx, loop, cw, ch, focoLoop);
      return true;
    }
    if (t >= 0.9) {
      if (sentido === 'chegada') desenharCoverCss(ctx, loop, cw, ch, focoLoop);
      return true; // Últimos 10% nítidos, sem preparar ou compor camadas invisíveis.
    }
    this.preparar(tela, focoLoop);
    const lw = this.largura, lh = this.altura;
    if (!this.origemPronta) {
      if (sentido === 'saida') desenharCoverCss(this.octx, loop, lw, lh, focoLoop);
      else this.octx.drawImage(canvasDestino, 0, 0, lw, lh);
      this.origemPronta = true;
      this.franjaPronta = false;
    }
    if (sentido === 'chegada') desenharCoverCss(ctx, loop, cw, ch, focoLoop);

    // Depois de 72%, a máscara já é transparente: só o pequeno resíduo focal ainda precisa desenhar.
    if (t < 0.72) {
      this.cctx.globalCompositeOperation = 'source-over';
      this.cctx.clearRect(0, 0, lw, lh);
      this.cctx.drawImage(this.origem, 0, 0);
      const arrasto = envelope(t, 0.12, 0.32, 0.52);
      if (arrasto > 0) {
        for (let i = 0; i < this.fatias.length; i += 3) {
          const y = this.fatias[i]!, h = this.fatias[i + 1]!;
          const dx = this.fatias[i + 2]! * arrasto;
          // A base é contínua; fatias de 2–6 px não deixam as lacunas da implementação inicial.
          this.cctx.drawImage(this.origem, 0, y, lw, h, dx, y, lw, h);
        }
      }
      this.mctx.globalCompositeOperation = 'source-over';
      this.mctx.globalAlpha = 1;
      this.mctx.fillStyle = '#fff';
      this.mctx.fillRect(0, 0, lw, lh);
      this.mctx.globalCompositeOperation = 'destination-out';
      this.mctx.globalAlpha = suave(0.1, 0.3, t);
      this.mctx.fillStyle = this.textura!;
      this.mctx.fillRect(0, 0, lw, lh);
      this.mctx.globalAlpha = 1;
      this.mctx.globalCompositeOperation = 'destination-in';
      this.mctx.fillStyle = this.erosao[Math.min(90, Math.round(t * 100))]!;
      this.mctx.fillRect(0, 0, lw, lh);
      this.cctx.globalCompositeOperation = 'destination-in';
      this.cctx.drawImage(this.mascara, 0, 0);
      this.cctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(this.comp, 0, 0, cw, ch);
    }

    ctx.save();
    // Microfranja só nas bordas de alto contraste junto ao foco (2–4 px CSS).
    const franja = envelope(t, 0, 0.07, 0.2);
    if (franja > 0 && tela === 'desktop') {
      if (!this.franjaPronta) { this.prepararFranja(); this.franjaPronta = true; }
      ctx.globalAlpha = franja * 0.6;
      ctx.drawImage(this.franja, 0, 0, cw, ch);
    }
    // A névoa abre a borda inferior esquerda; some antes da recomposição limpa desse lado.
    const nevoa = envelope(t, 0.32, 0.51, 0.72);
    if (nevoa > 0) {
      ctx.globalAlpha = nevoa * 0.92;
      ctx.drawImage(this.nevoa, -cw * 0.45, ch * 0.08, cw * 1.35, ch * 1.55);
    }
    const fx = limitar(focoLoop[0] + 0.06, 0, 1), fy = limitar(focoLoop[1] - 0.02, 0, 1);
    // Aos 72%, o efeito já cabe à direita; aos 82%, resta um tufo menor que 14% da largura.
    const colapso = t < 0.72 ? 1 - 0.88 * suave(0.62, 0.72, t) : 0.12 * (1 - suave(0.72, 0.9, t));
    const clarao = envelope(t, 0.42, 0.58, 0.9);
    if (clarao > 0) {
      ctx.globalAlpha = clarao;
      ctx.drawImage(this.feixes, fx * cw * (1 - colapso), fy * ch * (1 - colapso), cw * colapso, ch * colapso);
    }
    const glitch = envelope(t, 0.45, 0.61, 0.88);
    const escalaX = cw / lw, escalaY = ch / lh;
    if (glitch > 0) {
      for (let i = 0; i < this.barras.length; i += 6) {
        const s = this.barras[i + 5]!;
        // Só as oito últimas microbarras sobrevivem ao colapso.
        if (t > 0.76 && i < this.barras.length - 48) continue;
        const x = this.barras[i]!, y = this.barras[i + 1]!;
        const w = this.barras[i + 2]!, h = this.barras[i + 3]!;
        const dx = this.barras[i + 4]! * glitch;
        const bx = (fx * lw + (x - fx * lw) * colapso + dx * colapso) * escalaX;
        const by = (fy * lh + (y - fy * lh) * colapso) * escalaY;
        const bw = w * escalaX * colapso, bh = Math.max(escalaY, h * escalaY * colapso);
        ctx.globalAlpha = glitch * (0.45 + s * 0.35);
        if (s < 0.5) ctx.drawImage(this.origem, x, y, w, h, bx, by, bw, bh);
        else { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(bx, by, bw, bh); }
        const fr = (2 + s * 2) * escalaX;
        ctx.fillStyle = '#FF3322';
        ctx.fillRect(bx - fr, by, fr, bh);
        ctx.fillStyle = s > 0.5 ? '#00EAFF' : '#55FF88';
        ctx.fillRect(bx + bw, by, fr, bh);
      }
    }
    ctx.restore();
    return true;
  }

  private garantirBuffers(lw: number, lh: number, tela: Tela, foco: [number, number]): void {
    if (lw === this.largura && lh === this.altura && tela === this.tela) {
      if (foco[0] === this.focoX && foco[1] === this.focoY) return;
      this.focoX = foco[0]; this.focoY = foco[1];
      this.origemPronta = false;
      this.fctx.clearRect(0, 0, lw, lh);
      this.prepararFeixes(foco, tela);
      return;
    }
    this.largura = lw; this.altura = lh; this.tela = tela;
    this.focoX = foco[0]; this.focoY = foco[1];
    this.origemPronta = false; // Mantém o loop bruto congelado mesmo no resize.
    for (const buf of [this.origem, this.comp, this.mascara, this.feixes, this.franja]) {
      buf.width = lw; buf.height = lh;
    }
    const escala = tela === 'mobile' ? 0.75 : 1;
    const tile = document.createElement('canvas');
    tile.width = tile.height = 72;
    const ctx = tile.getContext('2d')!;
    ctx.fillRect(0, 0, 72, 72);
    ctx.globalCompositeOperation = 'destination-out';
    const passo = tela === 'mobile' ? 9 : 6;
    for (let x = 0; x < 72; x += passo) {
      for (let y = 0; y < 72; y += passo) {
        const s = hash(x * 11 + y * 7);
        const lado = (2 + 3 * s) * escala;
        if (s > 0.5) ctx.fillRect(x + 1, y + 1, lado, lado);
        else { ctx.beginPath(); ctx.arc(x + passo / 2, y + passo / 2, lado / 2, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    this.textura = this.mctx.createPattern(tile, 'repeat');
    this.erosao = [];
    for (let q = 0; q <= 90; q++) {
      const g = this.mctx.createLinearGradient(0, 0, lw, 0);
      for (let x = 0; x <= 8; x++) {
        const alpha = 1 - suave(0.18 + 0.26 * x / 8, 0.46 + 0.26 * x / 8, q / 100);
        g.addColorStop(x / 8, `rgba(255,255,255,${alpha})`);
      }
      this.erosao.push(g);
    }
    const n = tela === 'mobile' ? 20 : 44;
    this.barras = new Float32Array(n * 6);
    this.fatias = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = hash(i * 13 + 7), b = hash(i * 29 + 3), c = hash(i * 47 + 11);
      const w = Math.min(lw * 0.2, (24 + a * 156) * escala);
      const h = (3 + b * 11) * escala;
      this.barras.set([Math.min(lw - w, lw * (0.38 + c * 0.5)), lh * (0.12 + a * 0.8), w, h, (b > 0.5 ? 1 : -1) * (15 + c * 40) * escala, b], i * 6);
      this.fatias.set([lh * (i + 0.2) / n, (2 + a * 4) * escala, (b > 0.5 ? 1 : -1) * (8 + c * 34) * escala], i * 3);
    }
    this.prepararFeixes(foco, tela);
  }

  private prepararFeixes(foco: [number, number], tela: Tela): void {
    const ctx = this.fctx, w = this.largura, h = this.altura;
    const fx = limitar(foco[0] + 0.06, 0, 1) * w, fy = limitar(foco[1] - 0.02, 0, 1) * h;
    const diagonal = Math.hypot(w, h);
    const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, diagonal * 0.75);
    g.addColorStop(0, '#FDFDFE');
    g.addColorStop(0.2, 'rgba(253,253,254,0.92)');
    g.addColorStop(0.65, 'rgba(220,238,255,0.48)');
    g.addColorStop(1, 'rgba(220,238,255,0)');
    ctx.fillStyle = g;
    const n = tela === 'mobile' ? 12 : 30;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const s = hash(i * 19 + 5), b = hash(i * 37 + 17);
      const ang = i / n * Math.PI * 2 + (s - 0.5) * 0.1;
      const abertura = (0.015 + b * 0.055) / 2;
      const comprimento = diagonal * (0.25 + s * 0.5);
      const ux = Math.cos(ang), uy = Math.sin(ang);
      ctx.moveTo(fx, fy);
      // Pontas irregulares com entalhes; toda a geometria nasce uma vez, fora do desenho.
      for (let j = 0; j < 7; j++) {
        const lateral = (j / 6 * 2 - 1) * abertura * comprimento;
        const longo = comprimento * (j % 2 ? 0.86 : 1);
        ctx.lineTo(fx + ux * longo - uy * lateral, fy + uy * longo + ux * lateral);
      }
      ctx.closePath();
    }
    ctx.fill();
    const nucleo = Math.min(w, h) * 0.2;
    ctx.globalAlpha = 0.85;
    ctx.drawImage(this.nevoa, fx - nucleo, fy - nucleo, nucleo * 2, nucleo * 2);
    ctx.globalAlpha = 1;
    // Pigmento nas extremidades dos feixes, sem ruído aleatório por quadro.
    ctx.fillStyle = 'rgba(244,250,255,0.55)';
    for (let i = 0; i < n * 5; i++) {
      const ang = hash(i * 31) * Math.PI * 2;
      const r = diagonal * (0.12 + 0.3 * hash(i * 17));
      ctx.fillRect(fx + Math.cos(ang) * r, fy + Math.sin(ang) * r, 1.5, 1.5);
    }
  }

  private prepararFranja(): void {
    const ctx = this.rgb, w = this.largura, h = this.altura;
    ctx.clearRect(0, 0, w, h);
    if (this.tela === 'mobile') return; // No celular, a franja fica apenas nas barras.
    this.actx.drawImage(this.origem, 0, 0, 160, 100);
    const pixels = this.actx.getImageData(0, 0, 160, 100).data;
    for (let y = 1; y < 99; y++) {
      for (let x = 1; x < 159; x++) {
        const dx = (x / 160 - this.focoX) / 0.24, dy = (y / 100 - this.focoY) / 0.35;
        if (dx * dx + dy * dy > 1) continue;
        const i = (y * 160 + x) * 4;
        const contraste = Math.abs(pixels[i]! - pixels[i - 4]!) + Math.abs(pixels[i + 1]! - pixels[i - 3]!) + Math.abs(pixels[i + 2]! - pixels[i - 2]!);
        if (contraste < 95) continue;
        const px = x / 160 * w, py = y / 100 * h;
        ctx.fillStyle = '#FF3B30'; ctx.fillRect(px - 3, py, 2, 2);
        ctx.fillStyle = '#00E5FF'; ctx.fillRect(px + 1, py, 2, 2);
        ctx.fillStyle = '#38F2B2'; ctx.fillRect(px + 3, py + 1, 1, 1);
      }
    }
  }
}

function desenharCoverCss(ctx: CanvasRenderingContext2D, img: Imagem, w: number, h: number, foco: [number, number]): void {
  const escala = Math.max(w / img.width, h / img.height);
  const dw = img.width * escala, dh = img.height * escala;
  ctx.drawImage(img, (w - dw) * foco[0], (h - dh) * foco[1], dw, dh);
}

function envelope(t: number, inicio: number, pico: number, fim: number): number {
  return suave(inicio, pico, t) * (1 - suave(pico, fim, t));
}
function suave(inicio: number, fim: number, t: number): number {
  const u = limitar((t - inicio) / (fim - inicio), 0, 1);
  return u * u * (3 - 2 * u);
}
function limitar(v: number, min: number, max: number): number { return Math.min(max, Math.max(min, v)); }
function hash(n: number): number { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
