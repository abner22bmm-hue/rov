import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THREE, AMBAR, criarEstacao, suave } from './base.js';

/** Menor autovetor da matriz de covariância 3x3 (PCA): normal exata do plano do anel. */
function normalPlanoAnel(atributoPosicao, cabeca) {
  let mx = 0, my = 0, mz = 0;
  for (let i = 0; i < atributoPosicao.count; i++) {
    mx += atributoPosicao.getX(i); my += atributoPosicao.getY(i); mz += atributoPosicao.getZ(i);
  }
  mx /= atributoPosicao.count; my /= atributoPosicao.count; mz /= atributoPosicao.count;
  let cxx = 0, cxy = 0, cxz = 0, cyy = 0, cyz = 0, czz = 0;
  for (let i = 0; i < atributoPosicao.count; i++) {
    const x = atributoPosicao.getX(i) - mx, y = atributoPosicao.getY(i) - my, z = atributoPosicao.getZ(i) - mz;
    cxx += x * x; cxy += x * y; cxz += x * z;
    cyy += y * y; cyz += y * z; czz += z * z;
  }
  const a = [[cxx, cxy, cxz], [cxy, cyy, cyz], [cxz, cyz, czz]];
  const v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let passo = 0; passo < 16; passo++) {
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(a[p][q]) < 1e-10) continue;
      const tau = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = (tau < 0 ? -1 : 1) / (Math.abs(tau) + Math.sqrt(1 + tau * tau));
      const c = 1 / Math.sqrt(1 + t * t), s = t * c;
      const app = a[p][p] - t * a[p][q], aqq = a[q][q] + t * a[p][q];
      a[p][p] = app; a[q][q] = aqq; a[p][q] = a[q][p] = 0;
      for (let r = 0; r < 3; r++) if (r !== p && r !== q) {
        const arp = c * a[r][p] - s * a[r][q], arq = s * a[r][p] + c * a[r][q];
        a[r][p] = a[p][r] = arp; a[r][q] = a[q][r] = arq;
      }
      for (let r = 0; r < 3; r++) {
        const vrp = c * v[r][p] - s * v[r][q], vrq = s * v[r][p] + c * v[r][q];
        v[r][p] = vrp; v[r][q] = vrq;
      }
    }
  }
  const menor = [a[0][0], a[1][1], a[2][2]].indexOf(Math.min(a[0][0], a[1][1], a[2][2]));
  const eixo = new THREE.Vector3(v[0][menor], v[1][menor], v[2][menor]).normalize();
  const cimaCabeca = new THREE.Vector3(0, 1, 0).applyQuaternion(cabeca.getWorldQuaternion(new THREE.Quaternion()).invert());
  if (eixo.dot(cimaCabeca) < 0) eixo.negate();
  return eixo;
}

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
  const eixo = normalPlanoAnel(geometria.attributes.position, cabeca);
  const anel = new THREE.Mesh(geometria, corpo.material);
  anel.name = 'anel-original';
  anel.position.copy(centro); anel.castShadow = true; anel.frustumCulled = false;
  cabeca.add(anel);
  const restantes = [];
  for (let i = 0; i < indices.length; i += 3) if (!remover.has(indices[i])) restantes.push(indices[i], indices[i + 1], indices[i + 2]);
  geo.setIndex(restantes);
  return { anel, centro, eixo, triangulos: parte.indices.length / 3, largura: parte.caixa.max.x - parte.caixa.min.x };
}

function criarGeometriaMolduraVaga(largura, altura, raio, borda, profundidade) {
  const contorno = (l, a, r) => {
    const p = new THREE.Path();
    const x = l / 2, y = a / 2;
    p.moveTo(-x + r, -y);
    p.lineTo(x - r, -y); p.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
    p.lineTo(x, y - r); p.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
    p.lineTo(-x + r, y); p.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
    p.lineTo(-x, -y + r); p.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
    return p;
  };
  const forma = new THREE.Shape(contorno(largura, altura, raio).getPoints(12));
  forma.holes.push(contorno(largura - borda * 2, altura - borda * 2, Math.max(0.002, raio - borda)).toPath ? contorno(largura - borda * 2, altura - borda * 2, Math.max(0.002, raio - borda)) : new THREE.Path(contorno(largura - borda * 2, altura - borda * 2, Math.max(0.002, raio - borda)).getPoints(12)));
  const geo = new THREE.ExtrudeGeometry(forma, { depth: profundidade, bevelEnabled: false, curveSegments: 8 });
  geo.translate(0, 0, -profundidade / 2);
  return geo;
}

export function criar(cena, opcoes) {
  return criarEstacao('agenda', cena, opcoes, ({ b, raiz, modelo, ik, ancorar, focarCabeca }) => {
    const original = separarAnel(modelo, b.Head);
    // Cápsulas em areia (#b3a894) com borda bronze (#6e4f28) para contraste nítido tanto sobre o corpo branco
    // quanto sobre o fundo grafite (#17140f), num arco amplo na altura do peito, mais a moldura vazada da vaga vazia.
    const geoCapsula = new RoundedBoxGeometry(0.048, 0.028, 0.011, 3, 0.007);
    const matPainel = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const capsulas = new THREE.InstancedMesh(geoCapsula, matPainel, 24);
    const geoMoldura = criarGeometriaMolduraVaga(0.052, 0.031, 0.008, 0.0055, 0.012);
    const matMoldura = new THREE.MeshBasicMaterial({ color: 0x8f5a12, toneMapped: false });
    const molduraVaga = new THREE.Mesh(geoMoldura, matMoldura);
    const geoPonto = new THREE.SphereGeometry(0.014, 14, 10);
    const matPonto = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const pontos = new THREE.InstancedMesh(geoPonto, matPonto, 5);
    capsulas.frustumCulled = molduraVaga.frustumCulled = pontos.frustumCulled = false;
    raiz.add(capsulas, molduraVaga, pontos);

    const objeto = new THREE.Object3D();
    const ambar = new THREE.Color(AMBAR);
    const bronze = new THREE.Color(0x8f5a12);
    const areia = new THREE.Color(0xb3a894);
    const bordaEscura = new THREE.Color(0x6e4f28);
    const pontoInativo = new THREE.Color(0x6e5330);
    const cor = new THREE.Color();
    const desvioOlhar = new THREE.Vector3(-0.02, -0.05, 0);
    const avancoFace = new THREE.Vector3();
    // Arco de 12 vagas separadas (corda de 0,80 m) na altura do peito (y de 1,30 a 1,38 m) com 16 cm de curva real em profundidade (z de 0,43 a 0,59 m).
    const slots = Array.from({ length: 12 }, (_, i) => {
      const u = (i - 5.5) / 5.5;
      const curva = 1 - u * u;
      return new THREE.Vector3(
        u * 0.40 + curva * 0.035,
        1.38 - curva * 0.08,
        0.43 + curva * 0.16,
      );
    });
    const escolhido = 3;
    const alvo = new THREE.Vector3(), pulso = new THREE.Vector3(), pInicio = new THREE.Vector3(), pControle = new THREE.Vector3(), pFim = new THREE.Vector3();
    const polo = new THREE.Vector3(), capturado = new THREE.Vector3();
    const inicio = raiz.worldToLocal(b.RightArm.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(-0.02, -0.44, 0.14));
    const controle = new THREE.Vector3(-0.20, 1.18, 0.40);
    // A mão direita alcança à frente na altura do peito, pairando junto à vaga escolhida.
    const fim = slots[escolhido].clone().add(new THREE.Vector3(-0.018, -0.058, -0.088));
    const dedosLocal = new THREE.Vector3(0, 1, 0), palmaLocal = new THREE.Vector3(-0.56, 0, 0.83).normalize();
    const dedos = new THREE.Vector3(0.06, 0.44, 0.89).normalize(), palma = new THREE.Vector3(0.12, 0.86, -0.49).normalize();
    const qInicio = new THREE.Quaternion(), qFim = new THREE.Quaternion(), qMao = new THREE.Quaternion();
    ik.dobrar(b.RightArm, b.RightForeArm, b.RightHand, raiz.localToWorld(pulso.copy(inicio)), new THREE.Vector3(-0.35, -0.9, -0.3));
    b.RightHand.getWorldQuaternion(qInicio);
    ik.orientarMao(b.RightHand, dedosLocal, palmaLocal, dedos, palma);
    b.RightHand.getWorldQuaternion(qFim);
    const informacao = {
      olhar: 0, chegada: 0, slot: escolhido, slots: 12, pontosAcesos: 0,
      anelTriangulos: original.triangulos, anelLargura: original.largura,
      eixoAnel: original.eixo.toArray().map((n) => +n.toFixed(4)),
    };
    return {
      posar(t) {
        const chegada = suave(0.16, 0.84, t), olhar = suave(0.01, 0.36, t);
        b.RightHand.getWorldPosition(capturado);
        ancorar(inicio, pInicio, 0.85);
        ancorar(controle, pControle, 0.65);
        ancorar(fim, pFim, 0.35);
        pulso.copy(pInicio).multiplyScalar((1 - chegada) ** 2)
          .addScaledVector(pControle, 2 * chegada * (1 - chegada))
          .addScaledVector(pFim, chegada * chegada);
        pulso.lerp(capturado, Math.sin(Math.PI * chegada) * 0.18);
        polo.set(-0.32, -0.88, -0.30).transformDirection(raiz.matrixWorld);
        ik.dobrar(b.RightArm, b.RightForeArm, b.RightHand, pulso, polo);
        qMao.slerpQuaternions(qInicio, qFim, chegada);
        ik.orientar(b.RightHand, qMao);
        focarCabeca(olhar);
        ancorar(alvo.copy(slots[escolhido]).add(desvioOlhar), alvo, 1);
        ik.olhar(b.Head, b.neck, alvo, olhar, 0.55);

        const preenchimentoAmbar = suave(0.55, 0.85, t);
        for (let i = 0; i < slots.length; i++) {
          const entrada = Math.max(0.001, suave(0.02 + i * 0.012, 0.28 + i * 0.012, t));
          const u = (i - 5.5) / 5.5;
          objeto.position.copy(slots[i]);
          objeto.rotation.set(-0.16, u * 0.32, -u * 0.10);
          if (i === escolhido) {
            molduraVaga.position.copy(objeto.position);
            molduraVaga.rotation.copy(objeto.rotation);
            molduraVaga.scale.setScalar(entrada);
            molduraVaga.material.color.copy(bronze).lerp(ambar, preenchimentoAmbar);
            // Enquanto vazia (t < 0,55) só aparece a moldura vazada; depois o núcleo âmbar preenche a vaga.
            objeto.scale.setScalar(Math.max(0.001, entrada * preenchimentoAmbar));
            objeto.updateMatrix();
            capsulas.setMatrixAt(i, objeto.matrix);
            capsulas.setColorAt(i, ambar);
            objeto.scale.setScalar(0.0001);
            objeto.updateMatrix();
            capsulas.setMatrixAt(i + 12, objeto.matrix);
            capsulas.setColorAt(i + 12, ambar);
          } else {
            objeto.scale.setScalar(entrada);
            objeto.updateMatrix();
            capsulas.setMatrixAt(i, objeto.matrix);
            capsulas.setColorAt(i, bordaEscura);
            avancoFace.set(0, 0, 0.0014).applyEuler(objeto.rotation);
            objeto.position.add(avancoFace);
            objeto.scale.set(entrada * 0.82, entrada * 0.72, entrada * 1.04);
            objeto.updateMatrix();
            capsulas.setMatrixAt(i + 12, objeto.matrix);
            capsulas.setColorAt(i + 12, areia);
          }
        }
        let acesos = 0;
        const escalaPontos = Math.max(0.001, suave(0.20, 0.48, t));
        for (let i = 0; i < 5; i++) {
          const luz = suave(0.84 + i * 0.025, 0.89 + i * 0.025, t);
          // Cinco pontos ao lado esquerdo superior do arco, fora da silhueta do corpo branco.
          objeto.position.set(-0.41 + i * 0.042, 1.47 - i * 0.010, 0.44 + i * 0.024);
          objeto.scale.setScalar(escalaPontos);
          objeto.rotation.set(0, 0, 0);
          objeto.updateMatrix();
          pontos.setMatrixAt(i, objeto.matrix);
          cor.copy(pontoInativo).lerp(ambar, luz);
          pontos.setColorAt(i, cor);
          if (luz > 0.95) acesos++;
        }
        capsulas.instanceMatrix.needsUpdate = capsulas.instanceColor.needsUpdate = true;
        pontos.instanceMatrix.needsUpdate = pontos.instanceColor.needsUpdate = true;
        informacao.olhar = olhar; informacao.chegada = chegada; informacao.pontosAcesos = acesos;
      },
      atualizar(tempo) {
        original.anel.quaternion.setFromAxisAngle(original.eixo, tempo * 0.28);
        original.anel.position.copy(original.centro).addScaledVector(original.eixo, Math.sin(tempo * 1.5) * 0.25);
      },
      info: () => informacao,
      descartar() {
        capsulas.dispose(); geoCapsula.dispose(); matPainel.dispose();
        geoMoldura.dispose(); matMoldura.dispose();
        pontos.dispose(); geoPonto.dispose(); matPonto.dispose();
      },
    };
  });
}
