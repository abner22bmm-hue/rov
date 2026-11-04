// Trajetória da andorinha guia no trecho S1 (quadros desktop 1440x810, índice 0-based 0..144).
// Medida com rembg (u2net) a cada 6 quadros: maior componente da máscara; ponto = centróide do
// bico/cabeça (extremo esquerdo do componente no início; região inferior-esquerda a partir do
// quadro 43, para não pegar a ponta da asa). Suavizada com média [1,2,1]. x/y em fração do quadro (0-1).
export const trilhaS1: { quadro: number; x: number; y: number }[] = [
  { quadro: 0, x: 0.5365, y: 0.5017 },
  { quadro: 6, x: 0.5027, y: 0.5065 },
  { quadro: 12, x: 0.4665, y: 0.5045 },
  { quadro: 18, x: 0.4320, y: 0.5151 },
  { quadro: 24, x: 0.4031, y: 0.5372 },
  { quadro: 30, x: 0.3810, y: 0.5621 },
  { quadro: 36, x: 0.3766, y: 0.5788 },
  { quadro: 42, x: 0.3917, y: 0.5878 },
  { quadro: 48, x: 0.4088, y: 0.5905 },
  { quadro: 54, x: 0.4278, y: 0.5805 },
  { quadro: 60, x: 0.4521, y: 0.5675 },
  { quadro: 66, x: 0.4740, y: 0.5578 },
  { quadro: 72, x: 0.4916, y: 0.5490 },
  { quadro: 78, x: 0.5055, y: 0.5377 },
  { quadro: 84, x: 0.5116, y: 0.5235 },
  { quadro: 90, x: 0.5097, y: 0.5107 },
  { quadro: 96, x: 0.5064, y: 0.5006 },
  { quadro: 102, x: 0.5036, y: 0.4927 },
  { quadro: 108, x: 0.5027, y: 0.4859 },
  { quadro: 114, x: 0.5078, y: 0.4818 },
  { quadro: 120, x: 0.5195, y: 0.4849 },
  { quadro: 126, x: 0.5354, y: 0.4962 },
  { quadro: 132, x: 0.5533, y: 0.5121 },
  { quadro: 138, x: 0.5708, y: 0.5273 },
  { quadro: 144, x: 0.5860, y: 0.5406 },
];
