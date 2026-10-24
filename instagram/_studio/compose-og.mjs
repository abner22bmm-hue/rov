// Open Graph 1200x630 (JPG) das 11 rotas, compostas em código: tipografia da marca + logo + arco "porta acesa".
// Uso: node compose-og.mjs
import path from 'node:path';
import { render, fechar, logoSVG, archSVG, C, ROOT } from './render.mjs';

const OG = [
  ['default', 'Inteligência artificial para pequenas e médias empresas.', 'A empresa que responde quando ninguém mais responde.'],
  ['home', 'A luz acesa do seu atendimento.', 'Agentes de IA e sites para pequenas e médias empresas brasileiras.'],
  ['sobre', 'Sobre a ROV', 'Rov, em hebraico, quer dizer abundância. Levamos às PMEs brasileiras o impacto que a IA já tem no mundo.'],
  ['solucoes', 'Soluções', 'Site, agente de IA, ou os dois trabalhando juntos.'],
  ['solucao-site', 'Site profissional', 'Claro, rápido e feito para transformar visitas em conversas.'],
  ['solucao-agente', 'Agente de IA', 'Atende, tira dúvidas e agenda pelo WhatsApp, a qualquer hora.'],
  ['solucao-site-e-agente', 'Site + agente de IA', 'O site traz o contato. O agente responde na hora.'],
  ['agentes', 'Agentes de IA', 'Cada agente tem uma função clara no seu negócio.'],
  ['agente-atendimento-whatsapp', 'Agente de atendimento no WhatsApp', 'Responde, agenda e chama sua equipe quando precisa.'],
  ['contato', 'Fale com a ROV', 'Agende um diagnóstico pelo WhatsApp: <span style="white-space:nowrap">(34) 99997-3777</span>.'],
  ['legal', 'Políticas e termos', 'Privacidade, cookies, termos de uso e exclusão de dados.'],
];

const css = `
.c{position:relative;width:1200px;height:630px;background:var(--bg);color:var(--fg);overflow:hidden}
.logo{position:absolute;left:72px;top:64px}
.t{position:absolute;left:72px;top:170px;width:720px;font-family:Fraunces;font-weight:500;font-size:var(--fs);line-height:1.06;letter-spacing:-0.01em}
.s{position:absolute;left:72px;bottom:120px;width:690px;font-family:'Instrument Sans';font-size:27px;line-height:1.38;color:var(--mu)}
.u{position:absolute;left:72px;bottom:58px;font-family:'Instrument Sans';font-weight:500;font-size:20px;letter-spacing:.06em;color:var(--ac)}
.arch{position:absolute;right:120px;bottom:0}
.rule{position:absolute;right:0;bottom:0;width:470px;height:6px;background:var(--ln)}
`;

for (const [slug, titulo, sub] of OG) {
  const claro = slug === 'legal';
  const v = claro
    ? { bg: C.off, fg: C.graphite, mu: '#4A4234', ac: C.amberDark, ln: '#E3D9C7' }
    : { bg: C.graphite, fg: C.off, mu: C.muted, ac: C.amber, ln: C.line };
  const fs = titulo.length > 34 ? 60 : 76;
  const body = `<div class="c" style="--bg:${v.bg};--fg:${v.fg};--mu:${v.mu};--ac:${v.ac};--ln:${v.ln};--fs:${fs}px">
    <div class="logo">${logoSVG(v.fg, 44)}</div>
    <div class="t">${titulo}</div>
    <div class="s">${sub}</div>
    <div class="u">rov.ia.br</div>
    <div class="arch">${archSVG(250, 430)}</div>
    <div class="rule"></div>
  </div>`;
  await render({ w: 1200, h: 630, body, css, out: path.join(ROOT, 'public/media/og', `${slug}.jpg`) });
  console.log('og', slug);
}
await fechar();
