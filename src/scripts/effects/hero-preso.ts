// Hero preso durante o S1 (index.astro, .prende): a câmera fica parada no hero enquanto o trecho anda com o
// scroll. Quando o S1 entra nas nuvens, o texto claro perderia contraste, então ele some aos poucos ligado ao
// mesmo scroll (e volta ao rolar para cima). Movimento reduzido: o hero não fica preso e nada é animado aqui.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function init(root: HTMLElement): { destroy(): void } {
  const zona = root.querySelector<HTMLElement>(':scope > .zona');
  const texto = root.querySelector<HTMLElement>('.hero__texto');
  const indicador = root.querySelector<HTMLElement>('.hero__scroll');
  if (!zona || !texto || !document.documentElement.classList.contains('motor-ativo')) return { destroy() {} };

  const linha = gsap.timeline({ paused: true });
  // Progresso 0 → 1 = o S1 inteiro. Indicador some logo no começo; o texto entre 4% e 30% (bem antes das nuvens:
  // o filme segue o scroll com ~0,2 s de atraso, então o texto precisa sair cedo para não ficar meio apagado no branco).
  if (indicador) linha.fromTo(indicador, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.1, ease: 'none' }, 0);
  linha.fromTo(texto, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.26, ease: 'power1.in' }, 0.04);
  linha.set({}, {}, 1);

  const gatilho = ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: () => `+=${zona.offsetHeight}`,
    scrub: true,
    animation: linha,
    invalidateOnRefresh: true,
  });

  return {
    destroy() {
      gatilho.kill();
      linha.kill();
      gsap.set([texto, indicador].filter(Boolean), { clearProps: 'opacity,visibility' });
    },
  };
}
