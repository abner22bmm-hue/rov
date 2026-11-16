// Verifica geometricamente (getBoundingClientRect + viewport/clipping) e captura screenshots
// de CAP. 03 (#como-funciona) em todas as resoluções desktop e mobile pedidas.
// Uso (com build servido em BASE_URL):
//   BASE_URL=http://127.0.0.1:4100 QA_OUT=qa/screenshots/como-funciona-pos node qa/tests/como-funciona-geometria.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { baseURL, check, chromium, localOnly, ready, scrollToY } from './helpers.mjs';

const OUT = process.env.QA_OUT || 'qa/screenshots/como-funciona-pos';

const PERFIS = [
  { nome: 'd1920x1080', width: 1920, height: 1080, isMobile: false, hasTouch: false },
  { nome: 'd1892x912', width: 1892, height: 912, isMobile: false, hasTouch: false },
  { nome: 'd1440x900', width: 1440, height: 900, isMobile: false, hasTouch: false },
  { nome: 'd1366x768', width: 1366, height: 768, isMobile: false, hasTouch: false },
  { nome: 'd1280x800', width: 1280, height: 800, isMobile: false, hasTouch: false },
  { nome: 'd1280x720', width: 1280, height: 720, isMobile: false, hasTouch: false },
  { nome: 'm390x844', width: 390, height: 844, isMobile: true, hasTouch: true },
  { nome: 'm360x780', width: 360, height: 780, isMobile: true, hasTouch: true },
  { nome: 't768x844', width: 768, height: 844, isMobile: false, hasTouch: true },
  { nome: 'l844x390', width: 844, height: 390, isMobile: true, hasTouch: true },
];

async function irParaCroqui(page, p = 0.82) {
  const y = await page.evaluate((prog) => {
    const ini = document.querySelector('[data-croqui-ini]')?.getBoundingClientRect().top ?? 0;
    const fim = document.querySelector('[data-croqui-fim]')?.getBoundingClientRect().top ?? 0;
    return window.scrollY + ini + (fim - ini) * prog;
  }, p);
  await scrollToY(page, y);
  // scrub: 0.5 no ScrollTrigger precisa de ~700 ms extras para assentar opacity/y em 100%.
  await page.waitForTimeout(800);
}

async function medirGeometria(page) {
  return page.evaluate(() => {
    const opacidadeReal = (el) => {
      let v = 1;
      for (let a = el; a && a.nodeType === 1; a = a.parentElement) {
        v *= Number(getComputedStyle(a).opacity);
      }
      return v;
    };
    const visivel = (el) => {
      if (!el) return false;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      return opacidadeReal(el) > 0.15;
    };
    const caixaTextoJusta = (el) => {
      const r = document.createRange();
      r.selectNodeContents(el);
      const b = r.getBoundingClientRect();
      return b.width > 0 && b.height > 0 ? b : el.getBoundingClientRect();
    };
    const serial = (r) => ({
      left: +r.left.toFixed(1),
      top: +r.top.toFixed(1),
      right: +r.right.toFixed(1),
      bottom: +r.bottom.toFixed(1),
      width: +r.width.toFixed(1),
      height: +r.height.toFixed(1),
    });
    const inter = (a, b, folga = 0) => {
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      return ox > -folga && oy > -folga ? { ox: +ox.toFixed(1), oy: +oy.toFixed(1) } : null;
    };

    const sec = document.getElementById('como-funciona');
    const svg = sec.querySelector('svg.croqui-notas');
    const compacto = window.matchMedia('(max-width: 1079px), (max-aspect-ratio: 149/100)').matches;

    const blocosHtml = [];
    const blocoEl = sec.querySelector('[data-bloco]');
    if (visivel(blocoEl)) {
      blocosHtml.push({ id: 'como__bloco', ...serial(blocoEl.getBoundingClientRect()) });
    }
    const garantiasEl = sec.querySelector('[data-garantias]');
    if (visivel(garantiasEl)) {
      blocosHtml.push({ id: 'como__garantias', ...serial(garantiasEl.getBoundingClientRect()) });
    }

    const etapas = [];
    sec.querySelectorAll('.etapa').forEach((li) => {
      if (!visivel(li)) return;
      const n = li.dataset.etapa;
      const tit = li.querySelector('.etapa__titulo');
      const txt = li.querySelector('.etapa__texto');
      const bLi = serial(li.getBoundingClientRect());
      etapas.push({
        id: `etapa-${n}`,
        box: bLi,
        titulo: tit ? serial(caixaTextoJusta(tit)) : null,
        texto: txt ? serial(caixaTextoJusta(txt)) : null,
      });
    });

    const detalhesSvg = [];
    svg.querySelectorAll('.g-detalhe').forEach((g) => {
      if (!visivel(g)) return;
      const d = g.dataset.detalhe;
      g.querySelectorAll('path.traco, circle.tracejado, circle.traco, text.cota, text.nota tspan, g.estrela').forEach((el, idx) => {
        if (!visivel(el)) return;
        const b = serial(el.tagName.toLowerCase() === 'tspan' ? caixaTextoJusta(el) : el.getBoundingClientRect());
        if (b.width <= 0 || b.height <= 0) return;
        detalhesSvg.push({
          id: `detalhe-${d}:${el.tagName.toLowerCase()}${idx}:${(el.textContent || '').trim().slice(0, 20)}`,
          ...b,
        });
      });
    });

    const marcadoresSvg = [];
    svg.querySelectorAll('.g-marcador').forEach((g) => {
      if (!visivel(g)) return;
      const d = g.dataset.etapa;
      const b = serial(g.getBoundingClientRect());
      if (b.width > 0 && b.height > 0) marcadoresSvg.push({ id: `marcador-${d}`, ...b });
    });

    const anel3 = svg.querySelector('.g-etapa[data-etapa="3"] .anel');
    const c3 = svg.querySelector('.g-detalhe[data-detalhe="3"] .tracejado');
    const etapa3 = etapas.find((e) => e.id === 'etapa-3');

    const colisoes = [];
    // 1. HTML vs HTML (bloco vs garantias vs etapas, e etapa i vs etapa j)
    const caixasPrincipais = [
      ...blocosHtml,
      ...etapas.map((e) => ({ id: e.id, ...e.box })),
    ];
    for (let i = 0; i < caixasPrincipais.length; i++) {
      for (let j = i + 1; j < caixasPrincipais.length; j++) {
        const c = inter(caixasPrincipais[i], caixasPrincipais[j], 2);
        if (c) colisoes.push({ tipo: 'html-html', a: caixasPrincipais[i].id, b: caixasPrincipais[j].id, ...c });
      }
    }

    // 2. HTML vs elementos SVG (cotas, notas, desenhos e marcadores)
    const alvosSvg = compacto ? marcadoresSvg : detalhesSvg;
    for (const h of caixasPrincipais) {
      for (const s of alvosSvg) {
        const c = inter(h, s, 2);
        if (c) colisoes.push({ tipo: 'html-svg', a: h.id, b: s.id, ...c });
      }
    }

    // 3. Recorte fora da janela ou sob o cabeçalho (se visível)
    const recortes = [];
    const header = document.querySelector('[data-header]');
    const headerVisivel = header && Math.abs(new DOMMatrixReadOnly(getComputedStyle(header).transform).m42) < 4;
    const headerBot = headerVisivel ? header.getBoundingClientRect().bottom : 0;
    const minTop = Math.max(0, headerBot);
    for (const h of [...caixasPrincipais, ...alvosSvg]) {
      if (h.left < -1 || h.right > window.innerWidth + 1 || h.top < minTop - 1 || h.bottom > window.innerHeight + 1) {
        recortes.push({ id: h.id, ...h, minTop: +minTop.toFixed(1), vw: window.innerWidth, vh: window.innerHeight });
      }
    }
    if (garantiasEl && garantiasEl.scrollHeight > garantiasEl.clientHeight + 2) {
      recortes.push({ id: 'garantias-scroll', scrollH: garantiasEl.scrollHeight, clientH: garantiasEl.clientHeight });
    }

    // 4. Folga específica da Etapa 03 ("Teste guiado") em relação à cabeça / bico / círculo tracejado
    let folgaEtapa3Px = null;
    if (!compacto && etapa3 && c3) {
      const rc = c3.getBoundingClientRect();
      const ra = anel3 ? anel3.getBoundingClientRect() : rc;
      folgaEtapa3Px = +(etapa3.box.left - Math.max(rc.right, ra.right)).toFixed(1);
    }

    return {
      compacto,
      vw: window.innerWidth,
      vh: window.innerHeight,
      scrollOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      folgaEtapa3Px,
      colisoes,
      recortes,
    };
  });
}

await mkdir(OUT, { recursive: true });
const relatorio = { baseURL, data: new Date().toISOString(), perfis: {} };
const browser = await chromium.launch();
let falhas = 0;

try {
  for (const p of PERFIS) {
    const ctx = await browser.newContext({
      viewport: { width: p.width, height: p.height },
      isMobile: p.isMobile,
      hasTouch: p.hasTouch,
      deviceScaleFactor: 1,
      reducedMotion: 'no-preference',
    });
    await localOnly(ctx);
    const page = await ctx.newPage();
    await ready(page);
    await irParaCroqui(page, 0.82);

    const g = await medirGeometria(page);
    await page.screenshot({ path: join(OUT, `${p.nome}-p082.png`) });

    // No compacto os cartões 01..05 entram um por vez antes do bloco de título: checa o passo 01 (p ≈ 0,09) contra os marcadores.
    let gPasso1 = null;
    if (g.compacto) {
      await irParaCroqui(page, 0.09);
      gPasso1 = await medirGeometria(page);
      await page.screenshot({ path: join(OUT, `${p.nome}-p009-etapa1.png`) });
    }

    const ok =
      !g.scrollOverflow &&
      g.colisoes.length === 0 &&
      g.recortes.length === 0 &&
      (g.compacto || (g.folgaEtapa3Px !== null && g.folgaEtapa3Px >= 18)) &&
      (!gPasso1 || (gPasso1.colisoes.length === 0 && gPasso1.recortes.length === 0));

    if (!ok) falhas++;
    relatorio.perfis[p.nome] = { ok, leitura: g, etapa1: gPasso1 };
    console.log(
      `${ok ? 'OK' : 'FALHOU'} ${p.nome} (${p.width}x${p.height}) | folgaE3=${g.folgaEtapa3Px ?? 'n/a'} | colisoes=${g.colisoes.length} | recortes=${g.recortes.length}`,
    );
    if (!ok) console.log(JSON.stringify({ leitura: g, etapa1: gPasso1 }, null, 2));
    await ctx.close();
  }

  // Checagem extra com prefers-reduced-motion: reduce em 1440×900, 1280×720 e 390×844
  for (const p of PERFIS.filter((x) => ['d1440x900', 'd1280x720', 'm390x844'].includes(x.nome))) {
    const ctx = await browser.newContext({
      viewport: { width: p.width, height: p.height },
      isMobile: p.isMobile,
      hasTouch: p.hasTouch,
      reducedMotion: 'reduce',
    });
    await localOnly(ctx);
    const page = await ctx.newPage();
    await ready(page, '/#como-funciona');
    const g = await medirGeometria(page);
    await page.screenshot({ path: join(OUT, `${p.nome}-reduced.png`) });
    const ok = !g.scrollOverflow && g.colisoes.length === 0 && (!g.compacto ? g.recortes.length === 0 : true);
    if (!ok) falhas++;
    relatorio.perfis[`${p.nome}-reduced`] = { ok, g };
    console.log(`${ok ? 'OK' : 'FALHOU'} ${p.nome}-reduced | colisoes=${g.colisoes.length} | recortes=${g.recortes.length}`);
    await ctx.close();
  }
} finally {
  await browser.close();
}

await writeFile(join(OUT, 'geometria-relatorio.json'), JSON.stringify(relatorio, null, 2));
check.equal(falhas, 0, `${falhas} perfis apresentaram colisão ou recorte em #como-funciona`);
