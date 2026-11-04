// Contrato HTML: [data-midia] contém video[data-loop], poster e button[data-ativar].
// A apresentação reage a data-estado: poster, carregando, pronto, ativar, erro.
export function initLoops({ regime, raiz = document, seletor = 'video[data-loop]' } = {}) {
  if (!['SERENO', 'INTENSO'].includes(regime)) throw new TypeError('Defina o regime de loop do site.');
  const movimento = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 1024px)');
  const conexao = navigator.connection;
  let vivo = true;
  const estados = [...raiz.querySelectorAll(seletor)].map(video => ({
    video, caixa: video.closest('[data-midia]') || video,
    botao: video.closest('[data-midia]')?.querySelector('[data-ativar]'),
    perto: false, visivel: false, autorizado: false, bloqueado: false,
    erro: false, preparando: false, versao: 0, timer: null,
  }));
  const estado = (s, valor) => {
    s.caixa.dataset.estado = valor;
    if (s.botao) s.botao.hidden = valor !== 'ativar' && valor !== 'erro';
  };
  const reduzido = () => regime === 'INTENSO' && movimento.matches;
  const permitido = s => !reduzido() && (!conexao?.saveData || s.autorizado);
  const podeTocar = s => vivo && !s.erro && !s.bloqueado && s.visivel && !document.hidden && permitido(s);
  const parar = s => { s.video.pause(); };
  const falhar = s => {
    if (!vivo || s.erro) return;
    s.erro = true;
    s.versao++;
    clearTimeout(s.timer);
    s.timer = null;
    s.preparando = false;
    parar(s);
    estado(s, 'erro');
  };
  const carregar = s => {
    if (!s.perto || !permitido(s) || document.hidden || s.erro) return;
    const fonte = desktop.matches ? s.video.dataset.src : (s.video.dataset.srcMobile || s.video.dataset.src);
    if (!fonte) { falhar(s); return; }
    if (s.video.getAttribute('src') === fonte) return;
    s.versao++;
    s.preparando = false;
    parar(s);
    estado(s, 'carregando');
    s.video.preload = 'auto';
    s.video.src = fonte;
    s.video.load();
    clearTimeout(s.timer);
    s.timer = setTimeout(() => falhar(s), 20000);
  };
  const tocar = async s => {
    if (!podeTocar(s) || s.preparando || !s.video.getAttribute('src')) return;
    if (!s.video.paused) return;
    const versao = s.versao;
    s.preparando = true;
    try {
      await s.video.play();
      if (!vivo) { parar(s); return; }
      if (versao !== s.versao) return;
      if (!podeTocar(s)) parar(s);
      else if (s.video.readyState >= 2) estado(s, 'pronto');
    } catch (e) {
      if (!vivo || versao !== s.versao) return;
      if (e.name === 'NotAllowedError') {
        s.bloqueado = true;
        estado(s, 'ativar');
      } else if (e.name !== 'AbortError') falhar(s);
    } finally {
      if (versao === s.versao) s.preparando = false;
    }
  };
  const sincronizar = s => {
    if (!vivo) return;
    if (!permitido(s)) {
      parar(s);
      estado(s, reduzido() ? 'poster' : 'ativar');
      return;
    }
    carregar(s);
    if (podeTocar(s)) tocar(s);
    else parar(s);
  };
  const proximidade = new IntersectionObserver(entradas => {
    for (const e of entradas) {
      const s = estados.find(s => s.video === e.target);
      s.perto = e.isIntersecting;
      sincronizar(s);
    }
  }, { rootMargin: '100% 0px' });
  const visibilidade = new IntersectionObserver(entradas => {
    for (const e of entradas) {
      const s = estados.find(s => s.video === e.target);
      s.visivel = e.isIntersecting && e.intersectionRatio >= 0.25;
      sincronizar(s);
    }
  }, { threshold: [0, 0.25] });
  const todos = () => estados.forEach(sincronizar);
  for (const s of estados) {
    s.video.removeAttribute('autoplay');
    s.video.muted = s.video.defaultMuted = true;
    s.video.loop = s.video.playsInline = true;
    s.video.preload = 'none';
    s.ativar = () => {
      if (!vivo || reduzido()) return;
      const tinhaErro = s.erro;
      s.autorizado = true;
      s.bloqueado = s.erro = false;
      s.perto = true;
      if (tinhaErro) { s.video.removeAttribute('src'); s.video.load(); }
      sincronizar(s);
      // O play acontece ainda dentro do gesto, inclusive antes de canplay.
      tocar(s);
    };
    s.pronto = () => {
      clearTimeout(s.timer);
      s.timer = null;
      if (s.erro || !permitido(s) || s.bloqueado) return;
      estado(s, 'pronto');
      sincronizar(s);
    };
    s.falhar = () => falhar(s);
    s.video.addEventListener('loadeddata', s.pronto);
    s.video.addEventListener('error', s.falhar);
    s.botao?.addEventListener('click', s.ativar);
    estado(s, permitido(s) ? 'poster' : reduzido() ? 'poster' : 'ativar');
    proximidade.observe(s.video);
    visibilidade.observe(s.video);
  }
  movimento.addEventListener('change', todos);
  desktop.addEventListener('change', todos);
  conexao?.addEventListener?.('change', todos);
  document.addEventListener('visibilitychange', todos);
  return {
    destruir() {
      if (!vivo) return;
      vivo = false;
      proximidade.disconnect();
      visibilidade.disconnect();
      movimento.removeEventListener('change', todos);
      desktop.removeEventListener('change', todos);
      conexao?.removeEventListener?.('change', todos);
      document.removeEventListener('visibilitychange', todos);
      for (const s of estados) {
        s.versao++;
        clearTimeout(s.timer);
        parar(s);
        s.video.removeEventListener('loadeddata', s.pronto);
        s.video.removeEventListener('error', s.falhar);
        s.botao?.removeEventListener('click', s.ativar);
        s.video.removeAttribute('src');
        s.video.load();
        estado(s, 'poster');
      }
    },
  };
}
