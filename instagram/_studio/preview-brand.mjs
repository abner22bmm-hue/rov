import sharp from 'sharp';
import fs from 'node:fs';
const B = '../../public/media/brand/';
const W = 900, H = 520;
const light = fs.readFileSync(B+'rov-logo-on-light.svg');
const dark = fs.readFileSync(B+'rov-logo-on-dark.svg');
const fav = fs.readFileSync(B+'favicon.svg');
const r = async (buf, w, h) => sharp(buf, {density: 600}).resize(w, h).png().toBuffer();
const comps = [
  { input: await r(light, 396, 120), left: 30, top: 30 },
  { input: await r(light, 132, 40), left: 460, top: 70 },
  { input: await r(dark, 396, 120), left: 30, top: 200 },
  { input: await r(dark, 132, 40), left: 460, top: 240 },
  { input: await r(fav, 16, 16), left: 30, top: 400 },
  { input: await r(fav, 32, 32), left: 70, top: 392 },
  { input: await r(fav, 64, 64), left: 130, top: 376 },
  { input: fs.readFileSync(B+'icon-192.png'), left: 230, top: 310 },
  { input: await r(fs.readFileSync(B+'rov-symbol.svg'), 40, 40), left: 460, top: 400 },
];
await sharp({ create: { width: W, height: H, channels: 4, background: '#F6F1E7' } })
  .composite([{ input: Buffer.from(`<svg width="${W}" height="${H}"><rect y="180" width="${W}" height="140" fill="#17140F"/></svg>`), left: 0, top: 0 }, ...comps])
  .png().toFile(process.argv[2]);
