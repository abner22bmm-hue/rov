import { THREE, AMBAR, criarEstacao, encaixar, suave } from './base.js';

export function criar(cena, opcoes) {
  return criarEstacao('pagamento', cena, opcoes, (ctx) => {
    const { b, raiz, ik, ancorar, focarCabeca } = ctx;
    // COTOVELO/PULSO_ALVO e dimensões do relógio vêm do viewer aprovado.
    const inicio = raiz.worldToLocal(b.LeftArm.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(0.08, -0.44, 0.10));
    const fim = new THREE.Vector3(0.10, 1.35, 0.39);
    const controle = new THREE.Vector3(0.35, 1.11, 0.44);
    const dedosLocal = new THREE.Vector3(0, 1, 0);
    const palmaLocal = new THREE.Vector3(-1, 0, 0);
    const dedos = new THREE.Vector3(-0.2, 0.16, 0.25).normalize();
    const palma = new THREE.Vector3(0, -1, -0.35).normalize();
    const pulso = new THREE.Vector3(), pInicio = new THREE.Vector3(), pControle = new THREE.Vector3(), pFim = new THREE.Vector3();
    const alvo = new THREE.Vector3(), polo = new THREE.Vector3(), capturado = new THREE.Vector3();
    const qInicio = new THREE.Quaternion(), qFim = new THREE.Quaternion(), qAtual = new THREE.Quaternion();
    ik.dobrar(b.LeftArm, b.LeftForeArm, b.LeftHand, raiz.localToWorld(pulso.copy(inicio)), new THREE.Vector3(0.7, -0.65, -0.2));
    b.LeftHand.getWorldQuaternion(qInicio);
    ik.orientarMao(b.LeftHand, dedosLocal, palmaLocal, dedos, palma);
    b.LeftHand.getWorldQuaternion(qFim);
    const relogio = new THREE.Group();
    const pulseira = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 0.022, 32, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x2c271f, roughness: 0.32, metalness: 0.9, side: THREE.DoubleSide }),
    );
    pulseira.scale.set(0.062, 1, 0.056);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0035, 8, 32), new THREE.MeshStandardMaterial({ color: 0xb3a894, metalness: 1, roughness: 0.4 }));
    aro.position.z = 0.06;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const desenho = c.getContext('2d');
    desenho.fillStyle = '#d9952b'; desenho.fillRect(0, 0, 128, 128);
    desenho.strokeStyle = '#17140f'; desenho.lineWidth = 6; desenho.lineCap = 'round';
    desenho.beginPath(); desenho.moveTo(92, 48); desenho.lineTo(64, 64); desenho.lineTo(58, 22); desenho.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      desenho.beginPath(); desenho.moveTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50);
      desenho.lineTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58); desenho.stroke();
    }
    const textura = new THREE.CanvasTexture(c); textura.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.0245, 32), new THREE.MeshBasicMaterial({ map: textura, color: AMBAR, toneMapped: false, side: THREE.DoubleSide }));
    face.position.z = 0.0605;
    relogio.add(pulseira, aro, face);
    // Mostrador no dorso, não sobre a palma: base normalizada da mão na pose de leitura.
    const eixo = dedos.clone();
    const cima = new THREE.Vector3(0, 1, 0.35).addScaledVector(eixo, -new THREE.Vector3(0, 1, 0.35).dot(eixo)).normalize();
    const lado = new THREE.Vector3().crossVectors(eixo, cima);
    const matriz = new THREE.Matrix4().makeBasis(lado, eixo, cima);
    const centro = b.LeftHand.getWorldPosition(new THREE.Vector3()).addScaledVector(eixo, -0.03);
    matriz.setPosition(centro);
    const local = b.LeftHand.matrixWorld.clone().invert().multiply(matriz);
    const posicao = new THREE.Vector3(), rotacao = new THREE.Quaternion(), escala = new THREE.Vector3();
    local.decompose(posicao, rotacao, escala);
    encaixar(b.LeftHand, relogio, posicao, rotacao);
    const informacao = { olhar: 0, chegada: 0, acessorio: 'relógio no pulso esquerdo' };
    return {
      posar(t) {
        const chegada = suave(0.10, 0.88, t), olhar = suave(0.01, 0.36, t);
        b.LeftHand.getWorldPosition(capturado);
        ancorar(inicio, pInicio, 0.65);
        ancorar(controle, pControle, 0.65);
        ancorar(fim, pFim, 0.55);
        pulso.copy(pInicio).multiplyScalar((1 - chegada) ** 2)
          .addScaledVector(pControle, 2 * chegada * (1 - chegada))
          .addScaledVector(pFim, chegada * chegada);
        pulso.lerp(capturado, Math.sin(Math.PI * chegada) * 0.25);
        polo.set(0.65, -0.68, -0.22).transformDirection(raiz.matrixWorld);
        ik.dobrar(b.LeftArm, b.LeftForeArm, b.LeftHand, pulso, polo);
        qAtual.slerpQuaternions(qInicio, qFim, chegada);
        ik.orientar(b.LeftHand, qAtual);
        // A cabeça estabiliza e mira o destino quando o antebraço ainda está subindo.
        focarCabeca(olhar);
        ancorar(alvo.set(0.10, 1.18, 0.39), alvo, 1);
        ik.olhar(b.Head, b.neck, alvo, olhar, 0.55);
        face.material.color.setScalar(0.75 + chegada * 0.25);
        informacao.olhar = olhar; informacao.chegada = chegada;
      },
      info: () => informacao,
    };
  });
}
