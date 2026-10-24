// Integração do motor video-loop.js (cópia literal da skill site-com-video) ao hero.
// - Fonte do vídeo só é anexada depois do load + ocioso: o poster continua sendo o LCP.
// - Botão de pausa (WCAG 2.2.2): pausar desmonta o motor (volta ao poster); reproduzir monta
//   de novo. Nada é gravado no navegador (sem cookies nem armazenamento local).
// - saveData, reduced-motion, aba oculta, erro e bloqueio de autoplay ficam com o motor.
import { initLoops } from './video-loop.js';

function quandoOcioso(fn: () => void) {
  const agendar = () => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: 2500 });
    else setTimeout(fn, 300);
  };
  if (document.readyState === 'complete') agendar();
  else window.addEventListener('load', agendar, { once: true });
}

export function iniciarHero() {
  const caixa = document.querySelector<HTMLElement>('.hero [data-midia]');
  const video = caixa?.querySelector<HTMLVideoElement>('video[data-loop]');
  const pausa = document.querySelector<HTMLButtonElement>('.hero [data-pausa]');
  if (!caixa || !video || !pausa) return;

  const rotulo = pausa.querySelector('.hero__pausa-rotulo');
  const icone = pausa.querySelector('.hero__pausa-icone');
  const svgPausa = icone?.innerHTML ?? '';
  const svgPlay =
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5.5v13l10-6.5z"/></svg>';

  let motor: { destruir(): void } | null = null;
  let pausado = false;

  const desenhar = () => {
    // Sem aria-pressed: o rótulo muda (Pausar/Reproduzir) e é o nome acessível. No celular ele fica
    // visualmente oculto (botão só com ícone), mas continua no DOM.
    if (rotulo) rotulo.textContent = pausado ? 'Reproduzir vídeo' : 'Pausar vídeo';
    if (icone) icone.innerHTML = pausado ? svgPlay : svgPausa;
    // Quando o motor pede um gesto (economia de dados, bloqueio ou erro), o botão dele assume.
    const estado = caixa.dataset.estado;
    pausa.hidden = !pausado && (estado === 'ativar' || estado === 'erro');
  };

  const ligar = () => {
    if (!motor) motor = initLoops({ regime: 'SERENO', raiz: caixa });
  };
  const desligar = () => {
    motor?.destruir();
    motor = null;
  };

  pausa.addEventListener('click', () => {
    pausado = !pausado;
    if (pausado) desligar();
    else ligar();
    desenhar();
  });

  new MutationObserver(desenhar).observe(caixa, { attributes: true, attributeFilter: ['data-estado'] });
  desenhar();
  quandoOcioso(() => !pausado && ligar());
}
