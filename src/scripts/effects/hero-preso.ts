// Hero preso durante S1 + S1b + S2 (index.astro, .prende): a câmera fica parada enquanto o filme anda com o
// scroll. Com a faixa de transição loop ↔ filme na frente do S1, o texto do hero some DURANTE a transição
// (e volta ao rolar para cima). Movimento reduzido: o hero não fica preso e nada é animado aqui.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from '../../config/motion';

gsap.registerPlugin(ScrollTrigger);

export function init(root: HTMLElement): { destroy(): void } {
  const zona = root.querySelector<HTMLElement>(':scope > .zona');
  const texto = root.querySelector<HTMLElement>('.hero__texto');
  const indicador = root.querySelector<HTMLElement>('.hero__scroll');
  if (!zona || !texto || !document.documentElement.classList.contains('motor-ativo')) return { destroy() {} };

  const distanciaFade = (): number => {
    if (motion.transitions.modo === 'rolagem' && motion.transitions.percursoVh > 0) {
      return Math.max(120, Math.round((motion.transitions.percursoVh / 100) * window.innerHeight));
    }
    const ids = (zona.dataset.zona ?? 'S1').split(',').map((id) => id.trim()).filter(Boolean);
    const caps = window.rovMotor?.manifest.chapters;
    const segundos = (id: string): number => caps?.find((c) => c.id === id)?.seconds ?? 6;
    const total = ids.reduce((soma, id) => soma + segundos(id), 0) || 1;
    return Math.round(zona.offsetHeight * (segundos(ids[0] ?? 'S1') / total));
  };

  const linha = gsap.timeline({ paused: true });
  // Progresso 0 → 1 = faixa da transição inicial (L0 → S1). Indicador some cedo; texto some até ~78% (no pico do clarão).
  if (indicador) linha.fromTo(indicador, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.22, ease: 'none' }, 0);
  linha.fromTo(texto, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.72, ease: 'power1.inOut' }, 0.06);
  linha.set({}, {}, 1);

  const gatilho = ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: () => `+=${distanciaFade()}`,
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
