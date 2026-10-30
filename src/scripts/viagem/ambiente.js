import * as THREE from 'three';
import { MUNDO, ESTACOES, QUALIDADE, TRECHOS, local, suave } from './roteiro.js';
import { criarParticulas } from './particulas.js';
import { criarPos } from './pos.js';
import { criarSala, BARRAS } from './sala.js';
import { criarHolofote } from './holofote.js';

// Brilho das barras e do reflexo delas no piso, na estação em destaque, no máximo do holofote: o filete âmbar
// continua lendo como luz, sem estourar em branco nem dominar o close.
const BARRAS_NO_CLOSE = 0.2;
// Quanto o preenchimento geral (hemisfério) baixa com o holofote todo aceso.
const PREENCHIMENTO_NO_CLOSE = 0.7;
const BARRAS_PARS = `uniform float uBrilhoBarras[${ESTACOES.length}];\nvarying float vBrilhoBarra;`;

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
  // Névoa quente e escura (o fundo do corredor some num marrom, não no preto); o fundo só aparece fora da sala.
  cena.background = new THREE.Color(0x0d0a07);
  const nevoa = new THREE.FogExp2(0x1c150e, 0.027);
  cena.fog = nevoa;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false;
  const geometrias = [], materiais = [];
  const guardarGeometria = (g) => { geometrias.push(g); return g; };
  const guardarMaterial = (m) => { materiais.push(m); return m; };

  // Arquitetura da sala (sala.js): casca com nichos, colunas e teto de luz, piso polido e plataformas.
  const sala = criarSala({ cena, grupo, qualidade });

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
  // Barras de luz das estações: 6 cm, a largura mínima que não vira tracejado sem MSAA a 10 m (medidas e brilho
  // em sala.js, que reflete as barras no piso).
  const brilhoBarras = { value: ESTACOES.map(() => 1) };
  const barrasMat = guardarMaterial(new THREE.MeshStandardMaterial({ color: 0xd9952b, emissive: 0xd9952b, emissiveIntensity: BARRAS.brilho, roughness: 0.4 }));
  // Uma intensidade por estação (duas instâncias cada), atenuada quando o holofote dela acende.
  barrasMat.onBeforeCompile = (shader) => {
    shader.uniforms.uBrilhoBarras = brilhoBarras;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${BARRAS_PARS}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBrilhoBarra = uBrilhoBarras[gl_InstanceID / 2];');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vBrilhoBarra;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vBrilhoBarra;');
  };
  barrasMat.customProgramCacheKey = () => 'viagem-barras';
  const barras = new THREE.InstancedMesh(
    guardarGeometria(new THREE.BoxGeometry(2 * BARRAS.meia, BARRAS.topo - BARRAS.base, 2 * BARRAS.meia)),
    barrasMat,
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
      matriz.position.set(x + (lado ? BARRAS.dx : -BARRAS.dx), (BARRAS.base + BARRAS.topo) / 2, z + BARRAS.dz);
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
  // Holofote de cima, recorte, estúdio e feixe das estações (holofote.js).
  const holofote = criarHolofote({ renderer, cena, grupo });
  // Luz difusa do telão: a atmosfera clareia de leve e esfria para off-white no último trecho.
  const luzTela = new THREE.PointLight(0xf6f1e7, 0, 26, 1.6);
  luzTela.position.set(MUNDO.tela.posicao[0], MUNDO.tela.posicao[1], MUNDO.tela.posicao[2] + 4);
  grupo.add(preenchimento, luzTela);
  const particulas = criarParticulas();
  grupo.add(particulas.pontos);
  const pos = criarPos({ renderer, cena, camera });
  const tamanho = renderer.getSize(new THREE.Vector2());
  // Entrada na sala: até 31,25 % do trecho do Atendimento (relativo à duração, vale para qualquer trilha).
  const trechoEntrada = [TRECHOS.porta[1], TRECHOS.atendimento[0] + 0.3125 * (TRECHOS.atendimento[1] - TRECHOS.atendimento[0])];
  let nivel, config, descartado = false;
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
    if (config?.sombras !== proxima.sombras) holofote.definirSombras(proxima.sombras);
    nivel = proximo;
    config = proxima;
    renderer.shadowMap.enabled = config.sombras > 0;
    sala.definirQualidade(proximo);
    particulas.definirQuantidade(config.particulas);
    pos.definirBloom(config.bloom);
    redimensionar(tamanho.x, tamanho.y);
  }
  /** `alvo`: pé do robô em destaque (ou null); `forca`: 0 a 1; `olho`: onde a câmera para na estação. */
  function destacar(alvo, forca = 1, olho = null) {
    if (descartado) return;
    holofote.destacar(alvo, forca, olho);
  }
  function atualizar(tempoS, p) {
    if (descartado) return;
    const tempo = Number.isFinite(tempoS) ? tempoS : 0;
    ultimoP = THREE.MathUtils.clamp(Number.isFinite(p) ? p : 0, 0, 1);
    entrada = suave(local(ultimoP, trechoEntrada));
    tela = suave(local(ultimoP, TRECHOS.tela));
    holofote.atualizar(ultimoP);
    const { forca, estacao } = holofote.info();
    luzTela.intensity = tela * 16;
    // Quando o holofote acende, a luz geral da sala cede (preenchimento fraco, contraste de cima para baixo).
    preenchimento.intensity = (0.12 + entrada * 0.23 + tela * 0.035) * (1 - forca * PREENCHIMENTO_NO_CLOSE);
    // A luz âmbar da estação cede ao holofote branco quente quando ele acende.
    luzes.forEach((luz, i) => { luz.intensity = (1.5 + entrada * 7) * (i === 1 ? 0.1 : 1) * (1 - tela * 0.2) * holofote.fatorEstacao(i); });
    brilhoBarras.value.forEach((_, i) => { brilhoBarras.value[i] = i === estacao ? 1 - forca * (1 - BARRAS_NO_CLOSE) : 1; });
    nevoa.density = 0.034 - entrada * 0.008 + tela * 0.003;
    sala.definirBrilhoBarras(brilhoBarras.value);
    sala.atualizar(tempo, ultimoP);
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
    atualizar, destacar, definirQualidade, redimensionar, renderizar, holofote,
    info: () => ({ qualidade: nivel, particulas: config.particulas, sombras: config.sombras,
      posProcessamento: config.posProcessamento, bloom: config.bloom, chamadas, triangulos, chamadasParticulas,
      progresso: ultimoP, entrada, tela, forca: holofote.info().forca, holofote: holofote.info(), descartado }),
    descartar() {
      if (descartado) return;
      descartado = true;
      grupo.removeFromParent();
      sala.descartar();
      particulas.descartar();
      pos.descartar();
      holofote.descartar();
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
