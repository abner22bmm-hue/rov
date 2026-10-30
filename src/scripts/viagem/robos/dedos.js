import * as THREE from 'three';

const NOMES = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
const clamp = THREE.MathUtils.clamp;
const ease = (a, b, t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/** Auto-rig no bind: PCA no plano XZ da mão, quatro grupos de pontas e polegar lateral.
 * Mantém a geometria/textura original. A palma conserva o peso antigo; só a parcela da mão
 * é redistribuída, com transições contínuas na raiz e entre as três falanges.
 */
export function articularDedos(modelo, b, id) {
  const maos = [];
  modelo.updateWorldMatrix(true, true);
  modelo.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    const anterior = mesh.skeleton;
    const bones = [...anterior.bones], inverses = anterior.boneInverses.map((m) => m.clone());
    const geo = mesh.geometry, pos = geo.attributes.position;
    const indices = geo.attributes.skinIndex, antigos = geo.attributes.skinWeight;
    const pesos = new THREE.Float32BufferAttribute(Array.from({ length: antigos.count * 4 }, (_, k) => antigos.getComponent(Math.floor(k / 4), k % 4)), 4);
    geo.setAttribute('skinWeight', pesos);
    for (const lado of ['Left', 'Right']) {
      const mao = b[`${lado}Hand`], indice = bones.indexOf(mao);
      if (indice < 0) continue;
      const local = inverses[indice].clone().multiply(mesh.bindMatrix);
      const pontos = [], v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        let peso = 0;
        for (let k = 0; k < 4; k++) if (indices.getComponent(i, k) === indice) peso += pesos.getComponent(i, k);
        if (peso < 0.05) continue;
        v.fromBufferAttribute(pos, i).applyMatrix4(local);
        pontos.push({ i, peso, p: v.clone() });
      }
      if (!pontos.length) continue;
      const altura = Math.max(...pontos.map(({ p }) => p.y));
      const topo = pontos.filter(({ p }) => p.y > altura * 0.68);
      const mx = topo.reduce((s, { p }) => s + p.x, 0) / topo.length;
      const mz = topo.reduce((s, { p }) => s + p.z, 0) / topo.length;
      let xx = 0, xz = 0, zz = 0;
      for (const { p } of topo) { xx += (p.x - mx) ** 2; xz += (p.x - mx) * (p.z - mz); zz += (p.z - mz) ** 2; }
      const angulo = Math.atan2(2 * xz, xx - zz) / 2;
      const lateral = new THREE.Vector3(Math.cos(angulo), 0, Math.sin(angulo));
      // Palma voltada para o mesmo lado anatômico das bases usadas no IK.
      const normal = new THREE.Vector3().crossVectors(lateral, new THREE.Vector3(0, 1, 0));
      const palmaEsperada = id === 'agenda' ? new THREE.Vector3(lado === 'Right' ? -0.9 : 0.9, 0, -0.44)
        : id === 'pagamento' ? new THREE.Vector3(lado === 'Right' ? 0.6 : -0.6, 0, 0.8)
          : new THREE.Vector3(lado === 'Right' ? -0.56 : 0.56, 0, 0.83);
      if (normal.dot(palmaEsperada) < 0) normal.negate();
      for (const ponto of pontos) ponto.x = ponto.p.dot(lateral);
      const xs = topo.map(({ p }) => p.dot(lateral)).sort((a, z) => a - z);
      let centros = [0.08, 0.35, 0.65, 0.92].map((u) => xs[Math.floor(u * (xs.length - 1))]);
      for (let n = 0; n < 20; n++) {
        const grupos = centros.map(() => []);
        for (const x of xs) {
          const dist = centros.map((c) => Math.abs(c - x));
          grupos[dist.indexOf(Math.min(...dist))].push(x);
        }
        centros = grupos.map((g, i) => g.length ? g.reduce((s, x) => s + x, 0) / g.length : centros[i]);
      }
      centros.sort((a, z) => a - z);
      const baixos = pontos.filter(({ p }) => p.y > altura * 0.28 && p.y < altura * 0.60);
      const min = Math.min(...baixos.map(({ x }) => x)), max = Math.max(...baixos.map(({ x }) => x));
      const sinal = centros[0] - min > max - centros[3] ? -1 : 1;
      const ordem = sinal < 0 ? centros : [...centros].reverse();
      const largura = centros[3] - centros[0];
      const borda = sinal < 0 ? centros[0] : centros[3];
      const polegar = pontos.filter(({ p, x }) => p.y > altura * 0.27 && p.y < altura * 0.72 && (x - borda) * sinal > largura * 0.13);
      const ponta = polegar.reduce((a, p) => p.x * sinal > a.x * sinal ? p : a, polegar[0] ?? pontos[0]);
      const dedos = [];
      for (let dedo = 0; dedo < 5; dedo++) {
        const thumb = dedo === 0;
        const x = thumb ? borda + sinal * largura * 0.03 : ordem[dedo - 1];
        const y = altura * (thumb ? 0.30 : 0.55);
        const amostras = pontos.filter((p) => Math.abs(p.x - x) < largura * 0.13 && Math.abs(p.p.y - y) < altura * 0.1);
        const z = amostras.reduce((s, { p }) => s + p.dot(normal), 0) / Math.max(1, amostras.length);
        const origem = lateral.clone().multiplyScalar(x).add(new THREE.Vector3(0, y, 0)).addScaledVector(normal, z);
        const direcao = thumb ? ponta.p.clone().sub(origem).normalize() : new THREE.Vector3(0, 1, 0);
        const grupo = pontos.filter((p) => p.p.y > y && Math.abs(p.x - x) < largura * 0.18);
        const comprimento = thumb ? origem.distanceTo(ponta.p) : Math.max(altura * 0.18, ...grupo.map(({ p }) => p.y - y));
        const eixo = new THREE.Vector3().crossVectors(direcao, normal).normalize();
        let pai = mao;
        const juntas = [], ids = [];
        const partes = [0, 0.43, 0.75];
        for (let falange = 0; falange < 3; falange++) {
          const bone = new THREE.Bone(); bone.name = `${lado}Hand${NOMES[dedo]}${falange + 1}`;
          bone.position.copy(falange ? direcao.clone().multiplyScalar(comprimento * (partes[falange] - partes[falange - 1])) : origem);
          pai.add(bone); bone.updateWorldMatrix(true, false);
          ids.push(bones.length); bones.push(bone);
          inverses.push(bone.matrixWorld.clone().invert().multiply(mao.matrixWorld).multiply(inverses[indice]));
          b[bone.name] = bone; juntas.push(bone); pai = bone;
        }
        dedos.push({ juntas, ids, origem, direcao, comprimento, eixo, normal, thumb });
      }
      for (const ponto of pontos) {
        const { i, p, x, peso } = ponto;
        const thumb = (x - borda) * sinal > largura * 0.13 && p.y < altura * 0.72;
        let dedo = dedos[0];
        if (!thumb) {
          const dist = ordem.map((c) => Math.abs(c - x));
          dedo = dedos[1 + dist.indexOf(Math.min(...dist))];
        }
        const u = v.subVectors(p, dedo.origem).dot(dedo.direcao) / dedo.comprimento;
        const mistura = thumb ? ease(-0.08, 0.26, u) * ease(0.02, 0.20, (x - borda) * sinal / largura) : ease(-0.03, 0.19, u);
        if (mistura < 1e-5) continue;
        const influencias = [];
        for (let k = 0; k < 4; k++) {
          const ix = indices.getComponent(i, k), w = pesos.getComponent(i, k);
          if (ix !== indice && w > 0) influencias.push([ix, w]);
        }
        influencias.push([indice, peso * (1 - mistura)]);
        const segmento = u < 0.43 ? 0 : 1;
        const w = segmento === 0 ? ease(0.25, 0.58, u) : ease(0.61, 0.90, u);
        influencias.push([dedo.ids[segmento], peso * mistura * (1 - w)], [dedo.ids[segmento + 1], peso * mistura * w]);
        influencias.sort((a, z) => z[1] - a[1]);
        const quatro = influencias.slice(0, 4), total = quatro.reduce((s, item) => s + item[1], 0);
        const somaOriginal = [0, 1, 2, 3].reduce((s, k) => s + pesos.getComponent(i, k), 0);
        for (let k = 0; k < 4; k++) { indices.setComponent(i, k, quatro[k]?.[0] ?? 0); pesos.setComponent(i, k, (quatro[k]?.[1] ?? 0) * somaOriginal / total); }
      }
      maos.push({ lado, dedos });
    }
    indices.needsUpdate = pesos.needsUpdate = true;
    const bindInverse = mesh.bindMatrixInverse.clone();
    mesh.bind(new THREE.Skeleton(bones, inverses), mesh.bindMatrix.clone());
    mesh.bindMatrixInverse.copy(bindInverse);
    anterior.dispose();
  });
  const q = new THREE.Quaternion(), spread = new THREE.Quaternion();
  return {
    info: { metodo: 'auto-rig da malha original', ossos: maos.length * 15 },
    posar(t) {
      for (const { lado, dedos } of maos) for (let i = 0; i < dedos.length; i++) {
        const d = dedos[i], ativo = lado === (id === 'pagamento' || id === 'rematricula' ? 'Left' : 'Right');
        const u = ease(0.12 + i * 0.025, 0.86 + i * 0.025, t);
        let curva = d.thumb ? 0.20 : 0.26 + i * 0.065, abertura = 0;
        if (ativo && id === 'atendimento') curva += u * (d.thumb ? 0.40 : 0.72);
        if (ativo && id === 'pagamento') curva += u * (d.thumb ? 0.14 : i === 1 ? 0.42 : 0.25) + Math.sin(u * Math.PI * 2 + i * 0.35) * Math.sin(u * Math.PI) * 0.07;
        if (ativo && id === 'agenda') { curva *= 1 - u; curva += (1 - u) * 0.20; abertura = (i - 2.5) * u * 0.065; }
        if (ativo && id === 'rematricula') curva += u * (d.thumb ? 0.55 : 0.38);
        if (!ativo) curva += Math.sin(t * Math.PI) * 0.07;
        for (let j = 0; j < 3; j++) {
          const atraso = ease(0.10 + i * 0.02 + j * 0.035, 0.84 + i * 0.02 + j * 0.035, t);
          // Cada falange recebe uma parcela diferente da flexão e começa depois da anterior.
          const flexao = curva * [0.70, 0.90, 0.65][j] * (0.85 + atraso * 0.15);
          q.setFromAxisAngle(d.eixo, flexao);
          if (j === 0) q.multiply(spread.setFromAxisAngle(d.normal, abertura));
          d.juntas[j].quaternion.copy(q);
        }
      }
    },
  };
}
