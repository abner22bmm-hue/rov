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
  /** Altura em vh: viagem (segundos × travelVhPerSecond) + percurso de cada transição com loop de vídeo. */
  alturaVh: number;
}

function secaoTemLoopVideo(secao: SectionId | null | undefined): boolean {
  if (!secao) return false;
  if (manifest) {
    if (manifest.loops.some((l) => l.section === secao && l.source === 'video')) return true;
    const idMapa = motion.loopPorSecao[secao];
    return Boolean(idMapa && manifest.loops.some((l) => l.id === idMapa && l.source === 'video'));
  }
  return false; // Sem manifest, todos os loops do motor são placeholders: não há transição com vídeo.
}

/** Zonas de viagem na ordem do filme: trechos com section null se juntam ao seguinte. */
export function zonasDeViagem(): ZonaDeViagem[] {
  const zonas: ZonaDeViagem[] = [];
  let pendentes: string[] = [];
  let secaoAnterior: SectionId = 'hero';
  const extraVh = motion.transitions.modo === 'rolagem' ? motion.transitions.percursoVh : 0;
  for (const c of chapters) {
    pendentes.push(c.id);
    if (c.section === null) continue;
    const total = pendentes.reduce((s, id) => s + segundos(id), 0);
    const inicioVh = secaoTemLoopVideo(secaoAnterior) ? extraVh : 0;
    const fimVh = secaoTemLoopVideo(c.section) ? extraVh : 0;
    const alturaVh = inicioVh + Math.round(total * motion.travelVhPerSecond) + fimVh;
    zonas.push({ trechos: pendentes.join(','), chegaEm: c.section, alturaVh });
    pendentes = [];
    secaoAnterior = c.section;
  }
  return zonas;
}

/** URL do fundo estático de uma seção: pôster do loop da seção, se houver; senão o keyframe de chegada. */
export function fundoEstatico(secao: SectionId, tela: 'desktop' | 'mobile' = 'desktop'): string | null {
  const loop = manifest?.loops.find((l) => l.section === secao && l.source === 'video');
  if (loop?.poster) return loop.poster[tela];
  const trecho = manifest?.chapters.find((c) => c.section === secao);
  return trecho?.keyframe?.[tela] ?? null;
}

/** Tema do texto de uma seção na página estática (o mesmo que o motor aplicaria ao pousar nela). */
export function temaEstatico(secao: SectionId): 'light-on-dark' | 'dark-on-light' {
  const loop = manifest?.loops.find((l) => l.section === secao && l.source === 'video');
  if (loop) return loop.theme;
  return manifest?.chapters.find((c) => c.section === secao)?.theme ?? 'light-on-dark';
}

export const temManifest = manifest !== null;
