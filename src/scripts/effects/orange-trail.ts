import { motion } from '../../config/motion';
import type { Estado } from '../engine/linha-do-tempo';

// medido no quadro S1-fim
const S1_END = { x: 0.53, y: 0.40 };
const NS = 'http://www.w3.org/2000/svg';

export function init(root: HTMLElement, _options?: Partial<Record<string, never>>): { destroy(): void } {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return { destroy() {} };
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  Object.assign(svg.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: 'calc(var(--z-canvas) + 1)', opacity: '0', transition: 'opacity 300ms' });
  const glow = document.createElementNS(NS, 'path');
  const line = document.createElementNS(NS, 'path');
  for (const path of [glow, line]) {
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'var(--orange)');
    path.setAttribute('stroke-linecap', 'round');
    svg.appendChild(path);
  }
  glow.setAttribute('stroke-width', '8');
  glow.setAttribute('opacity', '0.18');
  line.setAttribute('stroke-width', '2');
  root.appendChild(svg);
  let length = 0;
  let progress = 0;
  let active = false;
  let visible = false;
  const update = (): void => {
    const offset = String(length * (1 - progress));
    for (const path of [glow, line]) path.style.strokeDashoffset = offset;
    svg.style.opacity = active && visible && !reduced.matches ? '1' : '0';
  };
  const resize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const scale = Math.max(w / 1920, h / 1080);
    const x = (point: { x: number }): number => (w - 1920 * scale) / 2 + point.x * 1920 * scale;
    const y = (point: { y: number }): number => (h - 1080 * scale) / 2 + point.y * 1080 * scale;
    const x1 = x(motion.guideBird), y1 = y(motion.guideBird), x2 = x(S1_END), y2 = y(S1_END);
    const d = `M ${x1} ${y1} C ${x1 + w * 0.1} ${y1 + h * 0.12}, ${x2 - w * 0.1} ${y2 + h * 0.12}, ${x2} ${y2}`;
    for (const path of [glow, line]) path.setAttribute('d', d);
    length = line.getTotalLength();
    for (const path of [glow, line]) path.style.strokeDasharray = String(length);
    update();
  };
  const setState = (state: Estado): void => {
    active = state.tipo === 'viagem' && state.trecho.id === 'S1';
    if (state.tipo === 'viagem' && active) progress = Math.max(0, Math.min(1, state.progresso));
    update();
  };
  const onState = (event: CustomEvent<Estado>): void => setState(event.detail);
  const onReady = (): void => { if (window.rovMotor) setState(window.rovMotor.estado()); };
  const observer = new IntersectionObserver((entries) => { visible = entries.some((entry) => entry.isIntersecting); update(); });
  resize();
  observer.observe(root);
  window.addEventListener('resize', resize);
  window.addEventListener('rov:estado', onState);
  window.addEventListener('rov:pronto', onReady);
  reduced.addEventListener('change', update);
  onReady();
  return { destroy() { observer.disconnect(); window.removeEventListener('resize', resize); window.removeEventListener('rov:estado', onState); window.removeEventListener('rov:pronto', onReady); reduced.removeEventListener('change', update); svg.remove(); } };
}
