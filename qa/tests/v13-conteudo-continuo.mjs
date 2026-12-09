// Teste contínuo do Briefing 2 (v13 — voo nas nuvens):
// Rola em passos de 2 % ao longo de toda a zona S5/S5b/S6 (do início do rasgo do papel até o bando sobre as nuvens de "Soluções")
// em desktop 1440×900 e mobile 390×844 (e também confere 360×780 + prefers-reduced-motion).
// Falha se em algum passo não houver conteúdo visível (opacidade > 0,5 dentro da viewport), se dois blocos
// visíveis se sobrepuserem, se houver corte horizontal, ou se o vídeo parar antes de #solucoes.
// Uso: BASE_URL=http://127.0.0.1:4329 QA_OUT=qa/screenshots/v13-voo-nuvens node qa/tests/v13-conteudo-continuo.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { baseURL, check, chromium, localOnly, ready } from './helpers.mjs';

const OUT = process.env.QA_OUT || 'qa/screenshots/v13-voo-nuvens';

const PERFIS = [
  { nome: 'desktop', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false },
  { nome: 'mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { nome: 'mobile360', viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true },
];

async function irEConvergir(page, y) {
  await page.evaluate(async (alvoY) => {
    const m = window.rovMotor;
    m.lenis.scrollTo(alvoY, { immediate: true, force: true });
    const rAF = () => new Promise((r) => requestAnimationFrame(r));
    for (let i = 0; i < 120; i++) {
      await rAF();
      const a = m.estado();
      const b = m.estadoExibido();
      if (
        a.tipo === b.tipo &&
        a.trecho?.id === b.trecho?.id &&
        Math.abs((a.progresso ?? 0) - (b.progresso ?? 0)) < 0.002 &&
        Math.abs((a.transicao?.progresso ?? 0) - (b.transicao?.progresso ?? 0)) < 0.002
      ) {
        break;
      }
    }
    await new Promise((r) => setTimeout(r, 260));
  }, y);
}

async function inspecionarPasso(page) {
  return page.evaluate(() => {
    const opacidadeReal = (el) => {
      let op = 1;
      for (let a = el; a && a.nodeType === 1; a = a.parentElement) op *= Number(getComputedStyle(a).opacity);
      return op;
    };
    // Blocos de conteúdo reais (nunca rótulo isolado sem corpo, mas .sol__rotulo + .sol__item + .sol__rodape entram para checar sobreposição).
    // v14: o título visível de "Soluções" ("Voe mais alto.", antes letreiro dentro do vídeo) também é conteúdo.
    const alvos = [
      ...document.querySelectorAll('#reativacao .voo-bloco'),
      ...document.querySelectorAll('#solucoes .sol__titulo, #solucoes .sol__item, #solucoes .sol__rodape, #solucoes .sol__rotulo'),
    ];
    const visiveis = [];
    const sobreposicoes = [];
    const cortes = [];

    for (const el of alvos) {
      if (!el.textContent?.trim()) continue;
      const op = opacidadeReal(el);
      const r = el.getBoundingClientRect();
      if (op <= 0.5 || r.width < 2 || r.height < 2) continue;
      if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue;
      const id = el.dataset.vooBloco
        ? `voo-bloco-${el.dataset.vooBloco}`
        : el.classList.contains('sol__item')
          ? `sol-card-${[...el.parentElement.children].indexOf(el) + 1}`
          : el.className.split(' ')[0];
      const caixa = {
        id,
        op: +op.toFixed(2),
        left: +r.left.toFixed(1),
        top: +r.top.toFixed(1),
        right: +r.right.toFixed(1),
        bottom: +r.bottom.toFixed(1),
        substantivo: !el.classList.contains('sol__rotulo'),
      };
      if (caixa.left < -1 || caixa.right > innerWidth + 1) cortes.push(caixa);
      visiveis.push(caixa);
    }

    for (let i = 0; i < visiveis.length; i++) {
      for (let j = i + 1; j < visiveis.length; j++) {
        const a = visiveis[i];
        const b = visiveis[j];
        // Os 3 cards de #solucoes ficam lado a lado/empilhados na mesma grade sem sobreposição; ainda conferimos todos aos pares.
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 2 && oy > 2) sobreposicoes.push({ a: a.id, b: b.id, ox: +ox.toFixed(1), oy: +oy.toFixed(1) });
      }
    }

    // v18, modo B (celular/retrato): o conteúdo de "Soluções" só existe na janela de baixo (abaixo do corte dos pássaros) e entra por baixo da tela.
    // Entre a saída do último bloco do voo e a entrada do título há um trecho curto (< 12 % da altura da viewport de rolagem) sem texto,
    // por projeto (v18-layout-passaros.md, seção B). Esse trecho não conta como vazio: o título está a menos de 12 % da viewport de entrar.
    const modoJanela = document.documentElement.dataset.livre === 'janela';
    const tituloSol = document.querySelector('#solucoes .sol__titulo');
    const topoTitulo = tituloSol ? tituloSol.getBoundingClientRect().top : Infinity;
    const entrando = modoJanela && topoTitulo >= innerHeight && topoTitulo < innerHeight * 1.12;
    const e = window.rovMotor.estadoExibido();
    return {
      entrando,
      y: Math.round(window.scrollY),
      estado: { tipo: e.tipo, trecho: e.trecho?.id ?? null, prog: e.progresso != null ? +e.progresso.toFixed(3) : null },
      tema: document.documentElement.dataset.theme ?? null,
      visiveis,
      substantivos: visiveis.filter((v) => v.substantivo).length,
      sobreposicoes,
      cortes,
    };
  });
}

await mkdir(OUT, { recursive: true });
const relatorio = { baseURL, data: new Date().toISOString(), perfis: {}, reduzido: {} };
const browser = await chromium.launch();
let falhas = 0;

try {
  for (const p of PERFIS) {
    const ctx = await browser.newContext({
      viewport: p.viewport,
      isMobile: p.isMobile,
      hasTouch: p.hasTouch,
      deviceScaleFactor: 1,
      reducedMotion: 'no-preference',
    });
    await localOnly(ctx);
    const page = await ctx.newPage();
    const erros = [];
    page.on('pageerror', (e) => erros.push(e.message));
    await ready(page);

    const limites = await page.evaluate(() => {
      const fimCroqui = document.querySelector('[data-croqui-fim]');
      const solucoes = document.getElementById('solucoes');
      const yIni = Math.round(window.scrollY + fimCroqui.getBoundingClientRect().top);
      const yFim = Math.round(window.scrollY + solucoes.getBoundingClientRect().top);
      return { yIni, yFim, span: yFim - yIni };
    });

    const passos = [];
    const vazios = [];
    const sobrepostos = [];
    const horizontais = [];
    const parados = [];

    for (let pct = 0; pct <= 100; pct += 2) {
      const y = Math.round(limites.yIni + (pct / 100) * limites.span);
      await irEConvergir(page, y);
      const r = await inspecionarPasso(page);
      passos.push({ pct, ...r });
      if (r.substantivos < 1 && !r.entrando) vazios.push({ pct, y, estado: r.estado, visiveis: r.visiveis });
      if (r.sobreposicoes.length) sobrepostos.push({ pct, y, sobreposicoes: r.sobreposicoes });
      if (r.cortes.length) horizontais.push({ pct, y, cortes: r.cortes });
      if (pct > 0 && pct < 100 && r.estado.tipo !== 'viagem') parados.push({ pct, y, estado: r.estado });
    }

    // Capturas nos pontos-chave exigidos pelo Briefing 2 (desktop e mobile)
    const capturas = {};
    if (p.nome === 'desktop' || p.nome === 'mobile') {
      const acharPonto = (fn) => passos.reduce((best, cur) => (fn(cur) && (!best || fn(cur) < fn(best)) ? cur : best), null);
      const pts = [
        ['rasgo-papel', Math.round(limites.yIni + limites.span * 0.11)], // ~35% do S5
        ['emenda-croqui-voo', Math.round(limites.yIni + limites.span * 0.319)], // quadro 240 (S5 -> S5b)
        ['meio-voo', Math.round(limites.yIni + limites.span * 0.48)], // meio do S5b
        ['crossfade-voo-s6', Math.round(limites.yIni + limites.span * 0.646)], // ~quadro 486 (meio do xfade 0,4s)
        ['subida-s6-fim', Math.round(limites.yIni + limites.span * 0.90)], // Bloco 4 antes de Soluções
        ['voe-mais-alto', limites.yFim], // #solucoes alinhada ao topo sobre quadro 752
      ];
      for (const [rotulo, yAlvo] of pts) {
        await irEConvergir(page, yAlvo);
        const info = await inspecionarPasso(page);
        await page.screenshot({ path: join(OUT, `${rotulo}-${p.nome}.png`) });
        capturas[rotulo] = info;
      }
      // Garante função auxiliar não usada não polui
      void acharPonto;
    }

    const ok =
      erros.length === 0 &&
      vazios.length === 0 &&
      sobrepostos.length === 0 &&
      horizontais.length === 0 &&
      parados.length === 0;
    if (!ok) falhas++;

    relatorio.perfis[p.nome] = {
      ok,
      limites,
      totalPassos: passos.length,
      vazios,
      sobrepostos,
      horizontais,
      parados,
      erros,
      capturas,
      passos,
    };
    console.log(
      `${ok ? 'OK' : 'FALHOU'} ${p.nome} (${p.viewport.width}x${p.viewport.height}) | passos=${passos.length} | vazios=${vazios.length} | sobrepostos=${sobrepostos.length} | cortes=${horizontais.length} | parados=${parados.length} | erros=${erros.length}`,
    );
    if (!ok) {
      console.log(JSON.stringify({ vazios, sobrepostos, horizontais, parados, erros }, null, 2));
    }
    await ctx.close();
  }

  // Checagem prefers-reduced-motion: todos os 4 blocos visíveis estáticos sem sobreposição
  for (const p of PERFIS.slice(0, 2)) {
    const ctx = await browser.newContext({
      viewport: p.viewport,
      isMobile: p.isMobile,
      hasTouch: p.hasTouch,
      reducedMotion: 'reduce',
    });
    await localOnly(ctx);
    const page = await ctx.newPage();
    await ready(page, '/#reativacao');
    const red = await page.evaluate(() => {
      const blocos = [...document.querySelectorAll('#reativacao .voo-bloco')].map((el) => {
        const r = el.getBoundingClientRect();
        let op = 1;
        for (let a = el; a && a.nodeType === 1; a = a.parentElement) op *= Number(getComputedStyle(a).opacity);
        return { id: el.dataset.vooBloco, op: +op.toFixed(2), left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      });
      const overlaps = [];
      for (let i = 0; i < blocos.length; i++) {
        for (let j = i + 1; j < blocos.length; j++) {
          const a = blocos[i], b = blocos[j];
          const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (ox > 2 && oy > 2) overlaps.push({ a: a.id, b: b.id, ox, oy });
        }
      }
      return { motor: document.documentElement.classList.contains('motor-ativo'), blocos, overlaps, scrollW: document.documentElement.scrollWidth, innerW: innerWidth };
    });
    await page.screenshot({ path: join(OUT, `reduzido-${p.nome}.png`) });
    const okRed = !red.motor && red.blocos.length === 4 && red.blocos.every((b) => b.op >= 0.95) && red.overlaps.length === 0 && red.scrollW <= red.innerW + 1;
    if (!okRed) falhas++;
    relatorio.reduzido[p.nome] = { ok: okRed, ...red };
    console.log(`${okRed ? 'OK' : 'FALHOU'} reduzido-${p.nome} | blocos=${red.blocos.length} | overlaps=${red.overlaps.length}`);
    await ctx.close();
  }
} finally {
  await browser.close();
}

await writeFile(join(OUT, 'relatorio-continuo.json'), JSON.stringify(relatorio, null, 2));
check.equal(falhas, 0, `${falhas} perfis falharam na verificação contínua S5/S5b/S6`);
