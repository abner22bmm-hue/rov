// Vitrine do fim da viagem (/teste-3d/viagem/): depois do telão, o palco onde a ROV monta um site à vista.
// Uma página (cabeçalho, título, texto, imagem, cartões e o botão de WhatsApp) entra bloco a bloco, o notebook
// se forma em volta dela, ela vira a captura real do site e um celular sobe ao lado com outra captura real.
// Tudo é função do progresso local `t` (0 a 1) do trecho: parada a rolagem, nada se mexe; toda entrada é
// ease-in-out (smoothstep) e volta pelo mesmo caminho. Superfícies lisas, paleta da marca, sem textos desenhados
// (os blocos são barras), orçamento de ~16 chamadas e ~12 mil triângulos.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CAPTURAS_VITRINE, MUNDO, local, suave } from './roteiro.js';

// Medidas em metros. O palco é um disco de 3 m de raio; o notebook e o celular ficam sobre ele.
const ALTURA_PALCO = 0.07;
const RAIO_PALCO = 2.8;
const TELA_N = [2.66, 1.66];           // tela do notebook (16:10)
const BISEL_N = [2.8, 1.78];
const TAMPA = [2.9, 1.88, 0.05];
const BASE = [2.9, 0.07, 1.85];
const INCLINACAO = 0.24;               // a tampa recosta 14° para trás
const DOBRADICA_Z = -0.9;
const BARRA_NAVEGADOR = 0.055;         // fração da tela com os três pontos e o endereço, como no telão
const CORPO_C = [0.95, 1.97, 0.1];     // celular
const TELA_C = [0.88, 1.9];
const X_NOTEBOOK = -0.65, X_CELULAR = 1.5;   // posição final, lado a lado
const ALTURA_CELULAR = 0.25, Z_CELULAR = 0.35;
const ALTURA_CONTEUDO = TELA_N[1] * (1 - BARRA_NAVEGADOR);
const BRILHO_TELA = 1.15;               // as telas emitem um pouco acima do branco, como o telão

// Linha do tempo (t local do trecho): janela [início, fim] de cada passo.
export const ETAPAS = {
  palco: [0.05, 0.22],
  pagina: [0.2, 0.31],
  montagem: [0.3, 0.74],
  moldura: [0.75, 0.83],
  notebook: [0.79, 0.87],
  captura: [0.81, 0.89],
  rolagem: [0.89, 1],
  celular: [0.86, 0.94],
  rolagemCelular: [0.93, 1],
};

const cor = (hex, alfa = 1) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b, alfa]; };
const AMBAR = '#D9952B', GRAFITE = '#17140F', OFFWHITE = '#F6F1E7', AREIA = '#B3A894', CARTAO = '#FBF8F2';

/**
 * Blocos da página, em coordenadas do conteúdo (x para a direita a partir do centro; v para baixo a partir do
 * topo do conteúdo, em m). `janela` é o trecho de t em que o bloco entra; `de` é de onde ele vem (dx, dy, dz).
 */
function blocosDaPagina() {
  const L = TELA_N[0], x0 = -L / 2 + 0.16;
  const lista = [];
  const bloco = (b) => lista.push({ raio: 0, tipo: 0, sombra: 0, cor: GRAFITE, de: [0, 0, 0.25], ...b });
  const entrada = (inicio, duracao = 0.07) => [ETAPAS.montagem[0] + inicio * (ETAPAS.montagem[1] - ETAPAS.montagem[0]),
    ETAPAS.montagem[0] + (inicio + duracao) * (ETAPAS.montagem[1] - ETAPAS.montagem[0])];
  // 1. Cabeçalho: faixa grafite, marca, navegação e o botão do canto.
  const cab = (id, d) => ({ janela: entrada(0 + d * 0.012, 0.15), de: [0, 0.14, 0.12], grupo: 'cabecalho', id });
  bloco({ ...cab('faixa', 0), x: 0, v: 0.08, w: L, h: 0.16, cor: GRAFITE });
  bloco({ ...cab('marca', 1), x: -L / 2 + 0.14, v: 0.08, w: 0.06, h: 0.095, tipo: 1, cor: AMBAR });
  bloco({ ...cab('nome', 2), x: -L / 2 + 0.285, v: 0.08, w: 0.15, h: 0.034, raio: 0.017, cor: OFFWHITE });
  [0.12, 0.34, 0.56].forEach((x, i) => bloco({ ...cab('nav', 3 + i), x, v: 0.08, w: 0.16, h: 0.026, raio: 0.013, cor: AREIA }));
  bloco({ ...cab('chamada', 6), x: L / 2 - 0.25, v: 0.08, w: 0.34, h: 0.088, raio: 0.044, cor: AMBAR });
  bloco({ ...cab('chamada-texto', 7), x: L / 2 - 0.25, v: 0.08, w: 0.18, h: 0.022, raio: 0.011, cor: GRAFITE });
  // 2. Título: três linhas vindas da esquerda.
  [1.0, 0.8, 0.55].forEach((w, i) => bloco({ x: x0 + w / 2, v: 0.32 + i * 0.11, w, h: 0.082, raio: 0.041, cor: GRAFITE,
    janela: entrada(0.15 + i * 0.045, 0.12), de: [-0.22, 0, 0.2], grupo: 'titulo' }));
  // 3. Texto de apoio.
  [0.95, 0.9, 0.5].forEach((w, i) => bloco({ x: x0 + w / 2, v: 0.71 + i * 0.07, w, h: 0.03, raio: 0.015, cor: AREIA,
    janela: entrada(0.3 + i * 0.035, 0.11), de: [-0.16, 0, 0.14], grupo: 'texto' }));
  // 4. Imagem em arco (o desenho da porta da ROV), vinda da direita.
  bloco({ x: 0.8, v: 0.72, w: 0.82, h: 0.9, tipo: 2, sombra: 0.9, cor: GRAFITE,
    janela: entrada(0.38, 0.2), de: [0.28, 0, 0.3], grupo: 'imagem' });
  // 5. Três cartões, vindos de baixo, cada um com ícone e duas linhas.
  [-0.88, 0, 0.88].forEach((cx, i) => {
    const j = 0.56 + i * 0.075, base = { janela: null, de: [0, -0.18, 0.22], grupo: 'cartoes' };
    bloco({ ...base, janela: entrada(j, 0.15), x: cx, v: 1.335, w: 0.78, h: 0.3, raio: 0.04, sombra: 0.8, cor: CARTAO });
    bloco({ ...base, janela: entrada(j + 0.03, 0.12), x: cx - 0.27, v: 1.27, w: 0.045, h: 0.07, tipo: 1, cor: AMBAR });
    bloco({ ...base, janela: entrada(j + 0.045, 0.12), x: cx - 0.34 + 0.2, v: 1.35, w: 0.4, h: 0.028, raio: 0.014, cor: GRAFITE });
    bloco({ ...base, janela: entrada(j + 0.06, 0.12), x: cx - 0.34 + 0.27, v: 1.41, w: 0.54, h: 0.02, raio: 0.01, cor: AREIA });
  });
  // 6. O botão de WhatsApp, o último bloco: ele surge crescendo no lugar.
  bloco({ x: x0 + 0.31, v: 1.04, w: 0.62, h: 0.12, raio: 0.06, sombra: 0.9, cor: AMBAR, janela: entrada(0.8, 0.2), de: [0, 0, 0.4], grupo: 'botao' });
  bloco({ x: x0 + 0.115, v: 1.04, w: 0.058, h: 0.058, raio: 0.029, cor: OFFWHITE, janela: entrada(0.84, 0.16), de: [0, 0, 0.4], grupo: 'botao' });
  bloco({ x: x0 + 0.4, v: 1.04, w: 0.3, h: 0.026, raio: 0.013, cor: GRAFITE, janela: entrada(0.86, 0.14), de: [0, 0, 0.4], grupo: 'botao' });
  return lista;
}

const VERTICE_BLOCOS = `
attribute vec4 aForma;
attribute vec4 aCor;
attribute float aSombra;
uniform float uMargem;
varying vec2 vP;
varying vec4 vForma;
varying vec4 vCor;
varying float vSombra;
void main() {
  vForma = aForma; vCor = aCor; vSombra = aSombra;
  vP = position.xy * (aForma.xy + uMargem);
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(vP, 0.0, 1.0);
}`;
// Um só desenho para todos os blocos: retângulo arredondado, arco ou imagem em arco por distância assinada
// (borda suave em qualquer tamanho), mais a sombra macia dos cartões.
const FRAGMENTO_BLOCOS = `
varying vec2 vP;
varying vec4 vForma;
varying vec4 vCor;
varying float vSombra;
uniform float uMargem;
uniform float uLuz;
float caixa(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float porta(vec2 p, vec2 b) {
  float r = b.x;
  vec2 c = vec2(0.0, b.y - r);
  float retangulo = caixa(p - vec2(0.0, (c.y - b.y) * 0.5), vec2(b.x, (c.y + b.y) * 0.5), 0.0);
  return min(retangulo, length(p - c) - r);
}
float forma(vec2 p, vec4 f) { return f.w > 0.5 ? porta(p, f.xy) : caixa(p, f.xy, f.z); }
void main() {
  float d = forma(vP, vForma);
  float aa = max(fwidth(d), 1e-4);
  float dentro = 1.0 - smoothstep(-aa, aa, d);
  vec3 rgb = vCor.rgb;
  if (vForma.w > 1.5) {
    // Imagem em arco: interior quente com a luz de uma janela, no tom das fotos do site.
    vec2 q = vP / vForma.xy;
    float luz = exp(-dot(q - vec2(-0.25, 0.3), q - vec2(-0.25, 0.3)) * 2.4);
    vec3 fundo = mix(vec3(0.008, 0.006, 0.004), vec3(0.17, 0.07, 0.012), smoothstep(-1.0, 0.8, q.y));
    float batente = (1.0 - smoothstep(0.0, 0.025, abs(q.x - 0.42) - 0.035)) * smoothstep(-0.9, -0.2, q.y);
    rgb = fundo + vec3(0.56, 0.23, 0.035) * luz * 0.6 + vec3(0.3, 0.13, 0.02) * batente * 0.5;
  }
  float ds = forma(vP + vec2(0.0, 0.04), vForma);
  float sombra = vSombra * pow(1.0 - smoothstep(0.0, uMargem, ds), 2.0) * 0.4;
  float alfa = vCor.a * (dentro + (1.0 - dentro) * sombra);
  if (alfa < 0.002) discard;
  gl_FragColor = vec4(mix(vec3(0.02, 0.014, 0.008), rgb, dentro) * uLuz, alfa);
  #include <colorspace_fragment>
}`;

const VERTICE_PLANO = `varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// Tela do aparelho: página em branco (off-white) que vira a captura real; a barra do navegador (notebook) e a
// ilha do celular saem daqui. A amostra da textura fica fora de qualquer desvio, como no telão.
const FRAGMENTO_TELA = `
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec3 uFundo;
uniform vec2 uTam;
uniform float uRevelar, uRolagem, uJanela, uBarra, uIlha, uLuz;
vec3 compensarTela(vec3 cor) {
  vec3 alvo = clamp(cor * 0.74, 0.0, 0.74);
  vec3 a = 1.0 - 0.983729 * alvo;
  vec3 b = 0.0245786 - 0.432951 * alvo;
  vec3 c = -0.000090537 - 0.238081 * alvo;
  return max(vec3(0.0), (-b + sqrt(max(vec3(0.0), b * b - 4.0 * a * c))) / (2.0 * a)) * (0.6 / 0.92);
}
float caixa(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
  float y = min(vUv.y / (1.0 - uBarra), 1.0);
  vec3 captura = texture2D(uTex, vec2(vUv.x, 1.0 - (1.0 - y) * uJanela - uRolagem)).rgb;
  vec3 cor = mix(uFundo, captura, uRevelar);
  if (uLuz > 1.01) cor = compensarTela(cor);
  if (vUv.y > 1.0 - uBarra) {
    cor = vec3(0.026, 0.022, 0.017);
    vec2 p = vec2(vUv.x, (vUv.y - (1.0 - uBarra)) / uBarra);
    float pontos = 0.0;
    for (int i = 0; i < 3; i++) pontos += 1.0 - smoothstep(0.006, 0.009, length(vec2(p.x - 0.024 - float(i) * 0.017, (p.y - 0.5) * 0.031)));
    cor = mix(cor, vec3(0.52, 0.29, 0.07), clamp(pontos, 0.0, 1.0));
    float pilula = 1.0 - smoothstep(0.011, 0.014, length(vec2(max(abs(p.x - 0.5) - 0.19, 0.0), (p.y - 0.5) * 0.035)));
    cor = mix(cor, vec3(0.062, 0.051, 0.037), pilula);
  }
  if (uIlha > 0.0) {
    vec2 m = (vUv - vec2(0.5, 1.0)) * uTam + vec2(0.0, 0.075);
    float ilha = 1.0 - smoothstep(-0.002, 0.002, caixa(m, vec2(0.085, 0.024), 0.024));
    cor = mix(cor, vec3(0.004), ilha);
  }
  gl_FragColor = vec4(cor * min(uLuz, 1.0), 1.0);
  #include <colorspace_fragment>
}`;

// Teclas e trackpad desenhados sobre a base do notebook (uma só chamada, sem geometria por tecla).
const FRAGMENTO_TECLAS = `
varying vec2 vUv;
uniform vec2 uTam;
float caixa(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
  vec2 p = vUv * uTam;
  vec2 origem = vec2(0.13, 0.52), passo = vec2(0.1753, 0.178);
  vec2 celula = floor((p - origem) / passo);
  vec2 q = (fract((p - origem) / passo) - 0.5) * passo;
  float dentro = step(0.0, celula.x) * step(celula.x, 13.0) * step(0.0, celula.y) * step(celula.y, 4.0);
  float tecla = caixa(q, vec2(0.074), 0.02);
  float aa = max(length(fwidth(p)), 1e-4);
  float a = dentro * (1.0 - smoothstep(-aa, aa, tecla));
  float pad = caixa(p - vec2(uTam.x * 0.5, 0.26), vec2(0.5, 0.2), 0.03);
  float borda = 1.0 - smoothstep(0.0, 2.0 * aa, abs(pad) - 0.004);
  vec3 rgb = vec3(0.014, 0.012, 0.01);
  rgb = mix(rgb, vec3(0.2, 0.17, 0.13), borda * (1.0 - a));
  gl_FragColor = vec4(rgb, max(a * 0.92, borda * 0.55));
  #include <colorspace_fragment>
}`;

const FRAGMENTO_BRILHO = `
varying vec2 vUv;
uniform float uForca;
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float luz = pow(max(0.0, 1.0 - dot(p, p)), 3.0) * 0.11 * uForca;
  gl_FragColor = vec4(0.85, 0.55, 0.22, luz);
  #include <colorspace_fragment>
}`;

const FRAGMENTO_SOMBRA = `
varying vec2 vUv;
uniform float uForca;
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float a = pow(max(0.0, 1.0 - dot(p, p)), 1.6) * 0.62 * uForca;
  gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}`;

function formaRetangulo(largura, altura, raio, segmentos = 10) {
  const s = new THREE.Shape(), x = largura / 2, y = altura / 2;
  s.moveTo(-x + raio, -y);
  s.lineTo(x - raio, -y); s.absarc(x - raio, -y + raio, raio, -Math.PI / 2, 0, false);
  s.lineTo(x, y - raio); s.absarc(x - raio, y - raio, raio, 0, Math.PI / 2, false);
  s.lineTo(-x + raio, y); s.absarc(-x + raio, y - raio, raio, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + raio); s.absarc(-x + raio, -y + raio, raio, Math.PI, Math.PI * 1.5, false);
  const g = new THREE.ShapeGeometry(s, segmentos);
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / largura + 0.5; uv[i * 2 + 1] = p.getY(i) / altura + 0.5; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// Faixa em arco (o desenho da porta): lados retos até `lado`, meia-circunferência em cima e `espessura` de fio.
function faixaArco(largura, espessura, lado) {
  const R = largura / 2, r = R - espessura, s = new THREE.Shape();
  s.moveTo(-R, 0); s.lineTo(-R, lado); s.absarc(0, lado, R, Math.PI, 0, true);
  s.lineTo(R, 0); s.lineTo(r, 0); s.lineTo(r, lado); s.absarc(0, lado, r, 0, Math.PI, false);
  s.lineTo(-r, 0); s.lineTo(-R, 0);
  return s;
}
function geometriaArcos() {
  // Dois arcos de luz, o de dentro mais forte. Cor por vértice (HDR) para o bloom pegar.
  const partes = [];
  for (const [largura, espessura, forca] of [[5.4, 0.05, 1.0], [6.5, 0.035, 0.34]]) {
    const g = new THREE.ShapeGeometry(faixaArco(largura, espessura, 3.0), 48);
    const c = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < c.length; i += 3) { c[i] = 0.85 * forca * 2.2; c[i + 1] = 0.37 * forca * 2.2; c[i + 2] = 0.03 * forca * 2.2; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    partes.push(g);
  }
  const g = mergeGeometries(partes);
  for (const parte of partes) parte.dispose();
  return g;
}
function geometriaAneis() {
  const partes = [];
  for (const [interno, externo, forca] of [[RAIO_PALCO - 0.05, RAIO_PALCO, 2.4], [RAIO_PALCO - 0.55, RAIO_PALCO - 0.535, 0.6]]) {
    const g = new THREE.RingGeometry(interno, externo, 128, 1).rotateX(-Math.PI / 2);
    const c = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < c.length; i += 3) { c[i] = 0.693 * forca; c[i + 1] = 0.296 * forca; c[i + 2] = 0.024 * forca; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    partes.push(g);
  }
  const g = mergeGeometries(partes);
  for (const parte of partes) parte.dispose();
  return g;
}

/**
 * Cria a vitrine dentro de `cena` (um grupo; invisível até `atualizar` ou `raiz.visible`). Textura só depois de
 * `carregar()` (sob demanda). `reflexo` é o mapa de ambiente da cena para o brilho liso dos aparelhos.
 * @param {THREE.Scene} cena
 * @param {{ renderer: THREE.WebGLRenderer, qualidade?: string, reflexo?: THREE.Texture | null }} opcoes
 */
export function criarVitrine(cena, { renderer, qualidade = 'alto', reflexo = null } = {}) {
  const raiz = new THREE.Group();
  raiz.name = 'vitrine-site-rov';
  raiz.position.fromArray(MUNDO.vitrine.posicao);
  raiz.visible = false;
  const geometrias = [], materiais = [], texturas = [];
  const guardarG = (g) => { geometrias.push(g); return g; };
  const guardarM = (m) => { materiais.push(m); return m; };
  const largura = qualidade === 'baixo' ? 720 : 1440;
  const escala = largura / 1440;
  const abortar = new AbortController();
  let descartado = false, pronto = false, promessa, bytes = 0, bytesGpu = 0, t = 0, montados = 0, pedido = false;
  let ultimoT = -1, ultimoPronto = false, brilho = BRILHO_TELA;

  const metal = (hex, rugosidade, metalico, intensidade = 1) => guardarM(new THREE.MeshStandardMaterial({
    color: hex, roughness: rugosidade, metalness: metalico, envMap: reflexo, envMapIntensity: intensidade }));

  // --- Palco: disco escuro com o aro de luz âmbar (no desenho das plataformas dos robôs) e o brilho no chão.
  const palco = new THREE.Group();
  palco.position.y = 0;
  raiz.add(palco);
  const disco = new THREE.Mesh(guardarG(new THREE.CylinderGeometry(RAIO_PALCO, RAIO_PALCO, ALTURA_PALCO, 128).translate(0, ALTURA_PALCO / 2, 0)),
    metal(0x15120e, 0.42, 0.3, 0.05));
  const aneis = new THREE.Mesh(guardarG(geometriaAneis()), guardarM(new THREE.MeshBasicMaterial({ vertexColors: true })));
  aneis.position.y = ALTURA_PALCO + 0.002;
  palco.add(disco, aneis);
  const brilhoChao = new THREE.Mesh(guardarG(new THREE.PlaneGeometry(10, 6).rotateX(-Math.PI / 2)), guardarM(new THREE.ShaderMaterial({
    uniforms: { uForca: { value: 0 } }, vertexShader: VERTICE_PLANO, fragmentShader: FRAGMENTO_BRILHO,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  brilhoChao.position.set(0, ALTURA_PALCO + 0.004, 0.2);
  palco.add(brilhoChao);
  const sombraMaterial = () => guardarM(new THREE.ShaderMaterial({ uniforms: { uForca: { value: 0 } }, vertexShader: VERTICE_PLANO,
    fragmentShader: FRAGMENTO_SOMBRA, transparent: true, depthWrite: false }));
  const arcos = new THREE.Mesh(guardarG(geometriaArcos()), guardarM(new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })));
  arcos.position.set(0, ALTURA_PALCO, -2.4);
  raiz.add(arcos);

  // --- Notebook. `grupoN` desliza em x; `aparelho` (base e tampa) sobe do palco; `tampa` e `pagina` têm a mesma pose.
  const grupoN = new THREE.Group();
  grupoN.position.set(0, ALTURA_PALCO, 0);
  raiz.add(grupoN);
  const aparelho = new THREE.Group();
  grupoN.add(aparelho);
  const base = new THREE.Mesh(guardarG(new RoundedBoxGeometry(BASE[0], BASE[1], BASE[2], 3, 0.03)), metal(0xc8bda6, 0.5, 0.2, 0.05));
  base.position.set(0, BASE[1] / 2, 0);
  const teclas = new THREE.Mesh(guardarG(new THREE.PlaneGeometry(2.7, 1.5).rotateX(-Math.PI / 2)), guardarM(new THREE.ShaderMaterial({
    uniforms: { uTam: { value: new THREE.Vector2(2.7, 1.5) } }, vertexShader: VERTICE_PLANO, fragmentShader: FRAGMENTO_TECLAS,
    transparent: true, depthWrite: false })));
  teclas.position.set(0, BASE[1] + 0.001, 0.05);
  const tampa = new THREE.Group();
  tampa.position.set(0, BASE[1], DOBRADICA_Z);
  tampa.rotation.x = -INCLINACAO;
  // Moldura (casco da tampa e bisel preto): cresce por trás da página, saindo de baixo da borda dela.
  const moldura = new THREE.Group();
  moldura.position.set(0, TAMPA[1] / 2, 0);
  const casco = new THREE.Mesh(guardarG(new RoundedBoxGeometry(TAMPA[0], TAMPA[1], TAMPA[2], 3, 0.024)), metal(0xc8bda6, 0.5, 0.2, 0.05));
  casco.position.set(0, 0, -TAMPA[2] / 2);
  const bisel = new THREE.Mesh(guardarG(formaRetangulo(BISEL_N[0], BISEL_N[1], 0.05)), metal(0x050403, 0.5, 0, 0));
  bisel.position.set(0, 0, 0.002);
  moldura.add(casco, bisel);
  tampa.add(moldura);
  grupoN.add(tampa);
  aparelho.add(base, teclas);
  // Sombra de contato no palco, sob a base (acompanha o deslizamento do notebook).
  const sombraN = new THREE.Mesh(guardarG(new THREE.PlaneGeometry(3.7, 2.7).rotateX(-Math.PI / 2)), sombraMaterial());
  sombraN.position.set(0, 0.004, 0.05);
  grupoN.add(sombraN);

  // A página (tela + blocos) flutua na pose da tampa desde o começo; o aparelho sobe do palco por trás dela.
  const pagina = new THREE.Group();
  pagina.position.copy(tampa.position);
  pagina.rotation.copy(tampa.rotation);
  grupoN.add(pagina);
  const textura = { value: null };
  const texturaCelular = { value: null };
  const uniformesTela = (tam, janela, barra, ilha, tex) => ({
    uTex: tex, uFundo: { value: new THREE.Vector3().fromArray(cor(OFFWHITE)) }, uTam: { value: new THREE.Vector2(tam[0], tam[1]) },
    uRevelar: { value: 0 }, uRolagem: { value: 0 }, uJanela: { value: janela }, uBarra: { value: barra }, uIlha: { value: ilha }, uLuz: { value: BRILHO_TELA } });
  const uTelaN = uniformesTela(TELA_N, 0.26, BARRA_NAVEGADOR, 0, textura);
  const telaN = new THREE.Mesh(guardarG(formaRetangulo(TELA_N[0], TELA_N[1], 0.035)), guardarM(new THREE.ShaderMaterial({
    uniforms: uTelaN, vertexShader: VERTICE_PLANO, fragmentShader: FRAGMENTO_TELA, toneMapped: false })));
  telaN.position.set(0, TAMPA[1] / 2, 0.004);
  pagina.add(telaN);

  // Blocos: um InstancedMesh com atributos por instância (forma, cor/alfa, sombra) e matriz atualizada por quadro.
  // As primeiras nB instâncias são o esboço (o lugar de cada bloco, em areia translúcido, some quando o bloco chega);
  // as nB seguintes são os blocos.
  const blocos = blocosDaPagina();
  const nB = blocos.length;
  const aForma = new THREE.InstancedBufferAttribute(new Float32Array(nB * 8), 4);
  const aCor = new THREE.InstancedBufferAttribute(new Float32Array(nB * 8), 4);
  const aSombra = new THREE.InstancedBufferAttribute(new Float32Array(nB * 2), 1);
  aCor.setUsage(THREE.DynamicDrawUsage);
  const geometriaBloco = guardarG(new THREE.PlaneGeometry(2, 2));
  geometriaBloco.setAttribute('aForma', aForma);
  geometriaBloco.setAttribute('aCor', aCor);
  geometriaBloco.setAttribute('aSombra', aSombra);
  const uBlocos = { uMargem: { value: 0.07 }, uLuz: { value: BRILHO_TELA } };
  const malhaBlocos = new THREE.InstancedMesh(geometriaBloco, guardarM(new THREE.ShaderMaterial({
    uniforms: uBlocos, vertexShader: VERTICE_BLOCOS, fragmentShader: FRAGMENTO_BLOCOS,
    transparent: true, depthWrite: false, toneMapped: false })), nB * 2);
  malhaBlocos.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  malhaBlocos.frustumCulled = false;
  malhaBlocos.renderOrder = 4;
  blocos.forEach((b, i) => {
    // O esboço de uma imagem em arco é um arco liso (sem a foto).
    aForma.setXYZW(i, b.w / 2, b.h / 2, b.raio, Math.min(b.tipo, 1));
    aCor.setXYZW(i, ...cor(AREIA, 0));
    aForma.setXYZW(nB + i, b.w / 2, b.h / 2, b.raio, b.tipo);
    aCor.setXYZW(nB + i, ...cor(b.cor));
    aSombra.setX(nB + i, b.sombra);
  });
  pagina.add(malhaBlocos);
  const topoConteudo = TAMPA[1] / 2 + TELA_N[1] / 2 - TELA_N[1] * BARRA_NAVEGADOR;
  const matriz = new THREE.Matrix4(), pos = new THREE.Vector3(), esc = new THREE.Vector3(), quat = new THREE.Quaternion();

  // --- Celular: corpo liso em grafite, tela arredondada com a ilha; sobe do palco depois do notebook.
  const celular = new THREE.Group();
  raiz.add(celular);
  const corpoC = new THREE.Mesh(guardarG(new RoundedBoxGeometry(CORPO_C[0], CORPO_C[1], CORPO_C[2], 4, 0.12)), metal(0x1e1a15, 0.36, 0.45, 0.05));
  corpoC.position.set(0, CORPO_C[1] / 2, 0);
  const uTelaC = uniformesTela(TELA_C, 0.86, 0, 1, texturaCelular);
  const telaC = new THREE.Mesh(guardarG(formaRetangulo(TELA_C[0], TELA_C[1], 0.1, 12)), guardarM(new THREE.ShaderMaterial({
    uniforms: uTelaC, vertexShader: VERTICE_PLANO, fragmentShader: FRAGMENTO_TELA, toneMapped: false })));
  telaC.position.set(0, CORPO_C[1] / 2, CORPO_C[2] / 2 + 0.002);
  celular.add(corpoC, telaC);
  celular.rotation.set(-0.05, -0.3, 0);
  const brilhoCelular = new THREE.Mesh(guardarG(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2)), guardarM(new THREE.ShaderMaterial({
    uniforms: { uForca: { value: 0 } }, vertexShader: VERTICE_PLANO, fragmentShader: FRAGMENTO_BRILHO,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  brilhoCelular.position.set(X_CELULAR, ALTURA_PALCO + 0.006, Z_CELULAR);
  const sombraC = new THREE.Mesh(guardarG(new THREE.PlaneGeometry(1.6, 1.0).rotateX(-Math.PI / 2)), sombraMaterial());
  sombraC.position.set(X_CELULAR + 0.05, ALTURA_PALCO + 0.005, Z_CELULAR);
  raiz.add(brilhoCelular, sombraC);

  const filhos = [disco, aneis, brilhoChao, brilhoCelular, sombraC, sombraN, arcos, base, teclas, casco, bisel, telaN, malhaBlocos, corpoC, telaC];

  // `forcar` refaz tudo mesmo com o mesmo t (depois da carga das capturas). Sem mudança de t, nada a fazer por quadro.
  function atualizar(valor, forcar = false) {
    if (descartado) return;
    t = Number.isFinite(valor) ? Math.min(1, Math.max(0, valor)) : 0;
    if (!forcar && t === ultimoT && pronto === ultimoPronto) return;
    ultimoT = t; ultimoPronto = pronto;
    const e = (nome) => suave(local(t, ETAPAS[nome]));
    const aPalco = e('palco'), aPagina = e('pagina'), aMoldura = e('moldura'), aNote = e('notebook'), aCaptura = e('captura'), aCel = e('celular');
    // Palco: o disco cresce do centro, os arcos acendem.
    palco.visible = aPalco > 0.001;
    palco.scale.set(0.3 + 0.7 * aPalco, 1, 0.3 + 0.7 * aPalco);
    brilhoChao.material.uniforms.uForca.value = aPalco;
    arcos.material.opacity = aPalco;
    arcos.visible = aPalco > 0.002;
    // Página: flutua e assenta (sobe 18 cm e aparece); os blocos entram no lugar um a um.
    pagina.visible = aPagina > 0.001;
    pagina.position.y = tampa.position.y + 0.18 * (1 - aPagina);
    uTelaN.uLuz.value = brilho * aPagina;
    uBlocos.uLuz.value = brilho * aPagina;
    uTelaC.uLuz.value = brilho;
    // Captura real: revela a página (os blocos somem ao mesmo tempo) e rola como num navegador.
    uTelaN.uRevelar.value = pronto ? aCaptura : 0;
    uTelaN.uRolagem.value = (1 - uTelaN.uJanela.value) * 0.985 * e('rolagem');
    let completos = 0;
    blocos.forEach((b, i) => {
      const u = suave(local(t, b.janela));
      if (u >= 0.999) completos++;
      const revelada = pronto ? aCaptura : 0;
      aCor.setW(nB + i, u * (1 - revelada));
      pos.set(b.x + b.de[0] * (1 - u), topoConteudo - b.v + b.de[1] * (1 - u), 0.008 + 0.0006 * i + b.de[2] * (1 - u));
      const k = 0.9 + 0.1 * u;
      matriz.compose(pos, quat, esc.set(k, k, 1));
      malhaBlocos.setMatrixAt(nB + i, matriz);
      // Esboço: o lugar do bloco, no chão da página, até o bloco chegar.
      aCor.setW(i, 0.3 * aPagina * (1 - u) * (1 - revelada));
      matriz.compose(pos.set(b.x, topoConteudo - b.v, 0.006), quat, esc.set(1, 1, 1));
      malhaBlocos.setMatrixAt(i, matriz);
    });
    montados = completos;
    malhaBlocos.instanceMatrix.needsUpdate = true;
    aCor.needsUpdate = true;
    malhaBlocos.visible = t > ETAPAS.montagem[0] - 0.01 && aCaptura < 0.999;
    // Notebook: o aparelho sobe do palco por trás da página e o conjunto desliza para a esquerda.
    moldura.visible = aMoldura > 0.001;
    moldura.scale.setScalar(0.9 + 0.1 * aMoldura);
    aparelho.visible = aNote > 0.001;
    aparelho.position.y = -(1 - aNote) * 0.9;
    sombraN.visible = aNote > 0.001;
    sombraN.material.uniforms.uForca.value = aNote;
    grupoN.position.x = X_NOTEBOOK * suave(local(t, [ETAPAS.celular[0] - 0.02, ETAPAS.celular[1]]));
    // Celular: sobe do palco, flutuando sobre um brilho.
    celular.visible = aCel > 0.001;
    celular.position.set(X_CELULAR, ALTURA_PALCO + ALTURA_CELULAR - (1 - aCel) * 2.4, Z_CELULAR);
    brilhoCelular.visible = sombraC.visible = aCel > 0.001;
    brilhoCelular.material.uniforms.uForca.value = aCel;
    sombraC.material.uniforms.uForca.value = aCel;
    uTelaC.uRevelar.value = pronto ? 1 : 0;
    uTelaC.uRolagem.value = (1 - uTelaC.uJanela.value) * e('rolagemCelular');
  }

  /** Sem pós-processamento (nível baixo) não há curva de tom: as telas saem no brilho 1, sem estourar o branco. */
  function definirBrilho(valor) {
    if (descartado || valor === brilho) return;
    brilho = valor;
    atualizar(t, true);
  }

  function descartar() {
    if (descartado) return;
    descartado = true;
    pronto = false;
    abortar.abort();
    raiz.removeFromParent();
    for (const tex of texturas) { tex.dispose(); tex.image?.close?.(); }
    texturas.length = 0;
    malhaBlocos.dispose();
    for (const g of geometrias) g.dispose();
    for (const m of materiais) m.dispose();
    raiz.clear();
  }

  async function baixar(arquivo, recorte) {
    const url = `/media/viagem/site-${arquivo}-${largura}.webp`;
    const resposta = await fetch(url, { signal: AbortSignal.any([abortar.signal, AbortSignal.timeout(20000)]) });
    if (!resposta.ok) throw new Error(`Textura da vitrine ${arquivo}: HTTP ${resposta.status}`);
    const blob = await resposta.blob();
    const [x, y, w, h] = recorte.map((n) => Math.round(n * escala));
    // O recorte é feito na decodificação: só a região usada vai para a GPU.
    const bitmap = await createImageBitmap(blob, x, y, w, h, { imageOrientation: 'flipY', premultiplyAlpha: 'none' });
    if (descartado) { bitmap.close(); throw new Error('Vitrine descartada durante a carga'); }
    bytes += blob.size;
    const tex = new THREE.Texture(bitmap);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true;
    texturas.push(tex);
    bytesGpu += Math.round(w * h * 4 * 4 / 3);
    renderer.initTexture(tex);
    return tex;
  }

  /** Baixa as duas capturas (sequencial, uma carga em voo) e deixa os shaders compilados. */
  function carregar() {
    if (promessa) return promessa;
    pedido = true;
    promessa = (async () => {
      try {
        if (descartado) throw new Error('Vitrine já descartada');
        const { notebook, celular: cel } = CAPTURAS_VITRINE;
        textura.value = await baixar(notebook.pagina, notebook.recorte);
        texturaCelular.value = await baixar(cel.pagina, cel.recorte);
        // Janela visível de cada captura (fração da altura da textura que cabe na tela).
        const [, , wn, hn] = notebook.recorte, [, , wc, hc] = cel.recorte;
        uTelaN.uJanela.value = Math.min(1, wn * (ALTURA_CONTEUDO / TELA_N[0]) / hn);
        uTelaC.uJanela.value = Math.min(1, wc * (TELA_C[1] / TELA_C[0]) / hc);
        pronto = true;
        atualizar(t, true);
      } catch (erro) {
        descartar();
        throw erro;
      }
    })();
    return promessa;
  }

  /** Compila os programas da vitrine antes do primeiro quadro em que ela aparece (sem tranco na entrada). */
  function aquecer(camera) {
    if (descartado) return;
    const visivel = filhos.map((o) => o.visible), pai = [raiz.visible, palco.visible, pagina.visible, aparelho.visible, moldura.visible, celular.visible];
    [raiz, palco, pagina, aparelho, moldura, celular, ...filhos].forEach((o) => { o.visible = true; });
    try { renderer.compile(raiz, camera, cena); } finally {
      filhos.forEach((o, i) => { o.visible = visivel[i]; });
      [raiz, palco, pagina, aparelho, moldura, celular].forEach((o, i) => { o.visible = pai[i]; });
    }
  }

  const ponto = new THREE.Vector3();
  const cantos = (malha, w, h) => { raiz.updateMatrixWorld(true);
    return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => malha.localToWorld(ponto.set(x / 2, y / 2, 0)).toArray()); };
  cena.add(raiz);
  atualizar(0, true);

  return {
    raiz, carregar, atualizar, descartar, aquecer, definirBrilho,
    get pedido() { return pedido; },
    info: () => ({ pronto, descartado, qualidade, largura, bytes, bytesGpu, texturas: texturas.length, progresso: t,
      blocos: nB, blocosMontados: montados, notebook: grupoN.position.x, aparelhoY: aparelho.position.y, celularY: celular.position.y,
      revelado: uTelaN.uRevelar.value, rolagem: uTelaN.uRolagem.value, visivel: raiz.visible,
      pontos: descartado ? null : { notebook: cantos(telaN, TELA_N[0], TELA_N[1]), celular: cantos(telaC, TELA_C[0], TELA_C[1]) },
      chamadas: filhos.filter((o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }).length }),
  };
}
