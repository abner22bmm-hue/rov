import { trilhaS1 } from '../../config/trilha-s1';
import type { Estado } from '../engine/linha-do-tempo';

const NS = 'http://www.w3.org/2000/svg';
const CAUDA = 40; // extensão do rastro em quadros: cauda que se apaga atrás da andorinha
const SUB = 8; // subdivisões Catmull-Rom por trecho entre pontos medidos
const ULTIMO_QUADRO = trilhaS1[trilhaS1.length - 1]?.quadro ?? 144;

interface Amostra { q: number; x: number; y: number }

// Catmull-Rom uniforme sobre os pontos medidos, em fração do quadro; q = índice de quadro interpolado.
function densificar(): Amostra[] {
  const p = trilhaS1;
  const out: Amostra[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!;
    for (let s = 0; s < SUB; s++) {
      const t = s / SUB, t2 = t * t, t3 = t2 * t;
      const cr = (v0: number, v1: number, v2: number, v3: number): number =>
        0.5 * (2 * v1 + (-v0 + v2) * t + (2 * v0 - 5 * v1 + 4 * v2 - v3) * t2 + (-v0 + 3 * v1 - 3 * v2 + v3) * t3);
      out.push({ q: b.quadro + (c.quadro - b.quadro) * t, x: cr(a.x, b.x, c.x, d.x), y: cr(a.y, b.y, c.y, d.y) });
    }
  }
  const last = p[p.length - 1]!;
  out.push({ q: last.quadro, x: last.x, y: last.y });
  return out;
}

export function init(root: HTMLElement, _options?: Partial<Record<string, never>>): { destroy(): void } {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || trilhaS1.length < 2) return { destroy() {} };

  const id = `rastro-${Math.random().toString(36).slice(2, 8)}`;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  Object.assign(svg.style, {
    position: 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: 'calc(var(--z-canvas) + 1)',
    opacity: '0',
    transition: 'opacity var(--dur-med) var(--ease-out)',
    contain: 'strict',
  });
  const defs = document.createElementNS(NS, 'defs');
  const grad = document.createElementNS(NS, 'linearGradient');
  grad.setAttribute('id', id);
  grad.setAttribute('gradientUnits', 'userSpaceOnUse');
  for (const [offset, op] of [['0', '0'], ['0.55', '0.45'], ['1', '1']] as const) {
    const stop = document.createElementNS(NS, 'stop');
    stop.setAttribute('offset', offset);
    stop.style.stopColor = 'var(--orange)';
    stop.style.stopOpacity = op;
    grad.appendChild(stop);
  }
  defs.appendChild(grad);
  svg.appendChild(defs);
  const glow = document.createElementNS(NS, 'path');
  const line = document.createElementNS(NS, 'path');
  for (const path of [glow, line]) {
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', `url(#${id})`);
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(path);
  }
  glow.setAttribute('stroke-width', '9');
  glow.setAttribute('opacity', '0.28');
  line.setAttribute('stroke-width', '2.5');
  root.appendChild(svg);

  const amostras = densificar();
  let tela: { x: number; y: number }[] = [];
  let progress = 0;
  let active = false;
  let visible = true;
  let resizeRaf = 0;
  let ultimaOpacidade = '0';
  let focus: [number, number] = [0.62, 0.45];

  const lerFoco = (): void => {
    const cap = window.rovMotor?.manifest.chapters.find((c) => c.id === 'S1');
    if (cap) focus = [cap.focus[0], cap.focus[1]];
  };

  const definirOpacidade = (valor: string): void => {
    if (valor === ultimaOpacidade) return;
    ultimaOpacidade = valor;
    svg.style.opacity = valor;
  };

  // Mesma conta do Pintor.cobrir (modo cover + focus, zoom 1): fração do quadro -> pixel da tela.
  const resize = (): void => {
    const w = document.documentElement.clientWidth, h = document.documentElement.clientHeight;
    const fw = 1440, fh = 810;
    const s = Math.max(w / fw, h / fh);
    const dw = fw * s, dh = fh * s;
    const dx = Math.min(0, Math.max(w - dw, w / 2 - focus[0] * dw));
    const dy = Math.min(0, Math.max(h - dh, h / 2 - focus[1] * dh));
    tela = amostras.map((a) => ({ x: dx + a.x * dw, y: dy + a.y * dh }));
    update();
  };

  const agendarResize = (): void => {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      resize();
    });
  };

  const update = (): void => {
    if (reduced.matches || document.hidden) {
      definirOpacidade('0');
      return;
    }
    definirOpacidade(active && visible && progress > 0.004 ? '1' : '0');
    if (!active || tela.length < 2) return;
    const qAtual = progress * ULTIMO_QUADRO;
    // último índice de amostra com q <= qAtual (busca binária)
    let lo = 0, hi = amostras.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (amostras[mid]!.q <= qAtual) lo = mid; else hi = mid - 1;
    }
    const a = amostras[lo]!, ta = tela[lo]!;
    const nx = amostras[Math.min(lo + 1, amostras.length - 1)]!, tn = tela[Math.min(lo + 1, tela.length - 1)]!;
    const f = nx.q > a.q ? Math.min(1, (qAtual - a.q) / (nx.q - a.q)) : 0;
    const hx = ta.x + (tn.x - ta.x) * f, hy = ta.y + (tn.y - ta.y) * f;
    let ini = 0;
    while (ini < lo && amostras[ini]!.q < qAtual - CAUDA) ini++;
    const t0 = tela[ini]!;
    let d = `M${t0.x.toFixed(1)} ${t0.y.toFixed(1)}`;
    for (let i = ini + 1; i <= lo; i++) d += `L${tela[i]!.x.toFixed(1)} ${tela[i]!.y.toFixed(1)}`;
    d += `L${hx.toFixed(1)} ${hy.toFixed(1)}`;
    line.setAttribute('d', d);
    glow.setAttribute('d', d);
    grad.setAttribute('x1', t0.x.toFixed(1));
    grad.setAttribute('y1', t0.y.toFixed(1));
    grad.setAttribute('x2', hx.toFixed(1));
    grad.setAttribute('y2', hy.toFixed(1));
  };

  const setState = (state: Estado): void => {
    active = state.tipo === 'viagem' && state.trecho.id === 'S1';
    // O progresso vem do quadro realmente desenhado (rov:quadro); este é só o valor inicial.
    if (state.tipo === 'viagem' && active && progress === 0) progress = Math.max(0, Math.min(1, state.progresso));
    update();
  };
  const onState = (event: CustomEvent<Estado>): void => setState(event.detail);
  const onReady = (): void => {
    lerFoco();
    resize();
    if (window.rovMotor) setState(window.rovMotor.estado());
  };
  const observer = new IntersectionObserver((entries) => { visible = entries.some((entry) => entry.isIntersecting); update(); });
  observer.observe(root);
  lerFoco();
  resize();
  window.addEventListener('resize', agendarResize, { passive: true });
  document.addEventListener('visibilitychange', update);
  window.addEventListener('rov:estado', onState);
  const onQuadro = (e: CustomEvent<{ trecho: string; quadro: number }>): void => {
    if (e.detail.trecho !== 'S1') return;
    progress = Math.max(0, Math.min(1, e.detail.quadro / ULTIMO_QUADRO));
    update();
  };
  window.addEventListener('rov:quadro', onQuadro);
  window.addEventListener('rov:pronto', onReady);
  reduced.addEventListener('change', update);
  if (window.rovMotor) onReady();
  return {
    destroy() {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      observer.disconnect();
      window.removeEventListener('resize', agendarResize);
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('rov:estado', onState);
      window.removeEventListener('rov:quadro', onQuadro);
      window.removeEventListener('rov:pronto', onReady);
      reduced.removeEventListener('change', update);
      svg.remove();
    },
  };
}
