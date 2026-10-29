import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { criarAmbiente } from './viagem/ambiente.js';
import { criarPorta } from './viagem/porta.js';
import { criarTela } from './viagem/tela.js';
import { criar as atendimento } from './viagem/robos/atendimento.js';
import { criar as pagamento } from './viagem/robos/pagamento.js';
import { criar as agenda } from './viagem/robos/agenda.js';
import { criar as rematricula } from './viagem/robos/rematricula.js';
import { ESTACOES, MUNDO, TRECHOS, QUALIDADE, GUARDA_MS, local, suave, trechoDe } from './viagem/roteiro.js';

const fabricas = [atendimento, pagamento, agenda, rematricula];
const niveis = Object.keys(QUALIDADE);
const limitar = (p) => Math.max(0, Math.min(1, Number(p) || 0));

/** Um renderer para toda a viagem. O HTML continua sendo responsabilidade da página. */
export function montarViagem(palco, { aoFalhar, aoTrocarQualidade } = {}) {
  const parametros = new URLSearchParams(location.search);
  const teste = parametros.get('verificar') === '1';
  const manual = teste && parametros.get('manual') === '1';
  const modesto = (navigator.deviceMemory ?? 8) <= 4 || navigator.hardwareConcurrency <= 4;
  let nivel = innerWidth < 600 && modesto ? 'baixo' : innerWidth < 900 || modesto ? 'medio' : 'alto';
  if (teste && niveis.includes(parametros.get('qualidade'))) nivel = parametros.get('qualidade');
  let renderer, ambiente, porta, tela, reflexo, observador, intersecao;
  let descartado = false, falhou = false, visivel = true, quadro = 0, primeiro = true;
  let alvoP = 0, p = 0, velocidade = 0, tempo = 0, ultimo = 0, passos = 0;
  let resolver, rejeitar;
  const pronto = new Promise((ok, erro) => { resolver = ok; rejeitar = erro; });
  // Um descarte antes de o consumidor instalar seu catch também é uma rejeição tratada.
  pronto.catch(() => {});
  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.04, 110);
  const timer = new THREE.Timer(); timer.connect(document);
  const olhar = new THREE.Vector3(), posicao = new THREE.Vector3(), mira = new THREE.Vector3();
  const inicio = new THREE.Vector3(), entrada = new THREE.Vector3(0, 1.65, -4);
  const alvoEntrada = new THREE.Vector3(0, 1.25, -12);
  const posicoes = ESTACOES.map(() => new THREE.Vector3());
  const miras = ESTACOES.map(() => new THREE.Vector3());
  const recuos = ESTACOES.map(() => new THREE.Vector3());
  const eventoQuadro = new CustomEvent('viagem-quadro', { detail: { p: 0 } });
  const estacoes = [];
  const cargas = [], historico = [], intervalos = [], guarda = [], luts = new Set();
  const movimentos = matchMedia('(prefers-reduced-motion: reduce)');
  const conexao = navigator.connection;
  let amostras = 0, renderizador = null;

  function observarLut(raiz) {
    raiz.traverse((o) => {
      for (const material of [o.material ?? []].flat()) {
        const anterior = material.onBeforeCompile;
        material.onBeforeCompile = function (shader, contexto) {
          anterior.call(this, shader, contexto);
          if (shader.uniforms.dfgLUT) luts.add(shader.uniforms.dfgLUT);
        };
      }
    });
  }
  function falhar(erro) {
    if (descartado || falhou) return;
    falhou = true;
    rejeitar(erro);
    descartar();
    aoFalhar?.(erro);
  }
  function perderContexto(e) { e.preventDefault(); falhar(new Error('Contexto WebGL perdido.')); }
  function preferencias() {
    if (movimentos.matches || conexao?.saveData) falhar(new Error('Preferência pelo caminho estático.'));
  }
  function carregar(i) {
    const e = estacoes[i];
    if (!e || e.pedido || descartado) return;
    e.pedido = true;
    cargas.push({ id: ESTACOES[i].id, p: alvoP, evento: 'inicio', ms: performance.now() });
    // ponytail: prazo da integração também cobre um GLB que nunca responde.
    const prazo = setTimeout(() => falhar(new Error('Tempo esgotado ao carregar estação.')), 15000);
    e.prazo = prazo;
    e.promessa = e.robo.carregar().then(() => {
      clearTimeout(prazo);
      if (descartado) return;
      e.carregado = true;
      observarLut(e.robo.raiz);
      e.robo.raiz.traverse((o) => {
        for (const m of [o.material ?? []].flat()) if (!e.materiais.has(m)) e.materiais.set(m, m.opacity);
      });
      cargas.push({ id: ESTACOES[i].id, evento: 'pronto', ms: performance.now() });
      pedir();
    }).catch((erro) => { clearTimeout(prazo); if (!descartado) falhar(erro); });
  }
  function carregarConformeScroll() {
    carregar(0);
    for (let i = 0; i < ESTACOES.length - 1; i++) if (alvoP >= TRECHOS[ESTACOES[i].id][0]) carregar(i + 1);
    if (alvoP >= TRECHOS.rematricula[0] && !tela.pedido) {
      tela.pedido = true;
      cargas.push({ id: 'tela', evento: 'inicio', p: alvoP, ms: performance.now() });
      tela.carregar().then(() => { if (!descartado) { cargas.push({ id: 'tela', evento: 'pronto', ms: performance.now() }); pedir(); } }).catch((erro) => { if (!descartado) falhar(erro); });
    }
  }
  function redimensionar() {
    if (!ambiente || descartado) return;
    const w = Math.max(1, palco.clientWidth), h = Math.max(1, palco.clientHeight);
    camera.aspect = w / h;
    camera.fov = 38;
    camera.updateProjectionMatrix();
    ambiente.redimensionar(w, h);
    const retrato = camera.aspect < 0.8;
    const distanciaPorta = Math.max(9, 3.3 / camera.aspect);
    inicio.set(-0.18, 2.4, distanciaPorta);
    ESTACOES.forEach((e, i) => {
      const [x, , z] = e.posicao;
      const angulo = [-0.55, 0.5, 0.18, 0.65][i];
      const distancia = i === 2 ? 2.7 : 3.15;
      posicoes[i].set(x + Math.sin(angulo) * distancia, i === 2 ? 1.8 : 1.9, z + Math.cos(angulo) * distancia);
      miras[i].set(x, retrato ? 1.25 : 1.15, z + 0.15);
      recuos[i].subVectors(posicoes[i], miras[i]).setY(0).normalize().multiplyScalar(0.55);
    });
    pedir();
  }
  function posicionar() {
    const trecho = trechoDe(p);
    const t = local(p, TRECHOS[trecho]);
    const retrato = camera.aspect < 0.8;
    if (trecho === 'porta') {
      posicao.lerpVectors(inicio, mira.set(0, 1.65, 3.8), suave(t));
      olhar.set(0, 2.3 - suave(t) * 0.65, -1);
    } else if (trecho === 'travessia') {
      posicao.lerpVectors(mira.set(0, 1.65, 3.8), entrada, suave(t));
      olhar.lerpVectors(mira.set(0, 1.65, -1), alvoEntrada, suave(t));
    } else if (trecho === 'tela') {
      const s = suave(t);
      // Recuo final: o telão cresce no campo de visão enquanto a câmera sobe e se afasta dele.
      const fracao = retrato ? 0.92 : 0.52;
      const distancia = MUNDO.tela.largura / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.aspect * fracao);
      posicao.lerpVectors(posicoes[3], mira.set(0, 4.3, MUNDO.tela.posicao[2] + distancia), s);
      olhar.lerpVectors(miras[3], mira.set(0, 4.2, -58), s);
    } else {
      const i = ESTACOES.findIndex((e) => e.id === trecho);
      const aproximacao = suave(Math.min(1, t / 0.48));
      posicao.lerpVectors(i ? posicoes[i - 1] : entrada, posicoes[i], aproximacao);
      posicao.x += Math.sin(Math.PI * aproximacao) * (i % 2 ? -0.65 : 0.65);
      posicao.addScaledVector(recuos[i], aproximacao * (1 - suave(local(t, [0.45, 1]))));
      olhar.lerpVectors(i ? miras[i - 1] : alvoEntrada, miras[i], aproximacao);
      if (estacoes[i].carregado && t > 0.48) {
        const peito = estacoes[i].robo.pontos().peito;
        olhar.lerp(peito, suave((t - 0.48) / 0.52) * 0.32 * suave(estacoes[i].fade));
      }
    }
    camera.position.copy(posicao);
    if (nivel === 'alto' && !manual) {
      camera.position.x += Math.sin(tempo * 0.13) * 0.004;
      camera.position.y += Math.sin(tempo * 0.17) * 0.003;
    }
    camera.lookAt(olhar);
    // Reservar espaço real para o cartão sem cobrir o robô: deslocamento óptico, sem girar a pose.
    camera.setViewOffset(palco.clientWidth, palco.clientHeight,
      retrato ? 0 : palco.clientWidth * 0.18,
      retrato ? palco.clientHeight * 0.18 : 0, palco.clientWidth, palco.clientHeight);
    camera.updateMatrixWorld();
  }
  function simular(dt) {
    const omega = 1 / 0.2, erro = p - alvoP, auxiliar = velocidade + omega * erro;
    const decaimento = Math.exp(-omega * dt);
    p = alvoP + (erro + auxiliar * dt) * decaimento;
    velocidade = (velocidade - omega * auxiliar * dt) * decaimento;
    if (Math.abs(p - alvoP) < 1e-8) p = alvoP;
    tempo += dt;
    const atual = ESTACOES.findIndex((e) => e.id === trechoDe(p));
    const vizinho = p < TRECHOS.atendimento[0] ? 0 : p >= TRECHOS.tela[0] ? 3 : atual;
    estacoes.forEach((e, i) => {
      const perto = Math.abs(i - vizinho) <= 1;
      const t = local(p, TRECHOS[ESTACOES[i].id]);
      const forca = i === atual ? suave(Math.min(1, t / 0.3)) : 0;
      e.robo.posar(suave(t));
      e.robo.destacar(forca * suave(e.fade));
      if (perto && e.carregado) {
        e.fade = Math.min(1, e.fade + dt * 2);
        for (const [m, opacidade] of e.materiais) {
          const transparente = e.fade < 1;
          if (m.transparent !== transparente) { m.transparent = transparente; m.needsUpdate = true; }
          m.opacity = opacidade * suave(e.fade);
        }
        e.robo.atualizar(dt);
      }
      e.robo.raiz.visible = perto && e.carregado && p >= TRECHOS.travessia[0];
    });
    posicionar();
    porta.atualizar(local(p, TRECHOS.porta));
    porta.raiz.visible = p < TRECHOS.atendimento[0];
    const [luz] = porta.luzes();
    const d2 = camera.position.distanceToSquared(luz.position);
    luz.intensity = porta.raiz.visible ? (5 + 20 * porta.info().abertura) * Math.min(1, d2 / 4) : 0;
    porta.luzes()[1].intensity = porta.raiz.visible ? 200 * porta.info().abertura : 0;
    ambiente.destacar(atual < 0 ? null : estacoes[atual].robo.raiz.position, atual < 0 ? 0 : suave(estacoes[atual].fade));
    ambiente.atualizar(tempo, p);
    // Contato ainda no alto da página: termina na chamada para ação, antes do rodapé.
    tela.atualizar(local(p, TRECHOS.tela) * 0.79);
    passos++;
  }
  function desenhar() {
    ambiente.renderizar();
    eventoQuadro.detail.p = p;
    palco.dispatchEvent(eventoQuadro);
    if (primeiro) { primeiro = false; resolver(); carregarConformeScroll(); }
  }
  function vigiar(ms) {
    if (intervalos.length === 360) intervalos.shift();
    intervalos.push(ms);
    if (++amostras < 30) return;
    amostras = 0;
    const mediana = intervalos.slice(-30).sort((a, b) => a - b)[15];
    const registro = { nivel, mediana, ms: performance.now() };
    historico.push(registro);
    if (mediana <= GUARDA_MS) return;
    const proximo = niveis[niveis.indexOf(nivel) + 1] ?? 'estatico';
    guarda.push({ de: nivel, para: proximo, mediana });
    aoTrocarQualidade?.(proximo);
    if (proximo === 'estatico') { falhar(new Error('Guarda de desempenho esgotada.')); return; }
    nivel = proximo;
    ambiente.definirQualidade(nivel);
  }
  function ativo() { return !descartado && visivel && !document.hidden && !manual; }
  function animar(agora) {
    quadro = 0;
    if (!ativo()) { ultimo = 0; return; }
    timer.update();
    const dt = Math.min(0.1, timer.getDelta() || 1 / 60);
    simular(dt); desenhar();
    if (ultimo) vigiar(agora - ultimo);
    ultimo = agora;
    if (ativo()) quadro = requestAnimationFrame(animar);
  }
  function pedir() { if (ativo() && !quadro) quadro = requestAnimationFrame(animar); }
  function visibilidade() {
    ultimo = 0; amostras = 0;
    if (!ativo()) { cancelAnimationFrame(quadro); quadro = 0; } else pedir();
  }
  function progresso(valor) {
    alvoP = limitar(valor);
    if (descartado) return;
    if (!primeiro) carregarConformeScroll();
    pedir();
  }
  function descartar() {
    if (descartado) return;
    descartado = true;
    rejeitar(new Error('Viagem descartada.'));
    cancelAnimationFrame(quadro); quadro = 0;
    observador?.disconnect(); intersecao?.disconnect();
    document.removeEventListener('visibilitychange', visibilidade);
    movimentos.removeEventListener('change', preferencias);
    conexao?.removeEventListener('change', preferencias);
    renderer?.domElement.removeEventListener('webglcontextlost', perderContexto);
    for (const e of estacoes) { clearTimeout(e.prazo); e.robo.descartar(); }
    tela?.descartar(); porta?.descartar(); ambiente?.descartar();
    cena.environment = null; reflexo?.dispose();
    for (const textura of new Set([...luts].map((u) => u.value))) textura?.dispose();
    luts.clear(); cena.clear(); timer.dispose();
    renderer?.renderLists.dispose(); renderer?.dispose();
    if (renderer && !renderer.getContext().isContextLost()) renderer.forceContextLoss();
    renderer?.domElement.remove();
  }
  try {
    if (movimentos.matches || conexao?.saveData) throw new Error('Caminho estático solicitado.');
    const canvas = document.createElement('canvas');
    const atributos = { alpha: false, antialias: true, powerPreference: 'high-performance' };
    const gl = canvas.getContext('webgl2', atributos);
    if (!gl) throw new Error('WebGL2 indisponível.');
    renderer = new THREE.WebGLRenderer({ canvas, context: gl, ...atributos });
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    renderizador = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    canvas.setAttribute('aria-hidden', 'true');
    canvas.addEventListener('webglcontextlost', perderContexto);
    palco.append(canvas);
    const pmrem = new THREE.PMREMGenerator(renderer), sala = new RoomEnvironment();
    try { observarLut(sala); reflexo = pmrem.fromScene(sala, 0.04); }
    finally { sala.dispose(); pmrem.dispose(); }
    cena.environment = reflexo.texture; cena.environmentIntensity = 0.06;
    ambiente = criarAmbiente({ renderer, cena, camera, qualidade: nivel });
    porta = criarPorta(cena, { qualidade: nivel }); observarLut(porta.raiz);
    // O contrato da tela escolhe 720 px no baixo. A sala mantém seu nível independente desta textura.
    tela = criarTela(cena, { renderer, qualidade: nivel === 'alto' ? 'alto' : 'baixo' });
    ESTACOES.forEach((estacao, i) => {
      const robo = fabricas[i](cena, { renderer, qualidade: nivel });
      robo.raiz.position.fromArray(estacao.posicao);
      estacoes.push({ robo, pedido: false, carregado: false, fade: 0, materiais: new Map() });
    });
    redimensionar(); simular(1 / 60); desenhar();
    observador = new ResizeObserver(redimensionar); observador.observe(palco);
    intersecao = new IntersectionObserver(([entrada]) => { visivel = entrada.isIntersecting; visibilidade(); });
    intersecao.observe(palco);
    document.addEventListener('visibilitychange', visibilidade);
    movimentos.addEventListener('change', preferencias);
    conexao?.addEventListener('change', preferencias);
    pedir();
  } catch (erro) { falhar(erro); }
  if (teste) window.__viagemCena = {
    info() {
      return { p, alvoP, nivel, manual, descartado, falhou, passos, visivel, quadro: !!quadro,
        camera: camera.position.toArray(), olhar: olhar.toArray(), cargas, historico, intervalos, guarda,
        render: renderer ? { ...renderer.info.render } : null, memoria: renderer ? { ...renderer.info.memory } : null,
        ambiente: ambiente?.info(), porta: porta?.info(), tela: tela?.info(),
        estacoes: estacoes.map((e, i) => ({ ...e.robo.info(), visivel: e.robo.raiz.visible, fade: e.fade,
          posicao: e.robo.raiz.position.toArray(), enquadramento: projetar(e.robo.pontos().cabeca), peito: projetar(e.robo.pontos().peito),
          capsulaPx: i === 2 ? 0.048 * palco.clientHeight / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.distanceTo(e.robo.pontos().peito)) : null })),
        renderer: renderizador };
    },
    avancar(n = 150) { if (descartado) return; for (let i = 0; i < n; i++) simular(1 / 60); desenhar(); },
    async esperarCargas() { await Promise.all(estacoes.filter((e) => e.promessa).map((e) => e.promessa)); if (tela.pedido) await tela.carregar().catch(() => {}); },
    perderContexto() { renderer.forceContextLoss(); },
    objetos: () => ({ renderer, cena, camera, estacoes, ambiente, porta, tela }),
  };
  function projetar(v) {
    mira.copy(v).project(camera);
    return [(mira.x + 1) * palco.clientWidth / 2, (1 - mira.y) * palco.clientHeight / 2, mira.z];
  }
  return { progresso, descartar, pronto };
}
