// Nuvens de meio-tom do modo placeholder (MOTION.md, "Modo placeholder", efeito 3): pontinhos em --cloud que
// atravessam a tela durante a viagem de um trecho sem vídeo, subindo conforme o scroll.
//
// Custo: a "folha" (largura da tela × 2 alturas, em px CSS) é desenhada uma vez por tamanho de tela, de
// preferência no tempo ocioso; em cada quadro o motor só recorta e desloca a folha (um drawImage).

const ESPACO = 13; // px CSS entre pontos (grade hexagonal)
const COR = '#FDFDFE'; // --cloud

export class NuvensMeioTom {
  private folha: HTMLCanvasElement | null = null;
  private chave = '';

  /** Folha para uma tela de `largura` × `altura` px CSS (gera na primeira vez ou quando o tamanho muda). */
  preparar(largura: number, altura: number): HTMLCanvasElement | null {
    const l = Math.round(largura);
    const a = Math.round(altura);
    const chave = `${l}x${a}`;
    if (this.folha && this.chave === chave) return this.folha;
    if (l < 1 || a < 1) return null;
    const folha = this.folha ?? document.createElement('canvas');
    folha.width = l;
    folha.height = a * 2;
    const ctx = folha.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, folha.width, folha.height);
    ctx.fillStyle = COR;
    ctx.beginPath();
    const passoY = ESPACO * 0.866;
    let linha = 0;
    for (let y = 0; y < a * 2; y += passoY, linha++) {
      const desloc = linha % 2 ? ESPACO / 2 : 0;
      for (let x = desloc; x < l + ESPACO; x += ESPACO) {
        const r = ESPACO * 0.46 * densidade(x, y, a);
        if (r < 0.5) continue;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
    }
    ctx.fill();
    this.folha = folha;
    this.chave = chave;
    return folha;
  }

  liberar(): void {
    if (this.folha) this.folha.width = this.folha.height = 0;
    this.folha = null;
    this.chave = '';
  }
}

/**
 * Densidade 0–1 numa folha de altura 2A: uma camada larga no meio (y ≈ A, que cruza o centro da tela na metade
 * da viagem) e duas mais finas (≈ 0,38A e 1,62A). Contorno ondulado e miolo irregular, como nuvem.
 */
function densidade(x: number, y: number, a: number): number {
  const ondula = (fase: number): number => Math.sin(x / 210 + fase) * 0.07 + Math.sin(x / 83 + fase * 1.7) * 0.03;
  const banda = (centro: number, meia: number): number => {
    const d = (y / a - centro - ondula(centro * 5)) / meia;
    return Math.exp(-d * d);
  };
  const envelope = Math.max(banda(1, 0.16), 0.75 * banda(0.38, 0.09), 0.75 * banda(1.62, 0.09));
  const ruido =
    0.5 + 0.24 * Math.sin(x / 125 + Math.sin(y / 85)) + 0.16 * Math.sin(x / 57 - y / 91) + 0.1 * Math.cos(x / 230 + y / 43);
  const t = Math.min(1, Math.max(0, (envelope * (0.55 + ruido) - 0.45) / 0.5));
  return t * t * (3 - 2 * t);
}
