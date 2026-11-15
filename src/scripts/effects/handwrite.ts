interface Opcoes {
  duracao: number;
}

/** Revela o texto da esquerda para a direita via janela composta (sem repaint de clip-path). */
export function init(root: HTMLElement, options?: Partial<Opcoes>): { destroy(): void } {
  const duracao = options?.duracao ?? 1100;
  const propriedades = ['display', 'position', 'padding-bottom'] as const;
  const anteriores = propriedades.map((p) => [p, root.style.getPropertyValue(p), root.style.getPropertyPriority(p)] as const);

  const janela = document.createElement('span');
  janela.className = 'rov-escrita-janela';
  const conteudo = document.createElement('span');
  conteudo.className = 'rov-escrita-conteudo';
  while (root.firstChild) conteudo.appendChild(root.firstChild);
  janela.appendChild(conteudo);
  root.appendChild(janela);

  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 120 12');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.style.cssText = 'position:absolute;bottom:0;left:8%;width:84%;height:.12em;overflow:visible;pointer-events:none;color:var(--orange);transform-origin:left center;';
  const traco = document.createElementNS(ns, 'path');
  traco.setAttribute('d', 'M3 8 Q34 2 62 6 T117 4');
  traco.setAttribute('fill', 'none');
  traco.setAttribute('stroke', 'currentColor');
  traco.setAttribute('stroke-width', '2');
  traco.setAttribute('stroke-linecap', 'round');
  svg.append(traco);
  root.append(svg);

  root.style.display = 'inline-block';
  root.style.position = 'relative';
  root.style.paddingBottom = '.12em';

  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  let observador: IntersectionObserver | undefined;
  let animacoes: Animation[] = [];
  let iniciou = false;
  let visivel = false;
  let concluido = false;
  let destruido = false;

  const limparCamadas = (limparJanela: boolean, limparTraco: boolean): void => {
    if (limparJanela) {
      janela.style.removeProperty('transform');
      janela.style.removeProperty('will-change');
      conteudo.style.removeProperty('transform');
      conteudo.style.removeProperty('will-change');
    }
    if (limparTraco) {
      svg.style.removeProperty('transform');
      svg.style.removeProperty('will-change');
    }
  };

  const finalizar = (): void => {
    concluido = true;
    iniciou = true;
    observador?.disconnect();
    document.removeEventListener('visibilitychange', sincronizar);
    animacoes.forEach((a) => a.cancel());
    animacoes = [];
    limparCamadas(true, true);
  };

  const sincronizar = (): void => {
    if (destruido || concluido || !iniciou) return;
    const rodar = visivel && !document.hidden && !reduzido.matches;
    for (const a of animacoes) {
      if (a.playState === 'finished' || a.playState === 'idle') continue;
      if (rodar) a.play();
      else a.pause();
    }
  };

  const aoMovimento = (): void => {
    if (reduzido.matches) finalizar();
  };

  if (reduzido.matches || !('IntersectionObserver' in window) || !janela.animate) {
    finalizar();
  } else {
    janela.style.transform = 'translate3d(-100%, 0, 0)';
    conteudo.style.transform = 'translate3d(100%, 0, 0)';
    svg.style.transform = 'scaleX(0)';

    observador = new IntersectionObserver(([entrada]) => {
      if (!entrada || destruido || concluido) return;
      visivel = entrada.isIntersecting;
      if (visivel && !iniciou) {
        iniciou = true;
        janela.style.willChange = 'transform';
        conteudo.style.willChange = 'transform';
        svg.style.willChange = 'transform';

        const animJanela = janela.animate([
          { transform: 'translate3d(-100%, 0, 0)', offset: 0 },
          { transform: 'translate3d(-77%, 0, 0)', offset: 0.19 },
          { transform: 'translate3d(-62%, 0, 0)', offset: 0.43 },
          { transform: 'translate3d(-24%, 0, 0)', offset: 0.69 },
          { transform: 'translate3d(0%, 0, 0)', offset: 1 },
        ], { duration: duracao, easing: 'ease-in-out', fill: 'forwards' });

        const animConteudo = conteudo.animate([
          { transform: 'translate3d(100%, 0, 0)', offset: 0 },
          { transform: 'translate3d(77%, 0, 0)', offset: 0.19 },
          { transform: 'translate3d(62%, 0, 0)', offset: 0.43 },
          { transform: 'translate3d(24%, 0, 0)', offset: 0.69 },
          { transform: 'translate3d(0%, 0, 0)', offset: 1 },
        ], { duration: duracao, easing: 'ease-in-out', fill: 'forwards' });

        const animTraco = svg.animate([
          { transform: 'scaleX(0)' },
          { transform: 'scaleX(1)' },
        ], { delay: duracao, duration: 400, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });

        let escritaRestante = 2;
        const aoConcluirEscrita = (): void => {
          if (destruido) return;
          if (--escritaRestante > 0) return;
          limparCamadas(true, false);
          animJanela.cancel();
          animConteudo.cancel();
        };
        animJanela.onfinish = aoConcluirEscrita;
        animConteudo.onfinish = aoConcluirEscrita;
        animTraco.onfinish = () => {
          if (destruido) return;
          concluido = true;
          limparCamadas(false, true);
          animTraco.cancel();
          observador?.disconnect();
          document.removeEventListener('visibilitychange', sincronizar);
        };

        animacoes = [animJanela, animConteudo, animTraco];
      }
      sincronizar();
    });
    observador.observe(root);
    document.addEventListener('visibilitychange', sincronizar);
  }
  reduzido.addEventListener('change', aoMovimento);

  return {
    destroy() {
      if (destruido) return;
      destruido = true;
      observador?.disconnect();
      document.removeEventListener('visibilitychange', sincronizar);
      reduzido.removeEventListener('change', aoMovimento);
      animacoes.forEach((a) => a.cancel());
      animacoes = [];
      svg.remove();
      while (conteudo.firstChild) root.insertBefore(conteudo.firstChild, janela);
      janela.remove();
      anteriores.forEach(([p, valor, prioridade]) => {
        if (valor) root.style.setProperty(p, valor, prioridade);
        else root.style.removeProperty(p);
      });
    },
  };
}
