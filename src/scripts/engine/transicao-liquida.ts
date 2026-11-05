// Transição LÍQUIDA (v12) entre o loop de vídeo e o filme do scroll, em WebGL 1, controlada só pelo scroll.
// Baseada no componente PageTransitionShader do Great UI (MIT, Saurabh Sharma, https://21st.dev), modo "ripple":
//   coverAmount = sin(pi * t);  wave = sin(dist * 28 - time * 8) * 0.04 * coverAmount;  anel em smoothstep em volta de
//   t;  isCovered = smoothstep(r - 0.15, r + 0.05, dist + wave) com r = t * 1.4, com a borda fluida (fbm) do modo "liquid".
// Só o conceito do shader foi reaproveitado; as cores da marca, as texturas reais (origem e destino), a aberração
// cromática por canal, as duas formas (abrir / fechar) e o controle pelo scroll são da ROV.
//
// Contrato (o mesmo papel do `Desintegrador`): o progresso `t` (0..1) vem só do scroll e `u_time` deriva dele. Não há
// requestAnimationFrame nem relógio aqui: desenha quando o motor pede, não repinta parado e é exatamente reversível.
//
// FORMA 'abrir' (a transição normal; as cores vêm do estilo pedido):
//   0 → 0,44     a cobertura nasce no centro (a andorinha) e engole a ORIGEM, que ondula e separa as cores;
//   0,44 → 0,56  tela inteira na cor de cobertura;
//   0,56 → 1     o mesmo anel, de novo a partir do centro, revela o DESTINO; a onda morre até t = 1.
// FORMA 'fechar': a frente vem das bordas para o centro e a cobertura fecha sobre a ORIGEM; em t = 1 a tela é 100% a
//   cor de cobertura (não há destino: o que vem depois é assunto de quem pediu a transição).
// Origem e destino são texturas com a mesma conta de "cover" do pintor (loop = CSS object-position; filme = foco),
// então as pontas casam pixel a pixel com o que o motor pinta antes e depois da faixa.
import { motion, type EstiloLiquido, type LoopId } from '../../config/motion';
import { estiloForcado } from './debug';
import type { Theme } from './types';

type Imagem = CanvasImageSource & { width: number; height: number };
type Tela = 'desktop' | 'mobile';
type Sentido = 'saida' | 'chegada';
type Retangulo = [number, number, number, number];
type Rgb = [number, number, number];

const L = motion.transitions.liquida;

// ---------- estilo por faixa ----------

interface Resolvido {
  forma: 'abrir' | 'fechar';
  cobertura: Rgb;
  anel1: Rgb;
  anel2: Rgb;
  intensidade: number;
  /** Parte do anel que vira a 2ª cor (0–1). */
  laranja: number;
  /** Cobertura escura: o texto vira claro-sobre-escuro no meio da faixa. */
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
  return estilo.forma === 'abrir' && t >= 1 - L.extremo; // na saída 'fechar' o filme nem aparece
}

/**
 * Tema do texto que a cobertura impõe neste t, ou null (vale o do trecho). Cobertura escura ('abrir'): claro-sobre-escuro
 * na janela `janelaTema`. Cobertura clara: escuro-sobre-claro na janela ('abrir') ou a partir de t = 0,25 ('fechar': a
 * frente vem das bordas, onde ficam o header e a navegação, e a tela termina inteira na cor).
 */
export function temaDaFaixaLiquida(t: number, estilo: EstiloLiquido): Theme | null {
  const escura = resolver(estilo).escura;
  if (estilo.forma === 'fechar') return !escura && t >= 0.25 ? 'dark-on-light' : null;
  if (t < L.janelaTema[0] || t > L.janelaTema[1]) return null;
  return escura ? 'light-on-dark' : 'dark-on-light';
}

function resolver(e: EstiloLiquido): Resolvido {
  let r = resolvidos.get(e);
  if (r) return r;
  const cobertura = cor(e.cobertura);
  r = {
    forma: e.forma,
    cobertura,
    anel1: cor(e.anel[0]),
    anel2: cor(e.anel[1]),
    intensidade: e.intensidadeAnel ?? 1,
    laranja: e.laranja ?? 1,
    escura: 0.2126 * cobertura[0] + 0.7152 * cobertura[1] + 0.0722 * cobertura[2] < 0.5,
  };
  resolvidos.set(e, r);
  return r;
}

/** '#rgb' / '#rrggbb' ou o nome de um token do tokens.css ('--ink'); roda uma vez por cor e estilo. */
function cor(texto: string): Rgb {
  let v = texto.trim();
  if (v.startsWith('--')) v = getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
  if (!m) return [0.043, 0.145, 0.251]; // --ink, se o token não existir
  let h = m[1]!;
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
}

// ---------- shader ----------

const VERTICE = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  // v_uv em 0..1 com y para BAIXO (mesma orientação das texturas sem flip e dos retângulos de cover).
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAGMENTO = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_uv;
uniform sampler2D u_a;      // origem
uniform sampler2D u_b;      // destino (só na forma 'abrir')
uniform vec4 u_ra;          // cover da origem em uv de tela: x, y, largura, altura
uniform vec4 u_rb;
uniform float u_progress;   // t da faixa (scroll)
uniform float u_time;       // derivado de t
uniform float u_aspect;
uniform float u_aberration;
uniform vec2 u_center;      // a andorinha, em uv de tela
uniform float u_maxR;       // distância (no espaço com aspecto) até o canto mais longe
uniform float u_fechar;     // 0 = abrir, 1 = fechar
uniform float u_glow;       // intensidade do anel
uniform float u_laranja;    // parte do anel que vira a 2ª cor
uniform vec3 u_ink;         // cor de cobertura
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec4 u_par;         // x: amplitude da onda, y: frequência, z: velocidade, w: borda fluida
uniform vec4 u_fase;        // x,y: janela da cobertura total; z: largura macia

const float PI = 3.14159265;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) { v += a * vnoise(p); p = p * 2.03 + 7.1; a *= 0.5; }
  return v;
}

vec3 amostra(sampler2D tex, vec4 r, vec2 uv) {
  return texture2D(tex, clamp((uv - r.xy) / r.zw, 0.0, 1.0)).rgb;
}
// Aberração cromática real: R e B vêm de posições opostas, G da posição da onda.
vec3 amostraCromatica(sampler2D tex, vec4 r, vec2 uv, vec2 desl) {
  return vec3(amostra(tex, r, uv + desl).r, amostra(tex, r, uv).g, amostra(tex, r, uv - desl).b);
}

void main() {
  float t = u_progress;
  vec2 asp = vec2(u_aspect, 1.0);
  vec2 aUv = (v_uv - 0.5) * asp + 0.5;
  vec2 aC = (u_center - 0.5) * asp + 0.5;
  vec2 d = aUv - aC;
  float dist = length(d);
  vec2 dir = d / max(dist, 1e-4);

  // Onda do original (sin(dist*28 - u_time*8) * 0.04 * cover); o "ease" a zera suavemente nas pontas (sem salto).
  float ease = u_fechar > 0.5 ? smoothstep(0.0, 0.1, t) : smoothstep(0.0, 0.1, min(t, 1.0 - t));
  float cover = sin(t * PI) * ease;
  float wave = sin(dist * u_par.y - u_time * u_par.z) * u_par.x * cover;

  // Deslocamento radial da imagem + separação de canais (proporcionais à cobertura).
  vec2 off = dir / asp * wave;
  vec2 ab = dir / asp * (0.0035 * cover + wave * 0.35) * u_aberration;

  // Cor do anel: azul de um lado, laranja do outro, girando com t (o waveGlow do original). sin(ângulo + fase) sem
  // atan (caro em GPU fraca): sin(a + p) = dir.y cos(p) + dir.x sin(p).
  float fasePar = dist * 6.0 - u_time * 0.8;
  vec3 col;

  if (u_fechar > 0.5) {
    // FECHAR: a frente vem de fora para o centro; fora dela é cobertura, dentro dela é a origem ondulando.
    float f = mix(u_maxR + 0.1, -0.15, t);
    float flu = 0.0;
    if (abs(dist - f) < 0.45) flu = (fbm(aUv * 5.0 + vec2(0.0, u_time * 0.35)) - 0.5) * u_par.w * cover;
    float dd = dist + wave * 1.5 + flu;
    float m = smoothstep(f - 0.04, f + 0.12, dd);
    col = m < 0.999 ? amostraCromatica(u_a, u_ra, v_uv + off, ab) : vec3(0.0);
    float atras = exp(-max(dd - f, 0.0) * 5.0);
    vec3 tinta = mix(u_ink, u_c1, 0.22 * atras * u_glow);
    col = mix(col, tinta, m);
    float nucleo = (smoothstep(f - 0.035, f, dd) - smoothstep(f, f + 0.07, dd)) * cover;
    float halo = (smoothstep(f - 0.06, f, dd) - smoothstep(f, f + 0.3, dd)) * cover;
    if (halo > 0.002) {
      vec3 brilho = mix(u_c1, u_c2, (0.5 + 0.5 * (dir.y * cos(fasePar) + dir.x * sin(fasePar))) * u_laranja);
      col = mix(col, brilho, clamp(halo * 0.2 * u_glow, 0.0, 1.0));
      col = mix(col, brilho, clamp(nucleo * 0.92 * u_glow, 0.0, 1.0));
    }
  } else {
    // ABRIR: duas frentes que partem do centro: a da cobertura (0 → janela[0]) e a do destino (janela[1] → 1).
    float p1 = clamp(t / u_fase.x, 0.0, 1.0);
    float p2 = clamp((t - u_fase.y) / (1.0 - u_fase.y), 0.0, 1.0);
    float S = u_fase.z;
    float f1 = mix(-S, u_maxR + S, p1);
    float f2 = mix(-S, u_maxR + S, p2);
    // Borda fluida (modo "liquid"): ruído de 3 oitavas só perto de cada frente.
    float flu = 0.0;
    if (min(abs(dist - f1), abs(dist - f2)) < 0.45) {
      flu = (fbm(aUv * 5.0 + vec2(0.0, u_time * 0.35)) - 0.5) * u_par.w * cover;
    }
    float dd = dist + wave * 1.5 + flu;

    // Máscaras: cobertura sobre a origem (fase 1) e destino sobre a cobertura (fase 2).
    float entra = smoothstep(0.0, 0.12, t);   // nada de cobertura antes de t ≈ 0 (sem salto na ponta)
    float m1 = (1.0 - smoothstep(f1 - 0.12, f1 + 0.04, dd)) * entra;
    float m2 = 1.0 - smoothstep(f2 - 0.12, f2 + 0.04, dd);

    col = m1 < 0.999 ? amostraCromatica(u_a, u_ra, v_uv + off, ab) : vec3(0.0);
    // Cobertura com um brilho do azul da marca logo atrás da frente.
    float fase = smoothstep(u_fase.x, u_fase.y, t);
    float atras1 = exp(-max(f1 - dd, 0.0) * 5.0);
    float atras2 = exp(-max(dd - f2, 0.0) * 5.0);
    vec3 tinta = mix(u_ink, u_c1, 0.22 * u_glow * (atras1 * (1.0 - fase) + atras2 * fase));
    col = mix(col, tinta, m1);
    if (m2 > 0.001) col = mix(col, amostraCromatica(u_b, u_rb, v_uv + off, ab), m2);

    // Anéis (um por frente): núcleo fino e halo largo.
    float c1r = smoothstep(f1 - 0.07, f1, dd) - smoothstep(f1, f1 + 0.035, dd);
    float c2r = smoothstep(f2 - 0.07, f2, dd) - smoothstep(f2, f2 + 0.035, dd);
    float h1r = smoothstep(f1 - 0.3, f1, dd) - smoothstep(f1, f1 + 0.06, dd);
    float h2r = smoothstep(f2 - 0.18, f2, dd) - smoothstep(f2, f2 + 0.06, dd);
    float nucleo = max(c1r * entra, c2r) * cover;
    float halo = max(h1r * entra, h2r) * cover;
    if (halo > 0.002) {
      vec3 brilho = mix(u_c1, u_c2, (0.5 + 0.5 * (dir.y * cos(fasePar) + dir.x * sin(fasePar))) * u_laranja);
      col = mix(col, brilho, clamp(halo * 0.2 * u_glow, 0.0, 1.0));
      col = mix(col, brilho, clamp(nucleo * 0.92 * u_glow, 0.0, 1.0));
    }
  }

  gl_FragColor = vec4(col, 1.0);
}`;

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
  private readonly u: Record<string, WebGLUniformLocation | null> = {};
  private readonly a: Slot | null;
  private readonly b: Slot | null;
  private perdido = false;
  private largura = 0;
  private altura = 0;
  private chave = '';
  /** Resolução adaptativa: parte de `resolucao[tela]` e só desce (×0,85) se o desenho passar do orçamento. Em GPU de
   *  verdade o custo de CPU é de submissão (< 1 ms) e nunca desce; em GL por software (headless, máquina sem GPU) desce. */
  private escala = 0;
  private emaMs = 0;
  // Reaproveitados entre quadros (sem alocação por desenho).
  private readonly raA: Retangulo = [0, 0, 1, 1];
  private readonly raB: Retangulo = [0, 0, 1, 1];
  private readonly raL: Retangulo = [0, 0, 1, 1];

  constructor() {
    const gl = this.cvs.getContext('webgl', {
      alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false,
      preserveDrawingBuffer: false, powerPreference: 'high-performance',
    });
    this.gl = gl;
    this.a = this.b = null;
    if (!gl) return;
    this.cvs.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.perdido = true; });
    try {
      this.prog = this.montar(gl);
      for (const n of ['u_a', 'u_b', 'u_ra', 'u_rb', 'u_progress', 'u_time', 'u_aspect', 'u_aberration', 'u_center',
        'u_maxR', 'u_fechar', 'u_glow', 'u_laranja', 'u_ink', 'u_c1', 'u_c2', 'u_par', 'u_fase']) this.u[n] = gl.getUniformLocation(this.prog, n);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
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
      this.perdido = true; // shader não compilou: o pintor cai no Desintegrador
    }
  }

  /** Há WebGL utilizável (contexto criado, shader compilado e contexto não perdido). */
  get ativa(): boolean {
    return this.gl !== null && this.prog !== null && !this.perdido && !this.gl.isContextLost();
  }

  /** Esquece o que foi enviado (nova captura da origem): chamado ao voltar ao repouso. */
  limpar(): void {
    this.chave = '';
    for (const s of [this.a, this.b]) if (s) { s.ref = null; s.ok = false; s.video = false; }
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
    return { tex, ref: null, video: false, ok: false };
  }

  /** Envia `fonte` à textura se `ref` mudou (ou se o loop passou de pôster para vídeo). */
  private subir(slot: Slot, unidade: number, fonte: Imagem, ref: object | string, ehVideo = false): boolean {
    const gl = this.gl!;
    if (slot.ok && slot.ref === ref && (slot.video || !ehVideo)) return true;
    const w = fonte instanceof HTMLVideoElement ? fonte.videoWidth : fonte.width;
    const h = fonte instanceof HTMLVideoElement ? fonte.videoHeight : fonte.height;
    if (!w || !h) return slot.ok && slot.ref === ref;
    try {
      gl.activeTexture(gl.TEXTURE0 + unidade);
      gl.bindTexture(gl.TEXTURE_2D, slot.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte as TexImageSource);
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
    const gl = this.gl!;
    const cw = canvasDestino.width, ch = canvasDestino.height;
    if (cw <= 0 || ch <= 0) return false;
    const saida = sentido === 'saida';
    const E = resolver(estilo);
    const abrir = E.forma === 'abrir';
    if (this.chave !== chave) {
      this.chave = chave;
      for (const s of [this.a!, this.b!]) { s.ref = null; s.ok = false; s.video = false; }
    }
    let t = limitar(progresso, 0, 1);

    // Origem. Saída: o loop congelado. Chegada: o último quadro do filme (sem ele, só a cor de cobertura).
    const ra = saida ? this.retanguloCss(this.raA, loopSaida, cw, ch, posicao) : this.retanguloCobrir(this.raA, bmpFilme, cw, ch, focoFilme);
    const origem = saida ? loopSaida : bmpFilme;
    if (!origem || !ra) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = css(E.cobertura);
      ctx.fillRect(0, 0, cw, ch);
      return false;
    }
    // As pontas pertencem ao motor/ao repouso: o quadro nítido, sem passar pelo buffer reduzido.
    const ext = L.extremo;
    if (t <= ext) {
      if (saida) cobrirCss(ctx, loopSaida!, cw, ch, posicao);
      return true; // chegada: o motor já pintou o último quadro do filme
    }
    if (abrir && t >= 1 - ext) {
      if (!saida && fonteLoop && ehPronta(fonteLoop)) cobrirCss(ctx, fonteLoop, cw, ch, posicao);
      return true; // saída: o motor pinta o quadro 0 do filme
    }

    // Destino ('abrir'): só precisa existir a partir da metade; sem ele a cobertura segura em t = 0,5.
    let rb: Retangulo | null = null;
    if (abrir) {
      rb = saida ? this.retanguloCobrir(this.raB, bmpFilme, cw, ch, focoFilme)
        : (fonteLoop ? this.retanguloCss(this.raB, fonteLoop, cw, ch, posicao) : null);
      const destino = saida ? bmpFilme : fonteLoop;
      let temDestino = false;
      if (destino && rb) {
        const ehVideo = destino instanceof HTMLVideoElement;
        temDestino = this.subir(this.b!, 1, destino, saida ? destino : `${chave}:loop`, ehVideo);
      }
      if (!temDestino) t = Math.min(t, 0.5);
    }
    if (!this.subir(this.a!, 0, origem, saida ? `${chave}:origem` : origem)) return false;

    // Superfície do GL (CSS × resolução do efeito); só redimensiona quando muda.
    if (this.escala === 0) this.escala = L.resolucao[tela];
    const esc = this.escala;
    const inicio = performance.now();
    const w = Math.max(1, Math.round(larguraCss * esc)), h = Math.max(1, Math.round(alturaCss * esc));
    if (w !== this.largura || h !== this.altura) {
      this.cvs.width = this.largura = w;
      this.cvs.height = this.altura = h;
    }
    gl.viewport(0, 0, w, h);

    // Centro do anel: a andorinha do loop (fração da imagem do loop) na tela, pela mesma conta de cover do loop.
    const rl = saida ? ra : (rb ?? this.retanguloCss(this.raL, fonteLoop, cw, ch, posicao) ?? ra);
    const centro = estilo.centro ?? L.centros[idLoop];
    const cx = limitar(rl[0] + centro[0] * rl[2], 0.06, 0.94);
    const cy = limitar(rl[1] + centro[1] * rl[3], 0.06, 0.94);
    const asp = cw / ch;
    const px = (cx - 0.5) * asp + 0.5, py = cy;
    // Cantos no espaço com aspecto: x em [0.5-asp/2, 0.5+asp/2], y em [0,1].
    const xMin = 0.5 - asp / 2, xMax = 0.5 + asp / 2;
    const maxR = Math.hypot(Math.max(px - xMin, xMax - px), Math.max(py, 1 - py));

    const U = this.u;
    gl.useProgram(this.prog);
    gl.uniform4f(U.u_ra!, ra[0], ra[1], ra[2], ra[3]);
    const r2 = rb ?? ra;
    gl.uniform4f(U.u_rb!, r2[0], r2[1], r2[2], r2[3]);
    gl.uniform1f(U.u_progress!, t);
    gl.uniform1f(U.u_time!, t * L.tempoPorT);
    gl.uniform1f(U.u_aspect!, asp);
    gl.uniform1f(U.u_aberration!, L.aberracao);
    gl.uniform2f(U.u_center!, cx, cy);
    gl.uniform1f(U.u_maxR!, maxR);
    gl.uniform1f(U.u_fechar!, abrir ? 0 : 1);
    gl.uniform1f(U.u_glow!, E.intensidade);
    gl.uniform1f(U.u_laranja!, E.laranja);
    gl.uniform3f(U.u_ink!, E.cobertura[0], E.cobertura[1], E.cobertura[2]);
    gl.uniform3f(U.u_c1!, E.anel1[0], E.anel1[1], E.anel1[2]);
    gl.uniform3f(U.u_c2!, E.anel2[0], E.anel2[1], E.anel2[2]);
    gl.uniform4f(U.u_par!, L.onda.amplitude, L.onda.frequencia, L.onda.velocidade, L.bordaFluida);
    gl.uniform4f(U.u_fase!, L.janelaCobertura[0], L.janelaCobertura[1], L.larguraMacia, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // O drawImage logo após o draw dispensa preserveDrawingBuffer.
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.cvs, 0, 0, cw, ch);
    // Orçamento: média móvel do tempo de CPU deste desenho (inclui o drawImage, que espera o GL em máquina sem GPU).
    this.emaMs = this.emaMs === 0 ? performance.now() - inicio : this.emaMs * 0.8 + (performance.now() - inicio) * 0.2;
    if (this.emaMs > L.orcamentoMs && this.escala > L.resolucaoMin) {
      this.escala = Math.max(L.resolucaoMin, this.escala * 0.85);
      this.emaMs = 0;
    }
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

/** Cor 0..1 → string CSS (só no caminho raro em que falta a origem). */
function css(c: Rgb): string {
  return `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
}

function limitar(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}
