// Holofote das estações da viagem 3D: a luz de produto que acende sobre o robô quando a câmera chega perto.
// - Chave: SpotLight branco quente (#F6F1E7) quase vertical, um pouco à frente (lado da câmera). Desenha capacete,
//   ombros e peito, deixa sombra sob o queixo e acende o círculo de luz na plataforma.
// - Recorte: SpotLight de trás, do lado oposto ao da câmera, que separa a silhueta do fundo escuro.
// - Estúdio: mapa de ambiente próprio das estações (softbox no alto, dois filetes atrás, rebatedor largo à frente).
//   É o que dá ao preto acetinado realces largos e macios; liga junto com o holofote.
// - Feixe e círculo: facho aditivo bem sutil no ar, do refletor até pouco acima da cabeça, e um círculo de luz
//   macio na plataforma, para ler a direção da luz.
// Dois desenhos a mais (feixe e círculo), nenhuma luz a mais que a versão anterior (chave e recorte já existiam).
import * as THREE from 'three';
import { ESTACOES, TRECHOS } from './roteiro.js';

const BRANCO_QUENTE = 0xf6f1e7;
// Intensidades no máximo do holofote, por robô (os pretos pedem mais luz e mais estúdio que o branco da Agenda).
// chave e recorte em candelas; estudio multiplica o mapa de ambiente; estacao multiplica a luz âmbar da estação.
export const PERFIS = {
  atendimento: { chave: 75, recorte: 20, estudio: 1.8, estacao: 0.3 },
  pagamento: { chave: 85, recorte: 22, estudio: 2.1, estacao: 0.3 },
  agenda: { chave: 40, recorte: 6, estudio: 0.3, estacao: 0.15 },
  rematricula: { chave: 48, recorte: 15, estudio: 1.3, estacao: 0.3 },
};
// Geometria do refletor em relação ao pé do robô (metros).
const ALTURA = 4.4, AVANCO = 0.8, ALVO_Y = 1.3, ABERTURA = 0.3;

// Softbox com centro mais claro e borda que cai devagar: o reflexo no acetinado vira gradiente, não retângulo.
const SOFTBOX_VERTICE = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const SOFTBOX_FRAGMENTO = `uniform vec3 uCor; varying vec2 vUv;
void main() { vec2 p = abs(vUv - .5) * 2.; float a = (1. - smoothstep(.35, 1., p.x)) * (1. - smoothstep(.35, 1., p.y));
  gl_FragColor = vec4(uCor * (.25 + .75 * a), 1.); }`;

/** Mapa de ambiente do estúdio (PMREM, mesmo tamanho do RoomEnvironment: troca sem recompilar programas). */
function criarEstudio(renderer) {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0.006, 0.005, 0.004);
  const plano = new THREE.PlaneGeometry(1, 1);
  const materiais = [];
  const painel = (cor, forca, [l, a], posicao, olhar) => {
    const m = new THREE.ShaderMaterial({ uniforms: { uCor: { value: new THREE.Color(cor).multiplyScalar(forca) } },
      vertexShader: SOFTBOX_VERTICE, fragmentShader: SOFTBOX_FRAGMENTO, side: THREE.DoubleSide });
    materiais.push(m);
    const malha = new THREE.Mesh(plano, m);
    malha.scale.set(l, a, 1);
    malha.position.fromArray(posicao);
    malha.lookAt(...olhar);
    cena.add(malha);
  };
  painel(BRANCO_QUENTE, 1, [6.4, 4.6], [0, 3.2, 1], [0, 0, 0]); // softbox no alto, um pouco à frente
  painel(0xf6e2c0, 1.5, [0.55, 3.4], [-2.5, 1.3, -2.3], [0, 1.3, 0]); // filetes de recorte atrás
  painel(0xf6e2c0, 1.5, [0.55, 3.4], [2.5, 1.3, -2.3], [0, 1.3, 0]);
  painel(BRANCO_QUENTE, 0.35, [12, 2.6], [0, 0.9, 4.2], [0, 0.9, 0]); // rebatedor largo à frente (brilho escuro do acetinado)
  painel(0xd9952b, 0.03, [9, 9], [0, -2.2, 0], [0, 0, 0]); // piso âmbar escuro (rebate de baixo)
  const pmrem = new THREE.PMREMGenerator(renderer);
  try { return pmrem.fromScene(cena, 0.02); } finally {
    pmrem.dispose(); plano.dispose();
    for (const m of materiais) m.dispose();
  }
}

const FEIXE_VERTICE = /* glsl */ `
varying vec3 vNormalV;
varying vec3 vPosV;
varying float vAltura;
void main() {
  vAltura = .5 - position.y;
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  vPosV = mv.xyz;
  vNormalV = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mv;
}`;
const FEIXE_FRAGMENTO = /* glsl */ `
uniform vec3 uCor;
uniform float uForca;
varying vec3 vNormalV;
varying vec3 vPosV;
varying float vAltura;
void main() {
  // Mais denso no meio do cone visto da câmera, some nas bordas, no refletor, no chão e rente à câmera.
  float centro = pow(abs(dot(normalize(vNormalV), normalize(-vPosV))), 3.);
  // Facho do refletor até pouco acima da cabeça: lê a direção da luz sem velar o robô.
  float ao_longo = smoothstep(0., .1, vAltura) * (1. - smoothstep(.45, .85, vAltura));
  float perto = smoothstep(1.6, 3.2, -vPosV.z);
  gl_FragColor = vec4(uCor * centro * ao_longo * perto * uForca, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Círculo de luz na plataforma: brilho aditivo macio onde o cone toca o chão.
const CIRCULO_VERTICE = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const CIRCULO_FRAGMENTO = /* glsl */ `
uniform vec3 uCor;
uniform float uForca;
varying vec2 vUv;
void main() {
  float r = length(vUv - .5) * 2.;
  gl_FragColor = vec4(uCor * exp(-r * r * 2.4) * (1. - smoothstep(.7, 1., r)) * uForca, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/**
 * @param {{ renderer: THREE.WebGLRenderer, cena: THREE.Scene, grupo: THREE.Group }} opcoes
 */
export function criarHolofote({ renderer, cena, grupo }) {
  const original = { mapa: cena.environment ?? null, intensidade: cena.environmentIntensity };
  const estudio = criarEstudio(renderer);
  const chave = new THREE.SpotLight(BRANCO_QUENTE, 0, 0, ABERTURA, 0.75, 2);
  chave.name = 'holofote-chave';
  chave.shadow.radius = 3.5;
  chave.shadow.bias = -0.0002;
  chave.shadow.normalBias = 0.02;
  chave.shadow.camera.near = 1;
  chave.shadow.camera.far = 10;
  chave.shadow.focus = 1;
  const recorte = new THREE.SpotLight(0xf6e2c0, 0, 6, 0.42, 0.6, 2);
  recorte.name = 'holofote-recorte';
  const feixeGeo = new THREE.CylinderGeometry(0.05, 1, 1, 40, 1, true);
  const feixeMat = new THREE.ShaderMaterial({
    uniforms: { uCor: { value: new THREE.Color(BRANCO_QUENTE) }, uForca: { value: 0 } },
    vertexShader: FEIXE_VERTICE, fragmentShader: FEIXE_FRAGMENTO,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const feixe = new THREE.Mesh(feixeGeo, feixeMat);
  feixe.name = 'holofote-feixe';
  feixe.frustumCulled = false;
  feixe.visible = false;
  const circuloGeo = new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2);
  const circuloMat = new THREE.ShaderMaterial({
    uniforms: { uCor: feixeMat.uniforms.uCor, uForca: { value: 0 } },
    vertexShader: CIRCULO_VERTICE, fragmentShader: CIRCULO_FRAGMENTO,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const circulo = new THREE.Mesh(circuloGeo, circuloMat);
  circulo.name = 'holofote-circulo';
  circulo.visible = false;
  grupo.add(chave, chave.target, recorte, recorte.target, feixe, circulo);

  const perfis = structuredClone(PERFIS);
  const direcao = new THREE.Vector3(0, 0, 1), lado = new THREE.Vector3(), eixo = new THREE.Vector3();
  const abaixo = new THREE.Vector3(0, -1, 0);
  let forca = 0, perfil = perfis.atendimento, estacao = -1, descartado = false;

  /** Coloca o holofote sobre `alvo` (pé do robô); `olho` é onde a câmera para na estação (frente da luz). */
  function destacar(alvo, valor = 1, olho = null) {
    if (descartado) return;
    forca = alvo ? THREE.MathUtils.clamp(Number.isFinite(valor) ? valor : 0, 0, 1) : 0;
    if (!alvo) { estacao = -1; return; }
    estacao = ESTACOES.findIndex((e) => Math.abs(e.posicao[0] - alvo.x) < 0.01 && Math.abs(e.posicao[2] - alvo.z) < 0.01);
    perfil = perfis[ESTACOES[estacao]?.id] ?? perfis.atendimento;
    if (olho) direcao.set(olho.x - alvo.x, 0, olho.z - alvo.z);
    else direcao.set(0, 0, 1);
    if (direcao.lengthSq() < 1e-6) direcao.set(0, 0, 1);
    direcao.normalize();
    lado.set(direcao.z, 0, -direcao.x);
    // Chave alta e um pouco à frente: luz de cima que ainda alcança o peito, com sombra sob o queixo.
    chave.position.set(alvo.x, alvo.y + ALTURA, alvo.z).addScaledVector(direcao, AVANCO);
    chave.target.position.set(alvo.x, alvo.y + ALVO_Y, alvo.z).addScaledVector(direcao, 0.08);
    // Recorte de trás, do lado oposto ao da câmera, mirando ombros e capacete.
    recorte.position.set(alvo.x, alvo.y + 3.2, alvo.z).addScaledVector(direcao, -1.9).addScaledVector(lado, -0.7);
    recorte.target.position.set(alvo.x, alvo.y + 1.45, alvo.z);
    // Feixe ao longo do eixo da chave, do refletor até o chão.
    eixo.subVectors(chave.target.position, chave.position).normalize();
    const comprimento = (chave.position.y - alvo.y) / Math.max(0.2, -eixo.y);
    feixe.position.copy(chave.position).addScaledVector(eixo, comprimento / 2);
    feixe.quaternion.setFromUnitVectors(abaixo, eixo);
    const raio = comprimento * Math.tan(ABERTURA) * 0.6;
    feixe.scale.set(raio, comprimento, raio);
    // Círculo centrado no robô (5 mm acima do tampo da plataforma).
    circulo.position.set(alvo.x, alvo.y + 0.03, alvo.z);
  }

  function atualizar(p) {
    if (descartado) return;
    // O close estreito vê de frente o peito do Atendimento, que recebe mais luz que no enquadramento horizontal.
    const retratoAtendimento = renderer.domElement.clientWidth / renderer.domElement.clientHeight < 0.8 && estacao === 0;
    chave.intensity = forca * perfil.chave * (retratoAtendimento ? 0.65 : 1);
    recorte.intensity = forca * perfil.recorte;
    feixeMat.uniforms.uForca.value = forca * 0.1;
    circuloMat.uniforms.uForca.value = forca * 0.16;
    feixe.visible = circulo.visible = forca > 0.002;
    // Estúdio só nas estações dos robôs e enquanto o holofote da Rematrícula ainda apaga no recuo; porta, telão e
    // o que vem depois seguem com o ambiente original, como aprovados. Nas duas viradas a câmera está longe de todo
    // robô e a intensidade está no mínimo: a troca não aparece.
    // Sem mapa de ambiente na cena (laboratório do ambiente), não há o que trocar: materiais sem envMap próprio,
    // como o piso de lá, passariam a refletir o estúdio.
    const nasEstacoes = original.mapa !== null && p >= TRECHOS.atendimento[0] && (p < TRECHOS.tela[0] || forca > 0);
    cena.environment = nasEstacoes ? estudio.texture : original.mapa;
    cena.environmentIntensity = nasEstacoes ? original.intensidade + forca * perfil.estudio * (retratoAtendimento ? 0.75 : 1) : original.intensidade;
  }

  /** `nivel`: configuração do nível de qualidade (roteiro.js QUALIDADE); `sombras` é o lado do mapa (0 = sem). */
  function definirSombras(nivel) {
    if (descartado) return;
    chave.shadow.map?.dispose();
    chave.shadow.map = null;
    chave.shadow.mapPass?.dispose();
    chave.shadow.mapPass = null;
    chave.shadow.mapSize.setScalar(nivel.sombras || 1);
    chave.shadow.needsUpdate = true;
    chave.castShadow = nivel.sombras > 0;
  }

  return {
    chave, recorte, feixe, circulo, perfis, destacar, atualizar, definirSombras,
    /** Quanto a luz âmbar da estação `i` fica no máximo do holofote (o branco quente domina o robô). */
    fatorEstacao: (i) => (i === estacao ? 1 - forca * (1 - perfil.estacao) : 1),
    info: () => ({ forca, estacao, chave: chave.intensity, recorte: recorte.intensity, estudio: cena.environmentIntensity }),
    descartar() {
      if (descartado) return;
      descartado = true;
      for (const o of [chave, chave.target, recorte, recorte.target, feixe, circulo]) o.removeFromParent();
      chave.dispose();
      recorte.dispose();
      for (const r of [feixeGeo, feixeMat, circuloGeo, circuloMat]) r.dispose();
      if (cena.environment === estudio.texture) cena.environment = original.mapa;
      cena.environmentIntensity = original.intensidade;
      estudio.dispose();
    },
  };
}
