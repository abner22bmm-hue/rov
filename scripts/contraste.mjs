// Varredura de contraste AA do texto sobre o fundo real (vídeo/canvas), por posição de rolagem.
// Para cada posição: esconde todo o texto, fotografa a tela e, para cada caixa de texto visível (opacidade > 0,9),
// compara a cor do texto com os pixels de fundo (p5/p95) atrás dela. Meta: 4,5:1 (3:1 para texto grande:
// ≥ 24 px, ou ≥ 18,66 px em negrito).
//
// Método (igual ao da banca, qa/tests/regressao-rodada2.mjs): a cor do texto e o contorno ficam transparentes, o texto
// do glifo é medido na faixa central da linha (20 %-80 %) e a razão é o PIOR caso entre o percentil 5 e o 95 do fundo.
// As superfícies de leitura (faixa --leitura, véu, cards) continuam na foto: o que se mede é o que o leitor vê.
// Texto com contorno (-webkit-text-stroke >= 1 px, cor explícita opaca) segue a regra analítica da v11 (plano 2e.10):
// texto x contorno >= meta (4,5 pequeno / 3 grande) e contorno x fundo >= 1,5:1.
//
// Uso: node scripts/contraste.mjs [--reduzido] [--passo 450] [--ys 0,150,450] [--preset zonas]
//        [--amostras N] [--detalhe] [--css "..."] [--sem-leitura] [--url http://...] [--out pasta]
//   --preset zonas  posições por viewport: S1 ~30 % e ~70 %, S5 ~30 % e ~60 %, S6 ~30 %, "A ROV responde", "Módulos", "Reativação" e o croqui (fração do trecho dentro da
//                   zona de viagem), as 5 primeiras telas de cada zona e a cena do "O problema" (título e "visto").
//                   Os números vêm de qa/screenshots/v11-base/luminancia.json (fundos mais claros do filme).
//   --amostras N    repete cada posição N vezes, 800 ms entre elas (loops animados: hero, L2).
//   --detalhe       imprime o pior caso medido de cada texto, mesmo aprovado.
//   --css "..."     injeta CSS antes de medir (sanidade: provar que a medição reprova sem a superfície de leitura).
//   --sem-leitura   atalho do --css que zera a superfície de leitura (--leitura, .titulo__faixa, .veu, véu do hero,
//                   fundo dos cards): o script TEM de reprovar.
// Sem --url, serve o dist/ com astro preview numa porta livre. Sai com código 1 se houver texto abaixo da meta.
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const sharp = require('sharp');

const { values: args } = parseArgs({
  options: {
    url: { type: 'string' },
    reduzido: { type: 'boolean', default: false },
    passo: { type: 'string', default: '450' },
    ys: { type: 'string' },
    out: { type: 'string' },
    preset: { type: 'string' },
    amostras: { type: 'string', default: '1' },
    detalhe: { type: 'boolean', default: false },
    css: { type: 'string' },
    'sem-leitura': { type: 'boolean', default: false },
  },
});

const raiz = fileURLToPath(new URL('..', import.meta.url));
let servidor = null;
let url = args.url;
if (!url) {
  const porta = await new Promise((r) => {
    const s = createServer();
    s.listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => r(p));
    });
  });
  servidor = spawn('node', ['node_modules/astro/bin/astro.mjs', 'preview', '--port', String(porta), '--host', '127.0.0.1', '--ignore-lock'], { cwd: raiz, stdio: 'ignore' });
  url = `http://127.0.0.1:${porta}/`;
  for (let i = 0; i < 80; i++) {
    try {
      await fetch(url);
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
}

// Zera todas as superfícies de leitura conhecidas (v11: --leitura/.titulo__faixa; F0: .veu e véu do hero; cards).
const CSS_SEM_LEITURA = [
  ':root, :root[data-theme] { --leitura: transparent !important; --veu-texto: transparent !important; }',
  '.titulo__faixa, .rotulo, .card-vidro { background: none !important; background-color: transparent !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; box-shadow: none !important; }',
  '.veu::before, .veu::after, .hero__texto::before, .hero__texto::after { background: none !important; display: none !important; }',
  '.hero__sub, .hero__botoes .botao--contorno, .conversa__visto, .destaque-laranja, .manuscrita { background: none !important; }',
].join('\n');
const cssExtra = [args['sem-leitura'] ? CSS_SEM_LEITURA : '', args.css ?? ''].filter(Boolean).join('\n');
const amostras = Math.max(1, Number(args.amostras) || 1);

const lum = (r, g, b) => {
  const c = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
};

// Razão de contraste WCAG entre duas luminâncias.
const razao = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const rgbaDe = (css) => {
  const m = (css.match(/[\d.]+/g) ?? []).map(Number);
  return { r: m[0] ?? 0, g: m[1] ?? 0, b: m[2] ?? 0, a: m.length > 3 ? m[3] : 1 };
};

// Posições de rolagem do preset 'zonas', calculadas na página (as alturas das zonas dependem da viewport).
// O vídeo de uma zona anda de (topo - 0,5 vh) a (fim - 0,5 vh), como em LinhaDoTempo.medir(); dentro dela cada trecho
// ocupa uma fração proporcional à duração (aproximação: ignora as faixas de transição, que só deslocam alguns %).
const posicoesDasZonas = (page) =>
  page.evaluate(() => {
    const vh = innerHeight;
    const maximo = document.documentElement.scrollHeight - vh;
    const caps = window.rovMotor?.manifest?.chapters ?? [];
    const dur = new Map(caps.map((c) => [c.id, c.seconds ?? 1]));
    // [trecho, fração dentro do trecho] -> luminancia.json: S1 ~30 % e ~70 %, S5 ~30 % e ~60 %, S6 ~30 %, "A ROV responde", "Módulos", "Reativação" e o croqui.
    const alvos = [['S1', 0.3], ['S1', 0.7], ['S5', 0.3], ['S5', 0.6], ['S6', 0.3]];
    const ys = new Set();
    for (const el of document.querySelectorAll('[data-zona]')) {
      const ids = (el.dataset.zona ?? '').split(',').map((i) => i.trim()).filter(Boolean);
      const topo = el.getBoundingClientRect().top + scrollY;
      const inicio = topo - vh * 0.5;
      const tamanho = el.offsetHeight;
      const total = ids.reduce((t, i) => t + (dur.get(i) ?? 1), 0) || 1;
      // As 5 primeiras telas de cada zona.
      for (let k = 0; k < 5; k++) ys.add(inicio + k * vh);
      let acum = 0;
      for (const id of ids) {
        const peso = (dur.get(id) ?? 1) / total;
        for (const [alvo, f] of alvos) if (alvo === id) ys.add(inicio + (acum + peso * f) * tamanho);
        acum += peso;
      }
    }
    // "O problema": título (topo da seção) e a etiqueta "visto" (aparece no cue pouso-no-fio, perto do fim da zona).
    const problema = document.getElementById('problema');
    if (problema) {
      const t = problema.getBoundingClientRect().top + scrollY;
      for (let k = -6; k <= 2; k++) ys.add(t + k * vh * 0.25);
    }
    // v12 fase 3: as seções que correm fora das zonas de viagem (sobre o L3 e o último quadro do S5) e o croqui.
    for (const id of ['a-rov', 'modulos', 'reativacao']) {
      const sec = document.getElementById(id);
      if (!sec) continue;
      const t = sec.getBoundingClientRect().top + scrollY;
      const alt = sec.offsetHeight;
      for (let k = -1; k * vh * 0.6 < alt; k++) ys.add(t + k * vh * 0.6);
    }
    const ci = document.querySelector('[data-croqui-ini]'), cf = document.querySelector('[data-croqui-fim]');
    if (ci && cf) {
      const a = ci.getBoundingClientRect().top + scrollY, b = cf.getBoundingClientRect().top + scrollY;
      for (const f of [0.1, 0.3, 0.55, 0.8, 0.95]) ys.add(a + (b - a) * f);
    }
    return [...ys].map((y) => Math.round(Math.min(maximo, Math.max(0, y)))).sort((a, b) => a - b).filter((y, i, v) => i === 0 || y !== v[i - 1]);
  });

const browser = await chromium.launch();
const falhas = [];
const medidas = new Map();
let total = 0;
for (const [nome, vp, mobile] of [['desktop', { width: 1440, height: 900 }, false], ['mobile', { width: 390, height: 844 }, true]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, reducedMotion: args.reduzido ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const altura = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  let ys = args.ys ? args.ys.split(',').map(Number) : Array.from({ length: Math.floor(altura / Number(args.passo)) + 1 }, (_, i) => i * Number(args.passo));
  if (args.preset === 'zonas') {
    const doPreset = await posicoesDasZonas(page);
    // Com --ys explícito, soma; sem ele, o preset substitui a varredura por passo.
    ys = args.ys ? [...new Set([...ys, ...doPreset])].sort((a, b) => a - b) : doPreset;
    if (!doPreset.length) console.warn(`  aviso: preset zonas sem [data-zona] em ${nome}`);
  } else if (args.preset) {
    throw new Error(`preset desconhecido: ${args.preset} (use "zonas")`);
  }
  if (cssExtra) await page.addStyleTag({ content: cssExtra });
  for (const y of ys.flatMap((v) => Array(amostras).fill(v))) {
    await page.evaluate((y) => {
      if (window.rovMotor) window.rovMotor.lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
    }, y);
    // Espera as entradas (GSAP) e o quadro do motor assentarem antes de medir.
    await page.waitForTimeout(amostras > 1 ? 800 : 1600);
    const caixas = await page.evaluate(() => {
      const out = [];
      // Faixa do header fixo (barra + véu que desce ~28 px): texto que passa por ali está em trânsito sob o header.
      const header = document.querySelector('[data-header]');
      const limiteTopo = header ? header.getBoundingClientRect().bottom + 28 : 0;
      const emJanela = document.documentElement.dataset.livre === 'janela' && document.documentElement.classList.contains('motor-pintou');
      const andar = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = andar.nextNode(); n; n = andar.nextNode()) {
        if (!n.textContent.trim()) continue;
        const el = n.parentElement;
        if (!el || el.closest('[aria-hidden="true"], script, style, noscript, [data-debug], .sr-only')) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility !== 'visible' || cs.display === 'none') continue;
        let op = 1;
        for (let a = el; a; a = a.parentElement) op *= Number(getComputedStyle(a).opacity);
        if (op < 0.9) continue;
        // Texto ainda invisível (cor transparente de um efeito de revelação) não conta.
        // A cor que pinta o glifo é -webkit-text-fill-color (herda color quando não definida).
        const cor = cs.webkitTextFillColor || cs.color;
        const alfaCor = Number((cor.match(/[\d.]+/g) ?? [])[3] ?? 1);
        if (alfaCor < 0.5) continue;
        const faixa = document.createRange();
        faixa.selectNodeContents(n);
        for (const r of faixa.getClientRects()) {
          if (r.width < 4 || r.height < 6 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue;
          if (r.top < limiteTopo && !header?.contains(el)) continue;
          // v18, modo B (celular/retrato): o contêiner [data-coluna-livre] some sob uma máscara CSS acima de --corte-vp (opaca 48 px abaixo
          // dele). Linha ainda dentro do degradê (opacidade < 0,9) ou acima do corte não é vista pelo leitor, como o texto com opacidade < 0,9.
          if (emJanela) {
            const corte = parseFloat(getComputedStyle(el.closest('[data-coluna-livre]') ?? document.body).getPropertyValue('--corte-vp'));
            if (Number.isFinite(corte) && r.top + r.height * 0.2 < corte + 48 * 0.9) continue;
          }
          const tam = parseFloat(cs.fontSize);
          const negrito = Number(cs.fontWeight) >= 700;
          // A caixa do Range é a área de conteúdo da fonte (mais alta que a linha): corta 15% em cima e embaixo, onde
          // não há glifo e onde ela invade a linha vizinha (ex.: a caixa branca do marca-texto da linha de baixo).
          // Texto escondido atrás de algo fixo (ex.: rolou para baixo do header) não está visível: não conta.
          const meioY = (r.top + r.bottom) / 2;
          const meu = (p) => p && (p === el || el.contains(p) || p.contains(el));
          const pontos = [0.2, 0.5, 0.8].map((f) => document.elementFromPoint(r.left + r.width * f, meioY));
          if (!pontos.some(meu)) continue;
          // Linha cortada pelo header (metade de cima escondida) também fica de fora.
          const cx = r.left + r.width / 2;
          if (!meu(document.elementFromPoint(cx, r.top + r.height * 0.2)) || !meu(document.elementFromPoint(cx, r.bottom - r.height * 0.2))) continue;
          const topo = r.top + r.height * 0.2;
          const base = r.bottom - r.height * 0.2;
          out.push({ x: Math.max(0, r.left), y: Math.max(0, topo), w: Math.min(r.right, innerWidth) - Math.max(0, r.left), h: Math.min(base, innerHeight) - Math.max(0, topo), cor, contornoPx: parseFloat(cs.webkitTextStrokeWidth) || 0, contornoCor: cs.webkitTextStrokeColor, grande: tam >= 24 || (tam >= 18.66 && negrito), txt: n.textContent.trim().slice(0, 40) });
        }
      }
      return out;
    });
    const estilo = await page.addStyleTag({ content: '*, *::before, *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; -webkit-text-stroke-color: transparent !important; text-shadow: none !important; text-decoration-color: transparent !important; caret-color: transparent !important; }' });
    await page.waitForTimeout(120);
    const foto = await page.screenshot({ type: 'png' });
    await estilo.evaluate((n) => n.remove());
    const { data, info } = await sharp(foto).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (const c of caixas) {
      const px = [];
      for (let yy = Math.floor(c.y); yy < Math.min(info.height, c.y + c.h); yy++) {
        for (let xx = Math.floor(c.x); xx < Math.min(info.width, c.x + c.w); xx++) {
          const k = (yy * info.width + xx) * 3;
          px.push([lum(data[k], data[k + 1], data[k + 2]), data[k], data[k + 1], data[k + 2]]);
        }
      }
      if (!px.length) continue;
      px.sort((a, b) => a[0] - b[0]);
      const m = rgbaDe(c.cor);
      const p = (q) => px[Math.floor((px.length - 1) * q)];
      const meta = c.grande ? 3 : 4.5;
      const contorno = rgbaDe(c.contornoCor);
      const comContorno = c.contornoPx >= 1 && contorno.a >= 0.99 && m.a >= 0.99;
      let regra;
      let cr;
      if (comContorno) {
        // Regra analítica (2e.10a): o contorno é a superfície do glifo. Texto x contorno >= meta e contorno x fundo >= 1,5:1
        // (pior de p5/p95). O fundo cru sob o glifo deixa de ser o parâmetro.
        const lt = lum(m.r, m.g, m.b);
        const lc = lum(contorno.r, contorno.g, contorno.b);
        const textoContorno = razao(lt, lc);
        const contornoFundo = Math.min(razao(lc, p(0.05)[0]), razao(lc, p(0.95)[0]));
        total++;
        if (textoContorno < meta) falhas.push({ tela: nome, y, txt: c.txt, cr: Number(textoContorno.toFixed(2)), meta, regra: 'texto x contorno' });
        if (contornoFundo < 1.5) falhas.push({ tela: nome, y, txt: c.txt, cr: Number(contornoFundo.toFixed(2)), meta: 1.5, regra: 'contorno x fundo' });
        cr = Math.min(textoContorno, contornoFundo * (meta / 1.5));
        regra = 'contorno';
      } else {
        // Portão da banca: pior caso entre p5 e p95 do fundo atrás do glifo (cor composta sobre o pixel, se translúcida).
        cr = Math.min(
          ...[0.05, 0.95].map((q) => {
            const f = p(q);
            const comp = [m.r, m.g, m.b].map((v, j) => m.a * v + (1 - m.a) * f[j + 1]);
            return razao(lum(comp[0], comp[1], comp[2]), f[0]);
          }),
        );
        total++;
        if (cr < meta) falhas.push({ tela: nome, y, txt: c.txt, cr: Number(cr.toFixed(2)), meta, regra: 'fundo' });
        regra = 'fundo';
      }
      const chave = `${nome} · ${c.txt}`;
      const atual = medidas.get(chave);
      if (!atual || cr < atual.cr) medidas.set(chave, { tela: nome, y, txt: c.txt, cr: Number(cr.toFixed(2)), meta, regra });
    }
  }
  await ctx.close();
}
await browser.close();
servidor?.kill();

const resumo = `Contraste${args.reduzido ? ' (movimento reduzido)' : ''}: ${total} caixas de texto medidas, ${falhas.length} abaixo da meta.`;
console.log(resumo);
const porTexto = new Map();
for (const f of falhas) {
  const k = `${f.tela} · ${f.txt}`;
  const atual = porTexto.get(k);
  if (!atual || f.cr < atual.cr) porTexto.set(k, f);
}
for (const f of [...porTexto.values()].sort((a, b) => a.cr - b.cr)) console.log(`  ${f.cr.toFixed(2)} < ${f.meta}  ${f.tela} y=${f.y}  [${f.regra}]  "${f.txt}"`);
if (args.detalhe) {
  console.log('Pior caso por texto (inclui aprovados):');
  for (const f of [...medidas.values()].sort((a, b) => a.cr - b.cr)) console.log(`  ${f.cr.toFixed(2)} (meta ${f.meta})  ${f.tela} y=${f.y}  [${f.regra}]  "${f.txt}"`);
}
if (args.out) {
  await mkdir(args.out, { recursive: true });
  await writeFile(`${args.out}/contraste${args.reduzido ? '-reduzido' : ''}.json`, JSON.stringify({ total, falhas, piores: [...medidas.values()] }, null, 2));
}
process.exitCode = falhas.length ? 1 : 0;
