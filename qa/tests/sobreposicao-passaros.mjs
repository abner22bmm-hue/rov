// v18 (fase 1): mede a sobreposição entre o conteúdo HTML (textos, caixas, botões) e os pássaros do filme de fundo,
// do topo de #solucoes ao topo de #contato (S6 parado → S7 → S8 → S9).
//
// Como mede: em cada passo de rolagem (~2,5 % da altura da tela) lê do motor (`window.rovMotor.estadoExibido()`) o trecho e o
// quadro realmente exibido, carrega a máscara desse quadro (qa/analise-v18/mascaras/…, gerada por scripts/mascara-passaros.py),
// projeta a máscara para a TELA com a mesma conta de "cover" + `focus` do pintor e conta, por elemento visível, os pixels da
// caixa dele que caem sobre o pássaro em destaque e sobre os demais pássaros.
// Máscaras: "margem" = pássaro dilatado (12 px de quadro no desktop, 6 no celular ≈ 12 px de tela); "nucleo" = pássaro sem folga.
//
// v18 (agente 1): telas novas 1280×720 e 1920×1080; no modo "janela de baixo" (celular/retrato, `html[data-livre="janela"]`) cada
// elemento dentro de um `[data-coluna-livre]` conta só pela parte ABAIXO da linha de corte `--corte-vp` do contêiner (acima dela a máscara
// o deixa transparente) e a opacidade efetiva leva em conta o degradê de 48 px; elementos com opacidade efetiva < 0,05 não contam.
//
// Uso:  BASE_URL=http://127.0.0.1:4329 node qa/tests/sobreposicao-passaros.mjs
// Opções (variáveis de ambiente):
//   PERFIS=desktop,d1280,d1920,m390,m360   telas (1440×900, 1280×720, 1920×1080, 390×844, 360×780)
//   PASSO=0.025                passo da rolagem em frações da altura da tela
//   CRITERIO=margem|nucleo     o que falha o teste (padrão margem: destaque + folga); OUTROS=1 também falha com os demais pássaros
//   SAIDA=qa/analise-v18       onde ficam sobreposicao-atual.json, linha-do-tempo.json e as capturas
//   MASCARAS=qa/analise-v18/mascaras   onde estão as máscaras (padrão; independe de SAIDA, para os agentes não se atropelarem)
//   SECOES=solucoes,por-que    (opcional) só estas seções contam para o código de saída e para o resumo
//   CAPTURAS=0                 não gera as capturas anotadas dos 12 piores casos
//   MAX_PASSOS=N               (depuração) só os N primeiros passos
// Saída: sobreposicao-atual.json, linha-do-tempo.json, capturas-sobreposicao/*.png. Código de saída 1 se houver sobreposição com o destaque.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const req = createRequire(import.meta.url);
const { chromium } = req('playwright');
const sharp = req('sharp');

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:4329').replace(/\/$/, '');
const SAIDA = resolve(process.env.SAIDA || 'qa/analise-v18');
const DIR_MASCARAS_BASE = resolve(process.env.MASCARAS || 'qa/analise-v18/mascaras');
const SO_SECOES = (process.env.SECOES || '').split(',').map((x) => x.trim()).filter(Boolean);
/** Largura do degradê da máscara do modo B (px): `--livre-faixa` em src/styles/coluna-livre.css. */
const FAIXA_MASCARA = 48;
const PASSO = Number(process.env.PASSO || 0.025);
const CRITERIO = process.env.CRITERIO === 'nucleo' ? 'nucleo' : 'margem';
const FALHA_OUTROS = process.env.OUTROS === '1';
const CAPTURAS = process.env.CAPTURAS !== '0';
const MAX_PASSOS = Number(process.env.MAX_PASSOS || 0);
const PERFIS = {
  desktop: { nome: 'desktop-1440x900', viewport: { width: 1440, height: 900 }, mobile: false, tela: 'desktop' },
  d1280: { nome: 'desktop-1280x720', viewport: { width: 1280, height: 720 }, mobile: false, tela: 'desktop' },
  d1920: { nome: 'desktop-1920x1080', viewport: { width: 1920, height: 1080 }, mobile: false, tela: 'desktop' },
  m390: { nome: 'mobile-390x844', viewport: { width: 390, height: 844 }, mobile: true, tela: 'mobile' },
  m360: { nome: 'mobile-360x780', viewport: { width: 360, height: 780 }, mobile: true, tela: 'mobile' },
};
const perfis = (process.env.PERFIS || 'desktop,d1280,d1920,m390,m360').split(',').map((p) => PERFIS[p.trim()]).filter(Boolean);
const SECOES = ['solucoes', 'por-que', 'prova', 'pra-quem', 'perguntas', 'contato'];
const DIR_MASCARAS = DIR_MASCARAS_BASE;

if (!existsSync(join(DIR_MASCARAS, 'desktop', 'S7', 'margem'))) {
  console.error(`Máscaras não encontradas em ${DIR_MASCARAS}. Rode antes: python3 scripts/mascara-passaros.py mascara (ou aponte MASCARAS=)`);
  process.exit(2);
}

// ---------------------------------------------------------------------------------------------------- máscaras
const cacheMascara = new Map();
async function mascara(tela, trecho, tipo, idx) {
  const arq = join(DIR_MASCARAS, tela, trecho, tipo, `${String(idx + 1).padStart(4, '0')}.png`);
  if (cacheMascara.has(arq)) return cacheMascara.get(arq);
  let r = null;
  if (existsSync(arq)) {
    const { data, info } = await sharp(arq).greyscale().raw().toBuffer({ resolveWithObject: true });
    r = { data, w: info.width, h: info.height };
  }
  cacheMascara.set(arq, r);
  if (cacheMascara.size > 96) cacheMascara.delete(cacheMascara.keys().next().value);
  return r;
}

/** Fonte(s) de máscara do que o motor está pintando: [{trecho, idx, tipo}] (união se mistura de 2 quadros) + zoom/alpha. */
function fontesDoEstado(e, tela) {
  const total = (id) => e.manifest[id]?.[tela];
  if (e.tipo === 'parado') {
    const n = total(e.trecho);
    return { fontes: [{ trecho: e.trecho, idx: n - 1 }], zoom: 1, alpha: 1, foco: e.focos[e.trecho], quadro: n - 1 };
  }
  if (e.tipo !== 'viagem' || e.transicao) return { fontes: [], zoom: 1, alpha: 1, foco: [0.5, 0.5], quadro: null, nota: `estado ${e.tipo}${e.transicao ? '+transicao' : ''} sem pássaros` };
  const n = total(e.trecho);
  if (n && n > 0) {
    const pos = e.progresso * (n - 1);
    const base = Math.floor(pos);
    const frac = pos - base;
    const mistura = tela === 'desktop' && frac > 0.02 && base + 1 < n; // motor: crossfade N→N+1 só no desktop
    const idxs = mistura ? [base, base + 1] : [Math.round(pos)];
    if (e.trecho === 'S6') {
      // só o último quadro do S6 tem máscara (é o fundo parado sob "Soluções"); antes dele a viagem do S6 fica fora do escopo
      return { fontes: [], zoom: 1, alpha: 1, foco: e.focos[e.trecho], quadro: pos, nota: 'viagem S6 (sem máscara)' };
    }
    return { fontes: idxs.map((i) => ({ trecho: e.trecho, idx: i })), zoom: 1, alpha: 1, foco: e.focos[e.trecho], quadro: pos };
  }
  // trecho sem quadros (S9, placeholder): o motor funde o ÚLTIMO quadro do trecho anterior (zoom até 1,06) nos primeiros 20 % da viagem
  const mist = Math.min(1, e.progresso / 0.2);
  if (e.anterior && mist < 1) {
    const na = total(e.anterior);
    return { fontes: [{ trecho: e.anterior, idx: na - 1 }], zoom: 1 + 0.06 * mist, alpha: 1 - mist, foco: e.focos[e.anterior], quadro: na - 1, nota: `S8 desaparecendo sob o S9 (alpha ${(1 - mist).toFixed(2)})` };
  }
  return { fontes: [], zoom: 1, alpha: 1, foco: [0.5, 0.5], quadro: null, nota: 'placeholder' };
}

const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
function mapaCover(fw, fh, cw, ch, foco, zoom) {
  const s = Math.max(cw / fw, ch / fh) * zoom;
  const dw = fw * s, dh = fh * s;
  return { s, dx: limitar(cw / 2 - foco[0] * dw, cw - dw, 0), dy: limitar(ch / 2 - foco[1] * dh, ch - dh, 0) };
}

/** Rótulos (0 fundo, 1 destaque, 2 demais) do quadro, projetados para a tela cw×ch. União se há mais de uma fonte. */
async function rotulosNaTela(tela, tipo, info, cw, ch) {
  if (!info.fontes.length) return null;
  const ms = [];
  for (const f of info.fontes) { const m = await mascara(tela, f.trecho, tipo, f.idx); if (m) ms.push(m); }
  if (!ms.length) return null;
  const { w: fw, h: fh } = ms[0];
  const mp = mapaCover(fw, fh, cw, ch, info.foco, info.zoom);
  const col = new Int32Array(cw), lin = new Int32Array(ch);
  for (let x = 0; x < cw; x++) { const f = Math.floor((x + 0.5 - mp.dx) / mp.s); col[x] = f >= 0 && f < fw ? f : -1; }
  for (let y = 0; y < ch; y++) { const f = Math.floor((y + 0.5 - mp.dy) / mp.s); lin[y] = f >= 0 && f < fh ? f : -1; }
  const out = new Uint8Array(cw * ch);
  for (let y = 0; y < ch; y++) {
    if (lin[y] < 0) continue;
    for (let x = 0; x < cw; x++) {
      if (col[x] < 0) continue;
      let v = 0;
      for (const m of ms) { const l = m.data[lin[y] * fw + col[x]]; if (l === 1) { v = 1; break; } if (l === 2) v = 2; }
      out[y * cw + x] = v;
    }
  }
  return { out, mp, fw, fh };
}

function integral(lab, cw, ch, alvo) {
  const W = cw + 1;
  const I = new Int32Array(W * (ch + 1));
  for (let y = 0; y < ch; y++) {
    let linha = 0;
    for (let x = 0; x < cw; x++) { if (lab[y * cw + x] === alvo) linha++; I[(y + 1) * W + x + 1] = I[y * W + x + 1] + linha; }
  }
  return { I, W };
}
const somaRet = ({ I, W }, x0, y0, x1, y1) => I[y1 * W + x1] - I[y0 * W + x1] - I[y1 * W + x0] + I[y0 * W + x0];

// ---------------------------------------------------------------------------------------------------- coleta no navegador
const preparar = () => {
  const css = document.createElement('style');
  // As entradas (fade + subida) são por tempo; para a medição, tudo o que está na tela conta como visível (pior caso).
  css.textContent = '[data-entra],[data-linha],[data-cue]{opacity:1 !important}';
  document.head.append(css);
  window.__q = {
    ir: (y) => window.rovMotor.lenis.scrollTo(y, { immediate: true, force: true }),
    async assentar() {
      const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
      for (let i = 0; i < 150; i++) {
        await raf();
        const a = window.rovMotor.estado(), b = window.rovMotor.estadoExibido();
        if (a.tipo === b.tipo && (a.progresso ?? 0) === (b.progresso ?? 0) && a.trecho?.id === b.trecho?.id && (a.transicao?.progresso ?? 0) === (b.transicao?.progresso ?? 0)) { i += 1000; }
      }
    },
    estado(exibido = true) {
      const e = exibido ? window.rovMotor.estadoExibido() : window.rovMotor.estado();
      return {
        tipo: e.tipo,
        trecho: e.trecho?.id ?? null,
        anterior: e.anterior?.id ?? null,
        progresso: e.progresso ?? null,
        transicao: e.transicao ? { sentido: e.transicao.sentido, progresso: e.transicao.progresso } : null,
        secao: e.secao ?? null,
      };
    },
    manifest() {
      const m = {}, f = {};
      for (const c of window.rovMotor.manifest.chapters) { m[c.id] = { desktop: c.frames.desktop, mobile: c.frames.mobile }; f[c.id] = c.focus || [0.5, 0.5]; }
      const fps = {};
      for (const c of window.rovMotor.manifest.chapters) fps[c.id] = c.fps;
      return { frames: m, focos: f, fps };
    },
    dims: () => ({ cw: document.documentElement.clientWidth, ch: document.documentElement.clientHeight, sy: window.scrollY }),
    secoes() {
      const o = {};
      for (const id of ['solucoes', 'por-que', 'prova', 'pra-quem', 'perguntas', 'contato']) {
        const r = document.getElementById(id).getBoundingClientRect();
        o[id] = { top: r.top + scrollY, bottom: r.bottom + scrollY };
      }
      return o;
    },
    /** Retângulos de todo conteúdo visível (texto por linha + caixas pintadas) dentro das seções, já cortados à tela. */
    coletar(FAIXA) {
      const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
      const memo = new Map();
      const opac = (el) => {
        if (!el || el === document.documentElement) return 1;
        if (memo.has(el)) return memo.get(el);
        const cs = getComputedStyle(el);
        const v = cs.display === 'none' || cs.visibility === 'hidden' ? 0 : parseFloat(cs.opacity) * opac(el.parentElement);
        memo.set(el, v);
        return v;
      };
      const alfa = (s) => {
        if (!s || s === 'transparent') return 0;
        const m = s.match(/\/\s*([\d.]+%?)\s*\)/);
        if (m) return m[1].endsWith('%') ? parseFloat(m[1]) / 100 : parseFloat(m[1]);
        const r = s.match(/rgba?\(([^)]+)\)/);
        if (r) { const p = r[1].split(',').map((x) => x.trim()); return p.length === 4 ? parseFloat(p[3]) : 1; }
        return 1;
      };
      const ignorado = (el) => el.closest('header, nav.capitulos, .sr-only, script, style, noscript');
      const desc = (el) => {
        const c = [...el.classList].slice(0, 2).join('.');
        return el.tagName.toLowerCase() + (c ? '.' + c : '');
      };
      const itens = [];
      // Modo B ("janela de baixo"): o contêiner [data-coluna-livre] está mascarado acima de `--corte-vp` (px da janela); a máscara só
      // vale com o filme pintando (html.motor-pintou). Dentro do degradê de 48 px a opacidade efetiva sobe de 0 a 1.
      const modoJanela = document.documentElement.dataset.livre === 'janela' && document.documentElement.classList.contains('motor-pintou');
      const corteDe = new Map();
      const corteDoElemento = (el) => {
        if (!modoJanela) return null;
        const c = el.closest('[data-coluna-livre]');
        if (!c) return null;
        if (!corteDe.has(c)) {
          const v = parseFloat(getComputedStyle(c).getPropertyValue('--corte-vp'));
          corteDe.set(c, Number.isFinite(v) ? v : null);
        }
        return corteDe.get(c);
      };
      const adiciona = (r, sec, tipo, d, op, extra = '', el = null) => {
        let x0 = Math.max(0, r.left), y0 = Math.max(0, r.top), x1 = Math.min(vw, r.right), y1 = Math.min(vh, r.bottom);
        const corte = el ? corteDoElemento(el) : null;
        if (corte !== null && corte > -9000) {
          y0 = Math.max(y0, corte);
          op *= Math.min(1, Math.max(0, (y1 - corte) / FAIXA));
        }
        if (x1 - x0 < 1 || y1 - y0 < 1 || op < 0.05) return;
        itens.push({ sec, tipo, el: d + extra, x: +x0.toFixed(1), y: +y0.toFixed(1), w: +(x1 - x0).toFixed(1), h: +(y1 - y0).toFixed(1), op: +op.toFixed(2) });
      };
      for (const id of ['solucoes', 'por-que', 'prova', 'pra-quem', 'perguntas', 'contato']) {
        const sec = document.getElementById(id);
        const sr = sec.getBoundingClientRect();
        if (sr.bottom < 0 || sr.top > vh) continue;
        // caixas pintadas (fundo, borda, vidro) e mídia
        for (const el of sec.querySelectorAll('*')) {
          if (el.classList.contains('secao__conteudo') || ignorado(el)) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
          const cs = getComputedStyle(el);
          const tag = el.tagName;
          const pinta = alfa(cs.backgroundColor) > 0.02 || (cs.backgroundImage && cs.backgroundImage !== 'none')
            || (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' && alfa(cs.borderTopColor) > 0.02)
            || (cs.backdropFilter && cs.backdropFilter !== 'none') || ['IMG', 'SVG', 'CANVAS', 'VIDEO'].includes(tag.toUpperCase());
          if (!pinta) continue;
          const op = opac(el);
          if (op < 0.05) continue;
          adiciona(r, id, 'caixa', desc(el), op, '', el);
        }
        // texto, linha a linha
        const tw = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT);
        const rg = document.createRange();
        for (let n = tw.nextNode(); n; n = tw.nextNode()) {
          const t = n.nodeValue.trim();
          const pai = n.parentElement;
          if (!t || !pai || ignorado(pai)) continue;
          const op = opac(pai);
          if (op < 0.05) continue;
          rg.selectNodeContents(n);
          for (const r of rg.getClientRects()) {
            if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
            adiciona(r, id, 'texto', desc(pai), op, ` «${t.slice(0, 26)}»`, pai);
          }
        }
      }
      return itens;
    },
    /** Blocos de conteúdo (para a linha do tempo): posição absoluta no documento. */
    blocos() {
      const defs = [
        ['rótulo do capítulo', '.rotulo'], ['título', 'h2.titulo, h2[id$="-titulo"], .titulo:has(h2)'],
        ['card de diferencial', '.pq__dif'], ['tabela comparativa', '.pq__tabela .tab'], ['cards comparativos (celular)', '.cards-cmp .cmp'],
        ['card da demo', '.demo__card'], ['bloco', '.bloco'], ['coluna', '.colunas > .card-vidro'], ['pergunta', 'details'],
        ['CTA', '.cta-leve-wrap'], ['card', '.card-vidro'],
      ];
      const vistos = new Set(), out = [];
      for (const id of ['solucoes', 'por-que', 'prova', 'pra-quem', 'perguntas', 'contato']) {
        const sec = document.getElementById(id);
        let i = 0;
        for (const [nome, sel] of defs) {
          for (const el of sec.querySelectorAll(sel)) {
            if (vistos.has(el) || [...vistos].some((v) => v.contains(el) && v !== el && nome === 'card')) continue;
            // `.pq__tabela` e `.cards-cmp` mostram a mesma tabela em telas diferentes: só conta quem está visível
            const r = el.getBoundingClientRect();
            if (r.width < 2 || r.height < 2) continue;
            vistos.add(el);
            const txt = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
            out.push({ sec: id, bloco: `${id}#${++i} ${nome}`, texto: txt, top: +(r.top + scrollY).toFixed(1), bottom: +(r.bottom + scrollY).toFixed(1) });
          }
        }
      }
      return out;
    },
  };
};

// ---------------------------------------------------------------------------------------------------- execução de um perfil
async function rodarPerfil(browser, perfil) {
  const ctx = await browser.newContext({ viewport: perfil.viewport, isMobile: perfil.mobile, hasTouch: perfil.mobile, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto(`${BASE}/`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => window.rovMotor && window.rovMotor.lenis && document.documentElement.classList.contains('motor-pintou'), null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.evaluate(preparar);
  const { cw, ch } = await page.evaluate(() => window.__q.dims());
  const manifest = await page.evaluate(() => window.__q.manifest());
  const secoes = await page.evaluate(() => window.__q.secoes());
  const y0 = Math.round(secoes.solucoes.top), y1 = Math.round(secoes.contato.top);
  const passo = Math.max(4, Math.round(ch * PASSO));
  const tela = perfil.tela;

  // ---- linha do tempo: intervalo de quadros em que cada bloco fica visível
  const blocos = await page.evaluate(() => window.__q.blocos());
  const estadoEm = async (y) => {
    await page.evaluate((y) => window.__q.ir(y), Math.max(0, Math.round(y)));
    const e = await page.evaluate(() => ({ ...window.__q.estado(false), ...{} }));
    const info = fontesDoEstado({ ...e, manifest: manifest.frames, focos: manifest.focos }, tela);
    const t = e.trecho;
    const fps = t ? manifest.fps[t]?.[tela] : null;
    return { y: Math.round(y), trecho: t, tipo: e.tipo, quadro: info.quadro == null ? null : +Number(info.quadro).toFixed(1), segundos: info.quadro != null && fps ? +(info.quadro / fps).toFixed(2) : null };
  };
  const timeline = [];
  for (const b of blocos) {
    const ini = await estadoEm(b.top - ch);       // 1º pixel do bloco entra pela base da tela
    const cheio = await estadoEm(b.bottom - ch);   // bloco inteiro dentro da tela (se couber)
    const ultimo = await estadoEm(b.bottom);        // último pixel sai pelo topo
    const saiTopo = await estadoEm(b.top);          // topo do bloco chega ao topo da tela
    timeline.push({ ...b, alturaPx: +(b.bottom - b.top).toFixed(0), visivelDeScrollY: Math.round(b.top - ch), ateScrollY: Math.round(b.bottom), duracaoVh: +(((b.bottom - b.top) + ch) / ch * 100).toFixed(0), aparece: ini, inteiroNaTelaDe: cheio, topoNoTopoDa: saiTopo, some: ultimo });
  }

  // ---- varredura
  const passos = [];
  let n = 0;
  for (let y = y0; y <= y1; y += passo) {
    if (MAX_PASSOS && n >= MAX_PASSOS) break;
    n++;
    await page.evaluate((y) => window.__q.ir(y), y);
    await page.evaluate(() => window.__q.assentar());
    await page.waitForTimeout(perfil.mobile ? 120 : 140);
    const [e, sy] = await Promise.all([page.evaluate(() => window.__q.estado(true)), page.evaluate(() => window.scrollY)]);
    const info = fontesDoEstado({ ...e, manifest: manifest.frames, focos: manifest.focos }, tela);
    const itens = await page.evaluate((f) => window.__q.coletar(f), FAIXA_MASCARA);
    const modoDoPasso = await page.evaluate(() => document.documentElement.dataset.livre || null);
    const dest = { nome: null };
    let marg = null, nuc = null, ints = null;
    if (info.fontes.length) {
      marg = await rotulosNaTela(tela, 'margem', info, cw, ch);
      nuc = await rotulosNaTela(tela, 'nucleo', info, cw, ch);
      if (marg && nuc) ints = { dm: integral(marg.out, cw, ch, 1), om: integral(marg.out, cw, ch, 2), dn: integral(nuc.out, cw, ch, 1), on: integral(nuc.out, cw, ch, 2) };
    }
    const sobre = [];
    if (ints) {
      for (const it of itens) {
        const x0 = Math.round(it.x), y0_ = Math.round(it.y), x1 = Math.min(cw, Math.round(it.x + it.w)), y1_ = Math.min(ch, Math.round(it.y + it.h));
        if (x1 <= x0 || y1_ <= y0_) continue;
        const r = {
          pxDestaqueMargem: somaRet(ints.dm, x0, y0_, x1, y1_), pxDestaqueNucleo: somaRet(ints.dn, x0, y0_, x1, y1_),
          pxOutrosMargem: somaRet(ints.om, x0, y0_, x1, y1_), pxOutrosNucleo: somaRet(ints.on, x0, y0_, x1, y1_),
        };
        if (r.pxDestaqueMargem || r.pxOutrosMargem) sobre.push({ secao: it.sec, tipo: it.tipo, elemento: it.el, x: it.x, y: it.y, w: it.w, h: it.h, ...r });
      }
    }
    const meio = sy + ch / 2;
    const secaoDoPasso = SECOES.find((id) => meio >= secoes[id].top && meio < secoes[id].bottom) ?? 'entre-secoes';
    passos.push({
      scrollY: sy, secao: secaoDoPasso, tipo: e.tipo, trecho: e.trecho, quadro: info.quadro == null ? null : +Number(info.quadro).toFixed(2),
      fontes: info.fontes.map((f) => `${f.trecho}:${f.idx + 1}`), alphaFundo: info.alpha, nota: info.nota ?? null,
      modo: modoDoPasso, nItens: itens.length, sobreposicoes: sobre,
      _tela: ints ? { fw: marg.fw, fh: marg.fh, mp: marg.mp } : null,
    });
    if (n % 40 === 0) console.log(`[${perfil.nome}] ${n} passos (scrollY ${Math.round(sy)}/${y1})`);
  }

  // ---- resumo por seção
  const crit = CRITERIO === 'nucleo' ? 'pxDestaqueNucleo' : 'pxDestaqueMargem';
  const critO = CRITERIO === 'nucleo' ? 'pxOutrosNucleo' : 'pxOutrosMargem';
  const resumo = {};
  for (const id of [...SECOES, 'entre-secoes']) resumo[id] = { passos: 0, passosComDestaque: 0, passosComDestaqueNucleo: 0, passosComOutros: 0, piorPxDestaque: 0, piorPxDestaqueNucleo: 0, piorPxOutros: 0, piorElementoDestaque: null };
  for (const p of passos) {
    const r = resumo[p.secao];
    r.passos++;
    // por seção do ELEMENTO que sobrepõe (a seção do passo é só o que está no meio da tela)
    for (const o of p.sobreposicoes) {
      const rs = resumo[o.secao] || resumo['entre-secoes'];
      if (o[crit] > rs.piorPxDestaque) { rs.piorPxDestaque = o[crit]; rs.piorElementoDestaque = `${o.elemento} @scrollY ${Math.round(p.scrollY)} (${p.trecho} q${p.quadro})`; }
      rs.piorPxDestaqueNucleo = Math.max(rs.piorPxDestaqueNucleo, o.pxDestaqueNucleo);
      rs.piorPxOutros = Math.max(rs.piorPxOutros, o[critO]);
    }
    const sec = new Set(), secN = new Set(), secO = new Set();
    for (const o of p.sobreposicoes) { if (o[crit] > 0) sec.add(o.secao); if (o.pxDestaqueNucleo > 0) secN.add(o.secao); if (o[critO] > 0) secO.add(o.secao); }
    sec.forEach((s) => resumo[s].passosComDestaque++);
    secN.forEach((s) => resumo[s].passosComDestaqueNucleo++);
    secO.forEach((s) => resumo[s].passosComOutros++);
  }
  const totalDestaque = passos.filter((p) => p.sobreposicoes.some((o) => o[crit] > 0)).length;
  const totalOutros = passos.filter((p) => p.sobreposicoes.some((o) => o[critO] > 0)).length;
  const totalNucleo = passos.filter((p) => p.sobreposicoes.some((o) => o.pxDestaqueNucleo > 0)).length;

  // ---- capturas anotadas dos 12 piores casos (distintos: o mesmo elemento só volta depois de ≥ 12 passos)
  const capturas = [];
  if (CAPTURAS) {
    const cand = [];
    passos.forEach((p, i) => p.sobreposicoes.forEach((o) => { if (o[crit] > 0) cand.push({ i, p, o }); }));
    cand.sort((a, b) => b.o[crit] - a.o[crit]);
    const escolhidos = [];
    for (const c of cand) {
      if (escolhidos.length >= 12) break;
      if (escolhidos.some((s) => s.o.elemento === c.o.elemento && Math.abs(s.i - c.i) < 12)) continue;
      escolhidos.push(c);
    }
    mkdirSync(join(SAIDA, 'capturas-sobreposicao'), { recursive: true });
    let k = 0;
    for (const c of escolhidos) {
      k++;
      await page.evaluate((y) => window.__q.ir(y), c.p.scrollY);
      await page.evaluate(() => window.__q.assentar());
      await page.waitForTimeout(200);
      const e = await page.evaluate(() => window.__q.estado(true));
      const info = fontesDoEstado({ ...e, manifest: manifest.frames, focos: manifest.focos }, tela);
      const marg = await rotulosNaTela(tela, 'margem', info, cw, ch);
      const nuc = await rotulosNaTela(tela, 'nucleo', info, cw, ch);
      let png = null;
      if (marg && nuc) {
        const rgba = Buffer.alloc(cw * ch * 4);
        for (let q = 0; q < cw * ch; q++) {
          const m = marg.out[q], u = nuc.out[q];
          if (!m && !u) continue;
          const [r, g, b, a] = u === 1 ? [255, 0, 0, 150] : u === 2 ? [255, 190, 0, 130] : m === 1 ? [255, 60, 60, 70] : [255, 220, 90, 60];
          rgba[q * 4] = r; rgba[q * 4 + 1] = g; rgba[q * 4 + 2] = b; rgba[q * 4 + 3] = a;
        }
        png = (await sharp(rgba, { raw: { width: cw, height: ch, channels: 4 } }).png().toBuffer()).toString('base64');
      }
      const alvos = c.p.sobreposicoes.filter((o) => o[crit] > 0).map((o) => ({ x: o.x, y: o.y, w: o.w, h: o.h, principal: o === c.o }));
      await page.evaluate(({ png, alvos, rot }) => {
        document.getElementById('__ov')?.remove();
        const d = document.createElement('div');
        d.id = '__ov';
        d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none';
        if (png) { const im = document.createElement('img'); im.src = 'data:image/png;base64,' + png; im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; d.append(im); }
        for (const a of alvos) {
          const b = document.createElement('div');
          b.style.cssText = `position:absolute;left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px;outline:${a.principal ? 3 : 1.5}px solid ${a.principal ? '#00ffd5' : '#00a2ff'};background:rgba(0,255,213,.08)`;
          d.append(b);
        }
        const l = document.createElement('div');
        l.textContent = rot;
        l.style.cssText = 'position:absolute;left:6px;bottom:6px;background:#000c;color:#fff;font:12px monospace;padding:3px 6px;max-width:96%';
        d.append(l);
        document.body.append(d);
      }, { png, alvos, rot: `#${k} ${c.o.elemento} · ${c.o[crit]} px com o destaque · ${c.p.trecho} q${c.p.quadro} · scrollY ${Math.round(c.p.scrollY)}` });
      const arq = `${perfil.nome}-pior-${String(k).padStart(2, '0')}.png`;
      await page.screenshot({ path: join(SAIDA, 'capturas-sobreposicao', arq) });
      await page.evaluate(() => document.getElementById('__ov')?.remove());
      capturas.push({ arquivo: `capturas-sobreposicao/${arq}`, elemento: c.o.elemento, pxDestaque: c.o[crit], scrollY: Math.round(c.p.scrollY), trecho: c.p.trecho, quadro: c.p.quadro });
    }
  }
  await ctx.close();
  for (const p of passos) delete p._tela;
  return {
    perfil: perfil.nome, tela, viewport: { cw, ch }, passoPx: passo, scrollDe: y0, scrollAte: y1, nPassos: passos.length, criterio: CRITERIO,
    totais: { passosComDestaque: totalDestaque, passosComDestaqueNucleo: totalNucleo, passosComOutros: totalOutros }, resumoPorSecao: resumo, capturas, passos, erros, timeline,
  };
}

// ---------------------------------------------------------------------------------------------------- principal
mkdirSync(SAIDA, { recursive: true });
const browser = await chromium.launch();
const resultados = await Promise.all(perfis.map((p) => rodarPerfil(browser, p)));
await browser.close();

writeFileSync(join(SAIDA, 'sobreposicao-atual.json'), JSON.stringify({ base: BASE, data: new Date().toISOString(), criterio: CRITERIO, passoVh: PASSO, perfis: resultados.map((r) => ({ ...r, timeline: undefined })) }, null, 1));
writeFileSync(join(SAIDA, 'linha-do-tempo.json'), JSON.stringify({ base: BASE, data: new Date().toISOString(), perfis: Object.fromEntries(resultados.map((r) => [r.perfil, r.timeline])) }, null, 1));

let falhou = false;
for (const r of resultados) {
  console.log(`\n== ${r.perfil} (${r.nPassos} passos de ${r.passoPx}px, critério ${r.criterio}) ==`);
  console.log(`passos com sobreposição ao destaque: ${r.totais.passosComDestaque} (só núcleo: ${r.totais.passosComDestaqueNucleo}); com outros pássaros: ${r.totais.passosComOutros}`);
  for (const [id, s] of Object.entries(r.resumoPorSecao)) {
    if (!s.passos && !s.piorPxDestaque && !s.piorPxOutros) continue;
    console.log(`  ${id.padEnd(13)} passos ${String(s.passos).padStart(3)} | destaque: ${String(s.passosComDestaque).padStart(3)} passos, pior ${s.piorPxDestaque} px | outros: ${String(s.passosComOutros).padStart(3)} passos, pior ${s.piorPxOutros} px`);
  }
  if (r.erros.length) console.log('erros de página:', r.erros.slice(0, 3));
  if (r.totais.passosComDestaque > 0 || (FALHA_OUTROS && r.totais.passosComOutros > 0)) falhou = true;
}
if (falhou) { console.error('\nFALHOU: há conteúdo sobre o pássaro em destaque.'); process.exit(1); }
console.log('\nOK: nenhum conteúdo sobre o pássaro em destaque.');
