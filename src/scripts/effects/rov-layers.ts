// v12: SEM USO desde a v12 (o ROV agora vem embutido no vídeo do hero). Mantido para reverter; não é mais registrado em effects/index.ts.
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

  // Tamanho do ROV: gigante e centralizado (mockup 06). Ocupa ~95% da largura (celular: folga dos gutters), com o topo
  // das letras logo abaixo do header e a base em ~65% da altura da tela. Se o bloco de texto do hero subir até ali
  // (telas baixas), a base sobe junto e a altura se ajusta sem perder largura, mantendo FOLGA px livres até o texto.
  const FOLGA = 20;
  const BASE_ALVO = 0.65; // base das letras, fração da altura da tela
  const LARG_DESKTOP = 0.95;
  const LARG_MOBILE = 0.92;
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
  // Razões medidas com a fonte real: base e altura de maiúscula em relação ao tamanho (caixa de linha 0.8).
  const razoesVerticais = (): { base: number; caixa: number } => {
    const ctx = document.createElement('canvas').getContext('2d');
    const fallback = { base: 0.62, caixa: 0.7 };
    if (!ctx) return fallback;
    ctx.font = `300 100px ${getComputedStyle(texto).fontFamily}`;
    const m = ctx.measureText('ROV');
    const asc = m.fontBoundingBoxAscent;
    const desc = m.fontBoundingBoxDescent;
    if (!asc || !(asc + desc) || !m.actualBoundingBoxAscent) return fallback;
    return { base: ((80 - (asc + desc)) / 2 + asc) / 100, caixa: m.actualBoundingBoxAscent / 100 };
  };
  const dimensionar = (): void => {
    if (!alvoTexto) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const mobile = vw < 820;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const { base: k, caixa } = razoesVerticais();
    // Largura do "ROV" por px de fonte (com o espaçamento entre letras do CSS).
    camada.style.setProperty('--rov-fs', '100px');
    const ratioLarg = texto.getBoundingClientRect().width / 100 || 2.1;
    const fLarg = (vw * (mobile ? LARG_MOBILE : LARG_DESKTOP)) / ratioLarg;
    // Base: 65% da tela, ou acima do texto se ele chegar lá; topo das letras no mínimo logo abaixo do header.
    const topoMin = 4.5 * rem + (mobile ? 0.5 : 0.75) * rem;
    const base = Math.min(BASE_ALVO * vh, topoDoDocumento(alvoTexto) - FOLGA);
    const f = Math.max(48, fLarg);
    // Mantém a largura em telas baixas; ajusta só a altura visual das letras.
    const escalaY = mobile ? Math.min(1.6, Math.max(0.1, (base - topoMin) / (caixa * f))) : Math.max(0.1, (base - topoMin) / (caixa * f));
    texto.style.transform = `scaleY(${escalaY})`;
    camada.style.setProperty('--rov-fs', `${f.toFixed(1)}px`);
    camada.style.paddingTop = `${Math.max(0, topoMin - (k - caixa) * f * escalaY).toFixed(1)}px`;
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
