// Hero preso durante S1 + S1b + S2 (index.astro, .prende): a câmera fica parada enquanto o filme anda com o
// scroll. Com a faixa de transição loop ↔ filme na frente do S1, o texto do hero some DURANTE a transição
// (e volta ao rolar para cima). Movimento reduzido: o hero não fica preso e nada é animado aqui.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from '../../config/motion';
import type { Estado } from '../engine/linha-do-tempo';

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
  // Progresso 0 → 1 = faixa da transição inicial (L0 → S1). O indicador some na fase A (0–0,10); o texto some entre
  // 0,04 e 0,30, antes de a tela ficar toda preta (0,40–0,64).
  if (indicador) linha.fromTo(indicador, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.1, ease: 'none' }, 0);
  linha.fromTo(texto, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.26, ease: 'power1.inOut' }, 0.04);
  linha.set({}, {}, 1);

  // A mesma posição suavizada do filme controla o texto. O scroll bruto adiantava o fade nos trancos.
  const porEstado = motion.transitions.modo === 'rolagem' && motion.transitions.percursoVh > 0;
  const aplicarEstado = (estado: Estado): void => {
    const noHero = estado.tipo === 'loop' && estado.secao === 'hero';
    const saidaHero = estado.tipo === 'viagem' && estado.transicao?.sentido === 'saida' && estado.transicao.loop.id === 'L0';
    linha.progress(noHero ? 0 : saidaHero && estado.tipo === 'viagem' ? estado.transicao!.progresso : 1);
  };
  const aoEstado = (evento: CustomEvent<Estado>): void => aplicarEstado(evento.detail);
  const aoPronto = (): void => {
    if (window.rovMotor) aplicarEstado(window.rovMotor.estadoExibido());
  };
  if (porEstado) {
    window.addEventListener('rov:estado', aoEstado);
    window.addEventListener('rov:pronto', aoPronto);
    aoPronto();
  }
  const gatilho = porEstado ? null : ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: () => `+=${distanciaFade()}`,
    scrub: true,
    animation: linha,
    invalidateOnRefresh: true,
  });

  // "Reduzir movimento" ligado com a página aberta: desmonta a timeline e devolve o hero visível (banca B3).
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  const aoMovimento = (): void => { if (reduzido.matches) api.destroy(); };
  reduzido.addEventListener('change', aoMovimento);

  const api = {
    destroy() {
      reduzido.removeEventListener('change', aoMovimento);
      gatilho?.kill();
      window.removeEventListener('rov:estado', aoEstado);
      window.removeEventListener('rov:pronto', aoPronto);
      linha.kill();
      gsap.set([texto, indicador].filter(Boolean), { clearProps: 'opacity,visibility' });
    },
  };
  return api;
}
