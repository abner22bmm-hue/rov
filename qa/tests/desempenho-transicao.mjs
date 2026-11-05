// Mede o custo dos quadros na transição loop ↔ filme e no filme, rolando a 6 px por quadro.
// Uso: node qa/tests/desempenho-transicao.mjs   (BASE_URL, QA_OUT, QA_PERFIS=celular,desktop, QA_PASSO=6)
// Saída: tabela no console e JSON em $QA_OUT/desempenho-transicao.json. Não altera o servidor.
// Classes por quadro (via evento rov:estado do motor): 'transicao' (viagem com transicao 0<t<1),
// 'filme' (viagem sem transição), 'outro' (loop, parado). Quadro lento = intervalo entre rAFs > 33 ms.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4100';
const OUT = process.env.QA_OUT || '/tmp/qa-desempenho';
const PASSO = Number(process.env.QA_PASSO || 6);
const PERFIS = {
  celular: { viewport: { width: 390, height: 844 }, cpu: 4, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  desktop: { viewport: { width: 1440, height: 900 }, cpu: 1, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
};
const escolhidos = (process.env.QA_PERFIS || 'celular,desktop').split(',').map((s) => s.trim()).filter((s) => PERFIS[s]);
mkdirSync(OUT, { recursive: true });

function resumo(lista) {
  if (!lista.length) return { quadros: 0, lentos: 0, pctLentos: 0, p50: 0, p95: 0, max: 0 };
  const s = [...lista].sort((a, b) => a - b);
  const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  const lentos = s.filter((v) => v > 33.4).length;
  return { quadros: s.length, lentos, pctLentos: +((100 * lentos) / s.length).toFixed(1), p50: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), max: +s[s.length - 1].toFixed(1) };
}

const browser = await chromium.launch();
const resultado = { base: BASE, passo: PASSO, perfis: {} };
for (const nome of escolhidos) {
  const p = PERFIS[nome];
  const ctx = await browser.newContext({ viewport: p.viewport, isMobile: p.isMobile, hasTouch: p.hasTouch, deviceScaleFactor: p.deviceScaleFactor, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', (e) => erros.push(String(e)));
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.classList.contains('motor-pintou'), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(2500);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: p.cpu });
  const medida = await page.evaluate(async (passo) => {
    let ultimo = null;
    let visto = { transicao: false, filme: false };
    window.addEventListener('rov:estado', (e) => { ultimo = e.detail; });
    const classe = () => {
      const e = ultimo;
      if (!e || e.tipo !== 'viagem') return 'outro';
      const t = e.transicao?.progresso;
      if (e.transicao && t > 0 && t < 1) return 'transicao';
      return 'filme';
    };
    const max = document.documentElement.scrollHeight - innerHeight;
    const amostras = [];
    let y = 0;
    let saiuDoFilme = 0;
    window.scrollTo(0, 0);
    await new Promise((r) => requestAnimationFrame(r));
    let antes = performance.now();
    while (y < max && amostras.length < 4000) {
      y += passo;
      window.scrollTo(0, y);
      await new Promise((r) => requestAnimationFrame(r));
      const agora = performance.now();
      const c = classe();
      amostras.push([agora - antes, c, y]);
      antes = agora;
      if (c === 'transicao') visto.transicao = true;
      if (c === 'filme') visto.filme = true;
      // Para depois da 1ª zona inteira: já passou por filme e transição e está em repouso há 120 quadros.
      if (visto.filme && visto.transicao && c === 'outro') { if (++saiuDoFilme > 120) break; } else saiuDoFilme = 0;
    }
    return { amostras, yFinal: y, alturaPagina: max };
  }, PASSO);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const por = { transicao: [], filme: [], outro: [] };
  for (const [dt, c] of medida.amostras.slice(1)) por[c].push(dt);
  const r = { cpu: p.cpu, viewport: p.viewport, yFinal: medida.yFinal, alturaPagina: medida.alturaPagina, erros, transicao: resumo(por.transicao), filme: resumo(por.filme), outro: resumo(por.outro) };
  r.razaoLentosTransicaoFilme = r.filme.pctLentos > 0 ? +(r.transicao.pctLentos / r.filme.pctLentos).toFixed(1) : null;
  resultado.perfis[nome] = r;
  console.log(`\n${nome} (CPU ${p.cpu}×, ${p.viewport.width}×${p.viewport.height}) até y=${medida.yFinal} de ${medida.alturaPagina}`);
  for (const k of ['transicao', 'filme', 'outro']) {
    const s = r[k];
    console.log(`  ${k.padEnd(9)} quadros ${String(s.quadros).padStart(5)}  lentos ${String(s.lentos).padStart(4)} (${String(s.pctLentos).padStart(5)}%)  p50 ${s.p50} ms  p95 ${s.p95} ms  max ${s.max} ms`);
  }
  if (erros.length) console.log('  erros de página:', erros.slice(0, 3));
  await ctx.close();
}
await browser.close();
writeFileSync(join(OUT, 'desempenho-transicao.json'), JSON.stringify(resultado, null, 2));
console.log(`\nJSON: ${join(OUT, 'desempenho-transicao.json')}`);
