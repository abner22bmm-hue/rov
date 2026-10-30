#!/usr/bin/env node
// Auditoria automática de acessibilidade: roda o axe-core (devDependency, motor de regras
// usado pelo Lighthouse e pelas extensões axe) em todas as páginas de dist/, em Chrome
// headless com perfil temporário, a 375x812 (menu fechado e aberto) e 1440x900.
// Conjuntos: wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa e best-practice. Falha em
// qualquer violação; itens "a revisar" (o axe não decide sozinho, ex.: contraste sobre
// vídeo) são listados sem falhar. Relatório em verificacao/a11y/axe.json.
// Pré-requisito: "npm run build". Uso: npm run check:a11y
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { abrir, paginasDeDist, raiz } from './lib/navegador.mjs';
import { abrirNavegador } from './capturar-site-viagem.mjs';

const require = createRequire(import.meta.url);
const axeFonte = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const axeVersao = require('axe-core/package.json').version;
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const CENARIOS = [
  { largura: 375, altura: 812, menu: false },
  { largura: 375, altura: 812, menu: true },
  { largura: 1440, altura: 900, menu: false },
];
// A home (/) é a viagem 3D. A varredura geral mede logo depois do load: a cena ainda está carregando ou, com o laço
// real no SwiftShader (lento), a guarda já derrubou a viagem para o caminho estático. O estado principal (cena pronta,
// cabeçalho escuro sobre a parede branca, menu sobre a cena) é auditado à parte, com laço congelado e nível fixo
// (?verificar=1&manual=1&qualidade=alto, como no portão da viagem), nos mesmos cenários.
const HOME_3D = '/?verificar=1&manual=1&qualidade=alto';
// Laboratórios de /teste-3d/lab/ são páginas nuas (sem o cabeçalho do site): não há menu para abrir.
// Continuam varridos pelo axe a 375px (menu fechado) e 1440px; só o cenário de menu aberto fica de fora.
const LABS = '/teste-3d/lab/';

const nav = await abrir('rov-axe-');
const relatorio = { axe: axeVersao, tags: TAGS, data: new Date().toISOString(), execucoes: [] };
const violacoes = [];
const revisar = new Map();
let labsSemMenu = 0;
try {
  const paginas = paginasDeDist();
  const aba = await nav.aba();
  // O vídeo não muda a árvore de acessibilidade (aria-hidden); bloqueá-lo deixa a varredura rápida.
  await aba.cdp('Network.setBlockedURLs', { urls: ['*.mp4'] });
  for (const c of CENARIOS) {
    await aba.tamanho(c.largura, c.altura);
    for (const pagina of paginas) {
      if (c.menu && pagina.startsWith(LABS)) {
        labsSemMenu++;
        continue;
      }
      await aba.ir(pagina);
      if (c.menu) {
        const abriu = await aba.avaliar(`(() => {
          const b = document.querySelector('.menu-botao');
          if (!b || getComputedStyle(b).display === 'none') return false;
          b.click();
          return b.getAttribute('aria-expanded') === 'true';
        })()`);
        if (!abriu) throw new Error(`${pagina}: o menu não abriu a ${c.largura}px`);
      }
      await aba.avaliar(axeFonte);
      const r = await aba.avaliar(`axe.run(document, {
        runOnly: { type: 'tag', values: ${JSON.stringify(TAGS)} },
        resultTypes: ['violations', 'incomplete'],
      }).then((r) => ({
        regras: r.passes.length + r.violations.length + r.incomplete.length + r.inapplicable.length,
        violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help,
          nodes: v.nodes.map((n) => ({ alvo: n.target.join(' '), resumo: n.failureSummary })) })),
        incomplete: r.incomplete.map((v) => ({ id: v.id, help: v.help, nodes: v.nodes.map((n) => n.target.join(' ')) })),
      }))`);
      const cenario = `${c.largura}px${c.menu ? ' menu aberto' : ''}`;
      relatorio.execucoes.push({ pagina, cenario, regras: r.regras, violacoes: r.violations, revisar: r.incomplete });
      for (const v of r.violations) violacoes.push({ pagina, cenario, ...v });
      for (const v of r.incomplete) {
        const k = `${v.id}: ${v.help}`;
        revisar.set(k, (revisar.get(k) ?? 0) + v.nodes.length);
      }
    }
  }

  // Home em 3D: cena pronta (estado "pronto"), p = 0, num Chrome com SwiftShader.
  let home3d = 0;
  const nav3d = await abrirNavegador('swiftshader');
  try {
    for (const c of CENARIOS) {
      const aba3d = await nav3d.aba();
      await aba3d.tamanho(c.largura, c.altura);
      await aba3d.ir(HOME_3D);
      let estado;
      for (let i = 0; i < 600 && estado !== 'pronto' && estado !== 'falhou'; i++) {
        estado = await aba3d.avaliar(`(() => { const i = window.__viagem?.info(); return !i ? 'carregando' : i.estado === 'pronto' ? 'pronto' : i.encerrado ? 'falhou' : 'carregando'; })()`);
        if (estado === 'carregando') await new Promise((ok) => setTimeout(ok, 100));
      }
      const cenario = `${c.largura}px${c.menu ? ' menu aberto' : ''} (viagem 3D pronta)`;
      if (estado !== 'pronto') {
        violacoes.push({ pagina: '/', cenario, id: 'viagem-3d', impact: 'serious', help: `a viagem 3D não ficou pronta (${estado}); o estado principal da home não foi auditado`, nodes: [] });
        await aba3d.fechar().catch(() => {});
        continue;
      }
      await aba3d.avaliar('window.__viagemCena.esperarCargas().then(() => window.__viagemCena.avancar())');
      if (c.menu) {
        const abriu = await aba3d.avaliar(`(() => { const b = document.querySelector('.menu-botao'); if (!b || getComputedStyle(b).display === 'none') return false; b.click(); return b.getAttribute('aria-expanded') === 'true'; })()`);
        if (!abriu) throw new Error(`/ (viagem 3D): o menu não abriu a ${c.largura}px`);
      }
      await aba3d.avaliar(axeFonte);
      const r = await aba3d.avaliar(`axe.run(document, {
        runOnly: { type: 'tag', values: ${JSON.stringify(TAGS)} },
        resultTypes: ['violations', 'incomplete'],
      }).then((r) => ({
        regras: r.passes.length + r.violations.length + r.incomplete.length + r.inapplicable.length,
        violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help,
          nodes: v.nodes.map((n) => ({ alvo: n.target.join(' '), resumo: n.failureSummary })) })),
        incomplete: r.incomplete.map((v) => ({ id: v.id, help: v.help, nodes: v.nodes.map((n) => n.target.join(' ')) })),
      }))`);
      home3d++;
      relatorio.execucoes.push({ pagina: '/ (viagem 3D)', cenario, regras: r.regras, violacoes: r.violations, revisar: r.incomplete });
      for (const v of r.violations) violacoes.push({ pagina: '/ (viagem 3D)', cenario, ...v });
      for (const v of r.incomplete) {
        const k = `${v.id}: ${v.help}`;
        revisar.set(k, (revisar.get(k) ?? 0) + v.nodes.length);
      }
      await aba3d.fechar().catch(() => {});
    }
  } finally {
    await nav3d.fechar();
  }

  const pasta = join(raiz, 'verificacao', 'a11y');
  mkdirSync(pasta, { recursive: true });
  writeFileSync(join(pasta, 'axe.json'), JSON.stringify(relatorio, null, 2) + '\n');

  console.log(`check:a11y: axe-core ${axeVersao}, ${paginas.length} páginas x ${CENARIOS.length} cenários = ${relatorio.execucoes.length} execuções (${TAGS.join(', ')}).`);
  console.log(`Home em 3D (cena pronta, SwiftShader): ${home3d} de ${CENARIOS.length} cenários auditados.`);
  if (labsSemMenu) console.log(`${labsSemMenu} laboratório(s) de ${LABS} sem o cenário de menu aberto (páginas nuas, sem menu).`);
  if (revisar.size) {
    console.log('A revisar manualmente (o axe não decide sozinho; não falha):');
    for (const [k, n] of revisar) console.log(`  ${k} (${n} nós no total)`);
  }
  if (violacoes.length) {
    console.error(`${violacoes.length} violações:`);
    for (const v of violacoes) {
      console.error(`  [${v.impact}] ${v.id} em ${v.pagina} (${v.cenario}): ${v.help}`);
      for (const n of v.nodes.slice(0, 4)) console.error(`      ${n.alvo}\n        ${n.resumo.replace(/\n/g, '\n        ')}`);
    }
    process.exitCode = 1;
  } else console.log('0 violações. Relatório: verificacao/a11y/axe.json');
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await nav.fechar();
}
