// Carrega o manifest gerado por `npm run frames`. Sem manifest (ou com erro), monta um todo em placeholder
// a partir de motion.ts, para o site continuar navegável.
import { chapters as cfgChapters, loops as cfgLoops, motion } from '../../config/motion';
import type { ChapterEntry, LoopEntry, Manifest } from './types';

const PADRAO_FOCO: [number, number] = [0.62, 0.45];
const PADRAO_TINT = '#BFE3FF';

export async function carregarManifest(): Promise<Manifest> {
  try {
    const resposta = await fetch('/frames/manifest.json', { cache: 'no-cache' });
    if (resposta.ok) {
      const dados = (await resposta.json()) as Manifest;
      if (dados && dados.version === 2 && Array.isArray(dados.chapters)) return dados;
    }
  } catch {
    // Sem manifest: segue em placeholder.
  }
  return manifestPlaceholder();
}

/** Manifest com todos os trechos e loops em placeholder (sem nenhum arquivo gerado). */
export function manifestPlaceholder(): Manifest {
  let ordem = 1;
  const loops: LoopEntry[] = cfgLoops.map((l) => ({
    id: l.id,
    section: l.section,
    source: 'placeholder',
    theme: 'light-on-dark',
    tint: PADRAO_TINT,
  }));
  const chapters: ChapterEntry[] = cfgChapters.map((c) => ({
    id: c.id,
    order: ++ordem,
    section: c.section,
    source: 'placeholder',
    seconds: c.placeholderSeconds,
    frames: { desktop: 0, mobile: 0 },
    ext: 'webp',
    theme: c.theme ?? 'light-on-dark',
    tint: PADRAO_TINT,
    focus: c.focus ?? PADRAO_FOCO,
    cues: [],
  }));
  return {
    version: 2,
    generatedAt: new Date(0).toISOString(),
    fps: { ...motion.fps },
    sizes: { desktop: { width: 1440, height: 810 }, mobile: { width: 720, height: 405 } },
    loops,
    chapters,
    seams: [],
  };
}

/** URL do quadro `indice` (base 0) de um trecho. */
export function urlDoQuadro(ch: ChapterEntry, tela: 'desktop' | 'mobile', indice: number): string | null {
  const pasta = ch.path?.[tela];
  if (!pasta) return null;
  const nome = `${pasta}${String(indice + 1).padStart(4, '0')}.${ch.ext}`;
  return ch.rev ? `${nome}?v=${ch.rev}` : nome;
}
