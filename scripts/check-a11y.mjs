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

const require = createRequire(import.meta.url);
const axeFonte = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const axeVersao = require('axe-core/package.json').version;
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const CENARIOS = [
  { largura: 375, altura: 812, menu: false },
  { largura: 375, altura: 812, menu: true },
  { largura: 1440, altura: 900, menu: false },
];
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

  const pasta = join(raiz, 'verificacao', 'a11y');
  mkdirSync(pasta, { recursive: true });
  writeFileSync(join(pasta, 'axe.json'), JSON.stringify(relatorio, null, 2) + '\n');

  console.log(`check:a11y: axe-core ${axeVersao}, ${paginas.length} páginas x ${CENARIOS.length} cenários = ${relatorio.execucoes.length} execuções (${TAGS.join(', ')}).`);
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
