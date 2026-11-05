// QA da transição líquida (v12): screenshots em t ≈ 0,1…0,9 da saída do hero e da chegada em "O problema", a forma
// 'fechar' em branco (?liquida=fechar-branco) em t ≈ 0,25/0,5/0,75/1, o fallback sem WebGL (?semwebgl), a perda do
// contexto WebGL no meio da faixa e o custo por quadro (com CPU 4× mais lenta no celular emulado).
//
// Uso: BASE_URL=http://127.0.0.1:43120 QA_OUT=qa/screenshots/v12-transicao node qa/tests/transicao-liquida.mjs
// Variáveis: QA_SO=desktop|mobile, QA_FECHAR=1 (só a forma 'fechar' branca), QA_FALLBACK=1 (só o fallback),
//            QA_PERDA=1 (só a perda de contexto), QA_PERF=1 (só o custo por quadro), QA_ESTILO=<nome> (estilo no lugar do padrão).
// As faixas são descobertas pelo motor (window.rovMotor.estado()), nunca assumidas.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = (process.env.BASE_URL || 'http://127.0.0.1:4339').replace(/\/$/, '');
const OUT = process.env.QA_OUT || 'qa/screenshots/v12-transicao';
const SO = process.env.QA_SO || '';
const PERFIS = {
  desktop: { viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
};
const TS = [0.1, 0.3, 0.5, 0.7, 0.9];
const TS_FECHAR = [0.25, 0.5, 0.75, 1];

function ajudantes() {
  const motor = () => window.rovMotor;
  const rAF = () => new Promise((r) => requestAnimationFrame(() => r()));
  const ir = (y) => motor().lenis.scrollTo(y, { immediate: true, force: true });
  const tr = (e) => (e && e.tipo === 'viagem' && e.transicao ? e.transicao : null);
  window.__q = {
    ir,
    descobrir(passo) {
      const max = document.documentElement.scrollHeight - innerHeight;
      const faixas = [];
      let atual = null;
      for (let y = 0; y <= max; y += passo) {
        ir(y);
        const e = motor().estado();
        const t = tr(e);
        if (!t) { if (atual) { faixas.push(atual); atual = null; } continue; }
        const nome = `${e.zona.trechos[0].id}-${t.sentido}`;
        if (!atual || atual.nome !== nome) {
          if (atual) faixas.push(atual);
          atual = { nome, sentido: t.sentido, loop: t.loop.id, yIni: y, yFim: y };
        }
        atual.yFim = y;
      }
      if (atual) faixas.push(atual);
      return faixas;
    },
    yDoT(f, t) {
      const p = (y) => { ir(y); const x = tr(motor().estado()); return x ? x.progresso : (y < f.yIni ? -1 : 2); };
      let lo = f.yIni, hi = f.yFim;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p(m) >= t) hi = m; else lo = m; }
      return hi;
    },
    async convergir() {
      const chave = (e) => { const t = tr(e); return t ? `v:${t.progresso}` : e.tipo; };
      let iguais = 0;
      for (let i = 0; i < 400 && iguais < 3; i++) {
        await rAF();
        if (chave(motor().estado()) === chave(motor().estadoExibido())) iguais++; else iguais = 0;
      }
      await new Promise((r) => setTimeout(r, 120));
    },
    exibido() { const x = tr(motor().estadoExibido()); return x ? x.progresso : null; },
    /** Custo médio e p95 de cada desenho (ms) andando de yA a yB em passos de `passo` px. */
    async custo(yA, yB, passo) {
      const dur = [];
      const orig = performance.measure.bind(performance);
      performance.clearMeasures('rov:desenho');
      for (let y = yA; y <= yB; y += passo) { ir(y); await rAF(); }
      const m = performance.getEntriesByName('rov:desenho').map((e) => e.duration);
      return m;
    },
  };
}

async function abrir(browser, perfil, extra = '', args = {}) {
  const ctx = await browser.newContext({ ...PERFIS[perfil], reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('pageerror', e.message));
  await page.goto(`${BASE}/${extra}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => window.rovMotor && window.rovMotor.lenis, null, { timeout: 30000 });
  await page.waitForTimeout(2500);
  await page.evaluate(ajudantes);
  return { ctx, page };
}

async function capturas(browser, perfil, sufixo = '', consulta = '', ts = TS, so = null) {
  const { ctx, page } = await abrir(browser, perfil, consulta);
  const dir = join(OUT, perfil + sufixo);
  await mkdir(dir, { recursive: true });
  const faixas = await page.evaluate(() => window.__q.descobrir(8));
  console.log(perfil, sufixo, JSON.stringify(faixas));
  const info = { faixas, capturas: [] };
  for (const f of faixas) {
    if (!['saida', 'chegada'].includes(f.sentido)) continue;
    if (so && !so.includes(f.nome)) continue;
    for (const t of ts) {
      const y = await page.evaluate(([f, t]) => window.__q.yDoT(f, t), [f, t]);
      await page.evaluate((y) => window.__q.ir(y), y);
      await page.evaluate(() => window.__q.convergir());
      const tReal = await page.evaluate(() => window.__q.exibido());
      const arq = join(dir, `${f.nome}-${t.toFixed(2)}.png`);
      await page.screenshot({ path: arq });
      info.capturas.push({ faixa: f.nome, t, tReal, arq });
    }
  }
  await ctx.close();
  return info;
}

async function perf(browser, perfil) {
  const { ctx, page } = await abrir(browser, perfil, process.env.QA_QUERY || '?debug=1');
  const cdp = await ctx.newCDPSession(page);
  const faixas = await page.evaluate(() => window.__q.descobrir(8));
  const res = {};
  for (const lento of [1, 4]) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: lento });
    for (const f of faixas) {
      const m = await page.evaluate(([f]) => window.__q.custo(f.yIni, f.yFim, 6), [f]);
      m.sort((a, b) => a - b);
      const med = m.reduce((s, v) => s + v, 0) / Math.max(1, m.length);
      res[`${f.nome}@cpu${lento}x`] = { n: m.length, medMs: +med.toFixed(2), p95Ms: +(m[Math.floor(m.length * 0.95)] ?? 0).toFixed(2), maxMs: +(m[m.length - 1] ?? 0).toFixed(2) };
    }
  }
  await ctx.close();
  return res;
}

/** Perde o contexto WebGL no meio da faixa: o motor tem de continuar pintando (a transição preta assume), sem erro. */
async function perdaDeContexto(browser, perfil) {
  const ctx = await browser.newContext({ ...PERFIS[perfil], reducedMotion: 'no-preference' });
  await ctx.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (tipo, ...a) {
      const c = orig.call(this, tipo, ...a);
      if (/webgl/.test(String(tipo)) && c) (window.__gls ||= []).push(c);
      return c;
    };
  });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto(`${BASE}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.rovMotor && window.rovMotor.lenis, null, { timeout: 30000 });
  await page.waitForTimeout(2500);
  await page.evaluate(ajudantes);
  const faixas = await page.evaluate(() => window.__q.descobrir(8));
  const f = faixas.find((x) => x.nome === 'S1-saida');
  const dir = join(OUT, perfil + '-perda-contexto');
  await mkdir(dir, { recursive: true });
  const y = await page.evaluate((f) => window.__q.yDoT(f, 0.5), f);
  await page.evaluate((y) => window.__q.ir(y), y);
  await page.evaluate(() => window.__q.convergir());
  await page.screenshot({ path: join(dir, 'antes-0.50.png') });
  const perdeu = await page.evaluate(() => { const gl = (window.__gls || [])[0]; const e = gl?.getExtension('WEBGL_lose_context'); if (!e) return false; e.loseContext(); return true; });
  await page.waitForTimeout(300);
  // força um novo desenho andando alguns px, em t = 0,5 → o fallback preto assume
  await page.evaluate((y) => window.__q.ir(y + 4), y);
  await page.evaluate(() => window.__q.convergir());
  await page.screenshot({ path: join(dir, 'depois-0.50.png') });
  const y2 = await page.evaluate((f) => window.__q.yDoT(f, 0.3), f);
  await page.evaluate((y) => window.__q.ir(y), y2);
  await page.evaluate(() => window.__q.convergir());
  await page.screenshot({ path: join(dir, 'depois-0.30.png') });
  await ctx.close();
  return { perdeu, erros };
}

/** Reversibilidade: o quadro em t por salto direto, depois de ir até t+0,25 e voltar andando 6 px, e vindo de depois da faixa. */
async function reversivel(browser, perfil) {
  const sharp = createRequire(import.meta.url)('sharp');
  const { ctx, page } = await abrir(browser, perfil);
  const faixas = await page.evaluate(() => window.__q.descobrir(8));
  const res = [];
  const foto = async () => {
    const png = await page.screenshot();
    const { data } = await sharp(png).resize(160, 100, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    return data;
  };
  const dif = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return +(s / a.length).toFixed(3); };
  const ir = async (y) => { await page.evaluate((y) => window.__q.ir(y), y); await page.evaluate(() => window.__q.convergir()); };
  for (const f of faixas.filter((x) => x.nome === 'S1-saida' || x.nome === 'S1-chegada')) {
    for (const t of [0.3, 0.7]) {
      const y = await page.evaluate(([f, t]) => window.__q.yDoT(f, t), [f, t]);
      const yMais = await page.evaluate(([f, t]) => window.__q.yDoT(f, t), [f, t + 0.25]);
      await ir(y);
      const A = await foto();
      await ir(yMais);
      for (let yy = yMais; yy >= y; yy -= 6) await page.evaluate((v) => window.__q.ir(v), yy);
      await ir(y);
      const B = await foto();
      await ir(f.yFim + 400);
      for (let yy = f.yFim + 400; yy >= y; yy -= 40) await page.evaluate((v) => window.__q.ir(v), yy);
      await ir(y);
      const C = await foto();
      res.push({ faixa: f.nome, t, difSaltoVsIdaVolta: dif(A, B), difSaltoVsDeDepois: dif(A, C) });
    }
  }
  await ctx.close();
  return res;
}

const browser = await chromium.launch();
const saida = {};
try {
  const perfis = SO ? [SO] : ['desktop', 'mobile'];
  if (process.env.QA_PERF) {
    for (const p of perfis) saida[`perf-${p}`] = await perf(browser, p);
  } else if (process.env.QA_FECHAR) {
    for (const p of perfis) saida[`fechar-${p}`] = await capturas(browser, p, '-fechar-branco', '?liquida=fechar-branco', TS_FECHAR, ['S1-saida', 'S1-chegada']);
  } else if (process.env.QA_REVERSO) {
    for (const p of perfis) saida[`reverso-${p}`] = await reversivel(browser, p);
  } else if (process.env.QA_PERDA) {
    for (const p of perfis) saida[`perda-${p}`] = await perdaDeContexto(browser, p);
  } else if (process.env.QA_FALLBACK) {
    for (const p of perfis) saida[`fallback-${p}`] = await capturas(browser, p, '-semwebgl', '?semwebgl');
  } else {
    for (const p of perfis) saida[p] = await capturas(browser, p, process.env.QA_ESTILO ? `-${process.env.QA_ESTILO}` : '', process.env.QA_ESTILO ? `?liquida=${process.env.QA_ESTILO}` : '');
  }
} finally {
  await browser.close();
}
await mkdir(OUT, { recursive: true });
const nome = process.env.QA_PERF ? 'desempenho.json' : process.env.QA_FALLBACK ? 'fallback.json' : process.env.QA_FECHAR ? 'fechar.json' : process.env.QA_PERDA ? 'perda-contexto.json' : process.env.QA_REVERSO ? 'reversibilidade.json' : 'capturas.json';
await writeFile(join(OUT, nome), JSON.stringify(saida, null, 2));
console.log(JSON.stringify(saida, null, 1).slice(0, 3000));
