import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

// Textos do hero: src/content/copy.ts.
const overlay = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="veu"><stop stop-color="#0077D9" stop-opacity=".88"/><stop offset="1" stop-color="#0077D9" stop-opacity="0"/></linearGradient></defs>
  <rect width="850" height="630" fill="url(#veu)"/>
  <text x="70" y="224" fill="#FDFDFE" font-family="Cormorant Garamond, serif" font-size="190" font-weight="300">ROV</text>
  <text x="76" y="303" fill="#FDFDFE" font-family="sans-serif" font-size="22" font-weight="600">Agentes de IA no WhatsApp</text>
  <text x="72" y="389" fill="#FDFDFE" font-family="sans-serif" font-size="48" font-weight="800">Quem lidera, chega</text>
  <text x="72" y="451" fill="#FF6A00" font-family="sans-serif" font-size="56" font-weight="800">primeiro.</text>
</svg>`;

// Marca vetorial original da andorinha ROV (sem texto dependente de fonte do sistema).
// Fundo quadrado pleno para compatibilidade com máscaras de iOS (apple-touch-icon), Android e Google.
const marcaSvg = (padding = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#0E3054" />
      <stop offset="1" stop-color="#081C32" />
    </linearGradient>
  </defs>
  <rect width="64" height="64" fill="url(#bg)" />
  <g transform="translate(${padding}, ${padding}) scale(${(64 - padding * 2) / 64})">
    <path
      d="M34 25.5C29 19.5 21.5 16.5 13 17C19 22 24.5 26.8 29 31L34 25.5Z"
      fill="#0099FF"
    />
    <path
      d="M55 20.5C51.2 18.8 46.8 18.6 43.2 21.2C41 22.8 39.2 22.4 37.5 19.6C34 13.8 29.2 10 23.8 8.8C26 15.2 27.8 21.6 29.4 27.6C23.5 33.2 16.6 38.6 9.2 43.2C14.2 41.8 18.8 40 22.8 37.8C19.8 42.8 16.4 47.6 12.6 52.2C19.6 48.2 26.2 43.4 31.8 38C36.8 36.8 41.2 34.4 44.8 30.2C47.2 27.4 48.6 25.2 50 23.6C51.8 22.8 53.5 21.8 55 20.5Z"
      fill="#FDFDFE"
    />
    <path
      d="M50 23.6C48.6 25.2 47.2 27.4 44.8 30.2C42.2 33.2 39.2 35.4 35.8 36.6C38.6 32.8 42 28.4 45.4 24.4C47 23.8 48.5 23.5 50 23.6Z"
      fill="#FF6A00"
    />
  </g>
</svg>`;

const args = new Set(process.argv.slice(2));
const gerarOg = args.has('--og') || args.has('--all') || !existsSync(new URL('../public/og/rov-og.jpg', import.meta.url));
const gerarIcones = args.has('--icons') || args.has('--all') || !args.has('--og');

await mkdir(new URL('../public/og/', import.meta.url), { recursive: true });

if (gerarOg) {
  await sharp(new URL('../assets/keyframes/from-video/L0-inicio.png', import.meta.url).pathname)
    .resize(1200, 630, { fit: 'cover' })
    .composite([{ input: Buffer.from(overlay) }])
    .jpeg({ quality: 82 })
    .toFile(new URL('../public/og/rov-og.jpg', import.meta.url).pathname);
}

if (gerarIcones) {
  const icones = [
    { size: 48, dest: '../public/og/rov-icon-48.png', padding: 0 },
    { size: 180, dest: '../public/apple-touch-icon.png', padding: 4 },
    { size: 192, dest: '../public/og/rov-icon-192.png', padding: 4 },
    { size: 512, dest: '../public/og/rov-logo.png', padding: 6 },
  ];
  for (const { size, dest, padding } of icones) {
    await sharp(Buffer.from(marcaSvg(padding)), { density: Math.max(144, Math.ceil((size / 64) * 72)) })
      .resize(size, size)
      .png({ compressionLevel: 9 })
      .toFile(new URL(dest, import.meta.url).pathname);
  }
}
