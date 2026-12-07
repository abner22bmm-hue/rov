// v12 fase 3 (e 06/11): percorre o fluxo inteiro (hero → S1 → "O problema" → fechar-branco → branco → L3 → papel → croqui → S5 →
// Reativação → subida do S6 "Voe mais alto" → Soluções) em 1440×900 e 390×844, com screenshots em qa/screenshots/v12-fluxo/, teste de ida e volta e movimento reduzido.
// Uso: BASE_URL=http://127.0.0.1:43120 QA_OUT=qa/screenshots/v12-fluxo node qa/tests/v12-fluxo.mjs   (QA_SO=capturas|volta|reduzido)
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const req = createRequire(import.meta.url);
const { chromium } = req('playwright');
const sharp = req('sharp');

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:43120').replace(/\/$/, '');
const OUT = process.env.QA_OUT || 'qa/screenshots/v12-fluxo';
const SO = process.env.QA_SO || '';
const PERFIS = {
  desktop: { viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
};
const relatorio = { base: BASE, perfis: {}, volta: {}, reduzido: [] };

async function abrir(browser, p, reduzido = false, extra = '') {
  const ctx = await browser.newContext({ ...p, reducedMotion: reduzido ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto(`${BASE}/${extra}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  if (!reduzido) {
    await page.waitForFunction(() => window.rovMotor && window.rovMotor.lenis && document.documentElement.classList.contains('motor-pintou'), null, { timeout: 40000 }).catch(() => {});
  }
  await page.waitForTimeout(2200);
  return { ctx, page, erros };
}

const ajudantes = () => {
  const m = () => window.rovMotor;
  const rAF = () => new Promise((r) => requestAnimationFrame(() => r()));
  window.__f = {
    ir: (y) => m().lenis.scrollTo(y, { immediate: true, force: true }),
    async convergir() {
      for (let i = 0; i < 500; i++) {
        await rAF();
        const a = m().estado(), b = m().estadoExibido();
        if (a.tipo === b.tipo && (a.progresso ?? 0) === (b.progresso ?? 0) && (a.aparecer ?? 0) === (b.aparecer ?? 0) && (a.transicao?.progresso ?? 0) === (b.transicao?.progresso ?? 0) && a.trecho?.id === b.trecho?.id) { i += 1000; }
      }
      await new Promise((r) => setTimeout(r, 250));
    },
    varrer(passo) {
      const max = document.documentElement.scrollHeight - innerHeight;
      const out = [];
      for (let y = 0; y <= max; y += passo) {
        m().lenis.scrollTo(y, { immediate: true, force: true });
        const e = m().estado();
        out.push({ y, tipo: e.tipo, trecho: e.trecho?.id ?? null, prog: e.progresso ?? null, sent: e.transicao?.sentido ?? null, tp: e.transicao?.progresso ?? null, loop: e.loop?.id ?? e.transicao?.loop?.id ?? null, ap: e.aparecer ?? null, secao: e.secao ?? null });
      }
      return { max, out };
    },
    pos: (sel) => { const el = document.querySelector(sel); return el ? el.getBoundingClientRect().top + scrollY : null; },
    tema: () => document.documentElement.dataset.theme,
  };
};

const perto = (lista, f, alvo) => lista.reduce((b, x) => (b === null || Math.abs(f(x) - alvo) < Math.abs(f(b) - alvo) ? x : b), null);

async function capturas(browser, nome, p) {
  const dir = join(OUT, nome);
  mkdirSync(dir, { recursive: true });
  const { ctx, page, erros } = await abrir(browser, p);
  await page.evaluate(ajudantes);
  const { max, out } = await page.evaluate(() => window.__f.varrer(20));
  const filtro = (fn) => out.filter(fn);
  const pontos = [];
  const S1 = filtro((x) => x.tipo === 'viagem' && x.trecho === 'S1' && !x.sent);
  const fech = filtro((x) => x.sent === 'chegada' && x.loop === 'L3');
  const apar = filtro((x) => x.tipo === 'loop' && x.ap !== null);
  const papel = filtro((x) => x.sent === 'saida' && x.trecho === 'S5');
  const S5 = filtro((x) => x.tipo === 'viagem' && x.trecho === 'S5' && !x.sent);
  const S5b = filtro((x) => x.tipo === 'viagem' && x.trecho === 'S5b' && !x.sent);
  const S6 = filtro((x) => x.tipo === 'viagem' && x.trecho === 'S6' && !x.sent);
  const saidaHero = filtro((x) => x.sent === 'saida' && x.trecho === 'S1');
  const add = (rotulo, y, extra = {}) => pontos.push({ rotulo, y: Math.round(y), ...extra });
  add('00a-saida-do-hero-t050', perto(saidaHero, (x) => x.tp, 0.5).y);
  add('00b-S1-logo-apos-a-saida', perto(S1, (x) => x.prog, 0.04).y);
  add('01-meio-da-viagem-S1', perto(S1, (x) => x.prog, 0.5).y);
  const yProb = await page.evaluate(() => window.__f.pos('#problema'));
  add('02-problema-sobre-a-loja', yProb + (p.viewport.height * 0.6), { ancora: '#problema' });
  add('03-fechar-branco-t050', perto(fech, (x) => x.tp, 0.5).y);
  add('04-fechar-branco-t100', fech[fech.length - 1].y);
  const aparecer0 = apar.filter((x) => x.ap === 0);
  add('05-titulo-sobre-o-branco', aparecer0[aparecer0.length - 1].y);
  add('06-meio-do-fade-para-o-L3', perto(apar.filter((x) => x.ap > 0 && x.ap < 1), (x) => x.ap, 0.5).y);
  const yBal = await page.evaluate(() => window.__f.pos('.rovfaz__baloes'));
  add('07-baloes-sobre-o-L3', yBal - p.viewport.height * 0.25);
  const yMod = await page.evaluate(() => window.__f.pos('#modulos'));
  add('08-modulos-sobre-o-L3', yMod + p.viewport.height * 0.1);
  const yMod2 = await page.evaluate(() => { const c = document.querySelector('#modulos .modulos__cards'); return c ? c.getBoundingClientRect().top + scrollY : null; });
  if (yMod2) add('08b-modulos-cards', yMod2 - p.viewport.height * 0.2);
  add('09-papel-t050', perto(papel, (x) => x.tp, 0.5).y);
  const ini = await page.evaluate(() => window.__f.pos('[data-croqui-ini]'));
  const fim = await page.evaluate(() => window.__f.pos('[data-croqui-fim]'));
  add('10-croqui-2-chamadas', ini + (fim - ini) * 0.3);
  add('11-croqui-completo', ini + (fim - ini) * 0.82);
  add('12-S5-meio-papel-rasgando', perto(S5, (x) => x.prog, 0.3).y);
  add('13-S5-fim-do-papel', perto(S5, (x) => x.prog, 0.6).y);
  const yRea = await page.evaluate(() => window.__f.pos('#reativacao'));
  add('14-reativacao-sobre-o-S5', yRea + p.viewport.height * 0.15, { ancora: '#reativacao' });
  add('15-voo-nuvens-S5b', perto(S5b, (x) => x.prog, 0.5).y);
  add('15b-subida-S6-inicio', perto(S6, (x) => x.prog, 0.08).y);
  add('16-subida-S6-meio', perto(S6, (x) => x.prog, 0.55).y);
  add('17-subida-S6-letreiro', perto(S6, (x) => x.prog, 0.92).y);
  const ySol = await page.evaluate(() => window.__f.pos('#solucoes'));
  add('18a-solucoes-topo-alinhado', ySol, { ancora: '#solucoes' });
  add('18-solucoes-sobre-o-quadro-final', ySol + p.viewport.height * 0.1, { ancora: '#solucoes' });
  add('19-solucoes-cards-rolando', ySol + p.viewport.height * 0.6, { ancora: '#solucoes' });
  const ponteL4 = filtro((x) => x.sent === 'chegada' && x.loop === 'L4');
  const saidaL4 = filtro((x) => x.sent === 'saida' && x.loop === 'L4');
  const S7 = filtro((x) => x.tipo === 'viagem' && x.trecho === 'S7' && !x.sent);
  const S8 = filtro((x) => x.tipo === 'viagem' && x.trecho === 'S8' && !x.sent);
  add('20-ponte-L4-t050', perto(ponteL4, (x) => x.tp, 0.5).y);
  const yPq = await page.evaluate(() => window.__f.pos('#por-que'));
  add('21-por-que-sobre-L4', yPq + p.viewport.height * 0.1, { ancora: '#por-que' });
  const yProva = await page.evaluate(() => window.__f.pos('#prova'));
  add('22-prova-sobre-L4', yProva + p.viewport.height * 0.1, { ancora: '#prova' });
  add('23-saida-L4-t050', perto(saidaL4, (x) => x.tp, 0.5).y);
  add('24-S7-mergulho-nuvens', perto(S7, (x) => x.prog, 0.3).y);
  add('25-S7-mergulho-floresta', perto(S7, (x) => x.prog, 0.85).y);
  add('26-S8-pouso-inicio', perto(S8, (x) => x.prog, 0.25).y);
  add('27-S8-pouso-agencia-contato', perto(S8, (x) => x.prog, 0.92).y);
  add('28-rodape', max);
  const info = { max, vh: p.viewport.height, pontos, temas: [], estados: {} };
  for (const pt of pontos) {
    await page.evaluate((y) => window.__f.ir(y), pt.y);
    await page.evaluate(() => window.__f.convergir());
    const tema = await page.evaluate(() => window.__f.tema());
    pt.tema = tema;
    pt.topoSolucoes = await page.evaluate(() => Math.round(document.getElementById('solucoes').getBoundingClientRect().top));
    pt.estado = await page.evaluate(() => { const e = window.rovMotor.estadoExibido(); return { tipo: e.tipo, trecho: e.trecho?.id ?? null, prog: e.progresso != null ? +e.progresso.toFixed(3) : null, sent: e.transicao?.sentido ?? null, loop: e.loop?.id ?? e.transicao?.loop?.id ?? null, secao: e.secao ?? null }; });
    await page.screenshot({ path: join(dir, `${pt.rotulo}.png`) });
  }
  // zonas (altura em vh) e sentinelas
  info.zonas = await page.evaluate(() => [...document.querySelectorAll('[data-zona]')].map((z) => ({ zona: z.dataset.zona, vh: +(z.offsetHeight / innerHeight * 100).toFixed(0) })));
  info.faixas = await page.evaluate(() => ({ fechar: document.querySelector('[data-faixa="fechar"]')?.offsetHeight / innerHeight * 100, como: document.querySelector('#como-funciona')?.offsetHeight / innerHeight * 100 }));
  // Conferências do fluxo (falham o teste): S5 → S5b → S6 contínuos em viagem (sem parar na Reativação),
  // Soluções parada no último quadro do S6 (v14: 720, o bando sobre as nuvens) e tema coerente com o papel e as nuvens claras.
  const por = (r) => pontos.find((x) => x.rotulo === r);
  const falhas = [];
  const exige = (ok, msg) => { if (!ok) falhas.push(msg); };
  exige(por('14-reativacao-sobre-o-S5').estado.tipo === 'viagem' && por('14-reativacao-sobre-o-S5').estado.trecho === 'S5', 'Reativação deve correr sobre o S5 em viagem');
  exige(por('15-voo-nuvens-S5b').estado.tipo === 'viagem' && por('15-voo-nuvens-S5b').estado.trecho === 'S5b', 'voo nas nuvens deveria ser viagem do S5b');
  exige(por('18-solucoes-sobre-o-quadro-final').estado.tipo === 'parado' && por('18-solucoes-sobre-o-quadro-final').estado.trecho === 'S6', 'Soluções deveria estar parada no último quadro do S6');
  // Contrato do Solucoes: com o último quadro parado, o topo da seção #solucoes está no topo da tela.
  exige(por('18a-solucoes-topo-alinhado').estado.tipo === 'parado' && por('18a-solucoes-topo-alinhado').estado.trecho === 'S6', 'em #solucoes alinhada ao topo o quadro 720 deveria estar parado');
  exige(Math.abs(por('18a-solucoes-topo-alinhado').topoSolucoes) <= 1, `topo de #solucoes a ${por('18a-solucoes-topo-alinhado').topoSolucoes}px do topo da tela (esperado 0)`);
  for (const r of ['15b-subida-S6-inicio', '16-subida-S6-meio', '17-subida-S6-letreiro']) exige(por(r).estado.tipo === 'viagem' && por(r).estado.trecho === 'S6', `${r} deveria ser viagem do S6`);
  // v14: o S6 novo (voo com o bando) mantém o céu claro do S5b no topo: texto escuro (6,9:1) e não branco (2,25:1) até Soluções.
  for (const r of ['14-reativacao-sobre-o-S5', '15-voo-nuvens-S5b', '15b-subida-S6-inicio', '16-subida-S6-meio', '17-subida-S6-letreiro', '18a-solucoes-topo-alinhado', '18-solucoes-sobre-o-quadro-final', '19-solucoes-cards-rolando']) exige(por(r).tema === 'dark-on-light', `${r}: tema ${por(r).tema} (esperado dark-on-light sobre o céu e as nuvens claras)`);
  // v15: L4 (#por-que + #prova), S7 (mergulho: #pra-quem + #perguntas), S8 (pouso: #contato) e rodapé.
  for (const r of ['21-por-que-sobre-L4', '22-prova-sobre-L4']) {
    exige(por(r).estado.tipo === 'loop' && por(r).estado.loop === 'L4', `${r} deveria tocar o loop L4`);
    exige(por(r).tema === 'light-on-dark', `${r}: tema ${por(r).tema} (esperado light-on-dark sobre L4)`);
  }
  for (const r of ['24-S7-mergulho-nuvens', '25-S7-mergulho-floresta']) {
    exige(por(r).estado.tipo === 'viagem' && por(r).estado.trecho === 'S7', `${r} deveria ser viagem do S7`);
    exige(por(r).tema === 'dark-on-light', `${r}: tema ${por(r).tema} (esperado dark-on-light sob as nuvens do mergulho)`);
  }
  for (const r of ['26-S8-pouso-inicio', '27-S8-pouso-agencia-contato']) {
    exige(por(r).estado.tipo === 'viagem' && por(r).estado.trecho === 'S8', `${r} deveria ser viagem do S8`);
    exige(por(r).tema === 'light-on-dark', `${r}: tema ${por(r).tema} (esperado light-on-dark sobre a floresta/clareira do pouso)`);
  }
  exige(por('28-rodape').estado.tipo === 'loop' && por('28-rodape').estado.loop === 'LF' && por('28-rodape').tema === 'light-on-dark', 'rodapé deveria estar em LF light-on-dark');
  exige(por('00b-S1-logo-apos-a-saida').estado.trecho === 'S1' && por('00b-S1-logo-apos-a-saida').estado.tipo === 'viagem', 'logo após a saída do hero deveria estar no S1');
  info.falhas = falhas;
  if (falhas.length) process.exitCode = 1;
  info.erros = erros;
  relatorio.perfis[nome] = info;
  console.log(nome, JSON.stringify(info.pontos.map((x) => `${x.rotulo}@${x.y}:${x.tema}`)), JSON.stringify(info.zonas), JSON.stringify(info.faixas), erros);
  await ctx.close();
}

async function volta(browser, nome, p) {
  const { ctx, page } = await abrir(browser, p);
  await page.evaluate(ajudantes);
  const { out } = await page.evaluate(() => window.__f.varrer(20));
  const f = (fn) => out.filter(fn);
  // Em ordem crescente de rolagem: a volta repassa os pontos do último para o primeiro, sempre subindo.
  const alvos = {
    'problema': out.find((x) => x.tipo === 'parado' && x.trecho === 'S1').y + 400,
    'fechar-0.5': perto(f((x) => x.sent === 'chegada' && x.loop === 'L3'), (x) => x.tp, 0.5).y,
    'aparecer-0.5': perto(f((x) => x.tipo === 'loop' && x.ap > 0 && x.ap < 1), (x) => x.ap, 0.5).y,
    'papel-0.5': perto(f((x) => x.sent === 'saida' && x.trecho === 'S5'), (x) => x.tp, 0.5).y,
    'S5-0.4': perto(f((x) => x.tipo === 'viagem' && x.trecho === 'S5' && !x.sent), (x) => x.prog, 0.4).y,
    'S5b-0.5': perto(f((x) => x.tipo === 'viagem' && x.trecho === 'S5b' && !x.sent), (x) => x.prog, 0.5).y,
    'S6-0.5': perto(f((x) => x.tipo === 'viagem' && x.trecho === 'S6' && !x.sent), (x) => x.prog, 0.5).y,
    'ponte-L4-0.5': perto(f((x) => x.sent === 'chegada' && x.loop === 'L4'), (x) => x.tp, 0.5).y,
    'saida-L4-0.5': perto(f((x) => x.sent === 'saida' && x.loop === 'L4'), (x) => x.tp, 0.5).y,
    'S7-0.5': perto(f((x) => x.tipo === 'viagem' && x.trecho === 'S7' && !x.sent), (x) => x.prog, 0.5).y,
    'S8-0.5': perto(f((x) => x.tipo === 'viagem' && x.trecho === 'S8' && !x.sent), (x) => x.prog, 0.5).y,
  };
  const foto = async () => {
    const { data } = await sharp(await page.screenshot()).resize(160, 100, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    return data;
  };
  const dif = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return +(s / a.length).toFixed(3); };
  const ir = async (y) => { await page.evaluate((y) => window.__f.ir(y), y); await page.evaluate(() => window.__f.convergir()); };
  const A = {};
  for (const [k, y] of Object.entries(alvos)) { await ir(y); A[k] = await foto(); }
  // desce até o contato, volta ao topo do hero e depois repassa os mesmos pontos subindo
  const yFim = await page.evaluate(() => window.__f.pos('#contato'));
  await ir(yFim + 200);
  const res = {};
  for (const [k, y] of Object.entries(alvos).reverse()) {
    for (let yy = (await page.evaluate(() => scrollY)); yy > y; yy -= 400) await page.evaluate((v) => window.__f.ir(v), Math.max(yy, y));
    await ir(y);
    res[k] = dif(A[k], await foto());
  }
  await ir(0);
  const topo = await page.evaluate(() => ({ tipo: window.rovMotor.estado().tipo, loop: window.rovMotor.estado().loop?.id }));
  relatorio.volta[nome] = { diferencas: res, topo };
  console.log(nome, 'volta', JSON.stringify(res), JSON.stringify(topo));
  await ctx.close();
}

async function reduzido(browser) {
  const dir = join(OUT, 'reduzido');
  mkdirSync(dir, { recursive: true });
  for (const [nome, p] of Object.entries(PERFIS)) {
    const { ctx, page, erros } = await abrir(browser, p, true);
    for (const id of ['problema', 'a-rov', 'modulos', 'como-funciona', 'reativacao', 'solucoes', 'por-que', 'prova', 'pra-quem', 'perguntas', 'contato']) {
      await page.evaluate((id) => document.getElementById(id).scrollIntoView({ block: 'start', behavior: 'instant' }), id);
      await page.waitForTimeout(700);
      await page.screenshot({ path: join(dir, `${nome}-${id}.png`) });
      relatorio.reduzido.push({ nome, id, tema: await page.evaluate(() => document.documentElement.dataset.theme ?? null) });
    }
    const sem = await page.evaluate(() => ({ motor: document.documentElement.classList.contains('motor-ativo'), h: document.documentElement.scrollHeight }));
    console.log(nome, 'reduzido', JSON.stringify(sem), erros);
    await ctx.close();
  }
}

const browser = await chromium.launch();
try {
  if (!SO || SO === 'capturas') for (const [n, p] of Object.entries(PERFIS)) await capturas(browser, n, p);
  if (!SO || SO === 'volta') for (const [n, p] of Object.entries(PERFIS)) await volta(browser, n, p);
  if (!SO || SO === 'reduzido') await reduzido(browser);
} finally {
  await browser.close();
}
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'v12-fluxo.json'), JSON.stringify(relatorio, null, 2));
