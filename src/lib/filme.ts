// Leitura do filme em tempo de build: zonas de viagem (com altura pela duração real), fundos estáticos por
// seção (movimento reduzido / sem JS). Usa o manifest gerado por `npm run frames`; sem ele, cai no placeholder.
import { existsSync, readFileSync } from 'node:fs';
import { chapters, motion, type SectionId } from '../config/motion';
import type { Manifest } from '../scripts/engine/types';

function lerManifest(): Manifest | null {
  const caminho = 'public/frames/manifest.json';
  if (!existsSync(caminho)) return null;
  try {
    const m = JSON.parse(readFileSync(caminho, 'utf8')) as Manifest;
    return m.version === 2 ? m : null;
  } catch {
    return null;
  }
}

const manifest = lerManifest();

function segundos(id: string): number {
  const doManifest = manifest?.chapters.find((c) => c.id === id)?.seconds;
  return doManifest ?? chapters.find((c) => c.id === id)?.placeholderSeconds ?? 8;
}

export interface ZonaDeViagem {
  /** Trechos que tocam nesta zona, separados por vírgula (vai para data-zona). */
  trechos: string;
  /** Seção onde a zona termina. */
  chegaEm: SectionId;
  /** Altura em vh (segundos × motion.travelVhPerSecond). */
  alturaVh: number;
}

/** Zonas de viagem na ordem do filme: trechos com section null se juntam ao seguinte. */
export function zonasDeViagem(): ZonaDeViagem[] {
  const zonas: ZonaDeViagem[] = [];
  let pendentes: string[] = [];
  for (const c of chapters) {
    pendentes.push(c.id);
    if (c.section === null) continue;
    const total = pendentes.reduce((s, id) => s + segundos(id), 0);
    zonas.push({ trechos: pendentes.join(','), chegaEm: c.section, alturaVh: Math.round(total * motion.travelVhPerSecond) });
    pendentes = [];
  }
  return zonas;
}

/** URL do fundo estático de uma seção (keyframe do trecho que chega nela), se existir no build. */
export function fundoEstatico(secao: SectionId, tela: 'desktop' | 'mobile' = 'desktop'): string | null {
  if (secao === 'hero') {
    const l0 = manifest?.loops.find((l) => l.id === 'L0');
    return l0?.poster?.[tela] ?? null;
  }
  const trecho = manifest?.chapters.find((c) => c.section === secao);
  return trecho?.keyframe?.[tela] ?? null;
}

export const temManifest = manifest !== null;
