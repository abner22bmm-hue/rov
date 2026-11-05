// Página estática (movimento reduzido, sem motor ou motor com falha): o tema do <html> (header, navegação) acompanha a
// seção que está sob o header. Com o motor, quem decide é `aplicarTema` (motor.ts); aqui só há fundos parados por seção,
// e as seções claras (`.tema-claro`: "A ROV responde", "Módulos", "Como funciona") precisam do header escuro.
let ligado = false;

export function iniciarTemaEstatico(): void {
  if (ligado) return;
  ligado = true;
  const raiz = document.documentElement;
  let agendado = false;
  const atualizar = (): void => {
    agendado = false;
    const header = document.querySelector<HTMLElement>('header.header');
    const y = (header?.offsetHeight ?? 64) / 2;
    const sob = document.elementsFromPoint(window.innerWidth / 2, y).find((el) => el.closest('section[data-section]'));
    const secao = sob?.closest('section[data-section]');
    const claro = secao?.classList.contains('tema-claro') ?? false;
    const tema = claro ? 'dark-on-light' : 'light-on-dark';
    if (raiz.dataset.theme !== tema) raiz.dataset.theme = tema;
  };
  const pedir = (): void => {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(atualizar);
  };
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', pedir, { passive: true });
  atualizar();
}
