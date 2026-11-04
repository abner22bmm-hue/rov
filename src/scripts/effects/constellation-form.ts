import gsap from 'gsap';

interface Opcoes { duracaoEnvio: number }
interface Instancia { enviar(): Promise<void>; destroy(): void }
const instances = new WeakMap<HTMLElement, Instancia>();
let sequence = 0;
const NS = 'http://www.w3.org/2000/svg';

export function animarEnvio(form: HTMLElement): Promise<void> {
  return instances.get(form)?.enviar() ?? Promise.resolve();
}

export function init(root: HTMLElement, options: Partial<Opcoes> = {}): { destroy(): void } {
  instances.get(root)?.destroy();
  const fields = Array.from(root.querySelectorAll<HTMLElement>('[data-estrela]')).slice(0, 3);
  const inputs = fields.map((field) => field.querySelector('input'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 819px)');
  const original = root.getAttribute('style');
  const fieldStyles = fields.map((field) => field.getAttribute('style'));
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.style.cssText = 'display:block;overflow:visible;pointer-events:none;';
  const element = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string>, parent: Element = svg): SVGElementTagNameMap[K] => {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    parent.append(node);
    return node;
  };
  const id = `rov-constelacao-${++sequence}`;
  const defs = element('defs', {});
  const lines = fields.slice(1).map((_, index) => {
    const mask = element('mask', { id: `${id}-${index}`, maskUnits: 'userSpaceOnUse', x: '-10', y: '-10', width: '2000', height: '2000' }, defs);
    const reveal = element('path', { fill: 'none', stroke: 'white', 'stroke-width': '4', pathLength: '100', 'stroke-dasharray': '100', 'stroke-dashoffset': '100' }, mask);
    const line = element('path', { fill: 'none', stroke: 'var(--orange)', 'stroke-width': '1.5', 'stroke-dasharray': '2 5', mask: `url(#${id}-${index})` });
    return { line, reveal };
  });
  const stars = fields.map(() => element('path', { d: 'M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z', fill: 'var(--fg-soft)' }));
  const bird = element('circle', { r: '3', fill: 'var(--orange)', opacity: '0' });
  const checks = fields.map((field) => {
    const check = document.createElement('span');
    check.textContent = '✓';
    check.setAttribute('aria-hidden', 'true');
    check.style.cssText = 'position:absolute;right:0;top:0;color:var(--fg);font-weight:700;pointer-events:none;';
    field.append(check);
    return check;
  });
  const valid = fields.map(() => false);
  let points: { x: number; y: number }[] = [];
  let visible = false;
  let destroyed = false;
  const animations = new Set<gsap.core.Animation>();
  let flight: gsap.core.Timeline | undefined;
  let pending: Promise<void> | undefined;
  let finish: (() => void) | undefined;
  const track = (animation: gsap.core.Animation): void => {
    animations.add(animation);
    animation.eventCallback('onComplete', () => animations.delete(animation));
    animation.eventCallback('onInterrupt', () => animations.delete(animation));
    if (!visible) animation.pause();
  };
  const stopFlight = (): void => {
    flight?.kill();
    if (flight) animations.delete(flight);
    flight = undefined;
    bird.setAttribute('opacity', '0');
    finish?.();
    finish = undefined;
    pending = undefined;
  };
  const update = (animate = true): void => {
    inputs.forEach((input, index) => {
      const next = !!input && input.value.trim().length > 0 && input.checkValidity()
        && (input.name !== 'whatsapp' || /^\d{10,11}$/.test(input.value.replace(/\D/g, '')));
      const changed = next !== valid[index];
      valid[index] = next;
      checks[index]!.hidden = !reduced.matches || !next;
      const star = stars[index]!;
      star.style.setProperty('fill', next ? 'var(--orange)' : 'var(--fg-soft)');
      if (changed && !reduced.matches && animate && visible) {
        gsap.killTweensOf(star);
        track(gsap.fromTo(star, { scale: 1, transformOrigin: '50% 50%' }, { scale: next ? 1.25 : 1, duration: 0.15, repeat: next ? 1 : 0, yoyo: next }));
      }
      const line = lines[index];
      if (line) {
        gsap.killTweensOf(line.reveal);
        if (!reduced.matches && animate && visible) track(gsap.to(line.reveal, { attr: { 'stroke-dashoffset': next ? 0 : 100 }, duration: 0.3 }));
        else line.reveal.setAttribute('stroke-dashoffset', next ? '0' : '100');
      }
    });
  };
  const layout = (): void => {
    if (destroyed) return;
    stopFlight();
    animations.forEach((animation) => animation.kill());
    animations.clear();
    root.style.position = 'relative';
    root.style.paddingLeft = reduced.matches || mobile.matches ? (originalPadding || '0px') : '2.5rem';
    fields.forEach((field) => { field.style.position = 'relative'; });
    if (mobile.matches) {
      // O botão pode estar dentro de um <fieldset>: insere no pai real dele (senão, no fim do form).
      const botao = root.querySelector<HTMLElement>('button[type="submit"]');
      (botao?.parentElement ?? root).insertBefore(svg, botao);
      svg.style.position = 'relative';
      svg.style.width = '100%';
      svg.style.height = '24px';
      svg.style.left = '';
      svg.style.top = '';
    } else {
      root.append(svg);
      svg.style.cssText += ';position:absolute;left:0;top:0;width:24px;height:100%;';
    }
    svg.style.display = reduced.matches ? 'none' : 'block';
    const bounds = svg.getBoundingClientRect();
    const rects = fields.map((field) => field.getBoundingClientRect());
    points = rects.map((rect, index) => mobile.matches
      ? { x: bounds.width * (index + 1) / (fields.length + 1), y: 12 }
      : { x: 12, y: rect.top - bounds.top + rect.height / 2 });
    points.forEach((point, index) => stars[index]?.setAttribute('transform', `translate(${point.x} ${point.y})`));
    lines.forEach(({ line, reveal }, index) => {
      const a = points[index]!;
      const b = points[index + 1]!;
      const d = `M${a.x} ${a.y} L${b.x} ${b.y}`;
      line.setAttribute('d', d);
      reveal.setAttribute('d', d);
    });
    update(false);
  };
  const originalPadding = root.style.paddingLeft;
  const onInput = (): void => update();
  const onReset = (): void => { queueMicrotask(() => { if (!destroyed) update(false); }); };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    animations.forEach((animation) => visible ? animation.resume() : animation.pause());
  });
  const resize = new ResizeObserver(layout);
  root.addEventListener('input', onInput);
  root.addEventListener('change', onInput);
  root.addEventListener('reset', onReset);
  reduced.addEventListener('change', layout);
  mobile.addEventListener('change', layout);
  layout();
  resize.observe(root);
  fields.forEach((field) => resize.observe(field));
  observer.observe(root);
  const instance: Instancia = {
    enviar() {
      if (destroyed || reduced.matches || points.length < 3) return Promise.resolve();
      if (pending) return pending;
      pending = new Promise<void>((resolve) => { finish = resolve; });
      const point = { ...points[0]! };
      const paint = (): void => { bird.setAttribute('cx', String(point.x)); bird.setAttribute('cy', String(point.y)); };
      paint();
      bird.setAttribute('opacity', '1');
      flight = gsap.timeline({ paused: !visible, onComplete: stopFlight });
      const duration = Math.max(0, options.duracaoEnvio ?? 900) / 2000;
      flight.to(point, { ...points[1]!, duration, ease: 'none', onUpdate: paint })
        .to(point, { ...points[2]!, duration, ease: 'none', onUpdate: paint });
      animations.add(flight);
      return pending;
    },
    destroy() {
      destroyed = true;
      stopFlight();
      animations.forEach((animation) => animation.kill());
      animations.clear();
      stars.forEach((star) => gsap.killTweensOf(star));
      lines.forEach(({ reveal }) => gsap.killTweensOf(reveal));
      observer.disconnect();
      resize.disconnect();
      root.removeEventListener('input', onInput);
      root.removeEventListener('change', onInput);
      root.removeEventListener('reset', onReset);
      reduced.removeEventListener('change', layout);
      mobile.removeEventListener('change', layout);
      svg.remove();
      checks.forEach((check) => check.remove());
      if (original == null) root.removeAttribute('style');
      else root.setAttribute('style', original);
      fields.forEach((field, index) => {
        const style = fieldStyles[index];
        if (style == null) field.removeAttribute('style');
        else field.setAttribute('style', style);
      });
      instances.delete(root);
    },
  };
  instances.set(root, instance);
  return instance;
}
