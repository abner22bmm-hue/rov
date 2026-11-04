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

  if (reduzido.matches || !('IntersectionObserver' in window)) finalizar();
  else {
    paths.forEach((p, i) => { p.style.strokeDasharray = String(comprimentos[i]); });
    pintar(0);
    trigger = ScrollTrigger.create({
      trigger: secao,
      start: 'top bottom',
      end: `${Math.min(1, Math.max(.1, options?.fim ?? .6)) * 100}% center`,
      scrub: true,
      onUpdate: (self) => { if (visivel) pintar(self.progress); },
    });
    observador = new IntersectionObserver(([entrada]) => {
      visivel = entrada?.isIntersecting ?? false;
      if (visivel && trigger) pintar(trigger.progress);
    });
    observador.observe(root);
  }
  reduzido.addEventListener('change', aoMovimento);
  return { destroy() {
    trigger?.kill();
    observador?.disconnect();
    reduzido.removeEventListener('change', aoMovimento);
    estilos.forEach(({ el, estilo }) => {
      if (estilo === null) el.removeAttribute('style');
      else el.setAttribute('style', estilo);
    });
    etapas.forEach((el, i) => el?.classList.toggle('ativa', ativas[i]));
  } };
}
