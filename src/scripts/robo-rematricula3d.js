// Robô da Rematrícula em 3D (página de teste): variante do robô do Atendimento, com peitoral e
// ombreiras brancas, viseira e arco do peito em âmbar e um tablet na mão esquerda.
// O modelo GLB tem esqueleto (sem ossos de dedo) e nenhuma animação: a pose sai em código, girando
// os ossos a partir da pose de ligação. O progresso p (0 a 1) ergue o tablet da cintura até a
// altura do peito, leva a mão direita à tela, baixa a cabeça e gira a câmera devagar.
// Renderiza só quando p ou o tamanho mudam, sem loop contínuo. `pronto` resolve no primeiro quadro
// desenhado com o modelo na cena; rejeita se a carga falhar ou se descartar() chegar antes desse
// quadro (erro CenaDescartada, que a página trata como volta normal ao palco estático).
// ponytail: um módulo por robô; a próxima tarefa junta os visualizadores num módulo compartilhado.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const GRAFITE = 0x17140f;
const AMBAR = 0xd9952b;
const MODELO = '/media/3d/robo-rematricula.glb';

// Tablet fino, em metros (o robô tem 1,9 m).
const TABLET = { largura: 0.24, altura: 0.33, espessura: 0.01 };

const suave = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Degradê radial em canvas (centro `centro`, borda transparente): sombra de contato e borda do chão. */
function texturaRadial(centro, meio) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, centro);
  g.addColorStop(0.5, meio);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Tela do tablet: fundo âmbar escuro e algumas barras horizontais abstratas (sem texto nem números). */
function texturaTela() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 344;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2a1a07';
  ctx.fillRect(0, 0, c.width, c.height);
  const barra = (x, y, w, h, cor) => {
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.fill();
  };
  barra(26, 30, 120, 16, '#f2c374');
  const larguras = [204, 168, 186, 132, 196, 150];
  larguras.forEach((w, i) => {
    barra(26, 82 + i * 38, w, 12, i % 2 ? '#a86f1c' : '#d9952b');
  });
  barra(26, 314, 92, 14, '#f2c374');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Tablet com a tela voltada para +Z e o lado comprido em Y. */
function tablet() {
  const grupo = new THREE.Group();
  const corpo = new THREE.Mesh(
    new RoundedBoxGeometry(TABLET.largura, TABLET.altura, TABLET.espessura, 3, 0.008),
    new THREE.MeshStandardMaterial({ color: 0x0c0b0a, roughness: 0.32, metalness: 0.55 }),
  );
  const tela = new THREE.Mesh(
    new THREE.PlaneGeometry(TABLET.largura - 0.016, TABLET.altura - 0.016),
    new THREE.MeshStandardMaterial({
      color: 0x000000,
      roughness: 0.12,
      metalness: 0,
      emissive: 0xffffff,
      emissiveMap: texturaTela(),
      emissiveIntensity: 1.15,
    }),
  );
  tela.position.z = TABLET.espessura / 2 + 0.0006;
  grupo.add(corpo, tela);
  return grupo;
}

// Vetores e quaternions de trabalho, reaproveitados entre chamadas.
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _qp = new THREE.Quaternion();

/** Gira o osso (no espaço do mundo) para o eixo local `eixo` apontar para `alvo`. */
function mirar(osso, eixo, alvo) {
  osso.updateWorldMatrix(true, false);
  const pos = osso.getWorldPosition(new THREE.Vector3());
  const qMundo = osso.getWorldQuaternion(new THREE.Quaternion());
  _a.copy(eixo).applyQuaternion(qMundo).normalize();
  _b.subVectors(alvo, pos).normalize();
  _q.setFromUnitVectors(_a, _b).multiply(qMundo);
  osso.parent.getWorldQuaternion(_qp);
  osso.quaternion.copy(_qp.invert().multiply(_q));
  osso.updateWorldMatrix(false, true);
}

/** Define a orientação do osso no mundo. */
function orientar(osso, qMundo) {
  osso.parent.updateWorldMatrix(true, false);
  osso.parent.getWorldQuaternion(_qp);
  osso.quaternion.copy(_qp.invert().multiply(qMundo));
  osso.updateWorldMatrix(false, true);
}

/** IK de dois ossos: o punho vai a `alvo`, com o cotovelo dobrando para o lado de `polo`. */
function dobrar(braco, antebraco, mao, alvo, polo) {
  braco.updateWorldMatrix(true, true);
  const ombro = braco.getWorldPosition(new THREE.Vector3());
  const cotovelo = antebraco.getWorldPosition(new THREE.Vector3());
  const punho = mao.getWorldPosition(new THREE.Vector3());
  const a = ombro.distanceTo(cotovelo);
  const b = cotovelo.distanceTo(punho);
  const dir = new THREE.Vector3().subVectors(alvo, ombro);
  const d = THREE.MathUtils.clamp(dir.length(), Math.abs(a - b) + 1e-4, a + b - 1e-4);
  dir.normalize();
  const x = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  const lado = polo.clone().addScaledVector(dir, -polo.dot(dir)).normalize();
  const novoCotovelo = ombro.clone().addScaledVector(dir, x).addScaledVector(lado, h);
  mirar(braco, antebraco.position.clone().normalize(), novoCotovelo);
  mirar(antebraco, mao.position.clone().normalize(), ombro.clone().addScaledVector(dir, d));
}

export function montarRoboRematricula(palco, { aoFalhar } = {}) {
  const celular = matchMedia('(max-width: 47.99rem)').matches;
  // Lança erro se o WebGL não abrir; quem chama fica no palco estático.
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  // ponytail: teto de pixel ratio fixo; baixar para 1 se algum aparelho real engasgar.
  renderer.setPixelRatio(Math.min(devicePixelRatio, celular ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const tela = renderer.domElement;
  tela.setAttribute('aria-hidden', 'true');
  palco.appendChild(tela);

  let descartado = false;
  const perdeuContexto = () => aoFalhar?.(new Error('contexto WebGL perdido'));
  tela.addEventListener('webglcontextlost', perdeuContexto);

  // `pronto` só resolve em desenhar(), depois de renderizar um quadro com o modelo; descartar()
  // antes disso rejeita (CenaDescartada) e o quadro agendado sai sem desenhar nem resolver.
  let resolverPronto;
  let rejeitarPronto;
  const pronto = new Promise((ok, falha) => {
    resolverPronto = ok;
    rejeitarPronto = falha;
  });
  const erroDescartado = () => Object.assign(new Error('cena descartada antes do primeiro quadro com o modelo'), { name: 'CenaDescartada' });

  const cena = new THREE.Scene();
  cena.background = new THREE.Color(GRAFITE);

  // Ambiente assado uma vez: a sala temporária e o gerador saem logo; o alvo fica até descartar().
  const pmrem = new THREE.PMREMGenerator(renderer);
  const sala = new RoomEnvironment();
  const alvoAmbiente = pmrem.fromScene(sala, 0.04);
  sala.dispose();
  pmrem.dispose();
  cena.environment = alvoAmbiente.texture;
  cena.environmentIntensity = 0.3;

  // Chave quente pela frente, recortes por trás (papel e âmbar) para o preto não sumir no grafite.
  const chave = new THREE.DirectionalLight(0xfff1dc, 2.1);
  chave.position.set(-2.5, 4, 4);
  const recorte = new THREE.DirectionalLight(0xf6f1e7, 3);
  recorte.position.set(3, 3, -3.5);
  const recorteAmbar = new THREE.DirectionalLight(AMBAR, 1.6);
  recorteAmbar.position.set(-3.5, 2, -3);
  const preenchimento = new THREE.HemisphereLight(0xf6f1e7, 0x17140f, 0.35);
  // Luz da tela no rosto e no peito; acompanha o tablet.
  const luzTela = new THREE.PointLight(AMBAR, 0.12, 0.9, 2);
  cena.add(chave, recorte, recorteAmbar, preenchimento, luzTela);

  // Chão fosco (Lambert: sem reflexo rasante do ambiente) que some no grafite pela borda.
  const chao = new THREE.Mesh(
    new THREE.CircleGeometry(4, 48),
    new THREE.MeshLambertMaterial({
      color: 0x1a1611,
      alphaMap: texturaRadial('#fff', '#bbb'),
      transparent: true,
      depthWrite: false,
    }),
  );
  chao.rotation.x = -Math.PI / 2;
  const sombra = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: texturaRadial('rgba(0,0,0,0.75)', 'rgba(0,0,0,0.35)'), transparent: true, depthWrite: false }),
  );
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = 0.002;
  cena.add(chao, sombra);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
  const meiaTan = Math.tan(THREE.MathUtils.degToRad(30 / 2));
  let distancia = 6;
  let altura = 1.9;
  let p = 0;
  let poses = null; // { ossos, repouso, erguida, encaixe, raiz, pontos }
  const tabletMundo = new THREE.Vector3();

  function posicionar() {
    if (poses) {
      // Do repouso (tablet na cintura) à pose de leitura (tablet no peito, dedo na tela).
      const t = suave(0.08, 0.62, p);
      poses.ossos.forEach((osso, i) => osso.quaternion.slerpQuaternions(poses.repouso[i], poses.erguida[i], t));
      poses.raiz.updateMatrixWorld(true);
      poses.encaixe.getWorldPosition(tabletMundo);
      // A luz fica um palmo à frente da tela, do lado do rosto.
      luzTela.position.copy(_a.set(0, 0, 0.12).applyQuaternion(poses.encaixe.getWorldQuaternion(_q))).add(tabletMundo);
    }
    // Órbita lenta: de três quartos pela direita do robô até o perfil do lado do tablet, subindo
    // até a altura da cabeça para a tela acesa aparecer por cima da mão.
    const angulo = THREE.MathUtils.lerp(-0.55, 1.05, suave(0, 1, p));
    const aproximar = suave(0.3, 1, p);
    const d = distancia * THREE.MathUtils.lerp(1, 0.8, aproximar);
    const alvoY = altura * THREE.MathUtils.lerp(0.52, 0.64, aproximar);
    const camY = altura * THREE.MathUtils.lerp(0.57, 0.94, aproximar);
    camera.position.set(Math.sin(angulo) * d, camY, Math.cos(angulo) * d);
    camera.lookAt(0, alvoY, 0);
  }

  // Medidas para a verificação (scripts/check-robo-rematricula3d.mjs), publicadas no canvas:
  // memória da GPU, chamadas de desenho e onde caem na tela (0 a 1, y para baixo) a viseira, o arco
  // do peito, o tablet e a caixa do robô inteiro (topo da cabeça, pés, mãos e tablet).
  function publicarMemoria() {
    tela.dataset.geometrias = String(renderer.info.memory.geometries);
    tela.dataset.texturas = String(renderer.info.memory.textures);
  }
  const naTela = (v) => (v.project(camera), [(v.x + 1) / 2, (1 - v.y) / 2]);
  const fmt = (xy) => xy.map((n) => n.toFixed(3)).join(' ');
  function publicarQuadro() {
    const { pontos, encaixe } = poses;
    const mundo = (o) => o.getWorldPosition(new THREE.Vector3());
    const cabeca = mundo(pontos.cabeca);
    const viseira = cabeca.clone().lerp(mundo(pontos.topo), 0.5);
    const arco = mundo(pontos.peito).add(_a.set(0, 0, 0.12));
    const caixa = [pontos.topo, pontos.peE, pontos.peD, pontos.maoE, pontos.maoD, encaixe].map((o) => naTela(mundo(o)));
    const xs = caixa.map((c) => c[0]);
    const ys = caixa.map((c) => c[1]);
    tela.dataset.viseira = fmt(naTela(viseira));
    tela.dataset.arco = fmt(naTela(arco));
    tela.dataset.tablet = fmt(naTela(mundo(encaixe)));
    tela.dataset.caixa = fmt([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
  }

  let pedido = false;
  function desenhar() {
    pedido = false;
    if (descartado) return;
    posicionar();
    renderer.render(cena, camera);
    tela.dataset.chamadas = String(renderer.info.render.calls);
    tela.dataset.triangulos = String(renderer.info.render.triangles);
    publicarMemoria();
    if (poses) {
      publicarQuadro();
      // Primeiro quadro com o modelo: só aqui `pronto` resolve.
      resolverPronto?.();
      resolverPronto = null;
    }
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
    camera.updateProjectionMatrix();
    // Enquadra o robô inteiro com folga (altura) e os painéis das costas (largura).
    distancia = Math.max((altura * 0.6) / meiaTan, (altura * 0.36) / (meiaTan * camera.aspect));
    pedir();
  }
  const observador = new ResizeObserver(redimensionar);
  observador.observe(palco);

  /** Monta as duas poses-chave com IK e prende o tablet à mão esquerda. */
  function posar(raiz, osso) {
    const nomes = ['Spine', 'neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand'];
    const ossos = nomes.map(osso);
    if (ossos.some((o) => !o)) throw new Error('esqueleto inesperado no modelo do robô');
    const [peito, pescoco, cabeca, bracoE, antebracoE, maoE, bracoD, antebracoD, maoD] = ossos;
    const ligacao = ossos.map((o) => o.quaternion.clone());
    const restaurar = () => {
      ossos.forEach((o, i) => o.quaternion.copy(ligacao[i]));
      raiz.updateMatrixWorld(true);
    };
    const copiar = () => ossos.map((o) => o.quaternion.clone());
    raiz.updateMatrixWorld(true);
    const mundo = (o) => o.getWorldPosition(new THREE.Vector3());

    // Eixos da mão no espaço dela, medidos na pose de ligação (pose A): os dedos seguem o antebraço
    // e a palma olha para a coxa (para o centro do corpo).
    const eixosMao = (mao, ladoX) => {
      const q = mao.getWorldQuaternion(new THREE.Quaternion());
      const dedos = mundo(mao).sub(mundo(mao.parent)).normalize();
      const palma = new THREE.Vector3(-ladoX, 0, 0).addScaledVector(dedos, ladoX * dedos.x).normalize();
      const inv = q.clone().invert();
      return { dedos: dedos.applyQuaternion(inv), palma: palma.applyQuaternion(inv) };
    };
    const eixosE = eixosMao(maoE, 1); // o robô olha para +Z; a esquerda dele é +X
    const eixosD = eixosMao(maoD, -1);
    // Comprimento da mão (punho à ponta dos dedos), proporcional à altura do robô.
    const palmo = 0.1 * altura;

    /** Orienta a mão para os dedos seguirem `dedos` e a palma olhar para `palma` (mundo). */
    const pousarMao = (mao, eixos, dedos, palma) => {
      const base = (a, b) => {
        const x = a.clone().normalize();
        const y = b.clone().addScaledVector(x, -b.dot(x)).normalize();
        return new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y));
      };
      const m = base(dedos, palma).multiply(base(eixos.dedos, eixos.palma).transpose());
      orientar(mao, new THREE.Quaternion().setFromRotationMatrix(m));
    };
    const girarMundo = (o, eixo, ang) => {
      const q = o.getWorldQuaternion(new THREE.Quaternion());
      orientar(o, new THREE.Quaternion().setFromAxisAngle(eixo, ang).multiply(q));
    };
    const X = new THREE.Vector3(1, 0, 0);
    const Y = new THREE.Vector3(0, 1, 0);
    /** Tablet no mundo: tela virada para `normal`; o lado de cima do conteúdo aponta para `longe`. */
    const tabletEm = (centro, normal, longe) => {
      const z = normal.clone().normalize();
      const y = longe.clone().addScaledVector(z, -longe.dot(z)).normalize();
      const x = new THREE.Vector3().crossVectors(y, z);
      return new THREE.Matrix4().makeBasis(x, y, z).setPosition(centro);
    };
    const noTablet = (m, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m);
    const direcaoNoTablet = (m, x, y, z) => new THREE.Vector3(x, y, z).transformDirection(m);
    const yPeito = mundo(peito).y;

    // ---- pose erguida: tablet na altura do peito, tela para o rosto, dedo da mão direita nela ----
    restaurar();
    // Logo abaixo do arco do peito (que continua à vista), tela para o rosto: para cima, para trás
    // e um pouco para a esquerda do robô. No tablet, -x é a borda do lado esquerdo do robô e -y a
    // borda perto do corpo.
    const mErguido = tabletEm(new THREE.Vector3(0.08, yPeito - 0.15, 0.38), new THREE.Vector3(0.25, 0.8, -0.55), new THREE.Vector3(0, 0.5, 1));
    // Mão esquerda por baixo do canto de perto, palma no verso, dedos para o meio do tablet.
    const punhoE = noTablet(mErguido, -TABLET.largura * 0.5, -TABLET.altura * 0.38, -0.035);
    dobrar(bracoE, antebracoE, maoE, punhoE, new THREE.Vector3(0.7, -1, -0.4));
    pousarMao(maoE, eixosE, direcaoNoTablet(mErguido, 0.55, 0.8, 0), direcaoNoTablet(mErguido, 0, 0, 1));
    maoE.updateWorldMatrix(true, false);
    // Encaixe: o tablet em relação à mão nesta pose; o mesmo vale para a pose de repouso.
    const encaixe = new THREE.Object3D();
    const mEncaixe = maoE.matrixWorld.clone().invert().multiply(mErguido);
    mEncaixe.decompose(encaixe.position, encaixe.quaternion, encaixe.scale);
    // Mão direita: vem do lado direito, quase deitada sobre a tela; a ponta dos dedos encosta nela.
    const toque = noTablet(mErguido, TABLET.largura * 0.08, TABLET.altura * 0.06, TABLET.espessura / 2 + 0.006);
    const dedosD = direcaoNoTablet(mErguido, -0.8, 0.15, -0.55).normalize();
    dobrar(bracoD, antebracoD, maoD, toque.clone().addScaledVector(dedosD, -palmo), new THREE.Vector3(-0.5, -1, -0.2));
    pousarMao(maoD, eixosD, dedosD, direcaoNoTablet(mErguido, 0, 0, -1));
    // Cabeça e pescoço baixam e viram um pouco para o tablet; o peito acompanha de leve.
    girarMundo(peito, X, 0.05);
    girarMundo(pescoco, X, 0.14);
    girarMundo(cabeca, X, 0.22);
    girarMundo(cabeca, Y, 0.1);
    const erguida = copiar();

    // ---- pose de repouso: tablet na mão esquerda junto ao quadril, braço direito solto ----
    restaurar();
    const yQuadril = mundo(raiz.getObjectByName('Hips')).y;
    const mBaixo = tabletEm(new THREE.Vector3(0.17, yQuadril + 0.12, 0.3), new THREE.Vector3(0.15, 0.95, -0.2), new THREE.Vector3(0.2, 0, 1));
    // Mão = tablet x encaixe⁻¹ (o tablet fica onde a pegada manda).
    const mMao = mBaixo.clone().multiply(mEncaixe.clone().invert());
    const punhoBaixo = new THREE.Vector3().setFromMatrixPosition(mMao);
    dobrar(bracoE, antebracoE, maoE, punhoBaixo, new THREE.Vector3(0.6, -0.3, -1));
    orientar(maoE, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(mMao)));
    const ombroD = mundo(bracoD);
    dobrar(bracoD, antebracoD, maoD, ombroD.add(new THREE.Vector3(-0.1, -0.54, 0.08)), new THREE.Vector3(-0.3, 0, -1));
    girarMundo(cabeca, X, 0.06);
    const repouso = copiar();

    maoE.add(encaixe);
    encaixe.add(tablet());
    const pontos = {
      topo: osso('head_end') ?? cabeca,
      cabeca,
      peito,
      peE: osso('LeftToeBase') ?? maoE,
      peD: osso('RightToeBase') ?? maoD,
      maoE,
      maoD,
    };
    return { ossos, repouso, erguida, encaixe, raiz, pontos };
  }

  /** Posa o modelo, põe na cena e pede o quadro que resolve `pronto`. */
  function montarModelo(modelo) {
    modelo.traverse((o) => {
      if (o.isSkinnedMesh) {
        // A esfera de recorte do SkinnedMesh fica velha quando a pose muda; o robô está sempre no quadro.
        o.frustumCulled = false;
        // Viseira e arco do peito: máscara emissiva do GLB, cor âmbar no emissiveFactor.
        o.material.emissiveIntensity = 2.4;
      }
    });
    altura = new THREE.Box3().setFromObject(modelo).getSize(new THREE.Vector3()).y || 1.9;
    poses = posar(modelo, (nome) => modelo.getObjectByName(nome));
    cena.add(modelo);
    // Para a verificação: o modelo está na cena, ainda sem quadro desenhado com ele.
    tela.dataset.modelo = 'na cena';
    redimensionar();
  }

  const carregador = new GLTFLoader();
  carregador.setMeshoptDecoder(MeshoptDecoder);
  carregador
    .loadAsync(MODELO)
    .then((gltf) => {
      // Chegou depois de descartar() (que já rejeitou `pronto`): libera o modelo sem desenhar.
      if (descartado) {
        liberar(gltf.scene);
        return;
      }
      try {
        montarModelo(gltf.scene);
      } catch (erro) {
        liberar(gltf.scene);
        throw erro;
      }
    })
    .catch(rejeitarPronto);
  redimensionar();

  // Geometrias, materiais, texturas, esqueletos (textura dos ossos) e os ImageBitmap que o
  // GLTFLoader cria para as imagens do GLB (o coletor de lixo não fecha bitmaps sozinho).
  function liberar(raiz) {
    raiz.traverse((o) => {
      o.geometry?.dispose();
      if (o.isSkinnedMesh) o.skeleton.dispose();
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
      // Sem efeito se `pronto` já resolveu; se ainda espera o quadro, rejeita e nunca resolve.
      rejeitarPronto(erroDescartado());
      observador.disconnect();
      tela.removeEventListener('webglcontextlost', perdeuContexto);
      // Para a verificação: quantas texturas são da cena. Depois de liberar, só sobra na GPU a LUT
      // DFG interna do three.js (compartilhada entre renderers), que sai com o contexto.
      const proprias = new Set([alvoAmbiente.texture]);
      cena.traverse((o) => {
        if (o.skeleton?.boneTexture) proprias.add(o.skeleton.boneTexture);
        for (const m of [o.material ?? []].flat()) for (const v of Object.values(m)) if (v?.isTexture) proprias.add(v);
      });
      tela.dataset.texturasProprias = String(proprias.size);
      liberar(cena);
      alvoAmbiente.dispose();
      publicarMemoria();
      renderer.dispose();
      renderer.forceContextLoss();
      tela.remove();
    },
    pronto,
  };
}
