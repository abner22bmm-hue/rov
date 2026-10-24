// Integração genérica do motor video-loop.js (cópia literal da skill site-com-video), regime SERENO.
// Usada pelo hero da Home e pela faixa de vídeo da página Sobre.
// - A fonte do vídeo só é anexada depois do load + ocioso (e o motor ainda espera o vídeo chegar
//   perto da viewport): nada disputa o LCP.
// - Botão de pausa (WCAG 2.2.2): pausar desmonta o motor (volta ao poster); reproduzir monta de
//   novo. Nada é gravado no navegador (sem cookies nem armazenamento local).
// - saveData, reduced-motion, aba oculta, fora da tela, erro e bloqueio de autoplay ficam com o motor.
import { initLoops } from './video-loop.js';

function quandoOcioso(fn: () => void) {
  const agendar = () => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: 2500 });
    else setTimeout(fn, 300);
  };
  if (document.readyState === 'complete') agendar();
  else window.addEventListener('load', agendar, { once: true });
}

const SVG_PLAY =
  '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5.5v13l10-6.5z"/></svg>';

/**
 * Liga o motor na caixa [data-midia] e o botão Pausar/Reproduzir.
 * `rotulo` recebe o nome acessível ("Pausar vídeo" / "Reproduzir vídeo"); `icone`, o SVG.
 */
export function controlarLoop(
  caixa: HTMLElement,
  pausa: HTMLButtonElement,
  rotulo: Element | null,
  icone: Element | null,
) {
  const svgPausa = icone?.innerHTML ?? '';
  let motor: { destruir(): void } | null = null;
  let pausado = false;

  const desenhar = () => {
    // Sem aria-pressed: o rótulo muda (Pausar/Reproduzir) e é o nome acessível. Quando o rótulo fica
    // visualmente oculto (botão só com ícone), ele continua no DOM.
    if (rotulo) rotulo.textContent = pausado ? 'Reproduzir vídeo' : 'Pausar vídeo';
    if (icone) icone.innerHTML = pausado ? SVG_PLAY : svgPausa;
    // Quando o motor pede um gesto (economia de dados, bloqueio ou erro), o botão dele assume.
    const estado = caixa.dataset.estado;
    const comFoco = document.activeElement === pausa;
    pausa.hidden = !pausado && (estado === 'ativar' || estado === 'erro');
    // WCAG 2.4.3: se o botão com foco sumiu, o foco passa para o botão do motor, que fica visível
    // no mesmo lugar nesses estados (não cai no <body>).
    if (pausa.hidden && comFoco) botaoMotor()?.focus();
    // O inverso: depois do gesto o botão do motor some; se o foco caiu no <body>, vai para o Pausar.
    if (motorClicado && botaoMotor()?.hidden) {
      motorClicado = false;
      if (!pausa.hidden && (!document.activeElement || document.activeElement === document.body)) pausa.focus();
    }
  };

  const botaoMotor = () => caixa.querySelector<HTMLButtonElement>('[data-ativar]');
  let motorClicado = false;
  botaoMotor()?.addEventListener('click', () => {
    motorClicado = true;
  });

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
    else {
      ligar();
      // Com economia de dados o motor novo pede um gesto (estado "ativar"). O clique em Reproduzir
      // já é esse gesto: autoriza na hora, sem pedir um segundo clique.
      if (caixa.dataset.estado === 'ativar') botaoMotor()?.click();
    }
    desenhar();
  });

  new MutationObserver(desenhar).observe(caixa, { attributes: true, attributeFilter: ['data-estado'] });
  desenhar();
  quandoOcioso(() => !pausado && ligar());
}
