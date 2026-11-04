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
import { motion } from '../../config/motion';
import { PainelDebug } from './debug';
import { FrameStore } from './frames';
import { LinhaDoTempo, type Estado } from './linha-do-tempo';
import { carregarManifest } from './manifest';
import { Pintor } from './pintor';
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
  estado(): Estado;
  /** Nomes dos cues que o scroll atual já passou (para quem começa a ouvir depois). */
  cuesPassados(): Set<string>;
  /** Rola até um alvo (âncora, elemento ou posição) com o Lenis. */
  irPara(alvo: string | HTMLElement | number): void;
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
  const pintor = new Pintor(canvas, motion.maxDevicePixelRatio);
  const quadros = new FrameStore(tela, 3, tela === 'desktop' ? 24 : 48);
  const linha = new LinhaDoTempo(manifest);
  const videos = new Map<string, HTMLVideoElement>();
  for (const v of document.querySelectorAll<HTMLVideoElement>('video[data-loop]')) {
    if (v.dataset.loop) videos.set(v.dataset.loop, v);
  }
  const debug = new URLSearchParams(location.search).get('debug') === '1' ? new PainelDebug(tela) : null;
  const canvasTransicao = document.querySelector<HTMLCanvasElement>('[data-transicao]');
  const transicao = canvasTransicao ? new Transicao(canvasTransicao, '#FDFDFE') : null;
  let navegandoPorAncora = false;
  let ultimaPinturaReal = false;

  const lenis = new Lenis({ autoRaf: false, lerp: 0.12, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (tempo: number): void => lenis.raf(tempo * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  let sujo = true;
  let pintou = false;
  let direcao: 1 | -1 = 1;
  let ultimoEstado: Estado | null = null;
  let ultimoTema: Theme | null = null;
  let loopAtivo: string | null = null;
  // O S1 só começa a baixar depois do load (prioridade para o hero).
  let liberado = document.readyState === 'complete';
  const aoLoad = (): void => {
    liberado = true;
    sujo = true;
  };
  if (!liberado) window.addEventListener('load', aoLoad, { once: true });

  quadros.aoCarregar = () => {
    sujo = true;
  };
  lenis.on('scroll', (l: Lenis) => {
    if (l.direction === 1 || l.direction === -1) direcao = l.direction;
    sujo = true;
  });

  const medir = (): void => {
    linha.medir();
    pintor.redimensionar();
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

  const desenhar = (): void => {
    if (!sujo) return;
    sujo = false;
    const inicio = performance.now();
    const estado = linha.estado(window.scrollY);
    const prioridade = linha.prioridade(estado, direcao);
    quadros.manter(liberado ? prioridade : prioridade.filter((c) => estado.tipo !== 'loop' || c.id !== manifest.chapters[0]?.id));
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
    const iAtual = atualId ? manifest.chapters.findIndex((c) => c.id === atualId) : estado.tipo === 'loop' && estado.secao === 'rodape' ? manifest.chapters.length : -1;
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

  /** Desenha o estado; devolve true se desenhou imagem real (não só degradê de espera). */
  function pintarEstado(estado: Estado): boolean {
    if (estado.tipo === 'loop') {
      const img = quadros.imagem(estado.loop.poster?.[tela]);
      if (img) {
        pintor.cobrirComoCss(img, motion.loopFocus[estado.loop.id]);
        return true;
      }
      if (estado.loop.source === 'placeholder' && estado.secao === 'rodape') {
        // Rodapé sem vídeo: crepúsculo azul (sem branco no fim, para o texto claro continuar legível).
        pintor.degrade('#0068C2', '#0089E6', 1, '#36ADFF');
        return true;
      }
      return continuidade() || degradeDoCapitulo(manifest.chapters[0], estado.loop.source === 'placeholder');
    }
    if (estado.tipo === 'parado') return desenharFim(estado.trecho);
    const { trecho, progresso, anterior } = estado;
    if (trecho.source === 'video') {
      const total = trecho.frames[tela];
      const indice = Math.round(progresso * (total - 1));
      const bmp = quadros.quadro(trecho, indice, direcao);
      if (bmp) {
        pintor.cobrir(bmp, trecho.focus);
        quadros.fixar(bmp);
        avisarQuadro(trecho, quadros.indiceEntregue, total);
        return true;
      }
      return continuidade() || (anterior ? desenharFim(anterior) : degradeDoCapitulo(trecho, false));
    }
    // Placeholder: do último quadro do trecho anterior para o degradê deste, com leve zoom (MOTION.md).
    const zoom = 1 + 0.06 * progresso;
    degradeDoCapitulo(trecho, true);
    const de = anterior ? fimDe(anterior) : null;
    if (de && anterior) pintor.cobrir(de, anterior.focus, zoom, 1 - progresso);
    return true;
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
      pintor.cobrir(img, trecho.focus);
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
    pintor.cobrir(ultimo, [0.5, 0.5]);
    return true;
  }

  /**
   * Degradê de céu dos trechos sem vídeo. Só azuis médios/escuros (o tema desses trechos é "texto claro"):
   * cada capítulo ganha um par de cores próprio, para a alternância suave entre capítulos.
   * `definitivo` = é o visual oficial do placeholder (conta como pintura válida).
   */
  function degradeDoCapitulo(trecho: ChapterEntry | undefined, definitivo: boolean): boolean {
    const pares: [string, string, string][] = [
      ['#0068C2', '#0089E6', '#36ADFF'],
      ['#0077D9', '#0099FF', '#4FB6FF'],
      ['#005FB3', '#0080D6', '#2EA6F5'],
      ['#0070CC', '#1A92E8', '#5ABBFF'],
    ];
    const par = pares[(trecho?.order ?? 0) % pares.length] ?? pares[0];
    if (par) pintor.degrade(par[0], par[1], 1, par[2]);
    return definitivo;
  }

  function aplicarTema(estado: Estado): void {
    const fonte: ChapterEntry | LoopEntry = estado.tipo === 'loop' ? estado.loop : estado.trecho;
    // Na viagem, o tema troca na metade do trecho (o texto que entra é o da próxima seção).
    const tema: Theme =
      estado.tipo === 'viagem' && estado.progresso < 0.5 && estado.anterior ? estado.anterior.theme : fonte.theme;
    if (tema !== ultimoTema) {
      raiz.dataset.theme = tema;
      ultimoTema = tema;
    }
    raiz.style.setProperty('--tint', fonte.tint);
  }

  // Troca entre loop de vídeo e canvas, escondida por uma nuvem de meio-tom (MOTION.md, item 24).
  // Hero ↔ S1: nuvem completa (350 + 450 ms) e, saindo do hero para baixo, o scroll trava enquanto isso.
  // L2 (seção 2) e LF (rodapé): versão curta (250 + 250 ms), sem travar.
  let loopAlvo: string | null = null;
  function aplicarLoop(estado: Estado): void {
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
    const v = loopAtivo ? videos.get(loopAtivo) : undefined;
    if (!v) return;
    if (document.hidden) v.pause();
    else void v.play().catch(() => {});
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
    cuesPassados() {
      const passados = new Set<string>();
      for (const c of manifest.chapters) {
        const pos = posicaoCue.get(c.id) ?? -1;
        for (const cue of c.cues) if (pos >= cue.frame) passados.add(cue.name);
      }
      return passados;
    },
    irPara(alvo) {
      navegandoPorAncora = true;
      lenis.scrollTo(alvo, {
        offset: 0,
        duration: 1.2,
        onComplete: () => {
          navegandoPorAncora = false;
        },
      });
    },
    destruir() {
      gsap.ticker.remove(tick);
      gsap.ticker.remove(desenhar);
      window.removeEventListener('resize', aoRedimensionar);
      window.removeEventListener('load', aoLoad);
      document.removeEventListener('visibilitychange', aoVisibilidade);
      observador.disconnect();
      lenis.destroy();
      for (const v of videos.values()) {
        v.pause();
        v.classList.remove('ativo');
      }
      quadros.destruir();
      debug?.destruir();
      if (window.rovMotor === motor) delete window.rovMotor;
    },
  };
  window.rovMotor = motor;
  window.dispatchEvent(new CustomEvent('rov:pronto', { detail: motor }));
  return motor;
}

function mudou(a: Estado, b: Estado | null): boolean {
  if (!b || a.tipo !== b.tipo) return true;
  if (a.tipo === 'loop' && b.tipo === 'loop') return a.loop.id !== b.loop.id;
  if (a.tipo === 'parado' && b.tipo === 'parado') return a.trecho.id !== b.trecho.id;
  if (a.tipo === 'viagem' && b.tipo === 'viagem') return a.trecho.id !== b.trecho.id || a.progresso !== b.progresso;
  return true;
}
