// Mídia entregue pela frente MÍDIA em public/media/. Tudo é verificado no build:
// arquivo ausente nunca vira <img> quebrada nem requisição 404.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const PUBLICO = join(process.cwd(), 'public');
const cache = new Map<string, boolean>();

export function existe(caminho: string): boolean {
  if (!cache.has(caminho)) cache.set(caminho, existsSync(join(PUBLICO, caminho.replace(/^\//, ''))));
  return cache.get(caminho)!;
}

/** Retorna o caminho se o arquivo existir, senão null. */
export function seExistir(caminho: string): string | null {
  return existe(caminho) ? caminho : null;
}

export interface Logo {
  src: string;
  largura: number;
  altura: number;
}

/** Logo SVG com proporção lida do viewBox (o arquivo final pode mudar de proporção). */
export function logo(variante: 'on-dark' | 'on-light', altura = 40): Logo | null {
  const src = `/media/brand/rov-logo-${variante}.svg`;
  if (!existe(src)) return null;
  let proporcao = 132 / 40;
  try {
    const svg = readFileSync(join(PUBLICO, src), 'utf8');
    const vb = svg.match(/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
    if (vb) proporcao = Number(vb[1]) / Number(vb[2]);
    else {
      const w = svg.match(/<svg[^>]*\swidth\s*=\s*["']([\d.]+)/i);
      const h = svg.match(/<svg[^>]*\sheight\s*=\s*["']([\d.]+)/i);
      if (w && h) proporcao = Number(w[1]) / Number(h[1]);
    }
  } catch {
    /* mantém a proporção padrão */
  }
  return { src, largura: Math.round(altura * proporcao), altura };
}

export interface ImagemSecao {
  src: string;
  srcset: string;
}

// Enquanto a foto de uma seção está pendente, a MÍDIA publica nos mesmos caminhos uma composição
// provisória chapada (1 a 5 KB; ver ASSETS.md). Ela é menos específica que a ilustração SVG do
// Figura, então o site só usa a imagem quando ela tem peso de foto: a variante de 800 px da
// composição provisória tem até ~2 KB; uma foto real em 800x500 WebP passa de 8 KB com folga.
// Para aceitar qualquer arquivo, ponha LIMITE_FOTO_BYTES = 0.
const LIMITE_FOTO_BYTES = 8_000;

function tamanho(caminho: string): number {
  try {
    return statSync(join(PUBLICO, caminho.replace(/^\//, ''))).size;
  } catch {
    return 0;
  }
}

/** Imagem de seção 16:10 em 800 e 1600 px. Null quando nenhuma variante existe ou é provisória. */
export function imagemSecao(nome: string): ImagemSecao | null {
  const p800 = seExistir(`/media/img/${nome}-800.webp`);
  const p1600 = seExistir(`/media/img/${nome}-1600.webp`);
  if (!p800 && !p1600) return null;
  if (tamanho((p800 || p1600)!) < LIMITE_FOTO_BYTES) return null;
  const partes = [p800 && `${p800} 800w`, p1600 && `${p1600} 1600w`].filter(Boolean);
  return { src: (p800 || p1600)!, srcset: partes.join(', ') };
}

/** Imagem Open Graph: a pedida, senão default.jpg, senão nenhuma. */
export function imagemOg(nomeOuCaminho?: string): string | null {
  if (nomeOuCaminho) {
    const caminho = nomeOuCaminho.startsWith('/') ? nomeOuCaminho : `/media/og/${nomeOuCaminho}.jpg`;
    if (existe(caminho)) return caminho;
  }
  return seExistir('/media/og/default.jpg');
}

export interface HeroMidia {
  poster16: string | null;
  poster9: string | null;
  video16: string | null;
  video9: string | null;
}

export function heroMidia(): HeroMidia {
  return {
    poster16: seExistir('/media/video/hero-16x9-poster.webp'),
    poster9: seExistir('/media/video/hero-9x16-poster.webp'),
    video16: seExistir('/media/video/hero-16x9.mp4'),
    video9: seExistir('/media/video/hero-9x16.mp4'),
  };
}

export interface Icones {
  svg: string | null;
  png32: string | null;
  apple: string | null;
  i192: string | null;
  i512: string | null;
}

export function icones(): Icones {
  return {
    svg: seExistir('/media/brand/favicon.svg') ?? seExistir('/media/brand/rov-symbol.svg'),
    png32: seExistir('/media/brand/favicon-32.png'),
    apple: seExistir('/media/brand/apple-touch-icon.png'),
    i192: seExistir('/media/brand/icon-192.png'),
    i512: seExistir('/media/brand/icon-512.png'),
  };
}
