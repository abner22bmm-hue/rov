// Transição PRETA reversível (v11) entre o loop de vídeo e o filme do scroll. Toda a variação depende do scroll
// (t = 0..1 na faixa de 200vh), nunca do relógio; a única exceção é a rampa de 300 ms ao liberar o destino
// que chegou atrasado da rede (ver `segurar`). Números do Gemini 4 Argon (qa/tarefas/v11-argon.md):
//   A 0–0,10 travamento | B 0,10–0,40 desintegração | C 0,40–0,64 preto | D 0,64–0,90 nascimento | E 0,90–1 assentamento.
// Origem e destino nunca coexistem: B só desenha a origem sobre o preto; D só desenha o destino saindo do preto.
// Por isso o canvas nunca é fonte de captura: a origem da chegada e o destino da saída vêm do quadro do filme (`bmpFilme`).
import { motion } from '../../config/motion';

type Imagem = CanvasImageSource & { width: number; height: number };
type Tela = 'desktop' | 'mobile';
type Sentido = 'saida' | 'chegada';

const T = motion.transitions;
/** O "corte seco" da referência: a trama e as fatias entram de uma vez logo depois deste t (não é rampa). */
const DEGRAU_A = 0.05;
/** A partir daqui só existe o destino exato (o motor pinta o filme / o desintegrador cobre o loop). */
const LIMIAR_FINAL = 0.96;
/** Fração da altura da fenda ocupada por cada borda macia. */
const BORDA_FENDA = 0.14;
/** Direção do arrasto (vetores unitários do Argon): saída L0 → S1 e chegada S2 → L2. */
const VETOR: Record<Sentido, readonly [number, number]> = { saida: [0.95, -0.31], chegada: [0.2, 0.98] };
const MS_RAMPA = 300;
/** Primeira reserva de desempenho de R4: franja desligada para cumprir o orçamento, sem mudar os envelopes do Argon. */
const FRANJA_RGB = false;

/** Qual lado da transição está à vista em t: a origem (0–0,40), só o preto (0,40–0,64) ou o destino (0,64–1). */
export function ladoVisivel(t: number): 'origem' | 'preto' | 'destino' {
  const [ini, fim] = T.janelaPreto;
  return t < ini ? 'origem' : t <= fim ? 'preto' : 'destino';
}

/**
 * O motor deve pintar o quadro extremo do filme em resolução integral neste t? Na saída, só a partir de
 * `integralSaida` (antes disso o destino existe apenas no buffer reduzido); na chegada, só até `integralChegada`
 * (a origem é o último quadro do filme, que depois desse ponto vive só no buffer reduzido).
 */
export function filmeVisivel(t: number, sentido: Sentido, tela: Tela): boolean {
  return sentido === 'saida' ? t >= T.integralSaida[tela] : t <= T.integralChegada;
}

export class Desintegrador {
  private readonly loop = document.createElement('canvas');
  private readonly saidaCover = document.createElement('canvas');
  private readonly loopChegada = document.createElement('canvas');
  private readonly origem = document.createElement('canvas');
  private readonly destino = document.createElement('canvas');
  private readonly comp = document.createElement('canvas');
  private readonly franjaO = document.createElement('canvas');
  private readonly franjaD = document.createElement('canvas');
  private readonly poeira = document.createElement('canvas');
  private readonly rampaV = document.createElement('canvas');
  private readonly vinheta = document.createElement('canvas');
  private readonly nevoa = document.createElement('canvas');
  private readonly lctx = this.loop.getContext('2d')!;
  private readonly scctx = this.saidaCover.getContext('2d', { alpha: false })!;
  private readonly lcctx = this.loopChegada.getContext('2d')!;
  private readonly octx = this.origem.getContext('2d')!;
  private readonly dctx = this.destino.getContext('2d')!;
  private readonly cctx = this.comp.getContext('2d')!;
  private readonly rgbO = this.franjaO.getContext('2d')!;
  private readonly rgbD = this.franjaD.getContext('2d')!;
  private readonly preto: string;
  private readonly laranja: string;
  /** Trama de pontos usada como máscara de erosão sobre a imagem. */
  private textura: CanvasPattern | null = null;
  /** [x, y, largura, altura, deslocamento, semente] em pixels do buffer. */
  private barras = new Float32Array(0);
  /** [y, altura, multiplicador do arrasto (-1..1, nunca 0)] em pixels do buffer. */
  private fatias = new Float32Array(0);
  private chave = '';
  private chaveSaida = '';
  private chaveCover = '';
  private coverFocoX = -1;
  private coverFocoY = -1;
  private chaveChegada = '';
  private chegadaVideo = false;
  private origemPronta = false;
  private destinoPronto = false;
  private origemRef: object | null = null;
  private destinoRef: object | null = null;
  private largura = 0;
  private altura = 0;
  private focoX = -1;
  private focoY = -1;
  private tela: Tela = 'desktop';
  /** Segurando o preto à espera do quadro 0 do filme (rede lenta) e rampa de 300 ms ao liberar (-1 = sem rampa). */
  private preso = false;
  private rampaIni = -1;

  constructor() {
    const css = getComputedStyle(document.documentElement);
    this.preto = css.getPropertyValue('--preto-filme').trim() || T.corPreto;
    this.laranja = css.getPropertyValue('--orange').trim() || '#FF6A00';
    const [r, g, b] = rgbDe(this.preto);

    // Texturas pequenas reutilizadas: nenhum gradiente, caminho ou pixel é criado/lido por quadro.
    this.nevoa.width = this.nevoa.height = 128;
    const ctx = this.nevoa.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, '#FDFDFE');
    grad.addColorStop(0.35, '#F4FAFF');
    grad.addColorStop(0.68, 'rgba(220,238,255,0.68)');
    grad.addColorStop(1, 'rgba(220,238,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    // Vinheta preta das bordas (sprite 256², esticado na tela): centro livre, cantos no preto do filme.
    this.vinheta.width = this.vinheta.height = 256;
    const vctx = this.vinheta.getContext('2d')!;
    const vg = vctx.createRadialGradient(128, 128, 128, 128, 128, 256);
    vg.addColorStop(0, `rgba(${r},${g},${b},0)`);
    vg.addColorStop(1, `rgba(${r},${g},${b},1)`);
    vctx.fillStyle = vg;
    vctx.fillRect(0, 0, 256, 256);

    // Máscara vertical 1×2048 da fenda: perfil 0 → 1 → 1 → 0 com bordas suaves; esticada em [fy-H, fy+H].
    this.rampaV.width = 1; this.rampaV.height = 2048;
    const mctx = this.rampaV.getContext('2d')!;
    const rampa = mctx.createLinearGradient(0, 0, 0, 2048);
    for (let i = 0; i <= 24; i++) {
      const u = i / 24, a = suave(0, 1, u);
      rampa.addColorStop(u * BORDA_FENDA, `rgba(255,255,255,${a})`);
      rampa.addColorStop(1 - u * BORDA_FENDA, `rgba(255,255,255,${a})`);
    }
    mctx.fillStyle = rampa;
    mctx.fillRect(0, 0, 1, 2048);
  }

  limparCongelamento(): void {
    this.chave = '';
    this.chaveSaida = '';
    this.chaveCover = '';
    this.chaveChegada = '';
    this.chegadaVideo = false;
    this.origemPronta = false;
    this.destinoPronto = false;
    this.origemRef = this.destinoRef = null;
    this.preso = false;
    this.rampaIni = -1;
  }

  /** Verdadeiro durante a rampa de 300 ms: o motor precisa continuar redesenhando mesmo sem rolagem. */
  animando(): boolean {
    return this.rampaIni >= 0;
  }

  /** Reserva segura quando ainda não existe uma fonte válida: nunca reaproveita pixels parciais da faixa. */
  segurarPreto(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = this.preto;
    ctx.fillRect(0, 0, w, h);
  }

  /** Captura antes de pintar o filme: sem vídeo/pôster, conserva a imagem que já estava visível. */
  congelarSaida(fonte: Imagem | null, chave: string): boolean {
    return this.congelarLoop(fonte, chave);
  }

  saidaCongelada(chave: string): HTMLCanvasElement | null {
    return this.chaveSaida === chave ? this.loop : null;
  }

  /** Guarda o quadro do loop na resolução do vídeo (origem da saída). */
  private congelarLoop(fonte: Imagem | null, chave: string): boolean {
    if (this.chaveSaida === chave) return true;
    if (!fonte) return false;
    const w = fonte instanceof HTMLVideoElement ? fonte.videoWidth : fonte.width;
    const h = fonte instanceof HTMLVideoElement ? fonte.videoHeight : fonte.height;
    if (!w || !h) return false;
    this.loop.width = w; this.loop.height = h;
    this.lctx.drawImage(fonte, 0, 0, w, h);
    this.chaveSaida = chave;
    this.chaveCover = '';
    return true;
  }

  /** Recorta o loop nítido uma vez por captura/resize; na fase A cada quadro só copia pixels no tamanho final. */
  private cobrirSaida(ctx: CanvasRenderingContext2D, w: number, h: number, foco: [number, number]): void {
    if (this.chaveCover !== this.chaveSaida || this.saidaCover.width !== w || this.saidaCover.height !== h
      || this.coverFocoX !== foco[0] || this.coverFocoY !== foco[1]) {
      if (this.saidaCover.width !== w) this.saidaCover.width = w;
      if (this.saidaCover.height !== h) this.saidaCover.height = h;
      desenharCoverCss(this.scctx, this.loop, w, h, foco);
      this.chaveCover = this.chaveSaida;
      this.coverFocoX = foco[0]; this.coverFocoY = foco[1];
    }
    ctx.drawImage(this.saidaCover, 0, 0);
  }

  /**
   * Destino da chegada (1º quadro do loop), já recortado no tamanho final do canvas. Recaptura quando a fonte passa
   * de pôster para vídeo (o `seeked` pode terminar depois do primeiro desenho) ou quando o canvas muda de tamanho.
   */
  private capturarChegada(fonte: Imagem | null, chave: string, cw: number, ch: number, foco: [number, number]): boolean {
    const ehVideo = fonte instanceof HTMLVideoElement;
    const mesmoTamanho = this.loopChegada.width === cw && this.loopChegada.height === ch;
    if (this.chaveChegada === chave && mesmoTamanho && (this.chegadaVideo || !ehVideo)) return true;
    if (!fonte) return this.chaveChegada === chave && mesmoTamanho;
    const w = ehVideo ? fonte.videoWidth : fonte.width;
    const h = ehVideo ? fonte.videoHeight : fonte.height;
    if (!w || !h) return this.chaveChegada === chave && mesmoTamanho;
    this.loopChegada.width = cw; this.loopChegada.height = ch;
    desenharCoverCss(this.lcctx, fonte, cw, ch, foco);
    this.chaveChegada = chave;
    this.chegadaVideo = ehVideo;
    this.destinoPronto = false;
    return true;
  }

  /** Prepara texturas no tempo ocioso; o pintor informa as medidas CSS guardadas no resize. */
  preparar(tela: Tela, foco: [number, number], larguraCss: number, alturaCss: number): void {
    const escala = T.resolucaoEfeito[tela];
    this.garantirBuffers(
      Math.max(1, Math.round(larguraCss * escala)),
      Math.max(1, Math.round(alturaCss * escala)),
      tela, foco,
    );
  }

  /**
   * Rede lenta (R3): se o quadro 0 do filme ainda não chegou, o preto segura em t = 0,5 e nunca volta ao loop.
   * Quando o quadro chega com t > 0,5, o t efetivo vai de 0,5 ao real em 300 ms (única rampa por relógio do efeito).
   */
  private segurar(t: number, temDestino: boolean): number {
    if (!temDestino) {
      this.preso = true;
      this.rampaIni = -1;
      return Math.min(t, 0.5);
    }
    if (this.preso) {
      this.preso = false;
      if (t > 0.5) this.rampaIni = performance.now();
    }
    if (this.rampaIni >= 0) {
      const u = (performance.now() - this.rampaIni) / MS_RAMPA;
      if (u >= 1 || t <= 0.5) this.rampaIni = -1;
      else return 0.5 + (t - 0.5) * suave(0, 1, u);
    }
    return t;
  }

  /**
   * Desenha a transição em `t`. Na saída o canvas recebe o filme integral do motor só quando `filmeVisivel`; fora
   * disso este método pinta tudo (preto, origem, destino). Devolve false se faltar algo para desenhar.
   */
  desenhar(
    ctx: CanvasRenderingContext2D,
    canvasDestino: HTMLCanvasElement,
    fonteLoop: Imagem | null,
    focoLoop: [number, number],
    progresso: number,
    sentido: Sentido,
    tela: Tela,
    chaveTransicao: string,
    bmpFilme: Imagem | null,
    focoFilme: [number, number],
    larguraCss: number,
    alturaCss: number,
  ): boolean {
    const cw = canvasDestino.width, ch = canvasDestino.height;
    if (cw <= 0 || ch <= 0) return false;
    if (this.chave !== chaveTransicao) {
      this.chave = chaveTransicao;
      this.origemPronta = this.destinoPronto = false;
      this.origemRef = this.destinoRef = null;
      this.preso = false;
      this.rampaIni = -1;
    }
    const saida = sentido === 'saida';
    // Duas pontas independentes: rebobinar L2 na chegada não pode apagar a captura da saída.
    if (saida) {
      if (!this.congelarLoop(fonteLoop, chaveTransicao)) return false;
    } else if (!bmpFilme) {
      this.preso = true;
      this.rampaIni = -1;
      this.segurarPreto(ctx, cw, ch);
      return false;
    }
    let t = limitar(progresso, 0, 1);
    if (saida) t = this.segurar(t, bmpFilme !== null);
    // A chegada também permanece preta se o vídeo e o pôster do loop ainda não estiverem disponíveis.
    // A captura começa em 0,5, depois da folga para seeked; nunca devolve pixels da pintura anterior.
    else t = this.segurar(t, t < 0.5 || this.capturarChegada(fonteLoop, chaveTransicao, cw, ch, focoLoop));
    if (t <= 0) {
      if (saida) this.cobrirSaida(ctx, cw, ch, focoLoop);
      return true; // Na chegada o motor já pintou o último quadro do filme.
    }
    if (t >= LIMIAR_FINAL) {
      if (!saida) ctx.drawImage(this.loopChegada, 0, 0);
      return true; // Saída: o motor pinta o filme exato.
    }

    this.preparar(tela, focoLoop, larguraCss, alturaCss);
    const lw = this.largura, lh = this.altura;
    const esc = T.resolucaoEfeito[tela];
    const fx = focoLoop[0], fy = focoLoop[1];
    const [vx, vy] = VETOR[sentido];
    const maxPx = T.arrastoMaxPx[sentido] * (larguraCss / 1440) * esc;

    // Capturas reduzidas, sempre a partir do loop congelado ou do quadro do filme (nunca do canvas).
    if (t < 0.42) {
      const ref = saida ? this.loop : bmpFilme!;
      if (!this.origemPronta || this.origemRef !== ref) {
        if (saida) desenharCoverCss(this.octx, this.loop, lw, lh, focoLoop);
        else coverFoco(this.octx, bmpFilme!, lw, lh, focoFilme);
        this.assar(this.octx);
        this.prepararFranja(this.origem, this.rgbO);
        this.origemPronta = true;
        this.origemRef = ref;
      }
    }
    if (t >= 0.5 && bmpFilme && (!this.destinoPronto || (saida && this.destinoRef !== bmpFilme))) {
      if (saida) coverFoco(this.dctx, bmpFilme!, lw, lh, focoFilme);
      else this.dctx.drawImage(this.loopChegada, 0, 0, lw, lh);
      this.assar(this.dctx);
      this.prepararFranja(this.destino, this.rgbD);
      this.destinoPronto = true;
      this.destinoRef = saida ? bmpFilme : null;
    }

    ctx.globalCompositeOperation = 'source-over';
    // Fase A: o loop (ou o filme, na chegada) continua nítido; só a vinheta e o degrau seco mexem nele.
    if (t < 0.1) {
      if (saida) this.cobrirSaida(ctx, cw, ch, focoLoop);
      const cp = this.cctx;
      cp.globalCompositeOperation = 'source-over';
      cp.clearRect(0, 0, lw, lh);
      cp.globalAlpha = suave(0, 0.1, t) * 0.45;
      cp.drawImage(this.vinheta, 0, 0, lw, lh);
      cp.globalAlpha = 1;
      // O scroll só representa pixels CSS inteiros. Meio pixel de tolerância conserva o quadro do limiar
      // quando 0,05 cai entre dois pixels, sem deslocar a fase nem transformar o degrau em rampa.
      const meioPixel = 0.5 / Math.max(1, alturaCss * T.percursoVh / 100);
      if (t - DEGRAU_A > meioPixel) this.degrauA(fy, esc);
      // Vinheta e degrau compartilham uma única ampliação do buffer reduzido.
      ctx.drawImage(this.comp, 0, 0, cw, ch);
      ctx.globalAlpha = 1;
      return true;
    }

    // B–E: fundo. No trecho integral o destino nítido já está por baixo (filme do motor ou loop); antes, preto sólido.
    const integral = t >= T.integralSaida[tela];
    ctx.globalAlpha = 1;
    if (integral) {
      if (!saida) ctx.drawImage(this.loopChegada, 0, 0);
    } else {
      ctx.fillStyle = this.preto;
      ctx.fillRect(0, 0, cw, ch);
    }

    const cp = this.cctx;
    cp.globalCompositeOperation = 'source-over';
    cp.globalAlpha = 1;
    cp.clearRect(0, 0, lw, lh);
    let temComp = true;
    if (t < 0.4) this.camadaOrigem(t, lw, lh, maxPx, vx, vy, tela);
    else if (t > T.janelaPreto[1]) this.camadaDestino(t, lw, lh, maxPx, vx, vy, tela, fy);
    else temComp = false;
    // Poeira de meio-tom: 2 cópias do sprite no buffer reduzido, ampliadas junto da composição uma única vez.
    const poeira = envelope(t, 0.36, 0.52, 0.68) * 0.28;
    if (poeira > 0.002) {
      const u = t - 0.36;
      cp.globalAlpha = poeira;
      cp.drawImage(this.poeira, u * lw * 0.06, -u * lh * 0.03);
      cp.globalAlpha = poeira;
      cp.drawImage(this.poeira, -u * lw * 0.04, u * lh * 0.05);
      cp.globalAlpha = 1;
      temComp = true;
    }
    if (temComp) {
      ctx.globalAlpha = integral ? 1 - suave(T.integralSaida[tela], LIMIAR_FINAL, t) : 1;
      ctx.drawImage(this.comp, 0, 0, cw, ch);
      ctx.globalAlpha = 1;
    }

    // Semente laranja: ponto no foco (0,46), linha horizontal de até 14% da largura (0,51–0,64), apaga até 0,72.
    if (T.sementeLaranja) {
      const a = suave(0.46, 0.5, t) * (1 - suave(0.64, 0.72, t));
      if (a > 0.004) {
        const dpr = cw / Math.max(1, larguraCss);
        const w = Math.max(2 * dpr, 0.14 * cw * suave(0.51, 0.64, t));
        const h = (t < 0.51 ? 2 : 2.5) * dpr, x = fx * cw - w / 2, y = fy * ch;
        ctx.fillStyle = this.laranja;
        ctx.globalAlpha = a * 0.14;
        ctx.fillRect(x - 3 * dpr, y - 4 * dpr, w + 6 * dpr, 8 * dpr);
        ctx.globalAlpha = a * 0.32;
        ctx.fillRect(x - dpr, y - 2.5 * dpr, w + 2 * dpr, 5 * dpr);
        ctx.globalAlpha = a;
        ctx.fillRect(x, y - h / 2, w, h);
        ctx.globalAlpha = 1;
      }
    }
    return true;
  }

  /** O degrau seco da fase A: trama de 35% e 6–10 fatias finas na altura do foco deslocadas 2–4 px de uma vez. */
  private degrauA(fy: number, esc: number): void {
    const cp = this.cctx, lw = this.largura, lh = this.altura;
    cp.globalCompositeOperation = 'source-over';
    cp.globalAlpha = 1;
    const banda = this.tela === 'mobile' ? 0.22 : 0.1;
    for (let i = 0; i < this.fatias.length; i += 3) {
      const y = this.fatias[i]!, h = this.fatias[i + 1]!;
      if (Math.abs((y + h / 2) / lh - fy) > banda) continue;
      const m = this.fatias[i + 2]!;
      cp.drawImage(this.origem, 0, y, lw, h, Math.sign(m) * (2 + 2 * Math.abs(m)) * esc, y, lw, h);
    }
    cp.globalAlpha = 0.35;
    cp.fillStyle = this.textura!;
    cp.fillRect(0, 0, lw, lh);
    cp.globalAlpha = 1;
  }

  /** B (0,10–0,40): a origem deriva, rasga em fatias, vira rastro e é erodida pela trama até sobrar o preto. */
  private camadaOrigem(t: number, lw: number, lh: number, maxPx: number, vx: number, vy: number, tela: Tela): void {
    const cp = this.cctx;
    const arr = 0.22 + 0.78 * suave(0.1, 0.38, t);
    const dx = vx * maxPx * arr, dy = vy * maxPx * arr;
    const aOri = 1 - suave(0.28, 0.4, t);
    cp.globalAlpha = aOri;
    cp.drawImage(this.origem, dx * 0.3, dy * 0.3);
    for (let i = 0; i < this.fatias.length; i += 3) {
      const y = this.fatias[i]!, h = this.fatias[i + 1]!, m = this.fatias[i + 2]!;
      cp.drawImage(this.origem, 0, y, lw, h, dx * m, y + dy * m * 0.5, lw, h);
    }
    const rastro = envelope(t, 0.12, 0.28, 0.42);
    if (rastro > 0) {
      for (let i = 0; i < this.barras.length; i += 6) {
        const x = this.barras[i]!, y = this.barras[i + 1]!, w = this.barras[i + 2]!, h = this.barras[i + 3]!;
        const s = this.barras[i + 5]!;
        const disp = arr * maxPx * (0.6 + s * 0.8);
        cp.globalAlpha = rastro * (0.35 + 0.4 * s);
        cp.drawImage(this.origem, x, y, w, h, x + vx * disp, y + vy * disp, w, h);
        cp.globalAlpha *= 0.5;
        cp.drawImage(this.origem, x, y, w, h, x + vx * disp * 0.45, y + vy * disp * 0.45, w, h);
      }
    }
    const franja = envelope(t, 0.18, 0.28, 0.38) * 0.55;
    if (FRANJA_RGB && franja > 0 && tela === 'desktop') {
      cp.globalAlpha = franja * aOri;
      cp.drawImage(this.franjaO, 0, 0);
    }
    cp.globalAlpha = 0.35 + 0.65 * suave(0.1, 0.36, t);
    cp.globalCompositeOperation = 'destination-out';
    cp.fillStyle = this.textura!;
    cp.fillRect(0, 0, lw, lh);
    cp.globalCompositeOperation = 'source-over';
    const veu = suave(0.26, 0.4, t);
    if (veu > 0) {
      cp.globalAlpha = veu;
      cp.fillStyle = this.preto;
      cp.fillRect(0, 0, lw, lh);
    }
    cp.globalAlpha = 1;
  }

  /** D–E (0,64–0,96): o destino nasce de uma fenda horizontal no foco, sob um véu preto que se dissipa. */
  private camadaDestino(t: number, lw: number, lh: number, maxPx: number, vx: number, vy: number, tela: Tela, fy: number): void {
    const cp = this.cctx;
    const arr = 1 - suave(0.64, 0.88, t);
    const dx = vx * maxPx * arr * 0.75, dy = vy * maxPx * arr * 0.75;
    cp.globalAlpha = 1;
    cp.drawImage(this.destino, 0, 0);
    if (arr > 0) {
      for (let i = 0; i < this.fatias.length; i += 3) {
        const y = this.fatias[i]!, h = this.fatias[i + 1]!, m = this.fatias[i + 2]!;
        cp.drawImage(this.destino, 0, y, lw, h, -dx * m, y - dy * m * 0.5, lw, h);
      }
    }
    const rastro = envelope(t, 0.62, 0.72, 0.86) * 0.75;
    if (rastro > 0) {
      for (let i = 0; i < this.barras.length; i += 6) {
        const x = this.barras[i]!, y = this.barras[i + 1]!, w = this.barras[i + 2]!, h = this.barras[i + 3]!;
        const s = this.barras[i + 5]!;
        const disp = arr * maxPx * (0.6 + s * 0.8);
        cp.globalAlpha = rastro * (0.35 + 0.4 * s);
        cp.drawImage(this.destino, x, y, w, h, x - vx * disp, y - vy * disp, w, h);
        cp.globalAlpha *= 0.5;
        cp.drawImage(this.destino, x, y, w, h, x - vx * disp * 0.45, y - vy * disp * 0.45, w, h);
      }
    }
    const franja = envelope(t, 0.72, 0.8, 0.88) * 0.45;
    if (FRANJA_RGB && franja > 0 && tela === 'desktop') {
      cp.globalAlpha = franja;
      cp.drawImage(this.franjaD, 0, 0);
    }
    // A trama fecha até 0,90; o resíduo de 8% some em 0,96.
    cp.globalAlpha = t < 0.9 ? (1 - suave(0.64, 0.9, t)) * 0.65 : (1 - suave(0.9, LIMIAR_FINAL, t)) * 0.08;
    if (cp.globalAlpha > 0.002) {
      cp.globalCompositeOperation = 'destination-out';
      cp.fillStyle = this.textura!;
      cp.fillRect(0, 0, lw, lh);
      cp.globalCompositeOperation = 'source-over';
    }
    // Fenda: a máscara vertical deixa só uma faixa em torno do foco, que cresce até cobrir a tela inteira.
    const fenda = suave(0.58, 0.86, t);
    if (fenda < 1) {
      const meia = fenda * (Math.max(fy, 1 - fy) * lh / (1 - BORDA_FENDA)) * 1.02;
      if (meia < 0.5) cp.clearRect(0, 0, lw, lh);
      else {
        cp.globalAlpha = 1;
        cp.globalCompositeOperation = 'destination-in';
        cp.drawImage(this.rampaV, 0, 0, 1, 2048, 0, fy * lh - meia, lw, meia * 2);
      }
    }
    // O que a fenda ainda não abriu é preto opaco (assim o fade do trecho integral não deixa o destino vazar).
    cp.globalAlpha = 1;
    cp.globalCompositeOperation = 'destination-over';
    cp.fillStyle = this.preto;
    cp.fillRect(0, 0, lw, lh);
    cp.globalCompositeOperation = 'source-over';
    // Envelopes D e E conforme a tabela do Argon, inclusive o resíduo que termina em 0,96.
    const veu = t < 0.9 ? 1 - suave(0.6, 0.86, t) : 1 - suave(0.88, LIMIAR_FINAL, t);
    if (veu > 0) {
      cp.globalAlpha = veu;
      cp.fillRect(0, 0, lw, lh);
      cp.globalAlpha = 1;
    }
  }

  /** Assa a vinheta (0,45) no buffer reduzido recém-capturado: origem e destino já carregam a borda escura. */
  private assar(c: CanvasRenderingContext2D): void {
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 0.45;
    c.drawImage(this.vinheta, 0, 0, this.largura, this.altura);
    c.globalAlpha = 1;
  }

  private garantirBuffers(lw: number, lh: number, tela: Tela, foco: [number, number]): void {
    if (lw === this.largura && lh === this.altura && tela === this.tela) {
      if (foco[0] === this.focoX && foco[1] === this.focoY) return;
      this.focoX = foco[0]; this.focoY = foco[1];
      this.origemPronta = this.destinoPronto = false;
      return;
    }
    this.largura = lw; this.altura = lh; this.tela = tela;
    this.focoX = foco[0]; this.focoY = foco[1];
    this.origemPronta = this.destinoPronto = false; // Mantém o loop bruto congelado mesmo no resize.
    for (const buf of [this.origem, this.destino, this.comp, this.poeira]) {
      buf.width = lw; buf.height = lh;
    }
    if (FRANJA_RGB && tela === 'desktop') {
      this.franjaO.width = this.franjaD.width = lw;
      this.franjaO.height = this.franjaD.height = lh;
    }
    const escala = T.resolucaoEfeito[tela];
    const escalaDaTrama = escala / (tela === 'mobile' ? 0.68 : 1);
    const tile = document.createElement('canvas');
    tile.width = tile.height = Math.max(1, Math.round(72 * escalaDaTrama));
    const ctx = tile.getContext('2d')!;
    ctx.fillStyle = this.preto;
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
    const n = T.barrasGlitch[tela];
    this.barras = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const a = hash(i * 13 + 7), b = hash(i * 29 + 3), c = hash(i * 47 + 11);
      const w = Math.min(lw * 0.2, (24 + a * 156) * escala);
      const h = Math.min(lh * 0.08, (3 + b * 11) * escala);
      this.barras.set([
        Math.min(lw - w, lw * (0.38 + c * 0.5)), Math.min(lh - h, lh * (0.12 + a * 0.8)),
        w, h, 0, b,
      ], i * 6);
    }
    const nf = tela === 'mobile' ? 12 : 44;
    this.fatias = new Float32Array(nf * 3);
    for (let i = 0; i < nf; i++) {
      const a = hash(i * 13 + 7), b = hash(i * 29 + 3), c = hash(i * 47 + 11);
      this.fatias.set([lh * (i + 0.2) / nf, (2 + a * 4) * escala, (b > 0.5 ? 1 : -1) * (0.2 + c * 0.8)], i * 3);
    }
    // Poeira: um sprite com poucos pontos claros (150 no desktop, 50 no celular), gerado uma vez por tamanho.
    const pctx = this.poeira.getContext('2d')!;
    pctx.clearRect(0, 0, lw, lh);
    pctx.fillStyle = 'rgba(226,241,255,0.95)';
    const np = T.poeira[tela];
    for (let i = 0; i < np; i++) {
      const a = hash(i * 17 + 5), b = hash(i * 31 + 9), c = hash(i * 53 + 1);
      const lado = (1.5 + c * 2.5) * Math.max(escala, 0.34) * 1.6;
      pctx.fillRect(a * lw, b * lh, lado, lado);
    }
  }

  /** Franja RGB (só desktop): a própria imagem em dois canais deslocados, restrita ao foco por uma máscara macia. */
  private prepararFranja(fonte: HTMLCanvasElement, saida: CanvasRenderingContext2D): void {
    if (!FRANJA_RGB || this.tela === 'mobile') return;
    const ctx = this.cctx, w = this.largura, h = this.altura;
    // Extração por composição, uma vez por captura; sem getImageData nem sincronização de leitura da GPU.
    // Reutiliza comp como área temporária: nenhum buffer permanente de canais é necessário.
    const deslocamento = 2 * T.resolucaoEfeito.desktop;
    saida.clearRect(0, 0, w, h);
    saida.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(fonte, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#FF0000'; ctx.fillRect(0, 0, w, h);
    saida.drawImage(this.comp, -deslocamento, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(fonte, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#00FFFF'; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    saida.globalCompositeOperation = 'lighter';
    saida.drawImage(this.comp, deslocamento, 0);
    saida.globalCompositeOperation = 'destination-in';
    saida.drawImage(this.nevoa, (this.focoX - 0.24) * w, (this.focoY - 0.35) * h, w * 0.48, h * 0.7);
    saida.globalCompositeOperation = 'source-over';
  }
}

/** Mesma conta de `Pintor.cobrir` (foco 0–1 do trecho), para o buffer reduzido casar com o quadro do filme. */
function coverFoco(ctx: CanvasRenderingContext2D, img: Imagem, w: number, h: number, foco: [number, number]): void {
  const escala = Math.max(w / img.width, h / img.height);
  const dw = img.width * escala, dh = img.height * escala;
  ctx.drawImage(img, limitar(w / 2 - foco[0] * dw, w - dw, 0), limitar(h / 2 - foco[1] * dh, h - dh, 0), dw, dh);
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

function rgbDe(cor: string): [number, number, number] {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(cor);
  if (!m) return [3, 6, 12];
  let h = m[1]!;
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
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
