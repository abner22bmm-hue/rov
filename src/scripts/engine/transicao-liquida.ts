// Transição TECNOLÓGICA / ROBÓTICA (v12.1) entre o loop de vídeo e o filme do scroll, em WebGL 1, controlada só pelo scroll.
// 100% código original da ROV: quantização digital em grade fixa de pixels CSS, cortes horizontais por faixas determinísticas,
// aberração cromática horizontal controlada, varredura técnica (scanline) e feixe óptico central na troca de estado.
//
// Contrato: `t` ∈ [0, 1] vem exclusivamente do scroll (zero rAF interno, zero relógio → ida e volta 100% reversíveis).
// Nos extremos (`t <= extremo` e, no modo 'abrir', `t >= 1 - extremo`), o quadro nativo 1:1 aparece sem qualquer filtro.
//
// MODO 'abrir' ('padrao': L0 → S1; 'papel': L3 → S5):
//   0,001 → 0,46  desmonte digital: grade de células fixa, faixas horizontais em corte seco e franja RGB horizontal;
//   0,44  → 0,56  feixe óptico horizontal centrado no foco (ficha de troca) e virada limpa de origem → destino;
//   0,54  → 0,999 recomposição robótica: faixas e grade travam de volta em nitidez 1:1 sem resíduo no fim.
// MODO 'fechar' ('fechar-branco': S1 → L3):
//   0,001 → 0,72  frente digital de blocos e fatias avança das bordas (priorizando o topo do header) para o centro,
//                 convergindo para 100% `--cloud` (#FDFDFE) e mantendo branco sólido até t = 1,0.
import { motion, type EstiloLiquido, type LoopId } from '../../config/motion';
import { estiloForcado } from './debug';
import type { Theme } from './types';

export type Imagem = CanvasImageSource & { width: number; height: number };
export type Tela = 'desktop' | 'mobile';
export type Sentido = 'saida' | 'chegada';
type Retangulo = [number, number, number, number];
export type Rgb = [number, number, number];

const L = motion.transitions.liquida;

// ---------- estilo por faixa ----------

export interface Resolvido {
  forma: 'abrir' | 'fechar';
  cobertura: Rgb;
  anel1: Rgb;
  anel2: Rgb;
  coberturaCss: string;
  anel1Css: string;
  anel2Css: string;
  intensidade: number;
  /** Parte do feixe/borda que recebe a 2ª cor (0–1). */
  laranja: number;
  /** Cobertura escura: determina se o tema no meio da faixa é claro-sobre-escuro. */
  escura: boolean;
}
const resolvidos = new WeakMap<EstiloLiquido, Resolvido>();

/** O estilo da faixa `<trecho>:<saida|chegada>:<loop>`: `?liquida=` (debug) > `porFaixa` > 'padrao'. */
export function estiloDaFaixa(chave: string): EstiloLiquido {
  const forcado = estiloForcado();
  const nome = (forcado && L.estilos[forcado] ? forcado : undefined) ?? L.porFaixa[chave] ?? 'padrao';
  return L.estilos[nome] ?? L.estilos.padrao!;
}

/** O motor deve pintar o quadro extremo do filme em resolução integral neste t? */
export function filmeVisivelLiquida(t: number, sentido: Sentido, estilo: EstiloLiquido): boolean {
  if (sentido === 'chegada') return t <= L.extremo; // a origem da chegada é o último quadro do filme
  return estilo.forma === 'abrir' && t >= 1 - L.extremo; // na saída 'fechar' o filme não volta a aparecer
}

/**
 * Tema do texto que a transição impõe neste t, ou null (vale o do trecho). Cobertura clara no modo 'fechar':
 * escuro-sobre-claro a partir de t = 0,25 (a borda superior fecha primeiro em branco para garantir leitura de `#a-rov`).
 */
export function temaDaFaixaLiquida(t: number, estilo: EstiloLiquido): Theme | null {
  const escura = resolverEstilo(estilo).escura;
  if (estilo.forma === 'fechar') return !escura && t >= 0.25 ? 'dark-on-light' : null;
  if (t < L.janelaTema[0] || t > L.janelaTema[1]) return null;
  return escura ? 'light-on-dark' : 'dark-on-light';
}

/** Converte `#rgb`, `#rrggbb`, `rgb(...)` ou token CSS (`--ink`, `--cloud`) em `Rgb` 0..1 e CSS hexadecimal/rgb. */
export function corCssDe(texto: string): string {
  return css(cor(texto));
}

export function resolverEstilo(e: EstiloLiquido): Resolvido {
  let r = resolvidos.get(e);
  if (r) return r;
  const cobertura = cor(e.cobertura);
  const anel1 = cor(e.anel[0]);
  const anel2 = cor(e.anel[1]);
  r = {
    forma: e.forma,
    cobertura,
    anel1,
    anel2,
    coberturaCss: css(cobertura),
    anel1Css: css(anel1),
    anel2Css: css(anel2),
    intensidade: e.intensidadeAnel ?? 1,
    laranja: e.laranja ?? 1,
    escura: 0.2126 * cobertura[0] + 0.7152 * cobertura[1] + 0.0722 * cobertura[2] < 0.5,
  };
  resolvidos.set(e, r);
  return r;
}

/** '#rgb' / '#rrggbb' / 'rgb()' ou o nome de um token do tokens.css ('--ink'); roda uma vez por cor e estilo. */
function cor(texto: string): Rgb {
  let v = texto.trim();
  if (v.startsWith('--') && typeof document !== 'undefined') {
    v = getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  }
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
  if (m) {
    let h = m[1]!;
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  }
  const rgbMatch = /^rgba?\(\s*([0-9.]+)[,\s]+([0-9.]+)[,\s]+([0-9.]+)/i.exec(v);
  if (rgbMatch) {
    return [
      limitar(Number(rgbMatch[1]) / 255, 0, 1),
      limitar(Number(rgbMatch[2]) / 255, 0, 1),
      limitar(Number(rgbMatch[3]) / 255, 0, 1),
    ];
  }
  return texto.includes('cloud') ? [0.992, 0.992, 0.996] : [0.043, 0.145, 0.251];
}

// ---------- shaders GLSL ES 1.00 (sem loops de fbm, hash livre de sin para mediump mobile) ----------

const VERTICE = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAGMENTO = `
precision mediump float;
varying vec2 v_uv;

uniform sampler2D u_a;
uniform sampler2D u_b;
uniform vec4 u_ra; // pré-dividido na CPU: xy = -r.xy / r.zw, zw = 1.0 / r.zw
uniform vec4 u_rb;
uniform vec2 u_cssSize;
uniform vec2 u_center;
uniform float u_progress;
uniform float u_fechar;
uniform float u_hasDest;
uniform vec4 u_params; // x=celulaPx, y=arrastoGlitchPx, z=aberracaoPx, w=fecharEstavelT
uniform vec4 u_janela; // x=janelaIni, y=janelaFim, z=intensidadeAnel, w=laranja
uniform vec3 u_ink;
uniform vec3 u_c1;
uniform vec3 u_c2;

// Hashes enxutos livres de trigonometria e sem divisões por pixel.
float fastHash(float p) {
  float x = fract(p * 0.1031);
  x *= x + 33.33;
  return fract(x * (x + x));
}

float hash2(vec2 p) {
  vec2 q = fract(p * vec2(0.1031, 0.1030));
  q += dot(q, q.yx + 33.33);
  return fract((q.x + q.y) * q.x);
}

vec2 paraTex(vec2 uv, vec4 r) {
  return clamp(uv * r.zw + r.xy, 0.0, 1.0);
}

void main() {
  vec2 px = v_uv * u_cssSize;
  float t = clamp(u_progress, 0.0, 1.0);
  float cellPx = max(u_params.x, 4.0);
  float asp = u_cssSize.x / max(u_cssSize.y, 1.0);
  float invW = 1.0 / max(u_cssSize.x, 1.0);

  // Coordenadas ancoradas na grade fixa em pixels CSS (zero moiré ou natação durante o scroll).
  vec2 cellNorm = px / cellPx;
  vec2 cellId = floor(cellNorm);
  vec2 cellLocal = fract(cellNorm) - 0.5;
  vec2 cellCenterUv = (cellId + 0.5) * cellPx / u_cssSize;
  float cellSeed = hash2(cellId);

  if (u_fechar > 0.5) {
    // -------- MODO 'fechar': desmonte digital das bordas para o centro até sólido u_ink (#FDFDFE) --------
    float u = clamp(t / max(u_params.w, 0.2), 0.0, 1.0);
    if (u >= 0.995) {
      gl_FragColor = vec4(u_ink, 1.0);
      return;
    }

    vec2 dc = (cellCenterUv - u_center) * vec2(asp, 1.0);
    float maxDx = max(u_center.x, 1.0 - u_center.x) * asp;
    float maxDy = max(u_center.y, 1.0 - u_center.y);
    float normR2 = clamp(dot(dc, dc) / max(maxDx * maxDx + maxDy * maxDy, 0.0001), 0.0, 1.0);
    float normR = normR2 * (1.6 - 0.6 * normR2);

    // Topo do viewport (header / #a-rov) fecha ligeiramente antes para assegurar contraste até t = 0,25.
    float topoBias = smoothstep(0.18, 0.0, v_uv.y) * 0.24;
    float edgeDist = clamp(max(normR, topoBias + 0.72 * normR), 0.0, 1.0);

    float bandStep = fastHash(floor(px.y * 0.0625) + 11.0);
    float ordemFechar = (1.0 - edgeDist) * 0.64 + cellSeed * 0.22 + bandStep * 0.14;
    float frente = u * 1.14;

    float fechado = smoothstep(ordemFechar - 0.03, ordemFechar + 0.02, frente);
    float zonaFrente = smoothstep(ordemFechar - 0.16, ordemFechar - 0.01, frente) * (1.0 - fechado);

    if (fechado >= 0.996 && zonaFrente <= 0.004) {
      gl_FragColor = vec4(u_ink, 1.0);
      return;
    }

    float envFaixa = smoothstep(0.03, 0.20, u) * (1.0 - smoothstep(0.84, 0.98, u));
    float rBand = fastHash(floor(px.y * 0.03125) + 7.0) - 0.5;
    float ativoF = step(0.28, abs(rBand) * 2.0) * envFaixa * (0.45 + 0.75 * zonaFrente);
    float slideUv = rBand * 1.25 * ativoF * u_params.y * 0.85 * invW;

    float quantSnap = smoothstep(0.18, 0.52, zonaFrente * 0.88 + envFaixa * 0.26 * step(0.45, cellSeed));
    vec2 uvF = mix(v_uv, cellCenterUv, quantSnap) + vec2(slideUv, 0.0);
    vec2 texUv = paraTex(uvF, u_ra);
    vec3 origemDigital = texture2D(u_a, texUv).rgb;
    if (ativoF > 0.18 || zonaFrente > 0.22) {
      float ab = u_params.z * (0.30 * envFaixa + 0.85 * zonaFrente) * invW * u_ra.z;
      if (ab > 0.0005) {
        origemDigital.r = texture2D(u_a, vec2(clamp(texUv.x + ab, 0.0, 1.0), texUv.y)).r;
      }
    }

    float gridEdge = step(0.41, max(abs(cellLocal.x), abs(cellLocal.y))) * quantSnap;
    origemDigital = mix(origemDigital, u_c1, gridEdge * 0.14);
    origemDigital *= 1.0 - 0.04 * step(0.5, fract(gl_FragCoord.y * 0.5)) * envFaixa;

    vec3 corFrente = mix(u_c1, u_c2, step(0.68, cellSeed) * u_janela.w);
    float faisca = clamp(zonaFrente * (0.65 + 0.35 * step(0.35, bandStep)) * u_janela.z, 0.0, 1.0);
    vec3 col = mix(origemDigital, u_ink, fechado);
    col = mix(col, mix(u_ink, corFrente, 0.72), faisca * 0.58 * (1.0 - smoothstep(0.90, 0.99, u)));

    gl_FragColor = vec4(col, 1.0);
    return;
  }

  // -------- MODO 'abrir' ('padrao': L0 -> S1; 'papel': L3 -> S5) --------
  // Corte seco por faixas/células entre u_a e u_b (apenas 1 textura por pixel; zero blur/mistura dupla).
  float env = smoothstep(0.015, 0.42, t) * (1.0 - smoothstep(0.58, 0.985, t));
  float envForte = env * (1.28 - 0.28 * env);

  float jIni = u_janela.x;
  float jFim = u_janela.y;
  float meioJ = 0.5 * (jIni + jFim);
  float band14 = floor(px.y * 0.07142857);
  float band36 = floor(px.y * 0.02777778);
  float swapJitter = (fastHash(band14 + 31.0) - 0.5) * 0.11 + (cellSeed - 0.5) * 0.04;
  bool usaB = u_hasDest > 0.5 && t >= (meioJ + swapJitter);

  float seedFaixa = usaB ? 19.0 : 5.0;
  float rA = fastHash(band36 + seedFaixa) - 0.5;
  float rB = fastHash(band14 * 1.37 + 19.0 + seedFaixa) - 0.5;
  float ativoA = step(0.30, abs(rA) * 2.0) * smoothstep(0.08, 0.48, envForte);
  float ativoB = step(0.28, abs(rB) * 2.0) * smoothstep(0.14, 0.58, envForte);

  float dyFoco = max(0.0, 1.0 - abs(v_uv.y - u_center.y) * 2.6);
  float pertoFoco = 1.0 + 0.45 * dyFoco * dyFoco;
  float sgnDir = usaB ? 1.0 : -1.0;
  float slideRaw = rA * 1.25 * ativoA + rB * 0.85 * ativoB;
  float edgeEnergy = clamp((abs(rA) * ativoA * 0.85 + abs(rB) * ativoB) * envForte, 0.0, 1.0);
  float slideUv = slideRaw * sgnDir * u_params.y * envForte * pertoFoco * invW;

  vec2 dc = (cellCenterUv - u_center) * vec2(asp, 1.0);
  float dist2 = clamp(dot(dc, dc) * 0.85, 0.0, 1.0);
  float limiar = dist2 * 0.46 + cellSeed * 0.52;
  float quantCelula = smoothstep(limiar - 0.15, limiar + 0.05, env * 1.16);
  float quant = clamp(max(quantCelula * 0.88, edgeEnergy * 0.70) * envForte, 0.0, 0.92);
  float quantSnap = smoothstep(0.18, 0.55, quant);

  vec2 uvSample = mix(v_uv, cellCenterUv, quantSnap) + vec2(slideUv, 0.0);
  vec4 rectS = usaB ? u_rb : u_ra;
  vec2 texUv = paraTex(uvSample, rectS);

  vec3 col;
  float ab = u_params.z * env * (0.40 + 0.95 * edgeEnergy) * invW * rectS.z;
  bool fazerRGB = ab > 0.0007 && (edgeEnergy > 0.16 || quantSnap > 0.36);
  if (usaB) {
    col = texture2D(u_b, texUv).rgb;
    if (fazerRGB) col.r = texture2D(u_b, vec2(clamp(texUv.x + ab, 0.0, 1.0), texUv.y)).r;
  } else {
    col = texture2D(u_a, texUv).rgb;
    if (fazerRGB) col.r = texture2D(u_a, vec2(clamp(texUv.x + ab, 0.0, 1.0), texUv.y)).r;
  }

  float dentroPonto = 1.0 - step(0.41, max(abs(cellLocal.x), abs(cellLocal.y)));
  col = mix(col, mix(col, u_c1, 0.15), (1.0 - dentroPonto) * smoothstep(0.18, 0.65, quant));

  // Scanlines nativas do framebuffer (zero aliasing em 0,30x / 0,25x).
  col *= 1.0 - 0.045 * step(0.5, fract(gl_FragCoord.y * 0.5)) * envForte;

  float aresta = smoothstep(0.28, 0.82, edgeEnergy) * env;
  if (aresta > 0.005) {
    vec3 corAresta = mix(u_c1, u_c2, step(0.66, abs(rB) * 2.0) * u_janela.w);
    col = mix(col, corAresta, aresta * 0.34 * u_janela.z);
  }

  // Feixe óptico horizontal limpo somente na janela central [janelaIni..janelaFim].
  float meiaLargJ = max(0.04, 0.5 * (jFim - jIni) + 0.035);
  float pulsoCentro = smoothstep(meiaLargJ, 0.0, abs(t - meioJ));
  if (pulsoCentro > 0.004) {
    float ponteCor = pulsoCentro * ((u_ink.r + u_ink.g + u_ink.b) > 1.5 ? 0.68 : 0.42);
    col = mix(col, u_ink, ponteCor);

    float yc = max(0.0, 1.0 - abs(v_uv.y - u_center.y) * 7.5);
    float fitaCentro = yc * yc * yc;
    float ySec = u_center.y + 0.05 * rB;
    float ys = max(0.0, 1.0 - abs(v_uv.y - ySec) * 16.0);
    float feixe = clamp((fitaCentro * 0.95 + ys * ys * ys * 0.55) * pulsoCentro, 0.0, 1.0);
    if (feixe > 0.004) {
      vec3 beamTint = mix(u_c1, u_c2, clamp(0.18 + 0.62 * abs(v_uv.x - u_center.x), 0.0, 1.0) * u_janela.w);
      vec3 beamCore = mix(beamTint, vec3(0.99), 0.72 * fitaCentro);
      col = mix(col, beamCore, clamp(feixe * 0.88 * u_janela.z, 0.0, 1.0));
    }
  }

  gl_FragColor = vec4(col, 1.0);
}`;

/** Limite de lado para upload de textura WebGL: alinha L2 em 0.30x/0.25x sem afetar extremos 1:1. */
const MAX_UPLOAD_LADO = 720;

interface Slot {
  tex: WebGLTexture;
  /** Identidade do conteúdo enviado (objeto de imagem ou chave) para só reenviar quando mudar. */
  ref: object | string | null;
  video: boolean;
  ok: boolean;
}

export class TransicaoLiquida {
  private readonly cvs = document.createElement('canvas');
  private readonly gl: WebGLRenderingContext | null;
  private prog: WebGLProgram | null = null;
  private vbo: WebGLBuffer | null = null;
  private readonly u: Record<string, WebGLUniformLocation | null> = {};
  private a: Slot | null = null;
  private b: Slot | null = null;
  private perdido = false;
  private largura = 0;
  private altura = 0;
  private chave = '';
  private aquecido = false;
  private uploadCvs: HTMLCanvasElement | null = null;
  private uploadCtx: CanvasRenderingContext2D | null = null;
  // Reaproveitados entre quadros (sem alocação por desenho).
  private readonly raA: Retangulo = [0, 0, 1, 1];
  private readonly raB: Retangulo = [0, 0, 1, 1];
  private readonly raL: Retangulo = [0, 0, 1, 1];
  private readonly aoPerder = (e: Event): void => { e.preventDefault(); this.perdido = true; };

  constructor() {
    const gl = this.cvs.getContext('webgl', {
      alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false,
      preserveDrawingBuffer: false, powerPreference: 'high-performance',
    });
    this.gl = gl;
    if (!gl) return;
    this.cvs.addEventListener('webglcontextlost', this.aoPerder);
    try {
      this.prog = this.montar(gl);
      for (const n of ['u_a', 'u_b', 'u_ra', 'u_rb', 'u_cssSize', 'u_center', 'u_progress', 'u_fechar',
        'u_hasDest', 'u_params', 'u_janela', 'u_ink', 'u_c1', 'u_c2']) {
        this.u[n] = gl.getUniformLocation(this.prog, n);
      }
      this.vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(this.prog, 'a_pos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.useProgram(this.prog);
      gl.uniform1i(this.u.u_a!, 0);
      gl.uniform1i(this.u.u_b!, 1);
      this.a = this.criarSlot(gl, 0);
      this.b = this.criarSlot(gl, 1);
    } catch {
      this.perdido = true;
    }
  }

  /** Há WebGL utilizável (contexto criado, shader compilado e contexto não perdido). */
  get ativa(): boolean {
    return this.gl !== null && this.prog !== null && !this.perdido && !this.gl.isContextLost();
  }

  /** Dimensiona o buffer WebGL e aquece o pipeline antes do primeiro frame da transição (evita engasgo inicial). */
  preparar(tela: Tela, larguraCss: number, alturaCss: number): void {
    const gl = this.gl;
    if (!gl || !this.ativa || larguraCss <= 0 || alturaCss <= 0) return;
    this.redimensionar(tela, larguraCss, alturaCss);
    if (this.aquecido) return;
    this.aquecido = true;
    // Pré-aloca o canvas de upload e aquece os dois slots de textura no tempo ocioso para evitar pico na 1ª faixa.
    if (!this.uploadCvs) {
      this.uploadCvs = document.createElement('canvas');
      this.uploadCvs.width = MAX_UPLOAD_LADO;
      this.uploadCvs.height = Math.round(MAX_UPLOAD_LADO * 9 / 16);
      this.uploadCtx = this.uploadCvs.getContext('2d', { alpha: false });
    }
    if (this.uploadCvs) {
      for (const [idx, slot] of [[0, this.a], [1, this.b]] as const) {
        if (slot && !slot.ok) {
          gl.activeTexture(gl.TEXTURE0 + idx);
          gl.bindTexture(gl.TEXTURE_2D, slot.tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.uploadCvs);
        }
      }
    }
    const U = this.u;
    gl.useProgram(this.prog);
    gl.uniform4f(U.u_ra!, 0, 0, 1, 1);
    gl.uniform4f(U.u_rb!, 0, 0, 1, 1);
    gl.uniform2f(U.u_cssSize!, Math.max(1, larguraCss), Math.max(1, alturaCss));
    gl.uniform2f(U.u_center!, 0.5, 0.5);
    gl.uniform1f(U.u_progress!, 0.05);
    gl.uniform1f(U.u_fechar!, 0);
    gl.uniform1f(U.u_hasDest!, 1);
    gl.uniform4f(U.u_params!, L.celulaPx[tela], L.arrastoGlitchPx[tela], L.aberracaoPx[tela], L.fecharEstavelT);
    gl.uniform4f(U.u_janela!, L.janelaCobertura[0], L.janelaCobertura[1], 1, 1);
    gl.uniform3f(U.u_ink!, 0.043, 0.145, 0.251);
    gl.uniform3f(U.u_c1!, 0.42, 0.77, 1);
    gl.uniform3f(U.u_c2!, 1, 0.35, 0.12);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.uniform1f(U.u_progress!, 0.65);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** Esquece o que foi enviado (nova captura da origem): chamado ao voltar ao repouso. */
  limpar(): void {
    this.chave = '';
    for (const s of [this.a, this.b]) if (s) { s.ref = null; s.ok = false; s.video = false; }
  }

  /** Libera buffers/texturas GL e zera as superfícies auxiliares. */
  destruir(): void {
    this.cvs.removeEventListener('webglcontextlost', this.aoPerder);
    const gl = this.gl;
    if (gl && !gl.isContextLost()) {
      if (this.a) gl.deleteTexture(this.a.tex);
      if (this.b) gl.deleteTexture(this.b.tex);
      if (this.vbo) gl.deleteBuffer(this.vbo);
      if (this.prog) gl.deleteProgram(this.prog);
    }
    this.prog = null;
    this.vbo = null;
    this.a = null;
    this.b = null;
    this.perdido = true;
    this.aquecido = false;
    this.cvs.width = 0;
    this.cvs.height = 0;
    this.largura = 0;
    this.altura = 0;
    if (this.uploadCvs) {
      this.uploadCvs.width = 0;
      this.uploadCvs.height = 0;
      this.uploadCvs = null;
      this.uploadCtx = null;
    }
  }

  private redimensionar(tela: Tela, larguraCss: number, alturaCss: number): [number, number] {
    const esc = L.resolucao[tela];
    const w = Math.max(1, Math.round(larguraCss * esc));
    const h = Math.max(1, Math.round(alturaCss * esc));
    if (w !== this.largura || h !== this.altura) {
      this.cvs.width = this.largura = w;
      this.cvs.height = this.altura = h;
    }
    this.gl!.viewport(0, 0, w, h);
    return [w, h];
  }

  private montar(gl: WebGLRenderingContext): WebGLProgram {
    const compilar = (tipo: number, fonte: string): WebGLShader => {
      const s = gl.createShader(tipo)!;
      gl.shaderSource(s, fonte);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, compilar(gl.VERTEX_SHADER, VERTICE));
    gl.attachShader(p, compilar(gl.FRAGMENT_SHADER, FRAGMENTO));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link');
    return p;
  }

  private criarSlot(gl: WebGLRenderingContext, unidade: number): Slot {
    const tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unidade);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    return { tex, ref: null, video: false, ok: false };
  }

  /** Envia `fonte` à textura se `ref` mudou (reduzindo fontes muito grandes para MAX_UPLOAD_LADO uma vez só). */
  private subir(slot: Slot, unidade: number, fonte: Imagem, ref: object | string, ehVideo = false): boolean {
    const gl = this.gl!;
    if (slot.ok && slot.ref === ref && (slot.video || !ehVideo)) return true;
    const w = fonte instanceof HTMLVideoElement ? fonte.videoWidth : fonte.width;
    const h = fonte instanceof HTMLVideoElement ? fonte.videoHeight : fonte.height;
    if (!w || !h) return slot.ok && slot.ref === ref;
    let payload: TexImageSource = fonte as TexImageSource;
    const maior = Math.max(w, h);
    if (maior > MAX_UPLOAD_LADO) {
      const esc = MAX_UPLOAD_LADO / maior;
      const tw = Math.max(1, Math.round(w * esc));
      const th = Math.max(1, Math.round(h * esc));
      if (!this.uploadCvs) {
        this.uploadCvs = document.createElement('canvas');
        this.uploadCtx = this.uploadCvs.getContext('2d', { alpha: false });
      }
      if (this.uploadCvs && this.uploadCtx) {
        if (this.uploadCvs.width !== tw || this.uploadCvs.height !== th) {
          this.uploadCvs.width = tw;
          this.uploadCvs.height = th;
        }
        this.uploadCtx.drawImage(fonte, 0, 0, tw, th);
        payload = this.uploadCvs;
      }
    }
    try {
      gl.activeTexture(gl.TEXTURE0 + unidade);
      gl.bindTexture(gl.TEXTURE_2D, slot.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, payload);
    } catch {
      return false;
    }
    slot.ref = ref; slot.video = ehVideo; slot.ok = true;
    return true;
  }

  /**
   * Desenha a transição em `t` no canvas 2D principal. `loopSaida` é o quadro congelado do loop (saída); `fonteLoop`
   * é o vídeo/pôster do loop (chegada); `bmpFilme` é o quadro extremo do filme. Devolve false se faltar a origem.
   */
  desenhar(
    ctx: CanvasRenderingContext2D,
    canvasDestino: HTMLCanvasElement,
    loopSaida: HTMLCanvasElement | null,
    fonteLoop: Imagem | null,
    idLoop: LoopId,
    posicao: [number, number],
    progresso: number,
    sentido: Sentido,
    tela: Tela,
    chave: string,
    bmpFilme: Imagem | null,
    focoFilme: [number, number],
    larguraCss: number,
    alturaCss: number,
    estilo: EstiloLiquido,
  ): boolean {
    const gl = this.gl;
    if (!gl || !this.ativa) return false;
    const cw = canvasDestino.width, ch = canvasDestino.height;
    if (cw <= 0 || ch <= 0) return false;
    const saida = sentido === 'saida';
    const E = resolverEstilo(estilo);
    const abrir = E.forma === 'abrir';

    if (this.chave !== chave) {
      this.chave = chave;
      for (const s of [this.a!, this.b!]) { s.ref = null; s.ok = false; s.video = false; }
    }
    let t = limitar(progresso, 0, 1);

    // No modo 'fechar', a partir de fecharEstavelT (0,72) a tela é 100% cor de cobertura sólida (custo ~0 ms, RGB exato).
    if (!abrir && t >= L.fecharEstavelT) {
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = E.coberturaCss;
      ctx.fillRect(0, 0, cw, ch);
      return true;
    }

    // Origem. Saída: o loop congelado. Chegada: o último quadro do filme (sem ele, só a cor de cobertura).
    const ra = saida ? this.retanguloCss(this.raA, loopSaida, cw, ch, posicao) : this.retanguloCobrir(this.raA, bmpFilme, cw, ch, focoFilme);
    const origem = saida ? loopSaida : bmpFilme;
    if (!origem || !ra) {
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = E.coberturaCss;
      ctx.fillRect(0, 0, cw, ch);
      return false;
    }

    // Extremidade de entrada: quadro nativo 1:1 sem shader (pré-sobe a origem para diluir o custo da 1ª faixa).
    const ext = L.extremo;
    if (t <= ext) {
      if (saida) {
        cobrirCss(ctx, loopSaida!, cw, ch, posicao);
        if (!this.a!.ok) this.subir(this.a!, 0, loopSaida!, `${chave}:origem`);
      }
      return true;
    }

    // Destino ('abrir'): precisa ser validado ANTES do corte final em t >= 1 - ext para não piscar em rede lenta.
    let rb: Retangulo | null = null;
    let temDestino = false;
    if (abrir) {
      rb = saida ? this.retanguloCobrir(this.raB, bmpFilme, cw, ch, focoFilme)
        : (fonteLoop ? this.retanguloCss(this.raB, fonteLoop, cw, ch, posicao) : null);
      const destino = saida ? bmpFilme : fonteLoop;
      if (destino && rb) {
        const ehVideo = destino instanceof HTMLVideoElement;
        temDestino = this.subir(this.b!, 1, destino, saida ? destino : `${chave}:loop`, ehVideo);
      }
      if (temDestino && t >= 1 - ext) {
        if (!saida && fonteLoop && ehPronta(fonteLoop)) cobrirCss(ctx, fonteLoop, cw, ch, posicao);
        return true; // saída: o motor já pintou o quadro 0 do filme por `filmeVisivel`
      }
      if (!temDestino) t = Math.min(t, 0.5);
    }

    if (!this.subir(this.a!, 0, origem, saida ? `${chave}:origem` : origem)) return false;

    this.aquecido = true;
    this.redimensionar(tela, larguraCss, alturaCss);

    // Centro da andorinha do loop na tela.
    const rl = saida ? ra : (rb ?? this.retanguloCss(this.raL, fonteLoop, cw, ch, posicao) ?? ra);
    const centro = estilo.centro ?? L.centros[idLoop];
    const cx = limitar(rl[0] + centro[0] * rl[2], 0.06, 0.94);
    const cy = limitar(rl[1] + centro[1] * rl[3], 0.06, 0.94);

    const U = this.u;
    gl.useProgram(this.prog);
    enviarRecorte(gl, U.u_ra ?? null, ra);
    enviarRecorte(gl, U.u_rb ?? null, rb ?? ra);
    gl.uniform2f(U.u_cssSize!, Math.max(1, larguraCss), Math.max(1, alturaCss));
    gl.uniform2f(U.u_center!, cx, cy);
    gl.uniform1f(U.u_progress!, t);
    gl.uniform1f(U.u_fechar!, abrir ? 0 : 1);
    gl.uniform1f(U.u_hasDest!, temDestino ? 1 : 0);
    gl.uniform4f(U.u_params!, L.celulaPx[tela], L.arrastoGlitchPx[tela], L.aberracaoPx[tela], L.fecharEstavelT);
    gl.uniform4f(U.u_janela!, L.janelaCobertura[0], L.janelaCobertura[1], E.intensidade, E.laranja);
    gl.uniform3f(U.u_ink!, E.cobertura[0], E.cobertura[1], E.cobertura[2]);
    gl.uniform3f(U.u_c1!, E.anel1[0], E.anel1[1], E.anel1[2]);
    gl.uniform3f(U.u_c2!, E.anel2[0], E.anel2[1], E.anel2[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.cvs, 0, 0, cw, ch);
    return true;
  }

  /** Retângulo de cover (uv de tela) com a conta do CSS `object-position`: o loop. Sem imagem, assume 16:9. */
  private retanguloCss(r: Retangulo, img: Imagem | null, cw: number, ch: number, pos: [number, number]): Retangulo | null {
    const iw = img ? (img instanceof HTMLVideoElement ? img.videoWidth || img.width : img.width) : 1920;
    const ih = img ? (img instanceof HTMLVideoElement ? img.videoHeight || img.height : img.height) : 1080;
    if (!iw || !ih) return null;
    const e = Math.max(cw / iw, ch / ih);
    const dw = iw * e, dh = ih * e;
    r[0] = (cw - dw) * pos[0] / cw; r[1] = (ch - dh) * pos[1] / ch; r[2] = dw / cw; r[3] = dh / ch;
    return r;
  }

  /** Retângulo de cover do filme: a conta de `Pintor.cobrir` (foco centralizado e preso às bordas). */
  private retanguloCobrir(r: Retangulo, img: Imagem | null, cw: number, ch: number, foco: [number, number]): Retangulo | null {
    if (!img || !img.width || !img.height) return null;
    const e = Math.max(cw / img.width, ch / img.height);
    const dw = img.width * e, dh = img.height * e;
    r[0] = limitar(cw / 2 - foco[0] * dw, cw - dw, 0) / cw;
    r[1] = limitar(ch / 2 - foco[1] * dh, ch - dh, 0) / ch;
    r[2] = dw / cw; r[3] = dh / ch;
    return r;
  }
}

function ehPronta(f: Imagem): boolean {
  return f instanceof HTMLVideoElement ? f.videoWidth > 0 && f.readyState >= 2 : f.width > 0;
}

function cobrirCss(ctx: CanvasRenderingContext2D, img: Imagem, cw: number, ch: number, pos: [number, number]): void {
  const iw = img instanceof HTMLVideoElement ? img.videoWidth || img.width : img.width;
  const ih = img instanceof HTMLVideoElement ? img.videoHeight || img.height : img.height;
  const e = Math.max(cw / iw, ch / ih);
  const dw = iw * e, dh = ih * e;
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(img, (cw - dw) * pos[0], (ch - dh) * pos[1], dw, dh);
}

/** Cor 0..1 → string CSS. */
function css(c: Rgb): string {
  return `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
}

function limitar(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Envia o recorte de cover pré-invertido para o shader (`uv * r.zw + r.xy`) sem divisões por pixel na GPU. */
function enviarRecorte(gl: WebGLRenderingContext, loc: WebGLUniformLocation | null, r: Retangulo): void {
  const invW = 1 / Math.max(r[2], 1e-4);
  const invH = 1 / Math.max(r[3], 1e-4);
  gl.uniform4f(loc, -r[0] * invW, -r[1] * invH, invW, invH);
}
