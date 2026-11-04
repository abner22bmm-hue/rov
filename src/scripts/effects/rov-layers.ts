// Efeito 0 (MOTION.md): "ROV" gigante em serifa fina por cima do vídeo do hero, com as andorinhas da frente
// passando NA FRENTE das letras. Como no loop do hero as andorinhas ficam no mesmo lugar (só batem as asas),
// uma máscara estática basta: public/masks/L0-texto.png (alfa 0 = pássaro), gerada por `npm run mask`.
//
// A camada é fixa e cobre a tela, como o vídeo; a máscara usa o mesmo recorte "cover" centralizado do vídeo,
// então o recorte fica alinhado. A camada só aparece enquanto o loop do hero está na tela.
import type { Estado } from '../engine/linha-do-tempo';
import { motion } from '../../config/motion';

const MASCARA = '/masks/L0-texto.png';

export function init(root: HTMLElement): { destroy(): void } {
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const camada = document.createElement('div');
  camada.className = 'rov-camadas';
  camada.setAttribute('aria-hidden', 'true');
  const texto = document.createElement('span');
  texto.className = 'rov-camadas__texto';
  texto.textContent = root.dataset.rovTexto ?? 'ROV';
  camada.append(texto);
  document.body.append(camada);

  // Só usa a máscara se ela existir (sem rembg, o ROV fica a 85% sem recorte — ver BLOCKERS se faltar).
  const img = new Image();
  img.onload = () => {
    camada.style.setProperty('--mascara-rov', `url(${MASCARA})`);
    // Mesmo ponto de interesse do vídeo do hero (o celular corta as laterais).
    const [fx, fy] = motion.loopFocus.L0;
    camada.style.setProperty('--mascara-foco', `${fx * 100}% ${fy * 100}%`);
    camada.classList.add('rov-camadas--mascara');
  };
  // Mesmo modo (cors) do mask-image do CSS: os dois pedidos compartilham o cache (antes a máscara baixava 2x).
  img.crossOrigin = 'anonymous';
  img.src = MASCARA;

  // Tamanho do ROV: a base das letras fica pelo menos FOLGA px acima do rótulo do hero (sem sobreposição com o texto).
  const FOLGA = 34; // 24 px de folga visível + margem da medição da linha de base
  const PISO = 96;
  const alvoTexto = root.querySelector<HTMLElement>('.hero__texto') ?? document.querySelector<HTMLElement>('.hero__texto');
  const topoDoDocumento = (el: HTMLElement): number => {
    let y = 0;
    let n: HTMLElement | null = el;
    while (n) {
      y += n.offsetTop;
      n = n.offsetParent as HTMLElement | null;
    }
    return y;
  };
  // Razão (linha de base - topo da caixa de linha) / tamanho da fonte, medida com a fonte real (line-height 0.8).
  const razaoBase = (): number => {
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return 0.62;
    const familia = getComputedStyle(texto).fontFamily;
    ctx.font = `300 100px ${familia}`;
    const m = ctx.measureText('ROV');
    const asc = m.fontBoundingBoxAscent;
    const desc = m.fontBoundingBoxDescent;
    if (!asc || !(asc + desc)) return 0.62;
    return ((80 - (asc + desc) * 1) / 2 + asc) / 100;
  };
  const dimensionar = (): void => {
    if (!alvoTexto) return;
    const vw = window.innerWidth;
    const mobile = vw < 820;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    let teto = Math.min(Math.max(12 * rem, vw * 0.34), 34 * rem);
    if (mobile) teto = Math.min(teto, vw * 0.44);
    // Mede o texto sem o espaço extra de uma rodada anterior.
    alvoTexto.style.setProperty('--hero-extra', '0px');
    const topoTexto = topoDoDocumento(alvoTexto);
    const pad = parseFloat(getComputedStyle(camada).paddingTop) || 0;
    const k = razaoBase();
    const disponivel = (topoTexto - FOLGA - pad) / k;
    // Piso "gigante": se a tela é baixa demais, o ROV mantém um tamanho mínimo e o texto desce (empurrado por margem).
    const piso = mobile ? Math.min(teto, Math.max(PISO, vw * 0.33)) : PISO;
    const f = Math.max(piso, Math.min(teto, disponivel));
    const extra = Math.max(0, pad + k * f + FOLGA - topoTexto);
    alvoTexto.style.setProperty('--hero-extra', `${Math.ceil(extra)}px`);
    camada.style.setProperty('--rov-fs', `${f.toFixed(1)}px`);
    // Nunca passa dos gutters.
    const maxLarg = vw - 2 * 16;
    const larg = texto.getBoundingClientRect().width;
    if (larg > maxLarg) camada.style.setProperty('--rov-fs', `${(f * (maxLarg / larg)).toFixed(1)}px`);
  };
  dimensionar();
  window.addEventListener('resize', dimensionar);
  void document.fonts?.ready.then(dimensionar);

  // Começa oculta e aplica o estado atual do motor (o efeito pode carregar depois do 1º rov:estado).
  let visivel = true;
  const mostrar = (sim: boolean): void => {
    if (sim === visivel) return;
    visivel = sim;
    camada.classList.toggle('rov-camadas--oculta', !sim);
  };
  const aoEstado = (e: CustomEvent<Estado>): void => {
    const d = e.detail;
    mostrar(d.tipo === 'loop' && d.secao === 'hero');
  };
  window.addEventListener('rov:estado', aoEstado);
  mostrar(false);
  const atual = window.rovMotor?.estado();
  if (atual) mostrar(atual.tipo === 'loop' && atual.secao === 'hero');

  // Sem motor (movimento reduzido ou falha): a página é estática; o ROV acompanha o hero pela posição do scroll.
  let observador: IntersectionObserver | null = null;
  if (reduzido || !window.rovMotor) {
    camada.classList.add('rov-camadas--estatica');
    observador = new IntersectionObserver(([entrada]) => mostrar(Boolean(entrada?.isIntersecting && entrada.intersectionRatio > 0.5)), {
      threshold: [0, 0.5, 1],
    });
    observador.observe(root);
  }

  return {
    destroy() {
      window.removeEventListener('rov:estado', aoEstado);
      window.removeEventListener('resize', dimensionar);
      observador?.disconnect();
      camada.remove();
    },
  };
}
