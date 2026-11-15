// Entradas de texto (docs/MOTION.md, "Layout do scroll"): fade + subida, linha a linha.
//  - [data-linha]: linhas dos títulos, por ScrollTrigger (sai ao rolar para cima).
//  - [data-entra]: itens, em ordem de data-entra-ordem dentro do mesmo pai.
//  - [data-cue="<nome>"]: entram no cue do motor (`rov:cue`), sincronizados com o vídeo; direcao -1 = sai.
//    Sem o cue em ~1,2 s com o item na tela, entram mesmo assim (nunca ficam invisíveis).
// Só transform + opacidade (nunca visibility: o que ainda não entrou continua focável por teclado; ao receber foco, aparece na hora). Movimento reduzido: não faz nada (tudo visível).
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const SOBE = 18;
const ATRASO_FALLBACK_MS = 1200;

/** Ligações feitas por código enquanto os componentes não trazem `data-cue` (seletor → cue). */
const MAPA_CUES: { seletor: string; nome: (i: number) => string }[] = [
  { seletor: '#problema .conversa__visto', nome: () => 'pouso-no-fio' },
];

export function init(root: HTMLElement = document.body): { destroy(): void } {
  let efeito: { destroy(): void } | undefined = montar(root);
  const desmontar = (): void => { efeito?.destroy(); efeito = undefined; };
  const remontar = (): void => { desmontar(); efeito = montar(root); };
  window.addEventListener('rov:cenas-desmontar', desmontar);
  window.addEventListener('rov:cenas', remontar);
  return { destroy() {
    window.removeEventListener('rov:cenas-desmontar', desmontar);
    window.removeEventListener('rov:cenas', remontar);
    desmontar();
  } };
}

function montar(root: HTMLElement): { destroy(): void } {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return { destroy() {} };

  const html = document.documentElement;
  const gatilhos: { kill(): void }[] = [];
  const alvos = new Set<Element>();
  const timers = new Set<number>();
  const atributosPostos: Element[] = [];
  const emCena = (el: Element): boolean => el.closest('[data-cena-controlado]') !== null;

  // Mapeia os cues (o elemento animado do módulo é o card inteiro, o <li>, e não só o texto dentro dele).
  for (const { seletor, nome } of MAPA_CUES) {
    root.querySelectorAll<HTMLElement>(seletor).forEach((el, i) => {
      const alvo = seletor.includes('modulos') ? (el.closest<HTMLElement>('li') ?? el) : el;
      if (alvo.dataset.cue || emCena(alvo)) return;
      alvo.dataset.cue = nome(i);
      atributosPostos.push(alvo);
    });
  }

  const comCue = Array.from(root.querySelectorAll<HTMLElement>('[data-cue]')).filter((el) => !emCena(el));
  const dentroDeCue = (el: Element): boolean => el.closest('[data-cue]') !== null;

  const linhas = Array.from(root.querySelectorAll<HTMLElement>('[data-linha]')).filter((el) => !dentroDeCue(el) && !emCena(el));
  const itens = Array.from(root.querySelectorAll<HTMLElement>('[data-entra]')).filter((el) => !dentroDeCue(el) && !emCena(el));

  const aplicarWillChange = (els: Element[], ativo: boolean): void => {
    const val = ativo ? 'transform, opacity' : '';
    for (const el of els) {
      if (el instanceof HTMLElement) el.style.willChange = val;
    }
  };

  const entrar = (el: Element): void => {
    aplicarWillChange([el], true);
    gsap.to(el, {
      opacity: 1,
      y: 0,
      duration: 0.65,
      ease: 'power3.out',
      force3D: true,
      overwrite: 'auto',
      onComplete: () => aplicarWillChange([el], false),
      onInterrupt: () => aplicarWillChange([el], false),
    });
  };
  const sair = (el: Element): void => {
    aplicarWillChange([el], true);
    gsap.to(el, {
      opacity: 0,
      y: SOBE,
      duration: 0.42,
      ease: 'power2.in',
      force3D: true,
      overwrite: 'auto',
      onComplete: () => aplicarWillChange([el], false),
      onInterrupt: () => aplicarWillChange([el], false),
    });
  };

  // Estado inicial: só agora (sem JS, tudo visível).
  const todos = [...linhas, ...itens, ...comCue];
  todos.forEach((el) => alvos.add(el));
  gsap.set(todos, { opacity: 0, y: SOBE, force3D: true });
  html.classList.add('entradas-ativas');

  // Agrupa por pai: um gatilho por grupo, com stagger na ordem do DOM (linhas) ou de data-entra-ordem (itens).
  const agrupar = (lista: HTMLElement[], ordenar: boolean): Map<Element, HTMLElement[]> => {
    const grupos = new Map<Element, HTMLElement[]>();
    for (const el of lista) {
      const pai = el.parentElement ?? root;
      const g = grupos.get(pai);
      if (g) g.push(el);
      else grupos.set(pai, [el]);
    }
    if (ordenar) {
      for (const g of grupos.values()) {
        g.sort((a, b) => Number(a.dataset.entraOrdem ?? 0) - Number(b.dataset.entraOrdem ?? 0));
      }
    }
    return grupos;
  };

  const criar = (grupos: Map<Element, HTMLElement[]>, stagger: number): void => {
    for (const [pai, filhos] of grupos) {
      const tween = gsap.to(filhos, {
        opacity: 1,
        y: 0,
        duration: 0.65,
        ease: 'power3.out',
        stagger,
        force3D: true,
        paused: true,
        onStart: () => aplicarWillChange(filhos, true),
        onComplete: () => aplicarWillChange(filhos, false),
        onReverseComplete: () => aplicarWillChange(filhos, false),
      });
      const st = ScrollTrigger.create({
        trigger: pai,
        start: 'top 80%',
        // Ao voltar para cima, a página "respira" no outro sentido (reverse).
        onEnter: () => {
          aplicarWillChange(filhos, true);
          tween.play();
        },
        onLeaveBack: () => {
          aplicarWillChange(filhos, true);
          tween.reverse();
        },
        onEnterBack: () => {
          aplicarWillChange(filhos, true);
          tween.play();
        },
      });
      gatilhos.push(st);
      // O tween pausado não é do ScrollTrigger; guardamos para matar no destroy.
      gatilhos.push(tween);
    }
  };
  criar(agrupar(linhas, false), 0.09);
  criar(agrupar(itens, true), 0.08);

  // Cues do motor.
  const entrou = new WeakSet<Element>();
  const aoCue = (e: CustomEvent<{ trecho: string; nome: string; direcao: 1 | -1 }>): void => {
    const { nome, direcao } = e.detail;
    for (const el of comCue) {
      if (el.dataset.cue !== nome) continue;
      if (direcao === 1) {
        entrou.add(el);
        entrar(el);
      } else {
        entrou.delete(el);
        sair(el);
      }
    }
  };
  window.addEventListener('rov:cue', aoCue as EventListener);
  // Cues já emitidos antes de este efeito existir (âncora, restauração de scroll): mostra sem animar.
  const passados = window.rovMotor?.cuesPassados?.();
  if (passados) {
    for (const el of comCue) {
      if (el.dataset.cue && passados.has(el.dataset.cue)) {
        entrou.add(el);
        gsap.set(el, { opacity: 1, y: 0, force3D: true });
      }
    }
  }

  // Fallback: na tela e sem cue em ~1,2 s → entra. Só quando o cue não vai chegar à vista: sem motor, ou no
  // celular (lá a seção não fica fixada durante o trecho, então o cue dispara com o card fora da tela).
  // Com o motor no desktop, o cue sempre chega (o motor dispara os cues cruzados, inclusive em saltos).
  const precisaFallback = (): boolean => !window.rovMotor || !window.matchMedia('(min-width: 820px)').matches;
  for (const el of comCue) {
    let timer = 0;
    const limpar = (): void => {
      window.clearTimeout(timer);
      timers.delete(timer);
    };
    gatilhos.push(
      ScrollTrigger.create({
        trigger: el,
        start: 'top 92%',
        end: 'bottom 8%',
        onToggle: (self) => {
          limpar();
          if (!self.isActive || !precisaFallback()) return;
          timer = window.setTimeout(() => {
            timers.delete(timer);
            if (!entrou.has(el)) {
              entrou.add(el);
              entrar(el);
            }
          }, ATRASO_FALLBACK_MS);
          timers.add(timer);
        },
      }),
    );
  }

  // Teclado: foco em elemento ainda transparente (ou dentro dele) revela na hora e rola até ele.
  const aoFocar = (e: FocusEvent): void => {
    const alvoFoco = e.target instanceof HTMLElement ? e.target : null;
    if (!alvoFoco) return;
    let el: Element | null = alvoFoco;
    while (el && !alvos.has(el)) el = el.parentElement;
    const escondido = !!el && Number(gsap.getProperty(el, 'opacity')) < 0.9;
    if (el && escondido) {
      gsap.killTweensOf(el);
      gsap.set(el, { opacity: 1, y: 0, force3D: true, clearProps: 'willChange' });
      entrou.add(el);
    }
    // Rolar só para foco de teclado: mouse e toque já estão onde a pessoa clicou, e o alvo de uma âncora
    // (tabindex=-1) é levado pelo irPara do motor, que este scrollTo interromperia (banca, rodada 2, M1).
    let deTeclado = false;
    try {
      deTeclado = alvoFoco.matches(':focus-visible');
    } catch {
      // Safari < 15.4 não conhece :focus-visible: não rola (a revelação acima já aconteceu).
    }
    if (!deTeclado || alvoFoco.getAttribute('tabindex') === '-1') return;
    // Com o Lenis no comando, o salto nativo do foco é desfeito: rola até o elemento, se estiver fora da tela.
    const lenis = window.rovMotor?.lenis;
    if (!lenis) return;
    const r = alvoFoco.getBoundingClientRect();
    if (!escondido && r.top >= 0 && r.bottom <= window.innerHeight) return;
    // Posição absoluta a partir do scroll nativo (o Lenis ainda guarda o valor anterior ao salto do foco).
    const margemTopo = Math.min(180, window.innerHeight * 0.28);
    const destino = window.scrollY + r.top - margemTopo;
    lenis.scrollTo(Math.max(0, destino), { immediate: true });
  };
  document.addEventListener('focusin', aoFocar);

  const consultaReduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  let desligado = false;
  const desligar = (): void => {
    if (desligado) return;
    desligado = true;
    window.removeEventListener('rov:cue', aoCue as EventListener);
    document.removeEventListener('focusin', aoFocar);
    timers.forEach((t) => window.clearTimeout(t));
    timers.clear();
    gatilhos.forEach((g) => g.kill());
    gatilhos.length = 0;
    gsap.killTweensOf(Array.from(alvos));
    gsap.set(Array.from(alvos), { clearProps: 'opacity,visibility,transform,willChange' });
    atributosPostos.forEach((el) => el.removeAttribute('data-cue'));
    html.classList.remove('entradas-ativas');
  };
  // Movimento reduzido ligado com a página aberta: tudo visível, sem animação.
  const aoMudarReduzido = (e: MediaQueryListEvent): void => {
    if (e.matches) desligar();
  };
  consultaReduzido.addEventListener('change', aoMudarReduzido);

  return {
    destroy() {
      consultaReduzido.removeEventListener('change', aoMudarReduzido);
      desligar();
    },
  };
}
