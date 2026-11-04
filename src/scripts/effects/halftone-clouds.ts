export interface Opcoes {
  densidade: number;
  espacamento: number;
  borda: 'base' | 'topo';
  deriva: number;
  /** Divisor de seção: some também na borda externa (sem corte reto), com o pico perto dela. */
  suave: boolean;
}

interface Ponto { x: number; y: number; queda: number }

function numero(valor: unknown, padrao: number): number {
  if (valor === undefined || valor === '') return padrao;
  const n = Number(valor);
  return Number.isFinite(n) ? n : padrao;
}

/** Campo suave determinístico: desloca a densidade, mantendo a grade hexagonal estável. */
function raio(p: Ponto, tempo: number, op: Opcoes): number {
  const x = p.x - tempo * op.deriva;
  const ruido = 0.5
    + 0.24 * Math.sin(x / 125 + Math.sin(p.y / 85) + tempo * 0.12)
    + 0.16 * Math.sin(x / 57 - p.y / 91 - tempo * 0.09)
    + 0.1 * Math.cos(x / 230 + p.y / 43 + tempo * 0.07);
  return op.espacamento * 0.48 * op.densidade * p.queda * ruido;
}

export function init(root: HTMLElement, options: Partial<Opcoes> = {}): { destroy(): void } {
  const op: Opcoes = {
    densidade: Math.max(0, Math.min(1, numero(options.densidade ?? root.dataset.densidade, 0.6))),
    // Evita uma grade patológica com milhões de pontos em entradas inválidas.
    espacamento: Math.max(4, numero(options.espacamento ?? root.dataset.espacamento, 14)),
    borda: (options.borda ?? root.dataset.borda) === 'topo' ? 'topo' : 'base',
    deriva: numero(options.deriva ?? root.dataset.deriva, 6),
    suave: options.suave !== undefined ? Boolean(options.suave) : root.dataset.suave !== undefined,
  };
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
  const ctx = canvas.getContext('2d');
  if (!ctx) return { destroy() {} };
  root.append(canvas);

  const consulta = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduzido = consulta.matches;
  let visivel = false;
  let destruido = false;
  let largura = 0;
  let altura = 0;
  let pontos: Ponto[] = [];
  let cor = '';
  let raf = 0;
  let anterior: number | null = null;
  let tempo = 0;
  let ultimaPintura = -Infinity;

  function desenhar(): void {
    if (!ctx || !largura || !altura) return;
    ctx.clearRect(0, 0, largura, altura);
    ctx.fillStyle = cor;
    ctx.beginPath();
    for (const p of pontos) {
      const r = raio(p, reduzido ? 0 : tempo, op);
      if (r <= 0.05) continue;
      ctx.moveTo(p.x + r, p.y);
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  function medir(): void {
    if (destruido || !ctx) return;
    largura = root.clientWidth;
    altura = root.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(largura * dpr);
    canvas.height = Math.round(altura * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cor = getComputedStyle(document.documentElement).getPropertyValue('--cloud').trim();
    pontos = [];
    if (largura && altura) {
      const passoY = op.espacamento * Math.sqrt(3) / 2;
      for (let linha = 0, y = 0; y <= altura; linha++, y += passoY) {
        const distancia = op.borda === 'base' ? 1 - y / altura : y / altura;
        let queda = (1 - distancia) ** 1.5;
        if (op.suave) {
          const t = Math.min(1, Math.max(0, distancia));
          const borda = Math.min(1, t / 0.28);
          queda *= borda * borda * (3 - 2 * borda);
        }
        for (let x = (linha % 2) * op.espacamento / 2; x <= largura; x += op.espacamento) {
          pontos.push({ x, y, queda });
        }
      }
    }
    if (reduzido || visivel) desenhar();
  }

  function parar(): void {
    cancelAnimationFrame(raf);
    raf = 0;
    anterior = null;
    ultimaPintura = -Infinity;
  }

  function quadro(agora: number): void {
    raf = 0;
    if (destruido || reduzido || !visivel || document.hidden) return;
    if (anterior !== null) tempo += (agora - anterior) / 1000;
    anterior = agora;
    if (agora - ultimaPintura >= 1000 / 30) {
      desenhar();
      ultimaPintura = agora;
    }
    raf = requestAnimationFrame(quadro);
  }

  function sincronizar(): void {
    parar();
    if (!destruido && !reduzido && visivel && !document.hidden) raf = requestAnimationFrame(quadro);
  }

  function aoMovimento(): void {
    reduzido = consulta.matches;
    sincronizar();
    if (reduzido) desenhar();
  }

  const resize = new ResizeObserver(medir);
  const intersecao = new IntersectionObserver((entradas) => {
    visivel = entradas.some((entrada) => entrada.isIntersecting);
    sincronizar();
  });
  medir();
  resize.observe(root);
  intersecao.observe(root);
  consulta.addEventListener('change', aoMovimento);
  document.addEventListener('visibilitychange', sincronizar);
  window.addEventListener('resize', medir);

  return {
    destroy() {
      if (destruido) return;
      destruido = true;
      parar();
      resize.disconnect();
      intersecao.disconnect();
      consulta.removeEventListener('change', aoMovimento);
      document.removeEventListener('visibilitychange', sincronizar);
      window.removeEventListener('resize', medir);
      canvas.remove();
      pontos = [];
    },
  };
}
