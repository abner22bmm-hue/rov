// Porta da viagem 3D (/teste-3d/viagem/): o arco da marca como peça da cena compartilhada.
// Mesmas faixas, presilhas, fios, folha, degrau e luz âmbar da porta aprovada (src/scripts/porta3d.js),
// sem renderer, câmera nem corredor, montada numa fachada branca (parede e chão claro de fora); atrás do vão
// fica a sala escura, onde a luz âmbar derrama. O ambiente (renderer, câmera, sala, luz principal) é de quem
// monta a viagem.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { MUNDO, QUALIDADE, local } from './roteiro.js';

// ponytail: medidas e construtores copiados de src/scripts/porta3d.js (a /teste-3d/ guarda a cópia dela
// até ser aposentada); mudar o desenho da porta é mudar os dois arquivos.

// Paleta da marca (src/styles/global.css).
const AMBAR = '#d9952b';
const AMBAR_ESCURO = '#8f5a12';

// Medidas em metros. As três faixas são concêntricas (arcos com centro em y = 2,65), separadas por uma
// fresta escura e escalonadas em profundidade: a interna fica à frente.
const CENTRO = 2.65;
const FRESTA = 0.1;
const FAIXAS = (() => {
  const base = [
    { b: 0.3, z0: -0.85, z1: -0.35, alturaPresilha: 0.38, larguraTopo: 0.34 },
    { b: 0.28, z0: -0.5, z1: -0.05, alturaPresilha: 0.32, larguraTopo: 0.28 },
    { W: 1.86, b: 0.3, z0: -0.15, z1: 0.25, alturaPresilha: 0.27, larguraTopo: 0.22 },
  ];
  for (let i = 1; i >= 0; i--) base[i].W = base[i + 1].W + 2 * FRESTA + 2 * base[i].b;
  return base.map((f, i) => ({
    ...f,
    H: CENTRO + f.W / 2,
    w: f.W - 2 * f.b,
    h: CENTRO + (f.W - 2 * f.b) / 2,
    zc: (f.z0 + f.z1) / 2,
    d: f.z1 - f.z0,
    yPresilha: CENTRO - 0.05 - i * 0.34,
  }));
})();
const VAO = FAIXAS[2].w; // 1,26 de largura
const VAO_TOPO = FAIXAS[2].h; // 3,28
const DEGRAU = 0.14; // topo do degrau da soleira
const FOLGA = 0.02; // fresta em volta da folha fechada (o filete de luz)
const FOLHA_Z = FAIXAS[2].z0; // a folha encosta no fundo da faixa interna
const FOLHA_ESP = 0.04;
const FOLHA_ABERTA = 1.45; // rad (83°)
const FIM_DEGRAU = FOLHA_Z - 0.01; // o degrau acaba logo atrás da folha (era a boca do corredor)
// Véu de luz logo atrás da faixa de fora, onde terminavam os raios que entravam pela fresta e pela frincha
// da folha e viam o corredor aceso: de fora, com a porta fechada, ele acende os mesmos filetes.
const VEU_Z = FAIXAS[0].z0 - 0.05;
const VEU_LARG = 1.84; // a largura do fundo do antigo corredor: cabe atrás do contorno da faixa interna
const VEU_TOPO = 3.58;
const ABRE = [0.1, 0.6]; // trecho de t em que a folha gira e a luz cresce

/** Arco cheio (topo semicircular, laterais retas) com base em y0, largura w e topo em yTopo; dx desloca no eixo x. */
function arco(w, y0, yTopo, dx = 0) {
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(dx - r, y0);
  s.lineTo(dx + r, y0);
  s.lineTo(dx + r, yTopo - r);
  s.absarc(dx, yTopo - r, r, 0, Math.PI, false);
  s.lineTo(dx - r, y0);
  return s;
}

/** Faixa em arco entre o contorno externo (largura W) e o vão interno (largura w), base aberta em y = 0. */
function faixa(W, w) {
  const R = W / 2;
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(-R, 0);
  s.lineTo(-r, 0);
  s.lineTo(-r, CENTRO);
  s.absarc(0, CENTRO, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.lineTo(R, 0);
  s.lineTo(R, CENTRO);
  s.absarc(0, CENTRO, R, 0, Math.PI, false);
  s.lineTo(-R, 0);
  return s;
}

/** Extrusão centrada em z = 0 com profundidade total exata; o chanfro arredonda as quinas sem engordar a peça. */
function extrudar(shape, profundidade, chanfro, segmentos = 32) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: profundidade - 2 * chanfro,
    bevelEnabled: true,
    bevelThickness: chanfro,
    bevelSize: chanfro,
    bevelOffset: -chanfro,
    bevelSegments: 2,
    curveSegments: segmentos,
  });
  g.translate(0, 0, chanfro - profundidade / 2);
  return g;
}

/** Textura desenhada em canvas (degradês; nada vem da rede). */
function textura(largura, altura, pintar) {
  const c = document.createElement('canvas');
  c.width = largura;
  c.height = altura;
  pintar(c.getContext('2d'), largura, altura);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function radial(ctx, x, y, r, paradas) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [o, cor] of paradas) g.addColorStop(o, cor);
  return g;
}

/** Gerador pseudoaleatório com semente: a cena sai igual em toda visita. */
function sorteio(semente) {
  let s = semente;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

/** Pinta a geometria inteira com um tom (fator de cinza) para fundir peças de metal num único draw call. */
function tom(g, k) {
  const rgb = Array.isArray(k) ? k : [k, k, k];
  const cores = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < cores.length; i += 3) cores.set(rgb, i);
  g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  return g;
}

/** Presilhas, parafusos e dobradiças de metal: tudo numa geometria só. Devolve os pontos de amarração dos fios. */
function ferragens() {
  const pecas = [];
  const amarras = [];
  const caixa = (lx, ly, lz, x, y, z, tomMetal = 1) => pecas.push(tom(new RoundedBoxGeometry(lx, ly, lz, 2, 0.014).translate(x, y, z), tomMetal));
  const parafuso = (x, y, z) => pecas.push(tom(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 6).rotateX(Math.PI / 2).translate(x, y, z + 0.012), 0.5));
  const pino = (r, comp, x, y, z, eixo) => {
    const g = new THREE.CylinderGeometry(r, r, comp, 14);
    if (eixo === 'x') g.rotateZ(Math.PI / 2);
    pecas.push(tom(g.translate(x, y, z), 0.82));
  };

  FAIXAS.forEach((f, i) => {
    const frente = f.z1 + 0.025;
    const lz = f.d + 0.05;
    for (const lado of [-1, 1]) {
      const xi = lado * (f.w / 2 + 0.002);
      const xe = lado * (f.W / 2 + 0.03);
      const cx = (xi + xe) / 2;
      const y = f.yPresilha;
      caixa(Math.abs(xe - xi), f.alturaPresilha, lz, cx, y, f.zc);
      parafuso(cx - 0.075, y, frente);
      parafuso(cx + 0.075, y, frente);
      if (i === 0) pino(0.045, f.alturaPresilha * 0.85, xe + lado * 0.035, y, frente - 0.09);
      amarras.push(new THREE.Vector3(cx, y + f.alturaPresilha / 2, frente));
    }
    if (i === 2) return;
    const yb = f.h + 0.002;
    const yt = f.H + 0.03;
    const yc = (yb + yt) / 2;
    caixa(f.larguraTopo, yt - yb, lz, 0, yc, f.zc, [0.38, 0.18, 0.055]);
    parafuso(-f.larguraTopo / 4, yc + 0.06, frente);
    parafuso(f.larguraTopo / 4, yc - 0.06, frente);
    pino(0.034, yt - yb + 0.1, -f.larguraTopo / 2 - 0.03, yc, frente - 0.05);
    pino(0.034, yt - yb + 0.1, f.larguraTopo / 2 + 0.03, yc, frente - 0.05);
    amarras.push(new THREE.Vector3(0, yt, f.zc));
  });

  const f = FAIXAS[0];
  for (const lado of [-1, 1]) {
    const xi = lado * (f.w / 2 + 0.002);
    const xe = lado * (f.W / 2 + 0.04);
    const cx = (xi + xe) / 2;
    caixa(Math.abs(xe - xi), 0.24, f.d + 0.08, cx, 0.12, f.zc);
    parafuso(cx - 0.07, 0.13, f.z1 + 0.04);
    parafuso(cx + 0.07, 0.13, f.z1 + 0.04);
    pino(0.05, 0.14, xe + lado * 0.07, 0.12, f.zc + 0.1, 'x');
    amarras.push(new THREE.Vector3(cx, 0.24, f.z1 + 0.04));
  }
  return { geometria: mergeGeometries(pecas.map((g) => (g.index ? g.toNonIndexed() : g))), amarras };
}

/** Rede de fios âmbar: nós em volta do contorno externo (perto e longe, alternados) mais os pontos de amarração. */
function redeDeFios(amarras) {
  const aleatorio = sorteio(11);
  const nos = [];
  const R = FAIXAS[0].W / 2;
  const lado = CENTRO - 0.25;
  const total = 2 * lado + Math.PI * R;
  const N = 18;
  for (let i = 0; i < N; i++) {
    const t = ((i + 0.5 + (aleatorio() - 0.5) * 0.6) / N) * total;
    let x, y, nx, ny;
    if (t < lado) [x, y, nx, ny] = [-R, 0.25 + t, -1, 0];
    else if (t < lado + Math.PI * R) {
      const a = Math.PI - (t - lado) / R;
      [nx, ny] = [Math.cos(a), Math.sin(a)];
      [x, y] = [R * nx, CENTRO + R * ny];
    } else [x, y, nx, ny] = [R, 0.25 + (total - t), 1, 0];
    const afasta = i % 2 ? 0.08 + aleatorio() * 0.12 : 0.26 + aleatorio() * 0.2;
    nos.push(new THREE.Vector3(x + nx * afasta, y + ny * afasta, -0.95 + aleatorio() * 1.35));
  }
  const pontos = [...nos, ...amarras];
  const pares = new Set();
  const segmentos = [];
  pontos.forEach((a, i) => {
    pontos
      .map((b, j) => ({ j, d: a.distanceTo(b) }))
      .filter((v) => v.j !== i && v.d < 1.35)
      .sort((u, v) => u.d - v.d)
      .slice(0, 3)
      .forEach(({ j }) => {
        const chave = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (pares.has(chave)) return;
        pares.add(chave);
        const b = pontos[j];
        segmentos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      });
  });
  return { nos, amarras, segmentos };
}

// Véu de luz atrás do vão: brilho aditivo que, com a folha fechada, só aparece pelas frestas (os filetes de luz)
// e, aberta, enche o vão de âmbar mais forte embaixo, sem esconder a sala. Some de perto pela profundidade no
// shader: a câmera atravessa o plano sem corte visível.
const VEU_VERTICE = /* glsl */ `
varying vec2 vLocal;
varying float vProfundidade;
void main() {
  vLocal = position.xy;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vProfundidade = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const VEU_FRAGMENTO = /* glsl */ `
uniform vec3 cor;
uniform float abertura;
uniform vec2 perto;
varying vec2 vLocal;
varying float vProfundidade;
void main() {
  float fechado = mix(0.7, 1.0, smoothstep(0.0, 0.7, vLocal.y));
  float aberto = (0.05 + 0.45 * (1.0 - smoothstep(0.0, 2.4, vLocal.y))) * (1.0 - 0.45 * smoothstep(0.25, 0.9, abs(vLocal.x)));
  float k = mix(fechado, aberto, abertura) * smoothstep(perto.x, perto.y, vProfundidade);
  gl_FragColor = vec4(cor * k, 1.0);
  #include <colorspace_fragment>
}`;

// Fachada branca: parede de 40 m x 16 m no plano das costas da faixa de fora e chão claro até 16 m à frente.
// A parede entra 3 cm por baixo da faixa de fora (sem fresta entre as duas).
const MEIA_FACHADA = 20;
const ALTURA_FACHADA = 16;
const CHAO_FRENTE = 16;
const R_FACHADA = FAIXAS[0].W / 2 - 0.03;
const FIM_BASE = -0.555; // costas da base de grafite (a base tem 1,35 m centrados em z = 0,12)

/** Parede com o vão em arco aberto até o chão (um contorno só, sem furo encostado na borda). */
function contornoDaParede() {
  const s = new THREE.Shape();
  s.moveTo(-MEIA_FACHADA, 0);
  s.lineTo(-R_FACHADA, 0);
  s.lineTo(-R_FACHADA, CENTRO);
  s.absarc(0, CENTRO, R_FACHADA, Math.PI, 0, true);
  s.lineTo(R_FACHADA, 0);
  s.lineTo(MEIA_FACHADA, 0);
  s.lineTo(MEIA_FACHADA, ALTURA_FACHADA);
  s.lineTo(-MEIA_FACHADA, ALTURA_FACHADA);
  s.lineTo(-MEIA_FACHADA, 0);
  return s;
}

// Coordenadas no referencial da porta: parede em (x, y), chão em (x, z).
const FACHADA_VERTICE = /* glsl */ `
varying vec3 vLocal;
void main() {
  vLocal = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
// Comum: linha com filtro de caixa (nítida de perto, some sem serrilhar de longe), contorno externo da porta
// (distância com sinal) e um número fixo por placa (variação de tom entre placas, igual em toda visita).
const FACHADA_COMUM = /* glsl */ `
uniform float abertura;
varying vec3 vLocal;
const vec3 AMBAR = vec3(0.693, 0.296, 0.024);
float linha(float d, float w) {
  float f = max(fwidth(d), 1e-5);
  return max(0.0, min(d + 0.5 * f, w) - max(d - 0.5 * f, -w)) / f;
}
float portal(vec2 p) {
  vec2 q = vec2(abs(p.x), p.y - ${CENTRO.toFixed(3)});
  return q.y > 0.0 ? length(q) - ${(FAIXAS[0].W / 2).toFixed(3)} : q.x - ${(FAIXAS[0].W / 2).toFixed(3)};
}
float tom(vec2 celula) { return fract(sin(dot(celula, vec2(12.9898, 78.233))) * 43758.5453); }`;
const PAREDE_FRAGMENTO = /* glsl */ `
${FACHADA_COMUM}
void main() {
  float x = vLocal.x, y = vLocal.y, ax = abs(x);
  // Luz de cima e da esquerda: clareia no meio, cai devagar para o alto e para os lados.
  float luz = 1.0 - 0.10 * smoothstep(3.5, 13.0, y);
  luz *= 1.0 - 0.07 * smoothstep(3.0, 18.0, abs(x + 2.0));
  // Placas de 2,4 m x 2,7 m; em volta do vão, um painel inteiro de 4,8 m até 5,4 m de altura.
  float juntaV = linha(ax - 2.4 * floor(ax / 2.4 + 0.5), 0.0035) * step(1.8, ax);
  float juntaH = linha(y - 2.7 * floor(y / 2.7 + 0.5), 0.0035) * step(1.35, y) * max(step(2.4, ax), step(4.9, y));
  bool centro = ax < 2.4 && y < 5.4;
  vec2 placa = centro ? vec2(0.0, -1.0) : vec2(sign(x) * ceil((ax - 2.4) / 2.4 + 0.001), floor(y / 2.7));
  luz *= 1.0 + 0.016 * (tom(placa) - 0.5);
  luz *= 1.0 - 0.42 * max(juntaV, juntaH);
  // Rodapé recuado: faixa de 10 cm um pouco mais escura e a fresta de sombra logo acima.
  luz *= 1.0 - 0.10 * (1.0 - smoothstep(0.097, 0.103, y));
  luz *= 1.0 - 0.6 * linha(y - 0.11, 0.008);
  luz *= 1.0 - 0.20 * exp(-y / 0.3);
  // Pórtico: sombra de contato junto do contorno e a sombra macia dele, deslocada para a direita e para baixo.
  luz *= 1.0 - 0.30 * (1.0 - smoothstep(0.0, 0.35, portal(vec2(x, y))));
  luz *= 1.0 - 0.14 * (1.0 - smoothstep(-0.3, 0.7, portal(vec2(x - 0.34, y + 0.22))));
  vec3 cor = vec3(1.10, 0.99, 0.80) * luz;
  // A luz de dentro sai pelo vão e aquece a parede em volta, mais forte com a porta aberta.
  float r2 = x * x + (y - 1.6) * (y - 1.6);
  cor += AMBAR * pow(4.0 / (4.0 + r2), 1.5) * (0.05 + 0.30 * abertura);
  gl_FragColor = vec4(cor, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const CHAO_FRAGMENTO = /* glsl */ `
${FACHADA_COMUM}
float caixa(vec2 p, vec2 meia) {
  vec2 d = abs(p) - meia;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
void main() {
  float x = vLocal.x, z = vLocal.z, zp = z - ${FAIXAS[0].z0.toFixed(3)};
  // Pedra clara em placas de 1,2 m, alinhadas com o eixo da porta e com a parede.
  float jx = linha(x - 0.6 - 1.2 * floor((x - 0.6) / 1.2 + 0.5), 0.0025);
  float jz = linha(zp - 1.2 * floor(zp / 1.2 + 0.5), 0.0025) * step(0.6, zp);
  float luz = 1.0 + 0.02 * (tom(vec2(floor((x - 0.6) / 1.2), floor(zp / 1.2))) - 0.5);
  luz *= 1.0 - 0.35 * max(jx, jz);
  // Sombra de contato: junto da parede e em volta do pé do pórtico (faixas, base e degrau).
  luz *= 1.0 - 0.36 * exp(-zp / 0.22);
  float pe = caixa(vec2(x, z - ${((FAIXAS[0].z0 + 0.8) / 2).toFixed(3)}), vec2(${(FAIXAS[0].W / 2).toFixed(3)}, ${((0.8 - FAIXAS[0].z0) / 2).toFixed(3)}));
  luz *= 1.0 - 0.42 * (1.0 - smoothstep(0.0, 0.55, pe));
  vec3 cor = vec3(0.72, 0.64, 0.52) * luz;
  // Dentro do pórtico, atrás da base: o chão escuro da passagem, que recebe a luz de dentro quando abre.
  float passagem = step(abs(x), ${(FAIXAS[0].W / 2).toFixed(3)}) * step(z, ${FIM_BASE});
  cor = mix(cor, vec3(0.016, 0.013, 0.010) + AMBAR * 0.25 * abertura, passagem);
  // Brilho âmbar na frente do vão (a luz de dentro que chega ao chão), mais forte com a porta aberta.
  cor += AMBAR * exp(-(x * x / 1.3 + (z - 1.3) * (z - 1.3) / 4.5)) * (0.05 + 0.42 * abertura) * (1.0 - passagem);
  gl_FragColor = vec4(cor, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/**
 * Monta a porta dentro de `cena` (raiz em MUNDO.porta, de frente para +z, a sala atrás em -z).
 * Reflexos do metal vêm de `cena.environment` no momento da criação (o ambiente da viagem gera antes);
 * sem ele o metal fica fosco. Sem sombra ligada: `luzes()` devolve as luzes para o ambiente decidir
 * quais fazem sombra (o tamanho do mapa já vem de `qualidade.sombras`); as peças já projetam e recebem.
 * A porta traz a própria fachada: a parede branca (plano z = -0,85) e o chão claro na frente (y = 0), com a
 * sombra de contato e o brilho âmbar calculados no shader. Dentro (z < -0,85), o chão é o da sala.
 * @param {THREE.Scene} cena
 * @param {{ qualidade?: keyof typeof QUALIDADE | typeof QUALIDADE.alto }} [opcoes]
 * @returns {{ raiz: THREE.Group, atualizar: (t: number) => void, luzes: () => THREE.Light[],
 *   info: () => object, descartar: () => void }}
 */
export function criarPorta(cena, { qualidade = 'alto' } = {}) {
  const nivel = typeof qualidade === 'string' ? QUALIDADE[qualidade] ?? QUALIDADE.alto : qualidade ?? QUALIDADE.alto;
  const ambiente = cena.environment ?? null;

  const raiz = new THREE.Group();
  raiz.name = 'viagem-porta';
  raiz.position.fromArray(MUNDO.porta.posicao);

  // Metal escovado: riscos horizontais claros e escuros num canvas pequeno, repetido.
  const escovado = textura(64, 64, (ctx, w, h) => {
    const aleatorio = sorteio(9);
    ctx.fillStyle = '#d4d4d4';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const v = 170 + Math.floor(aleatorio() * 85);
      ctx.fillStyle = `rgba(${v},${v},${v},0.55)`;
      ctx.fillRect(aleatorio() * w - w / 2, Math.floor(aleatorio() * h), w * (0.3 + aleatorio()), 1);
    }
  });
  escovado.wrapS = escovado.wrapT = THREE.RepeatWrapping;
  escovado.repeat.set(3, 3);

  const grafite = new THREE.MeshStandardMaterial({ color: '#35312b', roughness: 0.55, metalness: 0.25, envMap: ambiente, envMapIntensity: 0.5 });
  const folhaMat = new THREE.MeshStandardMaterial({ color: '#4a3c2e', roughness: 0.48, metalness: 0.25, envMap: ambiente, envMapIntensity: 0.3 });
  const metal = new THREE.MeshStandardMaterial({
    color: '#aaa398',
    map: escovado,
    roughness: 0.38,
    metalness: 0.85,
    vertexColors: true,
    envMap: ambiente,
    envMapIntensity: 0.9,
  });
  const noMat = new THREE.MeshStandardMaterial({ color: AMBAR, roughness: 0.3, metalness: 0.7, emissive: AMBAR_ESCURO, emissiveIntensity: 0.7, envMap: ambiente });
  // O sulco não reflete (na porta aprovada não tinha ambiente): com o ambiente da cena ligado, intensidade 0.
  const sulcoMat = new THREE.MeshStandardMaterial({ color: '#0d0b09', roughness: 0.9, metalness: 0, envMap: ambiente, envMapIntensity: 0 });

  const malha = (nome, geo, mat, sombra = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = nome;
    m.castShadow = m.receiveShadow = sombra;
    raiz.add(m);
    return m;
  };

  // Fachada: parede off-white (#f6f1e7) com o vão recortado no contorno da faixa de fora e o chão de pedra clara
  // na frente. Sem luz em tempo real: a luz (gradiente, sombra de contato, sombra do pórtico, juntas, rodapé e o
  // âmbar que sai pelo vão) é calculada no shader, sem textura e sem sorteio, igual em toda visita.
  const fachada = (geometria, fragmento, nome) => {
    const m = new THREE.Mesh(
      geometria,
      new THREE.ShaderMaterial({ uniforms: { abertura: { value: 0 } }, vertexShader: FACHADA_VERTICE, fragmentShader: fragmento }),
    );
    m.name = nome;
    raiz.add(m);
    return m;
  };
  const parede = fachada(
    new THREE.ShapeGeometry(contornoDaParede(), 48).translate(0, 0, FAIXAS[0].z0),
    PAREDE_FRAGMENTO,
    'parede-externa',
  );
  const chaoExterno = fachada(
    new THREE.PlaneGeometry(2 * MEIA_FACHADA, CHAO_FRENTE - FAIXAS[0].z0)
      .rotateX(-Math.PI / 2)
      .translate(0, 0, (CHAO_FRENTE + FAIXAS[0].z0) / 2),
    CHAO_FRAGMENTO,
    'chao-externo',
  );

  // Três faixas + base + degrau: mesmo material, uma geometria só.
  const pecasGrafite = FAIXAS.map((f) => extrudar(faixa(f.W, f.w), f.d, 0.022).translate(0, 0, f.zc));
  pecasGrafite.push(new THREE.BoxGeometry(FAIXAS[0].W - 0.54, 0.07, 1.35).translate(0, 0.035, 0.12).toNonIndexed());
  pecasGrafite.push(new THREE.BoxGeometry(1.96, 0.07, 0.55 - FIM_DEGRAU).translate(0, 0.105, (0.55 + FIM_DEGRAU) / 2).toNonIndexed());
  malha('faixas', mergeGeometries(pecasGrafite), grafite);
  for (const g of pecasGrafite) g.dispose();
  // Fundo escuro das frestas entre as faixas, rente às costas da faixa de fora.
  const sulcos = [0, 1].map((i) => extrudar(faixa(FAIXAS[i].w, FAIXAS[i + 1].W), 0.04, 0).translate(0, 0, FAIXAS[i].z0 + 0.04));
  malha('sulcos', mergeGeometries(sulcos), sulcoMat);
  for (const g of sulcos) g.dispose();

  const { geometria: geoMetal, amarras } = ferragens();
  malha('ferragens', geoMetal, metal);

  // Véu de luz (no lugar do corredor).
  const veuMat = new THREE.ShaderMaterial({
    uniforms: { cor: { value: new THREE.Color() }, abertura: { value: 0 }, perto: { value: new THREE.Vector2(0.9, 2.6) } },
    vertexShader: VEU_VERTICE,
    fragmentShader: VEU_FRAGMENTO,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const veu = new THREE.Mesh(new THREE.ShapeGeometry(arco(VEU_LARG, 0, VEU_TOPO), 24), veuMat);
  veu.name = 'veu';
  veu.position.z = VEU_Z;
  veu.renderOrder = 3;
  veu.userData.desvaneceDePerto = veuMat.uniforms.perto.value; // lido pelas sondas do laboratório
  raiz.add(veu);
  const corFechada = new THREE.Color('#dca048');
  const corAberta = new THREE.Color('#f0b04f');

  // Folha da porta com almofada em relevo; a dobradiça fica na borda esquerda, no fundo do vão.
  const larguraFolha = VAO - 2 * FOLGA;
  const baseFolha = DEGRAU + FOLGA;
  const topoFolha = VAO_TOPO - FOLGA;
  const pecasFolha = [
    extrudar(arco(larguraFolha, baseFolha, topoFolha, larguraFolha / 2), FOLHA_ESP, 0.008).translate(0, 0, FOLHA_ESP / 2),
    extrudar(arco(larguraFolha - 0.26, baseFolha + 0.13, topoFolha - 0.13, larguraFolha / 2), 0.016, 0.005).translate(0, 0, FOLHA_ESP + 0.004),
  ];
  const dobradica = new THREE.Group();
  dobradica.position.set(-VAO / 2 + FOLGA, 0, FOLHA_Z);
  const folha = new THREE.Mesh(mergeGeometries(pecasFolha), folhaMat);
  for (const g of pecasFolha) g.dispose();
  folha.name = 'folha';
  folha.castShadow = folha.receiveShadow = true;
  dobradica.add(folha);
  raiz.add(dobradica);

  // Fios âmbar (espessura em pixels: a resolução vem do renderer a cada quadro, sem alocar).
  const rede = redeDeFios(amarras);
  const fiosMat = new LineMaterial({ color: '#c88d36', linewidth: 1.15 });
  const fios = new LineSegments2(new LineSegmentsGeometry().setPositions(rede.segmentos), fiosMat);
  fios.name = 'fios';
  fios.onBeforeRender = (renderer) => renderer.getSize(fiosMat.resolution);
  raiz.add(fios);
  const esferas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 12, 8), noMat, rede.nos.length + rede.amarras.length);
  {
    const m = new THREE.Matrix4();
    const aleatorio = sorteio(5);
    [...rede.nos, ...rede.amarras].forEach((v, i) => {
      const k = i < rede.nos.length ? 0.75 + aleatorio() * 0.65 : 0.7;
      esferas.setMatrixAt(i, m.makeScale(k, k, k).setPosition(v));
    });
  }
  esferas.name = 'nos';
  esferas.castShadow = true;
  raiz.add(esferas);

  // A sombra de contato e o brilho âmbar da frente estão no shader do chão claro; dentro, o chão é o da sala.
  const decalque = (largura, comprimento, mapa, extra) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(largura, comprimento).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: mapa, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...extra }),
    );
  // A luz que derrama no chão da sala: decalque aditivo atrás da porta, mais forte junto do vão, que só
  // aparece com a abertura (independe do material do chão da sala).
  const poca = decalque(
    3.6,
    7.5,
    textura(128, 256, (ctx, w, h) => {
      ctx.translate(w / 2, h * 0.97);
      ctx.scale(1, 3.4);
      ctx.fillStyle = radial(ctx, 0, 0, w * 0.5, [
        [0, 'rgba(240,176,82,0.85)'],
        [0.4, 'rgba(217,149,43,0.4)'],
        [1, 'rgba(143,90,18,0)'],
      ]);
      ctx.fillRect(-w, -h, w * 2, h * 2);
    }),
    { blending: THREE.AdditiveBlending, toneMapped: false },
  );
  poca.name = 'poca-de-luz';
  poca.position.set(0, 0.003, FAIXAS[0].z0 + 0.2 - 7.5 / 2);
  poca.renderOrder = 2;
  raiz.add(poca);

  // Duas luzes âmbar: a da frente do vão (como na porta aprovada) e a que derrama na sala, de cima do vão
  // para o chão de dentro, crescendo com a abertura. Ponto + spot: a de dentro é a candidata a sombra
  // (um mapa só, sem cubo).
  const luzVao = new THREE.PointLight(AMBAR, 0, 0, 2);
  luzVao.position.set(0, 1.6, 1.15);
  const derrame = new THREE.SpotLight(AMBAR, 0, 18, 0.9, 0.8, 2);
  derrame.position.set(0, 2.9, -0.6);
  derrame.target.position.set(0, 0, -4.5);
  derrame.shadow.mapSize.setScalar(nivel.sombras || 512);
  derrame.shadow.camera.near = 0.2;
  derrame.shadow.bias = -0.0005;
  derrame.shadow.normalBias = 0.02;
  raiz.add(luzVao, derrame, derrame.target);
  const listaDeLuzes = Object.freeze([luzVao, derrame]);

  // Números fixos da peça (o que ela soma ao quadro com tudo à vista; sombras são do ambiente).
  const desenhaveis = [];
  raiz.traverse((o) => {
    if (o.isMesh) desenhaveis.push(o);
  });
  const triangulos = desenhaveis.reduce((soma, o) => {
    const g = o.geometry;
    const n = g.isInstancedBufferGeometry
      ? (g.index ? g.index.count / 3 : 0) * (g.instanceCount === Infinity ? 1 : g.instanceCount)
      : (g.index ? g.index.count : g.attributes.position.count) / 3;
    return soma + n * (o.isInstancedMesh ? o.count : 1);
  }, 0);

  let t = -1;
  let abertura = 0;
  let descartado = false;
  cena.add(raiz);

  function atualizar(valor) {
    if (descartado) return;
    const novo = Math.min(1, Math.max(0, Number(valor) || 0));
    if (novo === t) return;
    t = novo;
    // Empurrada: a folha sai rápido e freia até parar (ease-out), como porta de verdade.
    const u = local(t, ABRE);
    abertura = 1 - (1 - u) * (1 - u);
    dobradica.rotation.y = abertura * FOLHA_ABERTA;
    // A luz da frente cresce com a abertura: é a luz de dentro saindo pelo vão (degrau, batentes, folha).
    luzVao.intensity = 5 + 20 * abertura;
    derrame.intensity = 200 * abertura;
    parede.material.uniforms.abertura.value = abertura;
    chaoExterno.material.uniforms.abertura.value = abertura;
    poca.material.opacity = 0.55 * abertura;
    poca.visible = abertura > 0;
    veuMat.uniforms.cor.value.lerpColors(corFechada, corAberta, abertura);
    veuMat.uniforms.abertura.value = abertura;
  }
  atualizar(0);

  return {
    raiz,
    atualizar,
    luzes: () => listaDeLuzes,
    info: () => ({
      t,
      abertura: +abertura.toFixed(4),
      anguloFolhaGraus: +THREE.MathUtils.radToDeg(dobradica.rotation.y).toFixed(2),
      malhas: desenhaveis.length,
      triangulos: Math.round(triangulos),
      luzes: listaDeLuzes.length,
      luzesComSombra: listaDeLuzes.filter((l) => l.castShadow).length,
      ambiente: !!ambiente,
      descartado,
    }),
    descartar() {
      if (descartado) return;
      descartado = true;
      raiz.removeFromParent();
      const bitmaps = new Set();
      raiz.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material ?? []].flat()) {
          for (const v of Object.values(m)) if (v?.isTexture && v !== ambiente) {
            if (typeof ImageBitmap !== 'undefined' && v.image instanceof ImageBitmap) bitmaps.add(v.image);
            v.dispose();
          }
          m.dispose();
        }
        o.dispose?.();
      });
      for (const bitmap of bitmaps) bitmap.close();
    },
  };
}
