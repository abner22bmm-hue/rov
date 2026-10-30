import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THREE, criarEstacao, suave } from './base.js';

export function criar(cena, opcoes) {
  return criarEstacao('rematricula', cena, opcoes, ({ b, raiz, ik, ancorar, focarCabeca, eixoX, eixoZ }) => {
    // Geometria, bases de palma e encaixe do tablet portados de robo-rematricula3d.js.
    const tablet = new THREE.Group();
    tablet.add(new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.33, 0.01, 3, 0.008), new THREE.MeshStandardMaterial({ color: 0x0c0b0a, roughness: 0.32, metalness: 0.55 })));
    const c = document.createElement('canvas'); c.width = 256; c.height = 344;
    const desenho = c.getContext('2d');
    desenho.fillStyle = '#2a1a07'; desenho.fillRect(0, 0, 256, 344);
    [120, 204, 168, 186, 132, 196, 150].forEach((largura, i) => {
      desenho.fillStyle = i % 2 ? '#d9952b' : '#f2c374';
      desenho.beginPath(); desenho.roundRect(26, 30 + i * 42, largura, 12, 6); desenho.fill();
    });
    const textura = new THREE.CanvasTexture(c); textura.colorSpace = THREE.SRGBColorSpace;
    const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.224, 0.314), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: textura, emissiveIntensity: 1.15, roughness: 0.12 }));
    tela.position.z = 0.0056;
    tablet.add(tela);
    function eixos(mao, sinal) {
      const inverso = mao.getWorldQuaternion(new THREE.Quaternion()).invert();
      const dedos = mao.getWorldPosition(new THREE.Vector3()).sub(mao.parent.getWorldPosition(new THREE.Vector3())).normalize();
      const palma = new THREE.Vector3(-sinal, 0, 0).addScaledVector(dedos, sinal * dedos.x).normalize();
      return { dedos: dedos.applyQuaternion(inverso), palma: palma.applyQuaternion(inverso) };
    }
    const esquerda = eixos(b.LeftHand, 1), direita = eixos(b.RightHand, -1);
    const topo = new THREE.Vector3(0, 0.5, 1).normalize();
    const normal = new THREE.Vector3(0.25, 0.8, -0.55).normalize();
    const y = topo.clone().addScaledVector(normal, -topo.dot(normal)).normalize();
    const x = new THREE.Vector3().crossVectors(y, normal);
    const matriz = new THREE.Matrix4().makeBasis(x, y, normal);
    const qFimTablet = new THREE.Quaternion().setFromRotationMatrix(matriz);
    const normalInicio = new THREE.Vector3(0.15, 0.95, -0.2).normalize();
    const topoInicio = new THREE.Vector3(0.2, 0, 1).addScaledVector(normalInicio, -new THREE.Vector3(0.2, 0, 1).dot(normalInicio)).normalize();
    const qInicioTablet = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(topoInicio, normalInicio), topoInicio, normalInicio));
    const centro = new THREE.Vector3(), pCentro = new THREE.Vector3(), normalMundo = new THREE.Vector3(), dedosMundo = new THREE.Vector3();
    const alvoE = new THREE.Vector3(), alvoD = new THREE.Vector3(), alvoOlhar = new THREE.Vector3();
    const inicio = new THREE.Vector3(0.17, b.Hips.getWorldPosition(new THREE.Vector3()).y + 0.12, 0.3);
    const fim = new THREE.Vector3(0.08, b.Spine.getWorldPosition(new THREE.Vector3()).y - 0.15, 0.37);
    const controle = new THREE.Vector3(0.24, inicio.y + 0.12, 0.48);
    const polo = new THREE.Vector3(), livre = raiz.worldToLocal(b.RightArm.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(-0.1, -0.52, 0.08));
    const qTablet = new THREE.Quaternion(), qRaiz = new THREE.Quaternion(), qMao = new THREE.Quaternion();
    const qDireitaInicio = new THREE.Quaternion(), qDireitaFim = new THREE.Quaternion(), qDireitaAlvo = new THREE.Quaternion();
    const dedosToque = new THREE.Vector3(-0.8, 0.15, -0.55).normalize();
    const palmo = 0.19;
    // O encaixe é fixo em relação à mão. A trajetória é resolvida pela inversa desse encaixe.
    matriz.setPosition(fim);
    matriz.premultiply(raiz.matrixWorld);
    alvoE.set(-0.12, -0.33 * 0.38, -0.035).applyMatrix4(matriz);
    ik.dobrar(b.LeftArm, b.LeftForeArm, b.LeftHand, alvoE, new THREE.Vector3(0.7, -1, -0.4));
    dedosMundo.set(0.55, 0.8, 0).transformDirection(matriz);
    normalMundo.set(0, 0, 1).transformDirection(matriz);
    ik.orientarMao(b.LeftHand, esquerda.dedos, esquerda.palma, dedosMundo, normalMundo);
    const encaixeMatriz = b.LeftHand.matrixWorld.clone().invert().multiply(matriz);
    const inversoEncaixe = encaixeMatriz.clone().invert();
    const socket = new THREE.Group();
    encaixeMatriz.decompose(socket.position, socket.quaternion, socket.scale);
    socket.add(tablet); b.LeftHand.add(socket);
    raiz.localToWorld(alvoD.copy(livre));
    ik.dobrar(b.RightArm, b.RightForeArm, b.RightHand, alvoD, new THREE.Vector3(-0.5, -1, -0.2));
    b.RightHand.getWorldQuaternion(qDireitaInicio);
    dedosMundo.copy(dedosToque).transformDirection(matriz);
    normalMundo.set(0, 0, -1).transformDirection(matriz);
    ik.orientarMao(b.RightHand, direita.dedos, direita.palma, dedosMundo, normalMundo);
    b.RightHand.getWorldQuaternion(qDireitaFim);
    qDireitaInicio.slerp(qDireitaFim, 0.50);
    const maoMatriz = new THREE.Matrix4(), rotacaoMatriz = new THREE.Matrix4();
    const escala = new THREE.Vector3(1, 1, 1), antecipacao = new THREE.Vector3();
    const informacao = { olhar: 0, chegada: 0, referenciaSettle: [0, 0, 0, 1], acessorio: 'tablet apoiado na palma esquerda', sobreposicao: [0, 0.04, 0.10, 0.16] };
    return {
      posar(t) {
        const tronco = suave(0.04, 0.58, t);
        const ombro = 0.20 + 0.80 * suave(0, 1, t), punho = 0.25 + 0.75 * suave(0.06, 1, t);
        const toque = 0.30 + 0.70 * suave(0.08, 1, t), olhar = suave(0.01, 0.35, t);
        // Antecipação de 8 mm, arco e settle de 1,4 grau, ambos reversíveis.
        const antes = Math.sin(Math.PI * suave(0, 0.18, t)) * (1 - suave(0.12, 0.20, t));
        const settle = Math.sin(Math.PI * suave(0.75, 1, t)) * THREE.MathUtils.degToRad(1.4);
        ik.girar(b.Spine, eixoX, tronco * 0.05);
        ik.girar(b.Spine, eixoZ, -tronco * 0.025);
        pCentro.copy(inicio).multiplyScalar((1 - ombro) ** 2).addScaledVector(controle, 2 * ombro * (1 - ombro)).addScaledVector(fim, ombro * ombro);
        pCentro.y -= antes * 0.008;
        ancorar(pCentro, centro, 0.45);
        raiz.getWorldQuaternion(qRaiz);
        qTablet.slerpQuaternions(qInicioTablet, qFimTablet, punho);
        qTablet.premultiply(qRaiz);
        matriz.compose(centro, qTablet, escala);
        maoMatriz.multiplyMatrices(matriz, inversoEncaixe);
        alvoE.setFromMatrixPosition(maoMatriz);
        polo.set(0.7, -1, -0.4).transformDirection(raiz.matrixWorld);
        ik.dobrar(b.LeftArm, b.LeftForeArm, b.LeftHand, alvoE, polo);
        qMao.setFromRotationMatrix(rotacaoMatriz.extractRotation(maoMatriz));
        ik.orientar(b.LeftHand, qMao);
        b.LeftHand.quaternion.toArray(informacao.referenciaSettle);
        ik.girar(b.LeftHand, eixoX, settle);
        socket.updateWorldMatrix(true, true);
        // A mão direita segue a tela real depois do settle, mantendo o contato.
        alvoD.set(0.24 * 0.08, 0.33 * 0.06, 0.0116).applyMatrix4(socket.matrixWorld);
        dedosMundo.copy(dedosToque).transformDirection(socket.matrixWorld);
        alvoD.addScaledVector(dedosMundo, -palmo);
        ancorar(livre, antecipacao, 0.35);
        alvoD.lerpVectors(antecipacao, alvoD, toque);
        alvoD.z += Math.sin(Math.PI * toque) * 0.075;
        polo.set(-0.5, -1, -0.2).transformDirection(raiz.matrixWorld);
        ik.dobrar(b.RightArm, b.RightForeArm, b.RightHand, alvoD, polo);
        normalMundo.set(0, 0, -1).transformDirection(socket.matrixWorld);
        // A palma acompanha a tela; os dedos articulados completam o apoio e o toque.
        ik.orientarMao(b.RightHand, direita.dedos, direita.palma, dedosMundo, normalMundo);
        b.RightHand.getWorldQuaternion(qDireitaAlvo);
        // Hemisfério fixo: evita a troca de rota de 180 graus ao voltar o scroll.
        const sinal = qDireitaAlvo.dot(qDireitaFim) < 0 ? -1 : 1;
        qMao.set(
          qDireitaInicio.x * (1 - toque) + qDireitaAlvo.x * toque * sinal,
          qDireitaInicio.y * (1 - toque) + qDireitaAlvo.y * toque * sinal,
          qDireitaInicio.z * (1 - toque) + qDireitaAlvo.z * toque * sinal,
          qDireitaInicio.w * (1 - toque) + qDireitaAlvo.w * toque * sinal,
        ).normalize();
        ik.orientar(b.RightHand, qMao);
        focarCabeca(olhar);
        ancorar(alvoOlhar.set(0.08, 1.02, 0.37), alvoOlhar, 1);
        ik.olhar(b.Head, b.neck, alvoOlhar, olhar, THREE.MathUtils.degToRad(12));
        informacao.olhar = olhar; informacao.chegada = toque;
      },
      info: () => informacao,
    };
  });
}
