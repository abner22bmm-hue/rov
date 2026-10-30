import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THREE, criarEstacao, encaixar, suave } from './base.js';

export function criar(cena, opcoes) {
  return criarEstacao('atendimento', cena, opcoes, (ctx) => {
    const { b, raiz, modelo, ik, ancorar, focarCabeca } = ctx;
    // Telefone apoiado na palma; o auto-rig fecha os dedos ao redor da borda.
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
    const escalaCabeca = b.Head.getWorldScale(new THREE.Vector3()).x;
    const escalaMao = b.RightHand.getWorldScale(new THREE.Vector3()).x;
    const inversoCabeca = b.Head.matrixWorld.clone().invert();
    modelo.traverse((malha) => {
      if (!malha.isSkinnedMesh) return;
      const indice = malha.skeleton.bones.indexOf(b.RightHand);
      const indiceCabeca = malha.skeleton.bones.indexOf(b.Head);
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

    // Saliência e encaixe na lateral do capacete pré-calculados uma única vez no espaço local de Head.
    const orelha = new THREE.Vector3(-11.9, 9.8, 3.5);
    const qHeadBind = b.Head.getWorldQuaternion(new THREE.Quaternion());
    const qFimBind = ik.maoComo(dedos, palma, new THREE.Vector3(0, 1, 0.15), new THREE.Vector3(1, 0, 0).applyQuaternion(qHeadBind), new THREE.Quaternion());
    const qFimLocalCabeca = qHeadBind.clone().invert().multiply(qFimBind);
    const qFaceLocal = qFimLocalCabeca.clone().multiply(qCelular);
    const eu = new THREE.Vector3(1, 0, 0).applyQuaternion(qFaceLocal);
    const ev = new THREE.Vector3(0, 1, 0).applyQuaternion(qFaceLocal);
    const en = new THREE.Vector3(0, 0, 1).applyQuaternion(qFaceLocal);
    let saliente = Infinity;
    const dVert = new THREE.Vector3();
    for (const vertice of capacete) {
      dVert.subVectors(vertice, orelha).multiplyScalar(escalaCabeca);
      if (Math.abs(dVert.dot(eu)) < 0.037 && Math.abs(dVert.dot(ev)) < 0.076) saliente = Math.min(saliente, dVert.dot(en));
    }
    const folga = (Number.isFinite(saliente) ? saliente : 0) - 0.0015 - 0.0042;
    const pulsoFimLocalCabeca = orelha.clone()
      .addScaledVector( new THREE.Vector3(1, 0, 0), folga / escalaCabeca )
      .sub(naMao.clone().multiplyScalar(escalaMao / escalaCabeca).applyQuaternion(qFimLocalCabeca));

    const inicio = raiz.worldToLocal(b.RightArm.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(0.01, -0.22, 0.26));
    const controle = inicio.clone().add(new THREE.Vector3(-0.08, 0.22, 0.20));
    const qInicioLocal = qHeadBind.clone().invert().multiply(
      ik.maoComo(dedos, palma, new THREE.Vector3(0.35, 0.05, 0.94), new THREE.Vector3(0, 1, -0.2), new THREE.Quaternion()),
    );
    const pulso = new THREE.Vector3(), pInicio = new THREE.Vector3(), pControle = new THREE.Vector3();
    const fim = new THREE.Vector3(), alvo = new THREE.Vector3(), capturado = new THREE.Vector3(), polo = new THREE.Vector3();
    const qMao = new THREE.Quaternion(), qInicio = new THREE.Quaternion(), qFim = new THREE.Quaternion(), qHead = new THREE.Quaternion(), qPeito = new THREE.Quaternion();
    const informacao = { olhar: 0, chegada: 0, salienteMetros: Number.isFinite(saliente) ? +saliente.toFixed(4) : 0, acessorio: 'celular seguro pelos dedos e polegar' };

    function posicionarBraco(chegada) {
      b.RightHand.getWorldPosition(capturado);
      b.Head.getWorldQuaternion(qHead);
      b.Spine02.getWorldQuaternion(qPeito);
      qInicio.copy(qPeito).multiply(qInicioLocal);
      qFim.copy(qHead).multiply(qFimLocalCabeca);
      b.Head.localToWorld(fim.copy(pulsoFimLocalCabeca));
      ancorar(inicio, pInicio, 0.85);
      ancorar(controle, pControle, 0.85);
      pulso.copy(pInicio).multiplyScalar((1 - chegada) ** 2)
        .addScaledVector(pControle, 2 * chegada * (1 - chegada))
        .addScaledVector(fim, chegada * chegada);
      // Mistura parte do arco capturado do clipe telefone no meio da subida, mantendo início e chegada exatos.
      pulso.lerp(capturado, Math.sin(Math.PI * chegada) * 0.12);
      polo.set(-0.65, -0.45 - chegada * 0.35, 0.22 - chegada * 0.12).transformDirection(raiz.matrixWorld);
      ik.dobrar(b.RightArm, b.RightForeArm, b.RightHand, pulso, polo);
      qMao.slerpQuaternions(qInicio, qFim, chegada);
      ik.orientar(b.RightHand, qMao);
    }

    return {
      posar(t) {
        const chegada = suave(0.12, 0.88, t);
        const olhar = suave(0.01, 0.36, t);
        focarCabeca(olhar);
        ancorar(alvo.set(0.32, 1.36, 0.85), alvo, 1);
        ik.olhar(b.Head, b.neck, alvo, olhar, 0.42);
        posicionarBraco(chegada);
        informacao.olhar = olhar;
        informacao.chegada = chegada;
      },
      acompanharCabeca(t) {
        posicionarBraco(suave(0.12, 0.88, t));
      },
      info: () => informacao,
    };
  });
}
