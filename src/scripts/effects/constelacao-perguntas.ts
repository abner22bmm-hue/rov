// v18 (D) — "Constelação" das Perguntas: posiciona as estrelas e o fio de src/components/ui/ConstelacaoPerguntas.astro.
// Cada estrela fica no centro da sua pergunta, numa faixa estreita à esquerda das caixas; um fio de 1 px liga as estrelas em
// zigue-zague (as constelações do vídeo não são retas). A pergunta aberta acende a estrela em laranja.
//
// As caixas das perguntas andam em parallax (faq-parallax.ts: ±20 px, velocidades diferentes), então as posições são relidas a
// cada quadro enquanto a lista está na tela — só leitura de retângulos e, quando algo mudou, a escrita de atributos SVG (9
// retângulos e ~16 atributos por quadro, sem layout forçado depois de escrever). Fora da tela não há trabalho nenhum.
// Movimento reduzido: sem parallax e sem brilho; as posições só são refeitas quando a lista muda de tamanho ou de pergunta aberta.
import gsap from 'gsap';

/** Posição horizontal de cada estrela dentro da faixa (0 = borda esquerda, 1 = a direita), em zigue-zague. */
const FRACOES = [0.66, 0.26, 0.74, 0.34, 0.78, 0.24, 0.7, 0.38];
const EPS = 0.05;

export function init(root: HTMLElement): { destroy(): void } {
  const svg = root.querySelector<SVGSVGElement>('svg[data-constelacao]');
  const itens = Array.from(root.querySelectorAll<HTMLDetailsElement>('details'));
  const estrelas = svg ? Array.from(svg.querySelectorAll<SVGGElement>('[data-estrela]')) : [];
  const fio = svg?.querySelector<SVGPolylineElement>('[data-fio]') ?? null;
  const n = Math.min(itens.length, estrelas.length);
  if (!svg || !fio || n === 0) return { destroy() {} };

  const resumos = itens.slice(0, n).map((d) => d.querySelector<HTMLElement>('summary'));
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  const anterior: number[] = new Array(2 * n).fill(Number.NaN);
  let noTicker = false;
  let visivel = false;
  let destruido = false;

  const sincronizarAbertas = (): void => {
    for (let i = 0; i < n; i++) estrelas[i]!.classList.toggle('constelacao__estrela--aberta', itens[i]!.open);
  };

  const desenhar = (): void => {
    if (destruido) return;
    const caixa = svg.getBoundingClientRect();
    if (caixa.width < 1) return;
    let mudou = false;
    const atuais: number[] = [];
    for (let i = 0; i < n; i++) {
      const r = resumos[i]?.getBoundingClientRect();
      if (!r) return;
      atuais.push(FRACOES[i % FRACOES.length]! * caixa.width, r.top + r.height / 2 - caixa.top);
    }
    for (let k = 0; k < atuais.length; k++) {
      if (!(Math.abs(atuais[k]! - anterior[k]!) < EPS)) { mudou = true; break; }
    }
    if (!mudou) return;
    const pontos: string[] = [];
    for (let i = 0; i < n; i++) {
      const x = atuais[2 * i]!.toFixed(1);
      const y = atuais[2 * i + 1]!.toFixed(1);
      estrelas[i]!.setAttribute('transform', `translate(${x} ${y})`);
      pontos.push(`${x},${y}`);
      anterior[2 * i] = atuais[2 * i]!;
      anterior[2 * i + 1] = atuais[2 * i + 1]!;
    }
    fio.setAttribute('points', pontos.join(' '));
    svg.setAttribute('data-pronto', '');
  };

  const ligarTicker = (): void => {
    const deveRodar = visivel && !reduzido.matches;
    if (deveRodar && !noTicker) { gsap.ticker.add(desenhar); noTicker = true; }
    else if (!deveRodar && noTicker) { gsap.ticker.remove(desenhar); noTicker = false; }
  };

  const aoMudarVisibilidade = (entradas: IntersectionObserverEntry[]): void => {
    const ultima = entradas[entradas.length - 1];
    if (!ultima) return;
    visivel = ultima.isIntersecting;
    if (visivel) svg.setAttribute('data-visivel', '');
    else svg.removeAttribute('data-visivel');
    ligarTicker();
    if (visivel) desenhar();
  };

  const aoAbrirOuFechar = (): void => {
    sincronizarAbertas();
    desenhar();
  };

  const observador = new IntersectionObserver(aoMudarVisibilidade, { rootMargin: '120px 0px' });
  const redimensionamento = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => desenhar());
  observador.observe(root);
  redimensionamento?.observe(root);
  itens.forEach((d) => d.addEventListener('toggle', aoAbrirOuFechar));
  reduzido.addEventListener('change', ligarTicker);
  void document.fonts?.ready.then(() => desenhar());

  sincronizarAbertas();
  desenhar();

  return {
    destroy() {
      destruido = true;
      observador.disconnect();
      redimensionamento?.disconnect();
      itens.forEach((d) => d.removeEventListener('toggle', aoAbrirOuFechar));
      reduzido.removeEventListener('change', ligarTicker);
      if (noTicker) gsap.ticker.remove(desenhar);
      noTicker = false;
      svg.removeAttribute('data-pronto');
      svg.removeAttribute('data-visivel');
      fio.setAttribute('points', '');
      estrelas.forEach((g) => {
        g.removeAttribute('transform');
        g.classList.remove('constelacao__estrela--aberta');
      });
    },
  };
}
