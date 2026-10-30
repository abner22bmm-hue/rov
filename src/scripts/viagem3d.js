import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { criarAmbiente } from './viagem/ambiente.js';
import { criarPorta } from './viagem/porta.js';
import { criarTela } from './viagem/tela.js';
import { criarVitrine } from './viagem/vitrine.js';
import { criar as atendimento } from './viagem/robos/atendimento.js';
import { criar as pagamento } from './viagem/robos/pagamento.js';
import { criar as agenda } from './viagem/robos/agenda.js';
import { criar as rematricula } from './viagem/robos/rematricula.js';
import { ANIMACOES, ESTACOES, MUNDO, TRECHOS, QUALIDADE, GUARDA_MS, local, suave, trechoDe } from './viagem/roteiro.js';

const fabricas = [atendimento, pagamento, agenda, rematricula];
const niveis = Object.keys(QUALIDADE);
const limitar = (p) => Math.max(0, Math.min(1, Number(p) || 0));
// Uma carga só desiste quando passa este tempo sem chegar nenhum byte (rede parada), nunca por duração total.
const SEM_PROGRESSO_MS = 10000;
// Topo, em metros, do que fica entre a câmera e o telão no recuo final: a Rematrícula (com folga) e as barras
// de luz da estação dela (ambiente.js: 2,9 m centradas em 1,55 m, 1,3 m atrás do robô).
const OBSTACULOS_TELA = [{ topo: 2.05, dz: -0.3 }, { topo: 3.0, dz: -1.3 }];
// Distância câmera→peito do robô (m) em que o holofote está todo aceso e em que já apagou.
const HOLOFOTE_METROS = [2.4, 4.4];

/** Um renderer para toda a viagem. O HTML continua sendo responsabilidade da página. */
export function montarViagem(palco, { aoFalhar, aoTrocarQualidade } = {}) {
  const parametros = new URLSearchParams(location.search);
  const teste = parametros.get('verificar') === '1';
  // Modo de teste (?verificar=1): `manual=1` congela o laço (o check avança quadros), `qualidade=` fixa o nível
  // inicial e `guarda=0` desliga a guarda de desempenho (medidas de enquadramento, cartões e carga).
  const manual = teste && parametros.get('manual') === '1';
  const semGuarda = teste && parametros.get('guarda') === '0';
  const modesto = (navigator.deviceMemory ?? 8) <= 4 || navigator.hardwareConcurrency <= 4;
  let nivel = innerWidth < 600 && modesto ? 'baixo' : innerWidth < 900 || modesto ? 'medio' : 'alto';
  if (teste && niveis.includes(parametros.get('qualidade'))) nivel = parametros.get('qualidade');
  let renderer, ambiente, porta, tela, vitrine, reflexo, observador, intersecao, veu;
  let descartado = false, falhou = false, visivel = true, quadro = 0, primeiro = true, seguiu = false;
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
  const olharAnterior = new THREE.Vector3(), finalTela = new THREE.Vector3();
  // Saída da Rematrícula e vitrine: ponto de afastamento (recua e sobe), pontos de chegada e curva do voo.
  const saidaTela = new THREE.Vector3(), saidaDelta = new THREE.Vector3(), chegadaDelta = new THREE.Vector3();
  const montagemVitrine = new THREE.Vector3(), finalVitrine = new THREE.Vector3(), controleVitrine = new THREE.Vector3();
  const dollyVitrine = new THREE.Vector3(), focoPalco = new THREE.Vector3(), mirarA = new THREE.Vector3(), mirarB = new THREE.Vector3();
  const centroTela = new THREE.Vector3().fromArray(MUNDO.tela.posicao);
  const eventoQuadro = new CustomEvent('viagem-quadro', { detail: { p: 0 } });
  const estacoes = [];
  const cargas = [], historico = [], intervalos = [], guarda = [], luts = new Set();
  const aquecidos = new Map(), buscas = new Set();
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
  // Pontilhado de 8 bits nos materiais iluminados: tira as faixas do fundo quase preto no nível sem pós.
  function pontilhar(m) {
    if (m.isMeshStandardMaterial || m.isMeshBasicMaterial) m.dithering = true;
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
  // Busca o arquivo inteiro antes do robô: o cache HTTP (/media/* com max-age em _headers) entrega a leitura do
  // próprio robô na hora. ponytail: o robô (robos/base.js) aborta a carga dele em 15 s de duração total; esta busca
  // não tem prazo total, só desiste quando a rede para de mandar bytes por SEM_PROGRESSO_MS.
  function aquecer(url) {
    if (aquecidos.has(url)) return aquecidos.get(url);
    const promessa = (async () => {
      const controle = new AbortController();
      buscas.add(controle);
      let parado;
      const vigia = () => { clearTimeout(parado); parado = setTimeout(() => controle.abort(new Error(`Sem progresso ao carregar ${url}.`)), SEM_PROGRESSO_MS); };
      try {
        vigia();
        const resposta = await fetch(url, { signal: controle.signal });
        if (!resposta.ok) throw new Error(`Falha ${resposta.status} ao carregar ${url}`);
        const leitor = resposta.body.getReader();
        for (;;) { vigia(); const { done } = await leitor.read(); if (done) break; }
      } catch (erro) { throw controle.signal.aborted && controle.signal.reason instanceof Error ? controle.signal.reason : erro; }
      finally { clearTimeout(parado); buscas.delete(controle); }
    })();
    aquecidos.set(url, promessa);
    return promessa;
  }
  function carregar(i) {
    const e = estacoes[i];
    if (!e || e.pedido || descartado) return;
    e.pedido = true;
    cargas.push({ id: ESTACOES[i].id, p: alvoP, evento: 'inicio', ms: performance.now() });
    // Rede de fato (erro HTTP, bloqueio ou bytes parados) leva ao estático; um robô lento só aparece mais tarde.
    e.promessa = Promise.all([aquecer(ESTACOES[i].glb), aquecer(ANIMACOES)]).catch((erro) => {
      if (!descartado) falhar(erro);
      throw erro;
    }).then(() => {
      if (descartado) return;
      cargas.push({ id: ESTACOES[i].id, evento: 'baixado', ms: performance.now() });
      return e.robo.carregar().then(() => {
        if (descartado) return;
        e.carregado = true;
        observarLut(e.robo.raiz);
        e.robo.raiz.traverse((o) => {
          for (const m of [o.material ?? []].flat()) {
            if (!e.materiais.has(m)) e.materiais.set(m, { opacidade: m.opacity, transparente: m.transparent });
            pontilhar(m);
          }
        });
        cargas.push({ id: ESTACOES[i].id, evento: 'pronto', ms: performance.now() });
        pedir();
      }, (erro) => {
        // Arquivo baixado mas o robô não montou (ex.: prazo interno sem cache): só esta estação fica sem robô.
        if (!descartado) cargas.push({ id: ESTACOES[i].id, evento: 'sem-robo', erro: String(erro?.message ?? erro), ms: performance.now() });
      });
    }).catch(() => {});
  }
  // Vitrine: criada junto da cena, as duas capturas só são baixadas quando a viagem chega ao telão.
  function criarVitrineDaCena(qualidadeTexturas) {
    const nova = criarVitrine(cena, { renderer, qualidade: qualidadeTexturas, reflexo: reflexo?.texture ?? null });
    observarLut(nova.raiz);
    nova.raiz.traverse((o) => { for (const m of [o.material ?? []].flat()) pontilhar(m); });
    return nova;
  }
  function carregarConformeScroll() {
    carregar(0);
    for (let i = 0; i < ESTACOES.length - 1; i++) if (alvoP >= TRECHOS[ESTACOES[i].id][0]) carregar(i + 1);
    if (alvoP >= TRECHOS.tela[0] && !vitrine.pedido) {
      const solicitada = vitrine;
      cargas.push({ id: 'vitrine', evento: 'inicio', p: alvoP, ms: performance.now() });
      solicitada.carregar().then(() => {
        if (descartado || vitrine !== solicitada) return;
        cargas.push({ id: 'vitrine', evento: 'pronto', ms: performance.now() });
        solicitada.aquecer(camera);
        pedir();
      }).catch((erro) => { if (!descartado && vitrine === solicitada) falhar(erro); });
    }
    if (alvoP >= TRECHOS.rematricula[0] && !tela.pedido) {
      const solicitada = tela;
      solicitada.pedido = true;
      cargas.push({ id: 'tela', evento: 'inicio', p: alvoP, ms: performance.now() });
      solicitada.carregar().then(() => {
        if (!descartado && tela === solicitada) {
          cargas.push({ id: 'tela', evento: 'pronto', ms: performance.now() }); pedir();
        }
      }).catch((erro) => { if (!descartado && tela === solicitada) falhar(erro); });
    }
  }
  function redimensionar() {
    if (!ambiente || descartado) return;
    const w = Math.max(1, palco.clientWidth), h = Math.max(1, palco.clientHeight);
    camera.aspect = w / h;
    // Em retrato o campo vertical abre até a meia-abertura horizontal chegar a ~16° (porta e robô cabem na largura).
    camera.fov = Math.max(38, THREE.MathUtils.radToDeg(2 * Math.atan(0.29 / camera.aspect)));
    camera.updateProjectionMatrix();
    ambiente.redimensionar(w, h);
    const retrato = camera.aspect < 0.8;
    const meiaV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), meiaH = meiaV * camera.aspect;
    // Em retrato a porta (4,6 m com a luminária) cabe na metade de cima, acima do cartão.
    const distanciaPorta = Math.max(9, 2.3 / meiaH, retrato ? 4.6 / meiaV : 0);
    inicio.set(-0.18, 2.4, distanciaPorta);
    ESTACOES.forEach((e, i) => {
      const [x, , z] = e.posicao;
      // Rematrícula mais alta e mais de lado: o tablet na palma esquerda aparece em 3/4, não de perfil.
      const angulo = [-0.55, 0.2, 0.18, 0.95][i];
      const distancia = retrato ? 1.2 : 1.55;
      posicoes[i].set(x + Math.sin(angulo) * distancia, [1.65, 1.65, 1.65, 1.75][i], z + Math.cos(angulo) * distancia);
      miras[i].set(x, 1.55, z + 0.15);
      recuos[i].subVectors(posicoes[i], miras[i]).setY(0).normalize().multiplyScalar(0.55);
    });
    // Recuo final: o telão ocupa uma fração da largura livre (o cartão fica à direita ou embaixo), a no máximo
    // 30 m dele (a Agenda já está oculta neste trecho); no retrato estreito as bordas do telão podem ficar de fora.
    const fracao = retrato ? 0.94 : camera.aspect > 1.9 ? 0.46 : 0.55;
    const distanciaTela = Math.min(30, MUNDO.tela.largura / 2 / (meiaH * fracao));
    // Altura final: a reta da câmera até a base do telão passa acima da Rematrícula e das barras dela, que ficam
    // embaixo do telão no quadro em vez de cobri-lo (vale para qualquer distância, inclusive a do retrato).
    const zTela = MUNDO.tela.posicao[2], zCamera = zTela + distanciaTela, baseTela = MUNDO.tela.posicao[1] - MUNDO.tela.altura / 2;
    let alturaTela = MUNDO.tela.posicao[1] + 0.1;
    for (const { topo, dz } of OBSTACULOS_TELA) {
      const f = (zCamera - (ESTACOES[3].posicao[2] + dz)) / (zCamera - zTela);
      if (f > 0) alturaTela = Math.max(alturaTela, (topo + 0.4 - baseTela * f) / (1 - f));
    }
    finalTela.set(0, alturaTela, zCamera);
    // Saída da Rematrícula: a câmera se afasta do robô na direção em que o olha (3 m) e sobe 3,2 m, sempre mais
    // longe dele a cada quadro (a altura também afasta as barras de luz do telão, como no recuo final); depois segue
    // para o recuo final. O robô sai de quadro pela esquerda.
    saidaTela.copy(recuos[3]).normalize().multiplyScalar(3).add(posicoes[3]);
    saidaTela.y += 3.2;
    saidaDelta.subVectors(saidaTela, posicoes[3]);
    chegadaDelta.subVectors(finalTela, saidaTela);
    // Vitrine: a câmera voa por cima da Rematrícula até enquadrar a página em montagem e, no fim, recua um pouco
    // para o notebook e o celular lado a lado.
    const V = MUNDO.vitrine, zPalco = V.posicao[2];
    // O conteúdo cabe na faixa livre ao lado do cartão (e abaixo do cabeçalho): a largura livre vem da posição real do
    // cartão da vitrine, simétrica em torno do centro da cena (a câmera desloca a cena 18% da largura para a esquerda),
    // e a altura livre desconta o cabeçalho. As distâncias são até o plano da tela do notebook (0,7 m atrás do palco).
    const cartao = palco.parentElement?.querySelector('[data-cartao="vitrine"] .cartao__texto');
    const esquerdaCartao = cartao ? cartao.getBoundingClientRect().left - palco.getBoundingClientRect().left : 0.62 * w;
    const livreH = retrato ? 0.9 : Math.min(0.32 * w, esquerdaCartao - 24 - 0.32 * w) * 2 / w;
    const livreV = Math.max(0.3, 1 - 156 / h);
    const distancia = (largura, altura, folga) => Math.max(largura / 2 / (meiaH * Math.max(0.3, livreH * folga)), altura / 2 / (meiaV * livreV * folga));
    const dPagina = distancia(V.pagina, V.paginaAltura, retrato ? 0.95 : 0.94) - 0.7, dGrupo = distancia(V.grupo, V.grupoAltura, retrato ? 1.0 : 0.94) - 0.5;
    focoPalco.set(V.foco[0], V.foco[1], zPalco);
    montagemVitrine.set(V.posicao[0], V.foco[1] + 0.2 * dPagina, zPalco + dPagina);
    finalVitrine.set(V.posicao[0], V.foco[1] + 0.2 * dGrupo, zPalco + dGrupo);
    dollyVitrine.subVectors(finalVitrine, montagemVitrine);
    // Controle alto: a câmera passa 1,4 m ou mais acima das barras da Rematrícula (3 m) antes de descer ao palco.
    controleVitrine.set(0, Math.max(5.6, finalTela.y * 0.85), THREE.MathUtils.lerp(finalTela.z, montagemVitrine.z, 0.55));
    pedir();
  }
  // A mira fixa evita que o movimento próprio do modelo altere a câmera em repouso.
  function olharFinal(i, destino) {
    destino.copy(miras[i]);
    return destino;
  }
  // Mira entre dois pontos pela direção (não pelo ponto): o giro fica suave mesmo com a câmera perto de `a`.
  function mirarEntre(a, b, k) {
    mirarA.subVectors(a, posicao); mirarB.subVectors(b, posicao);
    const distancia = THREE.MathUtils.lerp(mirarA.length(), mirarB.length(), k);
    olhar.copy(mirarA.normalize().lerp(mirarB.normalize(), k).normalize().multiplyScalar(distancia).add(posicao));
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
      // Saída da Rematrícula em duas rampas suaves que se somam: primeiro recua e sobe (0 a 45%), depois segue
      // para o recuo final (10 a 100%). A mira gira pela direção até o telão (0 a 35%) enquanto o robô sai pela esquerda.
      posicao.copy(posicoes[3]).addScaledVector(saidaDelta, suave(local(t, [0, 0.45]))).addScaledVector(chegadaDelta, suave(local(t, [0.1, 1])));
      mirarEntre(olharFinal(3, olharAnterior), centroTela, suave(local(t, [0, 0.35])));
    } else if (trecho === 'vitrine') {
      // Espera o telão apagar (0 a 8%), voa por cima do chão da sala até a página em montagem (8 a 36%) e, no
      // fim da montagem, recua para enquadrar o notebook e o celular (74 a 90%). Curva de Bézier quadrática.
      const s = suave(local(t, [0.08, 0.36])), u = 1 - s;
      posicao.copy(finalTela).multiplyScalar(u * u).addScaledVector(controleVitrine, 2 * u * s).addScaledVector(montagemVitrine, s * s)
        .addScaledVector(dollyVitrine, suave(local(t, [0.74, 0.9])));
      mirarEntre(centroTela, focoPalco, s);
    } else {
      const i = ESTACOES.findIndex((e) => e.id === trecho);
      const anterior = i > 0 && t < 0.48 ? i - 1 : i < ESTACOES.length - 1 && t > 0.8 ? i : -1;
      if (anterior >= 0) {
        // Uma única curva atravessa a divisa dos trechos: sai do close, recua e contorna o robô,
        // chegando ao próximo close com velocidade zero. O sentido também vale na volta do scroll.
        const a = TRECHOS[ESTACOES[anterior].id], b = TRECHOS[ESTACOES[anterior + 1].id];
        const q = local(p, [a[0] + (a[1] - a[0]) * 0.8, b[0] + (b[1] - b[0]) * 0.48]);
        const s = suave(q), u = 1 - q, lado = anterior % 2 ? 1 : -1;
        const saida = posicoes[anterior].clone().addScaledVector(recuos[anterior], 1 - suave(local(0.8, [0.45, 1])));
        const chegada = posicoes[anterior + 1].clone().addScaledVector(recuos[anterior + 1], 1 - suave(local(0.48, [0.45, 1])));
        // Hermite preserva a velocidade do pequeno ajuste do close nas duas extremidades; o arco
        // tem derivada zero nelas, para não criar um tranco ao entrar ou sair da curva.
        const derivadaRecuo = t => { const x = local(t, [0.45, 1]); return -6 * x * (1 - x) / 0.55 * 0.68; };
        posicao.copy(saida).multiplyScalar(1 - s).addScaledVector(chegada, s)
          .addScaledVector(recuos[anterior], derivadaRecuo(0.8) * q * u * u)
          .addScaledVector(recuos[anterior + 1], -derivadaRecuo(0.48) * q * q * u)
          .addScaledVector(mira.set(lado * 2, 0.3, 3), 16 * q * q * u * u);
        mirarEntre(miras[anterior], miras[anterior + 1], suave(local(s, [0, 0.45])));
      } else {
        const aproximacao = suave(Math.min(1, t / 0.48));
        posicao.lerpVectors(i ? posicoes[i - 1] : entrada, posicoes[i], aproximacao);
        posicao.x += Math.sin(Math.PI * aproximacao) * (i % 2 ? -0.65 : 0.65);
        posicao.addScaledVector(recuos[i], aproximacao * (1 - suave(local(t, [0.45, 1]))));
        olhar.lerpVectors(i ? olharFinal(i - 1, olharAnterior) : alvoEntrada, miras[i], suave(Math.min(1, t / 0.24)));
      }
    }
    camera.position.copy(posicao);
    camera.lookAt(olhar);
    // Reservar espaço real para o cartão sem cobrir o robô: deslocamento óptico, sem girar a pose.
    // Nos closes horizontais, eleva também o busto no quadro; entra e sai sem saltos.
    const alturaClose = trecho === 'vitrine' ? 0 : trecho === 'tela' ? 1 - suave(Math.min(1, t / 0.35))
      : trecho === 'porta' || trecho === 'travessia' ? 0
      : trecho === ESTACOES[0].id ? suave(Math.min(1, t / 0.48)) : 1;
    camera.setViewOffset(palco.clientWidth, palco.clientHeight,
      retrato ? 0 : palco.clientWidth * 0.18,
      palco.clientHeight * (retrato ? (trecho === 'vitrine' ? 0.18 - 0.06 * suave(local(t, [0.08, 0.36])) : 0.18) : 0.15 * alturaClose), palco.clientWidth, palco.clientHeight);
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
    // No telão a "estação" atual é a tela: só a Rematrícula segue como vizinha (a Agenda ficaria atrás da câmera).
    const vizinho = p < TRECHOS.atendimento[0] ? 0 : p >= TRECHOS.tela[0] ? ESTACOES.length : atual;
    estacoes.forEach((e, i) => {
      // No baixo a estação atual basta; poupa as vizinhas para respeitar metade do orçamento.
      const perto = Math.abs(i - vizinho) <= (nivel === 'baixo' ? 0 : 1);
      const t = local(p, TRECHOS[ESTACOES[i].id]);
      // No retrato, a Rematrícula sai suavemente antes de voltar a entrar no quadro do telão.
      const saidaRetrato = camera.aspect < 0.8 && i === 3
        ? 1 - suave(local(local(p, TRECHOS.tela), [0.35, 0.65])) : 1;
      const saidaEstacao = i < ESTACOES.length - 1
        ? 1 - suave(local(t, [0.8, 1])) : 1;
      const forca = i === atual ? suave(Math.min(1, t / 0.3)) : 0;
      e.robo.posar(suave(t));
      e.robo.destacar(forca * suave(e.fade));
      if (perto && e.carregado) {
        e.fade = Math.min(1, e.fade + dt * 2);
        // Surge aos poucos quando chega com a câmera já na estação; depois devolve o material original.
        if (e.fade < 1 || !e.opaco || saidaRetrato < 1 || saidaEstacao < 1) {
          e.opaco = e.fade >= 1 && saidaRetrato >= 1 && saidaEstacao >= 1;
          for (const [m, original] of e.materiais) {
            const transparente = original.transparente || !e.opaco;
            if (m.transparent !== transparente) { m.transparent = transparente; m.needsUpdate = true; }
            m.opacity = original.opacidade * suave(e.fade) * saidaRetrato * saidaEstacao;
          }
        }
        e.robo.atualizar(dt);
      }
      e.robo.raiz.visible = perto && e.carregado && p >= TRECHOS.travessia[0] && saidaRetrato > 0.001 && saidaEstacao > 0.001;
    });
    posicionar();
    porta.atualizar(local(p, TRECHOS.porta));
    porta.raiz.visible = p < TRECHOS.atendimento[0];
    const [luz, derrame] = porta.luzes(), { abertura } = porta.info();
    // Sem pós o ACES sai de cada material, não da soma: o véu aditivo (sem tom) e as luzes da porta estouravam a
    // travessia no baixo. Atenua o véu conforme a porta abre e as luzes em 30%; com pós fica tudo como aprovado.
    const semPos = !QUALIDADE[nivel].posProcessamento, fatorLuz = semPos ? 0.7 : 1;
    if (veu) veu.material.blendAlpha = semPos ? 1 - 0.7 * abertura : 1;
    const d2 = camera.position.distanceToSquared(luz.position);
    luz.intensity = porta.raiz.visible ? (5 + 20 * abertura) * Math.min(1, d2 / 4) * fatorLuz : 0;
    derrame.intensity = porta.raiz.visible ? 200 * abertura * fatorLuz : 0;
    // Holofote do robô mais próximo da câmera: acende conforme ela chega perto e apaga quando se afasta (na ida, na
    // volta e no recuo para o telão, que sobe por cima da Rematrícula), sem depender do trecho. Distância até o peito;
    // entre duas estações a câmera fica longe das duas.
    let perto = 0, distancia = Infinity;
    ESTACOES.forEach((e, i) => {
      const d = Math.hypot(camera.position.x - e.posicao[0], camera.position.y - 1.45, camera.position.z - e.posicao[2]);
      if (d < distancia) { distancia = d; perto = i; }
    });
    ambiente.destacar(estacoes[perto].robo.raiz.position, 1 - suave(local(distancia, HOLOFOTE_METROS)), posicoes[perto]);
    ambiente.atualizar(p, p);
    // O telão liga (abre na vertical) só na virada para o trecho dele: antes ele apareceria aceso atrás da Rematrícula.
    // Na vitrine ele apaga como uma tela antiga: fecha na vertical e depois na horizontal, até sumir.
    const duracaoTela = TRECHOS.tela[1] - TRECHOS.tela[0], tVitrine = local(p, TRECHOS.vitrine);
    const ligar = suave(local(p, [TRECHOS.tela[0] - 0.1 * duracaoTela, TRECHOS.tela[0] + 0.3 * duracaoTela]));
    const telaAberta = ligar * (1 - suave(local(tVitrine, [0, 0.1])));
    const largura = 1 - suave(local(tVitrine, [0.09, 0.15]));
    tela.raiz.visible = telaAberta > 0 && largura > 0;
    tela.raiz.scale.set(Math.max(0.001, largura), Math.max(0.01, telaAberta), 1);
    // Contato ainda no alto da página: termina na chamada para ação, antes do rodapé.
    tela.definirPos(!semPos);
    tela.atualizar(local(p, TRECHOS.tela) * 0.79);
    vitrine.definirBrilho(semPos ? 1 : 1.15);
    vitrine.atualizar(tVitrine);
    vitrine.raiz.visible = p >= TRECHOS.vitrine[0];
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
    // ponytail: porta e robôs não têm troca de nível depois de criados (o nível só dimensiona o mapa de sombra
    // da porta, que o ambiente desliga no baixo); a guarda troca sala, partículas, pós, razão de pixels, vizinhos
    // desenhados, luzes da porta no caminho sem pós e as texturas do telão.
    ambiente.definirQualidade(nivel);
    if (tela.info().largura === 1440) {
      // A guarda também reduz a VRAM do telão, inclusive se a carga de 1440 px já estava em voo.
      const anterior = tela;
      tela = criarTela(cena, { renderer, qualidade: 'baixo' });
      anterior.descartar();
      carregarConformeScroll();
    }
    if (vitrine.info().largura === 1440) {
      const anterior = vitrine;
      vitrine = criarVitrineDaCena('baixo');
      anterior.descartar();
      carregarConformeScroll();
    }
  }
  function ativo() { return !descartado && visivel && !document.hidden && !manual; }
  function animar(agora) {
    quadro = 0;
    if (!ativo()) { ultimo = 0; return; }
    timer.update();
    const dt = Math.min(0.1, timer.getDelta() || 1 / 60);
    simular(dt); desenhar();
    if (ultimo && !semGuarda) vigiar(agora - ultimo);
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
    // A primeira posição chega sem mola: montada no meio da página (recarga, volta do bfcache), a câmera começa
    // no ponto certo em vez de atravessar a viagem desde a porta.
    if (!seguiu) { seguiu = true; p = alvoP; velocidade = 0; }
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
    for (const controle of buscas) controle.abort(new Error('Viagem descartada.'));
    for (const e of estacoes) e.robo.descartar();
    vitrine?.descartar(); tela?.descartar(); porta?.descartar(); ambiente?.descartar();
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
    cena.environment = reflexo.texture; cena.environmentIntensity = 0.01;
    ambiente = criarAmbiente({ renderer, cena, camera, qualidade: nivel });
    porta = criarPorta(cena, { qualidade: nivel }); observarLut(porta.raiz);
    // Mesmo aditivo do véu (fator 1), agora com uma constante que o caminho sem pós pode baixar.
    veu = porta.raiz.getObjectByName('veu');
    if (veu) Object.assign(veu.material, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneFactor, blendAlpha: 1 });
    cena.traverse((o) => { for (const m of [o.material ?? []].flat()) pontilhar(m); });
    // O contrato da tela escolhe 720 px no baixo. A sala mantém seu nível independente desta textura.
    tela = criarTela(cena, { renderer, qualidade: nivel === 'alto' ? 'alto' : 'baixo' });
    vitrine = criarVitrineDaCena(nivel === 'alto' ? 'alto' : 'baixo');
    ESTACOES.forEach((estacao, i) => {
      const robo = fabricas[i](cena, { renderer, qualidade: nivel });
      robo.raiz.position.fromArray(estacao.posicao);
      estacoes.push({ robo, pedido: false, carregado: false, fade: 0, opaco: false, materiais: new Map() });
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
      return { p, alvoP, nivel, manual, guardaAtiva: !semGuarda, descartado, falhou, passos, visivel, quadro: !!quadro,
        camera: camera.position.toArray(), olhar: olhar.toArray(), cargas, historico, intervalos, guarda,
        render: renderer ? { ...renderer.info.render } : null, memoria: renderer ? { ...renderer.info.memory } : null,
        ambiente: ambiente?.info(), porta: porta?.info(), tela: tela?.info(), vitrine: vitrine?.info(),
        estacoes: estacoes.map((e, i) => ({ ...e.robo.info(), visivel: e.robo.raiz.visible, fade: e.fade,
          posicao: e.robo.raiz.position.toArray(), enquadramento: projetar(e.robo.pontos().cabeca), peito: projetar(e.robo.pontos().peito),
          capsulaPx: i === 2 ? 0.048 * palco.clientHeight / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.distanceTo(e.robo.pontos().peito)) : null })),
        renderer: renderizador };
    },
    avancar(n = 150) { if (descartado) return; for (let i = 0; i < n; i++) simular(1 / 60); desenhar(); },
    async esperarCargas() {
      await Promise.all(estacoes.filter((e) => e.promessa).map((e) => e.promessa));
      if (tela.pedido) await tela.carregar().catch(() => {});
      if (vitrine.pedido) await vitrine.carregar().catch(() => {});
    },
    // Posição da câmera em cada p da lista, sem desenhar (medida do caminho: distância do robô, passos entre amostras).
    trajeto(lista) {
      const guardado = p;
      const rematricula = estacoes[ESTACOES.length - 1].robo.pontos();
      const caminho = lista.map((valor) => { p = limitar(valor); posicionar();
        return [...camera.position.toArray(), ...olhar.toArray(), ...projetar(rematricula.cabeca), ...projetar(rematricula.peito)]; });
      p = guardado; posicionar();
      return caminho;
    },
    perderContexto() { renderer.forceContextLoss(); },
    medirGuarda(ms) { vigiar(ms); },
    objetos: () => ({ renderer, cena, camera, estacoes, ambiente, porta, tela, vitrine }),
  };
  function projetar(v) {
    mira.copy(v).project(camera);
    return [(mira.x + 1) * palco.clientWidth / 2, (1 - mira.y) * palco.clientHeight / 2, mira.z];
  }
  return { progresso, descartar, pronto };
}
