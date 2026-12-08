// Motor de scroll da ROV (docs/MOTION.md). Só o orquestrador mexe aqui.
// Canvas fixo + Lenis + GSAP/ScrollTrigger. Desenha o quadro do trecho conforme o scroll, toca os loops
// nas seções que têm loop, troca o tema do texto por capítulo e expõe eventos para os efeitos.
//
// Classes no <html>:
//  - motor-ativo  (posta no <head>, antes da pintura): zonas de viagem existem no layout.
//  - motor-pintou (posta aqui, após o 1º quadro válido): os fundos estáticos das seções somem.
//  - motor-parado (movimento reduzido ou falha): página estática com keyframes.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { chapters as configTrechos, fluxo, motion, pontes } from '../../config/motion';
import { PainelDebug } from './debug';
import { FrameStore } from './frames';
import { LinhaDoTempo, type Estado } from './linha-do-tempo';
import { carregarManifest } from './manifest';
import { NuvensMeioTom } from './nuvens';
import { Pintor } from './pintor';
import { iniciarTemaEstatico } from './tema-estatico';
import { Transicao } from './transicao';
import type { ChapterEntry, LoopEntry, Manifest, Theme } from './types';

/** Evento de cue: o scroll passou pelo quadro marcado (`direcao` 1 = descendo, -1 = subindo). */
export interface CueDisparado {
  trecho: string;
  nome: string;
  direcao: 1 | -1;
}

export interface Motor {
  lenis: Lenis;
  manifest: Manifest;
  /** Estado para a posição REAL do scroll (o alvo). */
  estado(): Estado;
  /** Estado que está de fato na tela: segue o alvo com atraso suave (ver `motion.suavizacao`). */
  estadoExibido(): Estado;
  /** Nomes dos cues que o scroll atual já passou (para quem começa a ouvir depois). */
  cuesPassados(): Set<string>;
  /** Rola até um alvo (âncora, elemento ou posição) com o Lenis. */
  irPara(alvo: string | HTMLElement | number, imediato?: boolean): void;
  destruir(): void;
}

declare global {
  interface Window {
    rovMotor?: Motor;
  }
  interface WindowEventMap {
    'rov:estado': CustomEvent<Estado>;
    'rov:pronto': CustomEvent<Motor>;
    'rov:cue': CustomEvent<CueDisparado>;
    /** Quadro que está de fato na tela (índice na escala desktop), durante a viagem de um trecho com vídeo. */
    'rov:quadro': CustomEvent<{ trecho: string; quadro: number }>;
  }
}

gsap.registerPlugin(ScrollTrigger);

const raiz = document.documentElement;
const consultaReduzido = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Página estática: sem zonas de viagem, keyframes parados como fundo. */
function pararMotor(): void {
  raiz.classList.remove('motor-ativo', 'motor-pintou');
  raiz.classList.add('motor-parado');
  iniciarTemaEstatico();
}

export async function iniciarMotor(): Promise<Motor | null> {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-motor-canvas]');
  if (consultaReduzido.matches || !canvas) {
    pararMotor();
    return null;
  }
  try {
    const motor = await montar(canvas);
    // Se a pessoa ligar "reduzir movimento" com a página aberta, o motor sai e a página fica estática.
    consultaReduzido.addEventListener('change', function aoMudar(e) {
      if (!e.matches) return;
      consultaReduzido.removeEventListener('change', aoMudar);
      motor.destruir();
      pararMotor();
      ScrollTrigger.refresh();
    });
    return motor;
  } catch (erro) {
    console.error('[motor] falhou ao iniciar; página fica estática.', erro);
    pararMotor();
    return null;
  }
}

async function montar(canvas: HTMLCanvasElement): Promise<Motor> {
  const manifest = await carregarManifest();
  const tela: 'desktop' | 'mobile' = window.innerWidth < motion.mobileBreakpoint ? 'mobile' : 'desktop';
  // O conjunto de mídia segue a montagem; o efeito fica leve também ao estreitar a janela depois dela.
  const telaDoEfeito = (): 'desktop' | 'mobile' => document.documentElement.clientWidth < motion.mobileBreakpoint ? 'mobile' : 'desktop';
  const pintor = new Pintor(canvas, motion.maxDevicePixelRatio);
  const quadros = new FrameStore(tela, motion.frameCache.chapters, motion.frameCache.decoded[tela]);
  const linha = new LinhaDoTempo(manifest);
  const porLuminancia = [...motion.placeholderColors].sort((a, b) => luminancia(a) - luminancia(b));
  const coresEscuras = porLuminancia.filter((c) => luminancia(c) <= 0.31);
  const videos = new Map<string, HTMLVideoElement>();
  for (const v of document.querySelectorAll<HTMLVideoElement>('video[data-loop]')) {
    if (v.dataset.loop) videos.set(v.dataset.loop, v);
  }
  const debug = new URLSearchParams(location.search).get('debug') === '1' ? new PainelDebug(tela) : null;
  const canvasTransicao = document.querySelector<HTMLCanvasElement>('[data-transicao]');
  const transicao = canvasTransicao
    ? new Transicao(canvasTransicao, '#FDFDFE', { entrarMs: motion.transitions.flashInMs, sairMs: motion.transitions.flashOutMs })
    : null;
  let navegandoPorAncora = false;
  let fimAncora = 0;
  let ultimaPinturaReal = false;

  const lenis = new Lenis({ autoRaf: false, lerp: motion.lenis.lerp, wheelMultiplier: motion.lenis.wheelMultiplier });
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (tempo: number): void => lenis.raf(tempo * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  let sujo = true;
  // Suavização do filme: `yExibido` (posição de scroll usada para escolher estado e quadro) persegue
  // `window.scrollY` com amortecimento exponencial por dt; ao alcançar o alvo para e deixa de pedir desenho.
  const tauS = motion.suavizacao.tauMs[tela] / 1000;
  let yExibido = window.scrollY;
  const suavizar = (_tempo: number, deltaMs: number): void => {
    if (document.hidden) return;
    const alvo = window.scrollY;
    const dif = alvo - yExibido;
    if (dif === 0) return;
    if (Math.abs(dif) <= motion.suavizacao.paradaPx) {
      yExibido = alvo;
    } else {
      const dt = Math.min(deltaMs, 100) / 1000; // aba em segundo plano: não dá salto
      const passo = dif * (1 - Math.exp(-dt / tauS));
      yExibido += passo;
      if (Math.abs(passo) > 0.2) direcao = passo > 0 ? 1 : -1;
    }
    sujo = true;
  };
  gsap.ticker.add(suavizar); // antes de `desenhar` (mesma ordem de registro)
  let pintou = false;
  let direcao: 1 | -1 = 1;
  let ultimoEstado: Estado | null = null;
  let ultimoTema: Theme | null = null;
  let ultimoTint = '';
  let loopAtivo: string | null = null;
  let liberado = false;
  let destruido = false;
  // Nuvens do modo placeholder: a folha é desenhada no tempo ocioso (e de novo quando a tela muda de tamanho).
  const nuvens = new NuvensMeioTom();
  const temPlaceholder = manifest.chapters.some((c) => c.source === 'placeholder');
  let idNuvens = 0;
  function agendarNuvens(): void {
    if (!liberado || destruido) return;
    const preparar = (): void => {
      if (destruido) return;
      if (temPlaceholder) nuvens.preparar(document.documentElement.clientWidth, document.documentElement.clientHeight);
      if (motion.transitions.modo === 'rolagem') {
        const estado = linha.estado(yExibido);
        const id = estado.tipo === 'viagem' ? estado.transicao?.loop.id : estado.loop?.id;
        pintor.prepararTransicao(telaDoEfeito(), motion.loopFocus[id ?? 'L0']);
      }
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.cancelIdleCallback(idNuvens);
      idNuvens = window.requestIdleCallback(preparar, { timeout: 3000 });
    } else {
      window.clearTimeout(idNuvens);
      idNuvens = window.setTimeout(preparar, 500);
    }
  }

  // O S1 só começa a baixar depois do load (prioridade para o hero), e em duas etapas: o conjunto esparso
  // logo após o load; o resto na primeira interação (roda, toque, tecla) ou 5 s depois do load. Assim quem
  // só olha o hero não baixa o trecho inteiro (revisão 28, D1).
  let s1Completo = false;
  let esperaS1 = 0;
  const INTERACOES = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
  const liberarS1 = (): void => {
    if (s1Completo) return;
    s1Completo = true;
    sujo = true;
    window.clearTimeout(esperaS1);
    for (const ev of INTERACOES) window.removeEventListener(ev, liberarS1);
  };
  for (const ev of INTERACOES) window.addEventListener(ev, liberarS1, { passive: true });
  const aoLoad = (): void => {
    liberado = true;
    sujo = true;
    esperaS1 = window.setTimeout(liberarS1, 5000);
    agendarNuvens();
  };
  if (document.readyState === 'complete') queueMicrotask(aoLoad);
  else window.addEventListener('load', aoLoad, { once: true });

  const PERMANENCIA_MS = 350;
  let chaveEstado = '';
  let desdeEstado = 0;
  let esperaPermanencia = 0;

  quadros.aoCarregar = () => {
    sujo = true;
  };
  lenis.on('scroll', (l: Lenis) => {
    if (l.direction === 1 || l.direction === -1) direcao = l.direction;
    sujo = true;
  });

  const medir = (): void => {
    linha.medir();
    if (pintor.redimensionar()) agendarNuvens();
    sujo = true;
  };
  medir();
  const aoRedimensionar = (): void => {
    medir();
    ScrollTrigger.refresh();
  };
  window.addEventListener('resize', aoRedimensionar);
  const observador = new ResizeObserver(() => medir());
  observador.observe(document.body);

  const heroIds = new Set<string>();
  {
    let acum = true;
    for (const c of manifest.chapters) {
      if (!acum) break;
      heroIds.add(c.id);
      if (c.section !== null) acum = false;
    }
  }
  const s1 = manifest.chapters[0]?.id;
  const desenhar = (): void => {
    if (!sujo || document.hidden) return;
    sujo = false;
    const inicio = performance.now();
    const estado = linha.estado(yExibido);
    const noHero = estado.tipo === 'loop' && estado.secao === 'hero';
    const pedidos = linha
      .prioridade(estado, direcao)
      .filter((p) => liberado || !noHero || !heroIds.has(p.trecho.id))
      .map((p) => (noHero && p.trecho.id === s1 ? { trecho: p.trecho, completo: s1Completo } : p));
    // Rolagem rápida: um trecho só baixa inteiro depois de PERMANENCIA_MS nele; quem passa voando fica com o
    // conjunto esparso, que basta para a imagem em alta velocidade (revisão do motor, volta 06). Trocar entre
    // viagem ↔ parado no mesmo trecho, ou seguir na zona do hero já liberada, não pausa o download.
    const chave = estado.tipo === 'loop' ? '' : estado.trecho.id;
    if (chave !== chaveEstado) {
      chaveEstado = chave;
      desdeEstado = performance.now();
      window.clearTimeout(esperaPermanencia);
      esperaPermanencia = window.setTimeout(() => {
        sujo = true;
      }, PERMANENCIA_MS + 20);
    }
    const passando = chave !== '' && !(heroIds.has(chave) && s1Completo) && performance.now() - desdeEstado < PERMANENCIA_MS;
    quadros.manter(passando ? pedidos.map((p) => ({ trecho: p.trecho, completo: false })) : pedidos);
    // Antes do desenho: o loop que entra em cena volta ao começo (pose igual à do filme) antes de ser desenhado.
    if (modoRolagem) gerirLoopsRolagem(estado);
    // O centro da viagem preserva ambas as pontas para a volta. Só o repouso encerra as capturas.
    if (estado.tipo !== 'viagem' && !retomandoSaida) pintor.limparTransicao();
    const ok = pintarEstado(estado);
    ultimaPinturaReal = ok;
    if (ok && !pintou) {
      pintou = true;
      raiz.classList.add('motor-pintou');
    }
    aplicarTema(estado);
    aplicarLoop(estado);
    atualizarCues(estado);
    if (mudou(estado, ultimoEstado)) window.dispatchEvent(new CustomEvent('rov:estado', { detail: estado }));
    ultimoEstado = estado;
    const custo = performance.now() - inicio;
    debug?.atualizar(estado, quadros, custo, loopAtivo);
    if (debug) {
      performance.measure('rov:desenho', { start: inicio, duration: custo });
      if (performance.getEntriesByName('rov:desenho').length > 5000) performance.clearMeasures('rov:desenho');
    }
  };
  gsap.ticker.add(desenhar);

  // Cues: posição (quadro desktop) de cada trecho com cues; dispara os que foram cruzados desde a última vez.
  const posicaoCue = new Map<string, number>();
  function atualizarCues(estado: Estado): void {
    const atualId = estado.tipo === 'loop' ? null : estado.trecho.id;
    // Loop em repouso: hero = nada passou; rodapé = tudo passou; loops intermediários (L3, L4) = trecho anterior já passou.
    const iLoop = estado.tipo !== 'loop' ? -1
      : estado.secao === 'rodape' ? manifest.chapters.length
        : estado.secao === 'hero' ? -1
          : (() => {
              const depoisId = estado.loop.id === fluxo.loop
                ? fluxo.depoisDe
                : pontes.find((p) => p.loop === estado.loop.id)?.depoisDe;
              return depoisId ? manifest.chapters.findIndex((c) => c.id === depoisId) : -1;
            })();
    const iAtual = atualId ? manifest.chapters.findIndex((c) => c.id === atualId) : iLoop;
    manifest.chapters.forEach((c, i) => {
      if (c.cues.length === 0) return;
      const total = c.frames.desktop || 1;
      let pos: number;
      if (i < iAtual) pos = total; // trecho já passou
      else if (i > iAtual) pos = -1; // ainda não chegou
      else if (estado.tipo === 'viagem') pos = estado.progresso * (total - 1);
      else pos = total; // parado no fim deste trecho
      const antes = posicaoCue.get(c.id) ?? -1;
      posicaoCue.set(c.id, pos);
      if (pos === antes) return;
      const desce = pos > antes;
      for (const cue of c.cues) {
        const cruzou = desce ? antes < cue.frame && pos >= cue.frame : pos < cue.frame && antes >= cue.frame;
        if (cruzou) {
          window.dispatchEvent(
            new CustomEvent('rov:cue', { detail: { trecho: c.id, nome: cue.name, direcao: desce ? 1 : -1 } }),
          );
        }
      }
    });
  }

  // ---- Troca loop ↔ filme pela rolagem (modo 'rolagem') ----
  const modoRolagem = motion.transitions.modo === 'rolagem';
  const loopHeroVideo = manifest.loops.find((l) => l.section === 'hero' && l.source === 'video');
  const loopDaSecao = (secao: string | null | undefined): LoopEntry | undefined => {
    if (!secao) return undefined;
    const direto = manifest.loops.find((l) => l.section === secao && l.source === 'video');
    if (direto) return direto;
    const idMapa = motion.loopPorSecao[secao as keyof typeof motion.loopPorSecao];
    return idMapa ? manifest.loops.find((l) => l.id === idMapa && l.source === 'video') : undefined;
  };

  /** `querySelector` que não quebra com um href qualquer (`#`, `#1abc`): sem elemento, segue o alvo original. */
  const seletorSeguro = (alvo: string): HTMLElement | null => {
    try {
      return document.querySelector<HTMLElement>(alvo);
    } catch {
      return null;
    }
  };

  /** Loops ligados a uma viagem: o da seção de onde o trecho sai (ou `loopInicio`) e o da seção onde ele chega. */
  function loopsDaViagem(trecho: ChapterEntry, anterior: ChapterEntry | undefined): { inicio?: LoopEntry; fim?: LoopEntry } {
    const cfg = configTrechos.find((c) => c.id === trecho.id);
    const inicio = cfg?.loopInicio
      ? manifest.loops.find((l) => l.id === cfg.loopInicio && l.source === 'video')
      : trecho.id === manifest.chapters[0]?.id ? loopHeroVideo : loopDaSecao(anterior?.section);
    return { inicio, fim: loopDaSecao(trecho.section) };
  }

  /** O que desenhar de um loop agora: o quadro atual do vídeo, ou o pôster enquanto o vídeo não tem dados. */
  function fonteDoLoop(loop: LoopEntry, primeiro = false): (CanvasImageSource & { width: number; height: number }) | null {
    const v = videos.get(loop.id);
    if (v && v.readyState >= 2 && v.videoWidth > 0 && !v.seeking && (!primeiro || v.currentTime === 0)) return v;
    return quadros.imagem(loop.poster?.[tela]);
  }

  /** Por cima do quadro da viagem: desintegra o loop congelado no começo ('saida') ou recompõe o loop no fim ('chegada'). */
  function dissolverLoops(estado: Estado, bmpFilme: (CanvasImageSource & { width: number; height: number }) | null = null): boolean {
    if (!modoRolagem || estado.tipo !== 'viagem' || !estado.transicao) {
      return false;
    }
    const { loop, sentido, progresso } = estado.transicao;
    const fonte = fonteDoLoop(loop, sentido === 'chegada');
    const chave = `${estado.trecho.id}:${sentido}:${loop.id}`;
    // A captura já existente continua válida se o vídeo perder dados ou estiver buscando o início.
    const ok = pintor.desintegrar(fonte, loop.id, motion.loopFocus[loop.id], progresso, sentido, telaDoEfeito(), chave, bmpFilme, estado.trecho.focus);
    if (pintor.transicaoAnimando()) sujo = true; // rampa de 300 ms ao liberar o quadro 0 do filme (rede lenta)
    return ok;
  }

  /** Chave da faixa de transição (`<trecho>:<saida|chegada>:<loop>`); também escolhe o estilo da transição líquida. */
  function chaveDaFaixa(estado: Estado): string {
    return estado.tipo === 'viagem' && estado.transicao ? `${estado.trecho.id}:${estado.transicao.sentido}:${estado.transicao.loop.id}` : '';
  }

  /** Quais loops estão tocando em repouso (`tocando`) e quais precisam estar carregados/pausados para a transição. */
  function loopsNecessarios(estado: Estado): { tocando: Set<string>; congelados: Set<string>; preparar: Set<string> } {
    const tocandoSet = new Set<string>();
    const congelados = new Set<string>();
    const preparar = new Set<string>();
    if (estado.tipo === 'loop' || estado.tipo === 'parado') {
      if (estado.loop?.source === 'video') tocandoSet.add(estado.loop.id);
      // Sob "O problema" (fim do S1) o L3 já carrega; sob "Soluções" (fim do S6) o L4 já carrega.
      if (estado.tipo === 'parado') {
        if (estado.trecho.id === fluxo.depoisDe) preparar.add(fluxo.loop);
        const ponte = pontes.find((p) => p.depoisDe === estado.trecho.id);
        if (ponte) preparar.add(ponte.loop);
      }
    } else {
      const { inicio, fim } = loopsDaViagem(estado.trecho, estado.anterior);
      if (estado.transicao) {
        congelados.add(estado.transicao.loop.id);
      } else {
        if (inicio) preparar.add(inicio.id);
        if (fim) preparar.add(fim.id);
      }
    }
    return { tocando: tocandoSet, congelados, preparar };
  }

  /**
   * Em repouso (loop inteiro na tela), o <video> fica visível e toca. Assim que a transição começa, o <video>
   * trava (pausa no quadro atual na saída, ou no quadro 0 na chegada) e some, deixando o canvas desenhar a transição.
   */
  const proximaTentativa = new Map<string, number>();
  let congelamentoSaida: { chave: string; secao: string; loop: string; tempo: number } | null = null;
  let retomandoSaida = false;
  const aoDadosVideo = (): void => { sujo = true; };
  const eventosVideo = ['loadedmetadata', 'loadeddata', 'seeked', 'error'] as const;
  for (const v of videos.values()) {
    for (const evento of eventosVideo) v.addEventListener(evento, aoDadosVideo);
  }
  function gerirLoopsRolagem(estado: Estado): void {
    const { tocando: paraTocar, congelados, preparar } = loopsNecessarios(estado);
    retomandoSaida = false;
    if (estado.tipo === 'viagem' && estado.transicao?.sentido === 'saida') {
      const id = estado.transicao.loop.id;
      const chave = `${estado.trecho.id}:saida:${id}`;
      const v = videos.get(id);
      v?.pause(); // O tempo registrado e o bitmap capturado pertencem ao mesmo quadro pausado.
      if (congelamentoSaida?.chave !== chave) {
        congelamentoSaida = { chave, secao: estado.transicao.loop.section, loop: id, tempo: v?.currentTime ?? 0 };
      } else if (v) restaurarInstante(v, congelamentoSaida.tempo);
    } else if (estado.tipo !== 'viagem' && congelamentoSaida) {
      // A chegada pode ter rebobinado o mesmo L2. Voltar à origem retoma o instante congelado, sem salto.
      if (estado.secao === congelamentoSaida.secao && estado.loop?.id === congelamentoSaida.loop) {
        const v = videos.get(congelamentoSaida.loop);
        retomandoSaida = Boolean(v && restaurarInstante(v, congelamentoSaida.tempo));
      }
      if (!retomandoSaida) congelamentoSaida = null;
    }
    const inteiro =
      estado.tipo === 'loop' || estado.tipo === 'parado'
        ? estado.loop?.source === 'video'
          ? estado.loop.id
          : null
        : null;
    for (const [id, v] of videos) v.classList.toggle('ativo', id === inteiro && !retomandoSaida && !v.seeking && v.readyState >= 2);
    // v12 fase 3: o loop que emerge do branco (L3) tem a opacidade conduzida pelo scroll (o canvas fica branco por baixo).
    for (const [id, v] of videos) {
      const alvo = estado.tipo === 'loop' && estado.loop.id === id && estado.aparecer !== undefined ? estado.aparecer.toFixed(3) : '';
      if (v.style.opacity !== alvo) v.style.opacity = alvo;
    }
    for (const id of [...paraTocar, ...congelados, ...preparar]) {
      const loop = manifest.loops.find((l) => l.id === id);
      const v = videos.get(id);
      if (loop && v) prepararVideo(v, loop);
    }
    // Na chegada (filme → loop), garante que o vídeo de destino esteja estacionado no 1º quadro enquanto a transição corre.
    if (estado.tipo === 'viagem' && estado.transicao?.sentido === 'chegada') {
      const vChegada = videos.get(estado.transicao.loop.id);
      if (vChegada) {
        if (!vChegada.paused) vChegada.pause();
        if (vChegada.currentTime !== 0) {
          try {
            vChegada.currentTime = 0;
          } catch {
            // Ignora se os metadados ainda não carregaram.
          }
        }
      }
    }
    for (const [id, v] of videos) {
      if (paraTocar.has(id) && !document.hidden && !retomandoSaida) {
        if (v.paused && performance.now() >= (proximaTentativa.get(id) ?? 0)) {
          proximaTentativa.set(id, performance.now() + 1000);
          void v.play().then(() => {
            // Um play() pendente pode terminar depois de o usuário já ter entrado na transição.
            const atual = linha.estado(yExibido);
            if (destruido || document.hidden || retomandoSaida || atual.tipo === 'viagem' || atual.loop?.id !== id) v.pause();
          }).catch(() => {
            // Autoplay bloqueado: mantém o pôster e tenta de novo na próxima interação.
          });
        }
      } else {
        if (!v.paused) v.pause();
        // A volta ao repouso pode tocar imediatamente, mesmo após uma entrada muito curta na faixa.
        proximaTentativa.delete(id);
      }
    }
    loopAtivo = inteiro ?? (estado.tipo === 'viagem' ? (estado.transicao?.loop.id ?? null) : null);
  }

  /** Devolve true enquanto ainda precisa buscar/decodificar o instante de retomada. */
  function restaurarInstante(v: HTMLVideoElement, tempo: number): boolean {
    if (!v.paused) v.pause();
    if (!v.seeking && Math.abs(v.currentTime - tempo) > 0.01) {
      try { v.currentTime = tempo; } catch { /* Aguarda os metadados. */ }
    }
    return v.seeking || v.readyState < 2 || Math.abs(v.currentTime - tempo) > 0.01;
  }

  /** O branco da faixa 'fechar' e do começo do L3 (--cloud). */
  const corBranco = getComputedStyle(raiz).getPropertyValue('--cloud').trim() || '#FDFDFE';

  /** Desenha o estado; devolve true se desenhou imagem real (não só degradê de espera). */
  // Verdadeiro só se a última pintura do canvas foi um cover de loop: só então o canvas serve de reserva para a
  // origem da saída. Dentro da faixa o canvas pode estar preto ou meio desintegrado e nunca é fonte de captura (D3).
  let ultimaPinturaFoiLoop = false;
  function pintarEstado(estado: Estado): boolean {
    const eraLoop = ultimaPinturaFoiLoop;
    ultimaPinturaFoiLoop = false;
    // Antes de qualquer desenho: tamanho do canvas para este t (reduzido só sob o shader líquido no celular).
    const faixa = modoRolagem && estado.tipo === 'viagem' ? estado.transicao : undefined;
    pintor.ajustarFaixa(faixa ? faixa.progresso : null, telaDoEfeito(), chaveDaFaixa(estado));
    if (retomandoSaida && congelamentoSaida && estado.tipo !== 'viagem' && estado.loop) {
      if (pintor.mostrarSaidaCongelada(congelamentoSaida.chave, motion.loopFocus[estado.loop.id])) {
        ultimaPinturaFoiLoop = true;
        return true;
      }
    }
    if (modoRolagem && estado.tipo === 'viagem' && estado.transicao?.sentido === 'saida') {
      const { loop } = estado.transicao;
      const chave = `${estado.trecho.id}:saida:${loop.id}`;
      // Nunca exponha o quadro 0 antes de existir uma origem congelada, mesmo na primeira carga.
      if (!pintor.congelarSaida(fonteDoLoop(loop), chave, eraLoop)) {
        pintor.segurarTransicao(chave);
        return false;
      }
    }
    // v12 fase 3: o loop emergindo do branco. O canvas fica branco; o <video> (já tocando) sobe de opacidade por cima. Se o
    // vídeo ainda não tem dados, o pôster sobe no canvas com a mesma opacidade.
    if (estado.tipo === 'loop' && estado.aparecer !== undefined && estado.loop.source === 'video') {
      pintor.preencher(corBranco);
      const v = videos.get(estado.loop.id);
      if (estado.aparecer > 0 && !v?.classList.contains('ativo')) {
        const poster = quadros.imagem(estado.loop.poster?.[tela]);
        if (poster) pintor.cobrirComoCss(poster, motion.loopFocus[estado.loop.id], estado.aparecer);
      }
      ultimaPinturaFoiLoop = false;
      return true;
    }
    // Em repouso, o <video class="ativo"> toca por cima sem repintura contínua (evita readback de vídeo no canvas).
    if (modoRolagem && (estado.tipo === 'loop' || estado.tipo === 'parado') && estado.loop?.source === 'video') {
      const v = videos.get(estado.loop.id);
      if (eraLoop && v?.classList.contains('ativo')) {
        ultimaPinturaFoiLoop = true;
        return true;
      }
      const fonte = fonteDoLoop(estado.loop);
      if (fonte) {
        pintor.cobrirComoCss(fonte, motion.loopFocus[estado.loop.id]);
        ultimaPinturaFoiLoop = true;
        return true;
      }
    }
    if (estado.tipo === 'loop') {
      const img = quadros.imagem(estado.loop.poster?.[tela]);
      if (img) {
        pintor.cobrirComoCss(img, motion.loopFocus[estado.loop.id]);
        ultimaPinturaFoiLoop = true;
        return true;
      }
      if (estado.loop.source === 'placeholder' && estado.secao === 'rodape') {
        // Rodapé sem vídeo: quando o último trecho tem vídeo (S8, Agência ROV), segura o último quadro e aplica
        // gradualmente o véu de crepúsculo para evitar corte seco e preservar o contraste do "ROV" gigante.
        const ultimo = manifest.chapters[manifest.chapters.length - 1];
        if (ultimo?.source === 'video') {
          const ok = desenharFim(ultimo);
          const t = linha.progressoRodape(yExibido);
          if (t > 0.01) pintor.degrade('#0077D9', '#0B2540', 0.84 * t, '#0B2540');
          return ok || true;
        }
        return degradeDoCapitulo(ultimo, true);
      }
      return continuidade() || degradeDoCapitulo(manifest.chapters[0], estado.loop.source === 'placeholder');
    }
    if (estado.tipo === 'parado') return desenharFim(estado.trecho);
    const { trecho, progresso, anterior } = estado;
    if (trecho.source === 'video') {
      const total = trecho.frames[tela];
      const posicao = progresso * (total - 1);
      if (estado.transicao) {
        // Os extremos não podem usar o vizinho "mais próximo": ele faria o filme andar durante o efeito.
        const indice = estado.transicao.sentido === 'saida' ? 0 : total - 1;
        const bmp = quadros.decodificado(trecho, indice)
          ?? (estado.transicao.sentido === 'chegada' ? quadros.imagem(trecho.keyframe?.[tela]) : null);
        if (bmp) {
          // O quadro extremo integral só aparece quando a transição o expõe (filmeVisivel); antes disso ele existe
          // apenas no buffer reduzido do desintegrador, e o canvas é pintado por inteiro por ele (D3).
          if (pintor.filmeVisivel(estado.transicao.progresso, estado.transicao.sentido, telaDoEfeito(), chaveDaFaixa(estado))) pintor.cobrir(bmp, trecho.focus);
          quadros.fixar(bmp);
        } else pintor.segurarTransicao(chaveDaFaixa(estado));
        // Zera o rastro também quando o quadro 0 ainda está na rede: o filme segue parado nesse extremo.
        if (bmp || estado.transicao.sentido === 'saida') avisarQuadro(trecho, indice, total);
        const pintouTransicao = dissolverLoops(estado, bmp);
        return Boolean(bmp) || pintouTransicao;
      }
      const base = Math.floor(posicao);
      const fracao = posicao - base;
      // Mistura entre quadros: só quando o quadro N exato e o N+1 já estão decodificados (senão, só o atual).
      const misturar = motion.suavizacao.misturaQuadros[tela] && fracao > 0.02 && base + 1 < total;
      const bmp = quadros.quadro(trecho, misturar ? base : Math.round(posicao), direcao);
      if (bmp) {
        const vizinho = misturar && quadros.indiceEntregue === base ? (quadros.decodificado(trecho, base + 1) ?? null) : null;
        pintor.pintarQuadro(bmp, trecho.focus, vizinho, fracao);
        const exibido = vizinho && fracao >= 0.5 ? base + 1 : quadros.indiceEntregue;
        quadros.fixar(bmp);
        avisarQuadro(trecho, exibido, total);
        dissolverLoops(estado);
        return true;
      }
      const ok = continuidade() || (anterior ? desenharFim(anterior) : degradeDoCapitulo(trecho, false));
      // Quadro do trecho ainda não chegou (rede lenta, âncora): o loop continua se desfazendo por cima, sem sumir.
      dissolverLoops(estado);
      return ok;
    }
    // Placeholder (MOTION.md): crossfade do fim do trecho anterior (último quadro, ou o céu dele se também for
    // placeholder) para o céu deste nos primeiros 20%, sem foto congelada sob o restante do texto.
    const mistura = Math.min(1, progresso / 0.2);
    const zoom = 1 + 0.06 * mistura;
    degradeDoCapitulo(trecho, true);
    if (anterior && mistura < 1) {
      const de = fimDe(anterior);
      if (de) pintor.cobrir(de, anterior.focus, zoom, 1 - mistura);
      else if (anterior.source === 'placeholder') degradeDoCapitulo(anterior, true, 1 - mistura);
    }
    // Saindo de um quadro de vídeo, as nuvens só ganham força quando a foto já sumiu (pontos sobre a foto pesam).
    nuvensDaViagem(trecho, progresso, anterior?.source === 'video' ? mistura : 1);
    dissolverLoops(estado);
    return true;
  }

  /**
   * Nuvens do placeholder: entram por baixo, cruzam o meio da tela na metade da viagem e saem por cima.
   * Somem nas pontas; no desktop, ficam só na metade direita para proteger a coluna de leitura.
   */
  function nuvensDaViagem(trecho: ChapterEntry, progresso: number, peso: number): void {
    const mobile = document.documentElement.clientWidth < motion.mobileBreakpoint;
    const alpha = motion.placeholderNuvensAlpha[mobile ? 'mobile' : 'desktop'] * peso * Math.sin(Math.PI * progresso);
    if (alpha < 0.01) return;
    const folha = nuvens.preparar(document.documentElement.clientWidth, document.documentElement.clientHeight);
    if (!folha) return;
    if (mobile) pintor.camada(folha, progresso, alpha, trecho.order % 2 === 1);
    else {
      // Recorta a fonte e o destino, sem clip nem mudança na API do pintor.
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(folha, folha.width / 2, progresso * folha.height / 2, folha.width / 2, folha.height / 2,
        canvas.width / 2, 0, canvas.width / 2, canvas.height);
      ctx.restore();
    }
  }

  let ultimoQuadroAvisado = '';
  /** Publica o quadro realmente desenhado (efeitos que acompanham a imagem, como o rastro, usam este). */
  function avisarQuadro(trecho: ChapterEntry, indice: number, total: number): void {
    const desk = trecho.frames.desktop;
    const quadro = total > 1 && desk > 1 ? Math.round((indice * (desk - 1)) / (total - 1)) : indice;
    const chave = `${trecho.id}:${quadro}`;
    if (chave === ultimoQuadroAvisado) return;
    ultimoQuadroAvisado = chave;
    window.dispatchEvent(new CustomEvent('rov:quadro', { detail: { trecho: trecho.id, quadro } }));
  }

  /** Último quadro (ou keyframe) de um trecho com vídeo; null se ainda não chegou. */
  function fimDe(trecho: ChapterEntry): ImageBitmap | null {
    if (trecho.source !== 'video') return null;
    return quadros.quadro(trecho, trecho.frames[tela] - 1, -1) ?? quadros.imagem(trecho.keyframe?.[tela]);
  }

  function desenharFim(trecho: ChapterEntry): boolean {
    const img = fimDe(trecho);
    if (img) {
      pintor.pintarQuadro(img, trecho.focus);
      quadros.fixar(img);
      return true;
    }
    if (trecho.source === 'placeholder') return degradeDoCapitulo(trecho, true);
    return continuidade() || degradeDoCapitulo(trecho, false);
  }

  /** Redesenha o último quadro mostrado (nunca tela vazia enquanto o próximo carrega). */
  function continuidade(): boolean {
    const ultimo = quadros.ultimoDesenhado;
    if (!ultimo) return false;
    pintor.pintarQuadro(ultimo, [0.5, 0.5]);
    return true;
  }

  /**
   * Céu dos trechos sem vídeo, com as cores de `motion.placeholderColors`. O tema desses trechos é "texto
   * claro" e o texto pequeno precisa de 4,5:1 em qualquer ponto da tela, mesmo fora do véu de leitura. `definitivo` = é o visual oficial do placeholder (conta como pintura válida).
   */
  function degradeDoCapitulo(_trecho: ChapterEntry | undefined, definitivo: boolean, alpha = 1): boolean {
    // O azul mais fundo da paleta (#0077D9: branco 4,5:1 sem véu) em toda a altura, com o topo um pouco mais
    // fundo (céu "de cima"). A luz e a variação entre capítulos ficam com as nuvens de meio-tom.
    const base = coresEscuras[0] ?? '#0077D9';
    const topo = escurecer(base, 0.14);
    const meio = base;
    pintor.degrade(topo, meio, alpha, base);
    return definitivo;
  }

  /**
   * Tema de quem vem antes na viagem: o trecho anterior ou, para o 1º trecho, o loop do hero. Sem isso o texto do
   * hero virava escuro logo no começo do S1, ainda na tela e sobre o véu escuro (banca, rodada 1).
   */
  const temaDoHero = manifest.loops.find((l) => l.section === 'hero')?.theme;
  function temaAnterior(estado: Estado): Theme | undefined {
    if (estado.tipo !== 'viagem') return undefined;
    if (estado.anterior) return loopDaSecao(estado.anterior.section)?.theme ?? estado.anterior.theme;
    return estado.trecho.id === manifest.chapters[0]?.id ? temaDoHero : undefined;
  }

  function aplicarTema(estado: Estado): void {
    const loopDoEstado = estado.tipo === 'loop' ? estado.loop : estado.tipo === 'parado' && estado.loop?.source === 'video' ? estado.loop : undefined;
    const fonte: ChapterEntry | LoopEntry = loopDoEstado ?? (estado as Exclude<Estado, { tipo: 'loop' }>).trecho;
    const cfg = estado.tipo === 'loop' ? undefined : configTrechos.find((c) => c.id === estado.trecho.id);
    // Na viagem, o tema troca na metade do trecho — salvo quando `temaAte` define explicitamente o corte inicial.
    const anteriorTema = estado.tipo === 'viagem' && !cfg?.temaAte && estado.progresso < 0.5 ? temaAnterior(estado) : undefined;
    // A cobertura da faixa de transição manda no tema: escura (preta/azul-marinho) = texto claro; clara (branco, papel) = texto escuro.
    const daFaixa = estado.tipo === 'viagem' && estado.transicao !== undefined
      ? pintor.temaDaFaixa(estado.transicao.progresso, chaveDaFaixa(estado))
      : null;
    // v12 fase 3 / v15: o começo de um trecho pode ter tema distinto (ex.: papel do croqui no S5, céu no S7/S8).
    const doComeco = estado.tipo === 'viagem' && cfg?.temaAte && estado.progresso < cfg.temaAte.ate ? cfg.temaAte.tema : null;
    const doLoop = loopDoEstado ? motion.temaDoLoop[loopDoEstado.id] : undefined;
    const tema: Theme = daFaixa ?? doComeco ?? doLoop ?? anteriorTema ?? fonte.theme;
    if (tema !== ultimoTema) {
      raiz.dataset.theme = tema;
      ultimoTema = tema;
    }
    if (fonte.tint !== ultimoTint) {
      ultimoTint = fonte.tint;
      raiz.style.setProperty('--tint', fonte.tint);
    }
  }

  // Troca entre loop de vídeo e canvas, escondida por uma nuvem de meio-tom (MOTION.md, item 24).
  // Hero ↔ S1: nuvem completa (350 + 450 ms) e, saindo do hero para baixo, o scroll trava enquanto isso.
  // L2 (seção 2) e LF (rodapé): versão curta (250 + 250 ms), sem travar.
  let loopAlvo: string | null = null;
  function aplicarLoop(estado: Estado): void {
    // No modo 'rolagem' os loops são geridos antes do desenho (gerirLoopsRolagem, em desenhar()).
    if (modoRolagem) return;
    const loop = estado.tipo === 'loop' ? estado.loop : estado.tipo === 'parado' ? estado.loop : undefined;
    loopAlvo = loop && loop.source === 'video' ? loop.id : null;
    if (transicao?.emAndamento) return;
    if (loopAlvo === loopAtivo) return;
    if (!transicao || !pintou) {
      trocarLoop(loopAlvo);
      return;
    }
    const doHero = loopAtivo === 'L0' || loopAlvo === 'L0';
    const travar = loopAtivo === 'L0' && loopAlvo === null && direcao > 0 && !navegandoPorAncora;
    const t = motion.transitions;
    const opcoes = doHero ? { cobrirMs: t.coverMs, revelarMs: t.revealMs } : { cobrirMs: t.shortTotalMs / 2, revelarMs: t.shortTotalMs / 2 };
    if (travar) lenis.stop();
    void transicao
      .executar(async () => {
        trocarLoop(loopAlvo);
        await esperarPintura();
      }, opcoes)
      .finally(() => {
        if (travar) lenis.start();
        sujo = true; // reavalia: se o alvo mudou durante a transição, roda outra
      });
  }

  /** Troca imediata (por baixo da nuvem): pausa/esconde o loop anterior e mostra o novo do começo. */
  function trocarLoop(id: string | null): void {
    if (loopAtivo) {
      const v = videos.get(loopAtivo);
      v?.pause();
      v?.classList.remove('ativo');
    }
    loopAtivo = id;
    const loop = id ? manifest.loops.find((l) => l.id === id) : undefined;
    const v = id ? videos.get(id) : undefined;
    if (!loop || !v) return;
    prepararVideo(v, loop);
    v.currentTime = 0;
    v.classList.add('ativo');
    void v.play().catch(() => {
      // Autoplay bloqueado: fica o pôster (o canvas já desenha por baixo).
    });
  }

  /** Com a tela coberta: redesenha até ter um quadro real do destino (no máx. ~400 ms). */
  async function esperarPintura(): Promise<void> {
    const limite = performance.now() + 400;
    do {
      sujo = true;
      desenhar();
      if (ultimaPinturaReal) {
        const v = loopAtivo ? videos.get(loopAtivo) : undefined;
        if (!v || v.readyState >= 2) return;
      }
      await new Promise((r) => requestAnimationFrame(r));
    } while (performance.now() < limite);
  }

  /** Na primeira vez que um loop é usado: pôster e fonte (WebM VP9 se o navegador tocar, senão MP4). */
  function prepararVideo(v: HTMLVideoElement, loop: LoopEntry): void {
    if (v.dataset.pronto) return;
    v.dataset.pronto = '1';
    const [fx, fy] = motion.loopFocus[loop.id];
    v.style.objectPosition = `${fx * 100}% ${fy * 100}%`;
    const poster = loop.poster?.[tela];
    if (poster) v.poster = poster;
    const webm = loop.webm?.[tela];
    const mp4 = loop.mp4?.[tela];
    const src = webm && v.canPlayType('video/webm; codecs="vp9"') ? webm : mp4;
    if (src) {
      v.src = src;
      v.preload = 'auto';
    }
  }

  // Pausa o loop quando a aba some (economia); volta ao reaparecer.
  const aoVisibilidade = (): void => {
    if (document.hidden) {
      for (const v of videos.values()) v.pause();
    } else {
      proximaTentativa.clear();
      sujo = true; // O estado decide se retoma o loop; uma transição continua pausada.
    }
  };
  document.addEventListener('visibilitychange', aoVisibilidade);

  // Carrega já o loop do hero (primeira coisa que a pessoa vê).
  const loopHero = manifest.loops.find((l) => l.section === 'hero' && l.source === 'video');
  const videoHero = loopHero ? videos.get(loopHero.id) : undefined;
  if (loopHero && videoHero) prepararVideo(videoHero, loopHero);

  const motor: Motor = {
    lenis,
    manifest,
    estado: () => linha.estado(window.scrollY),
    estadoExibido: () => linha.estado(yExibido),
    cuesPassados() {
      const passados = new Set<string>();
      for (const c of manifest.chapters) {
        const pos = posicaoCue.get(c.id) ?? -1;
        for (const cue of c.cues) if (pos >= cue.frame) passados.add(cue.name);
      }
      return passados;
    },
    irPara(alvo, imediato = false) {
      // O layout pode ter crescido desde a última medição (fontes, acordeão ou reconstrução de cenas).
      linha.medir();
      const el = typeof alvo === 'string' ? seletorSeguro(alvo) : alvo instanceof HTMLElement ? alvo : null;
      const cena = el?.closest<HTMLElement>('.cena.cena--ativa') ?? el?.querySelector<HTMLElement>('.cena.cena--ativa');
      // A âncora pousa no platô final: o scrub mantém palavras e cards revelados depois do salto.
      // Celular: só o bloco de topo fica preso; o platô é o fim desse percurso (mesma conta do ScrollTrigger).
      const caixa = cena ? null : (el?.closest<HTMLElement>('.cena--mobile-topo') ?? el?.querySelector<HTMLElement>('.cena--mobile-topo') ?? null);
      const palcoTopo = caixa?.querySelector<HTMLElement>(':scope > [data-cena-mobile-palco]');
      const rem = parseFloat(getComputedStyle(raiz).fontSize);
      const header = document.querySelector<HTMLElement>('[data-header]');
      const recuo = (header?.offsetHeight ?? 0) + rem;
      // v12 fase 3: "Como funciona" é uma seção presa conduzida pelo scroll; a âncora pousa com a coreografia completa
      // (título "Feito sob medida" e anotações já desenhados), em 82 % do percurso de [data-croqui-ini] a [data-croqui-fim].
      const croquiIni = el?.matches('[data-croqui-anotacoes]') ? el.querySelector<HTMLElement>('[data-croqui-ini]') : null;
      const croquiFim = croquiIni ? el?.querySelector<HTMLElement>('[data-croqui-fim]') : null;
      const posicao = el?.id === 'inicio' || el?.closest('.prende')
        ? 0
        : croquiIni && croquiFim
          ? Math.round(croquiIni.getBoundingClientRect().top + window.scrollY
            + 0.82 * (croquiFim.getBoundingClientRect().top - croquiIni.getBoundingClientRect().top))
        : cena
          ? Math.max(0, cena.getBoundingClientRect().top + window.scrollY + cena.offsetHeight - window.innerHeight)
          : caixa && palcoTopo
            ? Math.max(0, caixa.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(palcoTopo).top) || 84)
              + caixa.offsetHeight - palcoTopo.offsetHeight)
            : el
              ? Math.max(0, el.getBoundingClientRect().top + window.scrollY - recuo)
              : alvo;
      const destino = typeof posicao === 'number' ? linha.foraDaFaixa(posicao) : posicao;
      navegandoPorAncora = true;
      // Se outro scrollTo interromper este, o onComplete não roda: a trava do hero não pode ficar desligada
      // para sempre (banca, rodada 2, M1).
      window.clearTimeout(fimAncora);
      fimAncora = window.setTimeout(() => {
        navegandoPorAncora = false;
      }, 1600);
      // O limite do Lenis pode estar velho (layout ainda crescendo): remede antes, senão o pouso é cortado.
      lenis.resize();
      lenis.scrollTo(destino, {
        offset: 0,
        duration: 1.2,
        immediate: imediato,
        onComplete: () => {
          navegandoPorAncora = false;
          window.clearTimeout(fimAncora);
          ScrollTrigger.update();
          // O pouso pode deixar um card visível antes do gatilho de entrada (80% da tela).
          // Conclui as entradas desse conteúdo sem adiantar cenas nem os cards sincronizados por cue.
          for (const item of el?.querySelectorAll<HTMLElement>('[data-entra]') ?? []) {
            if (item.closest('[data-cue], [data-cena-controlado]')) continue;
            const rect = item.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0 && rect.bottom > recuo && rect.top < window.innerHeight) {
              for (const tween of gsap.getTweensOf(item)) tween.totalProgress(1);
            }
          }
        },
      });
    },
    destruir() {
      gsap.ticker.remove(tick);
      gsap.ticker.remove(desenhar);
      gsap.ticker.remove(suavizar);
      window.removeEventListener('resize', aoRedimensionar);
      window.removeEventListener('load', aoLoad);
      document.removeEventListener('visibilitychange', aoVisibilidade);
      observador.disconnect();
      lenis.destroy();
      for (const v of videos.values()) {
        v.pause();
        v.classList.remove('ativo');
        for (const evento of eventosVideo) v.removeEventListener(evento, aoDadosVideo);
      }
      quadros.destruir();
      pintor.destruir();
      destruido = true;
      if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idNuvens);
      window.clearTimeout(idNuvens);
      window.clearTimeout(esperaPermanencia);
      window.clearTimeout(fimAncora);
      nuvens.liberar();
      window.clearTimeout(esperaS1);
      for (const ev of INTERACOES) window.removeEventListener(ev, liberarS1);
      debug?.destruir();
      if (window.rovMotor === motor) delete window.rovMotor;
    },
  };
  window.rovMotor = motor;
  window.dispatchEvent(new CustomEvent('rov:pronto', { detail: motor }));
  return motor;
}

/** Escurece #RRGGBB misturando com o --ink (#0B2540) na proporção `t`. */
function escurecer(hex: string, t: number): string {
  const tinta = [0x0b, 0x25, 0x40];
  const canais = [1, 3, 5].map((i, j) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + (tinta[j] ?? 0) * t));
  return `#${canais.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** Luminância relativa (WCAG) de uma cor #RRGGBB. */
function luminancia(hex: string): number {
  const canal = (i: number): number => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}

function mudou(a: Estado, b: Estado | null): boolean {
  if (!b || a.tipo !== b.tipo) return true;
  if (a.tipo === 'loop' && b.tipo === 'loop') return a.loop.id !== b.loop.id || a.aparecer !== b.aparecer;
  if (a.tipo === 'parado' && b.tipo === 'parado') return a.trecho.id !== b.trecho.id;
  if (a.tipo === 'viagem' && b.tipo === 'viagem') {
    return (
      a.trecho.id !== b.trecho.id ||
      a.progresso !== b.progresso ||
      a.transicao?.sentido !== b.transicao?.sentido ||
      a.transicao?.progresso !== b.transicao?.progresso
    );
  }
  return true;
}
