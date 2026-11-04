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
await mkdir(new URL('../public/og/', import.meta.url), { recursive: true });
await sharp(new URL('../assets/keyframes/from-video/L0-inicio.png', import.meta.url).pathname)
  .resize(1200, 630, { fit: 'cover' })
  .composite([{ input: Buffer.from(overlay) }])
  .jpeg({ quality: 82 })
  .toFile(new URL('../public/og/rov-og.jpg', import.meta.url).pathname);
