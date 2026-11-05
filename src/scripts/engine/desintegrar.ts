// Transição reversível em quatro fases. Toda a variação depende do scroll, nunca do relógio.
import { motion } from '../../config/motion';

type Imagem = CanvasImageSource & { width: number; height: number };
type Tela = 'desktop' | 'mobile';

export class Desintegrador {
  private readonly loop = document.createElement('canvas');
  private readonly loopChegada = document.createElement('canvas');
  private readonly origem = document.createElement('canvas');
  private readonly comp = document.createElement('canvas');
  private readonly feixes = document.createElement('canvas');
  private readonly franja = document.createElement('canvas');
  private readonly canais = document.createElement('canvas');
  private readonly rampa = document.createElement('canvas');
  private readonly raio = document.createElement('canvas');
  private readonly nevoa = document.createElement('canvas');
  private readonly lctx = this.loop.getContext('2d')!;
  private readonly lcctx = this.loopChegada.getContext('2d')!;
  private readonly octx = this.origem.getContext('2d')!;
  private readonly cctx = this.comp.getContext('2d')!;
  private readonly fctx = this.feixes.getContext('2d')!;
  private readonly rgb = this.franja.getContext('2d')!;
  private readonly canaisCtx = this.canais.getContext('2d')!;
  private textura: CanvasPattern | null = null;
  /** [x, y, largura, altura, deslocamento, semente] em pixels do buffer. */
  private barras = new Float32Array(0);
  /** [y, altura, deslocamento] em pixels do buffer. */
  private fatias = new Float32Array(0);
  private chave = '';
  private chaveSaida = '';
  private chaveChegada = '';
  private origemPronta = false;
  private largura = 0;
  private altura = 0;
  private focoX = -1;
  private focoY = -1;
  private tela: Tela = 'desktop';

  constructor() {
    // Texturas pequenas reutilizadas: nenhum gradiente, caminho ou pixel é criado/lido por quadro.
    this.nevoa.width = this.nevoa.height = 128;
    const ctx = this.nevoa.getContext('2d')!;
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#FDFDFE');
    g.addColorStop(0.35, '#F4FAFF');
    g.addColorStop(0.68, 'rgba(220,238,255,0.68)');
    g.addColorStop(1, 'rgba(220,238,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);

    // Feixe volumétrico suave: queda longitudinal longa e borda transversal macia, sem cunha dura.
    this.raio.width = 256; this.raio.height = 32;
    const rctx = this.raio.getContext('2d')!;
    const longo = rctx.createLinearGradient(0, 0, 256, 0);
    longo.addColorStop(0, 'rgba(255,255,255,0.98)');
    longo.addColorStop(0.26, 'rgba(246,251,255,0.88)');
    longo.addColorStop(0.58, 'rgba(226,241,255,0.54)');
    longo.addColorStop(0.84, 'rgba(220,238,255,0.18)');
    longo.addColorStop(1, 'rgba(220,238,255,0)');
    rctx.fillStyle = longo;
    rctx.fillRect(0, 0, 256, 32);
    const borda = rctx.createLinearGradient(0, 0, 0, 32);
    borda.addColorStop(0, 'rgba(255,255,255,0)');
    borda.addColorStop(0.22, 'rgba(255,255,255,0.48)');
    borda.addColorStop(0.5, '#fff');
    borda.addColorStop(0.78, 'rgba(255,255,255,0.48)');
    borda.addColorStop(1, 'rgba(255,255,255,0)');
    rctx.globalCompositeOperation = 'destination-in';
    rctx.fillStyle = borda;
    rctx.fillRect(0, 0, 256, 32);

    // Rampa de alpha suave no domínio [-10, 10]. Recortes fracionários substituem os 91 degraus antigos.
    this.rampa.width = 2048; this.rampa.height = 1;
    const mctx = this.rampa.getContext('2d')!;
    const rampa = mctx.createLinearGradient(0, 0, 2048, 0);
    rampa.addColorStop(0, 'rgba(255,255,255,0)');
    for (let i = 0; i <= 32; i++) {
      rampa.addColorStop(0.5 + i / 640, `rgba(255,255,255,${suave(0, 1, i / 32)})`);
    }
    rampa.addColorStop(1, '#fff');
    mctx.fillStyle = rampa;
    mctx.fillRect(0, 0, 2048, 1);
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

  private congelarLoop(
    fonte: Imagem | null,
    chave: string,
    sentido: 'saida' | 'chegada',
    cw = 0,
    ch = 0,
    foco: [number, number] = [0.5, 0.5],
  ): boolean {
    if (sentido === 'saida') {
      if (this.chaveSaida === chave) return true;
    } else if (this.chaveChegada === chave && this.loopChegada.width === cw && this.loopChegada.height === ch) {
      return true;
    }
    if (!fonte) return false;
    const w = fonte instanceof HTMLVideoElement ? fonte.videoWidth : fonte.width;
    const h = fonte instanceof HTMLVideoElement ? fonte.videoHeight : fonte.height;
    if (!w || !h) return false;
    if (sentido === 'saida') {
      this.loop.width = w; this.loop.height = h;
      this.lctx.drawImage(fonte, 0, 0, w, h);
      this.chaveSaida = chave;
    } else {
      // Na chegada o destino já fica recortado no tamanho final: evita reescalar o vídeo a cada quadro.
      this.loopChegada.width = cw; this.loopChegada.height = ch;
      desenharCoverCss(this.lcctx, fonte, cw, ch, foco);
      this.chaveChegada = chave;
    }
    return true;
  }

  /** Prepara texturas no tempo ocioso; o pintor informa as medidas CSS guardadas no resize. */
  preparar(tela: Tela, foco: [number, number], larguraCss: number, alturaCss: number): void {
    const escala = motion.transitions.resolucaoEfeito[tela];
    this.garantirBuffers(
      Math.max(1, Math.round(larguraCss * escala)),
      Math.max(1, Math.round(alturaCss * escala)),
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
    larguraCss: number,
    alturaCss: number,
  ): boolean {
    const cw = canvasDestino.width, ch = canvasDestino.height;
    if (cw <= 0 || ch <= 0) return false;
    if (this.chave !== chaveTransicao) {
      this.chave = chaveTransicao;
      this.origemPronta = false;
    }
    // Duas pontas independentes: rebobinar L2 na chegada não pode apagar a captura da saída.
    if (!this.congelarLoop(fonteLoop, chaveTransicao, sentido, cw, ch, focoLoop)) return false;
    const loop = sentido === 'saida' ? this.loop : this.loopChegada;
    if (sentido === 'chegada' && !filmePronto) return false;
    const t = filmePronto ? limitar(progresso, 0, 1) : 0;
    if (t === 0) {
      if (sentido === 'saida') desenharCoverCss(ctx, loop, cw, ch, focoLoop);
      return true;
    }
    if (t >= 0.95) {
      if (sentido === 'chegada') desenharCoverCss(ctx, loop, cw, ch, focoLoop);
      return true; // O resíduo chega continuamente a zero; os últimos 5% usam só o destino nítido.
    }
    this.preparar(tela, focoLoop, larguraCss, alturaCss);
    const lw = this.largura, lh = this.altura, comp = this.cctx;
    if (!this.origemPronta) {
      if (sentido === 'saida') desenharCoverCss(this.octx, loop, lw, lh, focoLoop);
      else this.octx.drawImage(canvasDestino, 0, 0, lw, lh);
      this.prepararCanais();
      this.origemPronta = true;
    }
    if (t < 0.1) {
      // A redução de resolução também entra suavemente; no começo a origem ainda é nítida.
      if (sentido === 'saida') desenharCoverCss(ctx, loop, cw, ch, focoLoop);
    } else if (sentido === 'chegada') desenharCoverCss(ctx, loop, cw, ch, focoLoop);

    // Todas as camadas são compostas no buffer reduzido e ampliadas numa única chamada no fim.
    comp.globalCompositeOperation = 'source-over';
    comp.globalAlpha = 1;
    comp.clearRect(0, 0, lw, lh);
    if (t < 0.72) {
      comp.drawImage(this.origem, 0, 0);
      const arrasto = envelope(t, 0.12, 0.32, 0.52);
      if (arrasto > 0) {
        for (let i = 0; i < this.fatias.length; i += 3) {
          const y = this.fatias[i]!, h = this.fatias[i + 1]!;
          const dx = this.fatias[i + 2]! * arrasto;
          comp.drawImage(this.origem, 0, y, lw, h, dx, y, lw, h);
        }
      }
      // Mesma trama e erosão da fase granular, sem o canvas intermediário de máscara.
      const grao = suave(0.1, 0.3, t);
      if (grao > 0) {
        comp.globalCompositeOperation = 'destination-out';
        comp.globalAlpha = grao;
        comp.fillStyle = this.textura!;
        comp.fillRect(0, 0, lw, lh);
        comp.globalAlpha = 1;
      }
      if (t > 0.18) this.aplicarRampa((t - 0.46) / 0.26, 0.28 / 0.26);
      else comp.globalCompositeOperation = 'source-over';
    }

    // A separação dos canais da imagem real só difere nas bordas; a máscara suave limita a região focal.
    const franja = envelope(t, 0, 0.07, 0.2);
    if (franja > 0 && tela === 'desktop') {
      comp.globalAlpha = franja * 0.6;
      comp.drawImage(this.franja, 0, 0);
    }
    const nevoa = envelope(t, 0.28, 0.52, 0.78);
    if (nevoa > 0) {
      comp.globalAlpha = nevoa * 0.74;
      comp.drawImage(this.nevoa, -lw * 0.35, -lh * 0.08, lw * 1.35, lh * 1.35);
    }
    const fx = limitar(focoLoop[0] + 0.06, 0, 1), fy = limitar(focoLoop[1] - 0.02, 0, 1);
    const restante = 1 - suave(0.65, 0.95, t);
    const colapso = restante * restante;
    const clarao = envelope(t, 0.3, 0.58, 0.95);
    if (clarao > 0) {
      comp.globalAlpha = clarao * motion.transitions.alphaLuz;
      if (colapso === 1) comp.drawImage(this.feixes, 0, 0);
      else comp.drawImage(this.feixes, fx * lw * (1 - colapso), fy * lh * (1 - colapso), lw * colapso, lh * colapso);
    }
    const glitch = envelope(t, 0.45, 0.6, 0.95);
    const escala = motion.transitions.resolucaoEfeito[tela];
    if (glitch > 0) {
      for (let i = 0; i < this.barras.length; i += 6) {
        const s = this.barras[i + 5]!;
        // Cada fatia desaparece suavemente; não há corte de quantidade de barras em um dado quadro.
        const sobrevida = 1 - suave(0.66 + s * 0.12, 0.8 + s * 0.15, t);
        const alpha = glitch * sobrevida * (0.35 + s * 0.3);
        if (alpha <= 0) continue;
        const x = this.barras[i]!, y = this.barras[i + 1]!;
        const w = this.barras[i + 2]!, h = this.barras[i + 3]!;
        const dx = this.barras[i + 4]! * glitch;
        const bx = fx * lw + (x - fx * lw + dx) * colapso;
        const by = fy * lh + (y - fy * lh) * colapso;
        const bw = w * colapso, bh = h * colapso;
        comp.globalAlpha = alpha;
        comp.drawImage(this.origem, x, y, w, h, bx, by, bw, bh);
        // Franja sutil feita dos próprios canais deslocados, só no desktop (no celular evita o blend 'screen').
        if (tela === 'desktop' && s > 0.7) {
          const fr = (1.5 + s * 0.5) * escala * colapso;
          comp.globalCompositeOperation = 'screen';
          comp.globalAlpha = alpha * 0.12;
          comp.drawImage(this.canais, x, y, w, h, bx - fr, by, bw, bh);
          comp.drawImage(this.canais, lw + x, y, w, h, bx + fr, by, bw, bh);
          comp.globalCompositeOperation = 'source-over';
        }
        if (s > 0.94) {
          comp.globalAlpha = alpha * 0.14;
          comp.fillStyle = '#FFFFFF';
          comp.fillRect(bx, by, bw, bh);
        }
      }
    }
    comp.globalAlpha = 1;
    // A esquerda abre antes. O restante contrai ao foco até 95%, sem a antiga queda brusca aos 72%.
    if (t > 0.65) this.aplicarRampa(-0.1 + fx * suave(0.65, 0.78, t), 0.1);
    ctx.globalAlpha = suave(0, 0.1, t);
    ctx.drawImage(this.comp, 0, 0, cw, ch);
    ctx.globalAlpha = 1;
    return true;
  }

  /** Alpha contínuo: 0 à esquerda de inicio e 1 após inicio + largura, em frações da tela. */
  private aplicarRampa(inicio: number, largura: number): void {
    const sx = (10 - inicio / largura) / 20 * this.rampa.width;
    const sw = this.rampa.width / (20 * largura);
    this.cctx.globalCompositeOperation = 'destination-in';
    this.cctx.drawImage(this.rampa, sx, 0, sw, 1, 0, 0, this.largura, this.altura);
    this.cctx.globalCompositeOperation = 'source-over';
  }

  private garantirBuffers(lw: number, lh: number, tela: Tela, foco: [number, number]): void {
    if (lw === this.largura && lh === this.altura && tela === this.tela) {
      if (foco[0] === this.focoX && foco[1] === this.focoY) return;
      this.focoX = foco[0]; this.focoY = foco[1];
      this.origemPronta = false;
      this.prepararFeixes(foco, tela);
      return;
    }
    this.largura = lw; this.altura = lh; this.tela = tela;
    this.focoX = foco[0]; this.focoY = foco[1];
    this.origemPronta = false; // Mantém o loop bruto congelado mesmo no resize.
    for (const buf of [this.origem, this.comp, this.feixes]) {
      buf.width = lw; buf.height = lh;
    }
    if (tela === 'desktop') {
      this.franja.width = lw; this.franja.height = lh;
      this.canais.width = lw * 2; this.canais.height = lh;
    }
    const escala = motion.transitions.resolucaoEfeito[tela];
    const escalaDaTrama = escala / (tela === 'mobile' ? 0.68 : 1);
    const tile = document.createElement('canvas');
    tile.width = tile.height = Math.max(1, Math.round(72 * escalaDaTrama));
    const ctx = tile.getContext('2d')!;
    ctx.fillRect(0, 0, tile.width, tile.height);
    ctx.globalCompositeOperation = 'destination-out';
    // Conserva o tamanho dos grãos e o espaçamento da trama anterior, inclusive no celular.
    const passo = tela === 'mobile' ? 9 : 6;
    for (let x = 0; x < 72; x += passo) {
      for (let y = 0; y < 72; y += passo) {
        const s = hash(x * 11 + y * 7);
        const lado = (2 + 3 * s) * escala;
        if (s > 0.5) ctx.fillRect((x + 1) * escalaDaTrama, (y + 1) * escalaDaTrama, lado, lado);
        else {
          ctx.beginPath();
          ctx.arc((x + passo / 2) * escalaDaTrama, (y + passo / 2) * escalaDaTrama, lado / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    this.textura = this.cctx.createPattern(tile, 'repeat');
    const n = motion.transitions.barrasGlitch[tela];
    this.barras = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const a = hash(i * 13 + 7), b = hash(i * 29 + 3), c = hash(i * 47 + 11);
      const w = Math.min(lw * 0.2, (24 + a * 156) * escala);
      const h = Math.min(lh * 0.08, (3 + b * 11) * escala);
      this.barras.set([
        Math.min(lw - w, lw * (0.38 + c * 0.5)), Math.min(lh - h, lh * (0.12 + a * 0.8)),
        w, h, (b > 0.5 ? 1 : -1) * (15 + c * 40) * escala, b,
      ], i * 6);
    }
    const nf = tela === 'mobile' ? 12 : 44;
    this.fatias = new Float32Array(nf * 3);
    for (let i = 0; i < nf; i++) {
      const a = hash(i * 13 + 7), b = hash(i * 29 + 3), c = hash(i * 47 + 11);
      this.fatias.set([lh * (i + 0.2) / nf, (2 + a * 4) * escala, (b > 0.5 ? 1 : -1) * (8 + c * 34) * escala], i * 3);
    }
    this.prepararFeixes(foco, tela);
  }

  private prepararFeixes(foco: [number, number], tela: Tela): void {
    const ctx = this.fctx, w = this.largura, h = this.altura;
    const fx = limitar(foco[0] + 0.06, 0, 1) * w, fy = limitar(foco[1] - 0.02, 0, 1) * h;
    const diagonal = Math.hypot(w, h), escala = motion.transitions.resolucaoEfeito[tela];
    ctx.clearRect(0, 0, w, h);
    // Névoa focal e feixes volumétricos no mesmo sprite; o alpha final é modulado por alphaLuz.
    ctx.globalAlpha = 0.54;
    ctx.drawImage(this.nevoa, fx - w * 0.46, fy - h * 0.58, w * 0.92, h * 1.16);
    const n = motion.transitions.feixesLuz[tela];
    for (let i = 0; i < n; i++) {
      const s = hash(i * 19 + 5), b = hash(i * 37 + 17);
      const ang = i / n * Math.PI * 2 + (s - 0.5) * 0.32;
      const comprimento = diagonal * (0.28 + s * 0.42);
      const largura = (12 + b * 32) * escala;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(ang);
      ctx.globalAlpha = 0.52 + b * 0.4;
      ctx.drawImage(this.raio, 0, -largura / 2, comprimento, largura);
      ctx.restore();
    }
    const nucleo = Math.min(w, h) * 0.25;
    ctx.globalAlpha = 0.8;
    ctx.drawImage(this.nevoa, fx - nucleo, fy - nucleo, nucleo * 2, nucleo * 2);
    ctx.globalAlpha = 1;
  }

  private prepararCanais(): void {
    if (this.tela === 'mobile') return;
    const ctx = this.canaisCtx, w = this.largura, h = this.altura;
    // Extração por composição, uma vez por captura; sem getImageData nem sincronização de leitura da GPU.
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.origem, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#FF0000'; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.origem, w, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#00FFFF'; ctx.fillRect(w, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';

    const rgb = this.rgb, deslocamento = 2 * motion.transitions.resolucaoEfeito.desktop;
    rgb.clearRect(0, 0, w, h);
    rgb.globalCompositeOperation = 'source-over';
    rgb.drawImage(this.canais, 0, 0, w, h, -deslocamento, 0, w, h);
    rgb.globalCompositeOperation = 'lighter';
    rgb.drawImage(this.canais, w, 0, w, h, deslocamento, 0, w, h);
    rgb.globalCompositeOperation = 'destination-in';
    rgb.drawImage(this.nevoa, (this.focoX - 0.24) * w, (this.focoY - 0.35) * h, w * 0.48, h * 0.7);
    rgb.globalCompositeOperation = 'source-over';
  }
}

function desenharCoverCss(ctx: CanvasRenderingContext2D, img: Imagem, w: number, h: number, foco: [number, number]): void {
  const iw = img instanceof HTMLVideoElement ? img.videoWidth || img.width : img.width;
  const ih = img instanceof HTMLVideoElement ? img.videoHeight || img.height : img.height;
  if (iw === w && ih === h) {
    ctx.drawImage(img, 0, 0);
    return;
  }
  const escala = Math.max(w / iw, h / ih);
  const dw = iw * escala, dh = ih * escala;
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
