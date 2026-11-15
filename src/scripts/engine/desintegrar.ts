// Fallback 2D da transição TECNOLÓGICA / ROBÓTICA (v12.1) — ?semwebgl, perda de contexto WebGL ou GPU ausente.
// Compartilha os mesmos contratos, estilos (`padrao`, `fechar-branco`, `papel`), velocidade e reversibilidade pura
// do shader WebGL (`TransicaoLiquida`): grade de pixels em blocos nítidos (sem alocação por quadro), fatias
// horizontais em corte seco, franja RGB pré-extraída, linhas de varredura e feixe óptico horizontal no centro.
// Zero `getImageData`, `filter`, `shadowBlur` ou alocação de canvas/gradientes no desenho → < 4 ms no desktop.
import { motion, type EstiloLiquido, type LoopId } from '../../config/motion';
import {
  corCssDe,
  estiloDaFaixa,
  filmeVisivelLiquida,
  resolverEstilo,
  type Imagem,
  type Sentido,
  type Tela,
} from './transicao-liquida';

export type { Imagem, Sentido, Tela };

const T = motion.transitions;
const L = T.liquida;
const MS_RAMPA = 300;

/** O motor pode desenhar o quadro extremo do filme em resolução integral neste t? */
export function filmeVisivel(t: number, sentido: Sentido, _tela: Tela, estilo?: EstiloLiquido): boolean {
  return filmeVisivelLiquida(t, sentido, estilo ?? L.estilos.padrao!);
}

export class Desintegrador {
  // Capturas em tamanho cheio para pontas 100% nítidas e leitura pelo WebGL.
  private readonly loop = document.createElement('canvas');
  private readonly lctx = this.loop.getContext('2d')!;
  private readonly saidaCover = document.createElement('canvas');
  private readonly scctx = this.saidaCover.getContext('2d')!;
  private readonly loopChegada = document.createElement('canvas');
  private readonly lcctx = this.loopChegada.getContext('2d')!;

  // Buffers pré-alocados no tamanho reduzido do efeito (reaproveitados entre quadros).
  private readonly origem = document.createElement('canvas');
  private readonly octx = this.origem.getContext('2d')!;
  private readonly destino = document.createElement('canvas');
  private readonly dctx = this.destino.getContext('2d')!;
  private readonly comp = document.createElement('canvas');
  private readonly cctx = this.comp.getContext('2d')!;
  private readonly franjaO = document.createElement('canvas');
  private readonly foctx = this.franjaO.getContext('2d')!;
  private readonly franjaD = document.createElement('canvas');
  private readonly fdctx = this.franjaD.getContext('2d')!;

  // Buffers minúsculos para quantização de grade em 1 drawImage com imageSmoothingEnabled=false.
  private readonly pixelO = document.createElement('canvas');
  private readonly poctx = this.pixelO.getContext('2d')!;
  private readonly pixelD = document.createElement('canvas');
  private readonly pdctx = this.pixelD.getContext('2d')!;

  // Sprites estáticos pré-assados (pattern de scanlines/grade e fita de feixe óptico).
  private readonly gradeCanvas = document.createElement('canvas');
  private readonly feixeImg = document.createElement('canvas');
  private padraoGrade: CanvasPattern | null = null;
  private corGrade = '';

  private largura = 0;
  private altura = 0;
  private gridW = 0;
  private gridH = 0;
  private tela: Tela = 'desktop';
  private focoX = 0.5;
  private focoY = 0.5;

  private chave = '';
  private chaveSaida = '';
  private chaveCover = '';
  private coverFocoX = 0.5;
  private coverFocoY = 0.5;
  private chaveChegada = '';
  private chegadaVideo = false;
  private origemPronta = false;
  private destinoPronto = false;
  private origemRef: object | null = null;
  private destinoRef: object | null = null;
  private readonly preto = T.corPreto;

  // Descriptors pré-calculados das fatias horizontais: [yNorm, hNorm, dir(-1|1), forca(0..1), ordemTroca(0..1)]
  private fatias = new Float32Array(0);
  private numFatias = 0;

  // Escudo de rede lenta (mantém t<=0,5 se destino ainda não decodificou e alcança em 300 ms).
  private preso = false;
  private rampaIni = -1;

  constructor() {
    this.assarFeixe();
  }

  private assarFeixe(): void {
    this.feixeImg.width = 4;
    this.feixeImg.height = 128;
    const fx = this.feixeImg.getContext('2d')!;
    const g = fx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.32, 'rgba(200,236,255,0.28)');
    g.addColorStop(0.47, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.53, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.68, 'rgba(200,236,255,0.28)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    fx.fillStyle = g;
    fx.fillRect(0, 0, 4, 128);
  }

  private garantirGrade(corAccent: string): void {
    if (this.padraoGrade && this.corGrade === corAccent) return;
    this.corGrade = corAccent;
    this.gradeCanvas.width = 16;
    this.gradeCanvas.height = 6;
    const gx = this.gradeCanvas.getContext('2d')!;
    gx.clearRect(0, 0, 16, 6);
    gx.fillStyle = 'rgba(3, 6, 12, 0.22)';
    gx.fillRect(0, 1, 16, 1);
    gx.fillRect(0, 4, 16, 1);
    gx.fillStyle = corAccent;
    gx.globalAlpha = 0.08;
    gx.fillRect(0, 0, 1, 6);
    gx.fillRect(0, 0, 16, 1);
    gx.globalAlpha = 1;
    this.padraoGrade = this.cctx.createPattern(this.gradeCanvas, 'repeat');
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

  /** Libera buffers offscreen zerando dimensões (chamado em `motor.destruir()`). */
  destruir(): void {
    this.limparCongelamento();
    for (const c of [
      this.loop, this.saidaCover, this.loopChegada,
      this.origem, this.destino, this.comp,
      this.franjaO, this.franjaD,
      this.pixelO, this.pixelD,
      this.gradeCanvas, this.feixeImg,
    ]) {
      c.width = 0;
      c.height = 0;
    }
    this.padraoGrade = null;
    this.largura = this.altura = this.gridW = this.gridH = 0;
  }

  /** Verdadeiro durante a rampa de 300 ms após chegada tardia do quadro 0. */
  animando(): boolean {
    return this.rampaIni >= 0;
  }

  /** Preenche tela com a cor informada (nunca reutiliza pixels parciais). */
  segurarCor(ctx: CanvasRenderingContext2D, w: number, h: number, cor: string = this.preto): void {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = cor;
    ctx.fillRect(0, 0, w, h);
  }

  /** Mantida para compatibilidade de chamadas legadas. */
  segurarPreto(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.segurarCor(ctx, w, h, this.preto);
  }

  /** Captura antes de pintar o filme: conserva o último quadro válido do loop. */
  congelarSaida(fonte: Imagem | null, chave: string): boolean {
    return this.congelarLoop(fonte, chave);
  }

  saidaCongelada(chave: string): HTMLCanvasElement | null {
    return this.chaveSaida === chave ? this.loop : null;
  }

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

  private cobrirSaida(ctx: CanvasRenderingContext2D, w: number, h: number, foco: [number, number]): void {
    if (this.chaveCover !== this.chaveSaida || this.saidaCover.width !== w || this.saidaCover.height !== h
      || this.coverFocoX !== foco[0] || this.coverFocoY !== foco[1]) {
      if (this.saidaCover.width !== w) this.saidaCover.width = w;
      if (this.saidaCover.height !== h) this.saidaCover.height = h;
      desenharCoverCss(this.scctx, this.loop, w, h, foco);
      this.chaveCover = this.chaveSaida;
      this.coverFocoX = foco[0]; this.coverFocoY = foco[1];
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.saidaCover, 0, 0);
  }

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

  /** Prepara buffers reduzidos no tempo ocioso. */
  preparar(tela: Tela, foco: [number, number], larguraCss: number, alturaCss: number): void {
    const escala = L.resolucao[tela];
    this.garantirBuffers(
      Math.max(1, Math.round(larguraCss * escala)),
      Math.max(1, Math.round(alturaCss * escala)),
      tela, foco, larguraCss, alturaCss,
    );
  }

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
    estilo?: EstiloLiquido,
  ): boolean {
    const cw = canvasDestino.width, ch = canvasDestino.height;
    if (cw <= 0 || ch <= 0) return false;
    const est = estilo ?? estiloDaFaixa(chaveTransicao);
    const E = resolverEstilo(est);
    const abrir = E.forma === 'abrir';
    const saida = sentido === 'saida';

    if (this.chave !== chaveTransicao) {
      this.chave = chaveTransicao;
      this.origemPronta = this.destinoPronto = false;
      this.origemRef = this.destinoRef = null;
      this.preso = false;
      this.rampaIni = -1;
    }

    const tBruto = limitar(progresso, 0, 1);

    // No modo 'fechar' após fecharEstavelT (0,72), sólido 100% na cor de cobertura (#FDFDFE).
    if (!abrir && tBruto >= L.fecharEstavelT) {
      this.segurarCor(ctx, cw, ch, E.coberturaCss);
      return true;
    }

    // Origem congelada (saída = loop congelado; chegada = último quadro do filme).
    const origemFonte: Imagem | null = saida ? (this.congelarLoop(fonteLoop, chaveTransicao) ? this.loop : null) : bmpFilme;
    if (!origemFonte) {
      this.segurarCor(ctx, cw, ch, E.coberturaCss);
      return false;
    }

    // Extremidade inicial: quadro nativo 1:1.
    const ext = L.extremo;
    if (tBruto <= ext) {
      if (saida) this.cobrirSaida(ctx, cw, ch, focoLoop);
      return true;
    }

    // Destino (somente 'abrir'). Validado antes da saída em t >= 1 - ext.
    let destinoFonte: Imagem | null = null;
    if (abrir) {
      if (saida) destinoFonte = bmpFilme;
      else if (this.capturarChegada(fonteLoop, chaveTransicao, cw, ch, focoLoop)) destinoFonte = this.loopChegada;
    }
    const temDestino = abrir && destinoFonte !== null;
    const t = abrir ? this.segurar(tBruto, temDestino) : tBruto;

    if (abrir && temDestino && t >= 1 - ext) {
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      if (saida) coverFoco(ctx, bmpFilme!, cw, ch, focoFilme);
      else ctx.drawImage(this.loopChegada, 0, 0);
      return true;
    }

    const escala = L.resolucao[tela];
    this.garantirBuffers(
      Math.max(1, Math.round(larguraCss * escala)),
      Math.max(1, Math.round(alturaCss * escala)),
      tela, focoFilme, larguraCss, alturaCss,
    );
    this.garantirGrade(E.anel1Css);

    const lw = this.largura, lh = this.altura;
    if (!this.origemPronta || this.origemRef !== origemFonte) {
      this.octx.clearRect(0, 0, lw, lh);
      if (saida) desenharCoverCss(this.octx, this.loop, lw, lh, focoLoop);
      else coverFoco(this.octx, origemFonte, lw, lh, focoFilme);
      this.poctx.clearRect(0, 0, this.gridW, this.gridH);
      this.poctx.drawImage(this.origem, 0, 0, this.gridW, this.gridH);
      if (tela === 'desktop') this.prepararFranja(this.origem, this.foctx);
      this.origemPronta = true;
      this.origemRef = origemFonte;
    }

    if (temDestino && (!this.destinoPronto || this.destinoRef !== destinoFonte)) {
      this.dctx.clearRect(0, 0, lw, lh);
      if (saida) coverFoco(this.dctx, destinoFonte!, lw, lh, focoFilme);
      else this.dctx.drawImage(this.loopChegada, 0, 0, lw, lh);
      this.pdctx.clearRect(0, 0, this.gridW, this.gridH);
      this.pdctx.drawImage(this.destino, 0, 0, this.gridW, this.gridH);
      if (tela === 'desktop') this.prepararFranja(this.destino, this.fdctx);
      this.destinoPronto = true;
      this.destinoRef = destinoFonte;
    }

    const partes = chaveTransicao.split(':');
    const loopId = (partes[2] as LoopId | undefined) ?? (saida ? 'L0' : 'L3');
    const centroLoop = est.centro ?? L.centros[loopId] ?? [0.44, 0.45];
    const focoY = saida ? centroLoop[1] : focoFilme[1];

    if (!abrir) {
      this.desenharFechar2D(ctx, cw, ch, t, focoY, E.coberturaCss, E.anel1Css, E.anel2Css, E.intensidade, tela, saida, focoLoop);
      return true;
    }

    this.desenharAbrir2D(
      ctx, cw, ch, t, temDestino, focoY,
      E.coberturaCss, E.anel1Css, E.anel2Css, E.intensidade, !E.escura,
      tela, saida, focoLoop, bmpFilme, focoFilme,
    );
    return true;
  }

  private desenharFechar2D(
    ctx: CanvasRenderingContext2D,
    cw: number,
    ch: number,
    t: number,
    focoY: number,
    corCob: string,
    corAnel1: string,
    corAnel2: string,
    intensidade: number,
    tela: Tela,
    saida: boolean,
    focoLoop: [number, number],
  ): void {
    const u = limitar(t / L.fecharEstavelT, 0, 1);
    const env = Math.sin(Math.PI * u);
    const quant = suave(0.04, 0.44, u);

    // 1. Fundo: origem nítida + quantização digital em blocos conforme a frente avança.
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (saida) this.cobrirSaida(ctx, cw, ch, focoLoop);
    else {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.origem, 0, 0, cw, ch);
    }

    if (quant > 0.02) {
      ctx.globalAlpha = quant * 0.85;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.pixelO, 0, 0, cw, ch);
      ctx.imageSmoothingEnabled = true;
    }

    // 2. Fatias horizontais deslocadas + franja RGB discreta na zona de corte.
    const maxSlide = (T.liquida.arrastoGlitchPx[tela] / Math.max(cw, 1)) * cw * 0.85 * env;
    if (maxSlide > 1) {
      this.desenharFatias(ctx, this.origem, cw, ch, maxSlide, env, corAnel1, corAnel2, intensidade);
      if (tela === 'desktop' && env > 0.08) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.24 * env;
        ctx.drawImage(this.franjaO, 0, 0, cw, ch);
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    // 3. Scanlines digitais suaves.
    if (this.padraoGrade && env > 0.04) {
      ctx.globalAlpha = 0.28 * env;
      ctx.fillStyle = this.padraoGrade;
      ctx.fillRect(0, 0, cw, ch);
    }

    // 4. Fechamento digital das bordas (priorizando o topo do header) para o centro em cor sólida (#FDFDFE).
    ctx.globalAlpha = 1;
    ctx.fillStyle = corCob;
    const fecharT = suave(0.02, 0.94, u);
    const focoFrac = limitar(focoY, 0.22, 0.78);
    const topoH = Math.ceil(ch * limitar(fecharT * (focoFrac + 0.14), 0, focoFrac + 0.08));
    const infH = Math.ceil(ch * limitar(fecharT * (1.14 - focoFrac), 0, 1.08 - focoFrac));
    const latW = Math.ceil(cw * limitar(fecharT * 0.56, 0, 0.58));

    ctx.fillRect(0, 0, cw, topoH);
    ctx.fillRect(0, Math.max(0, ch - infH), cw, infH);
    ctx.fillRect(0, 0, latW, ch);
    ctx.fillRect(Math.max(0, cw - latW), 0, latW, ch);

    // Degraus por fatias na borda que avança (estética de bloco robótico, zero degradê mole).
    const faixaIniY = topoH;
    const faixaFimY = Math.max(faixaIniY, ch - infH);
    const n = this.numFatias;
    for (let i = 0; i < n; i++) {
      const k = i * 5;
      const y = Math.floor(this.fatias[k]! * ch);
      const h = Math.ceil(this.fatias[k + 1]! * ch) + 1;
      if (y + h < faixaIniY || y > faixaFimY) continue;
      const ord = this.fatias[k + 4]!;
      const avanco = limitar((fecharT * 1.18 - ord * 0.42) / 0.65, 0, 1);
      if (avanco <= 0.02) continue;
      const wBloco = Math.ceil(cw * avanco);
      if (this.fatias[k + 2]! > 0) ctx.fillRect(0, y, wBloco, h);
      else ctx.fillRect(cw - wBloco, y, wBloco, h);
    }

    // Fio óptico discreto ao longo da janela central restante enquanto fecha.
    if (faixaFimY - faixaIniY > 4 && env > 0.06) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.55 * env * intensidade;
      ctx.fillStyle = corAnel1;
      ctx.fillRect(latW, faixaIniY, Math.max(0, cw - 2 * latW), 2);
      ctx.fillRect(latW, Math.max(0, faixaFimY - 2), Math.max(0, cw - 2 * latW), 2);
    }
    ctx.globalAlpha = 1;
  }

  private desenharAbrir2D(
    ctx: CanvasRenderingContext2D,
    cw: number,
    ch: number,
    t: number,
    temDestino: boolean,
    focoY: number,
    corCob: string,
    corAnel1: string,
    corAnel2: string,
    intensidade: number,
    coberturaClara: boolean,
    tela: Tela,
    saida: boolean,
    focoLoop: [number, number],
    bmpFilme: Imagem | null,
    focoFilme: [number, number],
  ): void {
    const env = suave(0.015, 0.44, t) * (1 - suave(0.56, 0.985, t));
    const jIni = L.janelaCobertura[0];
    const jFim = L.janelaCobertura[1];
    const meioJ = 0.5 * (jIni + jFim);
    const meiaLargJ = Math.max(0.04, 0.5 * (jFim - jIni) + 0.035);
    const pulsoCentro = 1 - suave(0, meiaLargJ, Math.abs(t - meioJ));

    // 1. Base (origem antes do meio; destino depois do meio com grade digital desfazendo até 1:1).
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (!temDestino || t < meioJ) {
      if (saida) this.cobrirSaida(ctx, cw, ch, focoLoop);
      else {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(this.origem, 0, 0, cw, ch);
      }
    } else {
      ctx.imageSmoothingEnabled = true;
      if (saida && bmpFilme) coverFoco(ctx, bmpFilme, cw, ch, focoFilme);
      else ctx.drawImage(this.loopChegada, 0, 0, cw, ch);
    }

    // 2. Quantização em matriz de pixels (ImageSmoothing = false) no corpo da transição.
    const quant = limitar(env * 0.88, 0, 0.88);
    if (quant > 0.03) {
      ctx.globalAlpha = quant;
      ctx.imageSmoothingEnabled = false;
      const pixBase = (!temDestino || t < meioJ) ? this.pixelO : this.pixelD;
      ctx.drawImage(pixBase, 0, 0, cw, ch);
      ctx.imageSmoothingEnabled = true;
    }

    // 3. Troca por faixas horizontais em corte seco durante a janela central [jIni..jFim].
    const dir = t < meioJ ? -1 : 1;
    const maxSlide = L.arrastoGlitchPx[tela] * env * dir;
    const n = this.numFatias;
    for (let i = 0; i < n; i++) {
      const k = i * 5;
      const y = Math.floor(this.fatias[k]! * ch);
      const h = Math.ceil(this.fatias[k + 1]! * ch) + 1;
      const d = this.fatias[k + 2]!;
      const f = this.fatias[k + 3]!;
      const ordTroca = this.fatias[k + 4]!;
      const limiar = jIni + (jFim - jIni) * ordTroca;
      const usaDest = temDestino && t >= limiar;

      const pertoFoco = 1 + 0.55 * Math.exp(-Math.abs(this.fatias[k]! - focoY) * 5);
      const dx = Math.round(maxSlide * d * f * pertoFoco);
      const src = usaDest ? this.destino : this.origem;
      const sy = Math.floor(this.fatias[k]! * this.altura);
      const sh = Math.max(1, Math.ceil(this.fatias[k + 1]! * this.altura));

      if (Math.abs(dx) >= 1 || usaDest !== (t >= meioJ)) {
        ctx.globalAlpha = 1;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(src, 0, sy, this.largura, sh, dx, y, cw, h);
        ctx.imageSmoothingEnabled = true;
        if (f > 0.55 && env > 0.25) {
          ctx.globalAlpha = 0.28 * env * intensidade;
          ctx.fillStyle = ordTroca > 0.65 ? corAnel2 : corAnel1;
          ctx.fillRect(0, y, cw, 1);
        }
      }
    }

    // 4. Franja RGB pré-assada (desktop).
    if (tela === 'desktop' && env > 0.08) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.28 * env;
      ctx.drawImage((!temDestino || t < meioJ) ? this.franjaO : this.franjaD, 0, 0, cw, ch);
      ctx.globalCompositeOperation = 'source-over';
    }

    // 5. Scanlines e grade sutil.
    if (this.padraoGrade && env > 0.04) {
      ctx.globalAlpha = 0.34 * env;
      ctx.fillStyle = this.padraoGrade;
      ctx.fillRect(0, 0, cw, ch);
    }

    // 6. Ponte de cobertura + feixe óptico horizontal na linha da andorinha.
    if (pulsoCentro > 0.01) {
      ctx.globalAlpha = pulsoCentro * (coberturaClara ? 0.66 : 0.40);
      ctx.fillStyle = corCob;
      ctx.fillRect(0, 0, cw, ch);

      const feixeH = Math.max(36, Math.round(ch * 0.16));
      const fyPx = Math.round(focoY * ch - feixeH / 2);
      ctx.globalCompositeOperation = coberturaClara ? 'source-over' : 'screen';
      ctx.globalAlpha = limitar(pulsoCentro * 0.78 * intensidade, 0, 1);
      ctx.drawImage(this.feixeImg, 0, fyPx, cw, feixeH);
      ctx.globalAlpha = limitar(pulsoCentro * 0.55 * intensidade, 0, 1);
      ctx.fillStyle = corAnel1;
      ctx.fillRect(0, Math.round(focoY * ch) - 1, cw, 2);
      ctx.globalCompositeOperation = 'source-over';
    }

    // 7. Assentamento final nativo (zero resíduo de buffer reduzido nas bordas 0,86 → 0,999).
    if (temDestino && t > 0.86) {
      const limpo = suave(0.86, 0.975, t);
      if (limpo > 0.005) {
        ctx.globalAlpha = limpo;
        ctx.imageSmoothingEnabled = true;
        if (saida && bmpFilme) coverFoco(ctx, bmpFilme, cw, ch, focoFilme);
        else ctx.drawImage(this.loopChegada, 0, 0);
      }
    }
    ctx.globalAlpha = 1;
  }

  private desenharFatias(
    ctx: CanvasRenderingContext2D,
    src: HTMLCanvasElement,
    cw: number,
    ch: number,
    maxSlide: number,
    env: number,
    cor1: string,
    cor2: string,
    intensidade: number,
  ): void {
    const n = this.numFatias;
    for (let i = 0; i < n; i++) {
      const k = i * 5;
      if (this.fatias[k + 3]! < 0.35) continue;
      const y = Math.floor(this.fatias[k]! * ch);
      const h = Math.ceil(this.fatias[k + 1]! * ch) + 1;
      const dx = Math.round(maxSlide * this.fatias[k + 2]! * this.fatias[k + 3]!);
      const sy = Math.floor(this.fatias[k]! * this.altura);
      const sh = Math.max(1, Math.ceil(this.fatias[k + 1]! * this.altura));
      ctx.globalAlpha = 0.92;
      ctx.drawImage(src, 0, sy, this.largura, sh, dx, y, cw, h);
      if (this.fatias[k + 4]! > 0.62) {
        ctx.globalAlpha = 0.25 * env * intensidade;
        ctx.fillStyle = this.fatias[k + 4]! > 0.84 ? cor2 : cor1;
        ctx.fillRect(0, y, cw, 1);
      }
    }
    ctx.globalAlpha = 1;
  }

  private garantirBuffers(lw: number, lh: number, tela: Tela, foco: [number, number], cssW: number, cssH: number): void {
    const cell = Math.max(4, L.celulaPx[tela]);
    const gw = Math.max(16, Math.ceil(cssW / cell));
    const gh = Math.max(12, Math.ceil(cssH / cell));
    if (lw === this.largura && lh === this.altura && gw === this.gridW && gh === this.gridH && tela === this.tela) {
      if (foco[0] === this.focoX && foco[1] === this.focoY) return;
      this.focoX = foco[0]; this.focoY = foco[1];
      this.origemPronta = this.destinoPronto = false;
      return;
    }
    this.largura = lw; this.altura = lh;
    this.gridW = gw; this.gridH = gh;
    this.tela = tela;
    this.focoX = foco[0]; this.focoY = foco[1];
    this.origemPronta = this.destinoPronto = false;

    for (const buf of [this.origem, this.destino, this.comp]) {
      buf.width = lw; buf.height = lh;
    }
    this.pixelO.width = this.pixelD.width = gw;
    this.pixelO.height = this.pixelD.height = gh;

    if (tela === 'desktop') {
      this.franjaO.width = this.franjaD.width = lw;
      this.franjaO.height = this.franjaD.height = lh;
    }

    const nf = tela === 'mobile' ? 18 : 34;
    this.numFatias = nf;
    this.fatias = new Float32Array(nf * 5);
    for (let i = 0; i < nf; i++) {
      const a = hash(i * 13 + 7);
      const b = hash(i * 29 + 3);
      const c = hash(i * 47 + 11);
      const d = hash(i * 61 + 19);
      const yNorm = i / nf;
      const hNorm = (0.55 + a * 0.75) / nf;
      const dir = b > 0.5 ? 1 : -1;
      const forca = 0.25 + c * 0.75;
      this.fatias.set([yNorm, hNorm, dir, forca, d], i * 5);
    }
  }

  /** Franja RGB (só desktop): separação horizontal limpa via multiplicação, uma vez por captura. */
  private prepararFranja(fonte: HTMLCanvasElement, saida: CanvasRenderingContext2D): void {
    const ctx = this.cctx, w = this.largura, h = this.altura;
    const desloc = Math.max(2, Math.round(L.aberracaoPx.desktop * L.resolucao.desktop * 0.7));
    saida.clearRect(0, 0, w, h);
    saida.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(fonte, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#FF0000';
    ctx.fillRect(0, 0, w, h);
    saida.drawImage(this.comp, -desloc, 0);

    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(fonte, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#00FFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    saida.globalCompositeOperation = 'lighter';
    saida.drawImage(this.comp, desloc, 0);
    saida.globalCompositeOperation = 'source-over';
  }
}

/** Garante cor CSS caso algum consumidor externo peça `corCssDe`. */
export { corCssDe };

function coverFoco(ctx: CanvasRenderingContext2D, img: Imagem, w: number, h: number, foco: [number, number]): void {
  const iw = img instanceof HTMLVideoElement ? img.videoWidth || img.width : img.width;
  const ih = img instanceof HTMLVideoElement ? img.videoHeight || img.height : img.height;
  const escala = Math.max(w / iw, h / ih);
  const dw = iw * escala, dh = ih * escala;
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

function suave(inicio: number, fim: number, t: number): number {
  const u = limitar((t - inicio) / (fim - inicio), 0, 1);
  return u * u * (3 - 2 * u);
}

function limitar(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function hash(n: number): number {
  let h = (n * 0.1031 + 17.31) % 1;
  if (h < 0) h += 1;
  h *= h + 33.33;
  h *= h + h;
  return h - Math.floor(h);
}
