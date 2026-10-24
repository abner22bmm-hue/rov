// Derivados das 7 imagens de seção do site (16:10): <nome>-800.webp (800x500) e <nome>-1600.webp (1600x1000).
// Só publica quando midia-originais/img/<nome>.png existe (foto gerada pelo Codex; recorte 16:10 por atenção).
// Sem foto, não publica nada e apaga derivados antigos: o site usa as próprias ilustrações SVG (decisão D12).
// Uso: node derivar.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../..');
const SRC = path.join(ROOT, 'midia-originais/img');
const OUT = path.join(ROOT, 'public/media/img');
export const SECOES = ['problema', 'sobre', 'solucao-site', 'solucao-agente', 'solucao-site-e-agente', 'agente-atendimento-whatsapp', 'contato'];

for (const nome of SECOES) {
  const foto = path.join(SRC, `${nome}.png`);
  const saidas = [[1600, 1000], [800, 500]].map(([w, h]) => [w, h, path.join(OUT, `${nome}-${w}.webp`)]);
  if (!fs.existsSync(foto)) {
    for (const [, , f] of saidas) fs.rmSync(f, { force: true });
    console.log(`${nome}: pendente (sem foto; nada publicado)`);
    continue;
  }
  fs.mkdirSync(OUT, { recursive: true });
  const buf = await sharp(foto).resize(1600, 1000, { fit: 'cover', position: 'attention' }).png().toBuffer();
  for (const [w, h, f] of saidas) await sharp(buf).resize(w, h).webp({ quality: 78, effort: 6 }).toFile(f);
  console.log(`${nome}: foto Codex -> ${path.relative(ROOT, OUT)}/${nome}-{800,1600}.webp`);
}
