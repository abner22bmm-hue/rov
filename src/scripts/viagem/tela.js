import * as THREE from 'three';
import { MUNDO, PAGINAS_TELA, suave } from './roteiro.js';

const nomes = PAGINAS_TELA.map((pagina) => pagina.split('/').filter(Boolean)[0] || 'inicio');
const vertice = `varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** Telão compartilhado: não cria renderer, câmera, luzes ou laço de animação. */
export function criarTela(cena, { renderer, qualidade }) {
  const raiz = new THREE.Group();
  raiz.name = 'tela-site-rov';
  raiz.position.fromArray(MUNDO.tela.posicao);
  const texturas = [];
  const geometrias = [];
  const materiais = [];
  let descartado = false;
  let pronto = false;
  let promessa;
  let bytes = 0;
  let bytesGpu = 0;
  const abortar = new AbortController();
  let progresso = 0;
  let pagina = 0;
  const largura = qualidade === 'baixo' ? 720 : 1440;
  const uniforms = {
    anterior: { value: null }, seguinte: { value: null }, mistura: { value: 0 },
    comPos: { value: qualidade === 'alto' }, janelaA: { value: 1 }, janelaB: { value: 1 }, rolagemA: { value: 0 }, rolagemB: { value: 0 },
  };

  function curva(w, h) {
    const geometria = new THREE.PlaneGeometry(w, h, 48, 1);
    const posicoes = geometria.attributes.position;
    for (let i = 0; i < posicoes.count; i++) {
      posicoes.setZ(i, 0.48 * (posicoes.getX(i) / (MUNDO.tela.largura / 2)) ** 2);
    }
    geometria.computeVertexNormals();
    geometrias.push(geometria);
    return geometria;
  }
  function adicionar(geometria, material) {
    materiais.push(material);
    const malha = new THREE.Mesh(geometria, material);
    raiz.add(malha);
    return malha;
  }
  const moldura = adicionar(curva(MUNDO.tela.largura + 0.16, MUNDO.tela.altura + 0.16),
    new THREE.MeshBasicMaterial({ color: '#393229' }));
  moldura.position.z = -0.055;
  const superficie = adicionar(curva(MUNDO.tela.largura, MUNDO.tela.altura), new THREE.ShaderMaterial({
    uniforms,
    vertexShader: vertice,
    toneMapped: false,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D anterior, seguinte;
      uniform float mistura, janelaA, janelaB, rolagemA, rolagemB;
      uniform bool comPos;
      vec3 compensarTela(vec3 cor) {
  vec3 alvo = clamp(cor * 0.74, 0.0, 0.74);
  vec3 a = 1.0 - 0.983729 * alvo;
  vec3 b = 0.0245786 - 0.432951 * alvo;
  vec3 c = -0.000090537 - 0.238081 * alvo;
  return max(vec3(0.0), (-b + sqrt(max(vec3(0.0), b * b - 4.0 * a * c))) / (2.0 * a)) * (0.6 / 0.92);
}
      void main() {
        // Amostra fora de qualquer desvio: UV contínuo mantém as derivadas (e o mipmap) certas na borda da barra.
        float y = min(vUv.y / 0.945, 1.0);
        vec3 a = texture2D(anterior, vec2(vUv.x, 1.0 - (1.0 - y) * janelaA - rolagemA)).rgb;
        vec3 b = texture2D(seguinte, vec2(vUv.x, 1.0 - (1.0 - y) * janelaB - rolagemB)).rgb;
        // Pré-compensa a curva de saída sem ultrapassar o limiar de bloom.
        vec3 cor = mix(a, b, mistura);
        if (comPos) cor = compensarTela(cor);
        if (vUv.y > 0.945) {
          cor = vec3(0.026, 0.022, 0.017);
          vec2 p = vec2(vUv.x, (vUv.y - 0.945) / 0.055);
          float pontos = 0.0;
          for (int i = 0; i < 3; i++) {
            pontos += 1.0 - smoothstep(0.006, 0.009, length(vec2(p.x - 0.024 - float(i) * 0.017, (p.y - 0.5) * 0.031)));
          }
          cor = mix(cor, vec3(0.52, 0.29, 0.07), clamp(pontos, 0.0, 1.0));
          float pill = 1.0 - smoothstep(0.011, 0.014, length(vec2(max(abs(p.x - 0.5) - 0.19, 0.0), (p.y - 0.5) * 0.035)));
          cor = mix(cor, vec3(0.062, 0.051, 0.037), pill);
        }
        gl_FragColor = vec4(cor, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  superficie.visible = false;
  const geometriaBrilho = new THREE.PlaneGeometry(21, 12);
  geometrias.push(geometriaBrilho);
  const brilho = adicionar(geometriaBrilho, new THREE.ShaderMaterial({
    vertexShader: vertice,
    transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.AdditiveBlending,
    fragmentShader: `varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float luz = pow(max(0.0, 1.0 - dot(p, p)), 3.0) * 0.14;
        gl_FragColor = vec4(0.85, 0.55, 0.22, luz);
        #include <colorspace_fragment>
      }`,
  }));
  brilho.rotation.x = -Math.PI / 2;
  brilho.position.set(0, -MUNDO.tela.posicao[1] + 0.015, 4);
  brilho.visible = false;
  cena.add(raiz);

  function atualizar(t) {
    if (descartado) return;
    progresso = Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0;
    if (!pronto) return;
    const etapa = progresso * nomes.length;
    pagina = Math.min(nomes.length - 1, Math.floor(etapa));
    const proxima = Math.min(nomes.length - 1, pagina + 1);
    const local = Math.min(1, etapa - pagina);
    const a = texturas[pagina], b = texturas[proxima];
    const janelaA = Math.min(1, (a.image.width * (MUNDO.tela.altura * 0.945 / MUNDO.tela.largura)) / a.image.height);
    const janelaB = Math.min(1, (b.image.width * (MUNDO.tela.altura * 0.945 / MUNDO.tela.largura)) / b.image.height);
    uniforms.anterior.value = a;
    uniforms.seguinte.value = b;
    uniforms.janelaA.value = janelaA;
    uniforms.janelaB.value = janelaB;
    uniforms.rolagemA.value = (1 - janelaA) * suave(Math.min(1, local / 0.88));
    uniforms.rolagemB.value = 0;
    uniforms.mistura.value = proxima === pagina ? 0 : suave((local - 0.88) / 0.12);
  }

  function descartar() {
    if (descartado) return;
    descartado = true;
    pronto = false;
    abortar.abort();
    raiz.removeFromParent();
    for (const textura of texturas) {
      textura.dispose();
      textura.image.close();
    }
    texturas.length = 0;
    for (const geometria of geometrias) geometria.dispose();
    for (const material of materiais) material.dispose();
    raiz.clear();
  }

  function carregar() {
    if (promessa) return promessa;
    promessa = (async () => {
      try {
        if (descartado) throw new Error('Telão já descartado');
        const loader = new THREE.ImageBitmapLoader();
        loader.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none' });
        // Sequencial: uma carga em voo; descarte também cobre o bitmap que chegar atrasado.
        for (const nome of nomes) {
          const resposta = await fetch(`/media/viagem/site-${nome}-${largura}.webp`, { signal: AbortSignal.any([abortar.signal, AbortSignal.timeout(20000)]) });
          if (!resposta.ok) throw new Error(`Textura ${nome}: HTTP ${resposta.status}`);
          const blob = await resposta.blob();
          const url = URL.createObjectURL(blob);
          let bitmap;
          try { bitmap = await loader.loadAsync(url); } finally { URL.revokeObjectURL(url); }
          if (descartado) {
            bitmap.close();
            throw new Error('Telão descartado durante a carga');
          }
          bytes += blob.size;
          const textura = new THREE.Texture(bitmap);
          // ImageBitmap já vem invertido por imageOrientation; o WebGL ignora flipY nele.
          textura.flipY = false;
          textura.colorSpace = THREE.SRGBColorSpace;
          textura.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
          textura.needsUpdate = true;
          texturas.push(textura);
          // Estimativa de VRAM: RGBA8 mais um terço da cadeia de mipmaps.
          bytesGpu += Math.round(bitmap.width * bitmap.height * 4 * 4 / 3);
          renderer.initTexture(textura);
        }
        pronto = true;
        superficie.visible = brilho.visible = true;
        atualizar(progresso);
      } catch (erro) {
        descartar();
        throw erro;
      }
    })();
    return promessa;
  }

  return {
    raiz, carregar, atualizar, descartar,
    definirPos: (ativo) => { uniforms.comPos.value = ativo; },
    info: () => ({ pronto, descartado, qualidade, largura, bytes, bytesGpu, texturas: texturas.length,
      pagina: PAGINAS_TELA[pagina], progresso, mistura: uniforms.mistura.value,
      chamadas: raiz.children.filter((malha) => malha.visible).length }),
  };
}
