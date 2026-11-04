import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface Opcoes {
  /** Fração da altura da seção na qual o desenho termina. */
  fim: number;
}

export function init(root: HTMLElement, options?: Partial<Opcoes>): { destroy(): void } {
  const svg = root.querySelector('svg');
  if (!svg) return { destroy() {} };
  const secao = root.closest('section') ?? root;
  const paths = Array.from(svg.querySelectorAll<SVGPathElement>('path'));
  const chamadas = Array.from(svg.querySelectorAll<SVGGElement>('[data-etapa]'));
  // Apenas os li: as garantias também usam data-entra-ordem.
  const etapas = chamadas.map((c) => secao.querySelector<HTMLLIElement>(`ol li[data-entra-ordem="${c.dataset.etapa}"]`));
  const estilos = [...paths, ...chamadas].map((el) => ({ el, estilo: el.getAttribute('style') }));
  const ativas = etapas.map((el) => el?.classList.contains('ativa') ?? false);
  const comprimentos = paths.map((p) => p.getTotalLength());
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visivel = false;
  let trigger: ScrollTrigger | undefined;
  let observador: IntersectionObserver | undefined;
  let ultimo = -1;
  let cena: HTMLElement | null = null;

  const pintar = (progresso: number): void => {
    if (progresso === ultimo) return;
    ultimo = progresso;
    paths.forEach((p, i) => {
      // Ao terminar, recupera o tracejado técnico herdado do SVG.
      if (progresso === 1) p.style.removeProperty('stroke-dasharray');
      else p.style.strokeDasharray = String(comprimentos[i]);
      p.style.strokeDashoffset = String(comprimentos[i] * (1 - progresso));
    });
    chamadas.forEach((c, i) => {
      const aparece = progresso >= (i + 1) / chamadas.length;
      c.style.opacity = aparece ? '1' : '0';
      etapas[i]?.classList.toggle('ativa', aparece);
    });
  };
  const finalizar = (): void => {
    trigger?.kill();
    observador?.disconnect();
    paths.forEach((p) => {
      p.style.removeProperty('stroke-dasharray');
      p.style.removeProperty('stroke-dashoffset');
    });
    chamadas.forEach((c, i) => {
      c.style.opacity = '1';
      etapas[i]?.classList.add('ativa');
    });
  };
  const aoMovimento = (): void => { if (reduzido.matches) finalizar(); };

  const progressoAtual = (gatilho: ScrollTrigger): number => {
    if (!cena) return gatilho.progress;
    // As etapas ocupam 20%–82% da cena; o croqui termina junto da quinta, antes do platô de leitura.
    const leitura = (window.scrollY - gatilho.start) / Math.max(1, cena.offsetHeight - window.innerHeight);
    return Math.min(1, Math.max(0, (leitura - 0.20) / 0.62));
  };
  const desmontar = (): void => {
    trigger?.kill();
    trigger = undefined;
  };
  const configurar = (): void => {
    desmontar();
    cena = secao.closest<HTMLElement>('.cena--ativa');
    ultimo = -1;
    if (reduzido.matches || !('IntersectionObserver' in window)) { finalizar(); return; }
    paths.forEach((p, i) => { p.style.strokeDasharray = String(comprimentos[i]); });
    pintar(0);
    trigger = ScrollTrigger.create({
      trigger: cena ?? secao,
      start: cena ? 'top top' : 'top bottom',
      end: cena ? 'bottom 88%' : `${Math.min(1, Math.max(.1, options?.fim ?? .6)) * 100}% center`,
      scrub: true,
      onUpdate: (self) => { if (visivel) pintar(progressoAtual(self)); },
    });
    if (visivel) pintar(progressoAtual(trigger));
  };
  if ('IntersectionObserver' in window) {
    observador = new IntersectionObserver(([entrada]) => {
      visivel = entrada?.isIntersecting ?? false;
      if (visivel && trigger) pintar(progressoAtual(trigger));
    });
    observador.observe(root);
  }
  configurar();
  window.addEventListener('rov:cenas-desmontar', desmontar);
  window.addEventListener('rov:cenas', configurar);
  reduzido.addEventListener('change', aoMovimento);
  return { destroy() {
    trigger?.kill();
    observador?.disconnect();
    window.removeEventListener('rov:cenas-desmontar', desmontar);
    window.removeEventListener('rov:cenas', configurar);
    reduzido.removeEventListener('change', aoMovimento);
    estilos.forEach(({ el, estilo }) => {
      if (estilo === null) el.removeAttribute('style');
      else el.setAttribute('style', estilo);
    });
    etapas.forEach((el, i) => el?.classList.toggle('ativa', ativas[i]));
  } };
}
