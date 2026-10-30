#!/usr/bin/env node
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dist } from './lib/navegador.mjs';
import { abrirNavegador, dormir, hash } from './capturar-site-viagem.mjs';
import { PAGINAS_TELA } from '../src/scripts/viagem/roteiro.js';

// Arquivos do telão em dist/media/viagem: o primeiro trecho do caminho de cada página (o mesmo de tela.js).
const NOMES = PAGINAS_TELA.map((pagina) => pagina.split('/').filter(Boolean)[0] || 'inicio');

const pasta = mkdtempSync(join(tmpdir(), 'rov-lab-tela-evidencias-'));
const resumo = { pasta, telas: {}, desempenho: {}, falhasDeCarga: {}, descarte: null, controleNegativo: null, inspecaoVisual: {} };
const falhas = [];
const exigir = (ok, mensagem) => { if (!ok) falhas.push(mensagem); };
const estado = 'window.__telaLab.estado()';
const contador = `(() => {
  const criados = [], fechados = new Map();
  const criar = window.createImageBitmap;
  window.createImageBitmap = (...args) => criar(...args).then(b => { criados.push(b); fechados.set(b, 0); return b; });
  const fechar = ImageBitmap.prototype.close;
  ImageBitmap.prototype.close = function() { fechados.set(this, (fechados.get(this) || 0) + 1); return fechar.call(this); };
  window.__contarBitmaps = () => ({ criados: criados.length, umaVez: criados.filter(b => fechados.get(b) === 1).length,
    abertos: criados.filter(b => !fechados.get(b)).length, repetidos: criados.filter(b => fechados.get(b) > 1).length });
  window.__errosTela = [];
  addEventListener('error', e => window.__errosTela.push(e.message));
  addEventListener('unhandledrejection', e => window.__errosTela.push(String(e.reason)));
})();`;

function medir(amostra) {
  const l = [];
  for (let i = 0; i < amostra.length; i += 3) l.push(amostra[i] * 0.2126 + amostra[i + 1] * 0.7152 + amostra[i + 2] * 0.0722);
  const media = l.reduce((s, n) => s + n, 0) / l.length;
  return { media, variancia: l.reduce((s, n) => s + (n - media) ** 2, 0) / l.length };
}
// Bytes das texturas em dist/: o que info().bytes tem de somar em cada qualidade.
const bytesDist = (largura) => NOMES
  .reduce((soma, nome) => soma + statSync(join(dist, `media/viagem/site-${nome}-${largura}.webp`)).size, 0);
const diferenca = (a, b) => a.reduce((s, n, i) => s + Math.abs(n - b[i]), 0) / a.length;
const bitmapsOk = (b) => b.criados > 0 && b.umaVez === b.criados && b.abertos === 0 && b.repetidos === 0;
async function abrirAba(navegador, largura = 1440, altura = 900, configuracao) {
  const aba = await navegador.aba();
  await aba.tamanho(largura, altura);
  await aba.cdp('Page.addScriptToEvaluateOnNewDocument', { source: contador });
  if (configuracao) await configuracao(aba);
  await aba.ir('/teste-3d/lab/tela/');
  await aba.esperar('!!window.__telaLab');
  return aba;
}
async function pronto(aba) {
  await aba.esperar(`${estado}.estado === 'pronto' || ${estado}.falhas > 0`);
  const r = await aba.avaliar(estado);
  if (r.estado !== 'pronto') throw new Error(`Telão não carregou: ${JSON.stringify(r)}`);
}
async function captura(aba, nome) {
  const { data } = await aba.cdp('Page.captureScreenshot', { format: 'png' });
  const dados = Buffer.from(data, 'base64');
  const arquivo = join(pasta, nome + '.png');
  writeFileSync(arquivo, dados);
  return { arquivo, sha256: hash(dados) };
}
let navegador;
try {
  navegador = await abrirNavegador();
  for (const [w, h] of [[1440, 900], [1366, 768], [768, 1024], [375, 812], [812, 375]]) {
    const aba = await abrirAba(navegador, w, h);
    await pronto(aba);
    const registros = [];
    let anterior;
    for (const t of [0, 0.33, 0.66, 1]) {
      await aba.avaliar(`window.__telaLab.definir(${t})`);
      const amostra = await aba.avaliar('window.__telaLab.amostra()');
      const pixels = medir(amostra);
      const atual = await aba.avaliar(estado);
      const diff = anterior ? diferenca(anterior, amostra) : null;
      registros.push({ t, pagina: atual.info.pagina, bytes: atual.info.bytes, larguraTextura: atual.info.largura,
        chamadas: atual.chamadas, triangulos: atual.triangulos, pixels, diferenca: diff, ...await captura(aba, `${w}x${h}-t${t}`) });
      exigir(pixels.variancia > 100, `${w}x${h} t=${t}: região do telão vazia`);
      exigir(diff === null || diff > 1, `${w}x${h} t=${t}: página não mudou nos pixels`);
      exigir(atual.chamadas <= 6, `${w}x${h}: mais de 6 draw calls`);
      exigir(atual.info.largura === (w < 600 ? 720 : 1440), `${w}x${h}: qualidade errada`);
      exigir(atual.info.bytes === bytesDist(atual.info.largura), `${w}x${h}: bytes de textura não batem com dist/`);
      anterior = amostra;
    }
    exigir(new Set(registros.map(r => r.pagina)).size === 4, `${w}x${h}: não trocou as quatro páginas`);
    await aba.avaliar('window.__telaLab.definir(0.235)');
    const transicao = await aba.avaliar(`${estado}.info.mistura`);
    exigir(transicao > 0 && transicao < 1, 'Crossfade não detectado');
    await aba.avaliar('window.__telaLab.definir(0)');
    const inicio = await aba.avaliar('window.__telaLab.amostra()');
    await aba.avaliar('window.__telaLab.definir(0.15)');
    const rolagem = diferenca(inicio, await aba.avaliar('window.__telaLab.amostra()'));
    exigir(rolagem > 1, `${w}x${h}: textura não rolou dentro da página`);
    const estrutura = await aba.avaliar(`({ noindex: document.querySelector('meta[name="robots"]').content,
      overflow: document.documentElement.scrollWidth > innerWidth, erros: window.__errosTela })`);
    exigir(estrutura.noindex === 'noindex' && !estrutura.overflow && !estrutura.erros.length, `${w}x${h}: estrutura/console inválidos`);
    resumo.telas[`${w}x${h}`] = { registros, transicao, diferencaRolagem: rolagem, ...estrutura };
    if (w === 1440) {
      resumo.desempenho.swiftshader = await aba.avaliar('window.__telaLab.desempenho()');
      // A guarda responde à própria mediana medida no SwiftShader, não a um prazo de hardware.
      const p = resumo.desempenho.swiftshader;
      exigir(p.guarda === (p.p50 > 50 ? 'reduzir' : 'manter'), 'Guarda SwiftShader inconsistente');
      await aba.avaliar(`window.__rafOriginal = requestAnimationFrame; window.requestAnimationFrame = cb => window.__rafOriginal(() => setTimeout(() => cb(performance.now()), 90));`);
      resumo.desempenho.lento = await aba.avaliar('window.__telaLab.desempenho()');
      await aba.avaliar('window.requestAnimationFrame = window.__rafOriginal');
      exigir(resumo.desempenho.lento.p50 >= 85 && resumo.desempenho.lento.guarda === 'reduzir', 'Atraso injetado não acionou guarda');
      resumo.descarte = await aba.avaliar('window.__telaLab.ciclos()');
      exigir(JSON.stringify(resumo.descarte.base) === JSON.stringify(resumo.descarte.inicial), 'Memória não voltou ao estado anterior à montagem');
      for (const ciclo of resumo.descarte.ciclos) {
        exigir(JSON.stringify(ciclo.depois) === JSON.stringify(resumo.descarte.base), 'Memória não voltou à base');
        exigir(ciclo.carregado.textures >= ciclo.depois.textures + 4, 'Ciclo não carregou as quatro texturas');
      }
      await aba.avaliar('window.__telaLab.descartar()');
      resumo.descarte.final = await aba.avaliar(estado);
      resumo.descarte.bitmaps = await aba.avaliar('window.__contarBitmaps()');
      exigir(resumo.descarte.final.canvases === 0 && bitmapsOk(resumo.descarte.bitmaps), 'Descarte deixou canvas/bitmap');
    }
    await aba.fechar();
  }
  {
    const aba = await navegador.aba();
    await aba.tamanho(1440, 900);
    await aba.ir('/teste-3d/lab/tela/?t=0.66');
    await aba.esperar('!!window.__telaLab');
    await pronto(aba);
    resumo.parametroT = await aba.avaliar(`${estado}.info`);
    exigir(resumo.parametroT.progresso === 0.66 && resumo.parametroT.pagina === '/agentes/', 'Parâmetro ?t= não controlou a tela');
    await aba.fechar();
  }
  for (const caso of ['semWebGL2', 'assetBloqueado', 'reduzidoAntes', 'reduzidoDepois', 'contextoPerdido', 'semJs', 'descarteDuranteCarga']) {
    const aba = await navegador.aba();
    await aba.tamanho(1440, 900);
    await aba.cdp('Page.addScriptToEvaluateOnNewDocument', { source: contador });
    if (caso === 'semWebGL2') await aba.cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'window.WebGL2RenderingContext = undefined;' });
    // Bloqueia só as texturas do telão (1440 px); a imagem estática de 720 px continua servindo de alternativa.
    if (caso === 'assetBloqueado') { await aba.cdp('Network.enable'); await aba.cdp('Network.setBlockedURLs', { urls: ['*site-*-1440.webp'] }); }
    if (caso === 'reduzidoAntes') await aba.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    if (caso === 'semJs') await aba.cdp('Emulation.setScriptExecutionDisabled', { value: true });
    if (caso === 'descarteDuranteCarga') await aba.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `const original = window.createImageBitmap; window.createImageBitmap = async (...a) => { const b = await original(...a); await new Promise(r => setTimeout(r, 800)); return b; };` });
    await aba.ir('/teste-3d/lab/tela/');
    if (caso === 'semJs') {
      resumo.falhasDeCarga[caso] = await aba.avaliar(`({ canvas: document.querySelectorAll('canvas').length, titulo: document.querySelector('h1').textContent, imagem: document.images[0].naturalWidth })`);
      exigir(resumo.falhasDeCarga[caso].canvas === 0 && resumo.falhasDeCarga[caso].imagem > 0, 'Sem JS: alternativa ausente');
    } else {
      await aba.esperar('!!window.__telaLab');
      if (caso === 'descarteDuranteCarga') {
        // Descarta com o primeiro bitmap já decodificado e ainda preso no atraso de 800 ms: ele chega depois do descarte.
        await aba.esperar('window.__contarBitmaps().criados > 0');
        await aba.avaliar('window.__telaLab.descartar()');
        await aba.esperar('window.__contarBitmaps().umaVez > 0');
      } else if (['semWebGL2', 'assetBloqueado'].includes(caso)) {
        // O estado inicial já é 'estatico': espera a falha acontecer de fato.
        await aba.esperar(`${estado}.falhas > 0`);
      } else if (['reduzidoDepois', 'contextoPerdido'].includes(caso)) {
        await pronto(aba);
        if (caso === 'contextoPerdido') await aba.avaliar('window.__telaLab.perderContexto()');
        else await aba.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      }
      await aba.esperar(`${estado}.estado === 'estatico'`);
      await aba.esperar('document.images[0].complete');
      const r = resumo.falhasDeCarga[caso] = { ...await aba.avaliar(estado), bitmaps: await aba.avaliar('window.__contarBitmaps()'), erros: await aba.avaliar('window.__errosTela'),
        alternativa: await aba.avaliar(`({ largura: document.images[0].naturalWidth, visivel: getComputedStyle(document.images[0]).visibility })`) };
      exigir(r.canvases === 0 && !r.erros.length, `${caso}: canvas ou exceção residual`);
      exigir(r.alternativa.largura > 0 && r.alternativa.visivel === 'visible', `${caso}: imagem estática ausente`);
      if (['semWebGL2', 'assetBloqueado', 'contextoPerdido'].includes(caso)) exigir(r.falhas === 1, `${caso}: aoFalhar não foi chamado uma vez`);
      if (caso === 'reduzidoAntes') exigir(r.falhas === 0 && r.bitmaps.criados === 0, 'Movimento reduzido: carregou texturas');
      if (caso === 'descarteDuranteCarga') exigir(r.bitmaps.criados === 1 && r.info.texturas === 0, 'Descarte na carga: bitmap atrasado virou textura ou carga seguiu');
      if (r.bitmaps.criados) exigir(bitmapsOk(r.bitmaps), `${caso}: bitmap sem fechar`);
    }
    await aba.fechar();
  }
  // Controle negativo em uma cópia do build: substitui as oito páginas por WebP preto.
  const copia = mkdtempSync(join(tmpdir(), 'rov-tela-negativo-'));
  const aba = await abrirAba(navegador);
  const preto = await aba.avaliar(`(() => { const c = document.createElement('canvas'); c.width = 1440; c.height = 4096; const x = c.getContext('2d'); x.fillRect(0,0,c.width,c.height); return c.toDataURL('image/webp').split(',')[1]; })()`);
  await aba.fechar();
  cpSync(dist, copia, { recursive: true });
  for (const nome of NOMES) for (const w of [720, 1440]) writeFileSync(join(copia, `media/viagem/site-${nome}-${w}.webp`), Buffer.from(preto, 'base64'));
  let negativo;
  try {
    negativo = await abrirNavegador('swiftshader', copia);
    const aba = await abrirAba(negativo); await pronto(aba);
    const amostra = await aba.avaliar('window.__telaLab.amostra()');
    const pixels = medir(amostra);
    const foto = await captura(aba, 'controle-negativo');
    await aba.avaliar('window.__telaLab.definir(0.33)');
    const diff = diferenca(amostra, await aba.avaliar('window.__telaLab.amostra()'));
    // As mesmas regras dos registros acima: variância > 100 e diferença entre t consecutivos > 1.
    resumo.controleNegativo = { pixels, diferenca: diff, sondaVarianciaRejeitou: pixels.variancia <= 100, sondaDiferencaRejeitou: diff <= 1, ...foto };
    exigir(resumo.controleNegativo.sondaVarianciaRejeitou, 'Sonda aceitou telão preto');
    exigir(resumo.controleNegativo.sondaDiferencaRejeitou, 'Sonda de diferença aceitou telão preto');
  } finally { await negativo?.fechar(); rmSync(copia, { recursive: true, force: true }); }
  await navegador.fechar(); navegador = null;
  navegador = await abrirNavegador('hardware');
  const hardware = await abrirAba(navegador); await pronto(hardware);
  resumo.desempenho.hardware = await hardware.avaliar('window.__telaLab.desempenho()');
  await hardware.avaliar('window.__telaLab.definir(0.5)');
  resumo.desempenho.hardware.pixels = medir(await hardware.avaliar('window.__telaLab.amostra()'));
  resumo.desempenho.hardware.captura = await captura(hardware, 'hardware-1440x900-t0.5');
  resumo.desempenho.hardware.info = await hardware.avaliar(`${estado}.info`);
  exigir(resumo.desempenho.hardware.pixels.variancia > 100, 'Hardware: região do telão vazia');
  exigir(!/swiftshader|llvmpipe/i.test(resumo.desempenho.hardware.renderer), 'Hardware usou software');
  exigir(resumo.desempenho.hardware.chamadas <= 6, 'Hardware excedeu draw calls');
} catch (e) { falhas.push(e.stack || String(e)); }
finally { try { await navegador?.fechar(); } catch (e) { falhas.push(String(e)); } }
// Notas humanas opcionais, preenchidas somente após abrir as capturas.
const indice = process.argv.indexOf('--inspecao');
if (indice >= 0) {
  // Cada nota guarda o sha256 da captura que foi aberta; aqui se confere se esta rodada gerou a mesma imagem.
  const notas = JSON.parse(readFileSync(process.argv[indice + 1], 'utf8'));
  const atuais = new Map();
  for (const [vp, tela] of Object.entries(resumo.telas)) for (const r of tela.registros) atuais.set(`${vp}-t${r.t}`, r.sha256);
  if (resumo.controleNegativo?.sha256) atuais.set('controle-negativo', resumo.controleNegativo.sha256);
  if (resumo.desempenho.hardware?.captura) atuais.set('hardware-1440x900-t0.5', resumo.desempenho.hardware.captura.sha256);
  for (const [chave, nota] of Object.entries(notas)) {
    resumo.inspecaoVisual[chave] = { ...nota, capturasIguais: Object.fromEntries(Object.entries(nota.capturas ?? {}).map(([c, sha]) => [c, atuais.get(c) === sha])) };
    exigir(Object.values(resumo.inspecaoVisual[chave].capturasIguais).every(Boolean), `inspecaoVisual ${chave}: nota escrita para outra captura`);
  }
}
resumo.falhas = falhas;
resumo.ok = falhas.length === 0;
writeFileSync(join(pasta, 'resumo.json'), JSON.stringify(resumo, null, 2));
process.stdout.write(JSON.stringify(resumo, null, 2) + '\n', () => process.exit(resumo.ok ? 0 : 1));
