// Motor de scroll da ROV (docs/MOTION.md). Só o orquestrador mexe aqui.
// Canvas fixo + Lenis + GSAP/ScrollTrigger. Desenha o quadro do trecho conforme o scroll, toca os loops
// nas seções que têm loop, troca o tema do texto por capítulo e expõe eventos para os efeitos.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { motion } from '../../config/motion';
import { FrameStore } from './frames';
import { LinhaDoTempo, type Estado } from './linha-do-tempo';
import { carregarManifest } from './manifest';
import { Pintor } from './pintor';
import type { ChapterEntry, LoopEntry, Manifest, Theme } from './types';
import { PainelDebug } from './debug';

export interface Motor {
  lenis: Lenis;
  manifest: Manifest;
  estado(): Estado;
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
  }
}

gsap.registerPlugin(ScrollTrigger);

export async function iniciarMotor(): Promise<Motor | null> {
  const raiz = document.documentElement;
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.querySelector<HTMLCanvasElement>('[data-motor-canvas]');
  if (reduzido || !canvas) {
    // Movimento reduzido: cada seção usa o keyframe parado (CSS em index.astro). Nada de scroll de vídeo.
    raiz.classList.add('motor-parado');
    return null;
  }

  const manifest = await carregarManifest();
  const tela: 'desktop' | 'mobile' = window.innerWidth < motion.mobileBreakpoint ? 'mobile' : 'desktop';
  const pintor = new Pintor(canvas, motion.maxDevicePixelRatio);
  const quadros = new FrameStore(tela, motion.maxDecodedChapters);
  const linha = new LinhaDoTempo(manifest);
  const videos = new Map<string, HTMLVideoElement>();
  for (const v of document.querySelectorAll<HTMLVideoElement>('video[data-loop]')) {
    if (v.dataset.loop) videos.set(v.dataset.loop, v);
  }
  const debug = new URLSearchParams(location.search).has('debug') ? new PainelDebug() : null;

  const lenis = new Lenis({ autoRaf: false, lerp: 0.12, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (tempo: number): void => lenis.raf(tempo * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  let sujo = true;
  let ultimoEstado: Estado | null = null;
  let ultimoTema: Theme | null = null;
  let loopAtivo: string | null = null;
  quadros.aoCarregar = () => {
    sujo = true;
  };
  lenis.on('scroll', () => {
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
    quadros.manter(linha.prioridade(estado));
    pintarEstado(estado);
    aplicarTema(estado);
    aplicarLoop(estado);
    if (mudou(estado, ultimoEstado)) {
      window.dispatchEvent(new CustomEvent('rov:estado', { detail: estado }));
    }
    ultimoEstado = estado;
    debug?.atualizar(estado, quadros, performance.now() - inicio, loopAtivo);
  };
  gsap.ticker.add(desenhar);

  function pintarEstado(estado: Estado): void {
    if (estado.tipo === 'loop') {
      // O <video> cobre o canvas; o canvas mostra o pôster por baixo (sem tela vazia enquanto o vídeo carrega).
      const poster = estado.loop.poster?.[tela];
      const img = quadros.imagem(poster);
      if (img) pintor.cobrir(img, [0.5, 0.5]);
      else degradeDoCapitulo(manifest.chapters[0]);
      return;
    }
    if (estado.tipo === 'parado') {
      desenharFim(estado.trecho);
      return;
    }
    const { trecho, progresso, anterior } = estado;
    if (trecho.source === 'video') {
      const total = trecho.frames[tela];
      const indice = Math.round(progresso * (total - 1));
      const bmp = quadros.quadro(trecho, indice);
      if (bmp) pintor.cobrir(bmp, trecho.focus);
      else if (anterior) desenharFim(anterior);
      else degradeDoCapitulo(trecho);
      return;
    }
    // Placeholder: crossfade do keyframe de chegada do trecho anterior para o degradê deste, com leve zoom.
    const zoom = 1 + 0.06 * progresso;
    const deImg = anterior ? quadros.imagem(anterior.keyframe?.[tela]) : null;
    degradeDoCapitulo(trecho);
    if (deImg) pintor.cobrir(deImg, anterior?.focus ?? trecho.focus, zoom, 1 - progresso);
  }

  function desenharFim(trecho: ChapterEntry): void {
    if (trecho.source === 'video') {
      const total = trecho.frames[tela];
      const ultimo = quadros.quadro(trecho, total - 1);
      if (ultimo) return pintor.cobrir(ultimo, trecho.focus);
      const kf = quadros.imagem(trecho.keyframe?.[tela]);
      if (kf) return pintor.cobrir(kf, trecho.focus);
    }
    degradeDoCapitulo(trecho);
  }

  function degradeDoCapitulo(trecho: ChapterEntry | undefined): void {
    const cores = motion.placeholderColors;
    const ordem = trecho?.order ?? 0;
    const topo = cores[ordem % cores.length] ?? '#0099FF';
    const base = cores[(ordem + 3) % cores.length] ?? '#BFE3FF';
    pintor.degrade(topo, base);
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

  function aplicarLoop(estado: Estado): void {
    const loop = estado.tipo === 'loop' ? estado.loop : estado.tipo === 'parado' ? estado.loop : undefined;
    const id = loop && loop.source === 'video' ? loop.id : null;
    if (id === loopAtivo) return;
    if (loopAtivo) {
      const v = videos.get(loopAtivo);
      v?.pause();
      v?.classList.remove('ativo');
    }
    loopAtivo = id;
    if (id && loop) {
      const v = videos.get(id);
      if (v) {
        prepararVideo(v, loop);
        v.classList.add('ativo');
        void v.play().catch(() => {
          // Autoplay bloqueado: fica o pôster (o canvas já desenha por baixo).
        });
      }
    }
  }

  /** Na primeira vez que um loop é usado: pôster e fonte (WebM VP9 se o navegador tocar, senão MP4). */
  function prepararVideo(v: HTMLVideoElement, loop: LoopEntry): void {
    if (v.dataset.pronto) return;
    v.dataset.pronto = '1';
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

  // Carrega já o loop do hero (primeira coisa que a pessoa vê).
  const loopHero = manifest.loops.find((l) => l.section === 'hero' && l.source === 'video');
  const videoHero = loopHero ? videos.get(loopHero.id) : undefined;
  if (loopHero && videoHero) prepararVideo(videoHero, loopHero);

  raiz.classList.add('motor-ativo');
  const motor: Motor = {
    lenis,
    manifest,
    estado: () => linha.estado(window.scrollY),
    irPara(alvo) {
      lenis.scrollTo(alvo, { offset: 0, duration: 1.2 });
    },
    destruir() {
      gsap.ticker.remove(tick);
      gsap.ticker.remove(desenhar);
      window.removeEventListener('resize', aoRedimensionar);
      observador.disconnect();
      lenis.destroy();
      quadros.destruir();
      debug?.destruir();
      raiz.classList.remove('motor-ativo');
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
