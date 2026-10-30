#!/usr/bin/env node
// Teste só de teclado (Tab, Shift+Tab, Enter, Espaço e Esc enviados como teclas reais pelo
// DevTools) em Chrome headless com perfil temporário, a 1440x900 e 375x812, em /, /sobre/,
// /solucoes/agente-de-ia/, /contato/ e /legal/politica-de-privacidade/ (a home, que é a viagem 3D, em duas variantes:
// viagem pronta e caminho estático; ver VARIANTES). Verifica:
//  1. o primeiro Tab cai no link "Pular para o conteúdo", visível, e Enter leva o foco ao <main>
//     (o Tab seguinte já está dentro do conteúdo);
//  2. percorrendo a página inteira com Tab: foco sempre visível (contorno ou sombra em
//     :focus-visible), dentro da janela e não coberto por outro elemento; sem armadilha de foco
//     (a sequência termina ou volta ao início); todo elemento interativo visível é alcançado;
//  3. menu do celular (375 px): abre com Enter e com Espaço, percorre os itens, Esc fecha e
//     devolve o foco ao botão; ao sair do menu com Tab, o foco não fica escondido sob o painel;
//  4. botões de vídeo (Pausar/Reproduzir): alcançados por Tab e operáveis com Enter e Espaço.
// Saída: verificacao/a11y/teclado.json (ordem completa de Tab) e teclado.md (resumo legível).
// Pré-requisito: "npm run build". Uso: npm run check:teclado
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { abrir, raiz } from './lib/navegador.mjs';

const PAGINAS = ['/', '/sobre/', '/solucoes/agente-de-ia/', '/contato/', '/legal/politica-de-privacidade/'];
// A home (/) é a viagem 3D e, no SwiftShader (lento), a guarda de desempenho a derruba para o caminho estático no meio do
// percurso de Tab: o resultado dependeria da corrida. Por isso ela entra em duas variantes que não dependem de tempo:
// a viagem pronta com laço congelado e nível fixo, e o caminho estático (movimento reduzido).
const VARIANTES = {
  '/': [
    { rotulo: 'viagem 3D', consulta: '?verificar=1&manual=1&qualidade=alto', pronta: true },
    { rotulo: 'caminho estático', reduzido: true },
  ],
};
const ALVOS = PAGINAS.flatMap((pagina) => (VARIANTES[pagina] ?? [{}]).map((v) => ({ pagina, url: pagina + (v.consulta ?? ''), ...v })));
const TELAS = [
  { largura: 1440, altura: 900 },
  { largura: 375, altura: 812 },
];
const MAX_TABS = 300;

// Descreve o elemento com foco e marca-o como visitado.
// Espera a rolagem terminar (o site usa scroll-behavior: smooth sem reduced-motion).
const FOCO = `(async () => {
  let y = -1, iguais = 0;
  for (let t = 0; t < 120 && iguais < 3; t++) {
    await new Promise((r) => requestAnimationFrame(r));
    iguais = scrollY === y ? iguais + 1 : 0;
    y = scrollY;
  }
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return null;
  const novo = !el.dataset.kbdVisitado;
  el.dataset.kbdVisitado = '1';
  const cs = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  const contorno = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2;
  const sombra = cs.boxShadow !== 'none';
  const naJanela = r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  const cx = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1);
  const cy = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1);
  const topo = document.elementFromPoint(cx, cy);
  const coberto = !(topo && (topo === el || el.contains(topo) || topo.contains(el)));
  const nome = (el.getAttribute('aria-label') || el.innerText || el.getAttribute('title') || el.getAttribute('alt') || '')
    .trim().replace(/\\s+/g, ' ').slice(0, 60);
  const area = el.closest('header') ? 'cabeçalho' : el.closest('footer') ? 'rodapé' : el.closest('main') ? 'conteúdo' : 'fora';
  return {
    novo, tag: el.tagName.toLowerCase(), nome, href: el.getAttribute('href'), area,
    focoVisivel: el.matches(':focus-visible') && (contorno || sombra), naJanela, coberto,
    classe: typeof el.className === 'string' ? el.className.split(/\\s+/)[0] : '',
    noMenu: !!el.closest('#menu-principal'), menuBotao: el.classList.contains('menu-botao'),
    pausa: el.hasAttribute('data-pausa') || el.hasAttribute('data-ativar'),
  };
})()`;

// Elementos interativos visíveis ainda não alcançados.
const NAO_ALCANCADOS = `(() => {
  const sel = 'a[href], area[href], button, input:not([type=hidden]), select, textarea, iframe, summary, [tabindex], [contenteditable], audio[controls], video[controls]';
  return [...document.querySelectorAll(sel)]
    .filter((el) => !el.disabled && el.tabIndex >= 0 && !el.closest('[inert]') && !el.dataset.kbdVisitado
      && el.checkVisibility({ checkVisibilityCSS: true, visibilityProperty: true }))
    .map((el) => el.tagName.toLowerCase() + ' "' + (el.getAttribute('aria-label') || el.innerText || '').trim().slice(0, 40) + '"');
})()`;

const nav = await abrir('rov-teclado-');
const resultados = [];
const falhas = [];
const falhar = (ctx, msg) => falhas.push(`${ctx}: ${msg}`);

try {
  const aba = await nav.aba();
  await aba.cdp('Emulation.setFocusEmulationEnabled', { enabled: true });

  for (const tela of TELAS) {
    await aba.tamanho(tela.largura, tela.altura);
    for (const alvo of ALVOS) {
      const { pagina } = alvo;
      const nome = alvo.rotulo ? `${pagina} (${alvo.rotulo})` : pagina;
      const ctx = `${nome} ${tela.largura}px`;
      const res = { pagina: nome, tela: `${tela.largura}x${tela.altura}`, ordem: [], verificacoes: {} };
      resultados.push(res);
      await aba.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: alvo.reduzido ? 'reduce' : 'no-preference' }] });
      // Carrega a página; na variante 3D espera a cena ficar pronta (sem isso o Tab correria com a montagem).
      const abrirPagina = async () => {
        await aba.ir(alvo.url);
        if (alvo.pronta) {
          const ok = await aba.avaliar(`(async () => { const t0 = performance.now(); while (performance.now() - t0 < 90000) {
            const i = window.__viagem?.info(); if (i?.estado === 'pronto') return true; if (i?.encerrado) return false; await new Promise((r) => setTimeout(r, 100)); } return false; })()`);
          if (!ok) falhar(ctx, 'a viagem 3D não ficou pronta para o teste de teclado');
        }
      };

      // 1. Link de pular.
      await abrirPagina();
      await aba.tecla('Tab');
      const primeiro = await aba.avaliar(FOCO);
      const pularOk = primeiro?.classe === 'pular' && primeiro.focoVisivel && primeiro.naJanela && !primeiro.coberto;
      await aba.tecla('Enter');
      const noMain = await aba.avaliar(`document.activeElement === document.querySelector('main')`);
      await aba.tecla('Tab');
      const depois = await aba.avaliar(`(() => { const a = document.activeElement; return { dentro: !!a?.closest('main'), nome: (a?.innerText || a?.getAttribute('aria-label') || '').trim().slice(0, 50) }; })()`);
      res.verificacoes.pular = { primeiro: primeiro?.nome, visivel: pularOk, focoNoMain: noMain, proximoDentroDoMain: depois.dentro, proximo: depois.nome };
      if (!pularOk) falhar(ctx, `primeiro Tab não foi um link de pular visível (${JSON.stringify(primeiro)})`);
      if (!noMain) falhar(ctx, 'Enter no link de pular não levou o foco ao <main>');
      if (!depois.dentro) falhar(ctx, `Tab após pular saiu do conteúdo (${depois.nome})`);

      // 2. Página inteira com Tab (menu fechado). O vídeo segue tocando como para o visitante.
      await abrirPagina();
      await aba.avaliar(`new Promise((r) => setTimeout(r, 1500))`); // motor do vídeo liga após load + ocioso
      let fim = 'limite de Tabs';
      for (let i = 0; i < MAX_TABS; i++) {
        await aba.tecla('Tab');
        const f = await aba.avaliar(FOCO);
        if (!f) { fim = 'voltou ao documento'; break; }
        if (!f.novo) {
          fim = res.ordem.length && f.nome === res.ordem[0].nome ? 'voltou ao início' : `repetiu "${f.nome}" (armadilha)`;
          break;
        }
        res.ordem.push(f);
        if (!f.focoVisivel) falhar(ctx, `foco sem indicador visível em ${f.tag} "${f.nome}"`);
        if (!f.naJanela) falhar(ctx, `foco fora da janela em ${f.tag} "${f.nome}"`);
        if (f.coberto) falhar(ctx, `foco coberto por outro elemento em ${f.tag} "${f.nome}"`);
      }
      const faltam = await aba.avaliar(NAO_ALCANCADOS);
      res.verificacoes.percurso = { tabs: res.ordem.length, fim, naoAlcancados: faltam };
      if (!fim.startsWith('vol')) falhar(ctx, `percurso terminou por: ${fim}`);
      if (faltam.length) falhar(ctx, `não alcançados por Tab: ${faltam.join(', ')}`);

      // 3. Menu do celular.
      if (tela.largura < 768) {
        const m = {};
        await abrirPagina();
        let f;
        for (let i = 0; i < 6 && !f?.menuBotao; i++) { await aba.tecla('Tab'); f = await aba.avaliar(FOCO); }
        m.botaoAlcancado = !!f?.menuBotao;
        await aba.tecla('Enter');
        m.abreComEnter = await aba.avaliar(`document.querySelector('.menu-botao').getAttribute('aria-expanded') === 'true'`);
        m.itens = [];
        for (let i = 0; i < 12; i++) {
          await aba.tecla('Tab');
          f = await aba.avaliar(FOCO);
          if (!f?.noMenu) break;
          m.itens.push(f.nome);
          if (!f.focoVisivel || !f.naJanela || f.coberto) falhar(ctx, `menu: foco mal visível em "${f.nome}"`);
        }
        const totalItens = await aba.avaliar(`[...document.querySelectorAll('#menu-principal a')].length`);
        m.todosItens = m.itens.length === totalItens;
        // Ao sair do menu com Tab, o foco precisa ficar visível (não sob o painel aberto).
        m.saida = f ? { nome: f.nome, area: f.area, coberto: f.coberto, naJanela: f.naJanela } : null;
        m.fechaAoSair = await aba.avaliar(`document.querySelector('.menu-botao').getAttribute('aria-expanded') === 'false'`);
        if (f && (f.coberto || !f.naJanela)) falhar(ctx, `menu: ao sair com Tab o foco ficou escondido em "${f.nome}"`);
        // Espaço abre; Esc fecha e devolve o foco ao botão.
        await abrirPagina();
        f = null;
        for (let i = 0; i < 6 && !f?.menuBotao; i++) { await aba.tecla('Tab'); f = await aba.avaliar(FOCO); }
        await aba.tecla('Espaco');
        m.abreComEspaco = await aba.avaliar(`document.querySelector('.menu-botao').getAttribute('aria-expanded') === 'true'`);
        await aba.tecla('Tab');
        await aba.tecla('Tab');
        await aba.tecla('Esc');
        m.escFecha = await aba.avaliar(`document.querySelector('.menu-botao').getAttribute('aria-expanded') === 'false'`);
        m.escDevolveFoco = await aba.avaliar(`document.activeElement === document.querySelector('.menu-botao')`);
        res.verificacoes.menu = m;
        for (const k of ['botaoAlcancado', 'abreComEnter', 'todosItens', 'abreComEspaco', 'escFecha', 'escDevolveFoco'])
          if (!m[k]) falhar(ctx, `menu: ${k} falhou`);
      }

      // 4. Botões de vídeo: Tab até o Pausar, Enter pausa, Espaço retoma.
      const temVideo = await aba.avaliar(`!!document.querySelector('[data-pausa]')`);
      if (temVideo) {
        const v = {};
        await abrirPagina();
        // A faixa da página Sobre fica abaixo da dobra: o motor só liga perto da janela.
        // Rola até ela e volta ao topo, como quem leu a página antes de tabular.
        // A faixa da página Sobre fica abaixo da dobra: o motor só carrega perto da janela e pausa
        // o vídeo fora dela. Rola até a seção e espera tocar; o Tab começa do topo do documento.
        v.tocouAoRolar = await aba.avaliar(`(async () => {
          const c = document.querySelector('[data-pausa]').closest('section');
          c.scrollIntoView();
          const t0 = performance.now();
          while (performance.now() - t0 < 12000) {
            const vid = c.querySelector('video');
            if (vid && !vid.paused && vid.currentTime > 0.2) return true;
            await new Promise((r) => setTimeout(r, 200));
          }
          return false;
        })()`);
        let f;
        for (let i = 0; i < MAX_TABS && !(f?.pausa); i++) { await aba.tecla('Tab'); f = await aba.avaliar(FOCO); if (!f) break; }
        v.alcancado = !!f?.pausa;
        v.rotuloInicial = f?.nome;
        await aba.avaliar(`new Promise((r) => setTimeout(r, 800))`);
        v.tocandoAntes = await aba.avaliar(`(() => { const x = document.querySelector('[data-pausa]').closest('section').querySelector('video'); return !!x && !x.paused; })()`);
        const estado = `(() => { const s = document.querySelector('[data-pausa]').closest('section'); const x = s.querySelector('video');
          const a = document.activeElement; return { pausado: !x || x.paused, foco: (a.getAttribute('aria-label') || a.innerText || '').trim(), focoEmBotao: a.tagName === 'BUTTON' }; })()`;
        await aba.tecla('Enter');
        await aba.avaliar(`new Promise((r) => setTimeout(r, 600))`);
        v.aposEnter = await aba.avaliar(estado);
        await aba.tecla('Espaco');
        await aba.avaliar(`new Promise((r) => setTimeout(r, 1500))`);
        v.aposEspaco = await aba.avaliar(estado);
        res.verificacoes.video = v;
        if (!v.tocandoAntes) falhar(ctx, 'vídeo: não começou a tocar (sem como testar Pausar)');
        if (!v.alcancado) falhar(ctx, 'vídeo: botão Pausar não alcançado por Tab');
        if (!v.aposEnter.pausado || !/Reproduzir/.test(v.aposEnter.foco)) falhar(ctx, `vídeo: Enter não pausou (${JSON.stringify(v.aposEnter)})`);
        if (v.aposEspaco.pausado || !/Pausar/.test(v.aposEspaco.foco)) falhar(ctx, `vídeo: Espaço não retomou (${JSON.stringify(v.aposEspaco)})`);
      }
    }
  }

  // Relatórios.
  const pasta = join(raiz, 'verificacao', 'a11y');
  mkdirSync(pasta, { recursive: true });
  writeFileSync(join(pasta, 'teclado.json'), JSON.stringify({ data: new Date().toISOString(), falhas, resultados }, null, 2) + '\n');
  const md = [
    '# Teste só de teclado (gerado por `npm run check:teclado`)',
    '',
    `Data: ${new Date().toISOString()}. Chrome headless, perfil temporário, teclas reais via DevTools. Resultado: **${falhas.length ? `${falhas.length} falhas` : 'aprovado'}**.`,
    '',
    ...(falhas.length ? ['## Falhas', '', ...falhas.map((f) => `- ${f}`), ''] : []),
  ];
  for (const r of resultados) {
    const p = r.verificacoes;
    md.push(`## ${r.pagina} (${r.tela})`, '');
    md.push(`- Pular: primeiro Tab em "${p.pular.primeiro}", visível ${p.pular.visivel ? 'sim' : 'NÃO'}; Enter leva ao main ${p.pular.focoNoMain ? 'sim' : 'NÃO'}; Tab seguinte em "${p.pular.proximo}" (dentro do conteúdo ${p.pular.proximoDentroDoMain ? 'sim' : 'NÃO'}).`);
    md.push(`- Percurso: ${p.percurso.tabs} paradas de Tab, fim: ${p.percurso.fim}; não alcançados: ${p.percurso.naoAlcancados.length ? p.percurso.naoAlcancados.join(', ') : 'nenhum'}.`);
    if (p.menu) md.push(`- Menu: Enter abre ${p.menu.abreComEnter ? 'sim' : 'NÃO'}, Espaço abre ${p.menu.abreComEspaco ? 'sim' : 'NÃO'}, itens ${p.menu.itens.length} (${p.menu.itens.join(' / ')}), Esc fecha ${p.menu.escFecha ? 'sim' : 'NÃO'} e devolve o foco ao botão ${p.menu.escDevolveFoco ? 'sim' : 'NÃO'}; Tab após o último item: "${p.menu.saida?.nome}" (${p.menu.saida?.area}), menu fechado ${p.menu.fechaAoSair ? 'sim' : 'não'}, foco escondido ${p.menu.saida?.coberto ? 'SIM' : 'não'}.`);
    if (p.video) md.push(`- Vídeo: tocando ${p.video.tocandoAntes ? 'sim' : 'NÃO'}; botão alcançado por Tab ${p.video.alcancado ? 'sim' : 'NÃO'} ("${p.video.rotuloInicial}"); Enter: pausado ${p.video.aposEnter.pausado ? 'sim' : 'NÃO'}, rótulo "${p.video.aposEnter.foco}"; Espaço: tocando ${!p.video.aposEspaco.pausado ? 'sim' : 'NÃO'}, rótulo "${p.video.aposEspaco.foco}".`);
    md.push('', 'Ordem de Tab:', '');
    r.ordem.forEach((f, i) => md.push(`${i + 1}. [${f.area}] ${f.tag}${f.href ? ` ${f.href}` : ''} "${f.nome}"${f.focoVisivel && f.naJanela && !f.coberto ? '' : ' (FOCO MAL VISÍVEL)'}`));
    md.push('');
  }
  writeFileSync(join(pasta, 'teclado.md'), md.join('\n'));

  console.log(`check:teclado: ${PAGINAS.length} páginas (${ALVOS.length} alvos, a home em 3D e no caminho estático) x ${TELAS.length} telas. Ordem de Tab em verificacao/a11y/teclado.md`);
  if (falhas.length) {
    console.error(`${falhas.length} falhas:\n  ${falhas.join('\n  ')}`);
    process.exitCode = 1;
  } else console.log('0 falhas.');
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await nav.fechar();
}
