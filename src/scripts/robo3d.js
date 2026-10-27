// Robô do Agente de Atendimento em 3D (página de teste): GLB com esqueleto humanoide do Meshy.
// O corpo usa um quadro fixo do clipe Phone_Call_Gesture (peso numa perna, braço esquerdo solto,
// cabeça inclinada); o braço direito é posto em código (IK de dois ossos) e o progresso p (0 a 1)
// leva o celular da mão à frente da cintura até a lateral do capacete, com a câmera girando devagar
// em volta e, no fim, chegando perto da ligação. Sem ossos de dedo no esqueleto, os dedos da mão
// direita são dobrados uma vez na carga (deformação dos vértices) para segurar o celular.
// Renderiza só quando p ou o tamanho mudam, sem loop contínuo e sem o mixer avançar sozinho.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const GRAFITE = 0x17140f;
const AMBAR = 0xd9952b;
const MODELO = '/media/3d/robo-atendimento.glb';
// Quadro do clipe usado como pose do corpo (segundos).
const T_POSE = 6.8;

// ponytail: medidas fixas deste GLB (tiradas dos vértices de cada osso); outro robô precisa medi-las de novo.
// No espaço local do osso da mão direita, em centímetros: dedos em +Y, PALMA é a normal da palma e
// LADO aponta para o polegar. ORELHA é um ponto da lateral direita do capacete (espaço do osso Head).
const PALMA = new THREE.Vector3(-0.56, 0, 0.83).normalize();
const DEDOS = new THREE.Vector3(0, 1, 0);
const LADO = new THREE.Vector3().crossVectors(DEDOS, PALMA);
const ORELHA = new THREE.Vector3(-11.9, 9.8, 3.5);
// Dobra dos dedos: dos nós (y = NOS) até a ponta, um arco de raio RAIO_DOBRA para o lado da palma em
// volta da linha neutra N = NEUTRA (meio da espessura do dedo); a ponta gira cerca de 105 graus.
const NOS = 11.5;
const RAIO_DOBRA = 4.3;
const NEUTRA = -0.2;
// Celular deitado sobre a palma, atravessado na mão (comprimento no sentido de LADO), centrado na
// altura do meio da palma e deslocado para o mindinho: na pose final essa ponta sobra para a frente,
// rumo ao visor, e fica à vista da câmera.
const CELULAR_Y = 7;
const CELULAR_LADO = -4.5;
// Meias medidas do celular em metros (largura, comprimento, espessura) e folga até o capacete.
const MEIO = new THREE.Vector3(0.037, 0.076, 0.0042);
const FOLGA = 0.0015;
// Direção do cotovelo no mundo (o robô olha para +Z, o lado direito dele é -X).
const POLO_INICIO = new THREE.Vector3(-0.3, -0.3, -0.6);
const POLO_FIM = new THREE.Vector3(-0.7, -0.7, 0.15);

const suave = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Sombra de contato: disco com degradê radial, sem mapa de sombras. */
function texturaSombra() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,0.75)');
  g.addColorStop(0.5, 'rgba(0,0,0,0.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Celular fino, em metros, com a tela voltada para +Z: aro de metal claro de cantos arredondados
 *  (o contorno aparece contra o capacete preto) e uma placa de vidro preto um pouco mais espessa,
 *  que forma a tela na frente e as costas atrás. */
function celular() {
  const grupo = new THREE.Group();
  const aro = new THREE.Mesh(
    new RoundedBoxGeometry(MEIO.x * 2, MEIO.y * 2, 0.008, 3, 0.0035),
    new THREE.MeshStandardMaterial({ color: 0x8a847b, roughness: 0.32, metalness: 1 }),
  );
  const vidro = new THREE.Mesh(
    new RoundedBoxGeometry(MEIO.x * 2 - 0.004, MEIO.y * 2 - 0.004, MEIO.z * 2, 2, 0.003),
    new THREE.MeshStandardMaterial({ color: 0x0c0b0a, roughness: 0.12, metalness: 0.2 }),
  );
  grupo.add(aro, vidro);
  return grupo;
}

/** Dobra os dedos da mão (vértices presos só ao osso, além dos nós) para o lado da palma, no espaço
 *  do osso na pose de ligação; posições e normais quantizadas viram float para receber a dobra. */
function curvarDedos(malha, osso) {
  const geo = malha.geometry;
  const indice = malha.skeleton.bones.indexOf(osso);
  if (indice < 0) return;
  for (const nome of ['position', 'normal']) {
    const a = geo.getAttribute(nome);
    if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) continue;
    const f = new Float32Array(a.count * 3);
    for (let k = 0; k < a.count; k++) {
      f[k * 3] = a.getX(k);
      f[k * 3 + 1] = a.getY(k);
      f[k * 3 + 2] = a.getZ(k);
    }
    geo.setAttribute(nome, new THREE.BufferAttribute(f, 3));
  }
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const juntas = geo.getAttribute('skinIndex');
  const pesos = geo.getAttribute('skinWeight');
  const paraOsso = malha.skeleton.boneInverses[indice].clone().multiply(malha.bindMatrix);
  const deOsso = paraOsso.clone().invert();
  const nParaOsso = new THREE.Matrix3().getNormalMatrix(paraOsso);
  const nDeOsso = new THREE.Matrix3().getNormalMatrix(deOsso);
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    let peso = 0;
    for (let k = 0; k < 4; k++) if (juntas.getComponent(i, k) === indice) peso += pesos.getComponent(i, k);
    if (peso < 0.99) continue;
    v.fromBufferAttribute(pos, i).applyMatrix4(paraOsso);
    const s = v.y - NOS;
    if (s <= 0) continue;
    const l = v.dot(LADO);
    const raio = RAIO_DOBRA - (v.dot(PALMA) - NEUTRA);
    const fi = s / RAIO_DOBRA;
    const cos = Math.cos(fi);
    const sen = Math.sin(fi);
    v.copy(LADO).multiplyScalar(l)
      .addScaledVector(DEDOS, NOS + raio * sen)
      .addScaledVector(PALMA, NEUTRA + RAIO_DOBRA - raio * cos)
      .applyMatrix4(deOsso);
    pos.setXYZ(i, v.x, v.y, v.z);
    n.fromBufferAttribute(nor, i).applyMatrix3(nParaOsso).normalize();
    const nl = n.dot(LADO);
    const ny = n.y;
    const nn = n.dot(PALMA);
    n.copy(LADO).multiplyScalar(nl)
      .addScaledVector(DEDOS, ny * cos - nn * sen)
      .addScaledVector(PALMA, ny * sen + nn * cos)
      .applyMatrix3(nDeOsso).normalize();
    nor.setXYZ(i, n.x, n.y, n.z);
  }
}

/** Quaternion que leva os eixos locais da mão (dedos em +Y, palma em PALMA) para dedos e palma no mundo. */
function orientacaoDaMao(dedos, palma) {
  const y = dedos.clone().normalize();
  const n = palma.clone().addScaledVector(y, -palma.dot(y)).normalize();
  const mundo = new THREE.Matrix4().makeBasis(y, n, new THREE.Vector3().crossVectors(y, n));
  const local = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 1, 0),
    PALMA,
    new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), PALMA),
  );
  return new THREE.Quaternion().setFromRotationMatrix(mundo.multiply(local.transpose()));
}

/** Gira o osso no mundo por q (pré-multiplica no espaço do pai). */
function girarNoMundo(osso, q) {
  const pai = osso.parent.getWorldQuaternion(new THREE.Quaternion());
  osso.quaternion.premultiply(pai.clone().invert().multiply(q).multiply(pai));
  osso.updateMatrixWorld(true);
}

/** Aponta o osso (filho em +Y local) para o ponto alvo com a menor rotação. */
function apontar(osso, filho, alvo) {
  const de = osso.getWorldPosition(new THREE.Vector3());
  const atual = filho.getWorldPosition(new THREE.Vector3()).sub(de).normalize();
  const desejado = alvo.clone().sub(de).normalize();
  girarNoMundo(osso, new THREE.Quaternion().setFromUnitVectors(atual, desejado));
}

export function montarRobo(palco, { aoFalhar } = {}) {
  const celularEstreito = matchMedia('(max-width: 47.99rem)').matches;
  // Lança erro se o WebGL não abrir; quem chama cai no palco estático.
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  // ponytail: teto de pixel ratio fixo; baixar para 1 se algum aparelho real engasgar.
  renderer.setPixelRatio(Math.min(devicePixelRatio, celularEstreito ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const tela = renderer.domElement;
  tela.setAttribute('aria-hidden', 'true');
  palco.appendChild(tela);

  let descartado = false;
  const perdeuContexto = (e) => aoFalhar?.(e);
  tela.addEventListener('webglcontextlost', perdeuContexto);

  const cena = new THREE.Scene();
  cena.background = new THREE.Color(GRAFITE);
  // Chão grafite que some na névoa atrás do robô (sem linha de horizonte).
  cena.fog = new THREE.Fog(GRAFITE, 6, 10);

  // O alvo do PMREM é guardado para o descarte; a sala temporária sai logo depois de assada.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const sala = new RoomEnvironment();
  const alvoAmbiente = pmrem.fromScene(sala, 0.04);
  sala.dispose();
  pmrem.dispose();
  cena.environment = alvoAmbiente.texture;
  cena.environmentIntensity = 0.32;

  // Chave quente pela frente, dois recortes por trás (papel e âmbar) para o preto não sumir no grafite.
  const chave = new THREE.DirectionalLight(0xfff1dc, 2.2);
  chave.position.set(-2.5, 4, 4);
  const recorte = new THREE.DirectionalLight(0xf6f1e7, 3.2);
  recorte.position.set(3, 3, -3.5);
  const recorteAmbar = new THREE.DirectionalLight(AMBAR, 2.6);
  recorteAmbar.position.set(-3.5, 2, -3);
  const preenchimento = new THREE.HemisphereLight(0xf6f1e7, 0x17140f, 0.35);
  cena.add(chave, recorte, recorteAmbar, preenchimento);

  const chao = new THREE.Mesh(
    new THREE.CircleGeometry(12, 48),
    // Lambert: sem brilho especular dos recortes de trás no chão.
    new THREE.MeshLambertMaterial({ color: 0x15120e }),
  );
  chao.rotation.x = -Math.PI / 2;
  const sombra = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.4),
    new THREE.MeshBasicMaterial({ map: texturaSombra(), transparent: true, depthWrite: false }),
  );
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = 0.002;
  cena.add(chao, sombra);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
  const meiaTan = Math.tan(THREE.MathUtils.degToRad(30 / 2));
  let distancia = 6;
  let p = 0;
  let modelo = null;
  let mixer = null;
  let braco = null;
  let malha = null;
  let encaixe = null;
  let altura = 1.8;
  // Centro do peito na pose fixa: o corpo pende para o lado do celular, e a aproximação mira nele.
  const peito = new THREE.Vector3();

  /** Prepara o IK do braço direito a partir da pose fixa do corpo. */
  function prepararBraco() {
    const osso = (nome) => modelo.getObjectByName(nome);
    const ombro = osso('RightArm');
    const cotovelo = osso('RightForeArm');
    const mao = osso('RightHand');
    const cabeca = osso('Head');
    if (!ombro || !cotovelo || !mao || !cabeca || !malha) return null;
    modelo.updateMatrixWorld(true);
    const escala = mao.getWorldScale(new THREE.Vector3()).x;
    const qCabeca = cabeca.getWorldQuaternion(new THREE.Quaternion());
    const S = ombro.getWorldPosition(new THREE.Vector3());

    // Vértices da malha presos a um osso (peso mínimo), na pose atual, no mundo.
    const indiceMao = malha.skeleton.bones.indexOf(mao);
    const indiceCabeca = malha.skeleton.bones.indexOf(cabeca);
    const juntas = malha.geometry.getAttribute('skinIndex');
    const pesos = malha.geometry.getAttribute('skinWeight');
    const pesoEm = (i, osso) => {
      let w = 0;
      for (let k = 0; k < 4; k++) if (juntas.getComponent(i, k) === osso) w += pesos.getComponent(i, k);
      return w;
    };
    const verticesMao = new Set();
    const verticesCabeca = [];
    for (let i = 0; i < juntas.count; i++) {
      if (pesoEm(i, indiceMao) > 0) verticesMao.add(i);
      if (pesoEm(i, indiceCabeca) > 0.5) verticesCabeca.push(i);
    }
    const noMundo = (i, v = new THREE.Vector3()) => malha.localToWorld(malha.getVertexPosition(i, v));
    const capacete = verticesCabeca.map((i) => noMundo(i));
    // Triângulos da mão (os três vértices presos a ela), para a medida do encaixe.
    const indices = malha.geometry.index.array;
    const triangulosMao = [];
    for (let t = 0; t < indices.length; t += 3) {
      if (verticesMao.has(indices[t]) && verticesMao.has(indices[t + 1]) && verticesMao.has(indices[t + 2]))
        triangulosMao.push(indices[t], indices[t + 1], indices[t + 2]);
    }

    // Celular no espaço da mão: comprimento no sentido do polegar, tela para o lado da palma e costas
    // logo acima do ponto mais alto da palma e do polegar sob ele (já com os dedos dobrados).
    const qCelular = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(DEDOS.clone().negate(), LADO, PALMA),
    );
    const paraOsso = malha.skeleton.boneInverses[indiceMao].clone().multiply(malha.bindMatrix);
    let palmaAlta = -Infinity;
    const v = new THREE.Vector3();
    for (const i of verticesMao) {
      v.fromBufferAttribute(malha.geometry.getAttribute('position'), i).applyMatrix4(paraOsso);
      if (Math.abs(v.y - CELULAR_Y) < MEIO.x * 100 + 0.5 && Math.abs(v.dot(LADO) - CELULAR_LADO) < MEIO.y * 100 + 0.5)
        palmaAlta = Math.max(palmaAlta, v.dot(PALMA));
    }
    const celularNaMao = LADO.clone().multiplyScalar(CELULAR_LADO)
      .addScaledVector(DEDOS, CELULAR_Y)
      .addScaledVector(PALMA, palmaAlta + MEIO.z * 100 + 0.2);

    // Fim: palma voltada para o centro do capacete, dedos para cima e um pouco para a frente; o
    // celular encosta a tela na lateral do capacete (o ponto mais saliente sob ele, com FOLGA).
    const qFim = orientacaoDaMao(
      new THREE.Vector3(0, 1, 0.15),
      new THREE.Vector3(1, 0, 0).applyQuaternion(qCabeca),
    );
    const qCelularFim = qFim.clone().multiply(qCelular);
    const [eu, ev, en] = [0, 1, 2].map((k) => new THREE.Vector3().setComponent(k, 1).applyQuaternion(qCelularFim));
    const ancora = cabeca.localToWorld(ORELHA.clone());
    let saliente = Infinity;
    for (const p of capacete) {
      const d = p.clone().sub(ancora);
      if (Math.abs(d.dot(eu)) < MEIO.x && Math.abs(d.dot(ev)) < MEIO.y) saliente = Math.min(saliente, d.dot(en));
    }
    const celularFim = ancora.addScaledVector(en, (Number.isFinite(saliente) ? saliente : 0) - FOLGA - MEIO.z);
    const pulsoFim = celularFim.clone().sub(celularNaMao.clone().multiplyScalar(escala).applyQuaternion(qFim));
    // Início: antebraço à frente da cintura, palma para cima, como quem olha a chamada chegando.
    const qInicio = orientacaoDaMao(new THREE.Vector3(0.35, 0.05, 0.94), new THREE.Vector3(0, 1, -0.2));
    const pulsoInicio = S.clone().add(new THREE.Vector3(0.01, -0.27, 0.22));
    // O caminho passa pela frente do peito para a mão não atravessar o corpo.
    const controle = S.clone().add(new THREE.Vector3(-0.05, 0, 0.3));
    return {
      ombro, cotovelo, mao, S, qInicio, qFim, pulsoInicio, pulsoFim, controle, celularNaMao, qCelular,
      noMundo, verticesCabeca, triangulosMao,
      base: [ombro, cotovelo, mao].map((o) => o.quaternion.clone()),
      a: ombro.getWorldPosition(new THREE.Vector3()).distanceTo(cotovelo.getWorldPosition(new THREE.Vector3())),
      b: cotovelo.getWorldPosition(new THREE.Vector3()).distanceTo(mao.getWorldPosition(new THREE.Vector3())),
    };
  }

  /** IK de dois ossos com polo (cotovelo para baixo e para fora) e mão orientada no mundo. */
  function posarBraco(s) {
    const { ombro, cotovelo, mao, S, a, b } = braco;
    [ombro, cotovelo, mao].forEach((o, i) => o.quaternion.copy(braco.base[i]));
    ombro.updateMatrixWorld(true);
    const u = 1 - s;
    const pulso = braco.pulsoInicio.clone().multiplyScalar(u * u)
      .addScaledVector(braco.controle, 2 * u * s)
      .addScaledVector(braco.pulsoFim, s * s);
    const qMao = braco.qInicio.clone().slerp(braco.qFim, s);

    const d = pulso.clone().sub(S);
    const c = THREE.MathUtils.clamp(d.length(), Math.abs(a - b) + 1e-3, a + b - 1e-3);
    d.normalize();
    // Cotovelo para trás com o braço solto; para fora e para baixo com o celular na orelha.
    const polo = new THREE.Vector3().lerpVectors(POLO_INICIO, POLO_FIM, s);
    polo.addScaledVector(d, -polo.dot(d)).normalize();
    const cosA = (a * a + c * c - b * b) / (2 * a * c);
    const E = S.clone().addScaledVector(d, a * cosA).addScaledVector(polo, a * Math.sqrt(Math.max(0, 1 - cosA * cosA)));
    apontar(ombro, cotovelo, E);
    apontar(cotovelo, mao, S.clone().addScaledVector(d, c));
    const pai = cotovelo.getWorldQuaternion(new THREE.Quaternion());
    mao.quaternion.copy(pai.invert().multiply(qMao));
    mao.updateMatrixWorld(true);
  }

  function posicionar() {
    if (braco) posarBraco(suave(0.06, 0.62, p));
    // Órbita lenta do lado esquerdo do robô até o lado do celular; no fim, aproxima da ligação.
    const angulo = THREE.MathUtils.lerp(0.5, -0.9, p);
    const perto = suave(0.45, 1, p);
    // De perto, nunca a menos de 1,45 altura do robô (no tablet em pé o enquadramento cortava o corpo).
    const dPerto = Math.max(distancia * (camera.aspect > 1.2 ? 0.62 : 0.5), altura * 1.45);
    const d = THREE.MathUtils.lerp(distancia, dPerto, perto);
    // Na tela em pé o robô sobe um pouco, para os pés e o peito não ficarem sob o texto.
    const emPe = camera.aspect < 1.2;
    const alvoY = altura * THREE.MathUtils.lerp(camera.aspect < 0.8 ? 0.42 : 0.52, emPe ? 0.7 : 0.78, perto);
    const alvoX = peito.x * perto;
    const alvoZ = peito.z * perto;
    camera.position.set(alvoX + Math.sin(angulo) * d, alvoY + altura * 0.05, alvoZ + Math.cos(angulo) * d);
    camera.lookAt(alvoX, alvoY, alvoZ);
  }

  let pedido = false;
  function desenhar() {
    pedido = false;
    if (descartado) return;
    posicionar();
    renderer.render(cena, camera);
    tela.dataset.chamadas = String(renderer.info.render.calls);
    tela.dataset.triangulos = String(renderer.info.render.triangles);
  }
  function pedir() {
    if (!pedido && !descartado) {
      pedido = true;
      requestAnimationFrame(desenhar);
    }
  }

  function redimensionar() {
    const { clientWidth: w, clientHeight: h } = palco;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Tela larga: o robô vai um pouco para a direita e deixa a coluna de texto livre.
    camera.filmOffset = camera.aspect > 1.2 ? -camera.getFilmWidth() * 0.1 : 0;
    camera.updateProjectionMatrix();
    // Enquadra o robô inteiro (altura e um pouco de folga lateral para o braço erguido).
    distancia = Math.max((altura * 0.62) / meiaTan, (altura * 0.42) / (meiaTan * camera.aspect));
    cena.fog.near = distancia + 0.4;
    cena.fog.far = distancia + 4;
    pedir();
  }
  const observador = new ResizeObserver(redimensionar);
  observador.observe(palco);

  const carregador = new GLTFLoader();
  carregador.setMeshoptDecoder(MeshoptDecoder);

  const pronto = carregador.loadAsync(MODELO).then((gltf) => {
    if (descartado) {
      liberar(gltf.scene);
      throw new Error('cena descartada antes de carregar');
    }
    modelo = gltf.scene;
    modelo.traverse((o) => {
      if (o.isSkinnedMesh) {
        // A esfera de recorte do SkinnedMesh fica velha quando a pose muda; o robô está sempre no quadro.
        o.frustumCulled = false;
        o.material.emissiveIntensity = 1.2;
        malha = o;
      }
    });
    cena.add(modelo);
    if (malha) curvarDedos(malha, modelo.getObjectByName('RightHand'));

    // ponytail: corpo congelado num quadro do clipe, amostrado uma vez; o braço direito é refeito a cada
    // quadro. Para o corpo também se mexer, amostrar o clipe com mixer.setTime em função de p.
    mixer = new THREE.AnimationMixer(modelo);
    mixer.clipAction(gltf.animations[0]).play();
    const cabeca = modelo.getObjectByName('Head');
    const cabecaRepouso = cabeca?.quaternion.clone();
    mixer.setTime(T_POSE);
    // O quadro do clipe olha para o chão; metade do caminho de volta ao repouso deixa só a inclinação.
    if (cabeca) cabeca.quaternion.slerp(cabecaRepouso, 0.55);
    modelo.updateMatrixWorld(true);
    altura = new THREE.Box3().setFromObject(modelo).getSize(new THREE.Vector3()).y || 1.8;
    modelo.getObjectByName('neck')?.getWorldPosition(peito);
    braco = prepararBraco();

    // O celular fica preso à mão, sobre a palma e sob os dedos dobrados.
    if (braco) {
      encaixe = new THREE.Object3D();
      encaixe.position.copy(braco.celularNaMao);
      encaixe.quaternion.copy(braco.qCelular);
      encaixe.scale.setScalar(1 / braco.mao.getWorldScale(new THREE.Vector3()).x);
      encaixe.add(celular());
      braco.mao.add(encaixe);
    }
    redimensionar();
    return new Promise((ok) => {
      requestAnimationFrame(() => {
        desenhar();
        ok();
      });
    });
  });
  redimensionar();

  /** Libera geometrias, materiais, texturas (fechando os ImageBitmap do GLTFLoader) e esqueletos. */
  function liberar(raiz) {
    raiz.traverse((o) => {
      o.geometry?.dispose();
      o.skeleton?.dispose();
      for (const m of [o.material ?? []].flat()) {
        for (const v of Object.values(m)) {
          if (!v?.isTexture) continue;
          v.dispose();
          if (typeof ImageBitmap !== 'undefined' && v.image instanceof ImageBitmap) v.image.close();
        }
        m.dispose();
      }
    });
  }

  /** Medida do encaixe na pose do p atual: pontos da superfície da mão (amostrados nos triângulos)
   *  dentro do celular e folga entre a tela e o capacete sob ele, em centímetros. `controle` troca o
   *  celular por uma caixa do mesmo tamanho noutro lugar da mão ({ posicao, quaternion } no espaço do
   *  osso), para a conferência provar que a medida acusa um encaixe errado. */
  function medirEncaixe(controle) {
    if (!braco || !encaixe) return null;
    posicionar();
    modelo.updateMatrixWorld(true);
    const paraCelular = new THREE.Matrix4();
    if (controle) {
      const local = new THREE.Matrix4().compose(
        new THREE.Vector3(...controle.posicao),
        new THREE.Quaternion(...controle.quaternion).normalize(),
        encaixe.scale,
      );
      paraCelular.multiplyMatrices(braco.mao.matrixWorld, local).invert();
    } else paraCelular.copy(encaixe.matrixWorld).invert();
    const margem = 0.0005;
    const dentro = (q) => Math.abs(q.x) < MEIO.x - margem && Math.abs(q.y) < MEIO.y - margem && Math.abs(q.z) < MEIO.z - margem;
    const [a, b, c, q] = [0, 1, 2, 3].map(() => new THREE.Vector3());
    const t = braco.triangulosMao;
    const passos = 6;
    let pontosDaMao = 0;
    let pontosDaMaoDentro = 0;
    for (let k = 0; k < t.length; k += 3) {
      braco.noMundo(t[k], a).applyMatrix4(paraCelular);
      braco.noMundo(t[k + 1], b).applyMatrix4(paraCelular).sub(a);
      braco.noMundo(t[k + 2], c).applyMatrix4(paraCelular).sub(a);
      for (let i = 0; i <= passos; i++) {
        for (let j = 0; j <= passos - i; j++) {
          q.copy(a).addScaledVector(b, i / passos).addScaledVector(c, j / passos);
          pontosDaMao++;
          if (dentro(q)) pontosDaMaoDentro++;
        }
      }
    }
    let sob = 0;
    let capaceteDentro = 0;
    let folga = Infinity;
    for (const i of braco.verticesCabeca) {
      braco.noMundo(i, q).applyMatrix4(paraCelular);
      if (dentro(q)) capaceteDentro++;
      if (Math.abs(q.x) >= MEIO.x || Math.abs(q.y) >= MEIO.y) continue;
      sob++;
      folga = Math.min(folga, q.z - MEIO.z);
    }
    return {
      p,
      pontosDaMao,
      pontosDaMaoDentro,
      verticesDoCapaceteSobOCelular: sob,
      verticesDoCapaceteDentro: capaceteDentro,
      folgaCapaceteCm: Number.isFinite(folga) ? +(folga * 100).toFixed(2) : null,
    };
  }

  return {
    progresso(valor) {
      p = valor;
      pedir();
    },
    descartar() {
      if (descartado) return;
      descartado = true;
      observador.disconnect();
      tela.removeEventListener('webglcontextlost', perdeuContexto);
      mixer?.stopAllAction();
      if (modelo) mixer?.uncacheRoot(modelo);
      // A tabela DFG é do three.js (uma por página, criada sob demanda) e não sai com os materiais:
      // libera a cópia que este contexto subiu (outro renderizador que a use sobe de novo).
      const tabelas = new Set();
      cena.traverse((o) => {
        for (const m of [o.material ?? []].flat()) {
          const t = renderer.properties.get(m).uniforms?.dfgLUT?.value;
          if (t) tabelas.add(t);
        }
      });
      for (const t of tabelas) t.dispose();
      liberar(cena);
      alvoAmbiente.dispose();
      renderer.dispose();
      // Devolve o contexto WebGL já, sem esperar a coleta de lixo (o navegador limita quantos ficam abertos).
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
      tela.remove();
    },
    pronto,
    // Contadores do renderizador (memória e chamadas), lidos pela conferência do descarte.
    info: renderer.info,
    // Medida do encaixe do celular na mão e no capacete, lida pela conferência (não desenha).
    medirEncaixe,
  };
}
