// Efeitos 6 e 7 (docs/MOTION.md) na seção "Como funciona": o croqui a lápis do fundo (pintado pelo motor) ganha
// anotações desenhadas pelo scroll. A seção é alta e o palco fica preso (sticky, CSS); uma timeline de duração 1,
// ligada ao scroll com scrub, conduz tudo e é 100% reversível:
//   para cada etapa  → um ponto e um anel nascem no pássaro → a linha-guia se desenha até o rótulo → número, título e texto entram
//                      (junto: cotas, círculos tracejados, esquemas em linha fina, estrelas e anotações à mão)
//   no fim           → "Feito sob" e "medida." (escrita composta da esquerda para a direita, com o traço embaixo) e a frase de apoio
//   por último       → as três garantias.
// Layout compacto (celular, tablet em pé): sem linhas e desenhos; marcadores numerados no pássaro e um cartão por vez.
// Movimento reduzido: sem timeline, tudo já aparece desenhado (só as linhas-guia são ajustadas ao texto medido).
//
// CONTRATO COM O MOTOR (fundo = 1º quadro do S5.mp4, 1920 × 1080, cover com object-position 50% 50%):
//   progresso  0 → 1 = da hora em que o palco prende (topo da seção no topo da tela) até ele se soltar
//              (rodapé da seção no rodapé da tela). O motor segura o quadro 0 durante todo esse percurso.
//   0 → 0,78   coreografia (chamadas, título, garantias) e pausa de leitura até 0,88.
//   0,88 → 1   SAÍDA: toda a camada de anotações some (fade + subida) por scroll, reversível. Em 1 o palco está vazio
//              e se solta: a partir daí o motor pode tocar o S5 (as âncoras já não batem com o pássaro do vídeo).
// Como ler isso (qualquer um serve):
//   - sentinelas no DOM, em posição de rolagem real: [data-croqui-ini] (progresso 0), [data-croqui-saida] (0,88) e
//     [data-croqui-fim] (1). Passou do ponto quando `getBoundingClientRect().top <= 0`.
//   - atributos/variáveis na seção #como-funciona: data-croqui-progresso e --croqui-progresso (0–1), data-croqui-saida
//     e --croqui-saida (0–1, só a saída), data-croqui-fase = 'coreografia' | 'leitura' | 'saida' | 'fim'.
//   - evento `rov:croqui` em window, com detail { progresso, saida, fase }, a cada mudança significativa de scroll na faixa.
//   - constantes exportadas: CROQUI_SAIDA_EM (0,88) e CROQUI_COREOGRAFIA_FIM (0,78).
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Mesma condição do CSS (ComoFunciona.astro e CroquiAnotacoes.astro).
const COMPACTO = '(max-width: 1079px), (max-aspect-ratio: 149/100)';
const IMG_L = 1920;
const IMG_A = 1080;

/** Cada etapa ocupa um passo da timeline. */
const INICIO = 0.02;
const PASSO = 0.158;
const FIM_ETAPAS = INICIO + 5 * PASSO; // 0,81
const TITULO_EM = 0.8;
const GARANTIAS_EM = 0.92;
/** A coreografia (escrita em 0–1 acima) é comprimida em 0–COREOGRAFIA_FIM; depois vêm a pausa e a saída. */
const COREOGRAFIA_FIM = 0.78;
const SAIDA_EM = 0.88;
export const CROQUI_COREOGRAFIA_FIM = COREOGRAFIA_FIM;
export const CROQUI_SAIDA_EM = SAIDA_EM;

type Efeito = { destroy(): void };

interface InfoEtapa {
  li: HTMLElement;
  titulo: HTMLElement;
  guia: SVGPathElement;
  ax: number;
  ay: number;
  ladoDireita: boolean;
  ultimoD: string;
}

export function init(root: HTMLElement): Efeito {
  const palco = root.querySelector<HTMLElement>('[data-palco]');
  const svg = root.querySelector<SVGSVGElement>('svg.croqui-notas');
  if (!palco || !svg) return { destroy() {} };

  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compacto = window.matchMedia(COMPACTO);
  const itens = [...root.querySelectorAll<HTMLElement>('.etapa')];

  // Cache único das referências SVG/DOM por etapa (evita querySelector repetido em resize).
  const etapasInfo: InfoEtapa[] = [];
  itens.forEach((li, i) => {
    const guia = svg.querySelector<SVGPathElement>(`.g-etapa[data-etapa="${i + 1}"] .guia`);
    const ponto = svg.querySelector<SVGCircleElement>(`.g-etapa[data-etapa="${i + 1}"] .ponto`);
    const titulo = li.querySelector<HTMLElement>('.etapa__titulo');
    if (!guia || !ponto || !titulo) return;
    etapasInfo.push({
      li,
      titulo,
      guia,
      ax: Number(ponto.getAttribute('cx')),
      ay: Number(ponto.getAttribute('cy')),
      ladoDireita: li.dataset.lado === 'direita',
      ultimoD: guia.getAttribute('d') ?? '',
    });
  });

  // Pré-mede comprimentos dos círculos tracejados em lote (antes de qualquer escrita GSAP).
  const tracejadosSvg = [...svg.querySelectorAll<SVGGeometryElement>('.tracejado')];
  const comprimentosTracejado = new Map<SVGGeometryElement, number>();
  for (const el of tracejadosSvg) {
    comprimentosTracejado.set(el, el.getTotalLength());
  }

  const faixaMedida = document.createRange();
  let linha: gsap.core.Timeline | undefined;
  let gatilho: ScrollTrigger | undefined;
  let medida = 0;
  let desligado = false;
  const desfazer: (() => void)[] = [];
  // O que a timeline anima: ao desmontar só se limpa isso (os atributos `transform` do SVG do servidor não podem sumir).
  const opacos = new Set<Element>();
  const transformados = new Set<Element>();

  // ---------- Linhas-guia: leitura em lote antes da escrita (zero layout thrash) ----------
  const ajustarGuias = (): void => {
    if (compacto.matches || etapasInfo.length === 0) return;
    const caixa = palco.getBoundingClientRect();
    if (caixa.width === 0 || caixa.height === 0) return;
    const esc = Math.max(caixa.width / IMG_L, caixa.height / IMG_A);
    const ox = (caixa.width - IMG_L * esc) / 2;
    const oy = (caixa.height - IMG_A * esc) / 2;

    // Fase 1: somente leituras de layout.
    const atualizacoes: { info: InfoEtapa; d: string }[] = [];
    for (const info of etapasInfo) {
      const caixaLi = info.li.getBoundingClientRect();
      // offsetTop ignora a transformação de entrada do título (ele sobe 14 px ao aparecer).
      const centroY = caixaLi.top + info.titulo.offsetTop + info.titulo.offsetHeight / 2;
      let bordaX: number;
      if (info.ladoDireita) {
        faixaMedida.selectNodeContents(info.titulo);
        bordaX = faixaMedida.getBoundingClientRect().right + 9;
      } else {
        bordaX = caixaLi.left - 11;
      }
      const sx = (bordaX - caixa.left - ox) / esc;
      const sy = (centroY - caixa.top - oy) / esc;
      const cotovelo = info.ladoDireita ? sx + 56 : sx - 56;
      const d = `M${info.ax} ${info.ay}L${cotovelo.toFixed(1)} ${sy.toFixed(1)}L${sx.toFixed(1)} ${sy.toFixed(1)}`;
      if (d !== info.ultimoD) atualizacoes.push({ info, d });
    }

    // Fase 2: somente escritas no DOM.
    for (const { info, d } of atualizacoes) {
      info.ultimoD = d;
      info.guia.setAttribute('d', d);
    }
  };

  // ---------- Timeline ----------
  const construir = (): void => {
    const modoCompacto = compacto.matches;
    // Filha da `principal` (adicionada no fim, no mesmo instante): quem a conduz é a pai, por isso não nasce pausada.
    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    const limpezas: (() => void)[] = [];

    const q = <T extends Element>(seletor: string, de: ParentNode = root): T[] => [...de.querySelectorAll<T>(seletor)];
    const surgir = (alvos: Element | Element[], em: number, dur: number, y = 14): void => {
      [alvos].flat().forEach((el) => transformados.add(el));
      tl.fromTo(
        alvos,
        { opacity: 0, y, force3D: true },
        { opacity: 1, y: 0, duration: dur, ease: 'power3.out', force3D: true, immediateRender: true },
        em,
      );
    };
    /** Traço contínuo: a linha é desenhada com stroke-dashoffset (os caminhos têm pathLength = 1). */
    const desenhar = (alvo: SVGElement, em: number, dur: number): void => {
      gsap.set(alvo, { strokeDasharray: 1, strokeDashoffset: 1 });
      tl.fromTo(alvo, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur, ease: 'power1.inOut', immediateRender: true }, em);
      limpezas.push(() => gsap.set(alvo, { clearProps: 'strokeDasharray,strokeDashoffset' }));
    };
    /** Círculo tracejado: padrões pré-calculados para evitar alocação de strings em cada quadro. */
    const tracejar = (alvo: SVGGeometryElement, em: number, dur: number): void => {
      const [traco = 5, vao = 6] = (alvo.dataset.dash ?? '5 6').split(' ').map(Number);
      const comprimento = comprimentosTracejado.get(alvo) ?? alvo.getTotalLength();
      const quantos = Math.max(1, Math.floor(comprimento / (traco + vao)));
      const padroes: string[] = new Array<string>(quantos + 1);
      padroes[0] = `0 ${comprimento + 10}`;
      const segmento = `${traco} ${vao} `;
      const cauda = `0 ${comprimento + traco + vao + 10}`;
      for (let i = 1; i <= quantos; i++) padroes[i] = `${segmento.repeat(i)}${cauda}`;

      const estado = { p: 0 };
      let ultimo = -1;
      const aplicar = (): void => {
        const k = Math.min(quantos, Math.max(0, Math.ceil(estado.p * quantos)));
        if (k === ultimo) return;
        ultimo = k;
        alvo.style.strokeDasharray = padroes[k]!;
      };
      aplicar();
      tl.fromTo(estado, { p: 0 }, { p: 1, duration: dur, ease: 'power1.inOut', onUpdate: aplicar, onReverseComplete: aplicar, immediateRender: false }, em);
      limpezas.push(() => alvo.style.removeProperty('stroke-dasharray'));
    };
    const nascer = (alvo: Element, em: number, dur: number, de = 0): void => {
      transformados.add(alvo);
      tl.fromTo(
        alvo,
        { scale: de, opacity: 0, transformOrigin: '50% 50%', force3D: true },
        { scale: 1, opacity: 1, duration: dur, ease: 'back.out(2)', force3D: true, immediateRender: true },
        em,
      );
    };

    // Detalhe técnico de cada etapa: o que há no grupo se desenha junto, em sequência curta.
    const detalhe = (n: number, inicio: number, janela: number): void => {
      const grupo = svg.querySelector<SVGGElement>(`.g-detalhe[data-detalhe="${n}"]`);
      if (!grupo) return;
      const tracos = q<SVGGeometryElement>('path.traco, circle.traco', grupo);
      const tracejados = q<SVGGeometryElement>('.tracejado', grupo);
      const textos = q<SVGTextElement>('.cota, .nota', grupo);
      const estrelas = q<SVGGElement>('.estrela', grupo);
      const dur = janela * 0.55;
      const passo = tracos.length > 1 ? (janela - dur) / (tracos.length - 1) : 0;
      tracos.forEach((el, i) => desenhar(el, inicio + i * passo, dur));
      tracejados.forEach((el) => tracejar(el, inicio, janela * 0.8));
      textos.forEach((el, i) => {
        opacos.add(el);
        tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: janela * 0.35, ease: 'power3.out', immediateRender: true }, inicio + janela * 0.55 + i * 0.006);
      });
      estrelas.forEach((el, i) => nascer(el, inicio + janela * 0.2 + i * 0.01, janela * 0.4));
    };

    // ----- Etapas -----
    for (let i = 0; i < itens.length; i++) {
      const li = itens[i]!;
      const s = INICIO + i * PASSO;
      const grupo = svg.querySelector<SVGGElement>(`.g-etapa[data-etapa="${i + 1}"]`);
      const marcador = svg.querySelector<SVGGElement>(`.g-marcador[data-etapa="${i + 1}"] .marcador`);
      if (!modoCompacto && grupo) {
        const anel = grupo.querySelector('.anel');
        const ponto = grupo.querySelector('.ponto');
        const guia = grupo.querySelector<SVGPathElement>('.guia');
        if (ponto) nascer(ponto, s, 0.03);
        if (anel) {
          transformados.add(anel);
          tl.fromTo(
            anel,
            { scale: 0.2, opacity: 0, transformOrigin: '50% 50%', force3D: true },
            { scale: 1, opacity: 0.55, duration: 0.045, ease: 'power3.out', force3D: true, immediateRender: true },
            s,
          );
        }
        if (guia) desenhar(guia, s + 0.03, 0.06);
        const partes = q<HTMLElement>('[data-parte]', li);
        partes.forEach((p, k) => surgir(p, s + 0.075 + k * 0.012, 0.03));
        detalhe(i + 1, s + 0.05, 0.1);
      } else if (modoCompacto) {
        if (marcador) nascer(marcador, s, 0.04);
        // Um cartão por vez: entra no passo e sai um instante antes do próximo.
        const sai = i === itens.length - 1 ? TITULO_EM - 0.02 : s + PASSO - 0.012;
        transformados.add(li);
        tl.fromTo(
          li,
          { opacity: 0, y: 14, force3D: true },
          { opacity: 1, y: 0, duration: 0.035, ease: 'power3.out', force3D: true, immediateRender: true },
          s + 0.01,
        );
        tl.to(li, { opacity: 0, y: -8, duration: 0.012, ease: 'power1.in', force3D: true }, sai);
      }
    }

    // ----- Título -----
    const bloco = q<HTMLElement>('[data-bloco]')[0];
    let janelaEscrita: HTMLElement | null = null;
    let conteudoEscrita: HTMLElement | null = null;
    if (bloco) {
      const rotulo = bloco.querySelector('[data-rotulo]');
      const linhaTitulo = bloco.querySelector('[data-linha-titulo]');
      const palavra = bloco.querySelector<HTMLElement>('[data-medida-texto]');
      const traco = bloco.querySelector<SVGPathElement>('.como__traco path');
      const apoio = bloco.querySelector<HTMLElement>('[data-apoio]');
      if (modoCompacto) {
        transformados.add(bloco);
        tl.fromTo(
          bloco,
          { opacity: 0, y: 14, force3D: true },
          { opacity: 1, y: 0, duration: 0.04, ease: 'power3.out', force3D: true, immediateRender: true },
          TITULO_EM,
        );
      } else {
        if (rotulo) surgir(rotulo, TITULO_EM, 0.03, 10);
        if (linhaTitulo) surgir(linhaTitulo, TITULO_EM + 0.01, 0.04, 16);
      }
      if (palavra) {
        // Revelação composta (sem clip-path): janela e conteúdo deslizam em sentidos opostos via translate3d.
        const janela = document.createElement('span');
        janela.className = 'rov-escrita-janela rov-escrita-janela--bloco';
        const conteudo = document.createElement('span');
        conteudo.className = 'rov-escrita-conteudo';
        while (palavra.firstChild) conteudo.appendChild(palavra.firstChild);
        janela.appendChild(conteudo);
        palavra.appendChild(janela);
        janelaEscrita = janela;
        conteudoEscrita = conteudo;
        opacos.add(janela);
        transformados.add(janela);
        transformados.add(conteudo);
        tl.fromTo(
          janela,
          { opacity: 0 },
          { opacity: 1, duration: 0.004, ease: 'none', immediateRender: true },
          TITULO_EM + 0.04,
        );
        tl.fromTo(
          janela,
          { xPercent: -100, force3D: true },
          { xPercent: 0, duration: 0.07, ease: 'power1.inOut', force3D: true, immediateRender: true },
          TITULO_EM + 0.04,
        );
        tl.fromTo(
          conteudo,
          { xPercent: 100, force3D: true },
          { xPercent: 0, duration: 0.07, ease: 'power1.inOut', force3D: true, immediateRender: true },
          TITULO_EM + 0.04,
        );
        limpezas.push(() => {
          gsap.set([janela, conteudo], { clearProps: 'transform,willChange' });
          while (conteudo.firstChild) palavra.insertBefore(conteudo.firstChild, janela);
          janela.remove();
        });
      }
      if (traco) desenhar(traco, TITULO_EM + 0.105, 0.03);
      // Frase de apoio: entra depois do traço de "medida." (no compacto o bloco inteiro já entrou junto) e sai com a camada.
      if (apoio && !modoCompacto) surgir(apoio, TITULO_EM + 0.115, 0.04, 10);
    }

    // ----- Garantias -----
    const garantias = q<HTMLElement>('[data-garantias]')[0];
    if (garantias) {
      transformados.add(garantias);
      tl.fromTo(
        garantias,
        { opacity: 0, y: 26, force3D: true },
        { opacity: 1, y: 0, duration: 0.05, ease: 'power3.out', force3D: true, immediateRender: true },
        GARANTIAS_EM,
      );
      q<HTMLElement>('[data-garantia]', garantias).forEach((g, i) => {
        transformados.add(g);
        tl.fromTo(
          g,
          { opacity: 0, y: 8, force3D: true },
          { opacity: 1, y: 0, duration: 0.03, ease: 'power3.out', force3D: true, immediateRender: true },
          GARANTIAS_EM + 0.02 + i * 0.012,
        );
      });
    }

    // Duração fixa de 1: o fim da timeline fica livre (leitura) até a seção se soltar.
    tl.to({}, { duration: 0.0001 }, 1 - 0.0001);

    // Marcador ativo (compacto): só altera o DOM quando o índice ativo muda.
    const marcadores = q<SVGGElement>('.g-marcador .marcador', svg);
    let ultimoMarcador = -2;
    const atualizar = (p: number): void => {
      const atual = p > FIM_ETAPAS ? -1 : Math.min(4, Math.max(0, Math.floor((p - INICIO) / PASSO)));
      if (atual === ultimoMarcador) return;
      ultimoMarcador = atual;
      marcadores.forEach((m, i) => m.classList.toggle('ativo', i === atual));
    };

    // Principal (duração 1): coreografia comprimida em 0–0,78, pausa de leitura e a saída das anotações em 0,88–1.
    const principal = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    tl.duration(COREOGRAFIA_FIM);
    principal.add(tl, 0);
    const camada = q<HTMLElement>('[data-camada]')[0];
    if (camada) {
      transformados.add(camada);
      principal.fromTo(
        camada,
        { opacity: 1, y: 0, force3D: true },
        { opacity: 0, y: -36, duration: 1 - SAIDA_EM, ease: 'power1.in', force3D: true, immediateRender: false },
        SAIDA_EM,
      );
    }
    principal.to({}, { duration: 0.0001 }, 1 - 0.0001);

    const fases = (p: number): 'coreografia' | 'leitura' | 'saida' | 'fim' =>
      p >= 0.9999 ? 'fim' : p >= SAIDA_EM ? 'saida' : p >= COREOGRAFIA_FIM ? 'leitura' : 'coreografia';

    let ultimoP = -1;
    let ultimoSaida = -1;
    let ultimaFase = '';
    let ultimoPStr = '';
    let ultimoSaidaStr = '';

    const anunciar = (p: number): void => {
      const pClamp = Math.min(1, Math.max(0, p));
      const saida = Math.min(1, Math.max(0, (pClamp - SAIDA_EM) / (1 - SAIDA_EM)));
      const fase = fases(pClamp);
      const mudouExtremo = (pClamp === 0 && ultimoP !== 0) || (pClamp === 1 && ultimoP !== 1);
      if (
        !mudouExtremo &&
        fase === ultimaFase &&
        Math.abs(pClamp - ultimoP) < 0.001 &&
        Math.abs(saida - ultimoSaida) < 0.001
      ) {
        return;
      }
      ultimoP = pClamp;
      ultimoSaida = saida;
      const pStr = pClamp.toFixed(4);
      const saidaStr = saida.toFixed(4);
      if (pStr !== ultimoPStr) {
        ultimoPStr = pStr;
        root.style.setProperty('--croqui-progresso', pStr);
        root.dataset.croquiProgresso = pStr;
      }
      if (saidaStr !== ultimoSaidaStr) {
        ultimoSaidaStr = saidaStr;
        root.style.setProperty('--croqui-saida', saidaStr);
        root.dataset.croquiSaida = saidaStr;
      }
      if (fase !== ultimaFase) {
        ultimaFase = fase;
        root.dataset.croquiFase = fase;
      }
      window.dispatchEvent(new CustomEvent('rov:croqui', { detail: { progresso: pClamp, saida, fase } }));
    };

    const setWillChange = (ativo: boolean): void => {
      if (camada) camada.style.willChange = ativo ? 'transform, opacity' : '';
      if (janelaEscrita) janelaEscrita.style.willChange = ativo ? 'transform' : '';
      if (conteudoEscrita) conteudoEscrita.style.willChange = ativo ? 'transform' : '';
    };

    linha = principal;
    gatilho = ScrollTrigger.create({
      trigger: root,
      start: 'top top',
      end: 'bottom bottom',
      animation: principal,
      scrub: 0.15,
      invalidateOnRefresh: true,
      onToggle: (self) => setWillChange(self.isActive),
      onUpdate: (self) => {
        atualizar(self.progress / COREOGRAFIA_FIM);
        anunciar(self.progress);
      },
    });
    setWillChange(gatilho.isActive);
    atualizar(gatilho.progress / COREOGRAFIA_FIM);
    anunciar(gatilho.progress);
    limpezas.push(() => {
      setWillChange(false);
      ['--croqui-progresso', '--croqui-saida'].forEach((v) => root.style.removeProperty(v));
      delete root.dataset.croquiProgresso;
      delete root.dataset.croquiSaida;
      delete root.dataset.croquiFase;
    });
    desfazer.push(() => limpezas.splice(0).forEach((f) => f()));
  };

  const limpar = (): void => {
    gatilho?.kill();
    gatilho = undefined;
    linha?.kill();
    linha = undefined;
    desfazer.splice(0).forEach((f) => f());
    // Volta tudo ao estado "já desenhado" do HTML do servidor.
    if (opacos.size) gsap.set([...opacos], { clearProps: 'opacity' });
    if (transformados.size) gsap.set([...transformados], { clearProps: 'opacity,transform,translate,scale,willChange' });
    opacos.clear();
    transformados.clear();
    svg.querySelectorAll('.marcador').forEach((m) => m.classList.remove('ativo'));
  };

  const montar = (): void => {
    if (desligado) return;
    limpar();
    ajustarGuias();
    if (reduzido.matches || !document.documentElement.classList.contains('motor-ativo')) {
      root.classList.add('como--estatico');
      return;
    }
    root.classList.remove('como--estatico');
    try {
      construir();
    } catch (erro) {
      // Sem a coreografia a seção continua legível (layout estático).
      console.error('[croqui-anotacoes] falhou', erro);
      limpar();
      root.classList.add('como--estatico');
    }
    ScrollTrigger.refresh();
  };

  const aoRedimensionar = (): void => {
    window.cancelAnimationFrame(medida);
    medida = window.requestAnimationFrame(() => {
      if (!desligado) ajustarGuias();
    });
  };
  const aoTrocarModo = (): void => montar();

  montar();
  window.addEventListener('resize', aoRedimensionar);
  compacto.addEventListener('change', aoTrocarModo);
  reduzido.addEventListener('change', aoTrocarModo);
  // A fonte do título muda a largura medida das linhas-guia.
  if (document.fonts && document.fonts.status !== 'loaded') {
    void document.fonts.ready.then(() => { if (!desligado) aoRedimensionar(); });
  }
  // Cenas/entradas reconstroem o layout em resize (rov:cenas): remede.
  window.addEventListener('rov:cenas', aoRedimensionar);

  return {
    destroy() {
      if (desligado) return;
      desligado = true;
      window.cancelAnimationFrame(medida);
      window.removeEventListener('resize', aoRedimensionar);
      window.removeEventListener('rov:cenas', aoRedimensionar);
      compacto.removeEventListener('change', aoTrocarModo);
      reduzido.removeEventListener('change', aoTrocarModo);
      limpar();
      root.classList.remove('como--estatico');
    },
  };
}
