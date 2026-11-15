/** Atualiza o capítulo ao cruzar o centro da tela, inclusive sem o motor. */
export function init(root: HTMLElement): { destroy(): void } {
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'));
  const pares = links.flatMap((link) => {
    const id = link.getAttribute('href')?.slice(1);
    const secao = id ? document.getElementById(id) : null;
    if (!secao) return [];
    // Cena presa ("O problema"): o capítulo vale a cena inteira. Seção em zona de viagem: só a PRIMEIRA seção da zona
    // usa a zona inteira como caixa (o capítulo muda quando a zona cruza o meio da tela); as demais (prova, perguntas)
    // usam a própria seção, senão acenderiam junto com a primeira.
    const zona = secao.closest<HTMLElement>('.zona--trecho');
    const primeiraDaZona = zona?.querySelector<HTMLElement>('[data-section]') === secao;
    const caixa = secao.closest<HTMLElement>('.cena') ?? (zona && primeiraDaZona ? zona : secao);
    return [{ link, caixa }];
  });
  let ativoAtual: HTMLAnchorElement | null = null;
  let raf = 0;
  const marcar = (link: HTMLAnchorElement): void => {
    if (link === ativoAtual) return;
    ativoAtual = link;
    for (const item of links) {
      if (item === link) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    }
  };
  const atualizar = (): void => {
    const meio = window.innerHeight / 2;
    let atual = pares[0];
    for (const par of pares) {
      if (par.caixa.getBoundingClientRect().top <= meio) atual = par;
      else break;
    }
    if (atual) marcar(atual.link);
  };
  const agendar = (): void => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      atualizar();
    });
  };
  const observador = new IntersectionObserver(agendar, { rootMargin: '-49% 0px -49% 0px', threshold: 0 });
  pares.forEach(({ caixa }) => observador.observe(caixa));
  const aoClicar = (evento: MouseEvent): void => {
    const alvo = evento.target;
    if (!(alvo instanceof Element)) return;
    const link = alvo.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || !root.contains(link) || !window.rovMotor || evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
    const ancora = link.getAttribute('href');
    if (!ancora || !document.getElementById(ancora.slice(1))) return;
    evento.preventDefault();
    window.rovMotor.irPara(ancora);
  };
  root.addEventListener('click', aoClicar);
  window.addEventListener('resize', agendar, { passive: true });
  atualizar();
  return {
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      observador.disconnect();
      root.removeEventListener('click', aoClicar);
      window.removeEventListener('resize', agendar);
    },
  };
}
