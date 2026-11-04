// Microinteração (docs/MOTION.md): o botão segue levemente o ponteiro (máx. 6 px) e volta ao sair.
// Só com mouse de verdade e sem movimento reduzido.
import gsap from 'gsap';

const MAX = 6;

export function init(root: HTMLElement = document.body): { destroy(): void } {
  const ok =
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!ok) return { destroy() {} };

  const limpezas: (() => void)[] = [];
  const botoes = Array.from(root.querySelectorAll<HTMLElement>('[data-magnetic]'));
  for (const el of botoes) {
    const x = gsap.quickTo(el, 'x', { duration: 0.3, ease: 'power3.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.3, ease: 'power3.out' });
    const aoMover = (e: PointerEvent): void => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect(); // uma leitura por evento, sem escrita de layout
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      x(Math.max(-1, Math.min(1, dx)) * MAX);
      y(Math.max(-1, Math.min(1, dy)) * MAX);
    };
    const aoSair = (): void => {
      x(0);
      y(0);
    };
    el.addEventListener('pointermove', aoMover);
    el.addEventListener('pointerleave', aoSair);
    limpezas.push(() => {
      el.removeEventListener('pointermove', aoMover);
      el.removeEventListener('pointerleave', aoSair);
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: 'transform' });
    });
  }
  const consultaReduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desligar = (): void => {
    limpezas.forEach((f) => f());
    limpezas.length = 0;
  };
  const aoMudarReduzido = (e: MediaQueryListEvent): void => {
    if (e.matches) desligar(); // zera x/y e para de reagir ao ponteiro
  };
  consultaReduzido.addEventListener('change', aoMudarReduzido);
  return {
    destroy() {
      consultaReduzido.removeEventListener('change', aoMudarReduzido);
      desligar();
    },
  };
}
