// Robô do Agente de Atendimento em 3D (página de teste): GLB com esqueleto humanoide do Meshy.
// O corpo usa um quadro fixo do clipe Phone_Call_Gesture (peso numa perna, braço esquerdo solto,
// cabeça inclinada); o braço direito é posto em código (IK de dois ossos) e o progresso p (0 a 1)
// leva o celular da mão à frente da cintura até a lateral do capacete, com a câmera girando devagar
// em volta e, no fim, chegando perto da ligação.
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
// No espaço local do osso, em centímetros: normal da palma direita, centro dela e lateral direita do capacete.
const PALMA = new THREE.Vector3(-0.56, 0, 0.83);
const CENTRO_DA_PALMA = new THREE.Vector3(0.37, 7, 0.98);
const ORELHA = new THREE.Vector3(-11.9, 9.8, 3.5);
// Direção do cotovelo no mundo (o robô olha para +Z, o lado direito dele é -X).
const POLO_INICIO = new THREE.Vector3(-0.3, -0.3, -0.6);
const POLO_FIM = new THREE.Vector3(-0.45, -0.6, 0.65);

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

/** Celular fino e preto, em metros, com a tela voltada para +Z: aro de metal claro para o contorno
 *  aparecer contra o capacete preto, costas de vidro preto. */
function celular() {
  const grupo = new THREE.Group();
  const aro = new THREE.Mesh(
    new RoundedBoxGeometry(0.074, 0.152, 0.008, 3, 0.0035),
    new THREE.MeshStandardMaterial({ color: 0x8a847b, roughness: 0.32, metalness: 1 }),
  );
  const costas = new THREE.Mesh(
    new THREE.PlaneGeometry(0.07, 0.148),
    new THREE.MeshStandardMaterial({ color: 0x0c0b0a, roughness: 0.12, metalness: 0.2 }),
  );
  costas.position.z = -0.0042;
  costas.rotation.y = Math.PI;
  grupo.add(aro, costas);
  return grupo;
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
    if (!ombro || !cotovelo || !mao || !cabeca) return null;
    modelo.updateMatrixWorld(true);
    const escala = mao.getWorldScale(new THREE.Vector3()).x;
    const qCabeca = cabeca.getWorldQuaternion(new THREE.Quaternion());
    const S = ombro.getWorldPosition(new THREE.Vector3());

    // Fim: palma voltada para o centro do capacete, dedos para cima e um pouco para a frente.
    const qFim = orientacaoDaMao(
      new THREE.Vector3(0, 0.92, 0.3),
      new THREE.Vector3(1, 0, 0).applyQuaternion(qCabeca),
    );
    const celularFim = cabeca.localToWorld(ORELHA.clone());
    // O celular atravessa a palma e sai pela borda do polegar, rumo ao visor (sem dedos no
    // esqueleto, a mão não fecha em volta dele): a tela fica de frente para o capacete.
    const lateral = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), PALMA);
    if (lateral.clone().applyQuaternion(qFim).z < 0) lateral.negate();
    const celularNaMao = CENTRO_DA_PALMA.clone().addScaledVector(PALMA, 1.85).addScaledVector(lateral, 4);
    const qCelular = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(lateral, PALMA).negate(), lateral.clone().negate(), PALMA),
    );
    const pulsoFim = celularFim.clone().sub(celularNaMao.clone().multiplyScalar(escala).applyQuaternion(qFim));
    // Início: antebraço à frente da cintura, palma para cima, como quem olha a chamada chegando.
    const qInicio = orientacaoDaMao(new THREE.Vector3(0.35, 0.05, 0.94), new THREE.Vector3(0, 1, -0.2));
    const pulsoInicio = S.clone().add(new THREE.Vector3(0.01, -0.27, 0.22));
    // O caminho passa pela frente do peito para a mão não atravessar o corpo.
    const controle = S.clone().add(new THREE.Vector3(-0.05, 0, 0.3));
    return {
      ombro, cotovelo, mao, S, qInicio, qFim, pulsoInicio, pulsoFim, controle, celularNaMao, qCelular,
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
    // Cotovelo para trás com o braço solto; para a frente e para baixo com o celular na orelha.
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
      }
    });
    cena.add(modelo);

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

    // O esqueleto do Meshy não tem dedos: o celular fica preso à palma, entre a mão e o capacete.
    if (braco) {
      const encaixe = new THREE.Object3D();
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
  };
}
