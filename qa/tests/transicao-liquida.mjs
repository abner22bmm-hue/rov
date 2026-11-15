// QA da transição tecnológica/robótica (v12.1): screenshots em t ≈ 0,1…0,9 das faixas, modo 'fechar-branco'
// (?liquida=fechar-branco) em t ≈ 0,25/0,5/0,75/1, fallback 2D (?semwebgl), perda do contexto WebGL no meio da faixa,
// reversibilidade (ida, volta e salto direto) e custo por quadro via `rov:desenho` (CPU 1× e 4×).
//
// Uso: BASE_URL=http://127.0.0.1:43120 QA_OUT=qa/screenshots/v12-transicao node qa/tests/transicao-liquida.mjs
// Variáveis: QA_SO=desktop|mobile, QA_FECHAR=1 (só 'fechar' branco), QA_FALLBACK=1 (só ?semwebgl),
//            QA_PERDA=1 (perda de contexto), QA_REVERSO=1 (reversibilidade), QA_PERF=1 (custo por quadro),
//            QA_ESTILO=<nome> (força ?liquida=<nome>).
// As faixas são descobertas pelo motor (window.rovMotor.estado()), nunca assumidas.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const sharp = createRequire(import.meta.url)('sharp');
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
    amostraCanvas() {
      const c = document.querySelector('[data-motor-canvas]');
      if (!c || !c.width || !c.height) return null;
      const tmp = document.createElement('canvas');
      tmp.width = 16; tmp.height = 9;
      const ctx = tmp.getContext('2d');
      ctx.drawImage(c, 0, 0, 16, 9);
      const d = ctx.getImageData(0, 0, 16, 9).data;
      let sr = 0, sg = 0, sb = 0, minRgb = 255;
      for (let i = 0; i < d.length; i += 4) {
        sr += d[i]; sg += d[i + 1]; sb += d[i + 2];
        minRgb = Math.min(minRgb, d[i], d[i + 1], d[i + 2]);
      }
      const n = d.length / 4;
      const meio = (4 * 16 + 8) * 4;
      return {
        medR: +(sr / n).toFixed(1),
        medG: +(sg / n).toFixed(1),
        medB: +(sb / n).toFixed(1),
        minRgb,
        centroRgb: [d[meio], d[meio + 1], d[meio + 2]],
        tema: document.documentElement.dataset.theme || '',
      };
    },
    /** Custo médio e p95 de cada desenho (ms) andando de yA a yB em passos de `passo` px. */
    async custo(yA, yB, passo) {
      performance.clearMeasures('rov:desenho');
      for (let y = yA; y <= yB; y += passo) { ir(y); await rAF(); }
      return performance.getEntriesByName('rov:desenho').map((e) => e.duration);
    },
  };
}

async function rawPng(pngBuf) {
  const { data } = await sharp(pngBuf).resize(160, 100, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return data;
}

function difBuffers(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
  return +(s / a.length).toFixed(3);
}

function mediaLuma(buf) {
  let s = 0;
  for (let i = 0; i < buf.length; i += 3) s += 0.2126 * buf[i] + 0.7152 * buf[i + 1] + 0.0722 * buf[i + 2];
  return +(s / (buf.length / 3)).toFixed(2);
}

async function abrir(browser, perfil, extra = '') {
  const ctx = await browser.newContext({ ...PERFIS[perfil], reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', (e) => {
    const msg = e.message || String(e);
    erros.push(msg);
    console.error('pageerror', msg);
  });
  await page.goto(`${BASE}/${extra}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => window.rovMotor && window.rovMotor.lenis, null, { timeout: 30000 });
  await page.waitForTimeout(2500);
  await page.evaluate(ajudantes);
  return { ctx, page, erros };
}

async function capturas(browser, perfil, sufixo = '', consulta = '', ts = TS, so = null) {
  const { ctx, page, erros } = await abrir(browser, perfil, consulta);
  const dir = join(OUT, perfil + sufixo);
  await mkdir(dir, { recursive: true });
  const faixas = await page.evaluate(() => window.__q.descobrir(8));
  console.log(perfil, sufixo, JSON.stringify(faixas));
  const info = { faixas, capturas: [], verificacoes: [], erros };
  const forcaFecharBranco = consulta.includes('liquida=fechar-branco');

  for (const f of faixas) {
    if (!['saida', 'chegada'].includes(f.sentido)) continue;
    if (so && !so.includes(f.nome)) continue;
    const buffers = new Map();

    for (const t of ts) {
      const y = await page.evaluate(([fx, tx]) => window.__q.yDoT(fx, tx), [f, t]);
      await page.evaluate((yv) => window.__q.ir(yv), y);
      await page.evaluate(() => window.__q.convergir());
      const tReal = await page.evaluate(() => window.__q.exibido());
      const amostra = await page.evaluate(() => window.__q.amostraCanvas());
      const arq = join(dir, `${f.nome}-${t.toFixed(2)}.png`);
      const png = await page.screenshot({ path: arq });
      buffers.set(t, await rawPng(png));
      info.capturas.push({ faixa: f.nome, t, tReal, amostra, arq });

      // Garantia de fechamento branco (--cloud #FDFDFE >= 235) e tema dark-on-light a partir de t >= 0,75.
      const ehFecharBranco = forcaFecharBranco || (!consulta.includes('liquida=') && f.nome === 'S1-chegada');
      if (ehFecharBranco && t >= 0.75) {
        const okBranco = Boolean(amostra && amostra.minRgb >= 235 && amostra.tema === 'dark-on-light');
        info.verificacoes.push({ tipo: 'fechar-branco', faixa: f.nome, t, ok: okBranco, amostra });
        if (!okBranco) {
          console.error(`FALHA fechar-branco ${perfil} ${f.nome} t=${t}:`, JSON.stringify(amostra));
          process.exitCode = 1;
        }
      }
    }

    // Para modos 'abrir' (não fechar), verifica transformação visível no meio e nitidez sem resíduo no fim (t ≈ 0,999).
    const ehAbrir = !forcaFecharBranco && !consulta.includes('liquida=fechar') && f.nome !== 'S1-chegada';
    if (ehAbrir && buffers.has(0.1) && buffers.has(0.5) && buffers.has(0.9)) {
      const difMeioInicio = difBuffers(buffers.get(0.5), buffers.get(0.1));
      const difMeioFim = difBuffers(buffers.get(0.5), buffers.get(0.9));
      const okTransformacao = difMeioInicio > 2.0 && difMeioFim > 2.0;

      // Verifica extremidade final nitida comparando t ≈ 0,999 com o primeiro instante pós-faixa.
      const yQuaseFim = await page.evaluate((fx) => window.__q.yDoT(fx, 0.999), f);
      await page.evaluate((yv) => window.__q.ir(yv), yQuaseFim);
      await page.evaluate(() => window.__q.convergir());
      const bufQuaseFim = await rawPng(await page.screenshot());
      await page.evaluate((yv) => window.__q.ir(yv), f.yFim + 8);
      await page.evaluate(() => window.__q.convergir());
      const bufPosFaixa = await rawPng(await page.screenshot());
      const difPontaFinal = difBuffers(bufQuaseFim, bufPosFaixa);
      const okPonta = difPontaFinal <= 3.5;

      info.verificacoes.push({
        tipo: 'transformacao-e-ponta',
        faixa: f.nome,
        difMeioInicio,
        difMeioFim,
        difPontaFinal,
        ok: okTransformacao && okPonta,
      });
      if (!okTransformacao || !okPonta) {
        console.error(`FALHA transformacao/ponta ${perfil} ${f.nome}:`, { difMeioInicio, difMeioFim, difPontaFinal });
        process.exitCode = 1;
      }
    }
  }

  if (erros.length > 0) process.exitCode = 1;
  await ctx.close();
  return info;
}

async function perf(browser, perfil) {
  const { ctx, page, erros } = await abrir(browser, perfil, process.env.QA_QUERY || '?debug=1');
  const cdp = await ctx.newCDPSession(page);
  const faixas = await page.evaluate(() => window.__q.descobrir(8));
  const res = {};
  for (const lento of [1, 4]) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: lento });
    for (const f of faixas) {
      const m = await page.evaluate(([fx]) => window.__q.custo(fx.yIni, fx.yFim, 6), [f]);
      m.sort((a, b) => a - b);
      const med = m.reduce((s, v) => s + v, 0) / Math.max(1, m.length);
      const item = {
        n: m.length,
        medMs: +med.toFixed(2),
        p95Ms: +(m[Math.floor(m.length * 0.95)] ?? 0).toFixed(2),
        maxMs: +(m[m.length - 1] ?? 0).toFixed(2),
      };
      res[`${f.nome}@cpu${lento}x`] = item;
      if (item.n === 0) process.exitCode = 1;
    }
  }
  if (erros.length > 0) process.exitCode = 1;
  await ctx.close();
  return res;
}

/** Perde o contexto WebGL no meio da faixa: o fallback 2D tem de assumir sem tela preta nem erro fatal. */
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
  page.on('pageerror', (e) => erros.push(e.message || String(e)));
  await page.goto(`${BASE}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.rovMotor && window.rovMotor.lenis, null, { timeout: 30000 });
  await page.waitForTimeout(2500);
  await page.evaluate(ajudantes);
  const faixas = await page.evaluate(() => window.__q.descobrir(8));
  const f = faixas.find((x) => x.nome === 'S1-saida');
  const dir = join(OUT, perfil + '-perda-contexto');
  await mkdir(dir, { recursive: true });
  const y = await page.evaluate((fx) => window.__q.yDoT(fx, 0.5), f);
  await page.evaluate((yv) => window.__q.ir(yv), y);
  await page.evaluate(() => window.__q.convergir());
  await page.screenshot({ path: join(dir, 'antes-0.50.png') });
  const perdeu = await page.evaluate(() => {
    const gl = (window.__gls || [])[0];
    const e = gl?.getExtension('WEBGL_lose_context');
    if (!e) return false;
    e.loseContext();
    return true;
  });
  await page.waitForTimeout(300);
  // Força novo desenho em t ≈ 0,5 e depois em t ≈ 0,3 já sob o fallback 2D.
  await page.evaluate((yv) => window.__q.ir(yv + 4), y);
  await page.evaluate(() => window.__q.convergir());
  const buf50 = await rawPng(await page.screenshot({ path: join(dir, 'depois-0.50.png') }));
  const y2 = await page.evaluate((fx) => window.__q.yDoT(fx, 0.3), f);
  await page.evaluate((yv) => window.__q.ir(yv), y2);
  await page.evaluate(() => window.__q.convergir());
  const buf30 = await rawPng(await page.screenshot({ path: join(dir, 'depois-0.30.png') }));
  const luma50 = mediaLuma(buf50);
  const luma30 = mediaLuma(buf30);
  const difFallback = difBuffers(buf50, buf30);
  const ok = perdeu && erros.length === 0 && luma50 > 8 && luma30 > 8 && difFallback > 1.0;
  if (!ok) {
    console.error(`FALHA perdaDeContexto ${perfil}:`, { perdeu, erros, luma50, luma30, difFallback });
    process.exitCode = 1;
  }
  await ctx.close();
  return { perdeu, erros, luma50, luma30, difFallback, ok };
}

/** Reversibilidade: o quadro em t por salto direto, depois de ir até t+0,25 e voltar andando 6 px, e vindo de depois da faixa. */
async function reversivel(browser, perfil) {
  const { ctx, page, erros } = await abrir(browser, perfil);
  const faixas = await page.evaluate(() => window.__q.descobrir(8));
  const res = [];
  const { width: vw, height: vh } = PERFIS[perfil].viewport;
  const headerH = 76;
  // Captura o pixelbuffer bruto do próprio canvas (independente do <header> fixo) + a viewport abaixo do header,
  // já que o header alterna visibilidade legitimamente conforme o sentido da rolagem em A vs B/C.
  const estadoTela = async () => {
    const [canvasUri, telaPng, tema] = await Promise.all([
      page.evaluate(() => {
        const c = document.querySelector('[data-motor-canvas]');
        return c instanceof HTMLCanvasElement ? c.toDataURL('image/png') : '';
      }),
      page.screenshot({ clip: { x: 0, y: headerH, width: vw, height: vh - headerH } }),
      page.evaluate(() => document.documentElement.dataset.theme || ''),
    ]);
    if (!canvasUri) throw new Error('Canvas [data-motor-canvas] ausente na medição de reversibilidade');
    const canvasPng = Buffer.from(canvasUri.slice(canvasUri.indexOf(',') + 1), 'base64');
    const [canvasBuf, telaBuf] = await Promise.all([rawPng(canvasPng), rawPng(telaPng)]);
    return { canvasBuf, telaBuf, tema };
  };
  const ir = async (y) => { await page.evaluate((yv) => window.__q.ir(yv), y); await page.evaluate(() => window.__q.convergir()); };
  const alvos = faixas.filter((x) => x.nome === 'S1-saida' || x.nome === 'S1-chegada' || x.nome === 'S5-saida');
  for (const f of alvos) {
    for (const t of [0.3, 0.7]) {
      const y = await page.evaluate(([fx, tx]) => window.__q.yDoT(fx, tx), [f, t]);
      const yMais = await page.evaluate(([fx, tx]) => window.__q.yDoT(fx, tx), [f, t + 0.25]);
      await ir(y);
      const A = await estadoTela();
      await ir(yMais);
      for (let yy = yMais; yy >= y; yy -= 6) await page.evaluate((v) => window.__q.ir(v), yy);
      await ir(y);
      const B = await estadoTela();
      await ir(f.yFim + 400);
      for (let yy = f.yFim + 400; yy >= y; yy -= 40) await page.evaluate((v) => window.__q.ir(v), yy);
      await ir(y);
      const C = await estadoTela();
      const difCanvasIdaVolta = difBuffers(A.canvasBuf, B.canvasBuf);
      const difCanvasDeDepois = difBuffers(A.canvasBuf, C.canvasBuf);
      const difSaltoVsIdaVolta = difBuffers(A.telaBuf, B.telaBuf);
      const difSaltoVsDeDepois = difBuffers(A.telaBuf, C.telaBuf);
      const mesmoTema = A.tema === B.tema && A.tema === C.tema;
      const ok = mesmoTema && difCanvasIdaVolta <= 1.5 && difCanvasDeDepois <= 1.5
        && difSaltoVsIdaVolta <= 2.5 && difSaltoVsDeDepois <= 2.5;
      if (!ok) {
        console.error(`FALHA reversibilidade ${perfil} ${f.nome} t=${t}:`, {
          difCanvasIdaVolta, difCanvasDeDepois, difSaltoVsIdaVolta, difSaltoVsDeDepois,
          temas: [A.tema, B.tema, C.tema],
        });
        process.exitCode = 1;
      }
      res.push({
        faixa: f.nome, t, mesmoTema,
        difCanvasIdaVolta, difCanvasDeDepois,
        difSaltoVsIdaVolta, difSaltoVsDeDepois, ok,
      });
    }
  }
  if (erros.length > 0) process.exitCode = 1;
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
