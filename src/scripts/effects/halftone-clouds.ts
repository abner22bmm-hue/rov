export interface Opcoes {
  densidade: number;
  espacamento: number;
  borda: 'base' | 'topo';
  deriva: number;
  /** Divisor de seção: some também na borda externa (sem corte reto), com o pico perto dela. */
  suave: boolean;
}

interface Ponto {
  x: number;
  y: number;
  escala: number;
  fase1: number;
  fase2: number;
  fase3: number;
}

function numero(valor: unknown, padrao: number): number {
  if (valor === undefined || valor === '') return padrao;
  const n = Number(valor);
  return Number.isFinite(n) ? n : padrao;
}

/** Campo suave determinístico: desloca a densidade, mantendo a grade hexagonal estável. */
function raio(p: Ponto, derivaX: number, t1: number, t2: number, t3: number): number {
  const x = p.x - derivaX;
  const ruido = 0.5
    + 0.24 * Math.sin(x / 125 + p.fase1 + t1)
    + 0.16 * Math.sin(x / 57 - p.fase2 - t2)
    + 0.1 * Math.cos(x / 230 + p.fase3 + t3);
  return p.escala * ruido;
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
  let medidaPendente = true;
  let largura = 0;
  let altura = 0;
  let dprAtual = 0;
  let pontos: Ponto[] = [];
  let cor = '';
  let raf = 0;
  let rafMedida = 0;
  let anterior: number | null = null;
  let tempo = 0;
  let ultimaPintura = -Infinity;

  function desenhar(): void {
    if (!ctx || !largura || !altura) return;
    const t = reduzido ? 0 : tempo;
    const derivaX = t * op.deriva;
    const t1 = t * 0.12;
    const t2 = t * 0.09;
    const t3 = t * 0.07;

    ctx.clearRect(0, 0, largura, altura);
    ctx.fillStyle = cor;
    ctx.beginPath();
    for (let i = 0; i < pontos.length; i++) {
      const p = pontos[i]!;
      const r = raio(p, derivaX, t1, t2, t3);
      if (r <= 0.05) continue;
      ctx.moveTo(p.x + r, p.y);
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  function medir(): void {
    if (destruido || !ctx) return;
    if (!visivel && !reduzido) {
      medidaPendente = true;
      return;
    }
    medidaPendente = false;

    const novaLargura = root.clientWidth;
    const novaAltura = root.clientHeight;
    const novoDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (!cor) cor = getComputedStyle(document.documentElement).getPropertyValue('--cloud').trim();

    if (novaLargura === largura && novaAltura === altura && novoDpr === dprAtual && pontos.length > 0) {
      if (reduzido || visivel) desenhar();
      return;
    }

    largura = novaLargura;
    altura = novaAltura;
    dprAtual = novoDpr;

    const targetW = Math.round(largura * novoDpr);
    const targetH = Math.round(altura * novoDpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.setTransform(novoDpr, 0, 0, novoDpr, 0, 0);
    }

    // Pré-calcula a grade estática de pontos (e termos invariantes em y) apenas quando a geometria muda.
    pontos = [];
    if (largura && altura) {
      const passoY = (op.espacamento * Math.sqrt(3)) / 2;
      const baseEscala = op.espacamento * 0.48 * op.densidade;
      for (let linha = 0, y = 0; y <= altura; linha++, y += passoY) {
        const distancia = op.borda === 'base' ? 1 - y / altura : y / altura;
        let queda = (1 - distancia) ** 1.5;
        if (op.suave) {
          const t = Math.min(1, Math.max(0, distancia));
          const borda = Math.min(1, t / 0.28);
          queda *= borda * borda * (3 - 2 * borda);
        }
        const escala = baseEscala * queda;
        if (escala <= 0.05) continue;
        const fase1 = Math.sin(y / 85);
        const fase2 = y / 91;
        const fase3 = y / 43;
        for (let x = ((linha % 2) * op.espacamento) / 2; x <= largura; x += op.espacamento) {
          pontos.push({ x, y, escala, fase1, fase2, fase3 });
        }
      }
    }
    if (reduzido || visivel) desenhar();
  }

  function agendarMedida(): void {
    if (destruido || rafMedida) return;
    rafMedida = requestAnimationFrame(() => {
      rafMedida = 0;
      medir();
    });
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
    if (!destruido && visivel && medidaPendente && !document.hidden) medir();
    if (!destruido && !reduzido && visivel && !document.hidden) raf = requestAnimationFrame(quadro);
  }

  function aoMovimento(): void {
    reduzido = consulta.matches;
    sincronizar();
    if (reduzido) {
      if (medidaPendente || pontos.length === 0) medir();
      else desenhar();
    }
  }

  const resize = new ResizeObserver(agendarMedida);
  const intersecao = new IntersectionObserver((entradas) => {
    visivel = entradas.some((entrada) => entrada.isIntersecting);
    sincronizar();
  });
  medir();
  resize.observe(root);
  intersecao.observe(root);
  consulta.addEventListener('change', aoMovimento);
  document.addEventListener('visibilitychange', sincronizar);

  return {
    destroy() {
      if (destruido) return;
      destruido = true;
      parar();
      cancelAnimationFrame(rafMedida);
      resize.disconnect();
      intersecao.disconnect();
      consulta.removeEventListener('change', aoMovimento);
      document.removeEventListener('visibilitychange', sincronizar);
      canvas.remove();
      pontos = [];
    },
  };
}
