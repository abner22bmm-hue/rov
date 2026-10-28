import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function criarPos({ renderer, cena, camera }) {
  const composer = new EffectComposer(renderer);
  const render = new RenderPass(cena, camera);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.34, 0.48, 1.15);
  const filme = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, tempo: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float tempo;
      varying vec2 vUv;
      void main() {
        vec4 cor = texture2D(tDiffuse, vUv);
        vec2 centro = (vUv - .5) * 1.3;
        float vinheta = 1. - .24 * dot(centro, centro);
        float grao = fract(sin(dot(gl_FragCoord.xy + floor(tempo * 12.), vec2(12.9898, 78.233))) * 43758.5453) - .5;
        gl_FragColor = vec4(max(vec3(0.), cor.rgb * vinheta + grao * .0012), cor.a);
      }`,
  });
  const saida = new OutputPass();
  for (const passe of [render, bloom, filme, saida]) composer.addPass(passe);
  return {
    atualizar(tempo) { filme.uniforms.tempo.value = tempo; },
    definirBloom(forca) { bloom.strength = forca * 0.34; },
    redimensionar(largura, altura, razao) { composer.setPixelRatio(razao); composer.setSize(largura, altura); },
    renderizar() { composer.render(0); },
    descartar() {
      for (const passe of [render, bloom, filme, saida]) passe.dispose();
      // r186 não libera este material no dispose do UnrealBloomPass.
      bloom.materialHighPassFilter.dispose();
      composer.dispose();
    },
  };
}
