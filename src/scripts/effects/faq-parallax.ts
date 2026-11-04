import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface Opcoes { amplitude: number }

export function init(root: HTMLElement, options: Partial<Opcoes> = {}): { destroy(): void } {
  const cards = Array.from(root.querySelectorAll<HTMLDetailsElement>('details[data-parallax]'));
  const originals = cards.map((card) => card.getAttribute('style'));
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const state = { progress: 0 };
  let tween: gsap.core.Tween | undefined;
  let visible = false;
  let spread = 0;
  const amplitude = Math.min(30, Math.max(0, options.amplitude ?? 20));
  const measure = (): void => {
    // Reserve most of the native gap for the 1.02 open-card scale.
    spread = Math.min(3, (parseFloat(getComputedStyle(root).rowGap) || 12) / 4);
  };
  const paint = (): void => {
    cards.forEach((card, index) => {
      const rank = (index % 2 === 0 ? index / 2 : cards.length - 1 - Math.floor(index / 2));
      const speed = 0.9 + 0.25 * rank / Math.max(1, cards.length - 1);
      card.style.translate = `0 ${state.progress * (amplitude + spread * ((speed - 1.025) / 0.125))}px`;
    });
  };
  const highlight = (): void => {
    cards.forEach((card) => {
      card.style.scale = card.open && !media.matches ? '1.02' : '1';
      card.style.zIndex = card.open ? '1' : '0';
      card.style.boxShadow = card.open ? '0 12px 30px color-mix(in srgb, var(--ink) 24%, transparent)' : 'none';
    });
  };
  const configure = (): void => {
    tween?.scrollTrigger?.kill();
    tween?.kill();
    cards.forEach((card) => {
      card.style.position = 'relative';
      card.style.transition = media.matches ? 'none' : 'scale 300ms var(--ease-out), box-shadow 300ms var(--ease-out)';
      card.style.translate = '0 0';
    });
    highlight();
    if (media.matches) return;
    measure();
    tween = gsap.fromTo(state, { progress: -1 }, {
      progress: 1, ease: 'none', onUpdate: paint,
      scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom top', scrub: true, onRefresh: measure },
    });
    if (!visible) tween.scrollTrigger?.disable(false);
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    if (visible) tween?.scrollTrigger?.enable();
    else tween?.scrollTrigger?.disable(false);
  });
  cards.forEach((card) => card.addEventListener('toggle', highlight));
  media.addEventListener('change', configure);
  configure();
  observer.observe(root);
  return { destroy() {
    observer.disconnect();
    media.removeEventListener('change', configure);
    tween?.scrollTrigger?.kill();
    tween?.kill();
    cards.forEach((card, i) => {
      card.removeEventListener('toggle', highlight);
      const original = originals[i];
      if (original == null) card.removeAttribute('style');
      else card.setAttribute('style', original);
    });
  } };
}
