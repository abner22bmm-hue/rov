// Capturas e testes da transição loop <-> filme (v11, tarefa 1c). Funciona contra QUALQUER build:
// as faixas de transição são descobertas pelo motor (rovMotor.estado()), nunca assumidas.
//
// Uso: BASE_URL=http://127.0.0.1:43xx QA_OUT=qa/screenshots/v11-fase-1/transicao node qa/tests/capturas-transicao.mjs
// Variáveis: BASE_URL, QA_OUT, QA_PASSO (px por passo nas varreduras, padrão 6),
//            QA_REDE_LENTA (padrão 1; "0" pula o teste 4), QA_SO (nome de faixa para rodar só uma).
// Saída: PNGs do CANVAS do filme em $QA_OUT/{desktop,mobile}/<faixa>-<t>.png e $QA_OUT/capturas-transicao.json.
// Abre a página SEM ?debug=1 (o painel de depuração muda a cada quadro e poluiria o diff).
//
// Escolhas de interpretação do plano (onde ele era ambíguo):
//  - "difere X %" = fração de pixels em que algum canal muda mais de LIMIAR_CANAL (16/255). Também sai a diferença média.
//  - "luminância" = luminância relativa linear (WCAG, Rec.709 sobre sRGB linearizado), 0..1; p95 por histograma.
//  - t=0 e t=1 de cada faixa = primeiro e último scrollY (inteiro) em que o motor ainda devolve `transicao`; o t
//    realmente atingido de cada captura vai no JSON (`tReal`), pois o scroll é inteiro e o t = 1 exato já é o estado seguinte.
//  - Nome da faixa = <id do 1º trecho da zona>-<sentido> (ex.: S1-saida, S2-chegada); `loop` vai nos metadados.
//  - Teste 3 (reversível), por faixa e t em {0,3; 0,7}: A = salto direto; B = ida até t+0,25 e volta em QA_PASSO px;
//    C = vindo de DEPOIS da faixa (fim da faixa + 300 px) e rolando para cima até t
//    (cobre a "chegada entrando de baixo para cima", a partir da seção seguinte). Critério: A~B e A~C com diff < 0,5 %.
//  - Teste 4 só roda nas faixas de saída (o destino é o 1º trecho do filme; o bloqueio é de /frames/<tam>/<trecho>/*).

import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const req = createRequire(import.meta.url);
const { chromium } = req('playwright');
const sharp = req('sharp');

const BASE = (process.env.BASE_URL || 'http://localhost:4100').replace(/\/$/, '');
const OUT = process.env.QA_OUT || 'qa/screenshots/v11-fase-1/transicao';
const PASSO = Number(process.env.QA_PASSO || 6);
const REDE_LENTA = process.env.QA_REDE_LENTA !== '0';
const SO = process.env.QA_SO || '';

const LIMIAR_CANAL = 16;
const T_BASE = [0, 0.05, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95, 1];
const T_EXTRA = [0.42, 0.62]; // limites da janela do preto, usados pelo teste 1
const T_DESKTOP = [...new Set([...T_BASE, ...T_EXTRA])].sort((a, b) => a - b);
const T_MOBILE = [0.15, 0.5, 0.85];

const PERFIS = {
  desktop: { viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
};

const rotuloT = (t) => t.toFixed(2);

// ---------- código que roda dentro da página ----------
function instalarAjudantes() {
  const motor = () => window.rovMotor;
  const rAF = () => new Promise((r) => requestAnimationFrame(() => r()));
  const ir = (y) => motor().lenis.scrollTo(y, { immediate: true, force: true });
  const tr = (e) => (e && e.tipo === 'viagem' && e.transicao ? e.transicao : null);
  window.__qa = {
    max: () => document.documentElement.scrollHeight - innerHeight,
    ir,
    /** Varre o documento e devolve as faixas (trechos contíguos de scrollY com `transicao`). */
    descobrir(passo) {
      const max = document.documentElement.scrollHeight - innerHeight;
      const faixas = [];
      let atual = null;
      const fecha = () => { if (atual) { faixas.push(atual); atual = null; } };
      for (let y = 0; y <= max; y += passo) {
        ir(y);
        const e = motor().estado();
        const t = tr(e);
        if (!t) { fecha(); continue; }
        const nome = `${e.zona.trechos[0].id}-${t.sentido}`;
        if (!atual || atual.nome !== nome) {
          fecha();
          atual = { nome, sentido: t.sentido, loop: t.loop.id, zona: e.zona.trechos.map((c) => c.id), yIni: y, yFim: y };
        }
        atual.yFim = y;
      }
      fecha();
      // Refina as bordas: primeiro e último y inteiro com transicao daquela faixa.
      const nomeEm = (y) => { ir(y); const e = motor().estado(); const t = tr(e); return t ? `${e.zona.trechos[0].id}-${t.sentido}` : null; };
      for (const f of faixas) {
        let lo = Math.max(0, f.yIni - passo), hi = f.yIni; // lo fora (ou 0), hi dentro
        if (nomeEm(lo) === f.nome) lo = hi; else while (hi - lo > 1) { const m = (lo + hi) >> 1; if (nomeEm(m) === f.nome) hi = m; else lo = m; }
        f.yIni = hi;
        lo = f.yFim; hi = Math.min(max, f.yFim + passo);
        if (nomeEm(hi) === f.nome) lo = hi; else while (hi - lo > 1) { const m = (lo + hi) >> 1; if (nomeEm(m) === f.nome) lo = m; else hi = m; }
        f.yFim = lo;
      }
      return faixas;
    },
    progressoEm(y) { ir(y); const t = tr(motor().estado()); return t ? t.progresso : null; },
    /** Menor y inteiro da faixa com progresso >= t (ou o vizinho mais próximo de t). */
    yDoT(f, t) {
      const p = (y) => { ir(y); const x = tr(motor().estado()); return x ? x.progresso : (y < f.yIni ? -1 : 2); };
      let lo = f.yIni, hi = f.yFim;
      if (p(lo) >= t) return { y: lo, t: p(lo) };
      if (p(hi) < t) return { y: hi, t: p(hi) };
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p(m) >= t) hi = m; else lo = m; }
      const pl = p(lo), ph = p(hi);
      return Math.abs(pl - t) <= Math.abs(ph - t) ? { y: lo, t: pl } : { y: hi, t: ph };
    },
    /** Espera o scroll amortecido alcançar o alvo: progresso exibido === progresso real por dois rAF seguidos. */
    async convergir(limiteMs = 5000) {
      const chave = (e) => { const t = tr(e); return t ? `v:${t.sentido}:${t.progresso}` : e.tipo; };
      const ini = performance.now();
      let iguais = 0;
      while (performance.now() - ini < limiteMs) {
        await rAF();
        if (chave(motor().estado()) === chave(motor().estadoExibido())) { if (++iguais >= 2) { await rAF(); return { ok: true, ms: Math.round(performance.now() - ini) }; } }
        else iguais = 0;
      }
      return { ok: false, ms: Math.round(performance.now() - ini) };
    },
    foto: () => document.querySelector('[data-motor-canvas]').toDataURL('image/png'),
    estadoAgora() {
      const e = motor().estado(), x = motor().estadoExibido();
      return { alvo: tr(e)?.progresso ?? null, exibido: tr(x)?.progresso ?? null, tipo: e.tipo };
    },
    /** Anda de yA a yB em passos de `passo` px, um por rAF. */
    async andar(yA, yB, passo) {
      const dir = yB >= yA ? 1 : -1;
      for (let y = yA; dir > 0 ? y < yB : y > yB; y += dir * passo) { ir(y); await rAF(); }
      ir(yB); await rAF();
    },
    /** Percorre a faixa medindo quadro do filme, vídeos de loop e classe .ativo (regras do teste 2). */
    async percorrerRegras(f, passo, trechoId) {
      const quadrosNaFaixa = new Set();
      // usa o estado EXIBIDO (amortecido): é ele que comanda o filme e os vídeos; o alvo chega alguns quadros antes
      const dentro = () => !!tr(motor().estadoExibido());
      const ouvir = (ev) => { if (ev.detail.trecho === trechoId && dentro()) quadrosNaFaixa.add(ev.detail.quadro); };
      window.addEventListener('rov:quadro', ouvir);
      const video = document.querySelector(`video[data-loop="${f.loop}"]`);
      const tempos = [], pausado = [], ativo = [];
      let amostras = 0;
      const y0 = Math.max(0, f.yIni - 200);
      ir(y0); await rAF(); await rAF();
      for (let y = y0; y <= f.yFim; y += passo) {
        ir(y); await rAF();
        if (!dentro()) continue;
        amostras++;
        if (video) { tempos.push(video.currentTime); pausado.push(video.paused); ativo.push(video.classList.contains('ativo')); }
      }
      window.removeEventListener('rov:quadro', ouvir);
      return {
        amostras,
        videoExiste: !!video,
        videoReadyState: video ? video.readyState : -1,
        quadrosNaFaixa: [...quadrosNaFaixa].sort((a, b) => a - b),
        tempoMin: tempos.length ? Math.min(...tempos) : null,
        tempoMax: tempos.length ? Math.max(...tempos) : null,
        // a partir da 2ª amostra: o pause() acontece no mesmo quadro em que a faixa começa
        todosPausados: pausado.slice(1).every(Boolean),
        algumAtivo: ativo.some(Boolean),
        tempoMaxDepoisDoPrimeiro: tempos.length > 1 ? Math.max(...tempos.slice(1)) : null,
        tempoMinDepoisDoPrimeiro: tempos.length > 1 ? Math.min(...tempos.slice(1)) : null,
      };
    },
    videoDepois(loop) {
      const v = document.querySelector(`video[data-loop="${loop}"]`);
      return v ? { ativo: v.classList.contains('ativo'), paused: v.paused, currentTime: v.currentTime, readyState: v.readyState } : null;
    },
    videoAgora(loop) {
      const v = document.querySelector(`video[data-loop="${loop}"]`);
      return v ? { ativo: v.classList.contains('ativo'), paused: v.paused, currentTime: v.currentTime } : null;
    },
    /** Três capturas do canvas separadas por ~150 ms (teste 4). */
    async trioDeFotos() {
      const fotos = [];
      for (let i = 0; i < 3; i++) {
        fotos.push({ ms: Math.round(performance.now()), png: document.querySelector('[data-motor-canvas]').toDataURL('image/png') });
        await new Promise((r) => setTimeout(r, 150));
      }
      return fotos;
    },
  };
}

// ---------- imagens ----------
async function decodificar(dataUrl) {
  const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { buf, data, w: info.width, h: info.height };
}

function diff(a, b) {
  if (a.w !== b.w || a.h !== b.h) return { pct: 100, media: 255, erro: 'tamanhos diferentes' };
  const n = a.w * a.h;
  let mudou = 0, soma = 0;
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const dr = Math.abs(a.data[o] - b.data[o]), dg = Math.abs(a.data[o + 1] - b.data[o + 1]), db = Math.abs(a.data[o + 2] - b.data[o + 2]);
    if (Math.max(dr, dg, db) > LIMIAR_CANAL) mudou++;
    soma += (dr + dg + db) / 3;
  }
  return { pct: +((100 * mudou) / n).toFixed(3), media: +(soma / n).toFixed(3) };
}

const lin = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
function luminancia(img) {
  const n = img.w * img.h, BINS = 4096, hist = new Uint32Array(BINS);
  let soma = 0;
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const L = 0.2126 * lin[img.data[o]] + 0.7152 * lin[img.data[o + 1]] + 0.0722 * lin[img.data[o + 2]];
    soma += L;
    hist[Math.min(BINS - 1, Math.floor(L * BINS))]++;
  }
  let acum = 0, p95 = 1;
  for (let b = 0; b < BINS; b++) { acum += hist[b]; if (acum >= 0.95 * n) { p95 = (b + 1) / BINS; break; } }
  return { p95: +p95.toFixed(4), media: +(soma / n).toFixed(4) };
}

// ---------- execução ----------
const resultado = { baseURL: BASE, date: new Date().toISOString(), passo: PASSO, limiarCanal: LIMIAR_CANAL, perfis: {}, testes: [] };
const testes = resultado.testes;
async function teste(titulo, fn) {
  const ini = Date.now();
  try {
    const r = await fn();
    testes.push({ titulo, ok: r.ok !== false, inconclusivo: !!r.inconclusivo, ms: Date.now() - ini, evidencia: r.evidencia });
    console.log(`${r.ok === false ? 'REPROVOU' : r.inconclusivo ? 'INCONCLUSIVO' : 'OK'}: ${titulo}`);
  } catch (e) {
    testes.push({ titulo, ok: false, ms: Date.now() - ini, erro: String(e && e.message || e) });
    console.error(`ERRO: ${titulo}: ${e && e.message || e}`);
  }
}

async function abrir(browser, perfil, ctxExtra) {
  const ctx = await browser.newContext({ ...PERFIS[perfil], reducedMotion: 'no-preference' });
  if (ctxExtra) await ctxExtra(ctx);
  const page = await ctx.newPage();
  const errosPagina = [];
  page.on('pageerror', (e) => errosPagina.push(String(e)));
  await page.goto(`${BASE}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.classList.contains('motor-pintou') && window.rovMotor, null, { timeout: 25000 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  const temMotor = await page.evaluate(() => !!window.rovMotor);
  if (!temMotor) throw new Error('window.rovMotor ausente (motor não iniciou)');
  await page.evaluate(instalarAjudantes);
  return { ctx, page, errosPagina };
}

async function fotografar(page) {
  const conv = await page.evaluate(() => window.__qa.convergir());
  await page.waitForTimeout(120);
  const url = await page.evaluate(() => window.__qa.foto());
  return { img: await decodificar(url), conv };
}

const browser = await chromium.launch();
try {
  await mkdir(OUT, { recursive: true });
  const fotos = {}; // fotos[faixa][t] = img (só desktop, p/ testes)
  let faixasDesktop = [];

  for (const perfil of ['desktop', 'mobile']) {
    const { ctx, page, errosPagina } = await abrir(browser, perfil);
    const pasta = join(OUT, perfil);
    await mkdir(pasta, { recursive: true });
    let faixas = await page.evaluate((p) => window.__qa.descobrir(p), 24);
    if (SO) faixas = faixas.filter((f) => f.nome === SO);
    console.log(`[${perfil}] faixas: ${faixas.map((f) => `${f.nome}(${f.yIni}-${f.yFim})`).join(', ') || 'NENHUMA'}`);
    const lista = perfil === 'desktop' ? T_DESKTOP : T_MOBILE;
    const resPerfil = { viewport: PERFIS[perfil].viewport, faixas: [] };
    for (const f of faixas) {
      const rf = { ...f, capturas: [] };
      fotos[perfil + f.nome] = {};
      for (const t of lista) {
        const alvo = await page.evaluate(([f, t]) => window.__qa.yDoT(f, t), [f, t]);
        await page.evaluate((y) => window.__qa.ir(y), alvo.y);
        const { img, conv } = await fotografar(page);
        const arq = join(pasta, `${f.nome}-${rotuloT(t)}.png`);
        await writeFile(arq, img.buf);
        fotos[perfil + f.nome][rotuloT(t)] = img;
        rf.capturas.push({ t, tReal: +alvo.t.toFixed(4), y: alvo.y, arquivo: arq, convergiu: conv.ok, luminancia: luminancia(img) });
      }
      resPerfil.faixas.push(rf);
    }
    resPerfil.errosPagina = errosPagina;
    resultado.perfis[perfil] = resPerfil;
    if (perfil === 'desktop') faixasDesktop = faixas;
    await ctx.close();
  }

  // ---- Testes 1 a 4 (desktop) ----
  const { ctx, page } = await abrir(browser, 'desktop');

  // (1) estado nos extremos e preto no meio
  for (const f of faixasDesktop) {
    const F = fotos['desktop' + f.nome];
    await teste(`(1) ${f.nome}: extremos coincidem e janela do preto é preta`, async () => {
      const d0 = diff(F['0.05'], F['0.00']);
      const d1 = diff(F['0.95'], F['1.00']);
      const lum = Object.fromEntries(['0.42', '0.45', '0.55', '0.62'].map((k) => [k, luminancia(F[k]).p95]));
      const preto = Object.values(lum).every((v) => v < 0.02);
      return { ok: d0.pct < 1 && d1.pct < 1 && preto, evidencia: { 'diff t0,05 vs t0 (%)': d0.pct, 'diff t0,95 vs t1 (%)': d1.pct, 'p95 luminancia 0,42..0,62': lum, difMedia: [d0.media, d1.media] } };
    });
  }

  // (2) regras: filme parado, loop congelado, chegada com loop em 0 e sem .ativo
  for (const f of faixasDesktop) {
    await teste(`(2) ${f.nome}: regras do loop e do filme (passo ${PASSO}px)`, async () => {
      const trecho = f.sentido === 'saida' ? f.zona[0] : f.zona[f.zona.length - 1];
      const m = await page.evaluate(([f, p, t]) => window.__qa.percorrerRegras(f, p, t), [f, PASSO, trecho]);
      const decodifica = m.videoExiste && m.videoReadyState >= 2;
      if (f.sentido === 'saida') {
        const quadroOk = m.quadrosNaFaixa.every((q) => q === 0);
        const congelado = m.tempoMaxDepoisDoPrimeiro === null || m.tempoMaxDepoisDoPrimeiro - m.tempoMinDepoisDoPrimeiro < 0.001;
        const ok = quadroOk && m.todosPausados && congelado && m.amostras > 0;
        return { ok, inconclusivo: ok && !decodifica, evidencia: { ...m, nota: decodifica ? undefined : 'vídeo do loop não decodificou neste navegador: parte do critério não é verificável' } };
      }
      // chegada: loop em 0 e sem .ativo durante a faixa; depois da faixa .ativo (se o vídeo decodifica)
      const y = Math.min(await page.evaluate(() => window.__qa.max()), f.yFim + 60);
      await page.evaluate((y) => window.__qa.ir(y), y);
      await page.waitForTimeout(1500);
      const depois = await page.evaluate((l) => window.__qa.videoDepois(l), f.loop);
      const zerado = m.tempoMax === null || m.tempoMax === 0;
      const ok = zerado && !m.algumAtivo && m.amostras > 0 && (!decodifica || (depois && depois.ativo));
      return { ok, inconclusivo: ok && !decodifica, evidencia: { ...m, depoisDaFaixa: depois, nota: decodifica ? undefined : 'vídeo do loop não decodificou neste navegador: parte do critério não é verificável' } };
    });
  }

  // (3) reversibilidade
  for (const f of faixasDesktop) {
    await teste(`(3) ${f.nome}: ida e volta em ${PASSO}px e entrada pelo lado oposto geram o mesmo canvas`, async () => {
      const ev = [];
      let ok = true;
      for (const t of [0.3, 0.7]) {
        const alvo = await page.evaluate(([f, t]) => window.__qa.yDoT(f, t), [f, t]);
        const yMais = (await page.evaluate(([f, t]) => window.__qa.yDoT(f, t), [f, Math.min(1, t + 0.25)])).y;
        const yDepois = Math.min(await page.evaluate(() => window.__qa.max()), f.yFim + 300);
        // A: salto direto (a partir do topo)
        await page.evaluate(() => window.__qa.ir(0)); await page.waitForTimeout(300);
        await page.evaluate((y) => window.__qa.ir(y), alvo.y);
        const A = (await fotografar(page)).img;
        // B: vai até t+0,25 e volta
        await page.evaluate(([a, b, p]) => window.__qa.andar(a, b, p), [alvo.y, yMais, PASSO]);
        await page.evaluate(([a, b, p]) => window.__qa.andar(a, b, p), [yMais, alvo.y, PASSO]);
        const B = (await fotografar(page)).img;
        // C: vem de depois da faixa, rolando para cima até t
        await page.evaluate((y) => window.__qa.ir(y), yDepois); await page.waitForTimeout(500);
        await page.evaluate(([a, b, p]) => window.__qa.andar(a, b, p), [yDepois, alvo.y, PASSO]);
        const C = (await fotografar(page)).img;
        const dB = diff(A, B), dC = diff(A, C);
        ev.push({ t, y: alvo.y, 'A~B (%)': dB.pct, 'A~C (%)': dC.pct });
        if (dB.pct >= 0.5 || dC.pct >= 0.5) ok = false;
      }
      return { ok, evidencia: ev };
    });
  }
  await ctx.close();

  // (4) rede lenta: bloqueia os quadros do destino (1º trecho do filme) das faixas de saída
  if (REDE_LENTA) {
    for (const f of faixasDesktop.filter((x) => x.sentido === 'saida')) {
      const trecho = f.zona[0];
      let liberar;
      const portao = new Promise((r) => { liberar = r; });
      const { ctx: c4, page: p4 } = await abrir(browser, 'desktop', async (c) => {
        await c.route(new RegExp(`/frames/[^/]+/${trecho}/`), async (route) => { await portao; await route.continue().catch(() => {}); });
      });
      await teste(`(4) ${f.nome}: rede lenta (${trecho} bloqueado) segura o preto e o destino nasce sem salto`, async () => {
        const seguro = async (t) => {
          const alvo = await p4.evaluate(([f, t]) => window.__qa.yDoT(f, t), [f, t]);
          await p4.evaluate((y) => window.__qa.ir(y), alvo.y);
          const { img } = await fotografar(p4);
          return { img, lum: luminancia(img).p95, tReal: +alvo.t.toFixed(3), video: await p4.evaluate((l) => window.__qa.videoAgora(l), f.loop) };
        };
        const a50 = await seguro(0.5);
        const a80 = await seguro(0.8);
        const pretoSegura = a50.lum < 0.02 && a80.lum < 0.02;
        const semLoop = !(a80.video && a80.video.ativo);
        // libera e fotografa 3 vezes em ~300 ms; compara com a captura final
        liberar();
        const trio = await p4.evaluate(() => window.__qa.trioDeFotos());
        await p4.waitForTimeout(2000);
        const final = (await fotografar(p4)).img;
        const trioImgs = [];
        for (const x of trio) trioImgs.push(await decodificar(x.png));
        const ds = trioImgs.map((im) => diff(im, final).pct);
        const monotonico = ds.every((v, i) => i === 0 || v <= ds[i - 1] + 0.5);
        const degrau = Math.max(...trioImgs.slice(1).map((im, i) => diff(im, trioImgs[i]).pct));
        return {
          ok: pretoSegura && semLoop && monotonico,
          evidencia: { 'p95 luminancia t0,5 / t0,8 (bloqueado)': [a50.lum, a80.lum], tReal: [a50.tReal, a80.tReal], loopAtivoBloqueado: a80.video, 'diff vs final (%) nas 3 capturas': ds, 'maior degrau entre capturas (%)': degrau, intervaloMs: trio.map((x) => x.ms - trio[0].ms) },
        };
      });
      await c4.close();
    }
  }

} finally {
  await browser.close();
}

resultado.resumo = {
  faixas: Object.fromEntries(Object.entries(resultado.perfis).map(([k, v]) => [k, v.faixas.map((f) => f.nome)])),
  total: testes.length,
  ok: testes.filter((t) => t.ok && !t.inconclusivo).length,
  inconclusivos: testes.filter((t) => t.ok && t.inconclusivo).length,
  reprovados: testes.filter((t) => !t.ok).map((t) => t.titulo),
};
await mkdir(OUT, { recursive: true });
await writeFile(join(OUT, 'capturas-transicao.json'), JSON.stringify(resultado, null, 2));
console.log(`capturas-transicao: ${resultado.resumo.ok}/${resultado.resumo.total} ok, ${resultado.resumo.inconclusivos} inconclusivos, ${resultado.resumo.reprovados.length} reprovados -> ${join(OUT, 'capturas-transicao.json')}`);
if (resultado.resumo.reprovados.length) process.exitCode = 1;
