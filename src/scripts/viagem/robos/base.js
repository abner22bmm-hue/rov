import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { ANIMACOES, ESTACOES } from '../roteiro.js';

export { THREE };
export const AMBAR = 0xd9952b;
export const limitar = (t) => THREE.MathUtils.clamp(Number.isFinite(t) ? t : 0, 0, 1);
export function suave(a, b, t) {
  const x = limitar((t - a) / (b - a));
  return x * x * (3 - 2 * x);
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

/** Operações do IK aprovado: dois ossos, polo, orientação da palma, sem dedos artificiais. */
export function articulador(raiz) {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const d = new THREE.Vector3(), e = new THREE.Vector3(), f = new THREE.Vector3();
  const q = new THREE.Quaternion(), pai = new THREE.Quaternion(), mundo = new THREE.Quaternion();
  const m = new THREE.Matrix4(), n = new THREE.Matrix4();
  const y = new THREE.Vector3(), z = new THREE.Vector3(), x = new THREE.Vector3();
  const orientar = (osso, rotacao) => {
    osso.parent.getWorldQuaternion(pai).invert();
    osso.quaternion.copy(pai.multiply(rotacao));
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
  return {
    orientar,
    apontar,
    girar(osso, eixo, angulo) {
      osso.quaternion.multiply(q.setFromAxisAngle(eixo, angulo));
      osso.updateWorldMatrix(false, true);
    },
    dobrar(braco, antebraco, mao, alvo, polo) {
      braco.getWorldPosition(d);
      antebraco.getWorldPosition(e);
      mao.getWorldPosition(f);
      const l1 = d.distanceTo(e), l2 = e.distanceTo(f);
      y.subVectors(alvo, d);
      const distancia = THREE.MathUtils.clamp(y.length(), Math.abs(l1 - l2) + 0.00001, l1 + l2 - 0.00001);
      y.normalize();
      const projecao = (l1 * l1 - l2 * l2 + distancia * distancia) / (2 * distancia);
      z.copy(polo).addScaledVector(y, -polo.dot(y)).normalize();
      e.copy(d).addScaledVector(y, projecao).addScaledVector(z, Math.sqrt(Math.max(0, l1 * l1 - projecao * projecao)));
      f.copy(d).addScaledVector(y, distancia);
      apontar(braco, antebraco, e);
      apontar(antebraco, mao, f);
    },
    orientarMao(mao, dedosLocal, palmaLocal, dedos, palma) {
      y.copy(dedos).normalize();
      z.copy(palma).addScaledVector(y, -palma.dot(y)).normalize();
      x.crossVectors(y, z);
      m.makeBasis(y, z, x);
      x.crossVectors(dedosLocal, palmaLocal);
      n.makeBasis(dedosLocal, palmaLocal, x).transpose();
      q.setFromRotationMatrix(m.multiply(n));
      orientar(mao, q);
    },
    olhar(cabeca, pescoco, alvo, peso, limite = 0.65) {
      cabeca.getWorldPosition(a);
      cabeca.getWorldQuaternion(mundo);
      const frente = cabeca.getObjectByName('headfront');
      if (frente) frente.getWorldPosition(b).sub(a).normalize();
      else b.set(0, 0, 1).applyQuaternion(mundo);
      c.subVectors(alvo, a).normalize();
      q.setFromUnitVectors(b, c);
      const angulo = 2 * Math.acos(Math.min(1, Math.abs(q.w)));
      q.slerp(identidade, 1 - Math.min(1, limite / Math.max(angulo, 0.0001)) * peso * 0.35);
      pescoco.getWorldQuaternion(mundo).premultiply(q);
      orientar(pescoco, mundo);
      cabeca.getWorldPosition(a);
      cabeca.getWorldQuaternion(mundo);
      if (frente) frente.getWorldPosition(b).sub(a).normalize();
      else b.set(0, 0, 1).applyQuaternion(mundo);
      c.subVectors(alvo, a).normalize();
      q.setFromUnitVectors(b, c);
      const restante = 2 * Math.acos(Math.min(1, Math.abs(q.w)));
      q.slerp(identidade, 1 - Math.min(1, limite / Math.max(restante, 0.0001)) * peso * 0.65);
      cabeca.getWorldQuaternion(mundo).premultiply(q);
      orientar(cabeca, mundo);
    },
    local(v, destino) { return raiz.localToWorld(destino.copy(v)); },
  };
}
const identidade = new THREE.Quaternion();
const PESOS_FILTRO = [1, 8, 28, 56, 70, 56, 28, 8, 1];

const PERFIS = {
  // Só a subida de cada captura: telefone antes da gesticulação livre; relógio antes de baixar;
  // mão aberta antes de recolher. O IK mantém os acessórios nos destinos aprovados.
  atendimento: { fase: 0.7, ritmo: 0.89, faixa: [0.8, 2.55], piso: 0.012 },
  pagamento: { fase: 3.1, ritmo: 0.96, faixa: [0.5, 2.9], piso: 0.018 },
  agenda: { fase: 5.8, ritmo: 0.83, faixa: [0.18, 1.6], piso: 0.010 },
  rematricula: { fase: 7.4, ritmo: 0.92, faixa: null, piso: 0.014 },
};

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
  let reduzido = Boolean(opcoes.movimentoReduzido);
  let descartado = false, pronto = false, carregamento, modelo, contexto, gesto;
  let repouso = [], trilhasIdle = [], trilhasGesto = [], pes = [], materiais = [];
  let alvo = 0, t = 0, velocidade = 0, destaqueAlvo = 0, destaque = 0;
  let tempo = 0, duracaoIdle = 1, atencao = 1, hipsInicio = 0;
  const controle = new AbortController();
  let rejeitarCancelamento;
  const cancelamento = new Promise((_, rejeitar) => { rejeitarCancelamento = rejeitar; });
  cancelamento.catch(() => {});
  const pontos = { cabeca: new THREE.Vector3(), peito: new THREE.Vector3(), mao: new THREE.Vector3() };
  const v = new THREE.Vector3(), alvoPe = new THREE.Vector3();
  const q = new THREE.Quaternion(), qIdle = new THREE.Quaternion(), qGesto = new THREE.Quaternion();
  const poseIdle = [], poseGesto = [], referenciaIdle = [], inicioIdle = [];
  const poloE = new THREE.Vector3(0, 0, 1), poloMundo = new THREE.Vector3();

  async function ler(url) {
    const resposta = await fetch(url, { signal: controle.signal });
    if (!resposta.ok) throw new Error(`Falha ${resposta.status} ao carregar ${url}`);
    const dados = await resposta.arrayBuffer();
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.parseAsync(dados, url.slice(0, url.lastIndexOf('/') + 1));
    if (descartado || controle.signal.aborted) { liberar(gltf.scene); throw controle.signal.reason ?? erroDescarte(); }
    return gltf;
  }

  function prepararTrilhas(clipe) {
    return (clipe?.tracks ?? []).map((track) => {
      const separador = track.name.lastIndexOf('.');
      const nome = track.name.slice(0, separador);
      return { indice: repouso.findIndex((r) => r.osso.name === nome), propriedade: track.name.slice(separador + 1), interpolar: track.createInterpolant() };
    }).filter((track) => track.indice >= 0);
  }

  function amostrar(trilhas, instante, destino, janela = 0) {
    for (let i = 0; i < repouso.length; i++) destino[i].copy(repouso[i].quaternion);
    for (const track of trilhas) {
      const valor = track.interpolar.evaluate(instante);
      if (track.propriedade === 'quaternion') {
        const rotacao = destino[track.indice];
        if (!janela) rotacao.fromArray(valor).normalize();
        else {
          // Convolução simétrica no tempo do clipe: tira os trancos da captura sem memória/drift.
          const x = valor[0], y = valor[1], z = valor[2], w = valor[3];
          let sx = 0, sy = 0, sz = 0, sw = 0;
          for (let i = 0; i < PESOS_FILTRO.length; i++) {
            const v = track.interpolar.evaluate(instante + (i - 4) * janela);
            const peso = PESOS_FILTRO[i] * (x * v[0] + y * v[1] + z * v[2] + w * v[3] < 0 ? -1 : 1);
            sx += v[0] * peso; sy += v[1] * peso; sz += v[2] * peso; sw += v[3] * peso;
          }
          rotacao.set(sx, sy, sz, sw).normalize();
        }
      }
      if (track.propriedade === 'position' && repouso[track.indice].osso.name === 'Hips') {
        // O mocap está em cm. X/Z não transportam a estação; Y retém só a respiração.
        const r = repouso[track.indice];
        contexto.hipsY = (valor[1] - 97.32) * (r.posicao.y / 97.32) * 0.12;
      }
    }
  }

  function aplicar() {
    if (!contexto || !pronto || descartado) return;
    for (const r of repouso) { r.osso.position.copy(r.posicao); r.osso.quaternion.copy(r.quaternion); }
    const instante = (perfil.fase + tempo * perfil.ritmo) % duracaoIdle;
    amostrar(trilhasIdle, instante, poseIdle, 0.03);
    let yIdle = contexto.hipsY;
    // A captura não fecha na mesma pose: emenda o último meio segundo ao primeiro quadro.
    const emenda = suave(duracaoIdle - 0.6, duracaoIdle, instante);
    if (emenda > 0) {
      for (let i = 0; i < poseIdle.length; i++) poseIdle[i].slerp(inicioIdle[i], emenda);
      yIdle = THREE.MathUtils.lerp(yIdle, hipsInicio, emenda);
    }
    if (trilhasGesto.length) amostrar(trilhasGesto, THREE.MathUtils.lerp(perfil.faixa[0], perfil.faixa[1], suave(0, 1, t)), poseGesto, 0.09);
    const yGesto = trilhasGesto.length ? contexto.hipsY : yIdle;
    const peso = suave(0.02, 0.7, t);
    for (let i = 0; i < repouso.length; i++) {
      const r = repouso[i];
      const braco = /Arm|Hand|Shoulder/.test(r.osso.name);
      qIdle.slerpQuaternions(referenciaIdle[i], poseIdle[i], reduzido ? 0 : 0.16);
      if (!braco) qIdle.slerp(r.quaternion, 0.74);
      qGesto.copy(trilhasGesto.length ? poseGesto[i] : r.quaternion);
      if (r.osso.name === 'Head' || r.osso.name === 'neck') qGesto.copy(qIdle);
      // As pernas são resolvidas contra os apoios, o tronco conserva o gesto capturado.
      r.osso.quaternion.slerpQuaternions(qIdle, qGesto, trilhasGesto.length ? peso * 0.72 : 0);
    }
    contexto.b.Hips.position.y += (reduzido ? 0 : THREE.MathUtils.lerp(yIdle, yGesto, peso * 0.72)) - perfil.piso * 100;
    raiz.updateWorldMatrix(true, true);
    // O pulso da atenção dura 0,9 s, limitado a doze graus, e devolve o olhar à tarefa.
    const aceno = reduzido ? 0 : Math.sin(Math.PI * Math.min(1, atencao / 0.9)) * destaque;
    if (aceno > 0) {
      raiz.localToWorld(v.set(0, 1.65, 4));
      contexto.ik.olhar(contexto.b.Head, contexto.b.neck, v, aceno, Math.PI / 18);
      contexto.ik.girar(contexto.b.Spine, contexto.eixoY, aceno * 0.035);
    }
    gesto?.posar(t, contexto);
    // Ancoragem exata do tornozelo e orientação do pé: elimina os passos do clipe ouvir.
    for (const pe of pes) {
      raiz.localToWorld(alvoPe.copy(pe.posicao));
      poloMundo.copy(poloE).transformDirection(raiz.matrixWorld);
      contexto.ik.dobrar(pe.coxa, pe.perna, pe.osso, alvoPe, poloMundo);
      raiz.getWorldQuaternion(q).multiply(pe.quaternion);
      contexto.ik.orientar(pe.osso, q);
    }
    gesto?.atualizar?.(reduzido ? 0 : tempo, t);
    for (const material of materiais) material.emissiveIntensity = THREE.MathUtils.lerp(0.35, 2.4, destaque);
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
              o.frustumCulled = false;
              for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
                if (mat.emissiveMap && !materiais.includes(mat)) materiais.push(mat);
              }
            }
          });
          for (const nome of ['Hips', 'Head', 'neck', 'Spine', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot']) {
            if (!b[nome]) throw new Error(`Rig incompleto: ${nome}`);
          }
          repouso = capturarRepouso(Object.values(b));
          for (const r of repouso) { poseIdle.push(r.quaternion.clone()); poseGesto.push(r.quaternion.clone()); inicioIdle.push(r.quaternion.clone()); }
          raiz.updateWorldMatrix(true, true);
          pes = ['Left', 'Right'].map((lado) => ({
            osso: b[`${lado}Foot`], coxa: b[`${lado}UpLeg`], perna: b[`${lado}Leg`],
            posicao: raiz.worldToLocal(b[`${lado}Foot`].getWorldPosition(new THREE.Vector3())),
            quaternion: raiz.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(b[`${lado}Foot`].getWorldQuaternion(new THREE.Quaternion())),
          }));
          contexto = {
            b, raiz, modelo, repouso, renderer, qualidade, ik: articulador(raiz), hipsY: 0, escalaHips: b.Hips.position.y / 97.32,
            eixoX: new THREE.Vector3(1, 0, 0), eixoY: new THREE.Vector3(0, 1, 0), eixoZ: new THREE.Vector3(0, 0, 1),
          };
          animacoes = await ler(ANIMACOES);
          const idle = animacoes.animations.find((clip) => clip.name === estacao.base);
          const captura = animacoes.animations.find((clip) => clip.name === estacao.gesto);
          if (!idle || (estacao.gesto && !captura)) throw new Error('Captura de movimento ausente.');
          duracaoIdle = idle.duration;
          trilhasIdle = prepararTrilhas(idle);
          trilhasGesto = prepararTrilhas(captura);
          amostrar(trilhasIdle, 0, inicioIdle, 0.03);
          hipsInicio = contexto.hipsY;
          for (const r of repouso) referenciaIdle.push(r.quaternion.clone());
          amostrar(trilhasIdle, perfil.fase, referenciaIdle);
          liberar(animacoes.scene);
          gesto = preparar(contexto);
          pronto = true;
          modelo.traverse((o) => { if (o.isMesh) o.castShadow = true; });
          aplicar();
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
    posar(valor) { alvo = limitar(valor); if (reduzido) { t = alvo; velocidade = 0; aplicar(); } },
    destacar(valor) {
      const proximo = limitar(valor);
      if (proximo > destaqueAlvo + 0.15) atencao = 0;
      destaqueAlvo = proximo;
      if (reduzido) { destaque = destaqueAlvo; aplicar(); }
    },
    atualizar(dt) {
      if (!contexto || !pronto || descartado) return;
      const passo = Math.max(0, Number.isFinite(dt) ? dt : 0);
      if (!reduzido) {
        tempo += passo;
        atencao += passo;
        // Solução analítica da mola criticamente amortecida, constante de tempo de 0,18 s.
        const omega = 1 / 0.18, erro = t - alvo, auxiliar = velocidade + omega * erro;
        const decaimento = Math.exp(-omega * passo);
        t = alvo + (erro + auxiliar * passo) * decaimento;
        velocidade = (velocidade - omega * auxiliar * passo) * decaimento;
        destaque += (destaqueAlvo - destaque) * (1 - Math.exp(-passo / 0.18));
      } else { t = alvo; destaque = destaqueAlvo; velocidade = 0; }
      aplicar();
    },
    pontos() {
      if (contexto) {
        contexto.b.Head.getWorldPosition(pontos.cabeca);
        contexto.b.Spine.getWorldPosition(pontos.peito);
        contexto.b[id === 'pagamento' || id === 'rematricula' ? 'LeftHand' : 'RightHand'].getWorldPosition(pontos.mao);
      }
      return pontos;
    },
    info() {
      return {
        id, carregado: pronto && !descartado, descartado, t, alvo, velocidade, destaque,
        tempo, faseIdle: (perfil.fase + tempo * perfil.ritmo) % duracaoIdle,
        ritmoIdle: perfil.ritmo, duracaoIdle, faixaGesto: perfil.faixa,
        escalaHips: contexto?.escalaHips ?? null,
        correcaoY: perfil.piso, movimentoReduzido: reduzido,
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
      pes = [];
      poseIdle.length = poseGesto.length = referenciaIdle.length = inicioIdle.length = 0;
      materiais = [];
      repouso = [];
      trilhasIdle = [];
      trilhasGesto = [];
    },
  };
  return api;
}
