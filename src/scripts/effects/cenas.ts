// Cenas de leitura: o CSS segura o palco, o loop toca livre e só os argumentos seguem o scroll.
// As marcas de controle são postas antes de entradas.ts; no celular, só os dois diálogos podem ficar presos.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

const PASSOS: Record<string, number> = {
  problema: 4,
  'rov-faz': 5,
  'como-funciona': 5,
  solucoes: 4,
  'por-que': 4,
  'pra-quem': 4,
  contato: 1,
};
const PROPRIEDADES = ['opacity', 'transform', 'translate'] as const;
type Estilo = { el: HTMLElement; valores: (readonly [string, string, string])[] };
type CenaAtiva = { linha: gsap.core.Timeline; gatilho: ScrollTrigger };

export function init(root: HTMLElement = document.body): { destroy(): void } {
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  const html = document.documentElement;
  if (reduzido.matches || !html.classList.contains('motor-ativo')) return { destroy() {} };

  const cenas = [...root.querySelectorAll<HTMLElement>('.cena[data-cena]')];
  const divisoes = new Map<HTMLElement, SplitText>();
  const estilos = new Map<HTMLElement, Estilo>();
  const marcas = new Map<HTMLElement, string | null>();
  const percursos = new Map<HTMLElement, CenaAtiva>();
  const linhas: gsap.core.Timeline[] = [];
  const gatilhos: ScrollTrigger[] = [];
  let timer = 0;
  let desligado = false;

  const controlar = (el: HTMLElement): void => {
    if (!marcas.has(el)) marcas.set(el, el.getAttribute('data-cena-controlado'));
    el.dataset.cenaControlado = '1';
  };
  const guardar = (el: HTMLElement): void => {
    controlar(el);
    if (!estilos.has(el)) estilos.set(el, {
      el,
      valores: PROPRIEDADES.map((p) => [p, el.style.getPropertyValue(p), el.style.getPropertyPriority(p)] as const),
    });
  };
  const dividir = (titulo: HTMLElement): SplitText => {
    let split = divisoes.get(titulo);
    if (!split) {
      split = SplitText.create(titulo.querySelectorAll('.titulo__linha'), {
        type: 'words',
        tag: 'span',
        wordsClass: 'palavra',
        aria: 'none',
        ignore: '.destaque-laranja, .manuscrita, [data-handwrite], .titulo__cola',
      });
      divisoes.set(titulo, split);
    }
    return split;
  };
  const novaLinha = (): gsap.core.Timeline => {
    const linha = gsap.timeline({ paused: true });
    // Duração fixa de 1: os últimos 14% ficam livres de animação para a leitura final.
    linha.to({ progresso: 0 }, { progresso: 1, duration: 1, ease: 'none' }, 0);
    linhas.push(linha);
    return linha;
  };
  const animar = (
    linha: gsap.core.Timeline,
    alvos: HTMLElement[],
    inicio: number,
    fim: number,
    y = 20,
    opacidade = 0,
  ): void => {
    if (alvos.length === 0) return;
    alvos.forEach(guardar);
    const intervalo = fim - inicio;
    linha.fromTo(alvos, { opacity: opacidade, y }, {
      opacity: 1,
      y: 0,
      duration: intervalo * (alvos.length > 1 ? 0.45 : 1),
      stagger: alvos.length > 1 ? { amount: intervalo * 0.55 } : 0,
      ease: 'power2.out',
      immediateRender: true,
    }, inicio);
  };
  const tituloNaLinha = (linha: gsap.core.Timeline, titulo: HTMLElement, inicio: number, fim: number, destaqueInicio = inicio): void => {
    controlar(titulo);
    const palavras = dividir(titulo).words as HTMLElement[];
    animar(linha, palavras, inicio, fim, 0, 0.22);
    animar(linha, [...titulo.querySelectorAll<HTMLElement>('.destaque-laranja, .manuscrita')], destaqueInicio, fim, 10);
  };
  const emFluxo = (titulo: HTMLElement): void => {
    const linha = novaLinha();
    tituloNaLinha(linha, titulo, 0.05, 0.86);
    const desktop = window.innerWidth >= 820;
    gatilhos.push(ScrollTrigger.create({
      trigger: titulo,
      start: desktop ? 'top 80%' : 'top 85%',
      end: desktop ? 'top 25%' : 'top 35%',
      animation: linha,
      scrub: 0.5,
      invalidateOnRefresh: true,
    }));
  };
  const roteiro = (cena: HTMLElement, palco: HTMLElement, mobile: boolean): gsap.core.Timeline => {
    const linha = novaLinha();
    const nome = cena.dataset.cena;
    const titulo = palco.querySelector<HTMLElement>('h2.titulo');
    const lista = (seletor: string): HTMLElement[] => [...palco.querySelectorAll<HTMLElement>(seletor)];
    if (!titulo) return linha;
    if (nome === 'problema') {
      // O destaque chega depois da pergunta do cliente, com a tarja branca inteira.
      controlar(titulo);
      animar(linha, dividir(titulo).words as HTMLElement[], 0.05, 0.25, 0, 0.22);
      animar(linha, lista('.msg--cliente'), 0.05, 0.25, 16);
      animar(linha, lista('.destaque-laranja'), 0.25, 0.45, 10);
      animar(linha, lista('.conversa__visto'), 0.25, 0.45, 0);
      if (!mobile) {
        const dores = lista('.problema__dor');
        animar(linha, dores.slice(0, 2), 0.45, 0.68);
        animar(linha, dores.slice(2), 0.68, 0.86);
      }
    } else if (nome === 'rov-faz') {
      tituloNaLinha(linha, titulo, 0.05, 0.20);
      animar(linha, lista('.rovfaz__intro'), 0.05, 0.20, 12);
      const mensagens = lista('.msg');
      for (let par = 0; par < 3; par++) {
        const inicio = 0.20 + par * (mobile ? 0.22 : 0.16);
        animar(linha, mensagens.slice(par * 2, par * 2 + 2), inicio, inicio + (mobile ? 0.22 : 0.16), 16);
      }
      if (!mobile) animar(linha, lista('.rovfaz__funcoes > li, .rovfaz__rodape'), 0.68, 0.86, 18);
    } else if (nome === 'como-funciona') {
      tituloNaLinha(linha, titulo, 0.05, 0.20);
      const etapas = lista('.como__etapas > .etapa');
      const intervalo = 0.62 / Math.max(1, etapas.length);
      etapas.forEach((etapa, i) => animar(linha, [etapa], 0.20 + i * intervalo, 0.20 + (i + 1) * intervalo, 16));
      animar(linha, lista('.como__garantias > .garantia'), 0.76, 0.86, 12);
    } else if (nome === 'solucoes') {
      tituloNaLinha(linha, titulo, 0.05, 0.25);
      animar(linha, lista('.sol__item'), 0.25, 0.75, 22);
      animar(linha, lista('.sol__rodape'), 0.75, 0.86, 12);
    } else if (nome === 'por-que') {
      tituloNaLinha(linha, titulo, 0.05, 0.28, 0.16);
      animar(linha, lista('.pq__difs > li'), 0.28, 0.86);
    } else if (nome === 'pra-quem') {
      tituloNaLinha(linha, titulo, 0.05, 0.25);
      const colunas = lista('.colunas ul').map((coluna) => [...coluna.querySelectorAll<HTMLElement>('li')]);
      const alternados: HTMLElement[] = [];
      const total = Math.max(0, ...colunas.map((coluna) => coluna.length));
      for (let i = 0; i < total; i++) for (const coluna of colunas) if (coluna[i]) alternados.push(coluna[i]!);
      animar(linha, alternados, 0.25, 0.78, 16);
      animar(linha, lista('.cta-leve-wrap'), 0.78, 0.86, 12);
    } else if (nome === 'contato') {
      tituloNaLinha(linha, titulo, 0.05, 0.75);
      animar(linha, lista('.contato__intro p'), 0.05, 0.75, 0, 0.22);
      // Formulário e alternativa não entram na timeline: ficam clicáveis e visíveis desde o início.
    }
    return linha;
  };

  const montar = (): void => {
    const desktop = window.innerWidth >= 820;
    // Primeiro ajusta TODOS os percursos e mede o cabimento; só depois cria gatilhos para o layout final.
    const montagens: (() => void)[] = [];
    for (const cena of cenas) {
      const nome = cena.dataset.cena ?? '';
      const palco = cena.querySelector<HTMLElement>(':scope > .cena__palco');
      const titulo = palco?.querySelector<HTMLElement>('h2.titulo');
      if (!palco || !titulo) continue;
      dividir(titulo);
      if (desktop) {
        cena.style.setProperty('--passos', String(PASSOS[nome] ?? 4));
        cena.classList.add('cena--ativa');
        if (palco.scrollHeight <= window.innerHeight + 4) {
          controlar(palco);
          montagens.push(() => {
            const linha = roteiro(cena, palco, false);
            const gatilho = ScrollTrigger.create({
              trigger: cena,
              start: 'top top',
              end: 'bottom bottom',
              animation: linha,
              scrub: 0.5,
              invalidateOnRefresh: true,
            });
            gatilhos.push(gatilho);
            percursos.set(cena, { linha, gatilho });
          });
          continue;
        }
        cena.classList.remove('cena--ativa');
        cena.style.removeProperty('--passos');
      } else if (nome === 'problema' || nome === 'rov-faz') {
        const topo = palco.querySelector<HTMLElement>('[data-cena-mobile-palco]');
        const caixa = topo?.parentElement;
        if (topo && caixa) {
          caixa.classList.add('cena--mobile-topo');
          caixa.style.setProperty('--passos-mobile', nome === 'problema' ? '3' : '4');
          if (topo.scrollHeight <= window.innerHeight - 80) {
            controlar(topo);
            montagens.push(() => {
              const linha = roteiro(cena, topo, true);
              gatilhos.push(ScrollTrigger.create({
                trigger: caixa,
                start: () => `top ${parseFloat(getComputedStyle(topo).top) || 84}px`,
                end: () => `+=${Math.max(1, caixa.offsetHeight - topo.offsetHeight)}`,
                animation: linha,
                scrub: 0.5,
                invalidateOnRefresh: true,
              }));
            });
            continue;
          }
          caixa.classList.remove('cena--mobile-topo');
          caixa.style.removeProperty('--passos-mobile');
        }
      }
      montagens.push(() => emFluxo(titulo));
    }
    for (const montarCena of montagens) montarCena();
    const perguntas = root.querySelector<HTMLElement>('#perguntas h2.titulo');
    if (perguntas) emFluxo(perguntas);
    ScrollTrigger.refresh();
  };
  const limpar = (): void => {
    gatilhos.splice(0).forEach((gatilho) => gatilho.kill());
    linhas.splice(0).forEach((linha) => linha.kill());
    percursos.clear();
    for (const { el, valores } of estilos.values()) {
      gsap.set(el, { clearProps: PROPRIEDADES.join(',') });
      for (const [nome, valor, prioridade] of valores) if (valor) el.style.setProperty(nome, valor, prioridade);
    }
    estilos.clear();
    for (const [el, valor] of marcas) {
      if (valor === null) el.removeAttribute('data-cena-controlado');
      else el.setAttribute('data-cena-controlado', valor);
    }
    marcas.clear();
    for (const cena of cenas) {
      cena.classList.remove('cena--ativa');
      cena.style.removeProperty('--passos');
      for (const caixa of cena.querySelectorAll<HTMLElement>('.cena--mobile-topo')) {
        caixa.classList.remove('cena--mobile-topo');
        caixa.style.removeProperty('--passos-mobile');
      }
    }
  };
  const reconstruir = (): void => {
    if (desligado) return;
    // Entradas e croqui soltam seus alvos antes de trocar a posse das animações no novo tamanho de tela.
    window.dispatchEvent(new Event('rov:cenas-desmontar'));
    limpar();
    montar();
    window.dispatchEvent(new Event('rov:cenas'));
    ScrollTrigger.refresh();
    repousar();
  };
  const aoRedimensionar = (): void => {
    window.clearTimeout(timer);
    timer = window.setTimeout(reconstruir, 180);
  };
  const aoFocar = (evento: FocusEvent): void => {
    const alvo = evento.target;
    if (!(alvo instanceof HTMLElement) || alvo.getAttribute('tabindex') === '-1' || !alvo.matches(':focus-visible')) return;
    const cena = alvo.closest<HTMLElement>('.cena--ativa');
    const percurso = cena && percursos.get(cena);
    if (!cena || !percurso || percurso.gatilho.progress >= 0.9) return;
    const destino = Math.max(0, cena.getBoundingClientRect().top + window.scrollY + cena.offsetHeight - window.innerHeight);
    if (window.rovMotor) window.rovMotor.lenis.scrollTo(destino, { immediate: true });
    else window.scrollTo(0, destino);
    ScrollTrigger.update();
    percurso.gatilho.getTween()?.progress(1);
    percurso.linha.progress(1);
  };
  // Âncora direta (#solucoes) ou hashchange: pousa no fim da cena, como o clique no header (banca B2/B4).
  // Enquanto a pessoa não rolar, o pouso é refeito depois de cada reconstrução de layout (alturas finais).
  let ancoraViva = false;
  let timerAncora = 0;
  const temCena = (alvo: HTMLElement): boolean => !!(
    alvo.closest('.cena.cena--ativa, .cena--mobile-topo') ?? alvo.querySelector('.cena.cena--ativa, .cena--mobile-topo')
  );
  const pousar = (): void => {
    const id = decodeURIComponent(location.hash.slice(1));
    const alvo = id ? document.getElementById(id) : null;
    if (!alvo || !window.rovMotor || !temCena(alvo)) return;
    window.rovMotor.irPara(alvo, true);
    ScrollTrigger.update();
  };
  const pousarNaAncora = (): void => {
    ancoraViva = true;
    pousar();
  };
  const repousar = (): void => {
    window.clearTimeout(timerAncora);
    if (!ancoraViva) return;
    timerAncora = window.setTimeout(() => { if (ancoraViva && !desligado) pousar(); }, 120);
  };
  const soltarAncora = (): void => { ancoraViva = false; };
  const aoLayout = new ResizeObserver(repousar);
  aoLayout.observe(document.body);
  const eventosPessoa = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
  for (const ev of eventosPessoa) window.addEventListener(ev, soltarAncora, { passive: true });
  const destroy = (): void => {
    if (desligado) return;
    desligado = true;
    window.clearTimeout(timer);
    window.removeEventListener('resize', aoRedimensionar);
    document.removeEventListener('focusin', aoFocar);
    window.removeEventListener('hashchange', pousarNaAncora);
    window.clearTimeout(timerAncora);
    aoLayout.disconnect();
    for (const ev of eventosPessoa) window.removeEventListener(ev, soltarAncora);
    reduzido.removeEventListener('change', aoMovimento);
    limpar();
    divisoes.forEach((split) => split.revert());
    divisoes.clear();
    ScrollTrigger.refresh();
  };
  const aoMovimento = (): void => { if (reduzido.matches) destroy(); };

  montar();
  window.addEventListener('resize', aoRedimensionar);
  document.addEventListener('focusin', aoFocar);
  reduzido.addEventListener('change', aoMovimento);
  window.addEventListener('hashchange', pousarNaAncora);
  pousarNaAncora();
  // A fonte pode terminar de baixar depois do motor: verifica o cabimento novamente sem refazer o SplitText.
  if (document.fonts.status !== 'loaded') void document.fonts.ready.then(() => { if (!desligado) aoRedimensionar(); });
  return { destroy };
}
