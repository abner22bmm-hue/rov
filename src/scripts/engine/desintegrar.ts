// Transição loop ↔ filme por desintegração em Canvas 2D (v10).
// Inspirada conceitualmente nas 4 fases observadas no vídeo de referência:
//  1. Trama pontilhada (erosão granular) + arrasto horizontal em fatias da imagem de origem congelada;
//  2. Clarão de névoa branca/azulada + raios radiais saindo do ponto focal;
//  3. Glitch de faixas horizontais deslocadas + franja cromática RGB (vermelho/ciano);
//  4. Recomposição nítida da imagem de destino (quadro 0 na saída, ou 1º quadro do loop na chegada).

type Imagem = CanvasImageSource & { width: number; height: number };

const PASSO_PONTOS_DESKTOP = 12;
const PASSO_PONTOS_MOBILE = 18;
const NUM_FAIXAS_DESKTOP = 42;
const NUM_FAIXAS_MOBILE = 22;
const NUM_RAIOS_DESKTOP = 24;
const NUM_RAIOS_MOBILE = 12;

export class Desintegrador {
  private bufOrigem: HTMLCanvasElement | null = null;
  private bufComp: HTMLCanvasElement | null = null;
  private chaveCongelada = '';
  private largura = 0;
  private altura = 0;
  /** [x, y, limiar, semente] por ponto da grade de erosão. */
  private pontos: Float32Array | null = null;
  /** [yNorm, hNorm, deslocMax, limiarInicio, limiarFim, corRgb] por faixa de glitch. */
  private faixas: Float32Array | null = null;
  /** [angulo, meiaLarguraRad, comprNorm, fase] por raio do clarão. */
  private raios: Float32Array | null = null;

  /** Limpa o quadro congelado quando o scroll sai da faixa de transição. */
  limparCongelamento(): void {
    this.chaveCongelada = '';
  }

  /**
   * Desenha a transição sobre `canvasDestino` (que já contém o quadro do filme desenhado pelo motor).
   * - `sentido === 'saida'`: origem = `fonteLoop` congelado no início da transição; destino = quadro 0 já no canvas.
   * - `sentido === 'chegada'`: origem = último quadro do filme (já no canvas); destino = 1º quadro de `fonteLoop`.
   */
  desenhar(
    ctx: CanvasRenderingContext2D,
    canvasDestino: HTMLCanvasElement,
    fonteLoop: Imagem,
    focoLoop: [number, number],
    progresso: number,
    sentido: 'saida' | 'chegada',
    tela: 'desktop' | 'mobile',
    chaveTransicao: string,
  ): void {
    const t = limitar(progresso, 0, 1);
    const cw = canvasDestino.width;
    const ch = canvasDestino.height;
    if (cw <= 0 || ch <= 0) return;

    // Trabalha em px CSS para manter custo < 4 ms no desktop e leve no celular.
    const escala = tela === 'mobile' ? 0.75 : 1;
    const lw = Math.max(1, Math.round(document.documentElement.clientWidth * escala));
    const lh = Math.max(1, Math.round(document.documentElement.clientHeight * escala));
    this.garantirBuffers(lw, lh, tela, focoLoop);

    const orig = this.bufOrigem!;
    const comp = this.bufComp!;
    const octx = orig.getContext('2d');
    const cctx = comp.getContext('2d');
    if (!octx || !cctx) return;

    if (sentido === 'saida') {
      // Congela o quadro do loop no instante em que entra na transição; mantém fixo enquanto rola na faixa.
      if (this.chaveCongelada !== chaveTransicao) {
        this.chaveCongelada = chaveTransicao;
        octx.clearRect(0, 0, lw, lh);
        desenharCoverCss(octx, fonteLoop, lw, lh, focoLoop);
      }
    } else {
      // Chegada: origem é o último quadro do filme (que já está em canvasDestino); destino no fundo passa a ser o loop.
      octx.clearRect(0, 0, lw, lh);
      octx.drawImage(canvasDestino, 0, 0, lw, lh);
      desenharCoverCss(ctx, fonteLoop, cw, ch, focoLoop);
      this.chaveCongelada = chaveTransicao;
    }

    if (t <= 0.001) {
      ctx.drawImage(orig, 0, 0, cw, ch);
      return;
    }
    if (t >= 0.999) return;

    const fx = focoLoop[0] * lw;
    const fy = focoLoop[1] * lh;

    // 1. Fatias horizontais da origem com arrasto/tremor horizontal (t = 0..0.82)
    cctx.globalCompositeOperation = 'source-over';
    cctx.clearRect(0, 0, lw, lh);
    const envArrasto = curvaTriangular(t, 0.02, 0.38, 0.82);
    const faixas = this.faixas!;
    for (let i = 0; i < faixas.length; i += 6) {
      const y = Math.floor((faixas[i] ?? 0) * lh);
      const h = Math.max(2, Math.ceil((faixas[i + 1] ?? 0.02) * lh));
      const dMax = (faixas[i + 2] ?? 0) * lw;
      const tIni = faixas[i + 3] ?? 0;
      const pesoFaixa = limitar((t - tIni * 0.4) / 0.35, 0, 1);
      const dx = Math.round(dMax * envArrasto * Math.sin(pesoFaixa * Math.PI));
      cctx.drawImage(orig, 0, y, lw, h, dx, y, lw, h);
    }

    // 2. Erosão pontilhada (fura `comp` com destination-out: libera a esquerda primeiro e converge no foco)
    // TODO(gpt): refinar a textura pontilhada (misturar micro-blocos quadrados 2-4px nas bordas da figura e
    // ajustar a velocidade com que a metade esquerda abre antes da metade direita, conforme quadros 3-6 da ref).
    cctx.globalCompositeOperation = 'destination-out';
    cctx.fillStyle = '#000';
    cctx.beginPath();
    const passo = tela === 'mobile' ? PASSO_PONTOS_MOBILE : PASSO_PONTOS_DESKTOP;
    const rMax = passo * 0.82;
    const pontos = this.pontos!;
    for (let k = 0; k < pontos.length; k += 4) {
      const x = pontos[k] ?? 0;
      const y = pontos[k + 1] ?? 0;
      const limiar = pontos[k + 2] ?? 0;
      const r = rMax * limitar((t - limiar * 0.68) / 0.24, 0, 1);
      if (r < 0.35) continue;
      cctx.moveTo(x + r, y);
      cctx.arc(x, y, r, 0, Math.PI * 2);
    }
    cctx.fill();
    cctx.globalCompositeOperation = 'source-over';

    // Desenha a origem erodida e arrastada sobre o destino no canvas principal
    ctx.drawImage(comp, 0, 0, cw, ch);

    // 3. Glitch de faixas horizontais deslocadas + franja cromática RGB (t = 0.14..0.90)
    // TODO(gpt): calibrar largura e posição das barras de glitch (no vídeo elas se concentram na silhueta/cortina
    // à direita entre t=0.45 e t=0.80, com blocos brancos/ciano curtos e deslocamento de fatias do próprio quadro).
    const envGlitch = curvaTriangular(t, 0.12, 0.54, 0.9);
    if (envGlitch > 0.01) {
      ctx.save();
      for (let i = 0; i < faixas.length; i += 6) {
        const tIni = faixas[i + 3] ?? 0;
        const tFim = faixas[i + 4] ?? 1;
        if (t < tIni || t > tFim) continue;
        const y = (faixas[i] ?? 0) * ch;
        const h = Math.max(2, (faixas[i + 1] ?? 0.015) * ch * 0.65);
        const semente = faixas[i + 5] ?? 0;
        const dx = (faixas[i + 2] ?? 0) * cw * 1.35 * envGlitch;
        const xCentro = focoLoop[0] * cw + (semente - 0.5) * cw * 0.45;
        const wBarra = cw * (0.12 + 0.28 * semente) * envGlitch;

        // Franja cromática RGB (vermelho à esquerda, ciano à direita)
        ctx.globalAlpha = 0.42 * envGlitch;
        ctx.fillStyle = semente > 0.5 ? '#00E5FF' : '#FF3B30';
        ctx.fillRect(xCentro + dx - wBarra * 0.5, y, wBarra, Math.max(1.5, h * 0.45));

        // Bloco de clarão horizontal curto
        if (semente > 0.35) {
          ctx.globalAlpha = 0.55 * envGlitch;
          ctx.fillStyle = '#FDFDFE';
          ctx.fillRect(xCentro - dx * 0.6 - wBarra * 0.3, y + h * 0.2, wBarra * 0.65, h * 0.5);
        }
      }
      ctx.restore();
    }

    // 4. Clarão branco/azulado com névoa à esquerda e raios radiais saindo do ponto focal (t = 0.20..0.88)
    // TODO(gpt): refinar a geometria dos raios radiais (no vídeo os feixes têm comprimentos variados e textura
    // levemente granulada/pontilhada nas pontas entre os quadros 7 e 9) e o avanço da névoa branca vinda da esquerda.
    const envClarao = curvaTriangular(t, 0.18, 0.56, 0.88);
    if (envClarao > 0.01) {
      const fxCanvas = focoLoop[0] * cw;
      const fyCanvas = focoLoop[1] * ch;
      const raioMax = Math.hypot(cw, ch) * 0.62;

      ctx.save();
      // Névoa que entra pela esquerda/centro (quadros 5–8)
      const nevoaX = cw * (0.18 + 0.38 * t);
      const nevoaY = ch * 0.52;
      const gradNevoa = ctx.createRadialGradient(nevoaX, nevoaY, 0, nevoaX, nevoaY, raioMax * 0.75);
      gradNevoa.addColorStop(0, `rgba(253, 253, 254, ${(0.72 * envClarao).toFixed(3)})`);
      gradNevoa.addColorStop(0.5, `rgba(233, 245, 255, ${(0.38 * envClarao).toFixed(3)})`);
      gradNevoa.addColorStop(1, 'rgba(233, 245, 255, 0)');
      ctx.fillStyle = gradNevoa;
      ctx.fillRect(0, 0, cw, ch);

      // Feixes / raios radiais centrados no ponto de interesse (quadros 7–10)
      const raios = this.raios!;
      const colapso = t > 0.6 ? 1 - ((t - 0.6) / 0.3) * 0.55 : 1;
      const gradRaios = ctx.createRadialGradient(fxCanvas, fyCanvas, 0, fxCanvas, fyCanvas, raioMax * colapso);
      gradRaios.addColorStop(0, `rgba(255, 255, 255, ${(0.88 * envClarao).toFixed(3)})`);
      gradRaios.addColorStop(0.35, `rgba(233, 245, 255, ${(0.52 * envClarao).toFixed(3)})`);
      gradRaios.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = gradRaios;
      ctx.beginPath();
      for (let r = 0; r < raios.length; r += 4) {
        const ang = (raios[r] ?? 0) + (t - 0.5) * 0.14;
        const abertura = raios[r + 1] ?? 0.04;
        const compr = (raios[r + 2] ?? 0.5) * raioMax * colapso;
        ctx.moveTo(fxCanvas, fyCanvas);
        ctx.lineTo(fxCanvas + Math.cos(ang - abertura) * compr, fyCanvas + Math.sin(ang - abertura) * compr);
        ctx.lineTo(fxCanvas + Math.cos(ang + abertura) * compr, fyCanvas + Math.sin(ang + abertura) * compr);
        ctx.closePath();
      }
      ctx.fill();
      ctx.restore();
    }
  }

  private garantirBuffers(lw: number, lh: number, tela: 'desktop' | 'mobile', foco: [number, number]): void {
    if (this.largura === lw && this.altura === lh && this.pontos && this.faixas && this.raios) return;
    this.largura = lw;
    this.altura = lh;
    this.bufOrigem ??= document.createElement('canvas');
    this.bufComp ??= document.createElement('canvas');
    this.bufOrigem.width = lw;
    this.bufOrigem.height = lh;
    this.bufComp.width = lw;
    this.bufComp.height = lh;
    this.chaveCongelada = '';

    // Grade de pontos: limiar maior perto do ponto focal (a periferia e o lado esquerdo abrem antes do foco).
    const passo = tela === 'mobile' ? PASSO_PONTOS_MOBILE : PASSO_PONTOS_DESKTOP;
    const fx = foco[0] * lw;
    const fy = foco[1] * lh;
    const distMax = Math.max(1, Math.hypot(lw, lh) * 0.75);
    const listaPontos: number[] = [];
    let col = 0;
    for (let x = passo / 2; x < lw + passo; x += passo, col++) {
      const deslocY = col % 2 ? passo / 2 : 0;
      for (let y = deslocY; y < lh + passo; y += passo) {
        const distFoco = Math.hypot(x - fx, y - fy) / distMax;
        const ruido = 0.5 + 0.3 * Math.sin(x * 0.037 + y * 0.019) + 0.2 * Math.cos(x * 0.071 - y * 0.053);
        // Pontos longe do foco têm limiar menor (somem cedo); perto do foco ficam até o fim (t ~ 0.75).
        const limiar = limitar(0.55 * (1 - Math.min(1, distFoco)) + 0.25 * (x / lw) + 0.2 * ruido, 0, 1);
        listaPontos.push(x, y, limiar, ruido);
      }
    }
    this.pontos = new Float32Array(listaPontos);

    // Faixas horizontais determinísticas para arrasto e glitch
    const numFaixas = tela === 'mobile' ? NUM_FAIXAS_MOBILE : NUM_FAIXAS_DESKTOP;
    const listaFaixas: number[] = [];
    let yAtual = 0;
    for (let i = 0; i < numFaixas; i++) {
      const s1 = hash(i * 13 + 7);
      const s2 = hash(i * 29 + 3);
      const s3 = hash(i * 47 + 11);
      const hNorm = Math.max(0.008, (1 / numFaixas) * (0.5 + s1));
      const deslocMax = (s2 - 0.42) * 0.065; // leve tendência de arrasto para a direita
      const limIni = 0.08 + s3 * 0.42;
      const limFim = Math.min(0.94, limIni + 0.25 + s1 * 0.25);
      listaFaixas.push(yAtual, hNorm, deslocMax, limIni, limFim, s2);
      yAtual = Math.min(1, yAtual + 1 / numFaixas);
    }
    this.faixas = new Float32Array(listaFaixas);

    // Raios radiais saindo do ponto focal
    const numRaios = tela === 'mobile' ? NUM_RAIOS_MOBILE : NUM_RAIOS_DESKTOP;
    const listaRaios: number[] = [];
    for (let i = 0; i < numRaios; i++) {
      const s1 = hash(i * 19 + 5);
      const s2 = hash(i * 37 + 17);
      const ang = (i / numRaios) * Math.PI * 2 + (s1 - 0.5) * 0.18;
      const abertura = 0.025 + s2 * 0.055;
      const compr = 0.45 + s1 * 0.65;
      listaRaios.push(ang, abertura, compr, s2);
    }
    this.raios = new Float32Array(listaRaios);
  }
}

function desenharCoverCss(ctx: CanvasRenderingContext2D, img: Imagem, cw: number, ch: number, posicao: [number, number]): void {
  const iw = img instanceof HTMLVideoElement ? img.videoWidth || img.width : img.width;
  const ih = img instanceof HTMLVideoElement ? img.videoHeight || img.height : img.height;
  if (iw <= 0 || ih <= 0) return;
  const escala = Math.max(cw / iw, ch / ih);
  const w = iw * escala;
  const h = ih * escala;
  ctx.drawImage(img, (cw - w) * posicao[0], (ch - h) * posicao[1], w, h);
}

/** Curva 0 → 1 → 0 suave entre `inicio`, `pico` e `fim`. */
function curvaTriangular(t: number, inicio: number, pico: number, fim: number): number {
  if (t <= inicio || t >= fim) return 0;
  const u = t < pico ? (t - inicio) / Math.max(0.0001, pico - inicio) : 1 - (t - pico) / Math.max(0.0001, fim - pico);
  return u * u * (3 - 2 * u);
}

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function limitar(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}
