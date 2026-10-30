import * as THREE from 'three';

/** Janela de 0,22 s, suporte finito: a rolagem parada chega exatamente ao alvo.
 * O histórico é integrado por tempo, não por quadros, inclusive a 30/120 Hz.
 */
export function filtrarProgresso(inicial = 0) {
  const janela = 0.22, historico = [{ tempo: 0, valor: inicial }];
  let tempo = 0;
  return (alvo, dt) => {
    tempo += dt;
    historico.push({ tempo, valor: alvo });
    const inicio = tempo - janela;
    while (historico.length > 2 && historico[1].tempo <= inicio) historico.shift();
    let integral = 0, anterior = inicio;
    for (let i = 0; i < historico.length; i++) {
      const fim = Math.min(tempo, historico[i + 1]?.tempo ?? tempo);
      if (fim > anterior) { integral += historico[i].valor * (fim - anterior); anterior = fim; }
    }
    return THREE.MathUtils.clamp(integral / janela, 0, 1);
  };
}

/** Mola no espaço tangente do quaternion, com velocidade e aceleração vetoriais limitadas.
 * Subpassos de 1/120 s dão a mesma dinâmica com quadros lentos. Sem relógio de animação:
 * a mola só converge para a pose que a rolagem pediu. Limites: 86°/s, 146°/s no avanço rápido,
 * e 660°/s² (11°/s por quadro a 60 Hz), também ao inverter a rolagem.
 */
export function amortecerOssos(repouso) {
  const estados = repouso.map(({ osso }) => ({ osso, atual: osso.quaternion.clone().normalize(), velocidade: new THREE.Vector3() }));
  const q = new THREE.Quaternion(), erro = new THREE.Vector3(), aceleracao = new THREE.Vector3();
  const passoQ = new THREE.Quaternion(), eixo = new THREE.Vector3();
  const aceleracaoMax = THREE.MathUtils.degToRad(660);
  let taxa = 0;
  const medidas = { cortesVelocidade: 0 };
  const avancar = (dt, rapidez) => {
    rapidez = Math.min(3, rapidez);
    taxa += (rapidez - taxa) * (1 - Math.exp(-dt / (rapidez > taxa ? 0.05 : 3.0)));
    const max = THREE.MathUtils.degToRad(86 + 60 * THREE.MathUtils.smoothstep(taxa, 0.9, 1.6));
    for (const e of estados) {
      const alvo = e.osso.quaternion;
      const aceleracaoOsso = e.osso.name === 'Hips' ? THREE.MathUtils.degToRad(180) : aceleracaoMax;
      const passos = Math.max(1, Math.ceil(dt * 120)), h = dt / passos;
      for (let i = 0; i < passos; i++) {
        q.copy(e.atual).invert().multiply(alvo).normalize();
        if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
        const seno = Math.hypot(q.x, q.y, q.z);
        const angulo = 2 * Math.atan2(seno, q.w);
        erro.set(q.x, q.y, q.z).multiplyScalar(seno > 1e-8 ? angulo / seno : 2);
        // Freia antes do alvo; a margem de frenagem impede oscilação quando a aceleração satura.
        const natural = Math.min(angulo * 22, Math.sqrt(angulo * aceleracaoOsso));
        if (natural > max) medidas.cortesVelocidade++;
        const velocidadeAlvo = Math.min(max, natural);
        erro.multiplyScalar(angulo > 1e-8 ? velocidadeAlvo / angulo : 0);
        aceleracao.copy(erro).sub(e.velocidade).clampLength(0, aceleracaoOsso * h);
        e.velocidade.add(aceleracao);
        const giro = e.velocidade.length() * h;
        if (giro > 1e-10) {
          eixo.copy(e.velocidade).normalize();
          e.atual.multiply(passoQ.setFromAxisAngle(eixo, giro)).normalize();
        }
        if (angulo < 1e-7 && e.velocidade.lengthSq() < 1e-10) { e.atual.copy(alvo).normalize(); e.velocidade.set(0, 0, 0); }
      }
      e.osso.quaternion.copy(e.atual);
    }
  };
  avancar.info = () => ({ ...medidas });
  return avancar;
}

/** A câmera entrega smoothstep(local(p)), com p amortecido por uma mola de 0,2 s.
 * Recupera a intenção da rolagem antes de aplicar a nossa suavização de articulações.
 * Inversa da equação da mola (posição + velocidade + aceleração), sem ler a câmera ou o relógio.
 * Assim duas suavizações em série não deixam o braço terminando muito depois da visita.
 */
export function anteciparProgresso() {
  let anterior = 0, velocidadeAnterior = 0;
  return (valor, dt) => {
    const x = 0.5 - Math.sin(Math.asin(1 - 2 * THREE.MathUtils.clamp(valor, 0, 1)) / 3);
    const velocidade = (x - anterior) / dt;
    const aceleracao = (velocidade - velocidadeAnterior) / dt;
    anterior = x; velocidadeAnterior = velocidade;
    const u = THREE.MathUtils.clamp(x + 0.4 * velocidade + 0.04 * aceleracao, 0, 1);
    return u * u * (3 - 2 * u);
  };
}
