import * as THREE from 'three';
import { MUNDO, ESTACOES, QUALIDADE, TRECHOS, local, suave } from './roteiro.js';
import { criarParticulas } from './particulas.js';
import { criarPos } from './pos.js';

export function criarAmbiente({ renderer, cena, camera, qualidade = 'alto' }) {
  const anterior = {
    fundo: cena.background, nevoa: cena.fog, tom: renderer.toneMapping,
    exposicao: renderer.toneMappingExposure, sombras: renderer.shadowMap.enabled,
    tipoSombra: renderer.shadowMap.type, razao: renderer.getPixelRatio(),
    autoReset: renderer.info.autoReset,
  };
  const grupo = new THREE.Group();
  grupo.name = 'ambiente-viagem';
  cena.add(grupo);
  cena.background = new THREE.Color(0x070604);
  const nevoa = new THREE.FogExp2(0x090805, 0.027);
  cena.fog = nevoa;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false;
  const geometrias = [], materiais = [];
  const guardarGeometria = (g) => { geometrias.push(g); return g; };
  const guardarMaterial = (m) => { materiais.push(m); return m; };
  const { largura, altura, profundidade } = MUNDO.sala;
  // Piso grafite um pouco mais claro que as paredes: precisa de albedo para mostrar a poça da chave e a sombra.
  const piso = new THREE.Mesh(
    guardarGeometria(new THREE.PlaneGeometry(largura, profundidade)),
    guardarMaterial(new THREE.MeshStandardMaterial({ color: 0x3a342b, roughness: 0.4, metalness: 0.2 })),
  );
  piso.rotation.x = -Math.PI / 2;
  piso.position.z = -profundidade / 2;
  piso.receiveShadow = true;
  grupo.add(piso);
  // Paredes e teto sem iluminação: as luzes das estações não chegam a 15 m e a névoa as apaga; poupa o
  // laço de luzes em quase todos os pixels da tela.
  const paredes = new THREE.Mesh(
    guardarGeometria(new THREE.BoxGeometry(largura, altura, profundidade)),
    guardarMaterial(new THREE.MeshBasicMaterial({ color: 0x0d0b08, side: THREE.BackSide })),
  );
  paredes.position.set(0, altura / 2 - 0.03, -profundidade / 2);
  grupo.add(paredes);

  // ponytail: reflexos difusos pintados no piso; nenhum probe ou alvo de reflexão.
  const reflexos = new THREE.InstancedMesh(
    guardarGeometria(new THREE.PlaneGeometry(5.6, 7)),
    guardarMaterial(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vUv; void main() {
        vec2 p = (vUv - .5) * 2.;
        float a = exp(-dot(p, p) * 4.) * .13 * (1. - smoothstep(.65, 1., length(p)));
        gl_FragColor = vec4(.48, .22, .045, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })), ESTACOES.length,
  );
  // Barras de luz das estações: 6 cm, a largura mínima que não vira tracejado sem MSAA a 10 m.
  const barras = new THREE.InstancedMesh(
    guardarGeometria(new THREE.BoxGeometry(0.06, 2.9, 0.06)),
    guardarMaterial(new THREE.MeshStandardMaterial({ color: 0xd9952b, emissive: 0xd9952b, emissiveIntensity: 3.3, roughness: 0.4 })),
    ESTACOES.length * 2,
  );
  const matriz = new THREE.Object3D();
  const luzes = [];
  ESTACOES.forEach((estacao, i) => {
    const [x, , z] = estacao.posicao;
    matriz.position.set(x, 0.012, z);
    matriz.rotation.set(-Math.PI / 2, 0, 0);
    matriz.updateMatrix();
    reflexos.setMatrixAt(i, matriz.matrix);
    for (let lado = 0; lado < 2; lado++) {
      matriz.position.set(x + (lado ? 1.65 : -1.65), 1.55, z - 1.3);
      matriz.rotation.set(0, 0, 0);
      matriz.updateMatrix();
      barras.setMatrixAt(i * 2 + lado, matriz.matrix);
    }
    const luz = new THREE.PointLight(0xd9952b, 12, 11, 2);
    luz.position.set(x, 3.4, z - 0.8);
    grupo.add(luz);
    luzes.push(luz);
  });
  grupo.add(reflexos, barras);
  const preenchimento = new THREE.HemisphereLight(0xf6f1e7, 0x17140f, 0.22);
  const chave = new THREE.SpotLight(0xf6f1e7, 0, 20, 0.48, 0.8, 2);
  chave.shadow.radius = 3.2;
  chave.shadow.bias = -0.00015;
  chave.shadow.normalBias = 0.018;
  chave.shadow.camera.near = 0.2;
  chave.shadow.camera.far = 20;
  chave.shadow.focus = 1;
  // O contraluz é branco neutro, frio em relação ao âmbar; sem matiz azul. Spot de alcance curto (4,8 m):
  // o cone se apaga antes de chegar ao piso à frente do robô, sem reflexo branco entre ele e a câmera.
  const recorte = new THREE.SpotLight(0xf6f1e7, 0, 4.8, 0.42, 0.7, 2);
  // Luz difusa do telão: a atmosfera clareia de leve e esfria para off-white no último trecho.
  const luzTela = new THREE.PointLight(0xf6f1e7, 0, 26, 1.6);
  luzTela.position.set(MUNDO.tela.posicao[0], MUNDO.tela.posicao[1], MUNDO.tela.posicao[2] + 4);
  grupo.add(preenchimento, chave, chave.target, recorte, recorte.target, luzTela);
  const particulas = criarParticulas();
  grupo.add(particulas.pontos);
  const pos = criarPos({ renderer, cena, camera });
  const tamanho = renderer.getSize(new THREE.Vector2());
  const trechoEntrada = [TRECHOS.porta[1], TRECHOS.atendimento[0] + 0.05];
  let nivel, config, descartado = false, forcaAlvo = 0, forcaAtual = 0, ultimoTempo = null;
  let entrada = 0, tela = 0, ultimoP = 0;
  let chamadas = 0, triangulos = 0, chamadasParticulas = 0;
  particulas.pontos.onBeforeRender = () => { chamadasParticulas++; };

  function redimensionar(w, h) {
    if (descartado) return;
    tamanho.set(Math.max(1, w), Math.max(1, h));
    const razao = Math.min(globalThis.devicePixelRatio || 1, config.razaoPixels);
    renderer.setPixelRatio(razao);
    renderer.setSize(tamanho.x, tamanho.y, false);
    particulas.redimensionar(tamanho.y * razao);
    pos.redimensionar(tamanho.x, tamanho.y, razao);
  }
  function definirQualidade(novo) {
    if (descartado) return;
    const proximo = Object.hasOwn(QUALIDADE, novo) ? novo : 'baixo';
    const proxima = QUALIDADE[proximo];
    if (config?.sombras !== proxima.sombras) {
      chave.shadow.map?.dispose();
      chave.shadow.map = null;
      chave.shadow.mapPass?.dispose();
      chave.shadow.mapPass = null;
      chave.shadow.mapSize.setScalar(proxima.sombras || 1);
      chave.shadow.needsUpdate = true;
    }
    nivel = proximo;
    config = proxima;
    chave.castShadow = config.sombras > 0;
    renderer.shadowMap.enabled = config.sombras > 0;
    particulas.definirQuantidade(config.particulas);
    pos.definirBloom(config.bloom);
    redimensionar(tamanho.x, tamanho.y);
  }
  function destacar(alvo, forca = 1) {
    if (descartado) return;
    forcaAlvo = alvo ? THREE.MathUtils.clamp(Number.isFinite(forca) ? forca : 0, 0, 1) : 0;
    if (!alvo) return;
    // Chave de lado e um pouco à frente: a sombra cai de lado no piso, à vista da câmera que chega por +z.
    chave.position.set(alvo.x + 3.2, alvo.y + 5.4, alvo.z + 0.8);
    chave.target.position.set(alvo.x - 0.5, alvo.y + 0.4, alvo.z);
    // Contraluz de trás e do outro lado, mirando o tronco.
    recorte.position.set(alvo.x - 1.2, alvo.y + 3.6, alvo.z - 2);
    recorte.target.position.set(alvo.x, alvo.y + 1.4, alvo.z);
  }
  function atualizar(tempoS, p) {
    if (descartado) return;
    const tempo = Number.isFinite(tempoS) ? tempoS : 0;
    const delta = ultimoTempo === null ? 1 / 60 : Math.max(0, Math.min(0.1, tempo - ultimoTempo));
    ultimoTempo = tempo;
    ultimoP = THREE.MathUtils.clamp(Number.isFinite(p) ? p : 0, 0, 1);
    entrada = suave(local(ultimoP, trechoEntrada));
    tela = suave(local(ultimoP, TRECHOS.tela));
    forcaAtual += (forcaAlvo - forcaAtual) * (1 - Math.exp(-delta * 7));
    chave.intensity = forcaAtual * (30 + entrada * 70);
    recorte.intensity = forcaAtual * 24;
    luzTela.intensity = tela * 16;
    preenchimento.intensity = 0.07 + entrada * 0.18 + tela * 0.035;
    for (const luz of luzes) luz.intensity = (1.5 + entrada * 11) * (1 - tela * 0.2);
    nevoa.density = 0.034 - entrada * 0.008 + tela * 0.003;
    particulas.atualizar(tempo, 0.3 + entrada * 0.7);
    pos.atualizar(tempo);
  }
  function renderizar() {
    if (descartado) return;
    renderer.info.reset();
    chamadasParticulas = 0;
    if (config.posProcessamento) pos.renderizar();
    else renderer.render(cena, camera);
    chamadas = renderer.info.render.calls;
    triangulos = renderer.info.render.triangles;
  }
  definirQualidade(qualidade);
  atualizar(0, 0);
  return {
    atualizar, destacar, definirQualidade, redimensionar, renderizar,
    info: () => ({ qualidade: nivel, particulas: config.particulas, sombras: config.sombras,
      posProcessamento: config.posProcessamento, bloom: config.bloom, chamadas, triangulos, chamadasParticulas,
      progresso: ultimoP, entrada, tela, forca: forcaAtual, descartado }),
    descartar() {
      if (descartado) return;
      descartado = true;
      grupo.removeFromParent();
      particulas.descartar();
      pos.descartar();
      chave.dispose();
      recorte.dispose();
      barras.dispose();
      reflexos.dispose();
      for (const g of geometrias) g.dispose();
      for (const m of materiais) m.dispose();
      cena.background = anterior.fundo;
      cena.fog = anterior.nevoa;
      renderer.toneMapping = anterior.tom;
      renderer.toneMappingExposure = anterior.exposicao;
      renderer.shadowMap.enabled = anterior.sombras;
      renderer.shadowMap.type = anterior.tipoSombra;
      renderer.setPixelRatio(anterior.razao);
      renderer.info.autoReset = anterior.autoReset;
    },
  };
}
