// Hero preso durante o S1 (v12: viagem única) (index.astro, .prende): a câmera fica parada enquanto o filme anda com o
// scroll. Na faixa de saída L0 → S1, o texto do hero e seu véu local (.secao.hero::after via --veu-hero) somem antes de t = 0.30
// e voltam ao rolar para cima. Movimento reduzido: o hero não fica preso e nada é animado aqui.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from '../../config/motion';
import type { Estado } from '../engine/linha-do-tempo';

gsap.registerPlugin(ScrollTrigger);

const INICIO_FADE = 0.04;
const DURACAO_FADE = 0.25; // conclui em t = 0.29 (antes de t = 0.30 exigido na saída L0)

export function init(root: HTMLElement): { destroy(): void } {
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  const zona = root.querySelector<HTMLElement>(':scope > .zona');
  const texto = root.querySelector<HTMLElement>('.hero__texto');
  if (reduzido.matches || !zona || !texto || !document.documentElement.classList.contains('motor-ativo')) {
    return { destroy() {} };
  }

  // Escopo local em .secao.hero (nunca em :root) para não invalidar estilos da página inteira no scroll.
  const secaoHero = root.querySelector<HTMLElement>('.secao.hero') ?? root;
  const setOpacidadeTexto = gsap.quickSetter(texto, 'opacity') as (v: number | string) => void;

  let ultimaOp = -1;
  let ultimaVisibilidade: '' | 'hidden' = '';
  let ultimoWillChange = false;
  let ultimoVeu = '';
  let destruido = false;

  const aplicarProgresso = (progresso: number): void => {
    const bruto = (progresso - INICIO_FADE) / DURACAO_FADE;
    const t = bruto <= 0 ? 0 : bruto >= 1 ? 1 : bruto;
    // Curva suave sine.inOut alinhada à desaceleração do scroll.
    const op = 1 - 0.5 * (1 - Math.cos(Math.PI * t));

    const mudouExtremo = (op === 0 && ultimaOp !== 0) || (op === 1 && ultimaOp !== 1);
    if (!mudouExtremo && Math.abs(op - ultimaOp) < 0.001) return;
    ultimaOp = op;

    const animando = op > 0 && op < 1;
    if (animando !== ultimoWillChange) {
      ultimoWillChange = animando;
      texto.style.willChange = animando ? 'opacity' : '';
    }

    const visivel: '' | 'hidden' = op <= 0 ? 'hidden' : '';
    if (visivel !== ultimaVisibilidade) {
      ultimaVisibilidade = visivel;
      texto.style.visibility = visivel;
    }

    if (op >= 1) {
      texto.style.removeProperty('opacity');
      if (ultimoVeu !== '') {
        ultimoVeu = '';
        secaoHero.style.removeProperty('--veu-hero');
      }
    } else {
      const val = op <= 0 ? '0' : op.toFixed(4);
      setOpacidadeTexto(op <= 0 ? 0 : Number(val));
      if (val !== ultimoVeu) {
        ultimoVeu = val;
        secaoHero.style.setProperty('--veu-hero', val);
      }
    }
  };

  const distanciaFade = (): number => {
    if (motion.transitions.modo === 'rolagem' && motion.transitions.percursoVh > 0) {
      return Math.max(120, Math.round((motion.transitions.percursoVh / 100) * window.innerHeight));
    }
    const ids = (zona.dataset.zona ?? 'S1').split(',').map((id) => id.trim()).filter(Boolean);
    const caps = window.rovMotor?.manifest.chapters;
    const segundos = (id: string): number => caps?.find((c) => c.id === id)?.seconds ?? 6;
    const total = ids.reduce((soma, id) => soma + segundos(id), 0) || 1;
    return Math.round(zona.offsetHeight * (segundos(ids[0] ?? 'S1') / total));
  };

  // A mesma posição suavizada do filme controla o texto. O scroll bruto adiantava o fade nos trancos.
  const porEstado = motion.transitions.modo === 'rolagem' && motion.transitions.percursoVh > 0;
  const aplicarEstado = (estado: Estado): void => {
    const noHero = estado.tipo === 'loop' && estado.secao === 'hero';
    const saidaHero = estado.tipo === 'viagem' && estado.transicao?.sentido === 'saida' && estado.transicao.loop.id === 'L0';
    aplicarProgresso(noHero ? 0 : saidaHero && estado.tipo === 'viagem' ? estado.transicao!.progresso : 1);
  };
  const aoEstado = (evento: CustomEvent<Estado>): void => aplicarEstado(evento.detail);
  const aoPronto = (): void => {
    if (window.rovMotor) aplicarEstado(window.rovMotor.estadoExibido());
  };

  if (porEstado) {
    window.addEventListener('rov:estado', aoEstado);
    window.addEventListener('rov:pronto', aoPronto);
    aoPronto();
  }
  const gatilho = porEstado ? null : ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: () => `+=${distanciaFade()}`,
    scrub: 0.15,
    invalidateOnRefresh: true,
    onUpdate: (self) => aplicarProgresso(self.progress),
  });
  if (gatilho) aplicarProgresso(gatilho.progress);

  // "Reduzir movimento" ligado com a página aberta: desmonta e devolve o hero visível (banca B3).
  const aoMovimento = (): void => { if (reduzido.matches) api.destroy(); };
  reduzido.addEventListener('change', aoMovimento);

  const api = {
    destroy() {
      if (destruido) return;
      destruido = true;
      reduzido.removeEventListener('change', aoMovimento);
      gatilho?.kill();
      window.removeEventListener('rov:estado', aoEstado);
      window.removeEventListener('rov:pronto', aoPronto);
      gsap.set(texto, { clearProps: 'opacity,visibility,willChange' });
      secaoHero.style.removeProperty('--veu-hero');
    },
  };
  return api;
}
