// Coreografia contínua dos quatro blocos sobre a sequência S5 (rasgo) → S5b (voo nas nuvens) → S6 (voo com o bando até "Soluções").
// Mantém pelo menos um bloco legível na tela durante todo o trecho, alternando posições no desktop (esquerda/direita) e
// nos terços livres do pássaro no mobile (superior/inferior), conduzido por GSAP + ScrollTrigger (100% reversível).
// Os blocos 1 e 4 usam um invólucro (.voo-slot) apenas para separar a entrada/saída nas bordas da seção sem deixar o
// <article class="voo-bloco"> pai com opacidade falsa. Em prefers-reduced-motion ou sem motor, não atua.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function init(root: HTMLElement): { destroy(): void } {
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  const html = document.documentElement;
  if (reduzido.matches || !html.classList.contains('motor-ativo')) return { destroy() {} };

  const secao = root.closest<HTMLElement>('#reativacao') ?? root;
  const bloco1Entrada = root.querySelector<HTMLElement>('[data-voo-entrada]');
  const bloco1 = root.querySelector<HTMLElement>('[data-voo-bloco="1"]');
  const bloco2 = root.querySelector<HTMLElement>('[data-voo-bloco="2"]');
  const bloco3 = root.querySelector<HTMLElement>('[data-voo-bloco="3"]');
  const bloco4Saida = root.querySelector<HTMLElement>('[data-voo-saida]');
  const bloco4 = root.querySelector<HTMLElement>('[data-voo-bloco="4"]');
  const solucoes = document.getElementById('solucoes');

  if (!bloco1Entrada || !bloco1 || !bloco2 || !bloco3 || !bloco4Saida || !bloco4) {
    return { destroy() {} };
  }

  const blocos = [bloco1, bloco2, bloco3, bloco4];
  const todosAlvos = [bloco1Entrada, bloco1, bloco2, bloco3, bloco4Saida, bloco4];
  const gatilhos: ScrollTrigger[] = [];
  const linhas: gsap.core.Timeline[] = [];
  let desligado = false;

  const opacidadeBloco = (b: HTMLElement): number => {
    const own = Number(gsap.getProperty(b, 'opacity'));
    if (b === bloco1) return own * Number(gsap.getProperty(bloco1Entrada, 'opacity'));
    if (b === bloco4) return own * Number(gsap.getProperty(bloco4Saida, 'opacity'));
    return own;
  };

  const ativoCache = new WeakMap<HTMLElement, boolean>();
  const sincronizarInteracao = (): void => {
    for (const b of blocos) {
      const ativo = opacidadeBloco(b) > 0.2;
      if (ativoCache.get(b) === ativo) continue;
      ativoCache.set(b, ativo);
      b.style.pointerEvents = ativo ? 'auto' : 'none';
    }
  };

  const limpar = (): void => {
    gatilhos.splice(0).forEach((g) => g.kill());
    linhas.splice(0).forEach((l) => l.kill());
    gsap.killTweensOf(todosAlvos);
    gsap.set(todosAlvos, { clearProps: 'opacity,transform,willChange' });
    for (const b of blocos) {
      ativoCache.delete(b);
      b.style.removeProperty('pointer-events');
    }
  };

  const montar = (): void => {
    if (desligado || reduzido.matches || !html.classList.contains('motor-ativo')) return;
    limpar();

    // Estado inicial antes do croqui soltar: apenas Beat 1 entra pelo invólucro no fim da saída de #como-funciona.
    gsap.set(bloco1Entrada, { opacity: 0, y: 16, force3D: true });
    gsap.set(bloco1, { opacity: 1, y: 0, force3D: true });
    gsap.set([bloco2, bloco3, bloco4], { opacity: 0, y: 18, force3D: true });
    gsap.set(bloco4Saida, { opacity: 1, y: 0, force3D: true });

    // 1. Entrada de "Quem sumiu, volta." logo antes de [data-croqui-fim] (quando .como__camada já sumiu).
    const tlEntrada = gsap.timeline({ paused: true });
    tlEntrada.fromTo(
      bloco1Entrada,
      { opacity: 0, y: 16, force3D: true },
      { opacity: 1, y: 0, duration: 1, ease: 'power3.out', immediateRender: false },
    );
    linhas.push(tlEntrada);
    gatilhos.push(
      ScrollTrigger.create({
        trigger: secao,
        start: 'top 24%',
        end: 'top 13%',
        animation: tlEntrada,
        scrub: 0.15,
        invalidateOnRefresh: true,
        onUpdate: sincronizarInteracao,
      }),
    );

    // 2. Transições contínuas entre os 4 blocos ao longo de S5 (rasgo) → S5b (voo) → S6 (subida).
    // Sobreposição controlada entre blocos em posições opostas evita qualquer passo vazio e impede colisão.
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    tl.to({}, { duration: 1 }, 0);
    tl.fromTo(bloco2, { opacity: 0, y: 18, force3D: true }, { opacity: 1, y: 0, duration: 0.03, ease: 'power3.out', immediateRender: false }, 0.22);
    tl.fromTo(bloco1, { opacity: 1, y: 0, force3D: true }, { opacity: 0, y: -14, duration: 0.03, ease: 'power2.in', immediateRender: false }, 0.24);

    tl.fromTo(bloco3, { opacity: 0, y: 18, force3D: true }, { opacity: 1, y: 0, duration: 0.03, ease: 'power3.out', immediateRender: false }, 0.52);
    tl.fromTo(bloco2, { opacity: 1, y: 0, force3D: true }, { opacity: 0, y: -14, duration: 0.03, ease: 'power2.in', immediateRender: false }, 0.55);

    tl.fromTo(bloco4, { opacity: 0, y: 18, force3D: true }, { opacity: 1, y: 0, duration: 0.03, ease: 'power3.out', immediateRender: false }, 0.75);
    tl.fromTo(bloco3, { opacity: 1, y: 0, force3D: true }, { opacity: 0, y: -14, duration: 0.03, ease: 'power2.in', immediateRender: false }, 0.78);

    linhas.push(tl);
    gatilhos.push(
      ScrollTrigger.create({
        trigger: secao,
        start: 'top top',
        end: 'bottom bottom',
        animation: tl,
        scrub: 0.2,
        invalidateOnRefresh: true,
        onUpdate: sincronizarInteracao,
      }),
    );

    // 3. Saída suave do bloco 4 pelo invólucro quando o conteúdo de #solucoes entra por baixo.
    // v14: sem o letreiro no vídeo, "Soluções" começa logo abaixo do header (rótulo + título "Voe mais alto."), não mais
    // depois da base do letreiro. O gatilho é o primeiro elemento visível da seção (o rótulo no celular, o título no
    // desktop largo, onde o rótulo vira legenda vertical): o bloco 4 some inteiro antes que esse elemento chegue à base dele.
    if (solucoes) {
      const primeiro = (): HTMLElement => {
        const cands = [...solucoes.querySelectorAll<HTMLElement>('.sol__rotulo, .sol__titulo')].filter(
          (el) => getComputedStyle(el).position !== 'absolute',
        );
        cands.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
        return cands[0] ?? solucoes;
      };
      const baseBloco4 = (): number => {
        const r = bloco4.getBoundingClientRect();
        // getBoundingClientRect inclui o deslocamento do GSAP; a base de repouso é o que importa (y = 0 no início).
        return Math.min(window.innerHeight, r.bottom - Number(gsap.getProperty(bloco4, 'y')) + 12);
      };
      const tlSaida = gsap.timeline({ paused: true });
      tlSaida.fromTo(
        bloco4Saida,
        { opacity: 1, y: 0, force3D: true },
        { opacity: 0, y: -20, duration: 1, ease: 'power2.in', immediateRender: false },
      );
      linhas.push(tlSaida);
      gatilhos.push(
        ScrollTrigger.create({
          trigger: primeiro(),
          start: () => `top ${Math.round(Math.max(baseBloco4() + window.innerHeight * 0.1, window.innerHeight))}px`,
          end: () => `top ${Math.round(baseBloco4())}px`,
          animation: tlSaida,
          scrub: 0.15,
          invalidateOnRefresh: true,
          onUpdate: sincronizarInteracao,
        }),
      );
    }

    ScrollTrigger.refresh();
    sincronizarInteracao();
  };

  // Teclado: se o foco cair no CTA de Beat 1 enquanto ele ainda não apareceu, rola até #reativacao.
  const aoFocar = (e: FocusEvent): void => {
    const alvo = e.target instanceof HTMLElement ? e.target : null;
    if (!alvo || !root.contains(alvo)) return;
    let deTeclado = false;
    try {
      deTeclado = alvo.matches(':focus-visible');
    } catch {
      // Safari antigo
    }
    if (!deTeclado) return;
    if (bloco1.contains(alvo) && opacidadeBloco(bloco1) < 0.8 && window.rovMotor) {
      window.rovMotor.irPara(secao, true);
    }
  };

  const aoRemontar = (): void => montar();
  const aoMudarReduzido = (): void => {
    if (reduzido.matches) {
      desligado = true;
      limpar();
    }
  };

  montar();
  document.addEventListener('focusin', aoFocar);
  window.addEventListener('rov:cenas', aoRemontar);
  reduzido.addEventListener('change', aoMudarReduzido);

  return {
    destroy() {
      if (desligado) return;
      desligado = true;
      document.removeEventListener('focusin', aoFocar);
      window.removeEventListener('rov:cenas', aoRemontar);
      reduzido.removeEventListener('change', aoMudarReduzido);
      limpar();
    },
  };
}
