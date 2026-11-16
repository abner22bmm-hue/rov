// Geometria do croqui frontal (seção "Como funciona"), em pixels do quadro de fundo: 1920 × 1080 (primeiro quadro do S5.mp4).
// O motor desenha o croqui em tela cheia, modo cover com object-position 50% 50% (o mesmo que
// `background-size: cover; background-position: center`). Por isso um SVG com viewBox "0 0 1920 1080" e
// preserveAspectRatio "xMidYMid slice" cai exatamente sobre o pássaro. Os pontos abaixo foram medidos na imagem
// (referencias/como-funciona-v12/S5-quadro0.png: eixo central x = 943, bico y = 216, asas x = 408..1481, cauda y = 983).

export const IMG_L = 1920;
export const IMG_A = 1080;

export type Lado = 'direita' | 'esquerda';

export interface GeoEtapa {
  /** Ponto do pássaro (layout largo). */
  ancora: readonly [number, number];
  /** Ponto do pássaro no layout compacto (celular, tablet em pé): só entram pontos do trecho central da imagem. */
  compacta: readonly [number, number];
  /** Canto superior esquerdo do rótulo (layout largo), em pixels da imagem. */
  rotulo: readonly [number, number];
  /** Largura do rótulo, em pixels da imagem (a tela escala por --u, com piso e teto em rem). */
  largura: number;
  /** 'direita': a linha-guia sai do fim do título (rótulo à esquerda do pássaro). 'esquerda': sai da borda esquerda. */
  lado: Lado;
  /** Largura estimada do título, em pixels da imagem; só vale para o SVG do servidor (o efeito mede o real). */
  tituloL: number;
}

export const geo: readonly GeoEtapa[] = [
  // 01 Diagnóstico: cabeça (lateral esquerda, bico em 943, 216).
  { ancora: [912, 252], compacta: [943, 448], rotulo: [208, 156], largura: 270, lado: 'direita', tituloL: 182 },
  // 02 Construção: asa esquerda (meio da asa estendida).
  { ancora: [620, 445], compacta: [780, 475], rotulo: [195, 550], largura: 280, lado: 'direita', tituloL: 163 },
  // 03 Teste guiado: asa direita (simétrica à asa esquerda).
  { ancora: [1266, 445], compacta: [1106, 475], rotulo: [1435, 550], largura: 285, lado: 'esquerda', tituloL: 182 },
  // 04 Piloto: pluma esquerda da cauda.
  { ancora: [870, 845], compacta: [882, 742], rotulo: [515, 738], largura: 250, lado: 'direita', tituloL: 115 },
  // 05 Aceite: pluma direita da cauda (simétrica à esquerda).
  { ancora: [1016, 845], compacta: [1004, 742], rotulo: [1121, 738], largura: 250, lado: 'esquerda', tituloL: 115 },
];

/** Altura estimada da linha do título dentro do rótulo, em pixels da imagem (SVG do servidor). */
export const TITULO_Y = 61;

/** Caminho da linha-guia: do ponto do pássaro até o rótulo, com um cotovelo horizontal curto. */
export function caminhoGuia(g: GeoEtapa, inicio: readonly [number, number], altura = 0): string {
  const [ax, ay] = g.ancora;
  const sx = inicio[0];
  const sy = inicio[1] + altura;
  const cotovelo = g.lado === 'direita' ? sx + 56 : sx - 56;
  return `M${ax} ${ay} L${cotovelo} ${sy} L${sx} ${sy}`;
}

/** Ponto inicial estimado (servidor) da linha-guia na borda do título. */
export function inicioEstimado(g: GeoEtapa): [number, number] {
  const [rx, ry] = g.rotulo;
  return g.lado === 'direita' ? [rx + g.tituloL + 14, ry + TITULO_Y] : [rx - 16, ry + TITULO_Y];
}
