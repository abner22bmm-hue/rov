// Arquitetura da sala da viagem 3D (/teste-3d/viagem/): uma galeria escura e quente atrás da porta.
// Paredes com nichos no desenho da porta da ROV (lavados de luz por baixo), fita de luz rente ao chão, sanca no
// alto, teto com duas linhas de luz, colunas com um filete âmbar e vigas, a parede do fundo com o halo do telão,
// piso de pedra escura polida com frisos âmbar e plataformas redondas iluminadas sob os robôs.
// Orçamento: três desenhos (casca, piso, plataformas) e pouco mais de mil triângulos. Sem textura: a luz da
// casca é calculada no shader (não depende das luzes da cena) e o piso reflete a casca, as colunas e as barras
// das estações por traçado analítico (um raio por pixel contra planos conhecidos, sem segunda renderização).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ESTACOES, MUNDO, TRECHOS, local, suave, trechoDe } from './roteiro.js';

// Medidas em metros (a porta fica em z = 0 e a fachada no plano z = -0,85).
export const SALA = Object.freeze({
  meiaLargura: 9.5,
  teto: 10,
  frente: -0.85,
  fundo: -62,
  colunaX: 6.2,
  colunaMeia: 0.225,
  colunas: [-7, -17, -27, -37, -47],
  plataformaRaio: 1.1,
  plataformaAltura: 0.025,
});
// Barras de luz das estações (ambiente.js): dois filetes de 6 cm, 2,9 m de altura, ao lado e atrás de cada robô.
export const BARRAS = Object.freeze({ dx: 1.65, dz: -1.3, base: 0.1, topo: 3.0, meia: 0.03, brilho: 2.8 });

const N = SALA.colunas.length;
const PASSO_COLUNA = SALA.colunas[0] - SALA.colunas[1];
const f = (v) => v.toFixed(4);

// Funções comuns à casca e ao piso. `linha` é um filete com filtro de caixa (largura w, pegada f do pixel):
// nítido de perto e, de longe, some pela média em vez de serrilhar.
const COMUM = /* glsl */ `
const vec3 AMBAR = vec3(0.693, 0.296, 0.024);
const vec3 PAPEL = vec3(0.913, 0.871, 0.791);
const vec3 QUENTE = vec3(0.80, 0.50, 0.20);
const vec3 BASE = vec3(0.030, 0.023, 0.017);
const float XP = ${f(SALA.meiaLargura)}, YT = ${f(SALA.teto)}, ZFUNDO = ${f(SALA.fundo)}, ZFRENTE = ${f(SALA.frente)};
const float XC = ${f(SALA.colunaX)}, MC = ${f(SALA.colunaMeia)}, Z0C = ${f(SALA.colunas[0])}, PC = ${f(PASSO_COLUNA)};
const float RN = 1.71, CN = 2.65;
uniform float uTela;
float linhaF(float d, float w, float f) {
  f = max(f, 1e-5);
  return max(0.0, min(d + 0.5 * f, w) - max(d - 0.5 * f, -w)) / f;
}
float dentroF(float s, float f) { return clamp(0.5 - s / max(f, 1e-5), 0.0, 1.0); }
float caixa(vec2 p, vec2 meia) {
  vec2 d = abs(p) - meia;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
// Nicho com o contorno da porta (meia largura 1,71 m, arco centrado a 2,65 m); negativo dentro.
float arco(vec2 q) {
  vec2 a = vec2(abs(q.x), q.y - CN);
  return a.y > 0.0 ? length(a) - RN : max(a.x - RN, -q.y);
}
// Distância (em z) até a coluna mais próxima.
float dzColuna(float z) {
  float k = clamp(floor((Z0C - z) / PC + 0.5), 0.0, ${f(N - 1)});
  return z - (Z0C - PC * k);
}
vec3 paredeLateral(float z, float y, float f) {
  float k = clamp(floor((-4.5 - z) / 5.0 + 0.5), 0.0, 10.0);
  vec2 q = vec2(z + 4.5 + 5.0 * k, y);
  float s = arco(q);
  vec3 cor = BASE * (1.0 + 0.6 * exp(-y / 1.6));
  float meio = 1.0 - min(1.0, q.x * q.x / (RN * RN));
  vec3 nicho = BASE * 0.5 + QUENTE * 0.30 * exp(-y / 1.25) * (0.3 + 0.7 * meio);
  cor = mix(cor, nicho, dentroF(s, f));
  cor += QUENTE * 0.12 * linhaF(s, 0.012, f) * exp(-y / 2.2);
  cor += AMBAR * 1.8 * linhaF(y - 0.12, 0.012, f);
  cor += AMBAR * 0.16 * exp(-(YT - y) / 0.45);
  cor += PAPEL * 0.08 * uTela * exp(-abs(z + 58.0) / 7.0) * smoothstep(9.5, 1.0, y);
  return cor;
}
vec3 teto(float x, float z, float f) {
  vec3 cor = BASE * 0.55 + AMBAR * 0.15 * exp(-(XP - abs(x)) / 0.5);
  cor += QUENTE * 1.4 * linhaF(abs(x) - 3.6, 0.02, f) * smoothstep(-1.2, -2.5, z) * smoothstep(ZFUNDO + 1.0, ZFUNDO + 2.5, z);
  return cor;
}
vec3 fundo(float x, float y, float f) {
  float d = caixa(vec2(x, y - ${f(MUNDO.tela.posicao[1])}), vec2(${f(MUNDO.tela.largura / 2 + 0.3)}, ${f(MUNDO.tela.altura / 2 + 0.3)}));
  vec3 cor = BASE * 0.8 + QUENTE * (0.07 + 0.30 * uTela) * exp(-abs(d) / 1.3);
  cor += AMBAR * 1.8 * linhaF(y - 0.12, 0.012, f);
  cor += AMBAR * 0.16 * exp(-(YT - y) / 0.45);
  return cor;
}
vec3 coluna(float y, float dz, float f, float interna) {
  vec3 cor = BASE * 1.6 * (1.0 - 0.5 * smoothstep(1.0, 9.0, y)) + QUENTE * 0.28 * exp(-y / 0.7);
  cor += interna * AMBAR * 2.2 * linhaF(dz, 0.014, f) * smoothstep(0.25, 0.4, y) * smoothstep(9.5, 9.35, y);
  return cor;
}`;

const CASCA_VERTICE = /* glsl */ `
attribute float tipo;
varying vec3 vMundo;
varying vec3 vNormal;
varying float vTipo;
#include <fog_pars_vertex>
void main() {
  vec4 mundo = modelMatrix * vec4(position, 1.0);
  vMundo = mundo.xyz;
  vNormal = normal;
  vTipo = tipo;
  vec4 mvPosition = viewMatrix * mundo;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
// tipo: 0 parede lateral, 1 teto, 2 fundo, 3 coluna, 4 viga.
const CASCA_FRAGMENTO = /* glsl */ `
varying vec3 vMundo;
varying vec3 vNormal;
varying float vTipo;
#include <common>
#include <fog_pars_fragment>
${COMUM}
void main() {
  vec3 p = vMundo;
  vec3 fw = fwidth(p);
  vec3 cor;
  if (vTipo < 0.5) cor = paredeLateral(p.z, p.y, max(fw.y, fw.z));
  else if (vTipo < 1.5) cor = teto(p.x, p.z, fw.x);
  else if (vTipo < 2.5) cor = fundo(p.x, p.y, max(fw.x, fw.y));
  else if (vTipo < 3.5) cor = coluna(p.y, dzColuna(p.z), fw.z, step(0.5, -vNormal.x * sign(p.x)));
  else cor = BASE * 0.9 + step(vNormal.y, -0.5) * QUENTE * 1.2 * linhaF(dzColuna(p.z), 0.012, fw.z);
  gl_FragColor = vec4(cor, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

// Piso: MeshStandardMaterial (luzes das estações, sombra da chave) com juntas, frisos âmbar, halos das
// plataformas e o reflexo polido da casca somados por onBeforeCompile.
const PISO_PARS = /* glsl */ `
varying vec3 vMundoSala;
uniform float uReflexo;
uniform float uBarras;
uniform vec3 uPosBarras[4];
uniform vec3 uEstacoes[${ESTACOES.length}];
${COMUM}
vec3 reflexoSala(vec3 F, vec3 V, float dCam) {
  vec3 R = vec3(V.x, -V.y, V.z);
  float rx = abs(R.x) > 1e-5 ? R.x : 1e-5;
  float tx = (sign(rx) * XP - F.x) / rx;
  float tz = R.z < 0.0 ? (ZFUNDO - F.z) / R.z : (ZFRENTE - F.z) / max(R.z, 1e-5);
  float ty = (YT - F.y) / max(R.y, 1e-4);
  float t = min(min(tx, tz), ty);
  vec3 H = F + t * R;
  float pegada = 0.0011 * (dCam + t) + 0.012 + 0.03 * t;
  vec3 c = ty <= t ? teto(H.x, H.z, pegada) : tx <= t ? paredeLateral(H.z, H.y, pegada) : R.z < 0.0 ? fundo(H.x, H.y, pegada) : BASE;
  float xi = sign(rx) * (XC - MC);
  float tc = (xi - F.x) / rx;
  if (abs(F.x) < XC - MC && tc > 0.0 && tc < t) {
    vec3 C = F + tc * R;
    float dz = dzColuna(C.z);
    if (abs(dz) < MC && C.y < YT) { c = coluna(C.y, dz, 0.0011 * (dCam + tc) + 0.012 + 0.03 * tc, 1.0); t = tc; }
  }
  vec2 r2 = R.xz;
  float rr = max(dot(r2, r2), 1e-6);
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uBarras) break;
    vec2 b = uPosBarras[i].xy;
    float tb = dot(b - F.xz, r2) / rr;
    if (tb <= 0.0 || tb > t) continue;
    float yb = tb * R.y;
    float d = length(F.xz + tb * r2 - b);
    c += AMBAR * uPosBarras[i].z * linhaF(d, ${f(BARRAS.meia)}, 0.0011 * (dCam + tb) + 0.004 + 0.006 * tb)
      * smoothstep(${f(BARRAS.base - 0.02)}, ${f(BARRAS.base + 0.1)}, yb) * smoothstep(${f(BARRAS.topo + 0.05)}, ${f(BARRAS.topo - 0.1)}, yb);
  }
  #ifdef FOG_EXP2
  c *= exp(-fogDensity * fogDensity * t * t);
  #endif
  return c;
}`;
const PISO_JUNTAS = /* glsl */ `
vec3 fwSala = fwidth(vMundoSala);
float zSala = vMundoSala.z - ZFRENTE;
float juntaSala = max(linhaF(vMundoSala.x - 0.6 - 1.2 * floor((vMundoSala.x - 0.6) / 1.2 + 0.5), 0.003, fwSala.x),
  linhaF(zSala - 1.2 * floor(zSala / 1.2 + 0.5), 0.003, fwSala.z));
diffuseColor.rgb *= 1.0 - 0.5 * juntaSala;`;
const PISO_EMISSAO = /* glsl */ `
{
  vec3 F = vMundoSala;
  vec3 olho = F - cameraPosition;
  float dCam = length(olho);
  vec3 V = olho / dCam;
  float corredor = smoothstep(-1.2, -2.2, F.z) * smoothstep(ZFUNDO + 5.0, ZFUNDO + 6.5, F.z);
  vec3 e = AMBAR * 0.5 * linhaF(abs(F.x) - 3.6, 0.012, fwSala.x) * corredor;
  e += AMBAR * 0.3 * linhaF(dzColuna(F.z), 0.01, fwSala.z) * step(abs(F.x), XC);
  float pegadaR = length(fwSala.xz);
  for (int i = 0; i < ${ESTACOES.length}; i++) {
    float d = length(F.xz - uEstacoes[i].xy);
    if (d > ${f(SALA.plataformaRaio + 1.6)}) continue;
    float a = uEstacoes[i].z;
    e += AMBAR * (0.07 + 0.12 * a) * exp(-max(d - ${f(SALA.plataformaRaio)}, 0.0) / 0.22);
    e += AMBAR * (0.22 + 0.22 * a) * linhaF(d - ${f(SALA.plataformaRaio + 0.4)}, 0.006, pegadaR);
  }
  float fresnel = 0.04 + 0.96 * pow(1.0 - clamp(-V.y, 0.0, 1.0), 5.0);
  if (uReflexo * fresnel > 0.045) e += reflexoSala(F, V, dCam) * fresnel * uReflexo;
  totalEmissiveRadiance += e;
}`;

// Plataformas: disco de pedra escura polida com a borda acesa (mais forte na estação em destaque).
// O tampo pega um pouco da luz da borda (mais perto dela, mais quente).
const PLATAFORMA_VERTICE_PARS = /* glsl */ `
attribute float aro;
uniform float uAtivo[${ESTACOES.length}];
varying float vAro;
varying float vTampo;`;
const PLATAFORMA_VERTICE = /* glsl */ `
float ativo = uAtivo[gl_InstanceID];
vAro = aro * (1.1 + 1.1 * ativo);
vTampo = (1.0 - aro) * (0.035 + 0.045 * ativo) * smoothstep(${f(SALA.plataformaRaio * 0.45)}, ${f(SALA.plataformaRaio)}, length(position.xz));`;
const PLATAFORMA_EMISSAO = /* glsl */ `
totalEmissiveRadiance += vec3(0.693, 0.296, 0.024) * (vAro + vTampo);`;

/** Peça plana da casca, já no mundo, com o tipo de superfície num atributo. */
function peca(geometria, tipo) {
  geometria.deleteAttribute('uv');
  geometria.setAttribute('tipo', new THREE.BufferAttribute(new Float32Array(geometria.attributes.position.count).fill(tipo), 1));
  return geometria;
}

/**
 * Cria a arquitetura da sala dentro de `grupo`. Reflexos e luzes da casca não dependem das luzes da cena.
 * @param {{ cena: THREE.Scene, grupo: THREE.Group, qualidade?: string }} opcoes
 * @returns {{ atualizar: (tempo: number, p: number) => void, definirQualidade: (nivel: string) => void,
 *   info: () => object, descartar: () => void }}
 */
export function criarSala({ cena, grupo, qualidade = 'alto' }) {
  const { meiaLargura: XP, teto: YT, frente: ZF, fundo: ZB } = SALA;
  const comprimento = ZF - ZB;
  const zMeio = (ZF + ZB) / 2;
  const geometrias = [];
  const materiais = [];
  const guardar = (lista) => (x) => { lista.push(x); return x; };
  const geo = guardar(geometrias);
  const mat = guardar(materiais);

  // 1. Casca: paredes, teto, fundo, colunas e vigas numa geometria só, com um ShaderMaterial (com névoa).
  const pecas = [
    peca(new THREE.PlaneGeometry(comprimento, YT).rotateY(Math.PI / 2).translate(-XP, YT / 2, zMeio), 0),
    peca(new THREE.PlaneGeometry(comprimento, YT).rotateY(-Math.PI / 2).translate(XP, YT / 2, zMeio), 0),
    peca(new THREE.PlaneGeometry(2 * XP, comprimento).rotateX(Math.PI / 2).translate(0, YT, zMeio), 1),
    peca(new THREE.PlaneGeometry(2 * XP, YT).translate(0, YT / 2, ZB), 2),
  ];
  for (const z of SALA.colunas) {
    for (const lado of [-1, 1]) {
      pecas.push(peca(new THREE.BoxGeometry(2 * SALA.colunaMeia, YT, 2 * SALA.colunaMeia).translate(lado * SALA.colunaX, YT / 2, z), 3));
    }
    pecas.push(peca(new THREE.BoxGeometry(2 * XP, 0.5, 2 * SALA.colunaMeia).translate(0, YT - 0.25, z), 4));
  }
  const uniformesCasca = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTela: { value: 0 } }]);
  const casca = new THREE.Mesh(
    geo(mergeGeometries(pecas)),
    mat(new THREE.ShaderMaterial({ uniforms: uniformesCasca, vertexShader: CASCA_VERTICE, fragmentShader: CASCA_FRAGMENTO, fog: true })),
  );
  for (const g of pecas) g.dispose();
  casca.name = 'sala-casca';
  grupo.add(casca);

  // 2. Piso: pedra escura polida (recebe a sombra da chave e as luzes das estações).
  // O piso reflete as barras da estação atual e da seguinte (as de trás da câmera não aparecem no reflexo e as mais
  // distantes somem na névoa): quatro por pixel em vez de oito.
  const barras = ESTACOES.map(({ posicao: [x, , z] }) => [-1, 1].map((l) => new THREE.Vector3(x + l * BARRAS.dx, z + BARRAS.dz, BARRAS.brilho)));
  const barrasVisiveis = [0, 1, 2, 3].map(() => new THREE.Vector3());
  const estacoes = ESTACOES.map(({ posicao: [x, , z] }) => new THREE.Vector3(x, z, 0));
  const uniformesPiso = { uReflexo: { value: 1 }, uBarras: { value: 0 }, uPosBarras: { value: barrasVisiveis }, uEstacoes: { value: estacoes }, uTela: uniformesCasca.uTela };
  let barrasLigadas = true;
  const ambiente = cena.environment ?? null;
  const pisoMat = mat(new THREE.MeshStandardMaterial({ color: 0x2a241d, roughness: 0.42, metalness: 0, envMap: ambiente, envMapIntensity: 0 }));
  pisoMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniformesPiso);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMundoSala;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvMundoSala = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${PISO_PARS}\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${PISO_JUNTAS}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.85, juntaSala);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${PISO_EMISSAO}`);
  };
  pisoMat.customProgramCacheKey = () => 'sala-piso';
  const piso = new THREE.Mesh(geo(new THREE.PlaneGeometry(2 * XP, comprimento).rotateX(-Math.PI / 2).translate(0, 0, zMeio)), pisoMat);
  piso.name = 'sala-piso';
  piso.receiveShadow = true;
  grupo.add(piso);

  // 3. Plataformas (uma instância por estação): a borda acende e fica mais forte na estação em destaque.
  const geoPlataforma = geo(new THREE.CylinderGeometry(SALA.plataformaRaio, SALA.plataformaRaio, SALA.plataformaAltura, 72, 1, false));
  geoPlataforma.translate(0, SALA.plataformaAltura / 2, 0);
  {
    // Lateral (grupo 0) acesa; tampo e fundo não.
    const aro = new Float32Array(geoPlataforma.attributes.position.count);
    const lateral = geoPlataforma.groups[0];
    const indice = geoPlataforma.index;
    for (let i = lateral.start; i < lateral.start + lateral.count; i++) aro[indice.getX(i)] = 1;
    geoPlataforma.setAttribute('aro', new THREE.BufferAttribute(aro, 1));
    geoPlataforma.clearGroups();
  }
  const ativos = { value: ESTACOES.map(() => 0) };
  const plataformaMat = mat(new THREE.MeshStandardMaterial({ color: 0x2e2820, roughness: 0.3, metalness: 0, envMap: ambiente, envMapIntensity: 0 }));
  plataformaMat.onBeforeCompile = (shader) => {
    shader.uniforms.uAtivo = ativos;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${PLATAFORMA_VERTICE_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${PLATAFORMA_VERTICE}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vAro;\nvarying float vTampo;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${PLATAFORMA_EMISSAO}`);
  };
  plataformaMat.customProgramCacheKey = () => 'sala-plataforma';
  const plataformas = new THREE.InstancedMesh(geoPlataforma, plataformaMat, ESTACOES.length);
  plataformas.name = 'sala-plataformas';
  plataformas.receiveShadow = true;
  {
    const m = new THREE.Matrix4();
    ESTACOES.forEach(({ posicao: [x, , z] }, i) => plataformas.setMatrixAt(i, m.makeTranslation(x, 0, z)));
    plataformas.instanceMatrix.needsUpdate = true;
    plataformas.computeBoundingSphere();
  }
  grupo.add(plataformas);

  let descartado = false;
  let nivel = qualidade;
  function definirQualidade(novo) {
    if (descartado) return;
    nivel = novo;
    // No baixo o piso não reflete (fica o brilho difuso das luzes); no médio reflete sem as barras.
    uniformesPiso.uReflexo.value = novo === 'baixo' ? 0 : 1;
    barrasLigadas = novo === 'alto';
  }
  // Brilho do reflexo das barras no piso, por estação (ambiente.js baixa o da estação com o holofote aceso).
  function definirBrilhoBarras(valores) {
    barras.forEach((par, i) => { for (const b of par) b.z = BARRAS.brilho * (valores?.[i] ?? 1); });
  }
  definirQualidade(qualidade);

  function atualizar(_tempo, p) {
    if (descartado) return;
    const valor = Number.isFinite(p) ? p : 0;
    // O halo do telão acompanha a abertura dele: acende no trecho do telão e apaga junto com ele na vitrine.
    const apagando = TRECHOS.vitrine ? suave(local(local(valor, TRECHOS.vitrine), [0, 0.1])) : 0;
    uniformesCasca.uTela.value = suave(local(valor, TRECHOS.tela)) * (1 - apagando);
    const trecho = trechoDe(valor);
    const depoisDosRobos = trecho === 'tela' || trecho === 'vitrine';
    const atual = depoisDosRobos ? ESTACOES.length - 1 : Math.max(0, ESTACOES.findIndex((e) => e.id === trecho));
    const perto = barras.slice(atual, atual + 2).flat();
    perto.forEach((b, i) => barrasVisiveis[i].copy(b));
    uniformesPiso.uBarras.value = barrasLigadas ? perto.length : 0;
    ESTACOES.forEach((e, i) => {
      const t = local(valor, TRECHOS[e.id]);
      const a = t > 0 && t < 1 ? suave(Math.min(1, t / 0.3)) * (1 - suave(Math.max(0, (t - 0.85) / 0.15))) : 0;
      ativos.value[i] = a;
      estacoes[i].z = a;
    });
  }

  return {
    atualizar,
    definirQualidade,
    definirBrilhoBarras,
    info: () => ({ nivel, desenhos: 3, triangulos: [casca, piso].reduce((s, o) => s + o.geometry.index.count / 3, 0) + plataformas.count * geoPlataforma.index.count / 3 }),
    descartar() {
      if (descartado) return;
      descartado = true;
      casca.removeFromParent();
      piso.removeFromParent();
      plataformas.removeFromParent();
      plataformas.dispose();
      for (const g of geometrias) g.dispose();
      for (const m of materiais) m.dispose();
    },
  };
}
