// v12: a viagem nova do hero (S1, 60 fps). Capturas em 6 pontos + movimento reduzido, e teste de suavidade (passos de 6 px,
// ida e volta, registrando o quadro entregue pelo painel ?debug=1).
// Uso: BASE_URL=http://127.0.0.1:43120 QA_OUT=qa/screenshots/v12-viagem node qa/tests/v12-viagem.mjs
// Variáveis: BASE_URL, QA_OUT, QA_PASSO (px, padrão 6), QA_SO=capturas|suave.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:43120').replace(/\/$/, '');
const OUT = process.env.QA_OUT || 'qa/screenshots/v12-viagem';
const PASSO = Number(process.env.QA_PASSO || 6);
const SO = process.env.QA_SO || '';
const PERFIS = {
  desktop: { viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1, cpu: 1 },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, cpu: 4 },
};
const relatorio = { base: BASE, passo: PASSO, capturas: {}, suavidade: {} };

async function abrir(browser, p, { debug = false, reduzido = false } = {}) {
  const ctx = await browser.newContext({
    viewport: p.viewport, isMobile: p.isMobile, hasTouch: p.hasTouch, deviceScaleFactor: p.deviceScaleFactor,
    reducedMotion: reduzido ? 'reduce' : 'no-preference',
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('pageerror', String(e)));
  await page.goto(`${BASE}/${debug ? '?debug=1' : ''}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  if (!reduzido) await page.waitForFunction(() => document.documentElement.classList.contains('motor-pintou'), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1500);
  return { ctx, page };
}

/** Varre o documento e acha o y do começo e do fim do filme do S1 (viagem sem transição) e o y de cada progresso pedido. */
async function acharPontos(page, progressos) {
  return page.evaluate((progressos) => {
    const m = window.rovMotor;
    const max = document.documentElement.scrollHeight - innerHeight;
    const film = []; // {y, p}
    let faixaIni = null, faixaFim = null;
    for (let y = 0; y <= max; y += 10) {
      m.lenis.scrollTo(y, { immediate: true, force: true });
      const e = m.estado();
      if (e.tipo !== 'viagem' || e.trecho.id !== 'S1') { if (film.length) break; continue; }
      if (e.transicao) { if (e.transicao.sentido === 'saida' && faixaIni === null) faixaIni = y; if (e.transicao.sentido === 'chegada') faixaFim = y; continue; }
      film.push({ y, p: e.progresso });
    }
    const alvo = (p) => film.reduce((b, f) => (Math.abs(f.p - p) < Math.abs(b.p - p) ? f : b), film[0]);
    return {
      yFilmeIni: film[0]?.y, yFilmeFim: film[film.length - 1]?.y, faixaIni, faixaFim, max,
      vh: innerHeight,
      pontos: progressos.map((p) => ({ p, ...alvo(p) })),
    };
  }, progressos);
}

async function capturas(browser) {
  for (const [nome, p] of Object.entries(PERFIS)) {
    const dir = join(OUT, nome);
    mkdirSync(dir, { recursive: true });
    const { ctx, page } = await abrir(browser, p);
    const info = await acharPontos(page, [0, 0.2, 0.4, 0.6, 0.8, 1]);
    relatorio.capturas[nome] = info;
    console.log(nome, JSON.stringify({ ...info, pontos: info.pontos.map((x) => `${x.p}->y${x.y}`) }));
    // 1: o hero (topo); 2..6: a viagem
    await page.evaluate(() => window.rovMotor.lenis.scrollTo(0, { immediate: true, force: true }));
    await page.waitForTimeout(900);
    await page.screenshot({ path: join(dir, '1-hero.png') });
    let i = 2;
    for (const pt of info.pontos) {
      await page.evaluate((y) => window.rovMotor.lenis.scrollTo(y, { immediate: true, force: true }), pt.y);
      await page.waitForTimeout(2200); // deixa o quadro exato chegar e a suavização assentar
      await page.screenshot({ path: join(dir, `${i}-viagem-${String(Math.round(pt.p * 100)).padStart(3, '0')}.png`) });
      i++;
    }
    // chegada em "O problema" (já no loop L2)
    await page.evaluate(() => window.rovMotor.irPara(document.getElementById('problema'), true));
    await page.waitForTimeout(2200);
    await page.screenshot({ path: join(dir, `${i}-problema.png`) });
    await ctx.close();
  }
  // movimento reduzido
  const { ctx, page } = await abrir(browser, PERFIS.desktop, { reduzido: true });
  mkdirSync(join(OUT, 'reduzido'), { recursive: true });
  await page.screenshot({ path: join(OUT, 'reduzido', 'desktop-1440x900-topo.png') });
  await page.evaluate(() => document.getElementById('problema').scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(OUT, 'reduzido', 'desktop-1440x900-problema.png') });
  await ctx.close();
}

async function suavidade(browser) {
  for (const [nome, p] of Object.entries(PERFIS)) {
    const { ctx, page } = await abrir(browser, p, { debug: true });
    if (p.cpu > 1) { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: p.cpu }); }
    const info = await acharPontos(page, [0.3]);
    // baixa o trecho inteiro: interação + espera
    await page.mouse.move(100, 100).catch(() => {});
    await page.evaluate((y) => window.rovMotor.lenis.scrollTo(y, { immediate: true, force: true }), info.yFilmeIni + 5);
    await page.waitForFunction(() => { const t = document.getElementById('rov-debug')?.textContent ?? ''; const m = t.match(/baixado (\d+)\/(\d+)/); return m && Number(m[1]) >= Number(m[2]) * 0.98; }, null, { timeout: 90000 }).catch(() => console.warn('download não completou'));
    const baixado = await page.evaluate(() => document.getElementById('rov-debug')?.textContent.match(/baixado (\d+)\/(\d+)/)?.[0]);
    // janela de 2400 px no meio do filme, passos de PASSO px, ida e volta
    const inicio = info.pontos[0].y;
    const fim = inicio + 2400;
    const r = await page.evaluate(async ({ inicio, fim, passo }) => {
      const m = window.rovMotor;
      const lerQ = () => { const t = document.getElementById('rov-debug')?.textContent ?? ''; return Number(t.match(/entregue (-?\d+)/)?.[1] ?? NaN); };
      const rAF = () => new Promise((res) => requestAnimationFrame(() => res()));
      const ir = (y) => m.lenis.scrollTo(y, { immediate: true, force: true });
      const rodar = async (de, ate, sentido) => {
        const q = [], dt = [];
        let ult = performance.now();
        for (let y = de; sentido > 0 ? y <= ate : y >= ate; y += sentido * passo) {
          ir(y);
          await rAF();
          const agora = performance.now();
          dt.push(agora - ult); ult = agora;
          q.push(lerQ());
        }
        return { q, dt };
      };
      ir(inicio); for (let i = 0; i < 40; i++) await rAF();
      const ida = await rodar(inicio, fim, 1);
      const volta = await rodar(fim, inicio, -1);
      // assenta e anota onde parou
      for (let i = 0; i < 60; i++) await rAF();
      return { ida, volta, finalQ: lerQ() };
    }, { inicio, fim, passo: PASSO });
    const analisa = (seq, sentido) => {
      const q = seq.q.filter((v) => Number.isFinite(v));
      const saltos = [], regressoes = [];
      let parados = 0;
      for (let i = 1; i < q.length; i++) {
        const d = (q[i] - q[i - 1]) * sentido;
        if (d < 0) regressoes.push(d);
        else if (d === 0) parados++;
        saltos.push(Math.abs(q[i] - q[i - 1]));
      }
      const ordenado = [...seq.dt].sort((a, b) => a - b);
      return {
        passos: q.length, quadros: `${q[0]}..${q[q.length - 1]}`, saltoMax: Math.max(...saltos), saltoMedio: +(saltos.reduce((a, b) => a + b, 0) / saltos.length).toFixed(2),
        regressoes: regressoes.length, parados, dtP50: +ordenado[Math.floor(ordenado.length * 0.5)].toFixed(1), dtP95: +ordenado[Math.floor(ordenado.length * 0.95)].toFixed(1), dtMax: +ordenado[ordenado.length - 1].toFixed(1),
        lentos33: seq.dt.filter((v) => v > 33.4).length,
      };
    };
    const res = { baixado, janelaPx: fim - inicio, ida: analisa(r.ida, 1), volta: analisa(r.volta, -1), quadroFinal: r.finalQ };
    relatorio.suavidade[nome] = res;
    console.log(nome, JSON.stringify(res));
    await ctx.close();
  }
}

const browser = await chromium.launch();
try {
  if (SO !== 'suave') await capturas(browser);
  if (SO !== 'capturas') await suavidade(browser);
} finally {
  await browser.close();
}
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'v12-viagem.json'), JSON.stringify(relatorio, null, 2));
