import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THREE, AMBAR, criarEstacao, suave } from './base.js';

/** Componentes conexos com solda por posição: o anel original inclui costuras de UV. */
function separarAnel(modelo, cabeca) {
  let corpo;
  modelo.traverse((o) => { if (o.isSkinnedMesh) corpo = o; });
  const geo = corpo.geometry, pos = geo.attributes.position, indices = geo.index.array;
  const pais = new Int32Array(pos.count);
  const solda = new Map();
  const achar = (i) => { while (pais[i] !== i) { pais[i] = pais[pais[i]]; i = pais[i]; } return i; };
  const unir = (a, b) => { pais[achar(a)] = achar(b); };
  for (let i = 0; i < pos.count; i++) {
    pais[i] = i;
    const chave = `${Math.round(pos.getX(i) * 1e5)},${Math.round(pos.getY(i) * 1e5)},${Math.round(pos.getZ(i) * 1e5)}`;
    if (solda.has(chave)) unir(i, solda.get(chave)); else solda.set(chave, i);
  }
  for (let i = 0; i < indices.length; i += 3) { unir(indices[i], indices[i + 1]); unir(indices[i], indices[i + 2]); }
  const partes = new Map(), v = new THREE.Vector3();
  for (let i = 0; i < indices.length; i += 3) {
    const chave = achar(indices[i]);
    if (!partes.has(chave)) partes.set(chave, { indices: [], caixa: new THREE.Box3() });
    const parte = partes.get(chave);
    for (let k = 0; k < 3; k++) {
      const indice = indices[i + k];
      parte.indices.push(indice);
      corpo.localToWorld(corpo.getVertexPosition(indice, v));
      parte.caixa.expandByPoint(v);
    }
  }
  const altura = cabeca.getWorldPosition(new THREE.Vector3()).y;
  const candidatos = [...partes.values()].filter((p) => {
    const largura = p.caixa.max.x - p.caixa.min.x;
    return p.indices.length / 3 > 3500 && p.indices.length / 3 < 7000 && largura > 0.32 && largura < 0.5 && p.caixa.min.y > altura - 0.15;
  });
  if (candidatos.length !== 1) throw new Error(`Anel da agenda não identificado por conectividade (${candidatos.length}).`);
  const parte = candidatos[0], remover = new Set(parte.indices);
  const novos = new Map(), atributos = {}, lista = [];
  const inverso = cabeca.matrixWorld.clone().invert().multiply(corpo.matrixWorld);
  const indiceCabeca = corpo.skeleton.bones.indexOf(cabeca);
  const pele = corpo.bindMatrixInverse.clone().multiply(cabeca.matrixWorld).multiply(corpo.skeleton.boneInverses[indiceCabeca]).multiply(corpo.bindMatrix);
  const normal = new THREE.Matrix3().getNormalMatrix(inverso.clone().multiply(pele));
  for (const indice of parte.indices) if (!novos.has(indice)) { novos.set(indice, novos.size); lista.push(indice); }
  const geometria = new THREE.BufferGeometry();
  for (const [nome, atributo] of Object.entries(geo.attributes)) {
    if (nome === 'skinIndex' || nome === 'skinWeight') continue;
    const dados = new Float32Array(lista.length * atributo.itemSize);
    for (let i = 0; i < lista.length; i++) {
      if (nome === 'position' || nome === 'normal') {
        if (nome === 'position') corpo.getVertexPosition(lista[i], v).applyMatrix4(inverso);
        else v.fromBufferAttribute(atributo, lista[i]).applyMatrix3(normal).normalize();
        v.toArray(dados, i * 3);
      } else for (let k = 0; k < atributo.itemSize; k++) dados[i * atributo.itemSize + k] = atributo.getComponent(lista[i], k);
    }
    atributos[nome] = new THREE.BufferAttribute(dados, atributo.itemSize);
    geometria.setAttribute(nome, atributos[nome]);
  }
  geometria.setIndex(parte.indices.map((i) => novos.get(i)));
  geometria.computeBoundingBox();
  const centro = geometria.boundingBox.getCenter(new THREE.Vector3());
  geometria.translate(-centro.x, -centro.y, -centro.z);
  const anel = new THREE.Mesh(geometria, corpo.material);
  anel.name = 'anel-original';
  anel.position.copy(centro); anel.castShadow = true; anel.frustumCulled = false;
  cabeca.add(anel);
  const restantes = [];
  for (let i = 0; i < indices.length; i += 3) if (!remover.has(indices[i])) restantes.push(indices[i], indices[i + 1], indices[i + 2]);
  geo.setIndex(restantes);
  return { anel, triangulos: parte.indices.length / 3, largura: parte.caixa.max.x - parte.caixa.min.x };
}

export function criar(cena, opcoes) {
  return criarEstacao('agenda', cena, opcoes, ({ b, raiz, modelo, ik }) => {
    const original = separarAnel(modelo, b.Head);
    const eixoAnel = new THREE.Vector3(0, 1, 0).applyQuaternion(b.Head.getWorldQuaternion(new THREE.Quaternion()).invert());
    const capsulas = new THREE.InstancedMesh(new RoundedBoxGeometry(0.095, 0.034, 0.018, 2, 0.012), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 12);
    const pontos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 5);
    capsulas.frustumCulled = pontos.frustumCulled = false;
    raiz.add(capsulas, pontos);
    const objeto = new THREE.Object3D(), ambar = new THREE.Color(AMBAR), apagado = new THREE.Color(0x4c4234), cor = new THREE.Color();
    const slots = Array.from({ length: 12 }, (_, i) => {
      const angulo = -1.1 + i * 0.2;
      return new THREE.Vector3(Math.sin(angulo) * 0.62, 1.0 + Math.cos(angulo) * 0.34, 0.35 + Math.cos(angulo) * 0.08);
    });
    const escolhido = 3, alvo = new THREE.Vector3(), pulso = new THREE.Vector3(), polo = new THREE.Vector3();
    const inicio = raiz.worldToLocal(b.RightArm.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(-0.06, -0.43, 0.12));
    const controle = new THREE.Vector3(-0.40, 1.18, 0.30);
    const fim = slots[escolhido].clone().add(new THREE.Vector3(-0.01, -0.11, -0.055));
    const dedosLocal = new THREE.Vector3(0, 1, 0), palmaLocal = new THREE.Vector3(-0.56, 0, 0.83).normalize();
    const dedos = new THREE.Vector3(0.1, 0.7, 0.7).normalize(), palma = new THREE.Vector3(0, 0.7, -0.7).normalize();
    const qLocal = new THREE.Quaternion();
    const informacao = { olhar: 0, chegada: 0, slot: escolhido, slots: 12, pontosAcesos: 0, anelTriangulos: original.triangulos, anelLargura: original.largura };
    return {
      posar(t) {
        const chegada = suave(0.18, 0.85, t), olhar = suave(0.02, 0.44, t);
        pulso.copy(inicio).multiplyScalar((1 - chegada) ** 2).addScaledVector(controle, 2 * chegada * (1 - chegada)).addScaledVector(fim, chegada * chegada);
        raiz.localToWorld(pulso);
        polo.set(-0.65, -0.7, -0.2).transformDirection(raiz.matrixWorld);
        ik.dobrar(b.RightArm, b.RightForeArm, b.RightHand, pulso, polo);
        qLocal.copy(b.RightHand.quaternion);
        ik.orientarMao(b.RightHand, dedosLocal, palmaLocal, dedos, palma);
        b.RightHand.quaternion.slerp(qLocal, 1 - chegada);
        raiz.localToWorld(alvo.copy(slots[escolhido]));
        ik.olhar(b.Head, b.neck, alvo, olhar, 0.6);
        for (let i = 0; i < slots.length; i++) {
          objeto.position.copy(slots[i]);
          objeto.rotation.set(0, (i - 5.5) * -0.06, 0);
          objeto.scale.setScalar(Math.max(0.001, suave(0.02 + i * 0.012, 0.30 + i * 0.012, t)));
          objeto.updateMatrix(); capsulas.setMatrixAt(i, objeto.matrix);
          cor.copy(apagado);
          // Uma vaga vazia ganha âmbar entre 0,55 e 0,85; as demais ficam discretas.
          if (i === escolhido) cor.lerp(ambar, suave(0.55, 0.85, t));
          capsulas.setColorAt(i, cor);
        }
        let acesos = 0;
        for (let i = 0; i < 5; i++) {
          const luz = suave(0.85 + i * 0.025, 0.89 + i * 0.025, t);
          objeto.position.set(0.53, 1.29 - i * 0.05, 0.42); objeto.scale.setScalar(suave(0.45, 0.7, t)); objeto.rotation.set(0, 0, 0);
          objeto.updateMatrix(); pontos.setMatrixAt(i, objeto.matrix);
          cor.copy(apagado).lerp(ambar, luz); pontos.setColorAt(i, cor);
          if (luz > 0.95) acesos++;
        }
        capsulas.instanceMatrix.needsUpdate = capsulas.instanceColor.needsUpdate = true;
        pontos.instanceMatrix.needsUpdate = pontos.instanceColor.needsUpdate = true;
        informacao.olhar = olhar; informacao.chegada = chegada; informacao.pontosAcesos = acesos;
      },
      atualizar(tempo) { original.anel.quaternion.setFromAxisAngle(eixoAnel, tempo * 0.12); },
      info: () => informacao,
      descartar() { capsulas.dispose(); pontos.dispose(); },
    };
  });
}
