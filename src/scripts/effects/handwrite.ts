interface Opcoes {
  duracao: number;
}

/** Revela o texto original, sem substituir nem duplicar seu conteúdo. */
export function init(root: HTMLElement, options?: Partial<Opcoes>): { destroy(): void } {
  const duracao = options?.duracao ?? 1100;
  const propriedades = ['display', 'position', 'clip-path', 'padding-bottom'] as const;
  const anteriores = propriedades.map((p) => [p, root.style.getPropertyValue(p), root.style.getPropertyPriority(p)] as const);
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 120 12');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.style.cssText = 'position:absolute;bottom:0;left:8%;width:84%;height:.12em;overflow:visible;pointer-events:none;color:var(--orange)';
  const traco = document.createElementNS(ns, 'path');
  traco.setAttribute('d', 'M3 8 Q34 2 62 6 T117 4');
  traco.setAttribute('fill', 'none');
  traco.setAttribute('stroke', 'currentColor');
  traco.setAttribute('stroke-width', '2');
  traco.setAttribute('stroke-linecap', 'round');
  traco.setAttribute('pathLength', '1');
  traco.style.strokeDasharray = '1';
  svg.append(traco);
  root.append(svg);
  root.style.display = 'inline-block';
  root.style.position = 'relative';
  root.style.paddingBottom = '.12em';

  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  let observador: IntersectionObserver | undefined;
  let animacoes: Animation[] = [];
  let iniciou = false;
  const finalizar = (): void => {
    animacoes.forEach((a) => a.cancel());
    animacoes = [];
    root.style.clipPath = 'inset(0 0 0 0)';
    traco.style.strokeDashoffset = '0';
  };
  const aoMovimento = (): void => {
    if (!reduzido.matches) return;
    iniciou = true;
    observador?.disconnect();
    finalizar();
  };
  if (reduzido.matches || !('IntersectionObserver' in window) || !root.animate) {
    finalizar();
  } else {
    root.style.clipPath = 'inset(0 100% 0 0)';
    traco.style.strokeDashoffset = '1';
    observador = new IntersectionObserver(([entrada]) => {
      if (!entrada) return;
      if (entrada.isIntersecting && !iniciou) {
        iniciou = true;
        animacoes = [root.animate([
          { clipPath: 'inset(0 100% 0 0)', offset: 0 },
          { clipPath: 'inset(0 77% 0 0)', offset: .19 },
          { clipPath: 'inset(0 62% 0 0)', offset: .43 },
          { clipPath: 'inset(0 24% 0 0)', offset: .69 },
          { clipPath: 'inset(0 0 0 0)', offset: 1 },
        ], { duration: duracao, easing: 'ease-in-out', fill: 'forwards' }),
        traco.animate([{ strokeDashoffset: '1' }, { strokeDashoffset: '0' }], {
          delay: duracao, duration: 400, easing: 'ease-out', fill: 'forwards',
        })];
      }
      animacoes.forEach((a) => {
        if (a.playState === 'finished') return;
        if (entrada.isIntersecting) a.play();
        else a.pause();
      });
    });
    observador.observe(root);
  }
  reduzido.addEventListener('change', aoMovimento);
  return { destroy() {
    observador?.disconnect();
    reduzido.removeEventListener('change', aoMovimento);
    animacoes.forEach((a) => a.cancel());
    svg.remove();
    anteriores.forEach(([p, valor, prioridade]) => {
      if (valor) root.style.setProperty(p, valor, prioridade);
      else root.style.removeProperty(p);
    });
  } };
}
