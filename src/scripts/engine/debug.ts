// Painel de depuração (?debug=1): seção, trecho, quadro, quadros carregados, fps do canvas e modo.
import type { FrameStore } from './frames';
import type { Estado } from './linha-do-tempo';

/** `?semwebgl` força a falta de WebGL (testa o fallback para a transição preta). */
export function semWebglForcado(): boolean {
  try { return new URLSearchParams(location.search).has('semwebgl'); } catch { return false; }
}

/** `?liquida=<estilo>` força um estilo de `motion.transitions.liquida.estilos` em TODAS as faixas (ex.: `fechar-branco`). */
export function estiloForcado(): string | null {
  try { return new URLSearchParams(location.search).get('liquida'); } catch { return null; }
}

export class PainelDebug {
  private readonly el: HTMLElement;
  private quadrosNoSegundo = 0;
  private fps = 0;
  private marca = performance.now();
  private piorMs = 0;

  constructor(private readonly tela: 'desktop' | 'mobile') {
    this.el = document.createElement('pre');
    this.el.setAttribute('aria-hidden', 'true');
    this.el.dataset.debug = '';
    this.el.id = 'rov-debug';
    Object.assign(this.el.style, {
      position: 'fixed',
      right: '12px',
      bottom: '12px',
      zIndex: '9999',
      margin: '0',
      padding: '10px 12px',
      font: '12px/1.45 ui-monospace, monospace',
      color: '#fdfdfe',
      background: 'rgba(11, 37, 64, 0.82)',
      borderRadius: '8px',
      pointerEvents: 'none',
      whiteSpace: 'pre',
    });
    document.body.append(this.el);
  }

  atualizar(estado: Estado, quadros: FrameStore, msDesenho: number, loop: string | null): void {
    this.quadrosNoSegundo++;
    this.piorMs = Math.max(this.piorMs, msDesenho);
    const agora = performance.now();
    if (agora - this.marca >= 1000) {
      this.fps = this.quadrosNoSegundo;
      this.quadrosNoSegundo = 0;
      this.marca = agora;
    }
    const linhas: string[] = [];
    if (estado.tipo === 'loop') {
      linhas.push(`seção   ${estado.secao}`, `modo    loop ${estado.loop.id} (${estado.loop.source})`);
    } else {
      const t = estado.trecho;
      const total = t.frames[this.tela] || 0;
      const secao = estado.tipo === 'parado' ? estado.secao : `viagem → ${t.section ?? '(continua)'}`;
      const quadro =
        estado.tipo === 'viagem' ? `${Math.round(estado.progresso * Math.max(0, total - 1))}/${total}` : `fim (${total})`;
      linhas.push(
        `seção   ${secao}`,
        `trecho  ${t.id} (${t.source})`,
        `quadro  ${quadro}`,
        `baixado ${quadros.baixados(t.id)}/${total}`,
        `entregue ${quadros.indiceEntregue}`,
      );
    }
    if (estado.tipo === 'viagem' && estado.transicao) {
      linhas.push(`faixa   ${estado.transicao.sentido} t=${estado.transicao.progresso.toFixed(3)}`);
    }
    linhas.push(`tela    ${this.tela}`, `loop    ${loop ?? '—'}`, `fps     ${this.fps}`, `pior    ${this.piorMs.toFixed(1)} ms`);
    this.el.textContent = linhas.join('\n');
  }

  destruir(): void {
    this.el.remove();
  }
}
