// Derivados das 7 imagens de seção do site (16:10): <nome>-800.webp (800x500) e <nome>-1600.webp (1600x1000).
// Se midia-originais/img/<nome>.png existir (gerado pelo Codex), usa a foto (recorte central 16:10).
// Se não existir, publica uma composição gráfica provisória feita em código (cores planas da marca).
// Uso: node derivar.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../..');
const SRC = path.join(ROOT, 'midia-originais/img');
const OUT = path.join(ROOT, 'public/media/img');
fs.mkdirSync(OUT, { recursive: true });

const G = '#17140F', A = '#D9952B', O = '#F6F1E7', AD = '#8F5A12', G2 = '#2B251C', G3 = '#3A3226', O2 = '#E9E1D2';
const arch = (x, base, w, h, fill) => {
  const r = w / 2;
  return `<path d="M${x} ${base}V${base - h + r}A${r} ${r} 0 0 1 ${x + w} ${base - h + r}V${base}Z" fill="${fill}"/>`;
};
const W = 1600, H = 1000;
const svg = (bg, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${bg}"/>${body}</svg>`;
const phone = (x, y, w, h, stroke, screen) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w * 0.14}" fill="${stroke}"/><rect x="${x + w * 0.06}" y="${y + w * 0.06}" width="${w * 0.88}" height="${h - w * 0.12}" rx="${w * 0.1}" fill="${screen}"/>`;

const GRAFICOS = {
  // uma única luz acesa na escuridão: a mensagem que espera resposta
  problema: svg(G, `<rect x="0" y="700" width="${W}" height="300" fill="#1D1913"/>${arch(1060, 700, 120, 190, A)}<rect x="1020" y="700" width="200" height="6" fill="${G3}"/>${arch(260, 700, 120, 190, G2)}${arch(560, 700, 120, 190, G2)}${arch(1360, 700, 120, 190, G2)}`),
  // fachada com três portas, a do meio acesa
  sobre: svg(G, `${arch(430, 820, 220, 400, G2)}${arch(690, 820, 220, 400, A)}${arch(950, 820, 220, 400, G2)}<rect x="0" y="820" width="${W}" height="180" fill="#1D1913"/><path d="M690 820 L910 820 L1010 1000 L590 1000 Z" fill="#3B2C14"/>`),
  // site: janela de navegador clara com a porta acesa
  'solucao-site': svg(O, `<rect x="330" y="190" width="940" height="620" rx="28" fill="${O2}"/><rect x="330" y="190" width="940" height="70" rx="28" fill="${G}"/><rect x="330" y="230" width="940" height="30" fill="${G}"/><circle cx="380" cy="225" r="10" fill="${A}"/><circle cx="412" cy="225" r="10" fill="${G3}"/><circle cx="444" cy="225" r="10" fill="${G3}"/>${arch(700, 720, 200, 360, A)}<rect x="420" y="330" width="200" height="16" rx="8" fill="${G3}"/><rect x="420" y="364" width="140" height="16" rx="8" fill="${G3}"/><rect x="980" y="330" width="200" height="16" rx="8" fill="${G3}"/><rect x="1020" y="364" width="160" height="16" rx="8" fill="${G3}"/>`),
  // agente: celular com a porta acesa na tela
  'solucao-agente': svg(G, `${phone(650, 140, 300, 620, G3, G2)}${arch(730, 640, 140, 260, A)}<rect x="0" y="800" width="${W}" height="200" fill="#1D1913"/>`),
  // site + agente: as duas telas lado a lado
  'solucao-site-e-agente': svg(G, `<rect x="300" y="230" width="720" height="460" rx="24" fill="${G3}"/><rect x="320" y="250" width="680" height="420" rx="14" fill="${G2}"/>${arch(590, 610, 140, 250, A)}<rect x="250" y="690" width="820" height="26" rx="13" fill="${G3}"/>${phone(1120, 330, 190, 390, G3, G2)}${arch(1170, 650, 90, 160, A)}`),
  // atendimento no WhatsApp: celular com balões de conversa (sem texto)
  'agente-atendimento-whatsapp': svg(G, `${phone(620, 110, 360, 760, G3, G2)}<rect x="680" y="230" width="190" height="64" rx="32" fill="${G3}"/><rect x="730" y="320" width="200" height="64" rx="32" fill="${A}"/><rect x="680" y="410" width="230" height="64" rx="32" fill="${G3}"/><rect x="760" y="500" width="170" height="64" rx="32" fill="${A}"/><rect x="680" y="590" width="150" height="64" rx="32" fill="${G3}"/><rect x="0" y="880" width="${W}" height="120" fill="#1D1913"/>`),
  // contato: porta aberta, a luz sai para a calçada
  contato: svg(G, `${arch(640, 760, 320, 560, A)}<rect x="0" y="760" width="${W}" height="240" fill="#1D1913"/><path d="M640 760 L960 760 L1180 1000 L420 1000 Z" fill="#4A3616"/><rect x="600" y="760" width="400" height="8" fill="${G3}"/>`),
};

const NOMES = Object.keys(GRAFICOS);
for (const nome of NOMES) {
  const foto = path.join(SRC, `${nome}.png`);
  let base;
  let origem;
  if (fs.existsSync(foto)) {
    base = sharp(foto).resize(W, H, { fit: 'cover', position: 'attention' });
    origem = 'foto Codex';
  } else {
    base = sharp(Buffer.from(GRAFICOS[nome]));
    origem = 'gráfico provisório em código';
  }
  const buf = await base.png().toBuffer();
  await sharp(buf).resize(1600, 1000).webp({ quality: 78, effort: 6 }).toFile(path.join(OUT, `${nome}-1600.webp`));
  await sharp(buf).resize(800, 500).webp({ quality: 78, effort: 6 }).toFile(path.join(OUT, `${nome}-800.webp`));
  console.log(`${nome}: ${origem}`);
}
