// Porta da ROV em 3D (página de teste): o arco da marca montado em código com Three.js.
// O scroll define o progresso p (0 a 1): a folha abre para dentro, a luz âmbar cresce e a câmera atravessa a porta.
// Renderiza só quando p ou o tamanho mudam, sem loop contínuo (bateria e CPU livres no celular).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

// Paleta da marca (src/styles/global.css).
const GRAFITE = '#17140f';
const AMBAR = '#d9952b';
const AMBAR_ESCURO = '#8f5a12';
const PAPEL = '#f6f1e7';

// Medidas em metros de cena. As três faixas são concêntricas (arcos com centro em y = 2,65),
// separadas por uma fresta escura e escalonadas em profundidade: a interna fica à frente, como na referência.
// A faixa interna é a medida fixa (o vão da folha e o corredor dependem dela); as de fora crescem a partir dela.
const CENTRO = 2.65;
const FRESTA = 0.1;
const FAIXAS = (() => {
  const base = [
    { b: 0.3, z0: -0.85, z1: -0.35, alturaPresilha: 0.38, larguraTopo: 0.34 },
    { b: 0.28, z0: -0.5, z1: -0.05, alturaPresilha: 0.32, larguraTopo: 0.28 },
    { W: 1.86, b: 0.3, z0: -0.15, z1: 0.25, alturaPresilha: 0.27, larguraTopo: 0.22 },
  ];
  for (let i = 1; i >= 0; i--) base[i].W = base[i + 1].W + 2 * FRESTA + 2 * base[i].b;
  // Presilhas em alturas diferentes por faixa, como as ferragens desencontradas da referência.
  return base.map((f, i) => ({
    ...f,
    H: CENTRO + f.W / 2,
    w: f.W - 2 * f.b,
    h: CENTRO + (f.W - 2 * f.b) / 2,
    zc: (f.z0 + f.z1) / 2,
    d: f.z1 - f.z0,
    yPresilha: CENTRO - 0.05 - i * 0.34,
  }));
})();
const VAO = FAIXAS[2].w; // 1,26 de largura
const VAO_TOPO = FAIXAS[2].h; // 3,28
const DEGRAU = 0.14; // topo do degrau da soleira
const FOLGA = 0.02; // fresta em volta da folha fechada (o filete de luz)
const FOLHA_Z = FAIXAS[2].z0; // a folha encosta no fundo da faixa interna
const FOLHA_ESP = 0.04;
const FOLHA_ABERTA = 1.45; // rad (83°): a folha fica rente à parede esquerda do corredor
const CORREDOR_Z = FOLHA_Z - 0.01;
const CORREDOR_PROF = 3.05;
const CORREDOR_LARG = 1.8; // cabe dentro do contorno da faixa interna: de fora nunca aparece
const CORREDOR_TOPO = 3.53;

/** Arco cheio (topo semicircular, laterais retas) com base em y0, largura w e topo em yTopo; dx desloca no eixo x. */
function arco(w, y0, yTopo, dx = 0) {
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(dx - r, y0);
  s.lineTo(dx + r, y0);
  s.lineTo(dx + r, yTopo - r);
  s.absarc(dx, yTopo - r, r, 0, Math.PI, false);
  s.lineTo(dx - r, y0);
  return s;
}

/** Faixa em arco entre o contorno externo (largura W) e o vão interno (largura w), base aberta em y = 0. */
function faixa(W, w) {
  const R = W / 2;
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(-R, 0);
  s.lineTo(-r, 0);
  s.lineTo(-r, CENTRO);
  s.absarc(0, CENTRO, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.lineTo(R, 0);
  s.lineTo(R, CENTRO);
  s.absarc(0, CENTRO, R, 0, Math.PI, false);
  s.lineTo(-R, 0);
  return s;
}

/** Extrusão centrada em z = 0 com profundidade total exata; o chanfro arredonda as quinas sem engordar a peça. */
function extrudar(shape, profundidade, chanfro, segmentos = 32) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: profundidade - 2 * chanfro,
    bevelEnabled: true,
    bevelThickness: chanfro,
    bevelSize: chanfro,
    bevelOffset: -chanfro,
    bevelSegments: 2,
    curveSegments: segmentos,
  });
  g.translate(0, 0, chanfro - profundidade / 2);
  return g;
}

/** Textura desenhada em canvas (degradês; nada vem da rede). */
function textura(largura, altura, pintar) {
  const c = document.createElement('canvas');
  c.width = largura;
  c.height = altura;
  pintar(c.getContext('2d'), largura, altura);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function radial(ctx, x, y, r, paradas) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [o, cor] of paradas) g.addColorStop(o, cor);
  return g;
}

/** Ruído de ±1,5 nível por pixel: quebra o degrau de 8 bits nos degradês escuros. */
function pontilhar(ctx, w, h, aleatorio) {
  const img = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (aleatorio() - 0.5) * 3;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

/** Gerador pseudoaleatório com semente: a cena sai igual em toda visita. */
function sorteio(semente) {
  let s = semente;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

const suave = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Pinta a geometria inteira com um tom (fator de cinza) para fundir peças de metal num único draw call. */
function tom(g, k) {
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(k), 3));
  return g;
}

/** Presilhas, parafusos e dobradiças de metal: tudo numa geometria só. Devolve os pontos de amarração dos fios. */
function ferragens() {
  const pecas = [];
  const amarras = [];
  const caixa = (lx, ly, lz, x, y, z) => pecas.push(tom(new RoundedBoxGeometry(lx, ly, lz, 2, 0.014).translate(x, y, z), 1));
  // Parafuso de cabeça sextavada, eixo em z (geometria girada antes de posicionar; nada é escalado depois).
  const parafuso = (x, y, z) => pecas.push(tom(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 6).rotateX(Math.PI / 2).translate(x, y, z + 0.012), 0.5));
  const pino = (r, comp, x, y, z, eixo) => {
    const g = new THREE.CylinderGeometry(r, r, comp, 14);
    if (eixo === 'x') g.rotateZ(Math.PI / 2);
    pecas.push(tom(g.translate(x, y, z), 0.82));
  };

  FAIXAS.forEach((f, i) => {
    const frente = f.z1 + 0.025;
    const lz = f.d + 0.05;
    // Junta onde o arco começa a curvar: abraça a faixa pelo lado de fora e pela frente, rente ao vão.
    for (const lado of [-1, 1]) {
      const xi = lado * (f.w / 2 + 0.002);
      const xe = lado * (f.W / 2 + 0.03);
      const cx = (xi + xe) / 2;
      const y = f.yPresilha;
      caixa(Math.abs(xe - xi), f.alturaPresilha, lz, cx, y, f.zc);
      parafuso(cx - 0.075, y, frente);
      parafuso(cx + 0.075, y, frente);
      if (i === 0) pino(0.045, f.alturaPresilha * 0.85, xe + lado * 0.035, y, frente - 0.09);
      amarras.push(new THREE.Vector3(cx, y + f.alturaPresilha / 2, frente));
    }
    // Dobradiça no topo das duas faixas de fora: chapa só para cima e para fora do vão,
    // dois pinos verticais e parafusos (a faixa interna fica limpa, rente à porta).
    if (i === 2) return;
    const yb = f.h + 0.002;
    const yt = f.H + 0.03;
    const yc = (yb + yt) / 2;
    caixa(f.larguraTopo, yt - yb, lz, 0, yc, f.zc);
    parafuso(-f.larguraTopo / 4, yc + 0.06, frente);
    parafuso(f.larguraTopo / 4, yc - 0.06, frente);
    pino(0.034, yt - yb + 0.1, -f.larguraTopo / 2 - 0.03, yc, frente - 0.05);
    pino(0.034, yt - yb + 0.1, f.larguraTopo / 2 + 0.03, yc, frente - 0.05);
    amarras.push(new THREE.Vector3(0, yt, f.zc));
  });

  // Sapatas nos pés da faixa externa, com o pino saindo para o lado.
  const f = FAIXAS[0];
  for (const lado of [-1, 1]) {
    const xi = lado * (f.w / 2 + 0.002);
    const xe = lado * (f.W / 2 + 0.04);
    const cx = (xi + xe) / 2;
    caixa(Math.abs(xe - xi), 0.24, f.d + 0.08, cx, 0.12, f.zc);
    parafuso(cx - 0.07, 0.13, f.z1 + 0.04);
    parafuso(cx + 0.07, 0.13, f.z1 + 0.04);
    pino(0.05, 0.14, xe + lado * 0.07, 0.12, f.zc + 0.1, 'x');
    amarras.push(new THREE.Vector3(cx, 0.24, f.z1 + 0.04));
  }
  // RoundedBoxGeometry não é indexada: tudo vira não indexado antes de fundir.
  return { geometria: mergeGeometries(pecas.map((g) => (g.index ? g.toNonIndexed() : g))), amarras };
}

/** Rede de fios âmbar: nós em volta do contorno externo (perto e longe, alternados) mais os pontos de amarração. */
function redeDeFios(amarras) {
  const aleatorio = sorteio(11);
  const nos = [];
  const R = FAIXAS[0].W / 2;
  const lado = CENTRO - 0.25;
  const total = 2 * lado + Math.PI * R;
  const N = 18;
  for (let i = 0; i < N; i++) {
    const t = ((i + 0.5 + (aleatorio() - 0.5) * 0.6) / N) * total;
    let x, y, nx, ny;
    if (t < lado) [x, y, nx, ny] = [-R, 0.25 + t, -1, 0];
    else if (t < lado + Math.PI * R) {
      const a = Math.PI - (t - lado) / R;
      [nx, ny] = [Math.cos(a), Math.sin(a)];
      [x, y] = [R * nx, CENTRO + R * ny];
    } else [x, y, nx, ny] = [R, 0.25 + (total - t), 1, 0];
    const afasta = i % 2 ? 0.08 + aleatorio() * 0.12 : 0.26 + aleatorio() * 0.2;
    nos.push(new THREE.Vector3(x + nx * afasta, y + ny * afasta, -0.95 + aleatorio() * 1.35));
  }
  const pontos = [...nos, ...amarras];
  // Cada ponto liga aos três vizinhos mais próximos (sem repetir pares e sem fios longos demais).
  const pares = new Set();
  const segmentos = [];
  pontos.forEach((a, i) => {
    pontos
      .map((b, j) => ({ j, d: a.distanceTo(b) }))
      .filter((v) => v.j !== i && v.d < 1.35)
      .sort((u, v) => u.d - v.d)
      .slice(0, 3)
      .forEach(({ j }) => {
        const chave = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (pares.has(chave)) return;
        pares.add(chave);
        const b = pontos[j];
        segmentos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      });
  });
  return { nos, amarras, segmentos };
}

/**
 * Monta a cena dentro de `palco` (um único canvas aria-hidden) e devolve os controles.
 * Lança erro se não houver WebGL 2, para a página cair no plano B.
 * @param {HTMLElement} palco elemento já dimensionado pelo CSS
 * @param {{ aoFalhar?: (evento: Event) => void }} [opcoes] aoFalhar: chamado se o contexto WebGL se perder (a cena para de desenhar)
 * @returns {{ pronto: Promise<void>, progresso: (p: number) => void, descartar: () => void }}
 *   pronto resolve depois do primeiro quadro desenhado.
 */
export function montarPorta(palco, { aoFalhar } = {}) {
  const estreito = matchMedia('(max-width: 47.99rem)');
  // Aparelho modesto (pouca memória ou poucos núcleos): teto de pixel ratio um degrau abaixo.
  const modesto = (navigator.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4;

  // Sem WebGL 2 a montagem falha com erro (a página mostra o plano B); nada é anexado ao palco.
  const canvas = document.createElement('canvas');
  // MSAA fica ligado sempre: nas GPUs de celular (por blocos) ele sai quase de graça e segura os fios finos;
  // a economia em aparelho modesto vem do pixel ratio (ver redimensionar).
  const atributos = { alpha: false, antialias: true, powerPreference: 'high-performance' };
  const gl = canvas.getContext('webgl2', atributos);
  if (!gl) throw new Error('porta3d: WebGL 2 indisponível');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, context: gl, ...atributos });
  } catch (erro) {
    throw new Error('porta3d: WebGL indisponível', { cause: erro });
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  palco.appendChild(canvas);

  const cena = new THREE.Scene();
  // Fundo grafite quente com luz suave vinda da esquerda (fixo na tela, desenhado em canvas).
  // A metade de baixo escurece até o tom do chão distante: o chão some nele sem linha de horizonte.
  const fundoTela = textura(256, 256, (ctx, w, h) => {
    const vertical = ctx.createLinearGradient(0, 0, 0, h);
    vertical.addColorStop(0, '#1c1914');
    vertical.addColorStop(0.5, GRAFITE);
    vertical.addColorStop(1, '#0d0b08');
    ctx.fillStyle = vertical;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w * 0.06, h * 0.3);
    ctx.rotate(-0.45);
    ctx.scale(1.7, 0.75);
    ctx.fillStyle = radial(ctx, 0, 0, w * 0.6, [
      [0, 'rgba(98,86,68,0.62)'],
      [0.45, 'rgba(70,61,48,0.3)'],
      [1, 'rgba(23,20,15,0)'],
    ]);
    ctx.fillRect(-w * 2, -h * 2, w * 4, h * 4);
    ctx.restore();
    pontilhar(ctx, w, h, sorteio(3));
  });
  cena.background = fundoTela;

  // Reflexos para o metal: ambiente de estúdio gerado uma vez, pequeno (128 px por face).
  const pmrem = new THREE.PMREMGenerator(renderer);
  const sala = new RoomEnvironment();
  // O compilador HLSL do Direct3D (ANGLE no Windows) devolve avisos X4122 (arredondamento de constante)
  // no shader PMREMGGXConvolution do próprio three.js, que o three repassa como console.warn. A leitura
  // do log de compilação fica desligada só enquanto o ambiente é gerado; os materiais da cena seguem checados.
  renderer.debug.checkShaderErrors = false;
  const alvoAmbiente = pmrem.fromScene(sala, 0.04, 0.1, 100, { size: 128 });
  renderer.debug.checkShaderErrors = true;
  sala.dispose();
  pmrem.dispose();
  const ambiente = alvoAmbiente.texture;

  // Metal escovado: riscos horizontais claros e escuros num canvas pequeno, repetido.
  const escovado = textura(64, 64, (ctx, w, h) => {
    const aleatorio = sorteio(9);
    ctx.fillStyle = '#d4d4d4';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const v = 170 + Math.floor(aleatorio() * 85);
      ctx.fillStyle = `rgba(${v},${v},${v},0.55)`;
      ctx.fillRect(aleatorio() * w - w / 2, Math.floor(aleatorio() * h), w * (0.3 + aleatorio()), 1);
    }
  });
  escovado.wrapS = escovado.wrapT = THREE.RepeatWrapping;
  escovado.repeat.set(3, 3);

  const grafite = new THREE.MeshStandardMaterial({ color: '#35312b', roughness: 0.55, metalness: 0.25, envMap: ambiente, envMapIntensity: 0.5 });
  const folhaMat = new THREE.MeshStandardMaterial({ color: '#4a3c2e', roughness: 0.48, metalness: 0.25, envMap: ambiente, envMapIntensity: 0.3 });
  const metal = new THREE.MeshStandardMaterial({
    color: '#aaa398',
    map: escovado,
    roughness: 0.38,
    metalness: 0.85,
    vertexColors: true,
    envMap: ambiente,
    envMapIntensity: 0.9,
  });
  const noMat = new THREE.MeshStandardMaterial({ color: AMBAR, roughness: 0.3, metalness: 0.7, emissive: AMBAR_ESCURO, emissiveIntensity: 0.7, envMap: ambiente });

  const porta = new THREE.Group();
  cena.add(porta);

  // Três faixas + base + degrau: mesmo material, uma geometria só.
  const pecasGrafite = FAIXAS.map((f) => extrudar(faixa(f.W, f.w), f.d, 0.022).translate(0, 0, f.zc));
  pecasGrafite.push(new THREE.BoxGeometry(FAIXAS[0].W - 0.54, 0.07, 1.35).translate(0, 0.035, 0.12).toNonIndexed());
  pecasGrafite.push(new THREE.BoxGeometry(1.96, 0.07, 0.55 - CORREDOR_Z).translate(0, 0.105, (0.55 + CORREDOR_Z) / 2).toNonIndexed());
  porta.add(new THREE.Mesh(mergeGeometries(pecasGrafite), grafite));
  // Fundo escuro das frestas entre as faixas, rente às costas da faixa de fora: lê como um sulco
  // fundo e impede que a luz do corredor vaze pela fresta.
  const sulcos = [0, 1].map((i) =>
    extrudar(faixa(FAIXAS[i].w, FAIXAS[i + 1].W), 0.04, 0).translate(0, 0, FAIXAS[i].z0 + 0.04),
  );
  const sulcoMat = new THREE.MeshStandardMaterial({ color: '#0d0b09', roughness: 0.9, metalness: 0 });
  porta.add(new THREE.Mesh(mergeGeometries(sulcos), sulcoMat));

  const { geometria: geoMetal, amarras } = ferragens();
  porta.add(new THREE.Mesh(geoMetal, metal));

  // Corredor aceso atrás da folha: paredes em degradê (mais claras no fundo) e parede final com miolo claro.
  const geoCorredor = new THREE.ExtrudeGeometry(arco(CORREDOR_LARG, DEGRAU, CORREDOR_TOPO), {
    depth: CORREDOR_PROF,
    bevelEnabled: false,
    curveSegments: 24,
    steps: 8,
  });
  geoCorredor.translate(0, 0, CORREDOR_Z - CORREDOR_PROF);
  const lados = geoCorredor.groups[1]; // só as paredes; as tampas fechariam a porta e o fundo
  geoCorredor.clearGroups();
  geoCorredor.setDrawRange(lados.start, lados.count);
  {
    const pos = geoCorredor.attributes.position;
    const cores = new Float32Array(pos.count * 3);
    const perto = new THREE.Color('#bd7a22');
    const longe = new THREE.Color('#f2b551');
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const s = (CORREDOR_Z - pos.getZ(i)) / CORREDOR_PROF;
      c.lerpColors(perto, longe, Math.sqrt(Math.max(0, s)));
      if (pos.getY(i) < DEGRAU + 0.01) c.multiplyScalar(0.72);
      c.toArray(cores, i * 3);
    }
    geoCorredor.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  }
  const corredorMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false });
  porta.add(new THREE.Mesh(geoCorredor, corredorMat));

  const alturaFundo = CORREDOR_TOPO - DEGRAU + 0.06;
  const luzFundo = textura(128, 256, (ctx, w, h) => {
    ctx.fillStyle = radial(ctx, w / 2, h * 0.6, h * 0.62, [
      [0, '#ffe4a6'],
      [0.28, '#f7c46e'],
      [0.62, '#e6a23c'],
      [1, '#c5822a'],
    ]);
    ctx.fillRect(0, 0, w, h);
  });
  // PlaneGeometry já traz UV de 0 a 1: o degradê cobre a parede inteira, sem esticar nem cortar.
  const fundoCorredor = new THREE.Mesh(
    new THREE.PlaneGeometry(CORREDOR_LARG + 0.04, alturaFundo),
    new THREE.MeshBasicMaterial({ map: luzFundo, toneMapped: false }),
  );
  fundoCorredor.position.set(0, DEGRAU + alturaFundo / 2, CORREDOR_Z - CORREDOR_PROF + 0.01);
  porta.add(fundoCorredor);

  // Folha da porta com almofada em relevo; a dobradiça fica na borda esquerda, no fundo do vão.
  const larguraFolha = VAO - 2 * FOLGA;
  const baseFolha = DEGRAU + FOLGA;
  const topoFolha = VAO_TOPO - FOLGA;
  const geoFolha = mergeGeometries([
    extrudar(arco(larguraFolha, baseFolha, topoFolha, larguraFolha / 2), FOLHA_ESP, 0.008).translate(0, 0, FOLHA_ESP / 2),
    extrudar(arco(larguraFolha - 0.26, baseFolha + 0.13, topoFolha - 0.13, larguraFolha / 2), 0.016, 0.005).translate(0, 0, FOLHA_ESP + 0.004),
  ]);
  const dobradica = new THREE.Group();
  dobradica.position.set(-VAO / 2 + FOLGA, 0, FOLHA_Z);
  dobradica.add(new THREE.Mesh(geoFolha, folhaMat));
  porta.add(dobradica);

  // Fios âmbar (linhas com espessura em pixels: não somem em telas densas) e as esferas nos nós.
  const rede = redeDeFios(amarras);
  const fiosMat = new LineMaterial({ color: '#c88d36', linewidth: 1.15 });
  const fios = new LineSegments2(new LineSegmentsGeometry().setPositions(rede.segmentos), fiosMat);
  porta.add(fios);
  const esferas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 12, 8), noMat, rede.nos.length + rede.amarras.length);
  {
    const m = new THREE.Matrix4();
    const aleatorio = sorteio(5);
    [...rede.nos, ...rede.amarras].forEach((v, i) => {
      const k = i < rede.nos.length ? 0.75 + aleatorio() * 0.65 : 0.7;
      esferas.setMatrixAt(i, m.makeScale(k, k, k).setPosition(v));
    });
  }
  porta.add(esferas);

  // Chão escuro que se apaga com a distância (dissolve no fundo); a sombra de contato e o reflexo âmbar
  // são decalques por cima dele (sem reflexo em tempo real).
  const apagar = textura(128, 128, (ctx, w, h) => {
    ctx.fillStyle = radial(ctx, w / 2, h / 2, w / 2, [
      [0, '#fff'],
      [0.35, '#fff'],
      [1, '#000'],
    ]);
    ctx.fillRect(0, 0, w, h);
  });
  const chao = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 26).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#27221c', roughness: 0.42, metalness: 0, alphaMap: apagar, transparent: true }),
  );
  chao.position.z = 1.5;
  cena.add(chao);
  const decalque = (largura, comprimento, mapa, extra) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(largura, comprimento).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: mapa, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...extra }),
    );
  const sombra = decalque(
    4.4,
    2.6,
    textura(128, 128, (ctx, w, h) => {
      ctx.fillStyle = radial(ctx, w / 2, h / 2, w / 2, [
        [0, 'rgba(0,0,0,0.75)'],
        [0.55, 'rgba(0,0,0,0.45)'],
        [1, 'rgba(0,0,0,0)'],
      ]);
      ctx.fillRect(0, 0, w, h);
    }),
  );
  sombra.position.set(0, 0.002, -0.25);
  sombra.renderOrder = 1;
  // ponytail: reflexo fingido com degradê aditivo; um Reflector dobraria os draw calls.
  const brilhoChao = decalque(
    2.6,
    3.8,
    textura(128, 256, (ctx, w, h) => {
      ctx.translate(w / 2, h * 0.06);
      ctx.scale(1, 2.3);
      ctx.fillStyle = radial(ctx, 0, 0, w * 0.5, [
        [0, 'rgba(240,176,82,0.9)'],
        [0.35, 'rgba(217,149,43,0.45)'],
        [1, 'rgba(143,90,18,0)'],
      ]);
      ctx.fillRect(-w, -h, w * 2, h * 2);
    }),
    { blending: THREE.AdditiveBlending, toneMapped: false },
  );
  brilhoChao.position.set(0, 0.004, 0.55 + 1.9 - 0.25);
  brilhoChao.renderOrder = 2;
  cena.add(sombra, brilhoChao);

  // Luz principal suave pela esquerda, recorte discreto pela direita e duas luzes âmbar da porta:
  // uma na frente da folha (o vão aceso) e outra dentro do corredor, que só cresce com a abertura.
  // ponytail: sem mapa de sombra, a intensidade da luz de dentro faz o papel da folha bloqueando a luz;
  // vale enquanto nada se move além da folha.
  const chave = new THREE.DirectionalLight('#fff1dc', 2.4);
  chave.position.set(-6, 7, 6);
  const recorte = new THREE.DirectionalLight(PAPEL, 0.7);
  recorte.position.set(3, 8, -4); // alto: o brilho dele no chão cai fora do quadro
  const luzVao = new THREE.PointLight(AMBAR, 0, 0, 2);
  luzVao.position.set(0, 1.6, 1.15);
  const luzDentro = new THREE.PointLight(AMBAR, 0, 0, 2);
  luzDentro.position.set(0.2, 1.8, -2); // fundo do corredor: longe da folha aberta, sem ponto estourado
  cena.add(chave, recorte, luzVao, luzDentro);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 80);
  const posInicial = new THREE.Vector3();
  const posFinal = new THREE.Vector3(0, 1.5, -0.55); // já depois da linha da folha, dentro do corredor
  const alvoInicial = new THREE.Vector3(0, 2.1, -0.2);
  const alvoFinal = new THREE.Vector3(0, 1.42, -3.2);
  const alvo = new THREE.Vector3();
  let p = 0;

  function posicionar() {
    const abertura = suave(0.08, 0.55, p);
    dobradica.rotation.y = abertura * FOLHA_ABERTA;
    // A luz da frente do vão recua quando a câmera chega nela (sem estourar o batente de perto).
    luzVao.intensity = (5 + 3 * abertura) * (1 - suave(0.6, 0.82, p));
    luzDentro.intensity = 24 * abertura;
    corredorMat.color.setScalar(0.85 + 0.15 * abertura);
    brilhoChao.material.opacity = 0.65 + 0.35 * abertura;
    // Aproximação com aceleração e freio suaves; cruza a frente do vão perto de p 0,8 e a linha da folha perto de 0,85.
    const u = Math.min(1, Math.max(0, (p - 0.35) / 0.65));
    const e = 1 - (1 - u) ** 3 * (1 + 3 * u);
    camera.position.lerpVectors(posInicial, posFinal, e);
    alvo.lerpVectors(alvoInicial, alvoFinal, e);
    camera.lookAt(alvo);
  }

  let quadro = 0;
  let encerrado = false;
  let avisarPronto;
  const pronto = new Promise((ok) => (avisarPronto = ok));
  function desenhar() {
    quadro = 0;
    if (encerrado) return;
    posicionar();
    renderer.render(cena, camera);
    // Números do último quadro no palco (data-chamadas, data-triangulos, data-razao-pixels) para a verificação.
    palco.dataset.chamadas = renderer.info.render.calls;
    palco.dataset.triangulos = renderer.info.render.triangles;
    palco.dataset.razaoPixels = renderer.getPixelRatio();
    if (avisarPronto) {
      avisarPronto();
      avisarPronto = null;
    }
  }
  function pedir() {
    if (!quadro && !encerrado) quadro = requestAnimationFrame(desenhar);
  }

  let largura = 0;
  let altura = 0;
  let razao = 0;
  function redimensionar() {
    const { clientWidth: w, clientHeight: h } = palco;
    if (!w || !h || encerrado) return;
    // ponytail: teto de pixel ratio fixo (1,5 no celular, 2 no resto, um degrau abaixo em aparelho modesto).
    const r = Math.min(devicePixelRatio || 1, estreito.matches ? (modesto ? 1.25 : 1.5) : modesto ? 1.5 : 2);
    if (w === largura && h === altura && r === razao) return;
    [largura, altura, razao] = [w, h, r];
    renderer.setPixelRatio(r);
    renderer.setSize(w, h, false);
    fiosMat.resolution.set(w, h);
    const aspecto = w / h;
    // Em retrato o campo vertical abre para o horizontal não ficar estreito demais.
    camera.fov = Math.max(34, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(12.5)) / aspecto)));
    camera.aspect = aspecto;
    camera.updateProjectionMatrix();
    // Distância que enquadra o arco com os fios (cerca de 5,3 de altura e 5 de largura) com folga.
    const meiaTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distancia = Math.max(2.9 / meiaTan, 2.5 / (meiaTan * aspecto));
    posInicial.set(-0.22 * distancia, 2.2, distancia);
    pedir();
  }
  const observador = new ResizeObserver(redimensionar);
  observador.observe(palco);
  redimensionar();

  // Contexto perdido (GPU reiniciada, aba em segundo plano no celular): para de desenhar e avisa a página.
  function aoPerder(evento) {
    if (encerrado) return;
    encerrado = true;
    cancelAnimationFrame(quadro);
    observador.disconnect();
    aoFalhar?.(evento);
  }
  canvas.addEventListener('webglcontextlost', aoPerder);

  return {
    pronto,
    progresso(valor) {
      const novo = Math.min(1, Math.max(0, Number(valor) || 0));
      if (novo === p) return;
      p = novo;
      pedir();
    },
    descartar() {
      encerrado = true;
      cancelAnimationFrame(quadro);
      observador.disconnect();
      canvas.removeEventListener('webglcontextlost', aoPerder);
      cena.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material ?? []].flat()) {
          for (const v of Object.values(m)) if (v?.isTexture && v !== ambiente) v.dispose();
          m.dispose();
        }
        if (o !== cena) o.dispose?.();
      });
      fundoTela.dispose();
      alvoAmbiente.dispose();
      renderer.dispose();
      canvas.remove();
      delete palco.dataset.chamadas;
      delete palco.dataset.triangulos;
      delete palco.dataset.razaoPixels;
    },
  };
}
