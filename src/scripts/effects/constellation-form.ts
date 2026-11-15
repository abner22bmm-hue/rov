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
  const bird = element('circle', { cx: '0', cy: '0', r: '3', fill: 'var(--orange)', opacity: '0' });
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
  let medidaPendente = true;
  let rafLayout = 0;
  let ultimoModo = '';
  let ultimoSvgKey = '';
  const animations = new Set<gsap.core.Animation>();
  let flight: gsap.core.Timeline | undefined;
  let pending: Promise<void> | undefined;
  let finish: (() => void) | undefined;

  const podeAnimar = (): boolean => visible && !document.hidden;

  const track = (animation: gsap.core.Animation): void => {
    animations.add(animation);
    animation.eventCallback('onComplete', () => animations.delete(animation));
    animation.eventCallback('onInterrupt', () => animations.delete(animation));
    if (!podeAnimar()) animation.pause();
  };

  const stopFlight = (): void => {
    flight?.kill();
    if (flight) animations.delete(flight);
    flight = undefined;
    bird.style.willChange = '';
    gsap.set(bird, { opacity: 0, clearProps: 'transform' });
    finish?.();
    finish = undefined;
    pending = undefined;
  };

  const update = (animate = true): void => {
    const ativo = podeAnimar();
    inputs.forEach((input, index) => {
      const next = !!input && input.value.trim().length > 0 && input.checkValidity()
        && (input.name !== 'whatsapp' || /^\d{10,11}$/.test(input.value.replace(/\D/g, '')));
      const changed = next !== valid[index];
      valid[index] = next;
      checks[index]!.hidden = !reduced.matches || !next;
      const star = stars[index]!;
      star.style.setProperty('fill', next ? 'var(--orange)' : 'var(--fg-soft)');
      if (changed && !reduced.matches && animate && ativo) {
        gsap.killTweensOf(star);
        star.style.willChange = 'transform';
        const tween = gsap.fromTo(
          star,
          { scale: 1, transformOrigin: '50% 50%', force3D: true },
          {
            scale: next ? 1.25 : 1,
            duration: 0.18,
            ease: 'power3.out',
            repeat: next ? 1 : 0,
            yoyo: next,
            force3D: true,
            onComplete: () => { star.style.willChange = ''; },
            onInterrupt: () => { star.style.willChange = ''; },
          },
        );
        track(tween);
      }
      const line = lines[index];
      if (line) {
        gsap.killTweensOf(line.reveal);
        if (!reduced.matches && animate && ativo) {
          track(gsap.to(line.reveal, { attr: { 'stroke-dashoffset': next ? 0 : 100 }, duration: 0.3, ease: 'power3.out' }));
        } else {
          line.reveal.setAttribute('stroke-dashoffset', next ? '0' : '100');
        }
      }
    });
  };

  const originalPadding = root.style.paddingLeft;

  const aplicarEstrutura = (): boolean => {
    const modo = `${mobile.matches ? 'm' : 'd'}:${reduced.matches ? 'r' : 'a'}`;
    if (modo === ultimoModo) return false;
    ultimoModo = modo;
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
      svg.style.position = 'absolute';
      svg.style.left = '0';
      svg.style.top = '0';
      svg.style.width = '24px';
      svg.style.height = '100%';
    }
    svg.style.display = reduced.matches ? 'none' : 'block';
    medidaPendente = true;
    return true;
  };

  const medirELayout = (forcar = false): void => {
    if (destroyed) return;
    if (reduced.matches) {
      medidaPendente = false;
      update(false);
      return;
    }
    if (!forcar && (!visible || document.hidden)) {
      medidaPendente = true;
      return;
    }

    // Fase 1: TODAS as leituras de layout em lote antes de qualquer escrita no SVG/DOM.
    const bounds = svg.getBoundingClientRect();
    const rects = fields.map((field) => field.getBoundingClientRect());
    if (bounds.width === 0 && bounds.height === 0) {
      medidaPendente = true;
      return;
    }
    medidaPendente = false;

    const novosPontos = rects.map((rect, index) => (
      mobile.matches
        ? { x: (bounds.width * (index + 1)) / (fields.length + 1), y: 12 }
        : { x: 12, y: rect.top - bounds.top + rect.height / 2 }
    ));

    const chave = novosPontos.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('|');
    points = novosPontos;

    // Fase 2: escritas no SVG apenas se as posições realmente mudaram.
    if (chave !== ultimoSvgKey) {
      ultimoSvgKey = chave;
      points.forEach((point, index) => stars[index]?.setAttribute('transform', `translate(${point.x} ${point.y})`));
      lines.forEach(({ line, reveal }, index) => {
        const a = points[index]!;
        const b = points[index + 1]!;
        const d = `M${a.x} ${a.y} L${b.x} ${b.y}`;
        line.setAttribute('d', d);
        reveal.setAttribute('d', d);
      });
    }
    update(false);
  };

  const agendarLayout = (): void => {
    if (destroyed || rafLayout) return;
    rafLayout = requestAnimationFrame(() => {
      rafLayout = 0;
      medirELayout();
    });
  };

  const aoTrocarModo = (): void => {
    if (destroyed) return;
    aplicarEstrutura();
    agendarLayout();
  };

  const sincronizarVisibilidade = (): void => {
    if (destroyed) return;
    const ativo = podeAnimar();
    animations.forEach((animation) => (ativo ? animation.resume() : animation.pause()));
    if (ativo && medidaPendente) agendarLayout();
  };

  const onInput = (): void => update();
  const onReset = (): void => { queueMicrotask(() => { if (!destroyed) update(false); }); };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    sincronizarVisibilidade();
  });
  const resize = new ResizeObserver(agendarLayout);

  root.addEventListener('input', onInput);
  root.addEventListener('change', onInput);
  root.addEventListener('reset', onReset);
  reduced.addEventListener('change', aoTrocarModo);
  mobile.addEventListener('change', aoTrocarModo);
  document.addEventListener('visibilitychange', sincronizarVisibilidade);

  aplicarEstrutura();
  if (reduced.matches) update(false);
  else agendarLayout();

  resize.observe(root);
  fields.forEach((field) => resize.observe(field));
  observer.observe(root);

  const instance: Instancia = {
    enviar() {
      if (destroyed || reduced.matches) return Promise.resolve();
      if (points.length < 3) medirELayout(true);
      if (points.length < 3) return Promise.resolve();
      if (pending) return pending;
      pending = new Promise<void>((resolve) => { finish = resolve; });
      bird.style.willChange = 'transform, opacity';
      gsap.set(bird, { x: points[0]!.x, y: points[0]!.y, opacity: 1, force3D: true });
      flight = gsap.timeline({ paused: !podeAnimar(), onComplete: stopFlight });
      const duration = Math.max(0, options.duracaoEnvio ?? 900) / 2000;
      flight
        .to(bird, { x: points[1]!.x, y: points[1]!.y, duration, ease: 'none', force3D: true })
        .to(bird, { x: points[2]!.x, y: points[2]!.y, duration, ease: 'none', force3D: true });
      animations.add(flight);
      return pending;
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafLayout);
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
      reduced.removeEventListener('change', aoTrocarModo);
      mobile.removeEventListener('change', aoTrocarModo);
      document.removeEventListener('visibilitychange', sincronizarVisibilidade);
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
