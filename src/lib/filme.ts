// Leitura do filme em tempo de build: zonas de viagem (com altura pela duração real), fundos estáticos por
// seção (movimento reduzido / sem JS). Usa o manifest gerado por `npm run frames`; sem ele, cai no placeholder.
import { existsSync, readFileSync } from 'node:fs';
import { chapters, fpsDoTrecho, motion, type SectionId } from '../config/motion';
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
  /** Altura mínima em vh: faixa de entrada + viagem (segundos × taxa) + faixa de saída. É o `--altura-min` da zona. */
  alturaMinVh: number;
  /** Mesmo valor de `alturaMinVh` (nome antigo, usado pela zona vazia do hero). */
  alturaVh: number;
  /** Faixa de transição loop → filme no começo da zona (vh), 0 se a seção anterior não tem loop de vídeo. */
  faixaIniVh: number;
  /** Faixa de transição filme → loop no fim da zona (vh), 0 se a seção de chegada não tem loop de vídeo. */
  faixaFimVh: number;
  /** Altura da parte em que o filme anda (segundos × ritmo), em vh: é o espaçador `.zona__filme` das zonas com seção presa
   *  antes do filme (v12 fase 3: "Como funciona" segura o quadro 0 do S5). */
  filmeVh: number;
  /** Respiro sem texto no topo: faixa + 60vh (D14), para nenhum texto aparecer durante a transição. */
  recuoTopoVh: number;
  /** Respiro sem texto na base: faixa + 60vh, ou 0 se não há faixa de saída. */
  recuoBaseVh: number;
  /** Há texto correndo por cima da viagem? Só a viagem que chega em "O problema" (hero) vai sem texto. */
  comTexto: boolean;
  /** Cues do trecho (por exemplo `modulo-1`) como fração da VIAGEM (sem as faixas) onde o vídeo dispara. */
  cues: { nome: string; frac: number }[];
}

/** Folga entre a borda da faixa de transição e o primeiro/último texto (D14), em vh. */
const FOLGA_TEXTO_VH = 60;

function secaoTemLoopVideo(secao: SectionId | null | undefined): boolean {
  if (!secao) return false;
  if (manifest) {
    if (manifest.loops.some((l) => l.section === secao && l.source === 'video')) return true;
    const idMapa = motion.loopPorSecao[secao];
    return Boolean(idMapa && manifest.loops.some((l) => l.id === idMapa && l.source === 'video'));
  }
  return false; // Sem manifest, todos os loops do motor são placeholders: não há transição com vídeo.
}

/** Cues dos trechos da zona como fração da viagem: segundos dos trechos anteriores + posição do quadro no trecho. */
function cuesDaZona(ids: string[], total: number): { nome: string; frac: number }[] {
  const cues: { nome: string; frac: number }[] = [];
  let antes = 0;
  for (const id of ids) {
    const seg = segundos(id);
    const doManifest = manifest?.chapters.find((c) => c.id === id);
    const config = chapters.find((c) => c.id === id);
    const lista = doManifest?.cues?.length ? doManifest.cues : (config?.cues ?? []).map((c) => ({ frame: c.frame, name: c.name }));
    const fpsCfg = config ? fpsDoTrecho(config, 'desktop') : motion.fps.desktop;
    const fps = doManifest?.fps?.desktop ?? (typeof fpsCfg === 'number' ? fpsCfg : motion.fps.desktop);
    const ultimo = Math.max(1, (doManifest?.frames.desktop ? doManifest.frames.desktop - 1 : Math.round(seg * fps) - 1));
    for (const cue of lista) {
      cues.push({ nome: cue.name, frac: Math.min(1, Math.max(0, (antes + seg * (cue.frame / ultimo)) / total)) });
    }
    antes += seg;
  }
  return cues;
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
    // v12 fase 3: o S5 sai do L3 mesmo que a seção anterior no manifest (o S1, "O problema") não tenha loop.
    const loopInicioCfg = chapters.find((x) => x.id === pendentes[0])?.loopInicio;
    const faixaIniVh = loopInicioCfg ? (manifest?.loops.some((l) => l.id === loopInicioCfg && l.source === 'video') ? extraVh : 0) : secaoTemLoopVideo(secaoAnterior) ? extraVh : 0;
    const faixaFimVh = secaoTemLoopVideo(c.section) ? extraVh : 0;
    // O texto corre sobre todas as viagens, menos a que chega em "O problema" (a cena presa fica no hero).
    const comTexto = c.section !== 'problema';
    const taxaBase = comTexto ? motion.travelVhPerSecond : motion.travelVhPerSecondSemTexto;
    // v12: cada trecho pode ter o seu ritmo (`vhPorSegundo`); a zona soma o percurso de cada um.
    const viagemVh = pendentes.reduce((s, id) => s + segundos(id) * (chapters.find((x) => x.id === id)?.vhPorSegundo ?? taxaBase), 0);
    const alturaMinVh = faixaIniVh + Math.round(viagemVh) + faixaFimVh;
    zonas.push({
      trechos: pendentes.join(','),
      chegaEm: c.section,
      alturaMinVh,
      alturaVh: alturaMinVh,
      filmeVh: Math.round(viagemVh),
      faixaIniVh,
      faixaFimVh,
      recuoTopoVh: faixaIniVh > 0 ? faixaIniVh + FOLGA_TEXTO_VH : 0,
      recuoBaseVh: faixaFimVh > 0 ? faixaFimVh + FOLGA_TEXTO_VH : 0,
      comTexto,
      cues: cuesDaZona(pendentes, total),
    });
    pendentes = [];
    secaoAnterior = c.section;
  }
  return zonas;
}

/** O loop de vídeo que toca atrás da seção: o do manifest para ela ou o mapeado em `motion.loopPorSecao`. */
function loopDaSecao(secao: SectionId) {
  const direto = manifest?.loops.find((l) => l.section === secao && l.source === 'video');
  if (direto) return direto;
  const id = motion.loopPorSecao[secao];
  return id ? manifest?.loops.find((l) => l.id === id && l.source === 'video') : undefined;
}

/** URL do primeiro quadro de um trecho (só os que têm `keyframeInicio`): o fundo estático de "Como funciona". */
export function fundoEstaticoInicio(trecho: string, tela: 'desktop' | 'mobile' = 'desktop'): string | null {
  return manifest?.chapters.find((c) => c.id === trecho)?.keyframeInicio?.[tela] ?? null;
}

/** URL do último quadro (keyframe) de um trecho pelo id (usado quando o trecho tem `section: null`, ex.: `S5b` para `#reativacao`). */
export function fundoEstaticoTrecho(trecho: string, tela: 'desktop' | 'mobile' = 'desktop'): string | null {
  return manifest?.chapters.find((c) => c.id === trecho)?.keyframe?.[tela] ?? null;
}

/** URL do fundo estático de uma seção: pôster do loop da seção, se houver; senão o keyframe de chegada. */
export function fundoEstatico(secao: SectionId, tela: 'desktop' | 'mobile' = 'desktop'): string | null {
  const loop = loopDaSecao(secao);
  if (loop?.poster) return loop.poster[tela];
  const trecho = manifest?.chapters.find((c) => c.section === secao);
  return trecho?.keyframe?.[tela] ?? null;
}

/** Tema do texto de uma seção na página estática (o mesmo que o motor aplicaria ao pousar nela). */
export function temaEstatico(secao: SectionId): 'light-on-dark' | 'dark-on-light' {
  const loop = loopDaSecao(secao);
  if (loop) return motion.temaDoLoop[loop.id] ?? loop.theme;
  return manifest?.chapters.find((c) => c.section === secao)?.theme ?? 'light-on-dark';
}

export const temManifest = manifest !== null;
