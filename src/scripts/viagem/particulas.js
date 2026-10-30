import * as THREE from 'three';
import { MUNDO, QUALIDADE } from './roteiro.js';

// Um único buffer, também nos aparelhos que começam no nível baixo.
export function criarParticulas() {
  const geometria = new THREE.BufferGeometry();
  const posicoes = new Float32Array(QUALIDADE.alto.particulas * 3);
  const sementes = new Float32Array(QUALIDADE.alto.particulas);
  let s = 1771;
  const aleatorio = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < sementes.length; i++) {
    posicoes[i * 3] = (aleatorio() - 0.5) * MUNDO.sala.largura;
    posicoes[i * 3 + 1] = 0.2 + aleatorio() * (MUNDO.sala.altura - 0.4);
    posicoes[i * 3 + 2] = -aleatorio() * MUNDO.sala.profundidade;
    sementes[i] = aleatorio();
  }
  geometria.setAttribute('position', new THREE.BufferAttribute(posicoes, 3));
  geometria.setAttribute('semente', new THREE.BufferAttribute(sementes, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { tempo: { value: 0 }, altura: { value: 900 }, brilho: { value: 1 } },
    vertexShader: `
      attribute float semente;
      uniform float tempo, altura;
      varying float distancia, variante;
      void main() {
        vec3 p = position;
        p.x += sin(tempo * .075 + semente * 90.) * .38;
        p.y += sin(tempo * .055 + semente * 60.) * .26;
        p.z += cos(tempo * .04 + semente * 40.) * .35;
        vec4 vista = modelViewMatrix * vec4(p, 1.);
        distancia = -vista.z;
        variante = semente;
        gl_PointSize = clamp(altura * (.018 + semente * .028) / max(distancia, .4), 1.2, 24.);
        gl_Position = projectionMatrix * vista;
      }`,
    fragmentShader: `
      uniform float brilho;
      varying float distancia, variante;
      void main() {
        float r = length(gl_PointCoord - .5) * 2.;
        float maciez = mix(5., 2.2, 1. - smoothstep(1., 7., distancia));
        float alfa = exp(-r * r * maciez) * (1. - smoothstep(.6, 1., r));
        alfa *= smoothstep(.5, 2., distancia) * exp(-distancia * .026);
        // Poeira pegando a luz quente da sala (o cinza neutro lia como céu estrelado nas paredes escuras).
        vec3 cor = variante > .91 ? vec3(.85, .46, .12) : vec3(.78, .64, .46);
        gl_FragColor = vec4(cor * brilho, alfa * (.28 + variante * .4));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const pontos = new THREE.Points(geometria, material);
  pontos.name = 'poeira-da-sala';
  pontos.frustumCulled = false;
  return {
    pontos,
    atualizar(tempo, brilho) { material.uniforms.tempo.value = tempo; material.uniforms.brilho.value = brilho; },
    definirQuantidade(n) { geometria.setDrawRange(0, n); },
    redimensionar(altura) { material.uniforms.altura.value = altura; },
    descartar() { pontos.removeFromParent(); geometria.dispose(); material.dispose(); },
  };
}
