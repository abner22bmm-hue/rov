// Arquitetura da sala 3D da viagem (/teste-3d/viagem/): piso com frisos âmbar,
// plataformas redondas sob cada robô, colunas/arcos ritmados, paredes com painéis
// e teto com sancas e linhas de luz na paleta da ROV.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ESTACOES, MUNDO } from './roteiro.js';

// Paleta da marca
const AMBAR = 0xd9952b;
const AMBAR_ESCURO = 0x8f5a12;
const GRAFITE = 0x17140f;
const GRAFITE_CLARO = 0x26221b;
const GRAFITE_MEDIO = 0x1e1a14;

/** Textura procedural gerada em canvas (sem requisição de rede). */
function criarTextura(largura, altura, pintar) {
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  pintar(canvas.getContext('2d'), largura, altura);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Cria a arquitetura completa da sala: piso estruturado, plataformas redondas,
 * pórticos/arcos ao longo do percurso, painéis de parede e sancas de teto.
 * @param {{ cena: THREE.Scene, grupo: THREE.Group, qualidade?: string }} opcoes
 */
export function criarSala({ cena, grupo, qualidade = 'alto' }) {
  const ambiente = cena.environment ?? null;
  const geometrias = [];
  const materiais = [];
  const texturas = [];

  const guardarGeo = (g) => { geometrias.push(g); return g; };
  const guardarMat = (m) => { materiais.push(m); return m; };
  const guardarTex = (t) => { texturas.push(t); return t; };

  const { largura, profundidade, altura } = MUNDO.sala;

  // 1. Textura do Piso: base grafite com grade arquitetônica e frisos âmbar sutis
  const texPiso = guardarTex(criarTextura(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#1b1712';
    ctx.fillRect(0, 0, w, h);

    // Placas grandes de piso (juntas finas)
    ctx.strokeStyle = 'rgba(45, 38, 29, 0.7)';
    ctx.lineWidth = 2;
    const passo = w / 4;
    for (let x = 0; x <= w; x += passo) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += passo) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Frisos âmbar elegantes nos eixos centrais
    ctx.strokeStyle = 'rgba(217, 149, 43, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(217, 149, 43, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w / 4, 0);
    ctx.lineTo(w / 4, h);
    ctx.moveTo((3 * w) / 4, 0);
    ctx.lineTo((3 * w) / 4, h);
    ctx.stroke();

    // Sutil ruído/grão de pedra nobre
    const idata = ctx.getImageData(0, 0, w, h);
    const d = idata.data;
    for (let i = 0; i < d.length; i += 4) {
      const ruído = (Math.random() - 0.5) * 6;
      d[i] = Math.min(255, Math.max(0, d[i] + ruído));
      d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + ruído));
      d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + ruído));
    }
    ctx.putImageData(idata, 0, 0);
  }));
  texPiso.wrapS = texPiso.wrapT = THREE.RepeatWrapping;
  texPiso.repeat.set(6, 14);

  const matPiso = guardarMat(new THREE.MeshStandardMaterial({
    color: 0x241f18,
    map: texPiso,
    roughness: 0.38,
    metalness: 0.35,
    envMap: ambiente,
    envMapIntensity: 0.65,
  }));

  const geoPiso = guardarGeo(new THREE.PlaneGeometry(largura, profundidade));
  const piso = new THREE.Mesh(geoPiso, matPiso);
  piso.rotation.x = -Math.PI / 2;
  piso.position.set(0, 0, -profundidade / 2);
  piso.receiveShadow = true;
  grupo.add(piso);

  // 2. Plataformas redondas e iluminadas sob cada robô
  const RAIO_PLAT = 1.45;
  const ALTURA_PLAT = 0.038;
  const nEstacoes = ESTACOES.length;

  const geoBasePlat = guardarGeo(new THREE.CylinderGeometry(RAIO_PLAT, RAIO_PLAT + 0.04, ALTURA_PLAT, 36));
  const matBasePlat = guardarMat(new THREE.MeshStandardMaterial({
    color: GRAFITE_MEDIO,
    roughness: 0.45,
    metalness: 0.4,
    envMap: ambiente,
    envMapIntensity: 0.5,
  }));
  const meshBasesPlat = new THREE.InstancedMesh(geoBasePlat, matBasePlat, nEstacoes);
  meshBasesPlat.name = 'sala-plataformas-base';
  meshBasesPlat.receiveShadow = true;

  // Anel de luz âmbar em volta da plataforma
  const geoAnelPlat = guardarGeo(new THREE.TorusGeometry(RAIO_PLAT - 0.03, 0.018, 8, 36).rotateX(Math.PI / 2));
  const matLuzAmbar = guardarMat(new THREE.MeshStandardMaterial({
    color: AMBAR,
    emissive: AMBAR,
    emissiveIntensity: 2.8,
    roughness: 0.3,
  }));
  const meshAneisPlat = new THREE.InstancedMesh(geoAnelPlat, matLuzAmbar, nEstacoes);
  meshAneisPlat.name = 'sala-plataformas-luz';

  // Halo/decalque de luz âmbar suave sob a plataforma no piso
  const texGlowPlat = guardarTex(criarTextura(128, 128, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, w * 0.5);
    grad.addColorStop(0, 'rgba(217, 149, 43, 0.55)');
    grad.addColorStop(0.5, 'rgba(143, 90, 18, 0.22)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }));
  const geoGlowPlat = guardarGeo(new THREE.PlaneGeometry(RAIO_PLAT * 2.8, RAIO_PLAT * 2.8).rotateX(-Math.PI / 2));
  const matGlowPlat = guardarMat(new THREE.MeshBasicMaterial({
    map: texGlowPlat,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  }));
  const meshGlowsPlat = new THREE.InstancedMesh(geoGlowPlat, matGlowPlat, nEstacoes);
  meshGlowsPlat.renderOrder = 2;

  const m4 = new THREE.Matrix4();
  ESTACOES.forEach((e, i) => {
    const [x, , z] = e.posicao;
    m4.makeTranslation(x, ALTURA_PLAT / 2, z);
    meshBasesPlat.setMatrixAt(i, m4);

    m4.makeTranslation(x, ALTURA_PLAT + 0.005, z);
    meshAneisPlat.setMatrixAt(i, m4);

    m4.makeTranslation(x, 0.003, z);
    meshGlowsPlat.setMatrixAt(i, m4);
  });
  meshBasesPlat.instanceMatrix.needsUpdate = true;
  meshAneisPlat.instanceMatrix.needsUpdate = true;
  meshGlowsPlat.instanceMatrix.needsUpdate = true;
  grupo.add(meshBasesPlat, meshAneisPlat, meshGlowsPlat);

  // 3. Colunas e Arcos arquitetônicos ritmados ao longo do corredor
  const zArcos = [-6, -16, -26, -36, -46, -54];
  const LARG_CORREDOR = 11.6;
  const ALTURA_ARCO = 5.6;
  const LARG_PILAR = 0.36;
  const PROF_PILAR = 0.44;

  const matPilar = guardarMat(new THREE.MeshStandardMaterial({
    color: GRAFITE_CLARO,
    roughness: 0.5,
    metalness: 0.3,
    envMap: ambiente,
    envMapIntensity: 0.4,
  }));

  // Monta uma geometria mesclada para cada pórtico (coluna esquerda, direita, viga superior e cantos)
  const pecasPortico = [
    // Coluna esquerda
    new THREE.BoxGeometry(LARG_PILAR, ALTURA_ARCO, PROF_PILAR)
      .translate(-LARG_CORREDOR / 2, ALTURA_ARCO / 2, 0),
    // Coluna direita
    new THREE.BoxGeometry(LARG_PILAR, ALTURA_ARCO, PROF_PILAR)
      .translate(LARG_CORREDOR / 2, ALTURA_ARCO / 2, 0),
    // Viga superior transversal
    new THREE.BoxGeometry(LARG_CORREDOR + LARG_PILAR, 0.32, PROF_PILAR)
      .translate(0, ALTURA_ARCO - 0.16, 0),
    // Detalhe de encaixe/sanca interna do arco
    new THREE.BoxGeometry(LARG_CORREDOR - 0.3, 0.08, PROF_PILAR * 0.7)
      .translate(0, ALTURA_ARCO - 0.36, 0),
  ];
  const geoPorticoUnico = guardarGeo(mergeGeometries(pecasPortico.map((g) => g.toNonIndexed())));
  for (const g of pecasPortico) g.dispose();

  const meshPorticos = new THREE.InstancedMesh(geoPorticoUnico, matPilar, zArcos.length);
  meshPorticos.name = 'sala-porticos';
  meshPorticos.receiveShadow = true;
  meshPorticos.castShadow = true;

  // Frisos de luz âmbar nos pórticos (linha vertical interna e linha na viga)
  const pecasLuzPortico = [
    // Filete vertical esquerdo
    new THREE.BoxGeometry(0.035, ALTURA_ARCO - 0.5, 0.04)
      .translate(-LARG_CORREDOR / 2 + LARG_PILAR / 2 + 0.015, (ALTURA_ARCO - 0.5) / 2 + 0.1, 0),
    // Filete vertical direito
    new THREE.BoxGeometry(0.035, ALTURA_ARCO - 0.5, 0.04)
      .translate(LARG_CORREDOR / 2 - LARG_PILAR / 2 - 0.015, (ALTURA_ARCO - 0.5) / 2 + 0.1, 0),
    // Filete horizontal sob a viga
    new THREE.BoxGeometry(LARG_CORREDOR - 0.6, 0.035, 0.04)
      .translate(0, ALTURA_ARCO - 0.4, 0),
  ];
  const geoLuzPorticoUnico = guardarGeo(mergeGeometries(pecasLuzPortico.map((g) => g.toNonIndexed())));
  for (const g of pecasLuzPortico) g.dispose();

  const meshLuzPorticos = new THREE.InstancedMesh(geoLuzPorticoUnico, matLuzAmbar, zArcos.length);
  meshLuzPorticos.name = 'sala-porticos-luz';

  zArcos.forEach((z, i) => {
    m4.makeTranslation(0, 0, z);
    meshPorticos.setMatrixAt(i, m4);
    meshLuzPorticos.setMatrixAt(i, m4);
  });
  meshPorticos.instanceMatrix.needsUpdate = true;
  meshLuzPorticos.instanceMatrix.needsUpdate = true;
  grupo.add(meshPorticos, meshLuzPorticos);

  // 4. Paredes laterais com painéis arquitetônicos e frisos de luz horizontais
  const pecasParedes = [];
  const pecasLuzParedes = [];

  // Painéis de parede ao longo do corredor
  const N_PAINEIS = 6;
  const COMP_PAINEL = profundidade / N_PAINEIS; // ~11.6m
  for (let lado of [-1, 1]) {
    const xParede = lado * (largura / 2 - 0.1);
    for (let k = 0; k < N_PAINEIS; k++) {
      const zCentro = -k * COMP_PAINEL - COMP_PAINEL / 2;
      // Painel principal
      pecasParedes.push(
        new THREE.BoxGeometry(0.12, 5.0, COMP_PAINEL - 0.4)
          .translate(xParede, 2.5, zCentro)
      );
      // Rodapé estruturado da parede
      pecasParedes.push(
        new THREE.BoxGeometry(0.18, 0.16, COMP_PAINEL - 0.1)
          .translate(xParede - lado * 0.03, 0.08, zCentro)
      );
      // Friso de luz âmbar horizontal na meia-altura (y = 1.35m)
      pecasLuzParedes.push(
        new THREE.BoxGeometry(0.04, 0.035, COMP_PAINEL - 0.5)
          .translate(xParede - lado * 0.07, 1.35, zCentro)
      );
    }
  }

  // Parede de fundo (atrás do telão) com acabamento arquitetônico
  const zFundo = -profundidade + 0.1;
  pecasParedes.push(
    new THREE.BoxGeometry(largura, altura, 0.2)
      .translate(0, altura / 2, zFundo)
  );
  // Friso luminoso no topo da parede de fundo
  pecasLuzParedes.push(
    new THREE.BoxGeometry(largura - 2, 0.05, 0.06)
      .translate(0, 5.8, zFundo + 0.12)
  );

  const geoParedes = guardarGeo(mergeGeometries(pecasParedes.map((g) => g.toNonIndexed())));
  for (const g of pecasParedes) g.dispose();
  const matParedes = guardarMat(new THREE.MeshStandardMaterial({
    color: 0x14110d,
    roughness: 0.65,
    metalness: 0.2,
    envMap: ambiente,
    envMapIntensity: 0.3,
  }));
  const meshParedes = new THREE.Mesh(geoParedes, matParedes);
  meshParedes.name = 'sala-paineis-parede';
  meshParedes.receiveShadow = true;
  grupo.add(meshParedes);

  // 5. Teto com linhas de luz longitudinais (sancas lineares)
  // Duas linhas de luz contínuas no teto em x = -3.4m e x = +3.4m, de z = 0 a z = -65m
  const COMP_SANCA = 66;
  const Y_TETO = 6.2;

  // Calhas das sancas
  const pecasTeto = [
    new THREE.BoxGeometry(0.24, 0.08, COMP_SANCA).translate(-3.4, Y_TETO + 0.04, -COMP_SANCA / 2),
    new THREE.BoxGeometry(0.24, 0.08, COMP_SANCA).translate(3.4, Y_TETO + 0.04, -COMP_SANCA / 2),
  ];
  const geoTeto = guardarGeo(mergeGeometries(pecasTeto.map((g) => g.toNonIndexed())));
  for (const g of pecasTeto) g.dispose();
  const meshTeto = new THREE.Mesh(geoTeto, matPilar);
  meshTeto.name = 'sala-teto-sancas';
  grupo.add(meshTeto);

  // Linhas luminosas contínuas âmbar no teto
  pecasLuzParedes.push(
    new THREE.BoxGeometry(0.06, 0.03, COMP_SANCA).translate(-3.4, Y_TETO - 0.01, -COMP_SANCA / 2),
    new THREE.BoxGeometry(0.06, 0.03, COMP_SANCA).translate(3.4, Y_TETO - 0.01, -COMP_SANCA / 2)
  );

  // Mescla todas as luzes lineares de paredes e teto num único draw call
  const geoLuzLinear = guardarGeo(mergeGeometries(pecasLuzParedes.map((g) => g.toNonIndexed())));
  for (const g of pecasLuzParedes) g.dispose();
  const meshLuzLinear = new THREE.Mesh(geoLuzLinear, matLuzAmbar);
  meshLuzLinear.name = 'sala-frisos-luz';
  grupo.add(meshLuzLinear);

  let descartado = false;

  function definirQualidade(novo) {
    if (descartado) return;
    const baixo = novo === 'baixo';
    meshGlowsPlat.visible = !baixo;
  }
  definirQualidade(qualidade);

  return {
    atualizar(_tempo, _p) {
      // Arquitetura sólida sem custo de CPU por quadro
    },
    definirQualidade,
    descartar() {
      if (descartado) return;
      descartado = true;
      piso.removeFromParent();
      meshBasesPlat.removeFromParent();
      meshAneisPlat.removeFromParent();
      meshGlowsPlat.removeFromParent();
      meshPorticos.removeFromParent();
      meshLuzPorticos.removeFromParent();
      meshParedes.removeFromParent();
      meshTeto.removeFromParent();
      meshLuzLinear.removeFromParent();

      for (const g of geometrias) g.dispose();
      for (const m of materiais) m.dispose();
      for (const t of texturas) t.dispose();
    },
  };
}
