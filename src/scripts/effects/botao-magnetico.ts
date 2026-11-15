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
  const invalidadores: (() => void)[] = [];
  const invalidarTodos = (): void => {
    for (const inv of invalidadores) inv();
  };
  const botoes = Array.from(root.querySelectorAll<HTMLElement>('[data-magnetic]'));
  for (const el of botoes) {
    let rect: DOMRect | null = null;
    let emHover = false;
    let tx: gsap.core.Tween | null = null;
    let ty: gsap.core.Tween | null = null;

    const aoConcluir = (): void => {
      if (emHover) return;
      if ((!tx || !tx.isActive() || tx.progress() === 1) && (!ty || !ty.isActive() || ty.progress() === 1)) {
        el.style.willChange = '';
      }
    };

    const x = gsap.quickTo(el, 'x', { duration: 0.28, ease: 'power3.out', force3D: true, onComplete: aoConcluir });
    const y = gsap.quickTo(el, 'y', { duration: 0.28, ease: 'power3.out', force3D: true, onComplete: aoConcluir });
    invalidadores.push(() => { rect = null; });

    const aoEntrar = (): void => {
      emHover = true;
      rect = el.getBoundingClientRect();
      el.style.willChange = 'transform';
    };
    const aoMover = (e: PointerEvent): void => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (!emHover) {
        emHover = true;
        el.style.willChange = 'transform';
      }
      // Cacheia o retângulo no pointerenter (invalidado só em scroll/resize) para zero leituras no pointermove.
      if (!rect) rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      tx = x(Math.max(-1, Math.min(1, dx)) * MAX);
      ty = y(Math.max(-1, Math.min(1, dy)) * MAX);
    };
    const aoSair = (): void => {
      emHover = false;
      rect = null;
      tx = x(0);
      ty = y(0);
    };
    el.addEventListener('pointerenter', aoEntrar);
    el.addEventListener('pointermove', aoMover);
    el.addEventListener('pointerleave', aoSair);
    limpezas.push(() => {
      emHover = false;
      rect = null;
      el.removeEventListener('pointerenter', aoEntrar);
      el.removeEventListener('pointermove', aoMover);
      el.removeEventListener('pointerleave', aoSair);
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: 'transform,willChange' });
    });
  }
  if (botoes.length > 0) {
    window.addEventListener('scroll', invalidarTodos, { passive: true });
    window.addEventListener('resize', invalidarTodos, { passive: true });
  }
  const consultaReduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desligar = (): void => {
    window.removeEventListener('scroll', invalidarTodos);
    window.removeEventListener('resize', invalidarTodos);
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
