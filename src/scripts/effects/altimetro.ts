// v18 — "altímetro" do S7 (decorativo, aria-hidden): uma linha vertical fina na borda direita, com marcas horizontais
// curtas, que se enche de baixo para cima conforme o bando sobe (progresso do trecho S7). Só existe enquanto o S7 está
// na tela. Lê o estado EXIBIDO do motor pelo evento `rov:estado` (o mesmo padrão do orange-trail e do signal-rings) e
// só escreve uma variável CSS (`--alt`) e, quando a marca ativa muda, duas classes: nada de leitura de layout por quadro.
// Sem motor (movimento reduzido ou sem JS) fica estático: visível enquanto "Por que" ou "Prova" estão na tela, cheio.
// Modo "janela de baixo" (celular/retrato, `:root[data-livre='janela']`): a faixa livre é a de baixo, abaixo da linha de corte
// dos pássaros que o `coluna-livre.ts` escreve (`--corte-vp`, inline, nos contêineres visíveis); o topo do altímetro acompanha
// essa linha (`--alt-topo`), lida de `style` (nada de getComputedStyle por quadro) num gsap.ticker só enquanto ele aparece.
import gsap from 'gsap';
import type { Estado } from '../engine/linha-do-tempo';

const TRECHO = 'S7';

export function init(root: HTMLElement): { destroy(): void } {
  const marcas = Array.from(root.querySelectorAll<HTMLElement>('[data-altimetro-marca]'));
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  let ativa = -1;
  let ultimo = -1;
  let visivel = false;
  let observador: IntersectionObserver | null = null;
  let ticker = false;
  let topo = Number.NaN;
  const raiz = document.documentElement;
  const conteineres = Array.from(document.querySelectorAll<HTMLElement>('#por-que [data-coluna-livre], #prova [data-coluna-livre]'));
  const noVisor = new Set<HTMLElement>();
  let observadorConteineres: IntersectionObserver | null = null;

  /** Modo B: o topo do altímetro vai para logo abaixo da linha de corte do quadro exibido (a última lida, se nenhum contêiner está à vista). */
  const seguirCorte = (): void => {
    let corte: number | null = null;
    for (const c of noVisor) {
      const v = parseFloat(c.style.getPropertyValue('--corte-vp'));
      if (Number.isFinite(v)) {
        corte = v;
        break;
      }
    }
    if (corte === null) return;
    // -10000 = nenhum pássaro à vista (contêiner todo opaco): a régua usa quase a tela inteira.
    const alvo = corte > -9000 ? corte + 6 : 0;
    if (Math.abs(alvo - topo) < 0.5) return;
    topo = alvo;
    root.style.setProperty('--alt-topo', `${alvo.toFixed(1)}px`);
  };
  const atualizarTicker = (): void => {
    const quer = visivel && raiz.dataset.livre === 'janela' && conteineres.length > 0;
    if (quer === ticker) return;
    ticker = quer;
    if (quer) {
      gsap.ticker.add(seguirCorte);
      seguirCorte();
    } else gsap.ticker.remove(seguirCorte);
  };

  const mostrar = (valor: boolean): void => {
    if (valor === visivel) return;
    visivel = valor;
    root.dataset.visivel = valor ? '1' : '0';
    atualizarTicker();
  };

  /** Acende as marcas até `p` (0..1) e pinta de laranja a mais alta acesa. */
  const progresso = (p: number): void => {
    const v = Math.max(0, Math.min(1, p));
    if (Math.abs(v - ultimo) < 0.0005) return;
    ultimo = v;
    root.style.setProperty('--alt', v.toFixed(4));
    let nova = -1;
    for (let i = 0; i < marcas.length; i++) if (v >= i / (marcas.length - 1) - 1e-6) nova = i;
    if (nova === ativa) return;
    marcas.forEach((m, i) => {
      m.classList.toggle('is-acesa', i <= nova);
      m.classList.toggle('is-ativa', i === nova);
    });
    ativa = nova;
  };

  const aoEstado = (estado: Estado): void => {
    if (estado.tipo === 'viagem' && estado.trecho.id === TRECHO) {
      // Durante uma faixa de transição o progresso é o da faixa, não o do filme.
      mostrar(!estado.transicao);
      if (!estado.transicao) progresso(estado.progresso);
    } else if (estado.tipo === 'parado' && estado.trecho.id === TRECHO) {
      mostrar(true);
      progresso(1);
    } else mostrar(false);
  };
  const aoEvento = (e: CustomEvent<Estado>): void => aoEstado(e.detail);

  const ligarEstatico = (): void => {
    progresso(1);
    const secoes = ['por-que', 'prova'].map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
    const dentro = new Set<Element>();
    observador = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        if (e.isIntersecting) dentro.add(e.target);
        else dentro.delete(e.target);
      }
      mostrar(dentro.size > 0);
    });
    secoes.forEach((s) => observador?.observe(s));
  };

  const ligarMotor = (): void => {
    window.addEventListener('rov:estado', aoEvento);
    window.addEventListener('rov:livre', atualizarTicker);
    // Mesma janela de visibilidade do coluna-livre.ts: só os contêineres à vista têm `--corte-vp` atualizado.
    observadorConteineres = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) noVisor.add(e.target as HTMLElement);
          else noVisor.delete(e.target as HTMLElement);
        }
      },
      { rootMargin: '10% 0px 10% 0px' },
    );
    conteineres.forEach((c) => observadorConteineres?.observe(c));
    if (window.rovMotor) aoEstado(window.rovMotor.estadoExibido());
  };

  // Movimento reduzido ou motor ausente: estático. O motor é criado antes dos efeitos (index.astro), então `rovMotor` já existe aqui.
  if (reduzido.matches || !window.rovMotor) ligarEstatico();
  else ligarMotor();

  return {
    destroy() {
      window.removeEventListener('rov:estado', aoEvento);
      window.removeEventListener('rov:livre', atualizarTicker);
      observador?.disconnect();
      observadorConteineres?.disconnect();
      mostrar(false);
      if (ticker) gsap.ticker.remove(seguirCorte);
      ticker = false;
    },
  };
}
