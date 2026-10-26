// Porta da ROV em 3D (página de teste): o arco da marca montado em código com Three.js.
// O scroll define o progresso p (0 a 1): a folha abre, a luz âmbar cresce e a câmera atravessa a porta.
// Renderiza só quando p ou o tamanho mudam, sem loop contínuo (bateria e CPU livres no celular).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const GRAFITE = 0x17140f;
const AMBAR = 0xd9952b;

/** Arco cheio (topo semicircular, laterais retas), base em y = 0, largura w, altura total h. */
function arco(w, h) {
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, h - r);
  s.absarc(0, h - r, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.closePath();
  return s;
}

/** Faixa em arco entre o contorno externo (W, H) e o vão interno (w, h), com a base aberta. */
function faixa(W, H, w, h) {
  const R = W / 2;
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(-R, 0);
  s.lineTo(-R, H - R);
  s.absarc(0, H - R, R, Math.PI, 0, true);
  s.lineTo(R, 0);
  s.lineTo(r, 0);
  s.lineTo(r, h - r);
  s.absarc(0, h - r, r, 0, Math.PI, false);
  s.lineTo(-r, 0);
  s.closePath();
  return s;
}

function extrudar(shape, profundidade, chanfro = 0.025) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: profundidade,
    bevelEnabled: true,
    bevelThickness: chanfro,
    bevelSize: chanfro,
    bevelSegments: 3,
    curveSegments: 48,
  });
  g.translate(0, 0, -profundidade / 2);
  return g;
}

/** Degradê do vão aceso: mais claro no centro, âmbar escuro nas bordas. */
function texturaLuz() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 150, 8, 64, 150, 170);
  g.addColorStop(0, '#f7c46e');
  g.addColorStop(0.45, '#d9952b');
  g.addColorStop(1, '#8f5a12');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Gerador pseudoaleatório com semente: a rede de fios sai igual em toda visita. */
function sorteio(semente) {
  let s = semente;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const suave = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function montarPorta(palco) {
  const celular = matchMedia('(max-width: 47.99rem)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  // ponytail: teto de pixel ratio fixo; baixar para 1 se algum aparelho real engasgar.
  renderer.setPixelRatio(Math.min(devicePixelRatio, celular ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  palco.appendChild(renderer.domElement);

  const cena = new THREE.Scene();
  cena.background = new THREE.Color(GRAFITE);
  cena.fog = new THREE.Fog(GRAFITE, 9, 22);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const ambiente = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  cena.environment = ambiente;
  cena.environmentIntensity = 0.22;

  const ceramica = new THREE.MeshStandardMaterial({ color: 0x3b352d, roughness: 0.85, metalness: 0 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x2e2a24, roughness: 0.3, metalness: 1 });
  const metalClaro = new THREE.MeshStandardMaterial({ color: 0x9a9286, roughness: 0.35, metalness: 1 });
  const luz = new THREE.MeshBasicMaterial({ map: texturaLuz(), toneMapped: false });
  const fio = new THREE.LineBasicMaterial({ color: 0xb98232, transparent: true, opacity: 0.6 });
  const no = new THREE.MeshStandardMaterial({
    color: AMBAR,
    roughness: 0.35,
    metalness: 0.6,
    emissive: AMBAR,
    emissiveIntensity: 0.5,
  });

  const porta = new THREE.Group();
  cena.add(porta);

  // Três faixas em arco aninhadas, cada uma um pouco à frente da anterior (como o símbolo da marca).
  const faixas = [
    { W: 2.9, H: 4.0, w: 2.3, h: 3.7, d: 0.34, z: -0.62 },
    { W: 2.3, H: 3.55, w: 1.8, h: 3.3, d: 0.3, z: -0.28 },
    { W: 1.8, H: 3.15, w: 1.4, h: 2.9, d: 0.26, z: 0.04 },
  ];
  const presilha = new THREE.BoxGeometry(0.2, 0.34, 1);
  const parafuso = new THREE.CylinderGeometry(0.05, 0.05, 1, 20).rotateX(Math.PI / 2);
  for (const f of faixas) {
    const m = new THREE.Mesh(extrudar(faixa(f.W, f.H, f.w, f.h), f.d), ceramica);
    m.position.z = f.z;
    porta.add(m);
    // Juntas mecânicas na linha onde o arco começa a curvar, dos dois lados.
    const y = f.H - f.W / 2;
    const meio = (f.W + f.w) / 4;
    for (const lado of [-1, 1]) {
      const p = new THREE.Mesh(presilha, metalClaro);
      p.scale.z = f.d + 0.08;
      p.position.set(lado * meio, y, f.z);
      porta.add(p);
      const b = new THREE.Mesh(parafuso, metal);
      b.scale.y = f.d + 0.16;
      b.position.set(lado * meio, y - 0.08, f.z);
      porta.add(b);
    }
  }

  // Degrau na soleira.
  const degrau = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 1.2), ceramica);
  degrau.position.set(0, 0.05, -0.15);
  porta.add(degrau);

  // Vão aceso atrás da folha: com a porta fechada, só um filete de luz escapa pelas bordas.
  const vao = new THREE.Mesh(new THREE.ShapeGeometry(arco(1.4, 2.9), 48), luz);
  vao.position.set(0, 0.1, -0.4);
  porta.add(vao);

  // Folha da porta, com a dobradiça na borda esquerda.
  const dobradica = new THREE.Group();
  dobradica.position.set(-0.68, 0.1, 0.02);
  const folha = new THREE.Mesh(extrudar(arco(1.34, 2.86), 0.05, 0.012), ceramica);
  folha.position.x = 0.67;
  dobradica.add(folha);
  porta.add(dobradica);

  // Rede de fios âmbar em volta do arco: nós no contorno de um arco maior (topo e laterais),
  // cada um ligado aos dois vizinhos mais próximos.
  const aleatorio = sorteio(7);
  const nos = [];
  const profundidade = () => -0.9 + aleatorio() * 1.5;
  for (let i = 0; i < 10; i++) {
    const ang = Math.PI * (i / 9);
    const raio = 1.75 + aleatorio() * 0.4;
    nos.push(new THREE.Vector3(Math.cos(ang) * raio, 2.55 + Math.sin(ang) * raio, profundidade()));
  }
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      nos.push(new THREE.Vector3(lado * (1.75 + aleatorio() * 0.4), 0.4 + i * 0.7 + aleatorio() * 0.3, profundidade()));
    }
  }
  const pares = [];
  nos.forEach((a, i) => {
    nos
      .map((b, j) => ({ j, d: a.distanceTo(b) }))
      .filter((v) => v.j !== i)
      .sort((u, v) => u.d - v.d)
      .slice(0, 2)
      .forEach(({ j }) => pares.push(a, nos[j]));
  });
  porta.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pares), fio));
  const esferas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 14, 10), no, nos.length);
  const matriz = new THREE.Matrix4();
  nos.forEach((v, i) => esferas.setMatrixAt(i, matriz.makeTranslation(v.x, v.y, v.z)));
  porta.add(esferas);

  const chao = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ color: 0x0f0d0a, roughness: 0.55, metalness: 0.35 }),
  );
  chao.rotation.x = -Math.PI / 2;
  cena.add(chao);

  const chave = new THREE.DirectionalLight(0xfff1dc, 1.1);
  chave.position.set(-4, 6, 5);
  const recorte = new THREE.DirectionalLight(0xf6f1e7, 1.4);
  recorte.position.set(5, 3, -4);
  const ambar = new THREE.PointLight(AMBAR, 2, 0, 2);
  ambar.position.set(0, 1.4, -0.15);
  const ambarFrente = new THREE.PointLight(AMBAR, 0, 0, 2);
  ambarFrente.position.set(0, 1.2, 0.9);
  cena.add(chave, recorte, ambar, ambarFrente);

  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 60);
  const meiaTan = Math.tan(THREE.MathUtils.degToRad(35 / 2));
  let zInicial = 8;
  let p = 0;

  function posicionar() {
    const abertura = suave(0.08, 0.55, p);
    dobradica.rotation.y = abertura * 1.8;
    ambar.intensity = 2 + abertura * 28;
    ambarFrente.intensity = abertura * 6;
    const entrada = suave(0.35, 1, p);
    const y = THREE.MathUtils.lerp(1.95, 1.45, entrada);
    camera.position.set(0, y, THREE.MathUtils.lerp(zInicial, 0.5, entrada));
    camera.lookAt(0, y - 0.15 * (1 - entrada), -3);
  }

  let pedido = false;
  function desenhar() {
    pedido = false;
    posicionar();
    renderer.render(cena, camera);
  }
  function pedir() {
    if (!pedido) {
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
    // Distância que enquadra o arco inteiro (4,0 de altura, 2,9 de largura) com folga, na vertical e na horizontal.
    zInicial = Math.max(2.7 / meiaTan, 1.9 / (meiaTan * camera.aspect));
    pedir();
  }
  const observador = new ResizeObserver(redimensionar);
  observador.observe(palco);
  redimensionar();

  return {
    progresso(valor) {
      p = valor;
      pedir();
    },
    descartar() {
      observador.disconnect();
      cena.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material ?? []].flat()) {
          m.map?.dispose();
          m.dispose();
        }
      });
      ambiente.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
