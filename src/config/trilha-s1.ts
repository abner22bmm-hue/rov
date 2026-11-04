// Trajetória da andorinha guia no S1 (desktop 1440x810; índices base 0, 0..134).
// Remapeada da medição original com rembg: correspondência crescente por diferença média
// absoluta de pixels RGB (192x108), a cada 6 quadros e no último; x/y interpolados
// linearmente na trilha antiga, em frações do quadro (0-1), sem nova medição.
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
  { quadro: 84, x: 0.5110, y: 0.5192 },
  { quadro: 90, x: 0.5091, y: 0.5090 },
  { quadro: 96, x: 0.5059, y: 0.4993 },
  { quadro: 102, x: 0.5035, y: 0.4916 },
  { quadro: 108, x: 0.5036, y: 0.4852 },
  { quadro: 114, x: 0.5098, y: 0.4823 },
  { quadro: 120, x: 0.5248, y: 0.4887 },
  { quadro: 126, x: 0.5444, y: 0.5041 },
  { quadro: 132, x: 0.5679, y: 0.5248 },
  { quadro: 134, x: 0.5759, y: 0.5317 },
];
