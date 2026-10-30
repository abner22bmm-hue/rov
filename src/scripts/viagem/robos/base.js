import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { ANIMACOES, ESTACOES } from '../roteiro.js';
import { articularDedos } from './dedos.js';
import { filtrarProgresso, amortecerOssos, anteciparProgresso } from './movimento.js';

export { THREE };
export const AMBAR = 0xd9952b;
export const limitar = (t) => THREE.MathUtils.clamp(Number.isFinite(t) ? t : 0, 0, 1);
export function suave(a, b, t) {
  const x = limitar((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}
function suaveC2(a, b, t) {
  const x = limitar((t - a) / (b - a));
  return x * x * x * (10 + x * (-15 + 6 * x));
}

// Recursos podem aparecer em vários materiais e em várias chamadas de descarte.
const liberados = new WeakSet();
function soltar(recurso) {
  if (!recurso || liberados.has(recurso)) return;
  liberados.add(recurso);
  recurso.dispose?.();
}
export function liberar(objeto) {
  objeto.traverse((o) => {
    soltar(o.geometry);
    soltar(o.skeleton);
    const materiais = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of materiais) {
      if (!m || liberados.has(m)) continue;
      for (const t of Object.values(m)) {
        if (!t?.isTexture || liberados.has(t)) continue;
        const imagens = t.source?.data;
        for (const imagem of Array.isArray(imagens) ? imagens : [imagens]) {
          if (!imagem || typeof imagem.close !== 'function' || liberados.has(imagem)) continue;
          liberados.add(imagem);
          imagem.close();
        }
        soltar(t);
      }
      soltar(m);
    }
  });
}

export function capturarRepouso(ossos) {
  return ossos.map((osso) => ({ osso, posicao: osso.position.clone(), quaternion: osso.quaternion.clone() }));
}
export function misturarRepouso(repouso, alvo, t) {
  for (let i = 0; i < repouso.length; i++) {
    repouso[i].osso.quaternion.slerpQuaternions(repouso[i].quaternion, alvo[i], t);
  }
}

/** Acessório em metros, encaixe no espaço local do osso (centímetros nos GLB). */
export function encaixar(osso, objeto, posicao, quaternion) {
  const encaixe = new THREE.Group();
  osso.add(encaixe);
  if (posicao) encaixe.position.copy(posicao);
  if (quaternion) encaixe.quaternion.copy(quaternion);
  const escala = new THREE.Vector3();
  osso.getWorldScale(escala);
  encaixe.scale.set(1 / escala.x, 1 / escala.y, 1 / escala.z);
  encaixe.add(objeto);
  objeto.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return encaixe;
}

const identidade = new THREE.Quaternion();

/** IK de dois ossos, polo do cotovelo, orientação da palma e olhar. Os dedos têm rig próprio. */
export function articulador(raiz) {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const d = new THREE.Vector3(), e = new THREE.Vector3(), f = new THREE.Vector3();
  const g = new THREE.Vector3(), polo = new THREE.Vector3(), misto = new THREE.Vector3();
  const q = new THREE.Quaternion(), pai = new THREE.Quaternion(), mundo = new THREE.Quaternion(), qMao = new THREE.Quaternion();
  const m = new THREE.Matrix4(), n = new THREE.Matrix4();
  const y = new THREE.Vector3(), z = new THREE.Vector3(), x = new THREE.Vector3();
  const orientar = (osso, rotacao) => {
    osso.parent.getWorldQuaternion(pai).invert();
    osso.quaternion.copy(pai.multiply(rotacao)).normalize();
    osso.updateWorldMatrix(false, true);
  };
  const apontar = (osso, filho, alvo) => {
    osso.getWorldPosition(a);
    filho.getWorldPosition(b).sub(a).normalize();
    c.subVectors(alvo, a).normalize();
    q.setFromUnitVectors(b, c);
    osso.getWorldQuaternion(mundo).premultiply(q);
    orientar(osso, mundo);
  };
  const frente = (cabeca, destino) => {
    cabeca.getWorldPosition(a);
    const ponta = cabeca.getObjectByName('headfront');
    if (ponta) return ponta.getWorldPosition(destino).sub(a).normalize();
    return destino.set(0, 0, 1).applyQuaternion(cabeca.getWorldQuaternion(mundo));
  };
  // Gira o osso no próprio pivô para levar a frente da cabeça `angulo` radianos na direção do alvo.
  const virar = (osso, cabeca, alvo, angulo) => {
    frente(cabeca, b);
    c.subVectors(alvo, a).normalize();
    q.setFromUnitVectors(b, c);
    const total = 2 * Math.acos(Math.min(1, Math.abs(q.w)));
    if (total < 1e-5) return;
    q.slerp(identidade, 1 - Math.min(1, angulo / total));
    osso.getWorldQuaternion(mundo).premultiply(q);
    orientar(osso, mundo);
  };
  const montarMao = (dedosLocal, palmaLocal, dedos, palma, destino) => {
    y.copy(dedos).normalize();
    z.copy(palma).addScaledVector(y, -palma.dot(y)).normalize();
    x.crossVectors(y, z);
    m.makeBasis(y, z, x);
    x.crossVectors(dedosLocal, palmaLocal);
    n.makeBasis(dedosLocal, palmaLocal, x).transpose();
    return destino.setFromRotationMatrix(m.multiply(n));
  };
  const api = {
    orientar,
    apontar,
    girar(osso, eixo, angulo) {
      osso.quaternion.multiply(q.setFromAxisAngle(eixo, angulo));
      osso.updateWorldMatrix(false, true);
    },
    dobrar(braco, antebraco, mao, alvo, poloMundo, esticarMax = 0.975) {
      braco.getWorldPosition(d);
      antebraco.getWorldPosition(e);
      mao.getWorldPosition(f);
      const l1 = d.distanceTo(e), l2 = e.distanceTo(f), total = l1 + l2;
      y.subVectors(alvo, d);
      const min = Math.abs(l1 - l2) + 0.002;
      let distancia = Math.max(min, y.length());
      if (esticarMax < 0.999) {
        const linear = total * 0.88, margem = total * Math.max(0.02, esticarMax - 0.88);
        if (distancia > linear) {
          const excesso = distancia - linear;
          distancia = linear + margem * (excesso / (excesso + margem));
        }
      } else {
        distancia = Math.min(distancia, total - 0.00001);
      }
      y.normalize();
      const projecao = (l1 * l1 - l2 * l2 + distancia * distancia) / (2 * distancia);
      z.copy(poloMundo).addScaledVector(y, -poloMundo.dot(y)).normalize();
      e.copy(d).addScaledVector(y, projecao).addScaledVector(z, Math.sqrt(Math.max(0, l1 * l1 - projecao * projecao)));
      f.copy(d).addScaledVector(y, distancia);
      apontar(braco, antebraco, e);
      apontar(antebraco, mao, f);
    },
    /**
     * Correção de alcance sobre a captura: a mão sai do caminho capturado e converge para o alvo
     * conforme `peso`; o cotovelo conserva o plano da captura, misturado ao polo desejado por `pesoPolo`.
     */
    alcancar(braco, antebraco, mao, alvo, qAlvo, peso, poloDesejado, pesoPolo = 0) {
      if (peso <= 0) return;
      braco.getWorldPosition(d);
      antebraco.getWorldPosition(g);
      mao.getWorldPosition(f);
      mao.getWorldQuaternion(qMao);
      y.subVectors(f, d).normalize();
      polo.subVectors(g, d);
      polo.addScaledVector(y, -polo.dot(y)).normalize();
      if (poloDesejado && pesoPolo > 0) polo.lerp(poloDesejado, pesoPolo).normalize();
      misto.lerpVectors(f, alvo, peso);
      api.dobrar(braco, antebraco, mao, misto, polo);
      if (qAlvo) { qMao.slerp(qAlvo, peso); orientar(mao, qMao); }
    },
    orientarMao(mao, dedosLocal, palmaLocal, dedos, palma) {
      orientar(mao, montarMao(dedosLocal, palmaLocal, dedos, palma, q));
    },
    /** Quaternion de mundo que a mão teria com estes dedos e esta palma (sem aplicar). */
    maoComo: montarMao,
    /** Olhar aditivo: o pescoço leva 40% e a cabeça completa; no máximo `limite` radianos vezes `peso`. */
    olhar(cabeca, pescoco, alvo, peso, limite = 0.65) {
      if (peso <= 0) return 0;
      frente(cabeca, b);
      c.subVectors(alvo, a).normalize();
      const angulo = Math.min(Math.acos(THREE.MathUtils.clamp(b.dot(c), -1, 1)), limite) * peso;
      virar(pescoco, cabeca, alvo, angulo * 0.4);
      virar(cabeca, cabeca, alvo, angulo * 0.6);
      return angulo;
    },
    local(v, destino) { return raiz.localToWorld(destino.copy(v)); },
  };
  return api;
}

const PESOS_FILTRO = [1, 8, 28, 56, 70, 56, 28, 8, 1];
const SOMA_FILTRO = 256;

/**
 * Perfis por estação. `faixa`: trecho do clipe de gesto percorrido por t (segundos do clipe):
 * - telefone [0,65 s, 2,05 s]: subida limpa da mão na cintura até o aparelho junto ao capacete,
 *   com inclinação natural do tronco e braço esquerdo solto.
 * - relogio [0,55 s, 2,50 s]: clipe nativo do braço esquerdo; da preparação até o antebraço erguido
 *   diante do peito com inclinação do tronco e da cabeça.
 * - mao-aberta [0,15 s, 1,55 s]: do repouso até a palma direita aberta estendida à frente.
 * `fase`/`ritmo`: início e percurso do `ouvir` por progresso (nunca em sincronia). `alturaHips`: correção vertical
 * do Hips em metros, para manter os pés plantados sem afundar no chão.
 */
const PERFIS = {
  atendimento: { fase: 0.7, ritmo: 0.89, faixa: [0.65, 2.05], espelhar: false, lado: 'Right', alturaHips: -0.012 },
  pagamento: { fase: 3.1, ritmo: 0.96, faixa: [0.55, 2.50], espelhar: false, lado: 'Left', alturaHips: -0.018 },
  agenda: { fase: 5.8, ritmo: 0.83, faixa: [0.15, 1.55], espelhar: false, lado: 'Right', alturaHips: -0.010 },
  rematricula: { fase: 7.4, ritmo: 0.92, faixa: null, espelhar: false, lado: 'Left', alturaHips: -0.014 },
};
// Peso do clipe `ouvir` no corpo (tronco, cabeça, quadril e braços livres) e amortecimento de Hips X/Z.
const PESO_IDLE = 0.68;
const PESO_HIPS_XZ = 0.32;
const EMENDA_IDLE = 1.2;
// Atenção percorrida pela rolagem; tronco e cabeça juntos ficam abaixo de 12 graus.
const ATENCAO = { troncoGraus: 4, cabecaGraus: 7.5 };

const erroDescarte = () => Object.assign(new Error('Estação descartada.'), { name: 'CenaDescartada' });

/** Um renderizador pertence à viagem. Esta base possui somente a subárvore da estação. */
export function criarEstacao(id, cena, opcoes, preparar) {
  const estacao = ESTACOES.find((item) => item.id === id);
  const perfil = PERFIS[id];
  const raiz = new THREE.Group();
  raiz.name = `estacao-${id}`;
  raiz.visible = false;
  cena.add(raiz);
  const { renderer, qualidade } = opcoes;
  const reduzido = Boolean(opcoes.movimentoReduzido);
  // ponytail: `semIdle` existe só para as medidas do laboratório (overshoot e antecipação sem o idle por cima).
  const semIdle = Boolean(opcoes.semIdle);
  let descartado = false, pronto = false, carregamento, modelo, contexto, gesto;
  let dedos, amortecer;
  const punhos = [];
  const hipsSuave = new THREE.Vector3();
  const filtrar = filtrarProgresso();
  const antecipar = anteciparProgresso();
  let alvoAnterior = 0, rapidez = 0;
  let repouso = [], trilhasIdle = [], trilhasGesto = [], pes = [], materiais = [], ladoGesto = [], cabecaPescoco = [];
  let alvo = 0, t = 0, velocidade = 0, destaqueAlvo = 0, destaque = 0;
  let tempo = 0, duracaoIdle = 1, cicloIdle = 1;
  const controle = new AbortController();
  let rejeitarCancelamento;
  const cancelamento = new Promise((_, rejeitar) => { rejeitarCancelamento = rejeitar; });
  cancelamento.catch(() => {});
  const pontos = { cabeca: new THREE.Vector3(), peito: new THREE.Vector3(), mao: new THREE.Vector3() };
  const v = new THREE.Vector3(), alvoPe = new THREE.Vector3(), camera = new THREE.Vector3();
  const q = new THREE.Quaternion(), qDelta = new THREE.Quaternion(), qSemAtencao = new THREE.Quaternion(), qComAtencao = new THREE.Quaternion();
  const poseIdle = [], poseEmenda = [], poseGesto = [], referenciaIdle = [], referenciaGesto = [];
  const hipsIdle = new THREE.Vector3(), hipsEmenda = new THREE.Vector3(), hipsGesto = new THREE.Vector3();
  const hipsRefGesto = new THREE.Vector3(), hipsMedio = new THREE.Vector3(), hipsReferencia = new THREE.Vector3();
  const poloJoelho = new THREE.Vector3(0, 0, 1), poloMundo = new THREE.Vector3();
  const peitoRepouso = new THREE.Matrix4(), peitoAgora = new THREE.Matrix4(), peitoDelta = new THREE.Matrix4(), inversaRaiz = new THREE.Matrix4();
  const estado = { atencaoGraus: 0 };

  async function ler(url) {
    const resposta = await fetch(url, { signal: controle.signal });
    if (!resposta.ok) throw new Error(`Falha ${resposta.status} ao carregar ${url}`);
    const dados = await resposta.arrayBuffer();
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.parseAsync(dados, url.slice(0, url.lastIndexOf('/') + 1));
    if (descartado || controle.signal.aborted) { liberar(gltf.scene); throw controle.signal.reason ?? erroDescarte(); }
    return gltf;
  }

  function prepararTrilhas(clipe, espelhar = false) {
    return (clipe?.tracks ?? []).map((track) => {
      const separador = track.name.lastIndexOf('.');
      let nome = track.name.slice(0, separador);
      if (espelhar) nome = nome.startsWith('Left') ? `Right${nome.slice(4)}` : nome.startsWith('Right') ? `Left${nome.slice(5)}` : nome;
      return { indice: repouso.findIndex((r) => r.osso.name === nome), propriedade: track.name.slice(separador + 1), interpolar: track.createInterpolant(), espelhar };
    }).filter((track) => track.indice >= 0);
  }

  // Convolução binomial simétrica no tempo do clipe: tira o tremor da captura sem memória (sem drift).
  function amostrar(trilhas, instante, destino, hips, janela) {
    for (let i = 0; i < repouso.length; i++) destino[i].copy(repouso[i].quaternion);
    hips.set(0, 97.32, 0);
    for (const track of trilhas) {
      const centro = track.interpolar.evaluate(instante);
      const x0 = centro[0], y0 = centro[1], z0 = centro[2], w0 = centro[3];
      const quaternion = track.propriedade === 'quaternion';
      let sx = 0, sy = 0, sz = 0, sw = 0;
      for (let i = 0; i < PESOS_FILTRO.length; i++) {
        const valor = track.interpolar.evaluate(instante + (i - 4) * janela);
        const sinal = quaternion && x0 * valor[0] + y0 * valor[1] + z0 * valor[2] + w0 * valor[3] < 0 ? -1 : 1;
        const peso = PESOS_FILTRO[i] * sinal;
        sx += valor[0] * peso; sy += valor[1] * peso; sz += valor[2] * peso;
        if (quaternion) sw += valor[3] * peso;
      }
      if (quaternion) destino[track.indice].set(sx, track.espelhar ? -sy : sy, track.espelhar ? -sz : sz, sw).normalize();
      else if (track.propriedade === 'position' && repouso[track.indice].osso.name === 'Hips') {
        hips.set((track.espelhar ? -sx : sx) / SOMA_FILTRO, sy / SOMA_FILTRO, sz / SOMA_FILTRO);
      }
    }
  }

  // Amostra o `ouvir` com emenda C1 entre o fim [D - EMENDA, D] e o início [0, EMENDA]: sem salto na virada do laço.
  function amostrarIdle(tempoCiclo, destino, hips) {
    const u = ((tempoCiclo % cicloIdle) + cicloIdle) % cicloIdle;
    const instante = EMENDA_IDLE + u;
    amostrar(trilhasIdle, instante, destino, hips, 1 / 30);
    const inicioEmenda = cicloIdle - EMENDA_IDLE;
    if (u > inicioEmenda) {
      const w = suave(inicioEmenda, cicloIdle, u);
      amostrar(trilhasIdle, u - inicioEmenda, poseEmenda, hipsEmenda, 1 / 30);
      for (let i = 0; i < destino.length; i++) destino[i].slerp(poseEmenda[i], w);
      hips.lerp(hipsEmenda, w);
    }
    for (let i = 0; i < destino.length; i++) destino[i].slerp(repouso[i].quaternion, 1 - PESO_IDLE);
  }

  // Ponto no espaço da raiz (pose de referência) que acompanha o peito do idle e do gesto conforme `peso`.
  function ancorar(local, destino, peso = 1) {
    destino.copy(local);
    if (peso > 0) destino.lerp(v.copy(local).applyMatrix4(peitoDelta), peso);
    return raiz.localToWorld(destino);
  }

  // Estabiliza pescoço e cabeça na pose de referência limpa conforme o olhar da estação assume o foco.
  function focarCabeca(peso) {
    const w = limitar(peso);
    if (w <= 0) return;
    for (const idx of cabecaPescoco) repouso[idx].osso.quaternion.slerp(repouso[idx].quaternion, w);
    raiz.updateWorldMatrix(true, true);
  }

  function plantarPes() {
    raiz.updateWorldMatrix(true, true);
    for (const pe of pes) {
      raiz.localToWorld(alvoPe.copy(pe.posicao));
      poloMundo.copy(poloJoelho).transformDirection(raiz.matrixWorld);
      contexto.ik.dobrar(pe.coxa, pe.perna, pe.osso, alvoPe, poloMundo, 0.9999);
      raiz.getWorldQuaternion(q).multiply(pe.quaternion);
      contexto.ik.orientar(pe.osso, q);
    }
  }

  function aplicar() {
    if (!contexto || !pronto || descartado) return;
    const { b, ik } = contexto;
    for (const r of repouso) { r.osso.position.copy(r.posicao); r.osso.quaternion.copy(r.quaternion); }
    const vivo = !reduzido && !semIdle;
    // 1. Idle: `ouvir` com peso real; no movimento reduzido (ou sem idle) fica a pose fixa da fase inicial.
    const instante = (perfil.fase + t * perfil.ritmo * 0.55) % cicloIdle;
    if (vivo) {
      amostrarIdle(instante, poseIdle, hipsIdle);
    } else {
      for (let i = 0; i < poseIdle.length; i++) poseIdle[i].copy(referenciaIdle[i]);
      hipsIdle.copy(hipsReferencia);
    }
    // 2. Gesto capturado percorrido por t com suavização ease-in-out: braço do gesto em cross-fade C2;
    //    tronco, quadril e o braço livre recebem o gesto como camada aditiva sobre o idle.
    const sGesto = suave(0.02, 0.94, t);
    const pesoBraco = trilhasGesto.length ? suaveC2(0, 1, t) * 0.35 : 0;
    const pesoTronco = trilhasGesto.length ? sGesto * 0.30 : 0;
    if (pesoTronco > 0 || pesoBraco > 0) {
      amostrar(trilhasGesto, THREE.MathUtils.lerp(perfil.faixa[0], perfil.faixa[1], sGesto), poseGesto, hipsGesto, 0.06);
    }
    for (let i = 0; i < repouso.length; i++) {
      const osso = repouso[i].osso;
      osso.quaternion.copy(poseIdle[i]);
      if (pesoTronco <= 0 && pesoBraco <= 0) continue;
      if (ladoGesto[i]) {
        osso.quaternion.slerp(poseGesto[i], pesoBraco);
      } else {
        const w = cabecaPescoco.includes(i) ? pesoTronco * 0.25 : pesoTronco;
        qDelta.copy(referenciaGesto[i]).invert().multiply(poseGesto[i]);
        osso.quaternion.multiply(q.identity().slerp(qDelta, w));
      }
    }
    b.Hips.quaternion.slerp(repouso[contexto.iHips].quaternion, 0.35);
    const escala = contexto.escalaHips, xz = vivo ? escala * PESO_HIPS_XZ : 0, base = repouso[contexto.iHips].posicao;
    b.Hips.position.set(
      base.x + (hipsIdle.x - hipsMedio.x) * xz,
      base.y + (hipsIdle.y - 97.32) * escala * PESO_IDLE + (perfil.alturaHips - 0.015) / contexto.unidade + (hipsGesto.y - hipsRefGesto.y) * escala * pesoTronco,
      base.z + (hipsIdle.z - hipsMedio.z) * xz,
    );
    // Contraposto pequeno: apoio à direita/esquerda, cintura e peito em contrapeso.
    // Tudo depende de t; a expansão do peito não usa tempo de parede.
    const apoio = perfil.lado === 'Right' ? 1 : -1;
    const peso = suave(0, 1, t), respiracao = Math.sin(Math.PI * peso);
    ik.girar(b.Hips, contexto.eixoZ, apoio * (0.022 + peso * 0.012));
    ik.girar(b.Spine, contexto.eixoZ, -apoio * (0.030 + peso * 0.012));
    ik.girar(b.Spine02, contexto.eixoZ, apoio * 0.012);
    ik.girar(b.Spine, contexto.eixoX, -respiracao * 0.009);
    ik.girar(b.Spine02, contexto.eixoX, respiracao * 0.014);
    // O ombro inicia o arco antes de cotovelo, punho e falanges.
    ik.girar(b[`${perfil.lado}Shoulder`], contexto.eixoX, -suave(0, 0.88, t) * 0.035);
    raiz.updateWorldMatrix(true, true);
    // Quadro do peito (Spine02) relativo à pose de referência: base dos alvos que acompanham o corpo.
    inversaRaiz.copy(raiz.matrixWorld).invert();
    peitoAgora.multiplyMatrices(inversaRaiz, b.Spine02.matrixWorld);
    peitoDelta.multiplyMatrices(peitoAgora, peitoRepouso);
    // Contato ao terminar a tarefa: a cabeça volta ao visitante em um arco discreto.
    const envelope = suave(0.68, 1, t);
    // Ponto do visitante no corredor central (+z): funciona tanto na viagem (raiz em estacao.posicao) quanto no lab (raiz na origem).
    raiz.getWorldPosition(camera);
    const corredorX = Math.abs(camera.x) > 0.05 ? 0 : -estacao.posicao[0];
    camera.set(corredorX, camera.y + 1.62, camera.z + 3.2);
    // 4. Gesto da estação: correção de alcance, olhar que antecipa a mão e acessórios.
    gesto?.posar(t);
    estado.atencaoGraus = 0;
    if (envelope > 0) {
      b.Head.getWorldQuaternion(qSemAtencao);
      raiz.worldToLocal(v.copy(camera));
      const guinada = THREE.MathUtils.clamp(Math.atan2(v.x, v.z), -1, 1);
      const limiteTronco = THREE.MathUtils.degToRad(ATENCAO.troncoGraus);
      b.Spine02.getWorldQuaternion(q).premultiply(qDelta.setFromAxisAngle(contexto.eixoY, THREE.MathUtils.clamp(guinada, -limiteTronco, limiteTronco) * envelope));
      ik.orientar(b.Spine02, q);
      ik.olhar(b.Head, b.neck, camera, envelope, THREE.MathUtils.degToRad(ATENCAO.cabecaGraus));
      b.Head.getWorldQuaternion(qComAtencao);
      estado.atencaoGraus = 2 * Math.acos(Math.min(1, Math.abs(qSemAtencao.dot(qComAtencao))));
      // Se a estação ancora acessório na cabeça (atendimento), reacomoda o braço sem alterar a cabeça.
      gesto?.acompanharCabeca?.(t);
    }
    // Braço livre com cotovelo dobrado e punho solto, acompanhando o peso do tronco.
    if (id !== 'rematricula') {
      const lado = perfil.lado === 'Right' ? 'Left' : 'Right';
      const sinal = lado === 'Left' ? 1 : -1;
      b[`${lado}Arm`].getWorldPosition(alvoPe);
      v.set(sinal * 0.035, -0.49, 0.12 + respiracao * 0.012);
      const alcance = v.length();
      alvoPe.add(v.transformDirection(raiz.matrixWorld).multiplyScalar(alcance));
      poloMundo.set(sinal * 0.55, -0.75, -0.3).transformDirection(raiz.matrixWorld);
      ik.dobrar(b[`${lado}Arm`], b[`${lado}ForeArm`], b[`${lado}Hand`], alvoPe, poloMundo);
      v.set(sinal * 0.10, -1, 0.06).transformDirection(raiz.matrixWorld);
      camera.set(-sinal, 0, 0.18).transformDirection(raiz.matrixWorld);
      ik.orientarMao(b[`${lado}Hand`], contexto.dedosLivre, contexto.palmaLivre, v, camera);
    }
    plantarPes();
    gesto?.atualizar?.(vivo ? t * 2 : 0, t);
    for (const { osso, final, peso } of punhos) osso.quaternion.slerp(final, (1 - suave(0.08, 0.82, t)) * peso);
    dedos?.posar(t);
    // Intensidade e tom emissivo ajustados para o visor seguir lendo #D9952B depois do ACES.
    for (const material of materiais) material.emissiveIntensity = THREE.MathUtils.lerp(0.28, 0.92, destaque);
    raiz.updateWorldMatrix(true, true);
  }

  const api = {
    id, raiz,
    carregar() {
      if (descartado) return Promise.reject(erroDescarte());
      if (carregamento) return carregamento;
      const trabalho = (async () => {
        let animacoes;
        const prazoCarga = setTimeout(() => {
          const erro = new Error('Tempo esgotado ao carregar a estação 3D.');
          controle.abort(erro); rejeitarCancelamento(erro);
        }, 15000);
        try {
          const gltf = await ler(estacao.glb);
          modelo = gltf.scene;
          raiz.add(modelo);
          modelo.updateWorldMatrix(true, true);
          const caixa = new THREE.Box3().setFromObject(modelo);
          modelo.position.y -= caixa.min.y;
          const b = {};
          modelo.traverse((o) => {
            if (o.isBone) b[o.name] = o;
            if (o.isMesh) {
              o.castShadow = true;
              // Sombra própria do holofote de cima: o capacete escurece o pescoço e o alto do peito.
              o.receiveShadow = true;
              o.frustumCulled = false;
              // Acabamento acetinado: rugosidade média e uniforme, dielétrico. Os realces largos e macios vêm do
              // estúdio e do holofote (holofote.js), nunca de pontos polidos. [rugosidade, ganho do albedo preto]
              const [rugosidade, realce] = { atendimento: [0.5, 0.9], pagamento: [0.5, 1.8], agenda: [0.55, 1], rematricula: [0.5, 1] }[id] ?? [0.5, 1];
              for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
                mat.roughness = rugosidade;
                // O mapa ORM tem áreas quase polidas (viravam pontos brancos): sai a rugosidade da textura.
                // Mantém a textura na metalnessMap, que também conserva seu descarte único.
                if (mat.roughnessMap === mat.metalnessMap) mat.roughnessMap = null;
                mat.metalness = Math.min(mat.metalness ?? 0, 0.05);
                // Preto em grafite profundo (o albedo das texturas pretas varia de 0,01 a 0,03): lê como preto e
                // ainda mostra a forma sob a luz.
                if (id === 'agenda') mat.color.setHex(0xf6f1e7);
                else mat.color.multiplyScalar(realce);
                if ('specularIntensity' in mat) mat.specularIntensity = 1;
                if ('clearcoat' in mat) mat.clearcoat = 0;
                if (id === 'rematricula') {
                  // A tinta branca deste GLB tem albedo muito alto sob a luz direta da sala.
                  // Comprime apenas as tintas claras no espaço linear; preto e emissão âmbar
                  // conservam seu contraste, sem alterar as texturas nem limitar a luz da sala.
                  const compilar = mat.onBeforeCompile, chavePrograma = mat.customProgramCacheKey;
                  mat.customProgramCacheKey = function () { return chavePrograma.call(this) + '|rov-tinta-fosca'; };
                  mat.onBeforeCompile = function (shader, renderizador) {
                    compilar.call(this, shader, renderizador);
                    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
                      #include <map_fragment>
                      float tintaClara = smoothstep(0.35, 0.8, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)));
                      diffuseColor.rgb *= mix(1.0, 0.42, tintaClara);
                    `);
                  };
                }
                if (mat.emissiveMap && !materiais.includes(mat)) {
                  mat.emissive.setHex(AMBAR);
                  materiais.push(mat);
                }
              }
            }
          });
          for (const nome of ['Hips', 'Spine02', 'Head', 'neck', 'Spine', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot']) {
            if (!b[nome]) throw new Error(`Rig incompleto: ${nome}`);
          }
          dedos = articularDedos(modelo, b, id);
          repouso = capturarRepouso(Object.values(b));
          const padraoLado = new RegExp(`^${perfil.lado}(Shoulder|Arm|ForeArm|Hand)$`);
          ladoGesto = repouso.map((r) => perfil.faixa !== null && padraoLado.test(r.osso.name));
          cabecaPescoco = repouso.map((r, i) => (r.osso === b.Head || r.osso === b.neck ? i : -1)).filter((i) => i >= 0);
          for (const r of repouso) {
            poseIdle.push(r.quaternion.clone()); poseEmenda.push(r.quaternion.clone()); poseGesto.push(r.quaternion.clone());
            referenciaIdle.push(r.quaternion.clone()); referenciaGesto.push(r.quaternion.clone());
          }
          raiz.updateWorldMatrix(true, true);
          pes = ['Left', 'Right'].map((lado) => ({
            osso: b[`${lado}Foot`], coxa: b[`${lado}UpLeg`], perna: b[`${lado}Leg`],
            posicao: raiz.worldToLocal(b[`${lado}Foot`].getWorldPosition(new THREE.Vector3())),
            quaternion: raiz.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(b[`${lado}Foot`].getWorldQuaternion(new THREE.Quaternion())),
          }));
          contexto = {
            b, raiz, modelo, repouso, renderer, qualidade, ik: articulador(raiz), ancorar, focarCabeca,
            unidade: b.Hips.parent.getWorldScale(new THREE.Vector3()).y,
            iHips: repouso.findIndex((r) => r.osso === b.Hips), escalaHips: b.Hips.position.y / 97.32,
            dedosLivre: new THREE.Vector3(0, 1, 0),
            palmaLivre: id === 'agenda' ? new THREE.Vector3(0.9, 0, -0.44).normalize()
              : id === 'pagamento' ? new THREE.Vector3(0.6, 0, 0.8).normalize() : new THREE.Vector3(0.56, 0, 0.83).normalize(),
            eixoX: new THREE.Vector3(1, 0, 0), eixoY: new THREE.Vector3(0, 1, 0), eixoZ: new THREE.Vector3(0, 0, 1),
          };
          animacoes = await ler(ANIMACOES);
          const idle = animacoes.animations.find((clip) => clip.name === estacao.base);
          const captura = animacoes.animations.find((clip) => clip.name === estacao.gesto);
          if (!idle || (estacao.gesto && !captura)) throw new Error('Captura de movimento ausente.');
          duracaoIdle = idle.duration;
          cicloIdle = Math.max(1, duracaoIdle - EMENDA_IDLE);
          trilhasIdle = prepararTrilhas(idle);
          trilhasGesto = prepararTrilhas(captura, perfil.espelhar);
          // Média do Hips no laço inteiro: X/Z oscilam em torno do centro, não do primeiro quadro.
          for (let i = 0; i < 48; i++) { amostrarIdle((i / 48) * cicloIdle, poseIdle, v); hipsMedio.add(v); }
          hipsMedio.multiplyScalar(1 / 48);
          amostrarIdle(perfil.fase, referenciaIdle, hipsReferencia);
          if (trilhasGesto.length) amostrar(trilhasGesto, perfil.faixa[0], referenciaGesto, hipsRefGesto, 0.06);
          liberar(animacoes.scene);
          // Peito na pose de referência do idle: origem dos alvos que acompanham o corpo.
          for (let i = 0; i < repouso.length; i++) repouso[i].osso.quaternion.copy(referenciaIdle[i]);
          raiz.updateWorldMatrix(true, true);
          peitoRepouso.copy(raiz.matrixWorld).invert().multiply(b.Spine02.matrixWorld).invert();
          // Restaura a pose de ligação (bind) antes de preparar os acessórios e eixos locais de cada robô.
          for (const r of repouso) { r.osso.position.copy(r.posicao); r.osso.quaternion.copy(r.quaternion); }
          raiz.updateWorldMatrix(true, true);
          gesto = preparar(contexto);
          pronto = true;
          // Calibra o punho no espaço do antebraço. Começar próximo desta orientação evita
          // que a subida do cotovelo imponha uma torção local de mais de 120 graus.
          t = 1; aplicar();
          if (id === 'atendimento' || id === 'rematricula') punhos.push({ osso: b.RightHand, final: b.RightHand.quaternion.clone(), peso: id === 'atendimento' ? 0.70 : 0.55 });
          t = reduzido ? 1 : 0;
          aplicar();
          amortecer = amortecerOssos(repouso);
          hipsSuave.copy(b.Hips.position);
          if (descartado) throw erroDescarte();
          // A integração torna a estação visível somente depois de posicionar a raiz.
          return api;
        } catch (erro) {
          if (animacoes) liberar(animacoes.scene);
          gesto?.descartar?.();
          liberar(raiz);
          raiz.clear();
          pronto = false;
          contexto = null;
          modelo = null;
          gesto = null;
          materiais = [];
          throw erro;
        } finally { clearTimeout(prazoCarga); }
      })();
      carregamento = Promise.race([trabalho, cancelamento]);
      return carregamento;
    },
    posar(valor) { alvo = limitar(valor); },
    destacar(valor) {
      destaqueAlvo = limitar(valor);
      if (reduzido) { destaque = destaqueAlvo; aplicar(); }
    },
    atualizar(dt) {
      if (!contexto || !pronto || descartado) return;
      const passo = Math.min(1, Math.max(0, Number.isFinite(dt) ? dt : 0));
      if (!passo) return;
      if (!reduzido) {
        const intencao = opcoes.progressoDireto ? alvo : antecipar(alvo, passo);
        rapidez = Math.abs(alvo - alvoAnterior) / passo;
        alvoAnterior = alvo;
        const anterior = t;
        t = filtrar(intencao, passo);
        velocidade = (t - anterior) / passo;
        tempo = t * 2;
        destaque += (destaqueAlvo - destaque) * (1 - Math.exp(-passo / 0.22));
      } else { t = 1; destaque = destaqueAlvo; velocidade = 0; }
      aplicar();
      if (!reduzido) {
        hipsSuave.lerp(contexto.b.Hips.position, 1 - Math.exp(-passo / 0.12));
        contexto.b.Hips.position.copy(hipsSuave);
        amortecer?.(passo, rapidez);
        plantarPes();
      }
      raiz.updateWorldMatrix(true, true);
    },
    pontos() {
      if (contexto) {
        contexto.b.Head.getWorldPosition(pontos.cabeca);
        contexto.b.Spine02.getWorldPosition(pontos.peito);
        contexto.b[`${perfil.lado}Hand`].getWorldPosition(pontos.mao);
      }
      return pontos;
    },
    info() {
      return {
        amortecimento: amortecer?.info(), dedos: dedos?.info, id, carregado: pronto && !descartado, descartado, t, alvo, velocidade, destaque,
        tempo, faseIdle: (perfil.fase + t * perfil.ritmo * 0.55) % cicloIdle,
        ritmoIdle: perfil.ritmo, duracaoIdle: cicloIdle, faixaGesto: perfil.faixa, espelhado: perfil.espelhar,
        ladoGesto: perfil.lado, escalaHips: contexto?.escalaHips ?? null,
        alturaHips: perfil.alturaHips, movimentoReduzido: reduzido, semIdle,
        atencao: { progresso: t, graus: THREE.MathUtils.radToDeg(estado.atencaoGraus) },
        gesto: gesto?.info?.() ?? null,
      };
    },
    descartar() {
      if (descartado) return;
      descartado = true; pronto = false;
      controle.abort();
      rejeitarCancelamento(erroDescarte());
      gesto?.descartar?.();
      liberar(raiz);
      raiz.clear();
      raiz.removeFromParent();
      contexto = null;
      modelo = null;
      gesto = null;
      dedos = amortecer = null;
      punhos.length = 0;
      pes = [];
      poseIdle.length = poseEmenda.length = poseGesto.length = referenciaIdle.length = referenciaGesto.length = 0;
      materiais = [];
      repouso = [];
      trilhasIdle = [];
      trilhasGesto = [];
    },
  };
  return api;
}
