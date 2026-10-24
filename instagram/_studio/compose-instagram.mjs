// Kit do Instagram: perfil, destaques, slides dos posts e prévia da grade, compostos em código.
// Posts com `foto` usam midia-originais/img/<foto>.png se existir (gerada pelo Codex); senão, versão tipográfica.
// Uso: node compose-instagram.mjs
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { render, fechar, logoSVG, archSVG, C, ROOT } from './render.mjs';
import { POSTS, REELS } from './conteudo.mjs';

const IG = path.join(ROOT, 'instagram');
const FOTOS = path.join(ROOT, 'midia-originais/img');
export const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const pastaPost = (p) => path.join(IG, 'posts', `${p.id}-${p.tipo === 'reel' ? 'reel-' : ''}${slug(p.titulo)}`);

const css = `
.f{position:relative;width:1080px;height:1350px;overflow:hidden;font-family:'Instrument Sans'}
.dark{background:${C.graphite};color:${C.off}} .light{background:${C.off};color:${C.graphite}} .amber{background:${C.amber};color:${C.graphite}}
.foot{position:absolute;left:96px;right:96px;bottom:72px;display:flex;justify-content:space-between;align-items:center;font-size:26px;letter-spacing:.06em}
.dark .foot{color:${C.muted}} .light .foot{color:#5A5040} .amber .foot{color:${C.graphite}}
.k{font-weight:600;font-size:28px;letter-spacing:.14em;text-transform:uppercase}
.dark .k{color:${C.amber}} .light .k{color:${C.amberDark}} .amber .k{color:${C.graphite}}
h1,h2{font-family:Fraunces;font-weight:500;letter-spacing:-.012em}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.veil{position:absolute;left:0;right:0;bottom:0;background:rgba(23,20,15,.82)}
.capa h1{font-size:96px;line-height:1.02;margin-top:28px}
.capa p{font-size:40px;line-height:1.38;color:${C.muted};margin-top:36px;max-width:780px}
.texto h2{font-size:80px;line-height:1.06;margin-top:26px;max-width:880px}
.texto p{font-size:42px;line-height:1.45;margin-top:44px;max-width:860px;color:#3A3226}
.cta h2{font-size:84px;line-height:1.06;max-width:880px}
.cta p{font-size:42px;line-height:1.4;margin-top:44px;max-width:860px;font-weight:500}
.q{font-family:Fraunces;font-style:italic;font-weight:400;line-height:1.16;margin-top:36px;max-width:880px}
.bub{max-width:700px;padding:30px 38px;border-radius:40px;font-size:38px;line-height:1.36;margin-top:30px}
.bub.c{background:#2B251C;color:${C.off};align-self:flex-start;border-bottom-left-radius:10px}
.bub.a{background:${C.amber};color:${C.graphite};align-self:flex-end;border-bottom-right-radius:10px}
.seal{display:inline-block;border:2px solid ${C.amber};color:${C.amber};border-radius:999px;padding:12px 26px;font-weight:600;font-size:26px;letter-spacing:.12em;text-transform:uppercase}
`;

const fotoURL = (nome) => {
  const f = path.join(FOTOS, `${nome}.png`);
  return nome && fs.existsSync(f) ? pathToFileURL(f).href : null;
};
const foot = (tema, n, total) => `<div class="foot"><div>${logoSVG(tema === 'light' ? C.graphite : tema === 'amber' ? C.graphite : C.off, 40).replace(tema === 'amber' ? /#D9952B/g : /$^/, C.graphite)}</div><div>${total > 1 ? `${n}/${total}` : ''}</div></div>`;

function slideHTML(s, n, total, foto) {
  s = { ...s, b: s.b && s.b.replace('(34) 99997-3777', '<span style="white-space:nowrap">(34) 99997-3777</span>') };
  const f = foto ? fotoURL(foto) : null;
  switch (s.l) {
    case 'capa':
    case 'pergunta': {
      if (f) {
        return `<div class="f dark capa"><img class="bg" src="${f}"><div class="veil" style="height:640px"></div>
          <div style="position:absolute;left:96px;right:96px;bottom:200px"><div class="k">ROV</div><h1 style="font-size:${s.h.length > 40 ? 76 : 92}px">${s.h}</h1>${s.b ? `<p>${s.b}</p>` : ''}</div>${foot('dark', n, total)}</div>`;
      }
      return `<div class="f dark capa"><div style="position:absolute;right:210px;bottom:0">${archSVG(330, 600)}</div>
        <div style="position:absolute;left:96px;top:150px;width:${s.h.length > 40 ? 820 : 600}px"><div class="k">ROV</div><h1 style="font-size:${s.h.length > 40 ? 80 : 96}px">${s.h}</h1>${s.b ? `<p style="max-width:${s.h.length > 40 ? 520 : 560}px">${s.b}</p>` : ''}</div>${foot('dark', n, total)}</div>`;
    }
    case 'texto':
      return `<div class="f light texto"><div style="position:absolute;left:96px;top:150px;right:96px">${archSVG(44, 70)}<div class="k" style="margin-top:34px">${s.k}</div><h2>${s.h}</h2><p>${s.b}</p></div>${foot('light', n, total)}</div>`;
    case 'chat':
      return `<div class="f dark"><div style="position:absolute;left:96px;right:96px;top:120px;display:flex;flex-direction:column"><div><span class="seal">${s.k}</span></div>
        <div style="display:flex;flex-direction:column;margin-top:60px">${s.msgs.map(([q, t]) => `<div class="bub ${q}">${t}</div>`).join('')}</div>
        <div style="margin-top:46px;font-size:28px;color:${C.muted}">Conversa simulada para demonstração. Não é um cliente real.</div></div>${foot('dark', n, total)}</div>`;
    case 'cta':
      return `<div class="f amber cta"><div style="position:absolute;left:96px;top:150px">${archSVG(64, 100, C.graphite)}</div><div style="position:absolute;left:96px;right:96px;bottom:230px"><h2>${s.h}</h2><p>${s.b}</p></div>${foot('amber', n, total)}</div>`;
    case 'cta-unico':
      if (f) return `<div class="f dark capa"><img class="bg" src="${f}"><div class="veil" style="height:600px"></div><div style="position:absolute;left:96px;right:96px;bottom:200px"><div class="k">Próximo passo</div><h1>${s.h}</h1><p>${s.b}</p></div>${foot('dark', n, total)}</div>`;
      return `<div class="f amber cta"><div style="position:absolute;right:210px;bottom:0">${archSVG(300, 540, C.graphite)}</div><div style="position:absolute;left:96px;top:170px;width:560px"><div class="k">Próximo passo</div><h2 style="margin-top:28px">${s.h}</h2><p>${s.b}</p></div>${foot('amber', n, total)}</div>`;
    case 'citacao': {
      const fs_ = s.small ? 56 : 76;
      if (f) return `<div class="f dark"><img class="bg" src="${f}"><div class="veil" style="height:${s.small ? 820 : 700}px"></div><div style="position:absolute;left:96px;right:96px;bottom:200px"><div class="k">${s.k}</div><div class="q" style="font-size:${fs_}px">${s.h}</div></div>${foot('dark', n, total)}</div>`;
      return `<div class="f dark"><div style="position:absolute;left:96px;top:150px">${archSVG(64, 100)}</div><div style="position:absolute;left:96px;right:96px;bottom:220px"><div class="k">${s.k}</div><div class="q" style="font-size:${fs_}px">${s.h}</div></div>${foot('dark', n, total)}</div>`;
    }
  }
  throw new Error('layout ' + s.l);
}

// ---------- perfil ----------
await render({ w: 1080, h: 1080, out: path.join(IG, 'perfil-1080.png'),
  body: `<div style="width:1080px;height:1080px;background:${C.graphite};display:flex;align-items:center;justify-content:center">${archSVG(340, 520)}</div>` });
console.log('perfil ok');

// ---------- destaques (1080x1920; o Instagram recorta um círculo no centro) ----------
const A = C.amber;
const ICONES = {
  sobre: `<svg width="300" height="300" viewBox="0 0 100 100"><path d="M32 86V41A18 18 0 0 1 68 41V86Z" fill="${A}"/></svg>`,
  agentes: `<svg width="300" height="300" viewBox="0 0 100 100"><path d="M18 24h64a8 8 0 0 1 8 8v30a8 8 0 0 1-8 8H44L28 84V70H18a8 8 0 0 1-8-8V32a8 8 0 0 1 8-8z" fill="${A}"/><circle cx="34" cy="47" r="5" fill="${C.graphite}"/><circle cx="50" cy="47" r="5" fill="${C.graphite}"/><circle cx="66" cy="47" r="5" fill="${C.graphite}"/></svg>`,
  sites: `<svg width="300" height="300" viewBox="0 0 100 100"><rect x="10" y="20" width="80" height="60" rx="8" fill="${A}"/><rect x="16" y="34" width="68" height="40" rx="3" fill="${C.graphite}"/><circle cx="19" cy="27" r="2.6" fill="${C.graphite}"/><circle cx="27" cy="27" r="2.6" fill="${C.graphite}"/><path d="M42 74V56A8 8 0 0 1 58 56V74Z" fill="${A}"/></svg>`,
  processo: `<svg width="300" height="300" viewBox="0 0 100 100"><rect x="20" y="47" width="60" height="6" fill="${A}"/><circle cx="20" cy="50" r="11" fill="${A}"/><circle cx="50" cy="50" r="11" fill="${A}"/><circle cx="80" cy="50" r="11" fill="${A}"/></svg>`,
  contato: `<svg width="300" height="300" viewBox="0 0 100 100"><rect x="30" y="12" width="40" height="76" rx="9" fill="${A}"/><rect x="35" y="20" width="30" height="56" rx="4" fill="${C.graphite}"/><path d="M43 70V56A7 7 0 0 1 57 56V70Z" fill="${A}"/></svg>`,
};
for (const [nome, svg] of Object.entries(ICONES)) {
  await render({ w: 1080, h: 1920, out: path.join(IG, 'destaques', `${nome}.png`),
    body: `<div style="width:1080px;height:1920px;background:${C.graphite};display:flex;align-items:center;justify-content:center">${svg}</div>` });
}
console.log('destaques ok');

// ---------- posts ----------
for (const p of POSTS) {
  if (p.tipo === 'reel') continue;
  const dir = pastaPost(p);
  fs.mkdirSync(dir, { recursive: true });
  for (const [i, s] of p.slides.entries()) {
    const foto = i === 0 ? p.foto : null;
    await render({ w: 1080, h: 1350, css, body: slideHTML(s, i + 1, p.slides.length, foto), out: path.join(dir, `slide-${String(i + 1).padStart(2, '0')}.png`) });
  }
  console.log(p.id, p.slides.length, 'slides', p.foto && fotoURL(p.foto) ? '(com foto)' : '(tipográfico)');
}
await fechar();

// ---------- prévia da grade 3x4 (mais recente no topo à esquerda; recorte 3:4 como no perfil) ----------
const capas = [...POSTS].reverse().map((p) => {
  const dir = pastaPost(p);
  return p.tipo === 'reel' ? path.join(dir, 'capa.jpg') : path.join(dir, 'slide-01.png');
});
const TW = 360, TH = 480, GAP = 4;
const tiles = [];
for (const [i, f] of capas.entries()) {
  if (!fs.existsSync(f)) { console.log('grade: falta', path.relative(ROOT, f)); continue; }
  tiles.push({ input: await sharp(f).resize(TW, TH, { fit: 'cover' }).toBuffer(), left: (i % 3) * (TW + GAP), top: Math.floor(i / 3) * (TH + GAP) });
}
await sharp({ create: { width: TW * 3 + GAP * 2, height: TH * 4 + GAP * 3, channels: 3, background: '#FFFFFF' } }).composite(tiles).png().toFile(path.join(IG, 'grade-preview.png'));
console.log('grade-preview ok', tiles.length, 'de 12');
