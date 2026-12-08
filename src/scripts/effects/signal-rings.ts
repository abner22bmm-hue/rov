import { motion } from '../../config/motion';
import type { Estado } from '../engine/linha-do-tempo';

export function init(root: HTMLElement, _options?: Partial<Record<string, never>>): { destroy(): void } {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return { destroy() {} };

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', zIndex: '1', pointerEvents: 'none' });
  root.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return { destroy: () => canvas.remove() };

  let visible = false;
  // Sem motor (falha), os anéis rodam pelo IntersectionObserver; com motor, só no loop do hero.
  let active = !window.rovMotor;
  let frame = 0;
  let rafResize = 0;
  let started = 0;
  let width = 0;
  let height = 0;
  let centerX = 0;
  let centerY = 0;
  let measuredScroll = 0;
  let radius = 0;
  let color = '';
  let destroyed = false;

  const resize = (): void => {
    if (destroyed) return;
    const rect = root.getBoundingClientRect();
    const cw = document.documentElement.clientWidth;
    const ch = document.documentElement.clientHeight;
    const scrollY = window.scrollY;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (!color) color = getComputedStyle(document.documentElement).getPropertyValue('--cloud').trim();

    width = rect.width;
    height = rect.height;
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const scale = Math.max(cw / 1920, ch / 1080);
    // Mesmo recorte "cover" do vídeo do hero (com o foco do L0), para o anel nascer na andorinha guia.
    const [fx, fy] = motion.loopFocus.L0;
    const w = 1920 * scale;
    const h = 1080 * scale;
    const dx = (cw - w) * fx; // mesma conta do object-position do <video>
    const dy = (ch - h) * fy;
    centerX = dx + motion.guideBird.x * w - rect.left;
    centerY = dy + motion.guideBird.y * h - rect.top;
    measuredScroll = scrollY;
    radius = cw * 0.38;
  };

  const agendarResize = (): void => {
    if (destroyed || rafResize) return;
    rafResize = requestAnimationFrame(() => {
      rafResize = 0;
      resize();
    });
  };

  const clear = (): void => ctx.clearRect(0, 0, width, height);
  let ringFade = 1;
  const draw = (time: number): void => {
    if (destroyed || !visible || !active || reduced.matches || document.hidden) {
      frame = 0;
      clear();
      return;
    }
    if (!started) started = time;
    clear();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([2, 5]);
    const scrollY = window.scrollY;
    const cy = centerY + scrollY - measuredScroll;
    const elapsed = time - started;
    for (let age = elapsed % 2400; age <= Math.min(elapsed, 3600); age += 2400) {
      const progress = age / 3600;
      ctx.globalAlpha = 0.5 * (1 - progress) * ringFade;
      ctx.beginPath();
      ctx.arc(centerX, cy, radius * (1 - (1 - progress) ** 3), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    frame = requestAnimationFrame(draw);
  };
  const sync = (): void => {
    if (!destroyed && visible && active && !reduced.matches && !document.hidden) {
      if (!frame) { started = 0; frame = requestAnimationFrame(draw); }
    } else {
      cancelAnimationFrame(frame); frame = 0; started = 0; clear();
    }
  };
  const setState = (state: Estado): void => {
    const noHero = state.tipo === 'loop' && state.secao === 'hero';
    const naSaida = state.tipo === 'viagem' && state.transicao?.sentido === 'saida' && state.transicao.loop.id === 'L0';
    if (noHero) {
      ringFade = 1;
      active = true;
    } else if (naSaida && state.tipo === 'viagem') {
      const p = state.transicao!.progresso;
      ringFade = p >= 0.28 ? 0 : Math.max(0, 1 - p / 0.28);
      active = ringFade > 0.01;
    } else {
      ringFade = 0;
      active = false;
    }
    sync();
  };
  const onState = (event: CustomEvent<Estado>): void => setState(event.detail);
  const onReady = (): void => { if (window.rovMotor) setState(window.rovMotor.estado()); };
  const observer = new IntersectionObserver((entries) => { visible = entries.some((entry) => entry.isIntersecting); sync(); });
  const resizeObserver = new ResizeObserver(agendarResize);
  resize();
  observer.observe(root);
  resizeObserver.observe(root);
  window.addEventListener('resize', agendarResize, { passive: true });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('rov:estado', onState);
  window.addEventListener('rov:pronto', onReady);
  reduced.addEventListener('change', sync);
  onReady();
  return {
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(rafResize);
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('resize', agendarResize);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('rov:estado', onState);
      window.removeEventListener('rov:pronto', onReady);
      reduced.removeEventListener('change', sync);
      canvas.remove();
    },
  };
}
