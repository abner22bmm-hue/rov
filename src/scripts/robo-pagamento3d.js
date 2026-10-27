// Robô do módulo Pagamento em Dia (página de teste): GLB gerado a partir da imagem de referência,
// posado em código. O scroll define o progresso p (0 a 1): a câmera orbita devagar, o braço esquerdo
// sobe até a frente do peito e a cabeça baixa para olhar o relógio âmbar do pulso.
// Renderiza só quando p ou o tamanho mudam, sem loop contínuo (bateria e CPU livres no celular).
// ponytail: módulo próprio, paralelo ao do robô de atendimento; uma tarefa futura junta os
// visualizadores de robô num módulo comum (carga do GLB, luzes, pose por direção, descarte).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MODELO = '/media/3d/robo-pagamento.glb';
const GRAFITE = 0x17140f;
const AMBAR = 0xd9952b;
const ALTURA = 1.85;
// ponytail: medidas do pulso (m) tiradas uma vez deste GLB; outro modelo pede medir de novo.
const PULSO = { recuo: 0.03, largura: 0.022, raioX: 0.062, raioZ: 0.056, mostrador: 0.025 };
// Pose do relógio em metros, no espaço do robô (pés em y = 0, de frente para +z, esquerda em +x).
const COTOVELO = [0.3, 1.2, 0.17];
const PULSO_ALVO = [0.1, 1.36, 0.42];
const TORCAO = 1;

const suave = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const direcao = (x, y, z) => new THREE.Vector3(x, y, z).normalize();

/** Gira o osso no espaço do mundo: local = pai⁻¹ · delta · mundo. */
function girarNoMundo(osso, delta) {
  const mundo = osso.getWorldQuaternion(new THREE.Quaternion());
  const pai = osso.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  osso.quaternion.copy(pai.multiply(delta.multiply(mundo)));
  osso.updateWorldMatrix(false, true);
}

/** Aponta o segmento osso→filho para a direção `alvo` (vetor unitário, mundo), com o menor giro. */
function apontar(osso, filho, alvo) {
  osso.updateWorldMatrix(true, true);
  const origem = osso.getWorldPosition(new THREE.Vector3());
  const atual = filho.getWorldPosition(new THREE.Vector3()).sub(origem).normalize();
  girarNoMundo(osso, new THREE.Quaternion().setFromUnitVectors(atual, alvo));
}

/** Aponta o segmento osso→filho para um ponto do mundo. */
function apontarPara(osso, filho, ponto) {
  osso.updateWorldMatrix(true, false);
  apontar(osso, filho, ponto.sub(osso.getWorldPosition(new THREE.Vector3())).normalize());
}
const ponto = (v) => new THREE.Vector3(...v);

/** Torce o osso em torno do próprio eixo (direção osso→filho), em radianos. */
function torcer(osso, filho, angulo) {
  const eixo = filho.getWorldPosition(new THREE.Vector3()).sub(osso.getWorldPosition(new THREE.Vector3())).normalize();
  girarNoMundo(osso, new THREE.Quaternion().setFromAxisAngle(eixo, angulo));
}

/** Mostrador do relógio: disco âmbar com marcas e ponteiros escuros (textura de 128 px). */
function texturaMostrador() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
  g.addColorStop(0, '#e8a640');
  g.addColorStop(0.7, '#d9952b');
  g.addColorStop(1, '#8f5a12');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#17140f';
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.lineWidth = i % 3 ? 3 : 6;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50);
    ctx.lineTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58);
    ctx.stroke();
  }
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(64 + 26, 64 - 14);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(64 - 6, 64 - 42);
  ctx.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Mancha suave no chão (contato e luz), em textura radial de 128 px. */
function texturaChao() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,0.75)');
  g.addColorStop(0.35, 'rgba(0,0,0,0.45)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function montarRoboPagamento(palco, { aoFalhar } = {}) {
  const celular = matchMedia('(max-width: 47.99rem)').matches;
  // Lança erro se o WebGL não abrir; a página cai para o caminho estático.
  const renderer = new THREE.WebGLRenderer({ antialias: !celular || devicePixelRatio < 2, powerPreference: 'high-performance' });
  // ponytail: teto de pixel ratio fixo; baixar para 1 se algum aparelho real engasgar.
  renderer.setPixelRatio(Math.min(devicePixelRatio, celular ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const tela = renderer.domElement;
  tela.setAttribute('aria-hidden', 'true');
  palco.appendChild(tela);

  const cena = new THREE.Scene();
  cena.background = new THREE.Color(GRAFITE);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const sala = new RoomEnvironment();
  const ambiente = pmrem.fromScene(sala, 0.04);
  sala.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
  pmrem.dispose();
  cena.environment = ambiente.texture;
  cena.environmentIntensity = 0.55;

  const chave = new THREE.DirectionalLight(0xfff1dc, 2.2);
  chave.position.set(-2.5, 4, 3.5);
  const recorteE = new THREE.DirectionalLight(0xf6f1e7, 2.6);
  recorteE.position.set(-3.5, 2.5, -3);
  const recorteD = new THREE.DirectionalLight(0xf6f1e7, 2.2);
  recorteD.position.set(3.5, 3, -2.5);
  const brilho = new THREE.PointLight(AMBAR, 0, 0.9, 2);
  cena.add(chave, recorteE, recorteD, brilho);

  const chao = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 1.6),
    new THREE.MeshBasicMaterial({ map: texturaChao(), transparent: true, depthWrite: false }),
  );
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = 0.002;
  cena.add(chao);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  const meiaTan = Math.tan(THREE.MathUtils.degToRad(30 / 2));
  // Dois enquadramentos: corpo inteiro (p = 0) e meio corpo sobre o relógio (p = 1).
  const corpo = { alvo: new THREE.Vector3(0, 0.93, 0), d: 5 };
  const detalhe = { alvo: new THREE.Vector3(0.06, 1.3, 0.12), d: 3, subir: 0 };
  const alvo = new THREE.Vector3();
  let p = 0;
  let desenhado = -1;
  let largura = 0;
  let altura = 0;
  let pedido = 0;
  let encerrado = false;

  // Pose: cada osso guarda o quaternion local das duas poses; o quadro mistura as duas com p.
  let ossos = [];
  let face = null;

  function posicionar() {
    const tBraco = suave(0.1, 0.62, p);
    const tCabeca = suave(0.3, 0.8, p);
    for (const o of ossos) o.osso.quaternion.slerpQuaternions(o.relaxado, o.relogio, suave(o.faixa[0], o.faixa[1], p));
    if (face) {
      face.material.color.setScalar(0.72 + tCabeca * 0.28);
      brilho.intensity = tBraco * 0.35;
      face.getWorldPosition(brilho.position);
    }
    // Órbita lenta da direita para a esquerda do robô; no fim a câmera sobe e chega perto do pulso.
    const perto = suave(0.45, 1, p);
    const azimute = THREE.MathUtils.lerp(-0.42, 0.72, suave(0, 1, p));
    const elevacao = THREE.MathUtils.lerp(0.03, 0.4, perto);
    const d = THREE.MathUtils.lerp(corpo.d, detalhe.d, perto);
    alvo.lerpVectors(corpo.alvo, detalhe.alvo, perto);
    alvo.y += detalhe.subir * perto;
    camera.position.set(
      alvo.x + Math.sin(azimute) * Math.cos(elevacao) * d,
      alvo.y + Math.sin(elevacao) * d,
      alvo.z + Math.cos(azimute) * Math.cos(elevacao) * d,
    );
    camera.lookAt(alvo);
  }

  function desenhar() {
    pedido = 0;
    if (encerrado) return;
    if (desenhado === p && tela.width === largura && tela.height === altura) return;
    posicionar();
    renderer.render(cena, camera);
    desenhado = p;
    largura = tela.width;
    altura = tela.height;
    if (ossos.length) avisarPronto?.();
  }
  function pedir() {
    if (!pedido && !encerrado) pedido = requestAnimationFrame(desenhar);
  }

  function redimensionar() {
    const { clientWidth: w, clientHeight: h } = palco;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Enquadra o robô inteiro (1,85 m de altura, cerca de 0,9 m de largura) com folga nas duas direções.
    // A imagem desce um pouco: no retrato o título fica no alto (14%), no paisagem só o cabeçalho (3%).
    const retrato = camera.aspect <= 1.2;
    camera.setViewOffset(w, h, 0, -(retrato ? 0.14 : 0.03) * h, w, h);
    corpo.d = Math.max((retrato ? 1.45 : 1.2) / meiaTan, 0.5 / (meiaTan * camera.aspect));
    detalhe.d = Math.max(0.6 / meiaTan, 0.42 / (meiaTan * camera.aspect));
    // No retrato o fim mira um pouco acima: o capacete desce e não encosta no texto do alto.
    detalhe.subir = retrato ? 0.12 : 0;
    desenhado = -1;
    pedir();
  }
  const observador = new ResizeObserver(redimensionar);
  observador.observe(palco);

  let avisarPronto;
  let falharPronto;
  const pronto = new Promise((ok, falha) => {
    avisarPronto = () => {
      avisarPronto = null;
      ok();
    };
    falharPronto = falha;
  });

  function perdeuContexto() {
    if (encerrado) return;
    encerrado = true;
    cancelAnimationFrame(pedido);
    falharPronto?.(new Error('Contexto WebGL perdido.'));
    aoFalhar?.();
  }
  tela.addEventListener('webglcontextlost', perdeuContexto);

  const carregador = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  carregador.load(
    MODELO,
    (gltf) => {
      // Chegou depois de descartar() (ou da perda de contexto): libera o modelo, bitmaps inclusive, sem desenhar.
      if (encerrado) {
        liberar(gltf.scene);
        return;
      }
      try {
        montarModelo(gltf.scene);
      } catch (erro) {
        falharPronto(erro);
        return;
      }
      redimensionar();
    },
    undefined,
    (erro) => falharPronto(erro),
  );

  function montarModelo(modelo) {
    const robo = new THREE.Group();
    robo.add(modelo);
    cena.add(robo);
    modelo.updateWorldMatrix(true, true);
    const caixa = new THREE.Box3().setFromObject(modelo);
    const escala = ALTURA / (caixa.max.y - caixa.min.y);
    modelo.scale.multiplyScalar(escala);
    modelo.updateWorldMatrix(true, true);
    caixa.setFromObject(modelo);
    modelo.position.set(-(caixa.min.x + caixa.max.x) / 2, -caixa.min.y, -(caixa.min.z + caixa.max.z) / 2);
    modelo.updateWorldMatrix(true, true);

    let corpo;
    modelo.traverse((o) => {
      if (o.isSkinnedMesh) {
        corpo = o;
        // A pose muda os limites da malha; sem recalcular a esfera por quadro, nada de recorte.
        o.frustumCulled = false;
        // O GLB traz a máscara âmbar do visor e do peito (emissiveMap) e a cor (emissiveFactor).
        if (o.material.emissiveMap) o.material.emissiveIntensity = 2.4;
      }
    });
    if (!corpo) throw new Error('GLB sem malha com esqueleto.');
    const b = Object.fromEntries(corpo.skeleton.bones.map((o) => [o.name, o]));
    const nomes = ['Hips', 'Spine', 'neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'RightUpLeg', 'RightLeg'];
    for (const n of nomes) if (!b[n]) throw new Error(`GLB sem o osso ${n}.`);
    const frente = modelo.getObjectByName('headfront');

    const bind = corpo.skeleton.bones.map((o) => o.quaternion.clone());
    const restaurar = () => {
      corpo.skeleton.bones.forEach((o, i) => o.quaternion.copy(bind[i]));
      modelo.updateWorldMatrix(true, true);
    };

    // Braços soltos ao lado do corpo e peso na perna direita (comum às duas poses).
    function base() {
      girarNoMundo(b.Hips, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.035));
      girarNoMundo(b.Spine, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.05));
      apontar(b.LeftUpLeg, b.LeftLeg, direcao(0.1, -1, 0.06));
      apontar(b.LeftLeg, b.LeftFoot, direcao(0.08, -1, -0.07));
      apontar(b.RightUpLeg, b.RightLeg, direcao(-0.06, -1, 0));
      apontar(b.RightLeg, b.RightFoot, direcao(-0.05, -1, -0.02));
      apontar(b.RightArm, b.RightForeArm, direcao(-0.2, -1, 0.02));
      apontar(b.RightForeArm, b.RightHand, direcao(-0.12, -1, 0.2));
    }
    function relaxado() {
      base();
      apontar(b.LeftArm, b.LeftForeArm, direcao(0.2, -1, 0.02));
      apontar(b.LeftForeArm, b.LeftHand, direcao(0.12, -1, 0.2));
      girarNoMundo(b.Head, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.08));
    }
    function relogio() {
      base();
      girarNoMundo(b.Spine, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.07));
      // Cotovelo junto ao corpo e antebraço na horizontal à frente do peito, pulso virado para cima.
      apontarPara(b.LeftArm, b.LeftForeArm, ponto(COTOVELO));
      apontarPara(b.LeftForeArm, b.LeftHand, ponto(PULSO_ALVO));
      torcer(b.LeftForeArm, b.LeftHand, TORCAO);
      // Cabeça e pescoço viram para o mostrador (pescoço faz um terço do giro).
      const mostrador = b.LeftHand.getWorldPosition(new THREE.Vector3());
      for (const [osso, peso] of [[b.neck, 0.35], [b.Head, 1]]) {
        const olho = b.Head.getWorldPosition(new THREE.Vector3());
        const olhar = frente
          ? frente.getWorldPosition(new THREE.Vector3()).sub(olho).normalize()
          : new THREE.Vector3(0, 0, 1);
        const desejado = mostrador.clone().sub(olho).normalize();
        const delta = new THREE.Quaternion().setFromUnitVectors(olhar, desejado);
        girarNoMundo(osso, new THREE.Quaternion().slerp(delta, peso));
      }
    }

    const capturar = (pose) => {
      restaurar();
      pose();
      return corpo.skeleton.bones.map((o) => o.quaternion.clone());
    };
    const qRelaxado = capturar(relaxado);
    const qRelogio = capturar(relogio);

    // Relógio: pulseira fina e mostrador âmbar presos a um encaixe no osso da mão, montados na pose final.
    const encaixe = new THREE.Object3D();
    b.LeftHand.add(encaixe);
    modelo.updateWorldMatrix(true, true);
    const pulso = b.LeftHand.getWorldPosition(new THREE.Vector3());
    const eixo = pulso.clone().sub(b.LeftForeArm.getWorldPosition(new THREE.Vector3())).normalize();
    const centro = pulso.clone().addScaledVector(eixo, -PULSO.recuo);
    // Mostrador virado para cima e um pouco para a frente: o robô o vê de cima e a câmera alta também.
    const cima = new THREE.Vector3(0, 1, 0.35);
    cima.addScaledVector(eixo, -cima.dot(eixo)).normalize();
    const lado = new THREE.Vector3().crossVectors(eixo, cima);
    const mundo = new THREE.Matrix4().makeBasis(lado, eixo, cima).setPosition(centro);
    new THREE.Matrix4()
      .copy(b.LeftHand.matrixWorld)
      .invert()
      .multiply(mundo)
      .decompose(encaixe.position, encaixe.quaternion, encaixe.scale);

    const metal = new THREE.MeshStandardMaterial({ color: 0x2c271f, roughness: 0.32, metalness: 0.9, side: THREE.DoubleSide });
    const pulseira = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, PULSO.largura, 40, 1, true), metal);
    pulseira.scale.set(PULSO.raioX, 1, PULSO.raioZ);
    const metalClaro = new THREE.MeshStandardMaterial({ color: 0x6b6357, roughness: 0.4, metalness: 1 });
    const aro = new THREE.Mesh(new THREE.TorusGeometry(PULSO.mostrador, 0.0035, 10, 40), metalClaro);
    aro.position.z = PULSO.raioZ + 0.004;
    const mostrador = texturaMostrador();
    // Mostrador fora do tone mapping: o âmbar sai exato (#D9952B), sem lavar para o branco.
    face = new THREE.Mesh(
      new THREE.CircleGeometry(PULSO.mostrador - 0.0005, 40),
      new THREE.MeshBasicMaterial({ map: mostrador, toneMapped: false }),
    );
    face.position.z = PULSO.raioZ + 0.0045;
    encaixe.add(pulseira, aro, face);

    // O ombro sobe primeiro e o antebraço depois, para a mão não atravessar o peito no meio do caminho.
    const faixas = new Map([[b.LeftArm, [0.08, 0.5]], [b.LeftForeArm, [0.2, 0.62]], [b.neck, [0.3, 0.8]], [b.Head, [0.3, 0.8]]]);
    ossos = corpo.skeleton.bones.map((osso, i) => ({
      osso,
      relaxado: qRelaxado[i],
      relogio: qRelogio[i],
      faixa: faixas.get(osso) ?? [0.1, 0.62],
    }));
    restaurar();
  }

  // Libera tudo o que a subárvore possui, cada recurso uma única vez (materiais e texturas podem ser
  // compartilhados). O GLTFLoader cria ImageBitmap para as texturas do GLB no Chrome; dispose() solta
  // só a cópia na GPU, então cada bitmap também é fechado aqui, uma vez.
  function liberar(raiz) {
    const geometrias = new Set();
    const esqueletos = new Set();
    const materiais = new Set();
    raiz.traverse((o) => {
      if (o.geometry) geometrias.add(o.geometry);
      if (o.skeleton) esqueletos.add(o.skeleton);
      for (const m of [o.material ?? []].flat()) materiais.add(m);
    });
    const texturas = new Set();
    for (const m of materiais) for (const v of Object.values(m)) if (v?.isTexture) texturas.add(v);
    const bitmaps = new Set();
    for (const t of texturas) {
      const imagem = t.source?.data;
      if (typeof ImageBitmap !== 'undefined' && imagem instanceof ImageBitmap) bitmaps.add(imagem);
      t.dispose();
    }
    for (const g of geometrias) g.dispose();
    for (const e of esqueletos) e.dispose();
    for (const m of materiais) m.dispose();
    for (const b of bitmaps) b.close();
  }

  let descartado = false;
  return {
    progresso(valor) {
      p = Math.min(1, Math.max(0, valor));
      pedir();
    },
    descartar() {
      if (descartado) return;
      descartado = true;
      encerrado = true;
      cancelAnimationFrame(pedido);
      observador.disconnect();
      tela.removeEventListener('webglcontextlost', perdeuContexto);
      liberar(cena);
      ambiente.dispose();
      renderer.dispose();
      tela.remove();
    },
    pronto,
  };
}
