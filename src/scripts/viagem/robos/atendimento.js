import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THREE, criarEstacao, encaixar, suave } from './base.js';

export function criar(cena, opcoes) {
  return criarEstacao('atendimento', cena, opcoes, (ctx) => {
    const { b, raiz, modelo, ik } = ctx;
    // Medidas e caminho do telefone aprovados em robo3d.js; a palma continua aberta.
    const palma = new THREE.Vector3(-0.56, 0, 0.83).normalize();
    const dedos = new THREE.Vector3(0, 1, 0);
    const lado = new THREE.Vector3().crossVectors(dedos, palma);
    const celular = new THREE.Group();
    celular.add(new THREE.Mesh(
      new RoundedBoxGeometry(0.074, 0.152, 0.008, 3, 0.0035),
      new THREE.MeshStandardMaterial({ color: 0x8a847b, metalness: 1, roughness: 0.32 }),
    ));
    celular.add(new THREE.Mesh(
      new RoundedBoxGeometry(0.070, 0.148, 0.0084, 2, 0.003),
      new THREE.MeshStandardMaterial({ color: 0x0c0b0a, metalness: 0.2, roughness: 0.12 }),
    ));
    const qCelular = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(dedos.clone().negate(), lado, palma));
    let palmaAlta = 1;
    const capacete = [];
    modelo.traverse((malha) => {
      if (!malha.isSkinnedMesh) return;
      const indice = malha.skeleton.bones.indexOf(b.RightHand);
      const indiceCabeca = malha.skeleton.bones.indexOf(b.Head);
      const inversoCabeca = b.Head.matrixWorld.clone().invert();
      const matriz = malha.skeleton.boneInverses[indice].clone().multiply(malha.bindMatrix);
      const pos = malha.geometry.attributes.position, juntas = malha.geometry.attributes.skinIndex, pesos = malha.geometry.attributes.skinWeight;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        let peso = 0, pesoCabeca = 0;
        for (let k = 0; k < 4; k++) {
          if (juntas.getComponent(i, k) === indice) peso += pesos.getComponent(i, k);
          if (juntas.getComponent(i, k) === indiceCabeca) pesoCabeca += pesos.getComponent(i, k);
        }
        if (pesoCabeca > 0.5) {
          malha.localToWorld(malha.getVertexPosition(i, v)).applyMatrix4(inversoCabeca);
          capacete.push(v.clone());
        }
        if (peso < 0.9) continue;
        v.fromBufferAttribute(pos, i).applyMatrix4(matriz);
        if (Math.abs(v.y - 7) < 4.2 && Math.abs(v.dot(lado) + 4.5) < 8) palmaAlta = Math.max(palmaAlta, v.dot(palma));
      }
    });
    const naMao = lado.clone().multiplyScalar(-4.5).addScaledVector(dedos, 7).addScaledVector(palma, palmaAlta + 0.62);
    encaixar(b.RightHand, celular, naMao, qCelular);
    const inicio = raiz.worldToLocal(b.RightArm.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(0.01, -0.27, 0.22));
    const controle = inicio.clone().add(new THREE.Vector3(-0.06, 0.27, 0.08));
    const pulso = new THREE.Vector3(), fim = new THREE.Vector3(), alvo = new THREE.Vector3();
    const dedosMundo = new THREE.Vector3(), palmaMundo = new THREE.Vector3(), polo = new THREE.Vector3();
    const qMao = new THREE.Quaternion(), qInicio = new THREE.Quaternion(), qFim = new THREE.Quaternion();
    const temporario = new THREE.Vector3(), qHead = new THREE.Quaternion();
    ik.orientarMao(b.RightHand, dedos, palma, new THREE.Vector3(0.35, 0.05, 0.94), new THREE.Vector3(0, 1, -0.2));
    b.RightHand.getWorldQuaternion(qInicio);
    // Orientação final da palma calculada antes de cada IK para acompanhar a cabeça capturada.
    const orelha = new THREE.Vector3(-11.9, 9.8, 3.5);
    const ponta = new THREE.Vector3(0, 1, 0.15);
    const normal = new THREE.Vector3(1, 0, 0);
    const escalaMao = b.RightHand.getWorldScale(new THREE.Vector3()).x;
    const qFace = new THREE.Quaternion(), qInverso = new THREE.Quaternion();
    const eu = new THREE.Vector3(), ev = new THREE.Vector3(), en = new THREE.Vector3();
    const escalaCabeca = b.Head.getWorldScale(new THREE.Vector3()).x;
    const informacao = { olhar: 0, chegada: 0, acessorio: 'celular sobre a palma aberta' };
    return {
      posar(t) {
        const chegada = suave(0.10, 0.90, t);
        const olhar = suave(0.02, 0.42, t);
        // O olhar antecipa o destino, sem seguir a mão atrasada.
        b.Head.localToWorld(alvo.copy(orelha));
        alvo.z += 0.25;
        ik.olhar(b.Head, b.neck, alvo, olhar * 0.8, 0.32);
        b.Head.getWorldQuaternion(qHead);
        dedosMundo.copy(ponta).transformDirection(raiz.matrixWorld);
        palmaMundo.copy(normal).applyQuaternion(qHead);
        ik.orientarMao(b.RightHand, dedos, palma, dedosMundo, palmaMundo);
        b.RightHand.getWorldQuaternion(qFim);
        // Tela encostada na lateral externa, com a mesma folga de 1,5 mm do viewer.
        b.Head.localToWorld(fim.copy(orelha));
        // Mesma prova de saliência do viewer, refeita na orientação atual do capacete.
        qFace.copy(qFim).multiply(qCelular);
        qInverso.copy(qHead).invert();
        eu.set(1, 0, 0).applyQuaternion(qFace).applyQuaternion(qInverso);
        ev.set(0, 1, 0).applyQuaternion(qFace).applyQuaternion(qInverso);
        en.set(0, 0, 1).applyQuaternion(qFace).applyQuaternion(qInverso);
        let saliente = Infinity;
        for (const vertice of capacete) {
          temporario.subVectors(vertice, orelha).multiplyScalar(escalaCabeca);
          if (Math.abs(temporario.dot(eu)) < 0.037 && Math.abs(temporario.dot(ev)) < 0.076) saliente = Math.min(saliente, temporario.dot(en));
        }
        fim.addScaledVector(palmaMundo, (Number.isFinite(saliente) ? saliente : 0) - 0.0015 - 0.0042);
        temporario.copy(naMao).multiplyScalar(escalaMao).applyQuaternion(qFim);
        fim.sub(temporario);
        raiz.worldToLocal(fim);
        pulso.copy(inicio).multiplyScalar((1 - chegada) ** 2)
          .addScaledVector(controle, 2 * chegada * (1 - chegada)).addScaledVector(fim, chegada * chegada);
        raiz.localToWorld(pulso);
        polo.set(-0.5 - chegada * 0.5, -0.3 - chegada * 0.1, -0.3 + chegada * 0.65).transformDirection(raiz.matrixWorld);
        ik.dobrar(b.RightArm, b.RightForeArm, b.RightHand, pulso, polo);
        qMao.slerpQuaternions(qInicio, qFim, chegada);
        ik.orientar(b.RightHand, qMao);
        informacao.olhar = olhar;
        informacao.chegada = chegada;
      },
      info: () => informacao,
    };
  });
}
