// Contrato do manifest gerado por `npm run frames` (scripts/extract-frames.mjs) e lido pelo motor.
// Arquivo do orquestrador: qualquer mudança aqui exige mudar o pipeline junto.

import type { LoopId } from '../../config/motion';

export type Theme = 'light-on-dark' | 'dark-on-light';
export type Source = 'video' | 'placeholder';

/** Par de caminhos públicos para desktop e mobile. */
export interface PorTela<T = string> {
  desktop: T;
  mobile: T;
}

/** Marcação por quadro, para sincronizar animações com o vídeo (índice no conjunto desktop, base 0). */
export interface Cue {
  frame: number;
  name: string;
}

export interface LoopEntry {
  id: LoopId;
  section: string;
  source: Source;
  /** Presentes só quando source = 'video'. */
  mp4?: PorTela;
  webm?: PorTela;
  poster?: PorTela;
  seconds?: number;
  theme: Theme;
  /** Cor média (#RRGGBB) do pôster. */
  tint: string;
}

export interface ChapterEntry {
  id: string;
  /** Posição no filme (1 = L0, depois os trechos e loops na ordem de motion.ts). */
  order: number;
  section: string | null;
  source: Source;
  seconds: number;
  /** Quantidade de quadros; 0 quando source = 'placeholder'. */
  frames: PorTela<number>;
  /** Pasta pública dos quadros, com barra no fim (ex.: /frames/desktop/S1/). Ausente em placeholder. */
  path?: PorTela;
  /** Quadros numerados com 4 dígitos a partir de 0001: `${path}${String(i + 1).padStart(4, '0')}.webp`. */
  ext: 'webp';
  /** Versão do vídeo (hash curto): vai como ?v= nas URLs dos quadros, que ficam em cache por 1 ano. */
  rev?: string;
  /** Primeiro quadro, só nos trechos com `keyframeInicio` (fundo estático de "Como funciona"). */
  keyframeInicio?: PorTela;
  /** Último quadro (keyframe de chegada) em .webp: desktop 1920 px, mobile 960 px. Ausente se não houver vídeo. */
  keyframe?: PorTela;
  theme: Theme;
  tint: string;
  /** v12: quadros por segundo extraídos deste trecho (podem diferir do padrão global em `Manifest.fps`). */
  fps?: PorTela<number>;
  focus: [number, number];
  cues: Cue[];
}

export interface SeamEntry {
  from: string;
  to: string;
  ssim: number;
  /** Quantos quadros do trecho `to` foram fundidos a partir do último quadro de `from` (0 = nenhum). */
  blended: number;
}

export interface Manifest {
  version: 2;
  generatedAt: string;
  fps: PorTela<number>;
  /** Tamanho dos quadros gerados. */
  sizes: PorTela<{ width: number; height: number }>;
  loops: LoopEntry[];
  chapters: ChapterEntry[];
  seams: SeamEntry[];
}
