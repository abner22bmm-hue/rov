// Testes da fase 2 do v11 (texto sobre as zonas de viagem). Plano: qa/tarefas/v11-plano.md, seções 2b ("Onde medir") e 2f.
// Roda contra o build da fase 2. Contra o build de F0 (sem `.zona--trecho`) reprova de propósito; ver README.
// Uso: BASE_URL=http://127.0.0.1:4322 node qa/tests/zonas-texto.mjs
//   QA_PERFIS=desktop,celular-844,celular-788 filtra os perfis; QA_GRUPOS=alturas,faixas,cues,s5,ancoras filtra os grupos.
//   QA_CSS='...' injeta CSS em todas as páginas (prova de que o teste reprova: QA_CSS='.zona--trecho{--recuo-topo:0px!important}'
//   deixa texto dentro da faixa do S3 e a suíte `faixas` precisa falhar).
import { suite, check, localOnly, ready, scrollToY, goToSection, screenshotPath } from './helpers.mjs';

const PERFIS = {
  desktop: { width: 1440, height: 900 },
  'celular-844': { width: 390, height: 844 },
  'celular-788': { width: 390, height: 788 }, // barra de endereço do celular recolhida/aberta: mesmo resultado esperado
};
const perfis = (process.env.QA_PERFIS || Object.keys(PERFIS).join(',')).split(',').filter(p => PERFIS[p]);
const grupos = (process.env.QA_GRUPOS || 'alturas,faixas,cues,s5,ancoras').split(',');
const CSS_EXTRA = process.env.QA_CSS || '';
// Diferença média máxima (0-255) entre o canvas do S5 em 30% e em 60%. Calibrado só no build de F0 (29-31 com o quadro do S4 ainda por cima);
// recalibrar com o build da fase 2 se as nuvens animadas passarem de 25.
const LIMITE_S5 = Number(process.env.QA_S5_LIMITE || 25);
const ANCORAS = ['a-rov', 'modulos', 'como-funciona', 'solucoes', 'por-que', 'pra-quem', 'perguntas', 'contato'];
const NOMES_FAIXA = { 'saida-L0': 'hero-saída', 'chegada-L2': 'hero-chegada', 'saida-L2': 'S3-saída' };

// Percorre a página sem esperar (scroll síncrono) e devolve os trechos de scroll em que o motor muda de estado:
// cada faixa de transição (chave "sentido-loop") e cada trecho de viagem sem transição (chave "filme-Sx").
// Os limites são refinados por bisseção até 1 px. Tudo vem do motor, não do DOM, então vale para qualquer layout.
async function mapear(page) {
  return page.evaluate(() => {
    const chave = () => {
      const e = window.rovMotor.estado();
      if (e.tipo === 'viagem') return e.transicao ? `${e.transicao.sentido}-${e.transicao.loop.id}` : `filme-${e.trecho.id}`;
      return e.tipo === 'loop' ? `loop-${e.loop.id}` : `parado-${e.trecho.id}`;
    };
    const em = y => { window.scrollTo(0, y); return chave(); };
    const max = document.documentElement.scrollHeight - innerHeight;
    const lista = []; // {chave, y0}
    let anterior = null, yAnterior = 0;
    for (let y = 0; y <= max; y += 20) {
      const c = em(y);
      if (c !== anterior) {
        let a = yAnterior, b = y;
        if (anterior !== null) while (b - a > 1) { const m = Math.floor((a + b) / 2); if (em(m) === c) b = m; else a = m; }
        lista.push({ chave: c, y0: anterior === null ? y : b });
        anterior = c;
      }
      yAnterior = y;
    }
    const faixas = lista.map((r, i) => ({ chave: r.chave, y0: r.y0, y1: (lista[i + 1] ? lista[i + 1].y0 - 1 : max) }));
    window.scrollTo(0, 0);
    return { max, faixas };
  });
}

// Nós de texto de `main` visíveis na tela (opacidade efetiva > limite). Ignora .sr-only e noscript.
async function textosVisiveis(page, limite = 0.05) {
  return page.evaluate(limite => {
    const raiz = document.querySelector('main');
    const andador = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    const achados = [];
    for (let no = andador.nextNode(); no; no = andador.nextNode()) {
      const texto = no.textContent.trim();
      const el = no.parentElement;
      if (!texto || !el || el.closest('.sr-only, noscript, script, style')) continue;
      if (!el.checkVisibility({ checkVisibilityCSS: true })) continue;
      let opacidade = 1;
      for (let a = el; a; a = a.parentElement) opacidade *= Number(getComputedStyle(a).opacity);
      if (opacidade <= limite) continue;
      const faixa = document.createRange(); faixa.selectNodeContents(no);
      const naTela = [...faixa.getClientRects()].some(r => r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth);
      if (naTela) achados.push({ texto: texto.slice(0, 50), opacidade: +opacidade.toFixed(2) });
    }
    return achados;
  }, limite);
}

// Estado das seções da âncora (versão local do `sectionState` de regressao-rodada2.mjs, sem importar a suíte).
async function estadoDaAncora(page, id) {
  return page.evaluate(id => {
    const raiz = document.getElementById(id);
    const opacidade = el => { let v = 1; for (let a = el; a; a = a.parentElement) v *= Number(getComputedStyle(a).opacity); return v; };
    const titulo = raiz.querySelector('h2');
    const partes = titulo ? [titulo, ...titulo.querySelectorAll('.palavra, .titulo__linha, .destaque-laranja, .manuscrita')] : [];
    const headerH = document.querySelector('[data-header]')?.getBoundingClientRect().bottom || 0;
    const r = titulo?.getBoundingClientRect();
    const e = window.rovMotor.estado();
    return {
      id, y: scrollY, transicao: e.transicao, tipo: e.tipo, headerH,
      titulo: titulo ? { top: r.top, bottom: r.bottom, opacidade: Math.min(...partes.map(opacidade)), visivel: titulo.checkVisibility({ checkVisibilityCSS: true }) } : null,
      escondidos: [...raiz.querySelectorAll('h2,h2 .palavra,h2 .destaque-laranja,h2 .manuscrita')]
        .filter(el => !el.closest('[aria-hidden="true"],noscript'))
        .filter(el => { const b = el.getBoundingClientRect(); return b.width && b.height && b.bottom > 80 && b.top < innerHeight; })
        .filter(el => opacidade(el) < 0.95 || getComputedStyle(el).visibility !== 'visible')
        .map(el => ({ texto: el.textContent.trim().slice(0, 60), opacidade: opacidade(el) })),
      scrollWidth: document.documentElement.scrollWidth, width: innerWidth,
    };
  }, id);
}

await suite('zonas-texto', async ({ browser, test }) => {
  for (const nome of perfis) {
    const { width, height } = PERFIS[nome];
    const contexto = await browser.newContext({ viewport: { width, height }, reducedMotion: 'no-preference' });
    await localOnly(contexto);
    const page = await contexto.newPage();
    const erros = []; page.on('pageerror', e => erros.push(e.message));
    await ready(page);
    if (CSS_EXTRA) { await page.addStyleTag({ content: CSS_EXTRA }); await page.waitForTimeout(500); }
    let mapa = null;
    const obterMapa = async () => (mapa ??= await mapear(page));

    if (grupos.includes('alturas')) await test(`${nome} zonas: .zona--trecho com altura mínima e as 9 seções dentro`, async () => {
      const r = await page.evaluate(() => {
        const zonas = [...document.querySelectorAll('.zona--trecho')];
        return {
          n: zonas.length,
          secoes: document.querySelectorAll('.zona--trecho [data-section]').length,
          ariaHidden: zonas.filter(z => z.closest('[aria-hidden="true"]')).length,
          curtas: zonas.map(z => ({ zona: z.dataset.zona, altura: z.offsetHeight, minimo: parseFloat(getComputedStyle(z).getPropertyValue('--altura-min')) * innerHeight / 100 }))
            .filter(z => !(z.altura >= z.minimo - 1)),
        };
      });
      check.ok(r.n >= 7, `esperadas ≥ 7 zonas com texto (S3..S9), há ${r.n} .zona--trecho`);
      check.equal(r.secoes, 9, `esperadas 9 [data-section] dentro das zonas (a-rov..contato), há ${r.secoes}`);
      check.equal(r.ariaHidden, 0, 'zona com texto não pode ficar em aria-hidden');
      check.deepEqual(r.curtas, [], 'zona mais baixa que --altura-min');
      return r;
    });

    if (grupos.includes('faixas')) await test(`${nome} faixas de transição: nenhum texto de main visível (opacidade > 0,05)`, async () => {
      const { faixas } = await obterMapa();
      const transicoes = faixas.filter(f => /^(saida|chegada)-/.test(f.chave));
      const chaves = transicoes.map(f => f.chave);
      for (const esperada of Object.keys(NOMES_FAIXA)) check.ok(chaves.includes(esperada), `faixa ${NOMES_FAIXA[esperada]} (${esperada}) não encontrada; achadas: ${chaves.join(', ')}`);
      const violacoes = [], medidas = [];
      for (const f of transicoes) {
        const rotulo = NOMES_FAIXA[f.chave] || f.chave;
        const t0 = f.chave === 'saida-L0' ? 0.35 : 0.05; // o hero apaga o texto por conta própria até t = 0,30
        for (let t = t0; t <= 0.951; t += 0.1) {
          const y = Math.round(f.y0 + t * (f.y1 - f.y0));
          await scrollToY(page, y);
          const textos = await textosVisiveis(page);
          const progresso = await page.evaluate(() => window.rovMotor.estadoExibido().transicao?.progresso ?? null);
          medidas.push({ faixa: rotulo, t: +t.toFixed(2), y, progresso, textos: textos.length });
          if (textos.length) violacoes.push(`${rotulo} t=${t.toFixed(2)} (y=${y}): ${textos.slice(0, 3).map(x => `"${x.texto}" op ${x.opacidade}`).join('; ')}`);
        }
      }
      await scrollToY(page, 0);
      check.deepEqual(violacoes, [], `texto visível durante a faixa de transição:\n  ${violacoes.join('\n  ')}`);
      return medidas;
    });

    if (grupos.includes('cues') && width >= 820) await test(`${nome} cues do S4: card k no meio da tela e posição = fração do cue`, async () => {
      const { faixas } = await obterMapa();
      const s4 = faixas.find(f => f.chave === 'filme-S4');
      check.ok(s4, 'trecho S4 não encontrado no motor');
      const cues = await page.evaluate(() => {
        const c = window.rovMotor.manifest.chapters.find(c => c.id === 'S4');
        return c.cues.map(q => ({ nome: q.name, frac: q.frame / (c.frames.desktop - 1) }));
      });
      check.equal(cues.length, 3);
      const medidas = [], violacoes = [];
      for (const [k, cue] of cues.entries()) {
        const y = Math.round(s4.y0 + cue.frac * (s4.y1 - s4.y0));
        await scrollToY(page, y);
        await page.waitForTimeout(900); // animação de entrada do card
        const m = await page.evaluate(k => {
          const li = document.querySelectorAll('#modulos li.modulo')[k];
          const zona = li?.closest('.zona--trecho');
          if (!li) return { erro: 'li.modulo ausente' };
          const r = li.getBoundingClientRect();
          let opacidade = 1;
          for (let a = li.querySelector('h3') || li; a; a = a.parentElement) opacidade *= Number(getComputedStyle(a).opacity);
          return {
            topoVh: r.top / innerHeight, opacidade,
            fracNaZona: zona ? (r.top - zona.getBoundingClientRect().top) / zona.offsetHeight : null,
          };
        }, k);
        medidas.push({ ...cue, y, ...m });
        if (m.erro) { violacoes.push(`${cue.nome}: ${m.erro}`); continue; }
        if (!(m.topoVh >= 0.35 && m.topoVh <= 0.65)) violacoes.push(`${cue.nome}: topo do card em ${(m.topoVh * 100).toFixed(1)}% da tela (esperado 35–65%)`);
        if (m.fracNaZona === null) violacoes.push(`${cue.nome}: card fora de .zona--trecho`);
        else if (Math.abs(m.fracNaZona - cue.frac) > 0.01) violacoes.push(`${cue.nome}: posição ${m.fracNaZona.toFixed(3)} da zona, esperado ${cue.frac.toFixed(3)} ±0,01`);
        if (m.opacidade < 0.9) violacoes.push(`${cue.nome}: card ainda transparente (${m.opacidade.toFixed(2)}) no cue`);
      }
      await scrollToY(page, 0);
      check.deepEqual(violacoes, [], violacoes.join('; '));
      return medidas;
    });

    if (grupos.includes('s5')) await test(`${nome} S5 em 30%: placeholder sem quadro de vídeo (só degradê e nuvens)`, async () => {
      const { faixas } = await obterMapa();
      const s5 = faixas.find(f => f.chave === 'filme-S5');
      check.ok(s5, 'trecho S5 não encontrado no motor');
      const origem = await page.evaluate(() => window.rovMotor.manifest.chapters.find(c => c.id === 'S5').source);
      if (origem !== 'placeholder') return `S5 tem ${origem}: verificação de placeholder não se aplica`;
      // Reduz o canvas do filme a 24×14 células e compara a cena em 30% com a de 60% (já sem o quadro de S4 por cima).
      const amostra = async t => {
        await scrollToY(page, Math.round(s5.y0 + t * (s5.y1 - s5.y0)));
        return page.evaluate(() => {
          const c = document.querySelector('[data-motor-canvas]');
          const p = document.createElement('canvas'); p.width = 24; p.height = 14;
          const x = p.getContext('2d'); x.drawImage(c, 0, 0, 24, 14);
          return { progresso: window.rovMotor.estadoExibido().progresso, pixels: [...x.getImageData(0, 0, 24, 14).data] };
        });
      };
      const a = await amostra(0.3), b = await amostra(0.6);
      check.ok(a.progresso > 0.2, `progresso exibido ${a.progresso} ≤ 0,2`);
      let soma = 0, n = 0;
      for (let i = 0; i < a.pixels.length; i += 4) for (let c = 0; c < 3; c++) { soma += Math.abs(a.pixels[i + c] - b.pixels[i + c]); n++; }
      const diferenca = soma / n;
      await scrollToY(page, 0);
      check.ok(diferenca < LIMITE_S5, `canvas em 30% difere ${diferenca.toFixed(1)}/255 do de 60%: ainda há quadro de vídeo por cima do degradê`);
      return { progresso30: a.progresso, diferenca };
    });

    if (grupos.includes('ancoras')) {
      for (const id of ANCORAS) {
        const confere = async (page2, via) => {
          const e = await estadoDaAncora(page2, id);
          await page2.screenshot({ path: screenshotPath(`zonas-ancora-${nome}-${via}-${id}`) });
          check.equal(e.transicao, undefined, `#${id}: pousou dentro de uma faixa de transição (${JSON.stringify(e.transicao && { sentido: e.transicao.sentido, progresso: e.transicao.progresso })})`);
          check.ok(e.titulo, `#${id}: sem h2`);
          check.ok(e.titulo.visivel && e.titulo.opacidade >= 0.95, `#${id}: título com opacidade ${e.titulo.opacidade}`);
          check.ok(e.titulo.top >= e.headerH - 1 && e.titulo.top < height, `#${id}: título em top=${e.titulo.top.toFixed(0)} (cabeçalho ${e.headerH.toFixed(0)}, tela ${height})`);
          check.deepEqual(e.escondidos, [], `#${id}: conteúdo oculto no destino`);
          check.ok(e.scrollWidth <= width + 1, `#${id}: rolagem horizontal`);
          return e;
        };
        await test(`${nome} âncora direta /#${id}`, async () => {
          const ctx = await browser.newContext({ viewport: { width, height } });
          await localOnly(ctx);
          const p2 = await ctx.newPage();
          const erros2 = []; p2.on('pageerror', e => erros2.push(e.message));
          try {
            await ready(p2, `/#${id}`);
            if (CSS_EXTRA) await p2.addStyleTag({ content: CSS_EXTRA });
            await p2.waitForTimeout(1200);
            const e = await confere(p2, 'url');
            check.deepEqual(erros2, []);
            return e;
          } finally { await ctx.close(); }
        });
        await test(`${nome} âncora via irPara #${id}`, async () => {
          await scrollToY(page, 0);
          await goToSection(page, id);
          return confere(page, 'irpara');
        });
      }
    }
    await test(`${nome} sem erros de página`, async () => { check.deepEqual(erros, []); });
    await contexto.close();
  }
});
