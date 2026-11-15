import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface Opcoes { amplitude: number }

export function init(root: HTMLElement, options: Partial<Opcoes> = {}): { destroy(): void } {
  const cards = Array.from(root.querySelectorAll<HTMLDetailsElement>('details[data-parallax]'));
  const originals = cards.map((card) => card.getAttribute('style'));
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let tl: gsap.core.Timeline | undefined;
  let spread = 0;
  const amplitude = Math.min(30, Math.max(0, options.amplitude ?? 20));

  const measure = (): void => {
    // Reserve most of the native gap for the 1.02 open-card scale.
    spread = Math.min(3, (parseFloat(getComputedStyle(root).rowGap) || 12) / 4);
  };

  const deslocamento = (index: number): number => {
    const rank = index % 2 === 0 ? index / 2 : cards.length - 1 - Math.floor(index / 2);
    const speed = 0.9 + (0.25 * rank) / Math.max(1, cards.length - 1);
    return amplitude + spread * ((speed - 1.025) / 0.125);
  };

  const setWillChange = (ativo: boolean): void => {
    const val = ativo && !media.matches ? 'transform' : '';
    cards.forEach((card) => {
      card.style.willChange = val;
    });
  };

  const highlight = (): void => {
    const semMovimento = media.matches;
    cards.forEach((card) => {
      card.style.scale = card.open && !semMovimento ? '1.02' : '1';
      card.style.zIndex = card.open ? '1' : '0';
    });
  };

  const configure = (): void => {
    tl?.scrollTrigger?.kill();
    tl?.kill();
    tl = undefined;
    gsap.set(cards, { clearProps: 'transform,willChange' });
    cards.forEach((card) => {
      card.style.position = 'relative';
      card.style.transition = media.matches ? 'none' : 'scale var(--dur-med) var(--ease-out)';
    });
    highlight();
    if (media.matches || !cards.length) return;
    measure();
    tl = gsap.timeline({
      scrollTrigger: {
        trigger: root,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.25,
        invalidateOnRefresh: true,
        onRefresh: measure,
        onEnter: () => setWillChange(true),
        onLeave: () => setWillChange(false),
        onEnterBack: () => setWillChange(true),
        onLeaveBack: () => setWillChange(false),
      },
    });
    cards.forEach((card, index) => {
      tl!.fromTo(
        card,
        { y: () => -deslocamento(index), force3D: true },
        { y: () => deslocamento(index), ease: 'none', force3D: true },
        0,
      );
    });
    setWillChange(tl.scrollTrigger?.isActive ?? false);
  };

  cards.forEach((card) => card.addEventListener('toggle', highlight));
  media.addEventListener('change', configure);
  configure();

  return {
    destroy() {
      media.removeEventListener('change', configure);
      tl?.scrollTrigger?.kill();
      tl?.kill();
      tl = undefined;
      gsap.set(cards, { clearProps: 'transform,willChange' });
      cards.forEach((card, i) => {
        card.removeEventListener('toggle', highlight);
        const original = originals[i];
        if (original == null) card.removeAttribute('style');
        else card.setAttribute('style', original);
      });
    },
  };
}
