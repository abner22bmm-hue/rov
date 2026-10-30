#!/usr/bin/env node
// Portão da viagem (/teste-3d/viagem/ e, na etapa `home`, a home /, que é a mesma viagem): servidor próprio sobre dist/, Chrome com perfil temporário, SwiftShader
// e, sem ROV_SEM_GPU=1, uma rodada de hardware (--use-angle=d3d11 --ignore-gpu-blocklist).
// Medidas de enquadramento, cartões e carga usam ?verificar=1&manual=1&qualidade=alto (laço congelado, nível fixo);
// o desempenho roda com o laço e a guarda reais. Sem argumentos a inspeção visual fica "pendente" (não reprova as
// medidas) e a rodada grava um modelo de notas com os hashes das folhas. Depois de abrir as folhas:
//   node scripts/check-viagem.mjs --notas <notas.json>
// confere as notas contra os hashes da rodada que elas citam ("rodada": caminho do resumo.json) e grava a inspeção
// nesse resumo, sem repetir as medidas.
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { dist } from './lib/navegador.mjs';
// ponytail: o abrir() de lib/navegador.mjs força --disable-gpu e não tem os modos SwiftShader/hardware que a viagem
// precisa (WebGL2); o Chrome com esses modos, prazo em toda chamada CDP e limpeza do perfil vem do capturador do telão.
import { abrirNavegador } from './capturar-site-viagem.mjs';
import { ESTACOES, MUNDO, TRECHOS, TRILHA_TELAS, ORCAMENTO, GUARDA_MS, trechoDe } from '../src/scripts/viagem/roteiro.js';

function validarNotas(notas) {
  const divergencias = [];
  if (!notas?.rodada || !existsSync(notas.rodada)) return { ok: false, divergencias: ['Notas sem "rodada" (resumo.json) existente'] };
  const rodada = JSON.parse(readFileSync(notas.rodada, 'utf8'));
  const conferidas = {};
  for (const folha of rodada.folhasInspecao ?? []) {
    const n = notas.folhas?.[folha.arquivo];
    const atual = existsSync(folha.arquivo) ? hash(readFileSync(folha.arquivo)) : null;
    if (atual !== folha.sha256) divergencias.push(`Folha alterada desde a rodada: ${folha.arquivo}`);
    if (!n || n.sha256 !== atual) divergencias.push(`Hash da nota diverge: ${folha.arquivo}`);
    if (typeof n?.nota !== 'string' || n.nota.length < 40 || /pendente/i.test(n.nota)) divergencias.push(`Nota ausente ou curta: ${folha.arquivo}`);
    conferidas[folha.arquivo] = { sha256: atual, nota: n?.nota ?? null };
  }
  if (!rodada.folhasInspecao?.length) divergencias.push('Rodada sem folhas de inspeção');
  return { ok: divergencias.length === 0, rodada, conferidas, divergencias };
}
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
const hash = (dados) => createHash('sha256').update(dados).digest('hex');
const indiceNotas = process.argv.indexOf('--notas');
if (indiceNotas >= 0) {
  const arquivo = process.argv[indiceNotas + 1];
  const notas = JSON.parse(readFileSync(arquivo, 'utf8'));
  const resultado = validarNotas(notas);
  // Controle negativo da conferência: a mesma nota com um hash trocado precisa ser recusada.
  const primeira = Object.keys(notas.folhas ?? {})[0];
  const adulteradas = structuredClone(notas);
  if (primeira) adulteradas.folhas[primeira].sha256 = '0'.repeat(64);
  const negativo = validarNotas(adulteradas);
  const resumo = resultado.rodada ?? {};
  resumo.inspecaoVisual = { estado: resultado.ok && !negativo.ok ? 'conferida' : 'divergente', notas: arquivo,
    metodo: notas.metodo ?? null, folhas: resultado.conferidas ?? {}, divergencias: resultado.divergencias,
    controleNegativo: { hashTrocado: primeira ?? null, rejeitou: !negativo.ok } };
  resumo.okInspecao = resultado.ok && !negativo.ok;
  if (resumo.sumario) resumo.sumario.inspecaoVisual = resumo.inspecaoVisual.estado;
  if (resultado.rodada) writeFileSync(notas.rodada, JSON.stringify(resumo, null, 2));
  process.stdout.write(JSON.stringify(resumo, null, 2) + '\n');
  process.exit(resumo.ok && resumo.okInspecao ? 0 : 1);
}

const TELAS = [[1440, 900], [1366, 768], [768, 1024], [375, 812], [812, 375]];
// Progresso p a uma fração f de um trecho; os p do portão saem do roteiro, nunca de números soltos (a trilha cresce
// quando entra um trecho novo). P_TELA_FIM é o último instante do telão (p = 1 já é o fim da vitrine).
const ate = (nome, f) => TRECHOS[nome][0] + (TRECHOS[nome][1] - TRECHOS[nome][0]) * f;
const P_TRAVESSIA = ate('travessia', .4), P_SALA = ate('travessia', .5), P_TELA_FIM = TRECHOS.tela[1] - 1e-4;
// Porta aberta e câmera ainda do lado de fora, diante do vão: é onde o véu aditivo e a luz do vão enchem o quadro de âmbar e
// estouram sem pós-processamento. No meio do vão (P_TRAVESSIA) a sala, agora uma galeria escura, não estoura nem sem as compensações.
const P_VAO = ate('travessia', .05);
const T_VITRINE = [.06, .18, .4, .6, .72, .88, 1];
const ROTA = '/teste-3d/viagem/';
const CONSULTA = '?verificar=1&manual=1&qualidade=alto';
const pasta = mkdtempSync(join(tmpdir(), 'rov-viagem-'));
const iniciado = Date.now();
const falhas = [];
const resumo = { pagina: ROTA, pasta, gpu: process.env.ROV_SEM_GPU === '1' ? 'pulada: sem GPU' : 'solicitada',
  build: { paginaSha256: hash(readFileSync(join(dist, 'teste-3d/viagem/index.html'))), checkSha256: hash(readFileSync(new URL(import.meta.url))) },
  orcamento: ORCAMENTO, telas: {}, carga: [], falhasPrevistas: {}, descarte: [], desempenho: {}, controlesNegativos: {}, inspecaoVisual: {}, falhas };
const exigir = (ok, msg) => { if (!ok) falhas.push(msg); return Boolean(ok); };
let navegador, negativo, servidorLento, navEstatico;
let pedidosLentos = 0;
const abertos = new Set();
const INSTRUMENTAR = `(() => {
  window.__erros = []; window.__rede = []; window.__bitmaps = []; window.__cls = 0;
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch {}
  addEventListener('error', e => window.__erros.push(e.message));
  addEventListener('unhandledrejection', e => window.__erros.push(String(e.reason)));
  const erro = console.error; console.error = (...a) => { window.__erros.push(a.join(' ')); erro(...a); };
  const criar = window.createImageBitmap, fechar = ImageBitmap.prototype.close;
  window.createImageBitmap = async (...a) => { const b = await criar(...a); window.__bitmaps.push({ b, n: 0 }); return b; };
  ImageBitmap.prototype.close = function() { const r = window.__bitmaps.find(r => r.b === this); if (r) r.n++; return fechar.call(this); };
  const buscar = window.fetch;
  window.fetch = (...a) => { window.__rede.push({ url: String(a[0]), inicio: performance.now() }); return buscar(...a); };
  window.__bitmapsInfo = () => ({ criados: window.__bitmaps.length, abertos: window.__bitmaps.filter(r => r.n === 0).length, repetidos: window.__bitmaps.filter(r => r.n > 1).length, umaVez: window.__bitmaps.filter(r => r.n === 1).length });
})();`;
const bitmapsOk = (b) => b.criados > 0 && b.abertos === 0 && b.repetidos === 0 && b.umaVez === b.criados;
const memoriaOk = (r) => r.memoria.geometries === 0 && r.memoria.textures === 0 && r.canvas === 0 && bitmapsOk(r.bitmaps);
const orcamentoOk = (r, fator = 1) => r.calls > 0 && r.calls <= ORCAMENTO.chamadas * fator && r.triangles > 0 && r.triangles <= ORCAMENTO.triangulos * fator;
const quantil = (a, q) => [...a].sort((a, b) => a - b)[Math.min(a.length - 1, Math.floor(a.length * q))] ?? null;
async function esperar(a, expressao, ms = 45000) {
  const fim = Date.now() + ms;
  while (Date.now() < fim) { if (await a.avaliar(expressao)) return; await dormir(100); }
  throw new Error(`Tempo esgotado: ${expressao}`);
}
async function abrir(w = 1440, h = 900, { nav = navegador, rota = ROTA, antes = '', consulta = CONSULTA, semJs = false, reduzido = false, pronto = true, bloquear = [], cache = false, dpr = 1, semBarras = false } = {}) {
  const a = await nav.aba(); abertos.add(a);
  await a.tamanho(w, h);
  if (dpr !== 1) await a.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: false });
  if (semBarras) await a.cdp('Emulation.setScrollbarsHidden', { hidden: true });
  await a.cdp('Network.enable');
  await a.cdp('Network.setCacheDisabled', { cacheDisabled: !cache });
  if(bloquear.length)await a.cdp('Network.setBlockedURLs',{urls:bloquear});
  await a.cdp('Page.addScriptToEvaluateOnNewDocument', { source: INSTRUMENTAR + antes });
  if (semJs) await a.cdp('Emulation.setScriptExecutionDisabled', { value: true });
  if (reduzido) await a.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await a.ir(rota + consulta);
  if (!semJs) await esperar(a, '!!window.__viagem');
  if (pronto) {
    await esperar(a, 'window.__viagem.info().estado === "pronto" || window.__viagem.info().encerrado');
    const e = await a.avaliar('window.__viagem.info()');
    if (e.estado !== 'pronto') throw new Error(`Viagem não iniciou ${w}x${h}: ${JSON.stringify(e)}`);
  }
  return a;
}
async function fechar(a) { abertos.delete(a); await a.fechar(); }
async function foto(a, nome) {
  const { data } = await a.cdp('Page.captureScreenshot', { format: 'png' });
  const dados = Buffer.from(data, 'base64'), arquivo = join(pasta, nome + '.png');
  writeFileSync(arquivo, dados);
  return { arquivo, sha256: hash(dados) };
}
async function ir(a, p, carregar = true) {
  await a.avaliar(`window.__viagem.progresso(${p})`);
  if (carregar) await a.avaliar('window.__viagemCena.esperarCargas()');
  await a.avaliar('window.__viagemCena.avancar()');
}
function png(buf) {
  let o = 8, w, h, bpp; const idat = [];
  while (o < buf.length) {
    const n = buf.readUInt32BE(o), tipo = buf.toString('ascii', o + 4, o + 8), d = buf.subarray(o + 8, o + 8 + n);
    if (tipo === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bpp = d[9] === 6 ? 4 : 3; if (d[8] !== 8 || ![2, 6].includes(d[9])) throw new Error('PNG inválido'); }
    if (tipo === 'IDAT') idat.push(d);
    o += n + 12;
  }
  const bruto = inflateSync(Buffer.concat(idat)), linha = w * bpp, px = Buffer.alloc(h * linha);
  for (let y = 0; y < h; y++) for (let x = 0; x < linha; x++) {
    const k = y * linha + x, filtro = bruto[y * (linha + 1)], a = x >= bpp ? px[k - bpp] : 0, b = y ? px[k - linha] : 0, c = y && x >= bpp ? px[k - linha - bpp] : 0;
    let v = bruto[y * (linha + 1) + x + 1];
    if (filtro === 1) v += a;
    if (filtro === 2) v += b;
    if (filtro === 3) v += (a + b) >> 1;
    if (filtro === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
    px[k] = v & 255;
  }
  return { w, h, bpp, px };
}
function pixels(f, excluir = []) {
  const { w, h, bpp, px } = png(readFileSync(f));
  let claros = 0, ambar = 0, total = 0, saturados = 0, canal255 = 0, luminosos = 0;
  for (let y = 80; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    if (x < 200 && y < 150) continue;
    if (excluir.some(r => x >= r.x && x < r.right && y >= r.y && y < r.bottom)) continue;
    const i = (y * w + x) * bpp, r = px[i], g = px[i + 1], b = px[i + 2]; total++;
    if (r > 65 && g > 55 && b > 40) claros++;
    if (r > 245 && g > 245 && b > 245) saturados++;
    if (r === 255 || g === 255 || b === 255) canal255++;
    if (.2126 * r + .7152 * g + .0722 * b > 200) luminosos++;
    if (r > 110 && r - b > 55 && g > r * .35 && g < r * .92) ambar++;
  }
  return { claros, ambar, total, fracaoSaturada: saturados / total, fracaoCanal255: canal255 / total, fracaoLuminosa: luminosos / total,
    passou: claros >= 80 && ambar >= 8 };
}
function diferenca(f1, f2) {
  const a = png(readFileSync(f1)), b = png(readFileSync(f2)); let n = 0;
  for (let i = 0; i < a.px.length; i += a.bpp) if (Math.max(...[0, 1, 2].map(k => Math.abs(a.px[i + k] - b.px[i + k]))) > 12) n++;
  return n;
}
// Região interna do telão, projetada pela mesma câmera; exclui o cartão HTML e as bordas da moldura.
const REGIAO_TELA = `(() => {
  const { camera } = window.__viagemCena.objetos();
  const [cx,cy,cz] = ${JSON.stringify(MUNDO.tela.posicao)};
  const projetar = (x,y) => { const v=camera.position.clone().set(cx+x,cy+y,cz).project(camera); return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]; };
  const a=projetar(-5.6,2.2), b=projetar(5.6,-2.2);
  return {x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),right:Math.max(a[0],b[0]),bottom:Math.max(a[1],b[1])};
})()`;
function conteudoTela(arquivo, regiao, cartao) {
  const { w,h,bpp,px } = png(readFileSync(arquivo));
  let soma=0, quadrados=0, amostras=0;
  for(let y=Math.max(80,Math.ceil(regiao.y));y<Math.min(h,regiao.bottom);y+=2) {
    for(let x=Math.max(0,Math.ceil(regiao.x));x<Math.min(w,regiao.right);x+=2) {
      if(x>=cartao.x&&x<cartao.right&&y>=cartao.y&&y<cartao.bottom)continue;
      const i=(y*w+x)*bpp, l=px[i]*.2126+px[i+1]*.7152+px[i+2]*.0722;
      soma+=l;quadrados+=l*l;amostras++;
    }
  }
  const variancia=amostras?quadrados/amostras-(soma/amostras)**2:0;
  return {regiao,amostras,variancia,passou:amostras>100&&variancia>100};
}
// Contraste calculado a partir das cores efetivas; os cartões têm fundo opaco.
const CARTAO = `(() => {
  const c = document.querySelector('.cartao.atual') ?? document.querySelector('.cartao');
  const caixa = c.querySelector('.cartao__texto'), r = caixa.getBoundingClientRect();
  const rgb = s => s.match(/[\\d.]+/g).slice(0,3).map(Number);
  const lum = s => rgb(s).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((s,v,i) => s + v * [.2126,.7152,.0722][i],0);
  const fundo = getComputedStyle(caixa).backgroundColor;
  const elementos = [...caixa.querySelectorAll('h1,h2,p,a')];
  const contrastes = elementos.map(el => {
    const css = getComputedStyle(el), bg = css.backgroundColor;
    const a = lum(css.color), b = lum(bg === 'rgba(0, 0, 0, 0)' ? fundo : bg);
    return { texto: el.textContent.trim(), cor: css.color, fundo: bg, contraste: (Math.max(a,b)+.05)/(Math.min(a,b)+.05) };
  });
  return { id: c.dataset.cartao, opacidade: Number(getComputedStyle(c).opacity), x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height,
    cabe: r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
    contrasteMinimo: Math.min(...contrastes.map(c => c.contraste)), contrastes };
})()`;
const enquadrado = (e, c, w, h) => [e.enquadramento, e.peito].every(([x, y, z]) => x > 8 && x < w - 8 && y > 70 && y < h - 8 && z > -1 && z < 1 && !(x >= c.x && x <= c.right && y >= c.y && y <= c.bottom))
  && Math.hypot(e.enquadramento[0] - e.peito[0], e.enquadramento[1] - e.peito[1]) >= 28;
const cartaoOk = c => c.cabe && c.opacidade >= .95 && c.contrasteMinimo >= 4.5;
// Travessia: luz do vão apagada perto da câmera e no máximo 3% dos pixels com algum canal em 255.
const travessiaOk = (luz, m) => luz < .2 && m.fracaoSaturada < .15 && m.fracaoCanal255 < .03;
// Diante do vão aberto a luz da porta está acesa de propósito: só os pixels contam (a mesma fração de canal em 255).
const vaoOk = (m) => m.fracaoSaturada < .15 && m.fracaoCanal255 < .03;
// Oclusão do telão: retângulo projetado da Rematrícula (caixa da malha com a pose atual) e das barras de luz da
// estação dela contra o retângulo projetado do telão; fração da área do telão coberta.
const OCLUSAO = `(() => {
  const { camera, cena, estacoes, tela } = window.__viagemCena.objetos();
  const V = camera.position.constructor, M = camera.matrixWorld.constructor, v = new V(), m = new M();
  const vazio = () => ({ x: Infinity, y: Infinity, right: -Infinity, bottom: -Infinity });
  const somar = (r, p) => { v.copy(p).project(camera); const x = (v.x + 1) * innerWidth / 2, y = (1 - v.y) * innerHeight / 2;
    r.x = Math.min(r.x, x); r.y = Math.min(r.y, y); r.right = Math.max(r.right, x); r.bottom = Math.max(r.bottom, y); };
  const caixa = (r, b, matriz) => { for (let i = 0; i < 8; i++) somar(r, v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(matriz)); };
  const visivel = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const tl = vazio(); const [a, b] = [[-8, -4.5], [8, 4.5]];
  for (const [x, y] of [[a[0], a[1]], [a[0], b[1]], [b[0], a[1]], [b[0], b[1]]]) somar(tl, tela.raiz.localToWorld(new V(x, y, 0)));
  const area = (r) => Math.max(0, r.right - r.x) * Math.max(0, r.bottom - r.y);
  const corte = (r) => ({ x: Math.max(0, r.x), y: Math.max(0, r.y), right: Math.min(innerWidth, r.right), bottom: Math.min(innerHeight, r.bottom) });
  const telaR = corte(tl), areaTela = area(telaR);
  const cobre = (r) => area({ x: Math.max(r.x, telaR.x), y: Math.max(r.y, telaR.y), right: Math.min(r.right, telaR.right), bottom: Math.min(r.bottom, telaR.bottom) }) / Math.max(1, areaTela);
  const robo = vazio(), raiz = estacoes[3].robo.raiz, roboVisivel = visivel(raiz) && raiz.children.length > 0;
  if (roboVisivel) raiz.traverse((o) => { if (!o.isMesh || !visivel(o)) return;
    if (o.isSkinnedMesh) { o.computeBoundingBox(); caixa(robo, o.boundingBox, o.matrixWorld); }
    else { o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); caixa(robo, o.geometry.boundingBox, o.matrixWorld); } });
  let barras = vazio(), nBarras = 0;
  cena.traverse((o) => { if (!o.isInstancedMesh || o.geometry.parameters?.height !== 2.9 || !visivel(o)) return;
    o.geometry.boundingBox ?? o.geometry.computeBoundingBox();
    for (const k of [6, 7]) { o.getMatrixAt(k, m); m.premultiply(o.matrixWorld); caixa(barras, o.geometry.boundingBox, m); nBarras++; } });
  return { telaVisivel: visivel(tela.raiz), tela: telaR, areaTela, robo: roboVisivel ? robo : null, barras: nBarras ? barras : null,
    roboCobre: roboVisivel ? cobre(robo) : 0, barrasCobrem: nBarras ? cobre(barras) : 0 };
})()`;
const oclusaoOk = (o) => o.telaVisivel && o.areaTela > 1000 && o.roboCobre < .005 && o.barrasCobrem < .005;
async function folha(a, nome, fotos, nav = navegador) {
  const dados = fotos.map(f => ({ legenda: f.legenda, data: 'data:image/png;base64,' + readFileSync(f.arquivo).toString('base64') }));
  const b = await nav.aba(); abertos.add(b);
  await b.tamanho(900, 800);
  const data = await b.avaliar(`(async () => {
    const fotos = ${JSON.stringify(dados)};
    const imagens = await Promise.all(fotos.map(f => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = f.data; })));
    const w = 300, hs = imagens.map(i => Math.round(i.height*w/i.width)+28), altura = Math.max(...hs);
    const c=document.createElement('canvas'); c.width=900; c.height=Math.ceil(imagens.length/3)*altura;
    const ctx=c.getContext('2d'); ctx.fillStyle='#17140f'; ctx.fillRect(0,0,c.width,c.height); ctx.font='15px sans-serif';
    imagens.forEach((i,n) => { const x=n%3*w,y=Math.floor(n/3)*altura; ctx.fillStyle='#f6f1e7';ctx.fillText(fotos[n].legenda,x+8,y+20);ctx.drawImage(i,x,y+28,w,hs[n]-28); });
    return c.toDataURL('image/png').split(',')[1];
  })()`);
  await fechar(b);
  const arquivo = join(pasta, nome + '.png'), buf = Buffer.from(data, 'base64'); writeFileSync(arquivo, buf);
  return { arquivo, sha256: hash(buf) };
}
async function normal() {
  for (const [w, h] of TELAS) {
    const vp = `${w}x${h}`; process.stderr.write(`Viagem ${vp}\n`);
    const a = await abrir(w, h), r = resumo.telas[vp] = { ida: [], volta: [] };
    await a.avaliar('window.__viagemCena.esperarCargas()');
    const fotos = [];
    for (const p of [0, P_TRAVESSIA, P_SALA, ...ESTACOES.map(e => ate(e.id, .76)), ate('tela', .35), ate('tela', .65), P_TELA_FIM, ...T_VITRINE.map(t => ate('vitrine', t))]) {
      await ir(a, p);
      const emVitrine = p >= TRECHOS.vitrine[0], tv = emVitrine ? (p - TRECHOS.vitrine[0]) / (TRECHOS.vitrine[1] - TRECHOS.vitrine[0]) : 0;
      const info = await a.avaliar('window.__viagemCena.info()'), cartao = await a.avaliar(CARTAO);
      const captura = await foto(a, `${vp}-ida-${p.toFixed(4)}`);
      const medida = pixels(captura.arquivo, [cartao]);
      const registro = { p, progressoReal: info.alvoP, camera: info.camera, render: info.render, cartao, pixels: medida, captura };
      registro.t = emVitrine ? tv : null;
      r.ida.push(registro); fotos.push({ ...captura, legenda: p === 0 ? 'Porta / oferta' : emVitrine ? `Vitrine t = ${tv.toFixed(2)}` : p === P_TELA_FIM ? 'Telão / contato' : cartao.id });
      exigir(orcamentoOk(info.render), `${vp} p${p}: orçamento ${JSON.stringify(info.render)}`);
      exigir(medida.passou, `${vp} p${p}: render vazio`);
      // Sem cartão na travessia, no fim do telão (o cartão já saiu) e no começo da vitrine (entra com 20% do trecho).
      const comCartao = !(p > TRECHOS.travessia[0] && p < TRECHOS.atendimento[0]) && p !== P_TELA_FIM && !(emVitrine && tv < .36);
      if (comCartao) exigir(cartaoOk(cartao), `${vp} ${cartao.id}: cartão/contraste ${JSON.stringify(cartao)}`);
      const i = ESTACOES.findIndex(e => e.id === cartao.id);
      if (i >= 0 && p !== P_SALA) {
        const e = registro.robo = info.estacoes[i];
        exigir(e.carregado && e.visivel && e.destaque > .95 && e.t > .7 && e.atencao.progresso > .7, `${vp} ${e.id}: gesto/destaque não chegou`);
        exigir(enquadrado(e, cartao, w, h), `${vp} ${e.id}: cabeça/peito fora do quadro ou cobertos`);
        if (e.id === 'agenda') exigir(e.capsulaPx >= 4, `${vp}: cápsulas da Agenda menores que 4 px`);
        exigir(info.estacoes.filter(e => e.visivel).length <= 3, `${vp}: mais que estação e vizinhas`);
        await a.avaliar(`(() => { const o=window.__viagemCena.objetos();o.estacoes[${i}].robo.raiz.visible=false;o.ambiente.renderizar(); })()`);
        const sem = await foto(a, `${vp}-${e.id}-sem-robo`);
        registro.pixelsDoRobo = diferenca(captura.arquivo, sem.arquivo);
        exigir(registro.pixelsDoRobo > 100, `${vp} ${e.id}: robô ausente nos pixels`);
        await a.avaliar(`(() => { const o=window.__viagemCena.objetos();o.estacoes[${i}].robo.raiz.visible=true;o.ambiente.renderizar(); })()`);
      }
      if (p === P_TRAVESSIA) {
        const luz = await a.avaliar('window.__viagemCena.objetos().porta.luzes()[0].intensity');
        registro.luzVao = luz;
        exigir(travessiaOk(luz, medida), `${vp}: travessia estourada`);
      }
      if (p > TRECHOS.tela[0] && p <= P_TELA_FIM) {
        registro.oclusao = await a.avaliar(OCLUSAO);
        exigir(oclusaoOk(registro.oclusao), `${vp} p${p}: Rematrícula ou barras cobrindo o telão ${JSON.stringify(registro.oclusao)}`);
      }
      if (p === P_TELA_FIM) {
        registro.tela = { ...info.tela, conteudo: conteudoTela(captura.arquivo, await a.avaliar(REGIAO_TELA), cartao) };
        await a.avaliar('(()=>{const o=window.__viagemCena.objetos();o.tela.raiz.visible=false;o.ambiente.renderizar()})()');
        const sem = await foto(a, `${vp}-sem-tela`);
        registro.tela.pixelsDaTela = diferenca(captura.arquivo, sem.arquivo);
        exigir(registro.tela.conteudo.passou && registro.tela.pixelsDaTela>100 && info.tela.pagina==='/contato/', `${vp}: telão vazio ou sem chamada final`);
        await a.avaliar('(()=>{const o=window.__viagemCena.objetos();o.tela.raiz.visible=true;o.ambiente.renderizar()})()');
      }
      if (emVitrine) {
        const v = registro.vitrine = info.vitrine;
        // O telão apaga no começo da vitrine: fechado (e invisível) a partir de 15% do trecho.
        if (tv >= .18) exigir(!(await a.avaliar('window.__viagemCena.objetos().tela.raiz.visible')), `${vp} vitrine t=${tv}: telão ainda aceso`);
        if (tv >= .18) {
          // A vitrine aparece nos pixels: o mesmo quadro sem ela tem de diferir.
          await a.avaliar('(()=>{const o=window.__viagemCena.objetos();o.vitrine.raiz.visible=false;o.ambiente.renderizar()})()');
          const sem = await foto(a, `${vp}-vitrine-${tv.toFixed(2)}-sem`);
          registro.pixelsDaVitrine = diferenca(captura.arquivo, sem.arquivo);
          await a.avaliar('(()=>{const o=window.__viagemCena.objetos();o.vitrine.raiz.visible=true;o.ambiente.renderizar()})()');
          exigir(registro.pixelsDaVitrine > 1000, `${vp} vitrine t=${tv}: vitrine ausente nos pixels (${registro.pixelsDaVitrine})`);
        }
        exigir(v.pronto && v.texturas === 2 && v.visivel, `${vp} vitrine t=${tv}: sem capturas reais ${JSON.stringify({ pronto: v.pronto, texturas: v.texturas })}`);
        // Montagem pela rolagem: os blocos entram aos poucos (nenhum no começo, todos no fim) e a página vira a captura.
        if (tv < .3) exigir(v.blocosMontados === 0, `${vp} vitrine t=${tv}: blocos já montados`);
        if (tv >= .72) exigir(v.blocosMontados === v.blocos && v.revelado <= (tv >= .88 ? 1 : 1), `${vp} vitrine t=${tv}: montagem incompleta ${v.blocosMontados}/${v.blocos}`);
        if (tv === .4 || tv === .6) exigir(v.blocosMontados > 0 && v.blocosMontados < v.blocos, `${vp} vitrine t=${tv}: montagem não está em andamento (${v.blocosMontados}/${v.blocos})`);
        if (tv >= .88) exigir(v.revelado >= .99 && v.notebook < -.5 && v.celularY > 0, `${vp} vitrine t=${tv}: notebook e celular lado a lado não chegaram ${JSON.stringify({ revelado: v.revelado, notebook: v.notebook, celularY: v.celularY })}`);
        // Enquadramento: telas do notebook e do celular dentro do quadro e fora do cartão (quando a página já existe).
        if (tv >= .4) {
          const projetado = await a.avaliar(`(() => { const { camera } = window.__viagemCena.objetos(); const P = camera.position.constructor;
            const v = window.__viagemCena.info().vitrine.pontos;
            return Object.fromEntries(Object.entries(v).map(([k, pts]) => [k, pts.map(([x, y, z]) => { const q = new P(x, y, z).project(camera); return [(q.x + 1) * innerWidth / 2, (1 - q.y) * innerHeight / 2, q.z]; })])); })()`);
          registro.projetado = projetado;
          for (const [nome, pts] of Object.entries(projetado)) {
            if (nome === 'celular' && tv < .88) continue;
            const caixa = { x: Math.min(...pts.map(q => q[0])), y: Math.min(...pts.map(q => q[1])), right: Math.max(...pts.map(q => q[0])), bottom: Math.max(...pts.map(q => q[1])) };
            exigir(pts.every(([x, y, z]) => x > 8 && x < w - 8 && y > 70 && y < h - 8 && z > -1 && z < 1) && !cruza(caixa, cartao),
              `${vp} vitrine t=${tv}: ${nome} fora do quadro ou sob o cartão ${JSON.stringify(caixa)}`);
          }
        }
      }
    }
    for (const anterior of [...r.ida].reverse()) {
      await ir(a, anterior.p);
      const info = await a.avaliar('window.__viagemCena.info()');
      const erro = Math.hypot(...info.camera.map((n, i) => n - anterior.camera[i]));
      const c = await foto(a, `${vp}-volta-${anterior.p.toFixed(4)}`);
      const cartao = await a.avaliar(CARTAO), medida = pixels(c.arquivo, [cartao]);
      const registro = { p: anterior.p, erroCameraMetros: erro, captura: c, render: info.render, cartao, pixels: medida };
      r.volta.push(registro);
      exigir(erro < .03 && Math.abs(info.p - anterior.progressoReal) < .0001, `${vp} p${anterior.p}: câmera não reverte`);
      exigir(orcamentoOk(info.render), `${vp}: orçamento na volta`);
      exigir(medida.passou, `${vp} p${anterior.p}: render vazio na volta`);
      if(anterior.cartao&&cartaoOk(anterior.cartao))exigir(cartaoOk(cartao),`${vp} ${cartao.id}: cartão ilegível na volta`);
      if(anterior.vitrine){
        const v=registro.vitrine=info.vitrine;
        exigir(v.blocosMontados===anterior.vitrine.blocosMontados&&Math.abs(v.revelado-anterior.vitrine.revelado)<1e-3&&Math.abs(v.notebook-anterior.vitrine.notebook)<1e-3,`${vp} p${anterior.p}: vitrine não reverte (${v.blocosMontados} x ${anterior.vitrine.blocosMontados})`);
      }
      if(anterior.robo){
        const e=registro.robo=info.estacoes.find(e=>e.id===anterior.robo.id);
        exigir(e.visivel&&e.destaque>.95&&e.t>.7&&enquadrado(e,cartao,w,h),`${vp} ${e.id}: robô fora do quadro ou sem destaque na volta`);
        if(e.id==='agenda')exigir(e.capsulaPx>=4,`${vp}: Agenda ilegível na volta`);
      }
    }
    r.estrutura = await a.avaliar(`({ noindex:document.querySelector('meta[name=robots]').content, overflow:document.documentElement.scrollWidth>innerWidth,
      canvas:document.querySelectorAll('canvas').length, erros:window.__erros, rede:window.__rede,
      recursos:performance.getEntriesByType('resource').filter(e=>/\\.js|\\.glb|site-.*webp/.test(e.name)).map(e=>({url:new URL(e.name).pathname,inicio:e.startTime,fim:e.responseEnd})),
      pinturas:performance.getEntriesByType('paint').map(e=>({nome:e.name,inicio:e.startTime})), cargas:window.__viagemCena.info().cargas })`);
    exigir(!r.estrutura.overflow && r.estrutura.noindex === 'noindex' && r.estrutura.canvas === 1 && !r.estrutura.erros.length, `${vp}: estrutura/console`);
    r.estrutura.figurasOcultas = await a.avaliar(`[...document.querySelectorAll('.cartao__figura, .estacao-sala')].map(f => getComputedStyle(f).display)`);
    exigir(r.estrutura.figurasOcultas.length === 8 && r.estrutura.figurasOcultas.every((d) => d === 'none'), `${vp}: quadros fixos aparecem na viagem 3D`);
    const cs = r.estrutura.cargas.filter(c => c.evento === 'inicio');
    exigir(cs.length === 6 && cs[0].id === 'atendimento' && cs[0].p < TRECHOS.porta[1]
      && ESTACOES.slice(1).every((e,i) => cs.find(c=>c.id===e.id)?.p >= TRECHOS[ESTACOES[i].id][0])
      && cs.find(c=>c.id==='vitrine')?.p >= TRECHOS.tela[0], `${vp}: carga progressiva fora de ordem`);
    const pintura = r.estrutura.pinturas.find(p=>p.nome==='first-contentful-paint')?.inicio;
    exigir(r.estrutura.rede.filter(r=>ESTACOES.some(e=>e.glb===r.url)).every(r=>r.inicio>=cs.find(c=>ESTACOES.find(e=>e.glb===r.url).id===c.id).ms-1), `${vp}: GLB antecipado na rede`);
    const pesados=r.estrutura.recursos.filter(e=>/three|viagem3d|\\.glb/.test(e.url));
    exigir(pintura < cs[0].ms && pesados.every(e=>e.inicio>=pintura), `${vp}: 3D bloqueou primeira pintura`);
    r.folha = await folha(a, `folha-${vp}`, fotos);
    r.folhaVolta = await folha(a, `volta-${vp}`, r.volta.map(r=>({...r.captura,legenda:`Volta / p = ${r.p.toFixed(4)}`})));
    process.stderr.write(`Captura para inspeção: ${r.folha.arquivo}\n`);
    writeFileSync(join(pasta,'parcial.json'),JSON.stringify(resumo,null,2));
    await fechar(a);
  }
}
// Caminho da câmera da saída da Rematrícula até o palco: nunca mais perto do robô do que no começo, sempre se
// afastando dele na primeira metade do telão, sem solavanco (passo e variação de passo limitados) e com o robô
// saindo de quadro. Só matemática da câmera (`trajeto`), sem desenhar: 600 amostras por tamanho de tela.
async function caminho() {
  process.stderr.write('Caminho da câmera\n');
  resumo.caminho = {};
  const [rx, , rz] = ESTACOES[ESTACOES.length - 1].posicao;
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const vp = `${w}x${h}`, a = await abrir(w, h);
    await ir(a, ate('tela', .1));
    const inicio = TRECHOS.rematricula[1] - .03, n = 600;
    const ps = Array.from({ length: n + 1 }, (_, i) => inicio + (1 - inicio) * i / n);
    const tr = await a.avaliar(`window.__viagemCena.trajeto(${JSON.stringify(ps)})`);
    const dHoriz = tr.map(([x, , z]) => Math.hypot(x - rx, z - rz));
    // Distância ao corpo do robô (eixo vertical de 0 a 1,95 m).
    const dCorpo = tr.map(([x, y, z], i) => Math.hypot(dHoriz[i], Math.max(0, y - 1.95)));
    const passos = tr.slice(1).map((q, i) => Math.hypot(q[0] - tr[i][0], q[1] - tr[i][1], q[2] - tr[i][2]));
    const variacao = passos.slice(1).map((d, i) => Math.abs(d - passos[i]));
    const i0 = ps.findIndex(p => p >= TRECHOS.tela[0]), iMeio = ps.findIndex(p => p >= ate('tela', .5)), iSaida = ps.findIndex(p => p >= ate('tela', .3));
    const recuo = dCorpo.slice(i0, iMeio).every((d, i, v) => !i || d >= v[i - 1] - 1e-3);
    const cabeca = tr[iSaida].slice(6, 9), peito = tr[iSaida].slice(9, 12);
    const fora = ([x, y]) => x < 0 || x > w || y < 0 || y > h;
    const r = resumo.caminho[vp] = { amostras: tr.length, distanciaMinimaAoCorpo: Math.min(...dCorpo), distanciaNoComeco: dCorpo[i0], recuoMonotono: recuo,
      passoMaximo: Math.max(...passos), variacaoMaxima: Math.max(...variacao), cabecaEmTelaT03: cabeca, peitoEmTelaT03: peito,
      alturaMinimaSobreARematricula: Math.min(...tr.filter(([x, , z]) => Math.hypot(x - rx, z - rz) < 3).map(q => q[1])) };
    exigir(r.distanciaMinimaAoCorpo >= r.distanciaNoComeco - .02, `${vp}: câmera chega mais perto do robô que no começo da saída (${r.distanciaMinimaAoCorpo.toFixed(2)} m)`);
    exigir(recuo, `${vp}: câmera não se afasta do robô na primeira metade do telão`);
    exigir(r.passoMaximo < 0.5 && r.variacaoMaxima < 0.08, `${vp}: câmera dá solavanco (passo ${r.passoMaximo.toFixed(3)} m, variação ${r.variacaoMaxima.toFixed(3)} m)`);
    exigir(fora(cabeca) && fora(peito), `${vp}: robô ainda no quadro com 30% do telão ${JSON.stringify({ cabeca, peito })}`);
    exigir(r.alturaMinimaSobreARematricula >= 1.7, `${vp}: câmera baixa demais ao passar pela Rematrícula (${r.alturaMinimaSobreARematricula.toFixed(2)} m)`);
    await fechar(a);
  }
}
// Compara quadros com e sem o robô anterior em ambos os formatos. O controle reproduz a posição,
// mira e opacidade do caminho anterior, no mesmo instante e com os mesmos modelos carregados.
async function transicoes() {
  resumo.transicoes = {};
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const vp = `${w}x${h}`, a = await abrir(w, h), pares = resumo.transicoes[vp] = [];
    for (let i = 0; i < ESTACOES.length - 1; i++) {
      const anterior = ESTACOES[i], seguinte = ESTACOES[i + 1];
      const inicio = ate(anterior.id, .9), fim = ate(seguinte.id, .48);
      const quadros = [], antigos = [];
      for (let j = 0; j < 12; j++) {
        const p = inicio + (fim - inicio) * (j + .5) / 12;
        await ir(a, p);
        const com = await foto(a, `transicao-${vp}-${i}-${j}`);
        const visivel = await a.avaliar(`window.__viagemCena.objetos().estacoes[${i}].robo.raiz.visible`);
        let sem = com;
        if (visivel) {
          await a.avaliar(`(()=>{const o=window.__viagemCena.objetos();o.estacoes[${i}].robo.raiz.visible=false;o.ambiente.renderizar()})()`);
          sem = await foto(a, `transicao-${vp}-${i}-${j}-sem`);
        }
        quadros.push({ p, fracao: diferenca(com.arquivo, sem.arquivo) / (w * h), captura: com.arquivo });
        if (j >= 6) continue; // O trecho inicial contém a passagem do caminho antigo diante do robô.
        // A versão antiga mantinha o close até a divisa e interpolava diretamente na primeira metade
        // da estação seguinte. Reconstruímos a fórmula original, inclusive o desvio e a mira antecipada.
        await a.avaliar(`(()=>{
          const o=window.__viagemCena.objetos(), c=o.camera, e=o.estacoes[${i}], retrato=c.aspect<.8;
          const coords=${JSON.stringify(ESTACOES.map(e=>e.posicao))}, angulos=[-.55,.2,.18,.95], d=retrato?1.2:1.55;
          const pos=k=>c.position.clone().set(coords[k][0]+Math.sin(angulos[k])*d,[1.65,1.65,1.65,1.75][k],coords[k][2]+Math.cos(angulos[k])*d);
          const alvo=k=>c.position.clone().set(coords[k][0],1.55,coords[k][2]+.15);
          const suave=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
          const t=Math.max(0,Math.min(1,(${p}-${TRECHOS[seguinte.id][0]})/(${TRECHOS[seguinte.id][1]}-${TRECHOS[seguinte.id][0]})));
          const s=suave(t/.48), destino=pos(${i + 1}), recuo=destino.clone().sub(alvo(${i + 1})).setY(0).normalize().multiplyScalar(.55);
          c.position.copy(pos(${i})).lerp(destino,s);c.position.x+=Math.sin(Math.PI*s)*(${(i + 1) % 2 ? '-.65' : '.65'});
          c.position.addScaledVector(recuo,s*(1-suave((t-.45)/.55)));
          if (${p} < ${TRECHOS[seguinte.id][0]}) {
            const pt=(${p}-${TRECHOS[anterior.id][0]})/(${TRECHOS[anterior.id][1]}-${TRECHOS[anterior.id][0]});
            const r=pos(${i}).sub(alvo(${i})).setY(0).normalize().multiplyScalar(.55);
            c.position.addScaledVector(r,1-suave((pt-.45)/.55));
          }
          c.lookAt(alvo(${i}).lerp(alvo(${i + 1}),suave(t/.24)));c.updateMatrixWorld();
          for(const [m,v] of e.materiais){m.opacity=v.opacidade;if(m.transparent!==v.transparente){m.transparent=v.transparente;m.needsUpdate=true}}
          e.robo.raiz.visible=true;o.ambiente.renderizar();
        })()`);
        const antigo = await foto(a, `transicao-${vp}-${i}-${j}-antigo`);
        await a.avaliar(`(()=>{const o=window.__viagemCena.objetos();o.estacoes[${i}].robo.raiz.visible=false;o.ambiente.renderizar()})()`);
        const antigoSem = await foto(a, `transicao-${vp}-${i}-${j}-antigo-sem`);
        antigos.push({ p, fracao: diferenca(antigo.arquivo, antigoSem.arquivo) / (w * h) });
        // A simulação seguinte restaura os materiais mesmo depois da intervenção do controle.
        await a.avaliar(`window.__viagemCena.objetos().estacoes[${i}].opaco=false`);
      }
      const maximo = Math.max(...quadros.map(q => q.fracao)), maximoAntigo = Math.max(...antigos.map(q => q.fracao));
      const r = { de: anterior.id, para: seguinte.id, quadros, maximo, controleNegativo: { quadros: antigos, maximo: maximoAntigo, rejeitou: maximoAntigo >= .2 } };
      pares.push(r);
      exigir(maximo < .2, `${vp} ${anterior.id} → ${seguinte.id}: robô anterior cobre ${(100 * maximo).toFixed(1)}%`);
    }
    // O caminho antigo é rejeitado como um todo; um par isolado pode não atingir 20% em todos os formatos.
    exigir(pares.some(r => r.controleNegativo.rejeitou), `${vp}: controle do caminho antigo não foi rejeitado em nenhum par`);
    await fechar(a);
  }
}
async function descartar() {
  const a = await abrir(375,812);
  for (let i=0;i<3;i++) {
    if (i) await a.avaliar('window.__viagem.montar()');
    for (const p of [...ESTACOES.map(e=>ate(e.id,.5)),ate('tela',.5),ate('vitrine',.5),1]) await ir(a,p);
    const antes = await a.avaliar('window.__viagemCena.info().memoria');
    await a.avaliar('window.__viagem.descartar();window.__viagem.descartar()');
    const depois = await a.avaliar('({memoria:window.__viagemCena.info().memoria,canvas:document.querySelectorAll("canvas").length,bitmaps:window.__bitmapsInfo()})');
    resumo.descarte.push({ciclo:i+1,antes,...depois});
    exigir(antes.geometries>0 && antes.textures>4 && memoriaOk(depois), `Descarte ${i+1}: ${JSON.stringify(depois)}`);
  }
  await fechar(a);
}
const SEM_WEBGL = `const gc=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl2'?null:gc.call(this,t,...a)};`;
const semResposta = () => `const f=window.fetch;window.fetch=(url,op)=>String(url).includes('robo-atendimento.glb')?f('http://127.0.0.1:${servidorLento.address().port}/media/3d/robo-atendimento.glb',op):f(url,op);`;
async function falhasPrevistas() {
  servidorLento = createServer((req,res) => { pedidosLentos++;res.writeHead(200,{'access-control-allow-origin':'*','content-type':'model/gltf-binary','content-length':1000000});res.flushHeaders(); });
  await new Promise(ok=>servidorLento.listen(0,'127.0.0.1',ok));
  for (const caso of ['semWebGL2','reduzidoAntes','saveData','semJs','contexto','reduzidoDepois','glbSemResposta','glbBloqueado']) {
    process.stderr.write(`Caminho ${caso}\n`);
    const a = await abrir(375,812, { pronto:false, semJs:caso==='semJs', reduzido:caso==='reduzidoAntes', bloquear:caso==='glbBloqueado'?['*robo-atendimento.glb']:[],
      antes:caso==='semWebGL2'?SEM_WEBGL:caso==='saveData'?`Object.defineProperty(navigator.connection,'saveData',{value:true});`:caso==='glbSemResposta'?semResposta():'' });
    let layoutAntes;
    if (['contexto','reduzidoDepois','glbSemResposta','glbBloqueado'].includes(caso)) {
      await esperar(a,'window.__viagem.info().estado === "pronto" || window.__viagem.info().encerrado');
      layoutAntes=await a.avaliar('window.__viagem.info()');
      if(caso==='contexto') await a.avaliar('window.__perdido=document.querySelector("[data-cena] canvas");window.__viagemCena.perderContexto()');
      if(caso==='reduzidoDepois') await a.cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
      await esperar(a,'window.__viagem.info().encerrado',30000);
      if(caso==='contexto') await a.avaliar('window.__perdido.dispatchEvent(new Event("webglcontextlost",{cancelable:true}));window.__perdido.dispatchEvent(new Event("webglcontextlost",{cancelable:true}))');
    }
    const r=resumo.falhasPrevistas[caso]={ telas:{}, pedidosSemResposta: caso==='glbSemResposta'?pedidosLentos:undefined };
    if(caso==='glbSemResposta')exigir(pedidosLentos===1,'GLB sem resposta não chegou à rede');
    if(layoutAntes){const depois=await a.avaliar('window.__viagem.info()');r.layout={antes:{altura:layoutAntes.altura,depois:layoutAntes.depois},depois:{altura:depois.altura,depois:depois.depois}};exigir(layoutAntes.altura===depois.altura&&layoutAntes.depois===depois.depois,`${caso}: deslocou layout`);}
    for(const [w,h] of TELAS){
      await a.tamanho(w,h);
      // Sem JS o compositor ainda estabiliza o resize, mesmo se o navegador suspender callbacks rAF.
      if(caso==='semJs')await a.cdp('Page.captureScreenshot',{format:'png'});
      const estatico=await a.avaliar(`(async()=>{
        const s=document.querySelector('#viagem'), imagens=[...s.querySelectorAll('img')];imagens.forEach(i=>i.loading='eager');await Promise.all(imagens.map(i=>i.decode().catch(()=>{})));
        if('${caso}'!=='semJs')await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
        const cartoes=[...s.querySelectorAll('.cartao')].map(c=>{const r=c.getBoundingClientRect();return {id:c.dataset.cartao,y:r.y+scrollY,h:r.height,texto:c.innerText,visivel:getComputedStyle(c).opacity==='1'};});
        const c=s.querySelector('[data-cartao=agenda]');c.scrollIntoView({block:'center',behavior:'instant'});
        if('${caso}'!=='semJs')await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
        c.scrollIntoView({block:'center',behavior:'instant'});
        return {estado:s.dataset.estado,canvas:s.querySelectorAll('canvas').length,cartoes,overflow:document.documentElement.scrollWidth>innerWidth,
          imagens:imagens.map(i=>i.naturalWidth),info:window.__viagem?.info(),rede:performance.getEntriesByType('resource').filter(e=>/three|viagem3d|\\.glb/.test(e.name)).map(e=>e.name),erros:window.__erros??[]};
      })()`);
      const contrastes=[];
      for(const id of ['porta',...ESTACOES.map(e=>e.id),'tela','vitrine']){const js=CARTAO.replace("document.querySelector('.cartao.atual') ?? document.querySelector('.cartao')",`document.querySelector('[data-cartao=${id}]')`);const m=await a.avaliar(js);contrastes.push({id,contrasteMinimo:m.contrasteMinimo});}
      exigir(contrastes.every(c=>c.contrasteMinimo>=4.5),`${caso} ${w}x${h}: contraste estático`);
      r.telas[`${w}x${h}`]={...estatico,contrastes,captura:await foto(a,`${caso}-${w}x${h}`)};
      exigir(estatico.estado==='estatico' && estatico.canvas===0 && estatico.cartoes.length===7 && estatico.cartoes.every(c=>c.visivel&&c.h>0) && estatico.imagens.every(n=>n>0) && !estatico.overflow, `${caso} ${w}x${h}: sequência estática inválida`);
      if(['semWebGL2','reduzidoAntes','saveData','semJs'].includes(caso)) exigir(estatico.rede.length===0, `${caso}: pediu Three/GLB`);
      if(caso==='contexto') exigir(estatico.info.falhas===1, 'aoFalhar deve ocorrer uma vez');
      exigir(!estatico.erros.length, `${caso}: exceção residual ${estatico.erros}`);
    }
    await fechar(a);
  }
}
async function teclado(rota=ROTA,saida=resumo.teclado={}) {
  process.stderr.write(`Teclado nos cinco tamanhos (${rota})\n`);
  for(const [w,h]of TELAS){
    const a=await abrir(w,h,{rota});
    await a.avaliar('document.querySelector(".viagem__pular").focus()');
    // Tab físico alcança todos os botões na ordem do DOM e acende cada cartão pelo foco.
    const ordem=[];
    for(let i=0;i<10;i++){
      await a.cdp('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
      await a.cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
      const f=await a.avaliar(`(()=>{const el=document.activeElement,r=el.getBoundingClientRect(),c=el.closest('.cartao'),css=getComputedStyle(el),top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {id:c?.dataset.cartao,texto:el.textContent.trim(),visivel:c?getComputedStyle(c).opacity==='1':false,cabe:r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,coberto:top!==el&&!el.contains(top),foco:el.matches(':focus-visible')&&parseFloat(css.outlineWidth)>=2}})()`);
      ordem.push(f); exigir(f.visivel&&f.cabe&&!f.coberto&&f.foco,`${w}x${h}: foco invisível ${JSON.stringify(f)}`);
    }
    await a.avaliar('document.querySelector(".viagem__pular").focus()');
    await a.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r'});
    await a.cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    const skip=await a.avaliar('document.activeElement.id === "viagem-depois" && document.activeElement.getBoundingClientRect().top>=0');
    exigir(skip,`${w}x${h}: skip não transferiu foco`);
    saida[`${w}x${h}`]={ordem,skip,captura:await foto(a,`teclado-${rota==='/'?'home-':''}${w}x${h}`)};
    await fechar(a);
  }
}
// ---------------------------------------------------------------------------------------------------------------------
// Home (/): a mesma viagem da rota de teste. Etapa `home`: HTML (igual ao da rota de teste, indexável, título e descrição
// da home anterior, canônico, sitemap, ids únicos), viagem em 3D (p = 0 e 0,3, cabeçalho legível sobre a parede branca,
// menu do celular, "Pular animação") e os caminhos estáticos (sem JS, movimento reduzido, sem WebGL2).
// ---------------------------------------------------------------------------------------------------------------------
const ROTA_HOME = '/';
const TITULO_HOME = 'ROV | Inteligência artificial para pequenas e médias empresas';
const DESCRICAO_HOME = 'A ROV leva inteligência artificial para pequenas e médias empresas: agente de atendimento no WhatsApp 24 horas e sites institucionais. Fale pelo WhatsApp.';
const CARTOES_EM_ORDEM = ['porta', ...ESTACOES.map(e => e.id), 'tela', 'vitrine'];
const semScripts = (h) => h.replace(/<script\b[\s\S]*?<\/script>/gi, '');
const idsRepetidos = (h) => { const v = [...semScripts(h).matchAll(/\sid="([^"]*)"/g)].map(m => m[1]); return [...new Set(v.filter((x, i) => v.indexOf(x) !== i))]; };
function validarHtmlHome(home, teste, sitemap, origem) {
  const problemas = [];
  const secao = (h) => { const i = h.indexOf('<section id="viagem"'), j = h.indexOf('</main>'); return i < 0 || j < i ? null : h.slice(i, j); };
  if (!secao(home) || secao(home) !== secao(teste)) problemas.push('a home e a rota de teste não geram o mesmo HTML da viagem');
  if (/<meta name="robots"/.test(home)) problemas.push('a home tem meta robots');
  if (/<meta name="robots" content="noindex">/.test(teste) === false) problemas.push('a rota de teste perdeu o noindex');
  if (/<link rel="canonical"/.test(teste)) problemas.push('a rota de teste tem canônico');
  if (/<link rel="canonical" href="([^"]*)"/.exec(home)?.[1] !== `${origem}/`) problemas.push('canônico da home ausente ou errado');
  if (/<title>([^<]*)<\/title>/.exec(home)?.[1] !== TITULO_HOME) problemas.push('título da home mudou');
  if (/<meta name="description" content="([^"]*)"/.exec(home)?.[1] !== DESCRICAO_HOME) problemas.push('descrição da home mudou');
  if ((home.match(/<h1[\s>]/g) ?? []).length !== 1) problemas.push('a home precisa de exatamente um h1');
  if (!sitemap.includes(`<loc>${origem}/</loc>`)) problemas.push('a home não está no sitemap');
  if (sitemap.includes('/teste-3d/')) problemas.push('o sitemap lista uma página de teste');
  for (const [nome, h] of [['home', home], ['rota de teste', teste]]) for (const id of idsRepetidos(h)) problemas.push(`${nome}: id repetido #${id}`);
  return problemas;
}
// Cabeçalho: texto de cada item (cor calculada) e a caixa dele; o fundo vem dos pixels da captura.
const CABECALHO = `(() => {
  const visivel = (el) => { const r = el.getBoundingClientRect(), c = getComputedStyle(el); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden'; };
  const caixa = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right, bottom: r.bottom }; };
  const itens = [...document.querySelectorAll('header .menu a, header .menu-botao')].filter(visivel).map(el => ({ nome: el.textContent.trim().replace(/\\s+/g, ' '), cor: getComputedStyle(el).color, ...caixa(el) }));
  const marca = document.querySelector('header .marca'), img = marca.querySelector('img');
  const h = document.querySelector('header');
  return { itens, marca: { ...caixa(marca), fundo: getComputedStyle(marca).backgroundImage, imagem: img ? Number(getComputedStyle(img).opacity) : null },
    topo: caixa(h), fundoCabecalho: getComputedStyle(h).backgroundColor, menuAberto: !!document.querySelector('header .menu.aberto') };
})()`;
const luzRel = (r, g, b) => [r, g, b].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
// Contraste de cada item contra o fundo que a captura mostra atrás dele: a luminância mais frequente dentro da caixa
// (o texto e o contorno cobrem a minoria dos pixels; o fundo, uma cor só, é a faixa mais populosa).
function contrasteCabecalho(arquivo, cab) {
  const { w, h, bpp, px } = png(readFileSync(arquivo));
  const fundo = (r) => {
    const faixas = new Map();
    for (let y = Math.max(0, Math.floor(r.y)); y < Math.min(h, Math.ceil(r.bottom)); y++) for (let x = Math.max(0, Math.floor(r.x)); x < Math.min(w, Math.ceil(r.right)); x++) {
      const i = (y * w + x) * bpp, l = luzRel(px[i], px[i + 1], px[i + 2]), k = Math.round(Math.sqrt(l) * 24), f = faixas.get(k) ?? { n: 0, soma: 0 };
      f.n++; f.soma += l; faixas.set(k, f);
    }
    const topo = [...faixas.values()].sort((a, b) => b.n - a.n)[0];
    return topo ? topo.soma / topo.n : null;
  };
  const rel = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  const itens = cab.itens.map(it => { const lf = fundo(it), lt = luzRel(...it.cor.match(/[\d.]+/g).slice(0, 3).map(Number));
    return { nome: it.nome, cor: it.cor, contraste: lf === null ? 0 : rel(lf, lt) }; });
  // A marca é o SVG escuro sobre a parede (fundo da .marca, imagem clara escondida) ou a imagem clara (menu aberto, estático).
  const lf = fundo(cab.marca), escura = /rov-logo-on-light/.test(cab.marca.fundo) && cab.marca.imagem === 0;
  const marca = { versao: escura ? 'escura' : 'clara', contraste: lf === null ? 0 : rel(lf, escura ? luzRel(23, 20, 15) : luzRel(246, 241, 231)) };
  return { itens, marca, minimo: Math.min(...itens.map(i => i.contraste), marca.contraste) };
}
const cabecalhoOk = (c) => c.itens.length > 0 && c.minimo >= 4.5;
// Teclas físicas (as mesmas do teste de teclado da viagem).
async function tecla(a, key, code, vk, texto) {
  await a.cdp('Input.dispatchKeyEvent', { type: texto ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, ...(texto ? { text: texto } : {}) });
  await a.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
}
async function homeHtml() {
  const origem = new URL(JSON.parse(readFileSync(new URL('../rov.config.json', import.meta.url), 'utf8')).siteUrl).origin;
  const home = readFileSync(join(dist, 'index.html'), 'utf8'), teste = readFileSync(join(dist, 'teste-3d/viagem/index.html'), 'utf8');
  const sitemap = readdirSync(dist).filter(f => /^sitemap.*\.xml$/.test(f) && f !== 'sitemap-index.xml').map(f => readFileSync(join(dist, f), 'utf8')).join('\n');
  const problemas = validarHtmlHome(home, teste, sitemap, origem);
  exigir(problemas.length === 0, `Home (HTML): ${problemas.join('; ')}`);
  // Controles negativos: cada quebra no HTML (ou no sitemap) precisa ser reprovada pela mesma validação.
  const quebras = {
    noindex: [(h) => h.replace('<meta name="theme-color"', '<meta name="robots" content="noindex"><meta name="theme-color"'), 'home', 'meta robots'],
    semCanonico: [(h) => h.replace(/<link rel="canonical"[^>]*>/, ''), 'home', 'canônico'],
    titulo: [(h) => h.replace(/<title>[^<]*<\/title>/, '<title>Outro</title>'), 'home', 'título'],
    descricao: [(h) => h.replace(DESCRICAO_HOME, 'Outra descrição.'), 'home', 'descrição'],
    outraViagem: [(h) => h.replace('id="viagem-titulo"', 'id="viagem-titulo-x"'), 'home', 'mesmo HTML'],
    idRepetido: [(h) => h.replace('id="viagem-final"', 'id="viagem-depois"'), 'home', 'id repetido'],
    testeSemNoindex: [(h) => h.replace('<meta name="robots" content="noindex">', ''), 'teste', 'noindex'],
    homeForaDoSitemap: [(s) => s.replace(`<loc>${origem}/</loc>`, ''), 'sitemap', 'sitemap'],
    testeNoSitemap: [(s) => s.replace('</urlset>', `<url><loc>${origem}/teste-3d/viagem/</loc></url></urlset>`), 'sitemap', 'página de teste'],
  };
  const controles = {};
  for (const [nome, [mutar, alvo, trecho]] of Object.entries(quebras)) {
    const e = { home, teste, sitemap }[alvo];
    const dados = { home, teste, sitemap, [alvo]: mutar(e) };
    if (dados[alvo] === e) throw new Error(`Quebra ${nome} da home não alterou nada`);
    const achados = validarHtmlHome(dados.home, dados.teste, dados.sitemap, origem);
    controles[nome] = { achados, rejeitou: achados.some(x => x.includes(trecho)) };
    exigir(controles[nome].rejeitou, `Controle negativo da home "${nome}" foi aceito (${JSON.stringify(achados)})`);
  }
  resumo.home.html = { problemas, origem, controles };
}
async function home3d() {
  const fotos = [];
  resumo.home.telas = {};
  for (const [w, h] of [[1440, 900], [375, 812]]) {
    const vp = `${w}x${h}`;
    process.stderr.write(`Home em 3D ${vp}\n`);
    const a = await abrir(w, h, { rota: ROTA_HOME });
    await a.avaliar('window.__viagemCena.esperarCargas()');
    const r = resumo.home.telas[vp] = { quadros: [] };
    for (const p of [0, .3]) {
      await ir(a, p);
      const info = await a.avaliar('window.__viagemCena.info()'), cartao = await a.avaliar(CARTAO);
      const captura = await foto(a, `home-${vp}-p${p}`), medida = pixels(captura.arquivo, [cartao]);
      const q = { p, trecho: trechoDe(p), render: info.render, cartao, pixels: medida, captura };
      r.quadros.push(q); fotos.push({ ...captura, legenda: `Home ${vp} p = ${p}` });
      exigir(orcamentoOk(info.render), `Home ${vp} p${p}: orçamento ${JSON.stringify(info.render)}`);
      exigir(medida.passou, `Home ${vp} p${p}: render vazio`);
      exigir(cartao.id === trechoDe(p) && cartaoOk(cartao), `Home ${vp} p${p}: cartão/contraste ${JSON.stringify({ id: cartao.id, esperado: trechoDe(p), cabe: cartao.cabe, opacidade: cartao.opacidade, contraste: cartao.contrasteMinimo })}`);
      if (p === 0) {
        // Cabeçalho escuro sobre a parede branca da porta (cena pronta), legível a cada item.
        const cab = q.cabecalho = await a.avaliar(CABECALHO);
        q.cabecalhoContraste = contrasteCabecalho(captura.arquivo, cab);
        exigir(cabecalhoOk(q.cabecalhoContraste) && q.cabecalhoContraste.marca.versao === 'escura', `Home ${vp}: cabeçalho ilegível sobre a parede ${JSON.stringify(q.cabecalhoContraste)}`);
        // Controle negativo: o cabeçalho claro do estado carregando, sobre a parede branca, tem de reprovar na mesma medida.
        await a.avaliar(`(() => { const s = document.createElement('style'); s.id = '__claro'; s.textContent = '.topo--sobre-hero{--papel:#f6f1e7!important}.topo--sobre-hero .marca{background:none!important}.topo--sobre-hero .marca img{opacity:1!important}'; document.head.append(s); })()`);
        const claro = await foto(a, `home-${vp}-cabecalho-claro`), cabClaro = contrasteCabecalho(claro.arquivo, await a.avaliar(CABECALHO));
        q.controleCabecalhoClaro = { contraste: cabClaro, rejeitou: !cabecalhoOk(cabClaro) };
        exigir(q.controleCabecalhoClaro.rejeitou, `Home ${vp}: controle do cabeçalho claro foi aceito ${JSON.stringify(cabClaro)}`);
        await a.avaliar('document.getElementById("__claro").remove()');
        if (w < 768) {
          // Menu do celular aberto sobre a cena: painel grafite, itens claros.
          await a.avaliar('document.querySelector(".menu-botao").click()');
          await a.avaliar('new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)))');
          const aberto = await foto(a, `home-${vp}-menu`), cabAberto = await a.avaliar(CABECALHO);
          q.menu = { contraste: contrasteCabecalho(aberto.arquivo, cabAberto), itens: cabAberto.itens.length, captura: aberto };
          exigir(cabAberto.menuAberto && cabAberto.itens.length >= 5 && cabecalhoOk(q.menu.contraste), `Home ${vp}: menu aberto ilegível ${JSON.stringify(q.menu)}`);
          await a.avaliar('document.querySelector(".menu-botao").click()');
          await a.avaliar('window.__viagemCena.avancar()');
        }
      }
    }
    // Pular animação: aparece com o foco, sem nada por cima, e leva o foco à chamada final, de onde o Tab segue para os botões.
    await ir(a, 0);
    await a.avaliar('document.querySelector(".viagem__pular").focus()');
    const pular = r.pular = await a.avaliar(`(() => { const el = document.querySelector('.viagem__pular'), b = el.getBoundingClientRect(), css = getComputedStyle(el);
      const topo = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2), cab = document.querySelector('header').getBoundingClientRect();
      return { rotulo: el.textContent.trim(), noFoco: document.activeElement === el, largura: b.width, altura: b.height, naJanela: b.x >= 0 && b.y >= 0 && b.right <= innerWidth && b.bottom <= innerHeight,
        livre: topo === el, abaixoDoCabecalho: b.top >= cab.bottom, contorno: parseFloat(css.outlineWidth) >= 2 && el.matches(':focus-visible'), href: el.getAttribute('href') }; })()`);
    exigir(pular.noFoco && pular.largura > 40 && pular.altura >= 28 && pular.naJanela && pular.livre && pular.contorno && pular.href === '#viagem-depois', `Home ${vp}: "Pular animação" invisível ou coberto ${JSON.stringify(pular)}`);
    exigir(pular.abaixoDoCabecalho, `Home ${vp}: "Pular animação" cobre o cabeçalho ${JSON.stringify(pular)}`);
    await tecla(a, 'Enter', 'Enter', 13, '\r');
    const depois = r.depois = await a.avaliar(`(() => { const el = document.activeElement, b = el.getBoundingClientRect(); return { id: el.id, topo: b.top, janela: innerHeight, scroll: scrollY, final: document.querySelector('#viagem-depois').getBoundingClientRect().top + scrollY }; })()`);
    exigir(depois.id === 'viagem-depois' && depois.topo >= -1 && depois.topo < depois.janela, `Home ${vp}: "Pular animação" não levou à chamada final ${JSON.stringify(depois)}`);
    await tecla(a, 'Tab', 'Tab', 9);
    r.apos = await a.avaliar(`(() => { const el = document.activeElement, b = el.getBoundingClientRect(); return { dentro: !!el.closest('#viagem-depois'), texto: el.textContent.trim(), naJanela: b.top >= 0 && b.bottom <= innerHeight, foco: el.matches(':focus-visible') }; })()`);
    exigir(r.apos.dentro && r.apos.naJanela && r.apos.foco, `Home ${vp}: Tab depois de pular não chegou aos botões da chamada final ${JSON.stringify(r.apos)}`);
    // Estrutura: a mesma de /teste-3d/viagem/, mas indexável.
    r.estrutura = await a.avaliar(`({ robots: document.querySelector('meta[name=robots]')?.content ?? null, canonico: document.querySelector('link[rel=canonical]')?.href ?? null,
      titulo: document.title, overflow: document.documentElement.scrollWidth > innerWidth, canvas: document.querySelectorAll('canvas').length, erros: window.__erros,
      h1: document.querySelectorAll('h1').length, estado: window.__viagem.info().estado })`);
    exigir(r.estrutura.robots === null && r.estrutura.canonico && !r.estrutura.overflow && r.estrutura.canvas === 1 && !r.estrutura.erros.length && r.estrutura.h1 === 1 && r.estrutura.estado === 'pronto' && r.estrutura.titulo === TITULO_HOME,
      `Home ${vp}: estrutura/console ${JSON.stringify(r.estrutura)}`);
    await fechar(a);
  }
  resumo.home.folha = await folha(null, 'home', fotos);
}
async function homeEstatica() {
  resumo.home.estaticos = {};
  for (const caso of ['semJs', 'reduzido', 'semWebGL2']) for (const [w, h] of [[1440, 900], [375, 812]]) {
    const vp = `${caso} ${w}x${h}`;
    process.stderr.write(`Home estática ${vp}\n`);
    const a = await abrir(w, h, { rota: ROTA_HOME, pronto: false, semJs: caso === 'semJs', reduzido: caso === 'reduzido', antes: caso === 'semWebGL2' ? SEM_WEBGL : '' });
    if (caso !== 'semJs') await esperar(a, 'window.__viagem.info().estado === "estatico"', 30000);
    if (caso === 'semJs') await a.cdp('Page.captureScreenshot', { format: 'png' });
    const m = await a.avaliar(`(async () => {
      const s = document.querySelector('#viagem'), imagens = [...s.querySelectorAll('img')];
      imagens.forEach(i => { i.loading = 'eager'; }); await Promise.all(imagens.map(i => i.decode().catch(() => {})));
      const cab = document.querySelector('header').getBoundingClientRect(), porta = s.querySelector('[data-cartao=porta]');
      const cruza = [...porta.querySelectorAll('.cartao__figura, .cartao__texto')].some(e => { const r = e.getBoundingClientRect(); return r.top < cab.bottom - 1 && r.bottom > cab.top && r.left < cab.right && r.right > cab.left; });
      const cartoes = [...s.querySelectorAll('.cartao')].map(c => { const r = c.getBoundingClientRect(); return { id: c.dataset.cartao, y: r.y + scrollY, h: r.height, visivel: getComputedStyle(c).opacity === '1',
        titulo: c.querySelector('h1,h2')?.textContent.trim(), botoes: [...c.querySelectorAll('a.botao')].map(b => ({ href: b.getAttribute('href'), h: b.getBoundingClientRect().height })) }; });
      const final = document.querySelector('#viagem-depois');
      return { estado: s.dataset.estado, canvas: document.querySelectorAll('canvas').length, cartoes, cabecalhoSobreOCartao: cruza, posicaoCabecalho: getComputedStyle(document.querySelector('header')).position,
        overflow: document.documentElement.scrollWidth > innerWidth, imagens: imagens.map(i => i.naturalWidth), erros: window.__erros ?? [],
        final: { y: final.getBoundingClientRect().y + scrollY, botoes: [...final.querySelectorAll('a.botao')].map(b => b.getAttribute('href')) },
        rede: performance.getEntriesByType('resource').filter(e => /three|viagem3d|\\.glb/.test(e.name)).map(e => e.name) };
    })()`);
    const contrastes = [];
    for (const id of CARTOES_EM_ORDEM) { const c = await a.avaliar(CARTAO.replace("document.querySelector('.cartao.atual') ?? document.querySelector('.cartao')", `document.querySelector('[data-cartao=${id}]')`)); contrastes.push({ id, contrasteMinimo: c.contrasteMinimo }); }
    const captura = await foto(a, `home-estatico-${caso}-${w}x${h}`);
    resumo.home.estaticos[vp] = { ...m, contrastes, captura };
    const ids = m.cartoes.map(c => c.id), ys = m.cartoes.map(c => c.y);
    const whats = m.cartoes[0].botoes.find(b => /^https:\/\/wa\.me\//.test(b.href))?.href;
    exigir(m.estado === 'estatico' && m.canvas === 0 && !m.overflow && !m.erros.length && m.imagens.length === CARTOES_EM_ORDEM.length + 1 && m.imagens.every(n => n > 0), `Home ${vp}: estado/imagens ${JSON.stringify({ estado: m.estado, canvas: m.canvas, overflow: m.overflow, imagens: m.imagens, erros: m.erros })}`);
    exigir(ids.join() === CARTOES_EM_ORDEM.join() && ys.every((y, i) => !i || y > ys[i - 1]) && m.cartoes.every(c => c.visivel && c.h > 0 && c.titulo), `Home ${vp}: cartões fora de ordem ou invisíveis ${JSON.stringify(m.cartoes.map(c => [c.id, Math.round(c.y), c.visivel]))}`);
    exigir(whats && m.cartoes.every(c => c.botoes.some(b => b.href === whats && b.h >= 44)) && m.final.botoes[0] === whats && m.final.y > ys[ys.length - 1], `Home ${vp}: botões de WhatsApp ausentes ou pequenos ${JSON.stringify(m.cartoes.map(c => [c.id, c.botoes]))}`);
    exigir(!m.cabecalhoSobreOCartao, `Home ${vp}: cabeçalho cobre o cartão da porta`);
    exigir(contrastes.every(c => c.contrasteMinimo >= 4.5), `Home ${vp}: contraste dos cartões ${JSON.stringify(contrastes)}`);
    if (caso === 'semJs') exigir(m.posicaoCabecalho === 'relative', `Home ${vp}: sem JS o cabeçalho deveria entrar no fluxo (${m.posicaoCabecalho})`);
    exigir(m.rede.length === 0, `Home ${vp}: pediu Three/GLB no caminho estático`);
    await fechar(a);
  }
}
async function home() {
  resumo.home = {};
  await homeHtml();
  await home3d();
  // O mesmo percurso de Tab da rota de teste (foco visível em cada botão, cada cartão aceso, "Pular animação") a partir da home.
  await teclado(ROTA_HOME, resumo.home.teclado = {});
  await homeEstatica();
}
async function laçoEQualidade(){
  process.stderr.write('Pausa do laço e qualidade inicial\n');
  resumo.laço={};
  const a=await abrir(375,812,{consulta:'?verificar=1&qualidade=baixo&guarda=0'});
  await esperar(a,'window.__viagemCena.info().passos>=3');
  await a.avaliar('scrollTo({top:document.querySelector("#viagem-depois").offsetTop+innerHeight,behavior:"instant"})');
  await esperar(a,'!window.__viagemCena.info().visivel');
  const fora=await a.avaliar('window.__viagemCena.info().passos');await dormir(300);
  const parado=await a.avaliar('window.__viagemCena.info().passos');
  exigir(fora===parado,'Laço avançou fora da seção');
  await a.avaliar('scrollTo({top:0,behavior:"instant"})');await esperar(a,`window.__viagemCena.info().passos>${parado}`);
  const b=await navegador.aba();abertos.add(b);await b.cdp('Page.bringToFront');
  await esperar(a,'document.hidden');
  const oculto=await a.avaliar('window.__viagemCena.info().passos');await dormir(300);
  const apos=await a.avaliar('window.__viagemCena.info().passos');exigir(oculto===apos,'Laço avançou na aba oculta');
  await a.cdp('Page.bringToFront');await esperar(a,`window.__viagemCena.info().passos>${apos}`);
  resumo.laço={fora,parado,oculto,apos,retomou:true};await fechar(b);await fechar(a);
  resumo.qualidadeInicial=[];
  for(const [w,h,modesto,esperado]of [[1440,900,false,'alto'],[768,1024,false,'medio'],[375,812,true,'baixo']]){
    const antes=`Object.defineProperty(navigator,'hardwareConcurrency',{value:${modesto?2:8}});Object.defineProperty(navigator,'deviceMemory',{value:${modesto?2:8}});`;
    const c=await abrir(w,h,{consulta:'?verificar=1&manual=1',antes});
    await ir(c,1);const info=await c.avaliar('window.__viagemCena.info()');
    resumo.qualidadeInicial.push({tela:`${w}x${h}`,modesto,nivel:info.nivel,larguraTela:info.tela.largura,bytesGpuTela:info.tela.bytesGpu});
    exigir(info.nivel===esperado&&info.tela.largura===(esperado==='alto'?1440:720),'Seleção inicial/texturas incorretas');
    if(esperado==='baixo'){
      const fotos=[];resumo.baixo={quadros:[],antialias:await c.avaliar('window.__viagemCena.objetos().renderer.getContext().getContextAttributes().antialias')};
      for(const p of [0,P_VAO,P_TRAVESSIA,P_SALA,...ESTACOES.map(e=>ate(e.id,.76)),ate('tela',.65),P_TELA_FIM,ate('vitrine',.5),1]){
        await ir(c,p);const i=await c.avaliar('window.__viagemCena.info()'),captura=await foto(c,`baixo-${p.toFixed(4)}`);
        const quadro={p,render:i.render,captura};resumo.baixo.quadros.push(quadro);fotos.push({...captura,legenda:`Baixo / p = ${p.toFixed(4)}`});
        exigir(orcamentoOk(i.render,.5),'Baixo excedeu metade do orçamento');
        if(p===P_VAO){
          quadro.pixels=pixels(captura.arquivo,[await c.avaliar(CARTAO)]);
          exigir(vaoOk(quadro.pixels),`Baixo: vão da porta estourado ${JSON.stringify(quadro.pixels)}`);
        }
        if(p===P_TRAVESSIA){
          quadro.pixels=pixels(captura.arquivo,[await c.avaliar(CARTAO)]);quadro.luzVao=await c.avaliar('window.__viagemCena.objetos().porta.luzes()[0].intensity');
          exigir(travessiaOk(quadro.luzVao,quadro.pixels),`Baixo: travessia estourada ${JSON.stringify(quadro.pixels)}`);
        }
        if(p>TRECHOS.tela[0]&&p<=P_TELA_FIM){quadro.oclusao=await c.avaliar(OCLUSAO);exigir(oclusaoOk(quadro.oclusao),'Baixo: telão coberto');}
      }
      resumo.baixo.folha=await folha(c,'baixo',fotos);
    }
    await fechar(c);
  }
  resumo.reducaoTexturas=[];
  for(const momento of ['duranteCarga','depoisDaCarga']){
    const c=await abrir(375,812);
    if(momento==='depoisDaCarga')await ir(c,1);
    const r=await c.avaliar(`(async()=>{
      if('${momento}'==='duranteCarga')window.__viagem.progresso(1);
      const antes=window.__viagemCena.info().tela;
      for(let i=0;i<30;i++)window.__viagemCena.medirGuarda(80);
      await window.__viagemCena.esperarCargas();window.__viagemCena.avancar();
      const info=window.__viagemCena.info();
      window.__viagem.descartar();
      return {antes,depois:info.tela,nivel:info.nivel,guarda:info.guarda,
        descarte:{memoria:window.__viagemCena.info().memoria,canvas:document.querySelectorAll('canvas').length,bitmaps:window.__bitmapsInfo()},erros:window.__erros};
    })()`);
    resumo.reducaoTexturas.push({momento,...r});
    exigir(r.antes.largura===1440&&r.antes.pronto===(momento==='depoisDaCarga')&&r.depois.largura===720&&r.depois.pronto
      &&r.nivel==='medio'&&r.guarda.length===1&&memoriaOk(r.descarte)&&!r.erros.length,`Redução das texturas ${momento} falhou`);
    await fechar(c);
  }
}
async function folhasFalhas(){
  resumo.folhasFalhas={};
  for(const [w,h]of TELAS){const vp=`${w}x${h}`;const fotos=Object.entries(resumo.falhasPrevistas).map(([nome,r])=>({...r.telas[vp].captura,legenda:nome}));fotos.push({...resumo.teclado[vp].captura,legenda:'Teclado / skip'});if(vp==='375x812'){if(resumo.bfcache)fotos.push({...resumo.bfcache.captura,legenda:'Volta do bfcache'});if(resumo.glbLento)fotos.push({...resumo.glbLento.captura,legenda:'GLB lento (22 s)'});}resumo.folhasFalhas[vp]=await folha(null,`falhas-${vp}`,fotos);}
}
async function desempenho(modo,nav=navegador,atraso=false){
  process.stderr.write(`Desempenho ${modo}\n`);
  const antes=atraso?`window.__atrasos=[];const raf=window.requestAnimationFrame;window.requestAnimationFrame=fn=>raf(()=>{const t=performance.now();setTimeout(()=>{window.__atrasos.push(performance.now()-t);fn(performance.now())},90)});`:'';
  const a=await abrir(1440,900,{nav,consulta:'?verificar=1&qualidade=alto',antes});
  const layout=await a.avaliar('window.__viagem.info()');
  await esperar(a,'window.__viagem.info().encerrado || window.__viagemCena.info().historico.filter(e=>e.nivel===window.__viagemCena.info().nivel).length>=2',240000);
  const r=await a.avaliar('({pagina:window.__viagem.info(),cena:window.__viagemCena.info(),atrasos:window.__atrasos??[]})');
  const tempos=r.cena.intervalos.slice(-30);
  const mediana=quantil(tempos,.5), p95=quantil(tempos,.95);
  const resultado=resumo.desempenho[modo]={avaliacao:modo==='hardware'?'GPU: p50 alto até 16.7 ms ou guarda reduzindo.':'SwiftShader: tempos de software; guarda julgada pela própria mediana.',renderer:r.cena.renderer, p50:mediana,p95,nivelQueSegurou:r.pagina.encerrado?'estatico':r.cena.nivel,guarda:r.cena.guarda,historico:r.cena.historico,
    layoutAntes:{altura:layout.altura,depois:layout.depois},layoutDepois:{altura:r.pagina.altura,depois:r.pagina.depois},atrasoInjetadoP50:quantil(r.atrasos,.5),captura:await foto(a,`desempenho-${modo}`)};
  exigir(mediana>0&&p95>=mediana,'Tempos ausentes');
  exigir(r.cena.guarda.every(g=>g.mediana>GUARDA_MS),'Guarda sem mediana acima do limiar');
  exigir(resultado.layoutAntes.altura===resultado.layoutDepois.altura&&resultado.layoutAntes.depois===resultado.layoutDepois.depois,`${modo}: layout mudou`);
  if(!r.pagina.encerrado) exigir(mediana<=GUARDA_MS,`${modo}: nível não segurou`);
  if(atraso) exigir(r.pagina.encerrado&&r.cena.guarda.map(g=>g.para).join()==='medio,baixo,estatico'&&resultado.atrasoInjetadoP50>=85,'Guarda lenta não terminou estática');
  if(modo==='hardware') exigir(!/SwiftShader|llvmpipe/i.test(resultado.renderer??'') && (mediana<=16.7||r.cena.guarda.length>0),'Hardware não passou nem desceu nível');
  await fechar(a);
}
// bfcache: sair para outra página e voltar com history.back(). A página restaurada (pageshow persisted) precisa
// voltar a "pronto" (viagem remontada, canvas, render e cartão do trecho) ou ir ao "estatico", com cartões visíveis.
async function provarBfcache(nav, rotulo) {
  const a = await abrir(375, 812, { nav, consulta: '?verificar=1&qualidade=baixo&guarda=0',
    antes: "window.__retornos=[];addEventListener('pageshow',e=>window.__retornos.push(e.persisted),true);" });
  try {
    await a.avaliar(`window.__viagem.progresso(${ate('pagamento', .75)})`);
    await esperar(a, 'Math.abs(window.__viagem.info().renderP-window.__viagem.info().alvo)<.002', 60000);
    const antes = await a.avaliar('window.__viagem.info()');
    await a.avaliar("location.href='/contato/'");
    await esperar(a, 'location.pathname==="/contato/"&&document.readyState==="complete"');
    await a.avaliar('history.back()');
    await esperar(a, 'location.pathname==="/teste-3d/viagem/"&&document.readyState==="complete"&&!!window.__retornos?.length');
    const persistida = await a.avaliar('window.__retornos.at(-1)');
    let estado;
    try {
      await esperar(a, '["pronto","estatico"].includes(window.__viagem.info().estado)', 30000);
      if (await a.avaliar('window.__viagem.info().estado==="pronto"')) await esperar(a, 'Math.abs(window.__viagem.info().renderP-window.__viagem.info().alvo)<.002', 60000);
    } catch (e) { estado = String(e.message); }
    const depois = await a.avaliar('window.__viagem.info()'), cartao = await a.avaliar(CARTAO);
    const captura = await foto(a, `bfcache-${rotulo}`), medida = pixels(captura.arquivo, [cartao]);
    const pronto = depois.estado === 'pronto' && depois.canvas === 1 && medida.passou && cartao.id === 'pagamento';
    return { antes, persistida, espera: estado ?? 'ok', depois, cartao, pixels: medida, captura,
      passou: persistida === true && depois.retornos === 1 && cartaoOk(cartao) && (pronto || (depois.estado === 'estatico' && depois.canvas === 0)) };
  } finally { await fechar(a); }
}
async function bfcache() {
  process.stderr.write('bfcache\n');
  resumo.bfcache = await provarBfcache(navegador, 'normal');
  exigir(resumo.bfcache.passou, `bfcache: ${JSON.stringify({ ...resumo.bfcache, cartao: resumo.bfcache.cartao.id })}`);
}
// GLB lento: o arquivo do Atendimento chega aos poucos em ~22 s (mais que o prazo interno de 15 s do robô), com o
// Cache-Control de /media/* em produção. A viagem segue 3D e o robô aparece quando chega. `quebrar` impede o
// reaproveitamento do cache na leitura do robô (como se a integração não aquecesse o cache).
// Roda em paralelo a outra etapa (aba em manual, sem laço): `aberto` resolve com a página pronta e a medida final
// (trazer a aba para a frente, avançar, capturar) só começa quando a outra etapa libera.
function glbLentoParalelo(nav, quebrar = false) {
  let aberto, liberar;
  const abriu = new Promise((ok) => { aberto = ok; }), vez = new Promise((ok) => { liberar = ok; });
  const resultado = provarGlbLento(nav, quebrar, { aberto, vez });
  resultado.catch(() => {}).finally(aberto);
  return { abriu: Promise.race([abriu, resultado]), liberar, resultado };
}
async function provarGlbLento(nav, quebrar = false, { aberto = () => {}, vez = Promise.resolve() } = {}) {
  const glb = readFileSync(join(dist, 'media/3d/robo-atendimento.glb')), partes = 22, pedidos = [];
  const lento = createServer((req, res) => {
    pedidos.push(Date.now());
    res.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'model/gltf-binary', 'content-length': glb.length,
      'cache-control': 'public, max-age=604800' });
    let i = 0;
    const passo = () => { if (res.destroyed) return; const n = Math.ceil(glb.length / partes);
      res.write(glb.subarray(i * n, (i + 1) * n)); if (++i < partes) setTimeout(passo, 1000); else res.end(); };
    passo();
  });
  await new Promise((ok) => lento.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${lento.address().port}/media/3d/robo-atendimento.glb`;
  const antes = `const f0=window.fetch;let n0=0;window.fetch=(u,op)=>String(u).includes('robo-atendimento.glb')?f0('${url}',${quebrar ? "n0++?{...op,cache:'no-store'}:op" : 'op'}):f0(u,op);`;
  const a = await abrir(375, 812, { nav, consulta: '?verificar=1&manual=1&qualidade=baixo', antes, cache: true });
  try {
    await ir(a, ate('atendimento', .76), false);
    aberto();
    const inicio = Date.now();
    await dormir(17000);
    const aos17s = await a.avaliar('({pagina:window.__viagem.info(),robo:window.__viagemCena.info().estacoes[0]})');
    await esperar(a, 'window.__viagemCena.info().estacoes[0].carregado||window.__viagem.info().encerrado||window.__viagemCena.info().cargas.some(c=>c.evento==="sem-robo")', 70000);
    await vez;
    await a.cdp('Page.bringToFront');
    await a.avaliar('window.__viagemCena.avancar()');
    const info = await a.avaliar('window.__viagemCena.info()'), pagina = await a.avaliar('window.__viagem.info()');
    const com = await foto(a, `glb-lento-${quebrar ? 'quebrado' : 'normal'}`);
    await a.avaliar('(()=>{const o=window.__viagemCena.objetos();o.estacoes[0].robo.raiz.visible=false;o.ambiente.renderizar()})()');
    const sem = await foto(a, `glb-lento-${quebrar ? 'quebrado' : 'normal'}-sem-robo`);
    const cargas = info.cargas.filter((c) => c.id === 'atendimento');
    const ms = (ev) => cargas.find((c) => c.evento === ev)?.ms;
    const r = { pedidos: pedidos.length, segundosAtePronto: ms('pronto') ? (ms('pronto') - ms('inicio')) / 1000 : null, aos17s,
      paraleloSegundos: (Date.now() - inicio) / 1000, cargas, estado: pagina.estado, encerrado: pagina.encerrado,
      robo: { carregado: info.estacoes[0].carregado, visivel: info.estacoes[0].visivel, fade: info.estacoes[0].fade },
      pixelsDoRobo: diferenca(com.arquivo, sem.arquivo), captura: com };
    r.passou = aos17s.pagina.estado === 'pronto' && !aos17s.robo.carregado && !r.encerrado && r.estado === 'pronto'
      && r.segundosAtePronto >= 20 && r.robo.carregado && r.robo.visivel && r.robo.fade >= 1 && r.pixelsDoRobo > 100;
    return r;
  } finally { await fechar(a); lento.closeAllConnections(); await new Promise((ok) => lento.close(ok)); }
}
async function glbLento(paralelo) {
  process.stderr.write('GLB lento\n');
  paralelo.liberar();
  resumo.glbLento = await paralelo.resultado;
  exigir(resumo.glbLento.passou, `GLB lento derrubou a viagem ou o robô não apareceu: ${JSON.stringify(resumo.glbLento)}`);
}
async function controlesNegativos() {
  // Cada mutação é entregue por uma cópia física do HTML compilado. dist/ permanece intacto.
  const copia=mkdtempSync(join(tmpdir(),'rov-viagem-negativo-'));
  cpSync(dist,copia,{recursive:true});
  const pagina=join(copia,'teste-3d/viagem/index.html'), original=readFileSync(pagina,'utf8');
  const quebras={
    pixels:`const s=document.createElement('style');s.textContent='[data-cena] canvas{visibility:hidden!important}';document.head.append(s);`,
    contraste:`const s=document.createElement('style');s.textContent='.cartao__texto *{color:#17140f!important;background:#17140f!important}';document.head.append(s);`,
    enquadramento:`const o=window.__viagemCena.objetos();o.camera.position.x=100;o.camera.lookAt(100,1,-12);o.camera.updateMatrixWorld();o.ambiente.renderizar();`,
    tamanho:`const o=window.__viagemCena.objetos();o.camera.position.set(-1.6,1.8,48);o.camera.lookAt(-1.6,1.3,-12);o.camera.updateMatrixWorld();o.ambiente.renderizar();`,
    travessia:`const o=window.__viagemCena.objetos();o.porta.luzes()[0].intensity=50000;o.ambiente.renderizar();`,
    // Baixo sem as compensações (véu com fator preso em 1 e luzes da porta sem o corte de 30%), como antes da correção. Medido diante
    // do vão aberto (P_VAO): ali o quadro quebrado passa de 3% dos pixels com um canal em 255 e o bom fica em 0. No meio do vão
    // (P_TRAVESSIA) a sala escura atual deixa a mesma quebra em ~1%, abaixo do limite, e o controle deixava de provar a medida.
    travessiaBaixo:`const o=window.__viagemCena.objetos(),m=o.porta.raiz.getObjectByName('veu').material;Object.defineProperty(m,'blendAlpha',{get:()=>1,set:()=>{}});
      for(const l of o.porta.luzes()){let v=l.intensity;Object.defineProperty(l,'intensity',{get:()=>v,set:x=>{v=x/.7}});}window.__viagemCena.avancar();`,
    // Câmera final baixa, como antes da correção: Rematrícula e barras dela na frente do telão.
    oclusao:`const o=window.__viagemCena.objetos();o.camera.position.set(0,1.7,-30);o.camera.lookAt(0,4.2,-58);o.camera.updateMatrixWorld();o.ambiente.renderizar();`,
    agenda:`const o=window.__viagemCena.objetos();o.camera.fov=170;o.camera.updateProjectionMatrix();o.ambiente.renderizar();`,
    destaque:`const o=window.__viagemCena.objetos();o.estacoes.forEach(e=>{const f=e.robo.destacar;e.robo.destacar=()=>f(0)});window.__viagemCena.avancar();`,
    gesto:`const o=window.__viagemCena.objetos();o.estacoes.forEach(e=>{const f=e.robo.posar;e.robo.posar=()=>f(0)});window.__viagemCena.avancar();`,
    robo:`const o=window.__viagemCena.objetos();Object.defineProperty(o.estacoes[0].robo.raiz,'visible',{get:()=>false,set:()=>{}});o.ambiente.renderizar();`,
    orcamento:`const o=window.__viagemCena.objetos();for(let i=0;i<8;i++)o.renderer.render(o.cena,o.camera);`,
    orcamentoBaixo:`const o=window.__viagemCena.objetos();o.ambiente.definirQualidade('baixo');for(let i=0;i<8;i++)o.renderer.render(o.cena,o.camera);`,
    reversao:`const v=window.__viagem.instancia(),f=v.progresso;v.progresso=p=>{if(p>.5)f(p)};`,
    memoria:`const o=window.__viagemCena.objetos();o.estacoes.forEach(e=>e.robo.descartar=()=>{});`,
    canvas:`const o=window.__viagemCena.objetos();o.renderer.domElement.remove=()=>{};`,
    bitmaps:`ImageBitmap.prototype.close=function(){};`,
    layout:`document.querySelector('#viagem').style.height='2000px';`,
    telaAusente:`window.__viagemCena.avancar();`,
    telaVazia:`const o=window.__viagemCena.objetos();o.tela.raiz.children.forEach(m=>{if(m.material.isShaderMaterial){m.material.fragmentShader='void main(){gl_FragColor=vec4(0.,0.,0.,1.);}';m.material.needsUpdate=true;}});o.ambiente.renderizar();`,
    telaPequena:`const o=window.__viagemCena.objetos();o.camera.fov=170;o.camera.updateProjectionMatrix();o.ambiente.renderizar();`,
    // Vitrine que não desenha nada (todas as malhas ocultas e sem atualização): a sonda de pixels tem de reprovar.
    vitrineVazia:`const o=window.__viagemCena.objetos();o.vitrine.raiz.traverse(m=>{if(m.isMesh)m.visible=false});o.vitrine.atualizar=()=>{};o.ambiente.renderizar();`,
  };
  const dados=resumo.controlesNegativos;
  negativo=await abrirNavegador('swiftshader',copia);
  // O GLB lento quebrado espera ~40 s de rede: abre na cópia intacta e corre atrás das outras quebras.
  const lentoNegativo=glbLentoParalelo(negativo,true);await lentoNegativo.abriu;
  for(const [nome,js]of Object.entries(quebras)){
    process.stderr.write(`Controle negativo ${nome}\n`);
    // telaAusente: o telão fica oculto desde a carga (a cópia prende raiz.visible em false assim que a cena existe).
    const desdeACarga=nome==='telaAusente'?`const prender=setInterval(()=>{const o=window.__viagemCena?.objetos();if(!o?.tela)return;clearInterval(prender);Object.defineProperty(o.tela.raiz,'visible',{get:()=>false,set:()=>{}});},5);`:'';
    writeFileSync(pagina,original.replace('</head>',`<script>${desdeACarga}window.__quebrar=()=>{${js}};</script></head>`));
    const a=await abrir(375,812,{nav:negativo,consulta:nome==='travessiaBaixo'?'?verificar=1&manual=1&qualidade=baixo':CONSULTA});
    const p=nome.startsWith('tela')||nome==='oclusao'?P_TELA_FIM:nome==='agenda'?ate('agenda',.76):nome==='travessiaBaixo'?P_VAO:nome.startsWith('travessia')?P_TRAVESSIA:nome.startsWith('vitrine')?ate('vitrine',.88):ate('atendimento',.76);
    await ir(a,p);
    const antes=await a.avaliar('window.__viagemCena.info()'), layout=await a.avaliar('window.__viagem.info()');
    const f=await foto(a,`negativo-${nome}-antes`);
    await a.avaliar('window.__quebrar()');
    let valor,rejeitou=false;
    if(nome==='pixels'){
      const c=await a.avaliar(CARTAO),cap=await foto(a,`negativo-${nome}`);valor=pixels(cap.arquivo,[c]);rejeitou=!valor.passou;
    }else if(nome==='contraste'){
      valor=await a.avaliar(CARTAO);rejeitou=!cartaoOk(valor);
    }else if(nome==='enquadramento'){
      const i=await a.avaliar('window.__viagemCena.info()');valor=i.estacoes[0];rejeitou=!enquadrado(valor,await a.avaliar(CARTAO),375,812);
    }else if(nome==='tamanho'){
      const i=await a.avaliar('window.__viagemCena.info()');valor=Math.hypot(i.estacoes[0].enquadramento[0]-i.estacoes[0].peito[0],i.estacoes[0].enquadramento[1]-i.estacoes[0].peito[1]);rejeitou=valor<28&&!enquadrado(i.estacoes[0],await a.avaliar(CARTAO),375,812);
    }else if(nome==='travessia'||nome==='travessiaBaixo'){
      const q=await foto(a,`negativo-${nome}`),cartao=await a.avaliar(CARTAO);valor=pixels(q.arquivo,[cartao]);const luz=await a.avaliar('window.__viagemCena.objetos().porta.luzes()[0].intensity');valor.luz=luz;
      if(nome==='travessia')rejeitou=!travessiaOk(luz,valor)&&luz>=.2&&valor.fracaoSaturada>=.15;
      else{
        // O quadro sem a quebra passa na medida e o quebrado reprova na mesma medida, no mesmo p.
        valor.antes=pixels(f.arquivo,[cartao]);
        rejeitou=vaoOk(valor.antes)&&!vaoOk(valor)&&valor.fracaoCanal255>=.03;
      }
    }else if(nome==='oclusao'){
      valor=await a.avaliar(OCLUSAO);rejeitou=!oclusaoOk(valor)&&(valor.roboCobre>=.005||valor.barrasCobrem>=.005);
    }else if(nome==='agenda'){
      valor=await a.avaliar('window.__viagemCena.info().estacoes[2].capsulaPx');rejeitou=valor<4;
    }else if(nome==='destaque'||nome==='gesto'){
      const i=await a.avaliar('window.__viagemCena.info().estacoes[0]');valor={destaque:i.destaque,t:i.t};rejeitou=nome==='destaque'?i.destaque<=.95:i.t<=.7;
    }else if(nome==='robo'){
      const s=await foto(a,'negativo-robo-sem');
      await a.avaliar('window.__viagemCena.objetos().estacoes[0].robo.raiz.visible=true;window.__viagemCena.objetos().ambiente.renderizar()');
      const c=await foto(a,'negativo-robo-com');valor=diferenca(s.arquivo,c.arquivo);rejeitou=valor<=100;
    }else if(nome==='orcamento'||nome==='orcamentoBaixo'){
      const fator=nome==='orcamentoBaixo'?.5:1;
      valor=await a.avaliar('window.__viagemCena.info().render');rejeitou=!orcamentoOk(valor,fator)&&valor.calls>ORCAMENTO.chamadas*fator&&valor.triangles>ORCAMENTO.triangulos*fator;
    }else if(nome==='reversao'){
      await ir(a,ate('rematricula',.5));const b=await a.avaliar('window.__viagemCena.info().camera');await ir(a,p);
      const c=await a.avaliar('window.__viagemCena.info().camera');valor=Math.hypot(...c.map((n,i)=>n-antes.camera[i]));rejeitou=valor>=.03;
    }else if(['memoria','canvas','bitmaps'].includes(nome)){
      await a.avaliar('window.__viagem.descartar()');valor=await a.avaliar('({memoria:window.__viagemCena.info().memoria,canvas:document.querySelectorAll("canvas").length,bitmaps:window.__bitmapsInfo()})');rejeitou=!memoriaOk(valor);
    }else if(nome==='layout'){
      valor=await a.avaliar('window.__viagem.info()');rejeitou=valor.altura!==layout.altura||valor.depois!==layout.depois;
    }else if(nome==='telaAusente'){
      // A mesma sonda da rodada normal em p = 1: conteúdo na região do telão e pixels que somem sem o telão.
      const cap=await foto(a,'negativo-tela-ausente'),cartao=await a.avaliar(CARTAO);
      const conteudo=conteudoTela(cap.arquivo,await a.avaliar(REGIAO_TELA),cartao);
      await a.avaliar('(()=>{const o=window.__viagemCena.objetos();o.tela.raiz.visible=false;o.ambiente.renderizar()})()');
      const sem=await foto(a,'negativo-tela-ausente-sem');
      valor={conteudo,pixelsDaTela:diferenca(cap.arquivo,sem.arquivo),info:(await a.avaliar('window.__viagemCena.info()')).tela};
      rejeitou=!(valor.conteudo.passou&&valor.pixelsDaTela>100);
    }else if(nome==='vitrineVazia'){
      const com=await foto(a,'negativo-vitrine-com');
      await a.avaliar('(()=>{const o=window.__viagemCena.objetos();o.vitrine.raiz.visible=false;o.ambiente.renderizar()})()');
      const sem=await foto(a,'negativo-vitrine-sem');valor=diferenca(com.arquivo,sem.arquivo);rejeitou=valor<=1000;
    }else if(nome==='telaVazia'||nome==='telaPequena'){
      const c=await foto(a,`negativo-${nome}-medida`);
      valor=conteudoTela(c.arquivo,await a.avaliar(REGIAO_TELA),await a.avaliar(CARTAO));
      rejeitou=!valor.passou&&(nome==='telaVazia'?valor.variancia<=100:valor.amostras<=100);
    }
    dados[nome]={copia,sha256Html:hash(readFileSync(pagina)),valor,rejeitou,
      antes:f,depois:await foto(a,`negativo-${nome}-depois`)};
    exigir(rejeitou,`Controle negativo ${nome} foi aceito`);
    await fechar(a);
  }
  const chunk=join(copia,'_astro',readdirSync(join(copia,'_astro')).find(f=>f.startsWith('viagem3d.')&&f.endsWith('.js')));
  const fonte=readFileSync(chunk,'utf8');
  const trocarFonte=(padrao,troca)=>{const alterada=fonte.replace(padrao,troca);if(alterada===fonte)throw new Error('Padrão negativo não encontrado no build');writeFileSync(chunk,alterada);return hash(alterada)};
  writeFileSync(pagina,original);
  const hashTextura=trocarFonte(/qualidade:[\w$]+===`alto`\?`alto`:`baixo`/,'qualidade:`alto`');
  const textura=await abrir(375,812,{nav:negativo,consulta:'?verificar=1&manual=1',antes:"Object.defineProperty(navigator,'deviceMemory',{value:8});Object.defineProperty(navigator,'hardwareConcurrency',{value:8});"});
  await ir(textura,1);const medidaTextura=await textura.avaliar('window.__viagemCena.info().tela');
  dados.textura={copia,chunk,sha256:hashTextura,largura:medidaTextura.largura,bytesGpu:medidaTextura.bytesGpu,rejeitou:medidaTextura.largura!==720};exigir(dados.textura.rejeitou,'Controle de textura passou');await fechar(textura);
  const hashReducao=trocarFonte(/[\w$]+\.info\(\)\.largura===1440/,'false');
  const reducao=await abrir(375,812,{nav:negativo});await ir(reducao,1);
  await reducao.avaliar('for(let i=0;i<30;i++)window.__viagemCena.medirGuarda(80)');
  const medidaReducao=await reducao.avaliar('window.__viagemCena.info()');
  dados.reducaoTexturas={copia,chunk,sha256:hashReducao,nivel:medidaReducao.nivel,largura:medidaReducao.tela.largura,
    rejeitou:medidaReducao.nivel==='medio'&&medidaReducao.tela.largura!==720};
  exigir(dados.reducaoTexturas.rejeitou,'Controle da redução de texturas passou');await fechar(reducao);
  const hashLaco=trocarFonte(/return!([\w$]+)&&([\w$]+)&&!document.hidden&&!([\w$]+)/,'return!$1&&!$3');
  const laco=await abrir(375,812,{nav:negativo,consulta:'?verificar=1&qualidade=baixo&guarda=0'});
  await laco.avaliar('scrollTo({top:document.querySelector("#viagem-depois").offsetTop+innerHeight,behavior:"instant"})');await esperar(laco,'!window.__viagemCena.info().visivel');
  const fora=await laco.avaliar('window.__viagemCena.info().passos');await dormir(3000);const foraDepois=await laco.avaliar('window.__viagemCena.info().passos');
  dados.lacoEstado=await laco.avaliar('({hidden:document.hidden,cena:window.__viagemCena.info().quadro,visivel:window.__viagemCena.info().visivel,pagina:window.__viagem.info()})');
  const frente=await negativo.aba();abertos.add(frente);await frente.cdp('Page.bringToFront');await esperar(laco,'document.hidden');
  const oculto=await laco.avaliar('window.__viagemCena.info().passos');await dormir(3000);const ocultoDepois=await laco.avaliar('window.__viagemCena.info().passos');
  dados.laco={copia,chunk,sha256:hashLaco,fora,foraDepois,oculto,ocultoDepois,rejeitou:fora!==foraDepois,
    // Na aba oculta o próprio Chrome suspende o rAF: a cópia sem a condição não consegue quebrar essa pausa.
    abaOculta:'rAF suspenso pelo navegador'};exigir(dados.laco.rejeitou,'Controle de pausa passou');await fechar(frente);await fechar(laco);writeFileSync(chunk,fonte);
  // Ordem real de rede: a cópia começa os quatro downloads no head, antes da porta.
  writeFileSync(pagina,original.replace('</head>',`<script>${ESTACOES.map(e=>`fetch('${e.glb}');`).join('')}</script></head>`));
  const a=await abrir(375,812,{nav:negativo});await ir(a,1);
  const ordem=await a.avaliar('({rede:window.__rede,cargas:window.__viagemCena.info().cargas,pintura:performance.getEntriesByType("paint").find(e=>e.name==="first-contentful-paint").startTime})');
  const cedo=ESTACOES.slice(1).every(e=>ordem.rede.find(r=>r.url===e.glb).inicio<ordem.cargas.find(c=>c.id===e.id&&c.evento==="inicio").ms);
  dados.carga={copia,sha256Html:hash(readFileSync(pagina)),...ordem,antesDaPintura:ordem.rede[0].inicio<ordem.pintura,rejeitou:cedo&&ordem.rede[0].inicio<ordem.pintura};exigir(dados.carga.rejeitou,'Controle de carga antecipada/primeira pintura passou');await fechar(a);
  // Um build que deixa de atrasar rAF deve reprovar a medida do atraso injetado.
  writeFileSync(pagina,original.replace('</head>',`<script>const timeoutReal=setTimeout;window.setTimeout=(fn,ms,...a)=>timeoutReal(fn,ms===90?0:ms,...a);</script></head>`));
  const b=await abrir(375,812,{nav:negativo,antes:`window.__atrasos=[];const raf=requestAnimationFrame;window.requestAnimationFrame=f=>raf(()=>{const t=performance.now();setTimeout(()=>{window.__atrasos.push(performance.now()-t);f(performance.now())},90)});`});
  await b.avaliar('new Promise(ok=>{let n=0;const q=()=>++n===12?ok():requestAnimationFrame(q);requestAnimationFrame(q)})');
  const atraso=quantil(await b.avaliar('window.__atrasos'),.5);dados.atraso={copia,sha256Html:hash(readFileSync(pagina)),mediana:atraso,rejeitou:atraso<85};exigir(atraso<85,'Controle de atraso passou');await fechar(b);
  // A cópia sem opacidade de focus-within é percorrida com Tab real.
  writeFileSync(pagina,original.replace('</head>',`<style>#viagem.ativa .cartao.cartao:focus-within{opacity:0!important}</style></head>`));
  const c=await abrir(375,812,{nav:negativo});await c.avaliar('document.querySelector(".viagem__pular").focus()');
  await c.cdp('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await c.cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  const opacidade=await c.avaliar('getComputedStyle(document.activeElement.closest(".cartao")).opacity');dados.foco={copia,sha256Html:hash(readFileSync(pagina)),opacidade,rejeitou:opacidade!=='1'};exigir(opacidade!=='1','Controle de foco passou');await fechar(c);
  // bfcache: a cópia engole o pageshow restaurado (sem remontar), a mesma prova precisa reprovar.
  writeFileSync(pagina,original.replace('</head>',`<script>addEventListener('pageshow',e=>{if(e.persisted)e.stopImmediatePropagation()},true);</script></head>`));
  const bf=await provarBfcache(negativo,'quebrado');dados.bfcache={copia,sha256Html:hash(readFileSync(pagina)),estado:bf.depois.estado,canvas:bf.depois.canvas,persistida:bf.persistida,cartao:bf.cartao.opacidade,captura:bf.captura,rejeitou:!bf.passou};
  exigir(dados.bfcache.rejeitou,'Controle de bfcache passou');
  lentoNegativo.liberar();
  const lentoQuebrado=await lentoNegativo.resultado;
  dados.glbLento={copia,quebra:'leitura do robô com cache no-store',...lentoQuebrado,rejeitou:!lentoQuebrado.passou};
  exigir(dados.glbLento.rejeitou,'Controle do GLB lento passou');
  await negativo.fechar();negativo=null;
}
// ---- Caminho estático com os 7 quadros: tamanho por tela, carga preguiçosa, CLS e posição dos blocos ----
const IDS_ESTATICO = ['porta', 'sala', ...ESTACOES.map(e => e.id), 'tela', 'vitrine'];
// O alt tem de descrever o que o quadro mostra (para cada robô, o gesto).
const ALT_ESPERADO = { porta: [/porta/i, /fechada/i], sala: [/sala/i], atendimento: [/ouvido/i, /ligação/i], pagamento: [/pulso/i, /relógio/i],
  agenda: [/mão aberta/i, /horário/i], rematricula: [/tablet/i], tela: [/telão/i, /site/i], vitrine: [/notebook/i, /celular/i, /site/i] };
const LIMITE_CLS = 0.01;
// Mede a página estática já carregada: atributos, tamanho escolhido por tela, pedidos antes de rolar, CLS depois de rolar
// tudo com latência nos pedidos novos (as imagens preguiçosas chegam com a imagem já à vista, o pior caso para o layout).
const MEDIR_ESTATICO = `(async () => {
  const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
  const secao = document.querySelector('#viagem');
  const itens = [...secao.querySelectorAll('.cartao, .estacao-sala')];
  const caixa = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, right: r.right, bottom: r.bottom + scrollY, w: r.width, h: r.height }; };
  const pedidos = () => performance.getEntriesByType('resource').map((e) => new URL(e.name).pathname).filter((n) => /estacao-.*\\.webp$/.test(n));
  const topo = { pedidos: pedidos(), tops: itens.map((i) => caixa(i.querySelector('img')).y), cls: window.__cls };
  const passo = Math.max(200, innerHeight * .8);
  for (let y = 0; y < document.documentElement.scrollHeight; y += passo) { scrollTo(0, y); await dormir(350); }
  scrollTo(0, document.documentElement.scrollHeight);
  const imgs = itens.map((i) => i.querySelector('img'));
  await Promise.all(imgs.map((i) => i.complete && i.naturalWidth ? 1 : new Promise((r) => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); setTimeout(r, 6000); })));
  await dormir(400);
  scrollTo(0, 0); await dormir(200);
  const cls = window.__cls;
  return { topo, cls, altura: innerHeight, largura: innerWidth, dpr: devicePixelRatio, overflow: document.documentElement.scrollWidth > innerWidth,
    secao: caixa(secao), estado: secao.dataset.estado, ativa: secao.classList.contains('ativa'),
    itens: itens.map((it, k) => { const img = imgs[k], texto = it.querySelector('.cartao__texto'), botao = it.querySelector('.viagem__botao');
      return { id: it.dataset.cartao ?? 'sala', caixa: caixa(it), fig: caixa(img), texto: texto ? caixa(texto) : null, botao: botao ? caixa(botao) : null,
        img: { loading: img.getAttribute('loading'), fetchpriority: img.getAttribute('fetchpriority'), width: img.getAttribute('width'), height: img.getAttribute('height'),
          alt: img.getAttribute('alt'), sizes: img.getAttribute('sizes'), srcset: img.getAttribute('srcset'), clientWidth: img.clientWidth, clientHeight: img.clientHeight,
          arquivo: Number(/-(\\d+)\\.webp/.exec(img.currentSrc)?.[1]), currentSrc: new URL(img.currentSrc).pathname, completo: img.complete && img.naturalWidth > 0 } }; }) };
})()`;
const cruza = (a, b) => a && b && a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom;
// Julga uma medida; devolve a lista de condições violadas (vazia = passou). Os controles negativos esperam uma condição pelo nome.
function julgarEstatico(m, { trilha = false } = {}) {
  const f = [];
  if (m.itens.map(i => i.id).join() !== IDS_ESTATICO.join()) f.push(`ordem: ${m.itens.map(i => i.id)}`);
  m.itens.forEach((it, k) => {
    const i = it.img, id = it.id;
    if (i.loading !== (k === 0 ? 'eager' : 'lazy')) f.push(`loading: ${id} é ${i.loading}`);
    if (k === 0 && i.fetchpriority !== 'high') f.push('loading: a primeira imagem sem fetchpriority alto');
    if (i.width !== '1440' || i.height !== '900') f.push(`atributos: ${id} sem width/height 1440x900`);
    if (!i.completo) f.push(`carga: ${id} não carregou`);
    if (Math.abs(i.clientWidth / i.clientHeight - 1.6) > 0.02) f.push(`proporção: ${id} ${i.clientWidth}x${i.clientHeight}`);
    const necessaria = Math.min(i.clientWidth * m.dpr, 1440);
    if (i.arquivo < necessaria - 1) f.push(`borrada: ${id} usa ${i.arquivo} px para ${Math.round(necessaria)} px`);
    if (i.arquivo > 2 * i.clientWidth * m.dpr && i.arquivo !== 720) f.push(`desperdício: ${id} usa ${i.arquivo} px para ${Math.round(i.clientWidth * m.dpr)} px`);
    if (typeof i.alt !== 'string' || i.alt.length < 40 || !ALT_ESPERADO[id].every(r => r.test(i.alt))) f.push(`alt: ${id} não descreve o quadro/gesto (${i.alt})`);
    if (it.fig.x < -0.5 || it.fig.right > m.largura + 0.5) f.push(`largura: ${id} fora da tela`);
    if (it.texto && (it.texto.x < -0.5 || it.texto.right > m.largura + 0.5)) f.push(`largura: cartão ${id} fora da tela`);
    if (it.texto && cruza(it.fig, it.texto)) f.push(`sobreposição: figura e cartão de ${id}`);
    const anterior = m.itens[k - 1];
    if (anterior && anterior.caixa.bottom > it.caixa.y + 0.5) f.push(`sobreposição: ${anterior.id} entra em ${id}`);
  });
  const ultimo = m.itens.at(-1);
  if (ultimo.caixa.bottom > m.secao.bottom + 0.5) f.push('sobreposição: último bloco passa do fim da seção');
  if (m.overflow) f.push('overflow horizontal');
  if (m.topo.pedidos.length >= IDS_ESTATICO.length) f.push(`preguiça: ${m.topo.pedidos.length} imagens pedidas antes de rolar`);
  if (!m.topo.pedidos.some(n => n.includes('estacao-porta'))) f.push('preguiça: a primeira imagem não foi pedida');
  const tarde = m.itens.filter((it, k) => m.topo.tops[k] > m.altura + 2600 && m.topo.pedidos.some(n => n.includes(`estacao-${it.id}-`)));
  if (tarde.length) f.push(`preguiça: ${tarde.map(t => t.id)} pedida muito antes de chegar`);
  if (!(m.cls <= LIMITE_CLS)) f.push(`cls: ${m.cls.toFixed(4)} acima de ${LIMITE_CLS}`);
  // Oferta do topo: sem vazio acima e com o botão na primeira tela.
  const porta = m.itens[0];
  if (porta.fig.y - m.secao.y > 140) f.push(`vazio: oferta começa ${Math.round(porta.fig.y - m.secao.y)} px abaixo do topo da seção`);
  if (porta.botao.y >= m.altura) f.push('vazio: botão da oferta fora da primeira tela');
  if (trilha && Math.abs(m.secao.h - TRILHA_TELAS * m.altura) > 1) f.push(`trilha: seção com ${m.secao.h} px em vez de ${TRILHA_TELAS * m.altura}`);
  return f;
}
async function medirEstatico(w, h, { nav = navegador, modo = 'reduzido', dpr = 1, latencia = 450, folhaId = null } = {}) {
  const a = await abrir(w, h, { nav, pronto: false, consulta: '?verificar=1', reduzido: modo === 'reduzido', bloquear: modo === 'bloqueado' ? ['*viagem3d*'] : [], dpr, semBarras: true });
  try {
    if (modo === 'bloqueado') await esperar(a, 'window.__viagem.info().encerrado', 30000);
    await a.avaliar('document.fonts.ready.then(() => new Promise(r => setTimeout(r, 300)))');
    await a.cdp('Network.emulateNetworkConditions', { offline: false, latency: latencia, downloadThroughput: -1, uploadThroughput: -1 });
    const m = await a.avaliar(MEDIR_ESTATICO);
    const falhasMedida = julgarEstatico(m, { trilha: modo === 'bloqueado' });
    let fotos = null;
    if (folhaId) {
      fotos = [];
      for (const id of IDS_ESTATICO) {
        await a.avaliar(`document.querySelector('${id === 'sala' ? '.estacao-sala' : `[data-cartao=${id}]`}').scrollIntoView({ block: 'start', behavior: 'instant' })`);
        await a.avaliar('new Promise(r => setTimeout(r, 120))');
        fotos.push({ ...(await foto(a, `${folhaId}-${id}`)), legenda: id });
      }
    }
    return { m, falhas: falhasMedida, fotos };
  } finally { await fechar(a); }
}
const resumirEstatico = ({ m, falhas }) => ({ estado: m.estado, ativa: m.ativa, dpr: m.dpr, cls: m.cls, alturaSecao: m.secao.h, pedidosAntesDeRolar: m.topo.pedidos.length,
  imagens: m.itens.map(i => ({ id: i.id, arquivo: i.img.arquivo, largura: i.img.clientWidth, altura: i.img.clientHeight, loading: i.img.loading, topo: Math.round(i.fig.y - m.secao.y) })),
  passou: falhas.length === 0, falhas });
async function estaticos() {
  resumo.estaticos = {};
  // Chrome próprio: as abas daqui precisam estar à frente (imagem preguiçosa só carrega em aba visível) e a rodada 3D roda em paralelo.
  navEstatico = await abrirNavegador();
  try { await estaticosEm(navEstatico); } finally { await navEstatico.fechar(); navEstatico = null; }
}
async function estaticosEm(nav) {
  for (const [modo, dprs] of [['reduzido', [1, 2]], ['bloqueado', [1]]]) {
    for (const [w, h] of TELAS) for (const dpr of dprs.filter(d => d === 1 || w === 1440 || w === 375)) {
      const vp = `${w}x${h}`, chave = `${modo} ${vp} @${dpr}x`;
      process.stderr.write(`Estático ${chave}\n`);
      const r = await medirEstatico(w, h, { nav, modo, dpr, folhaId: dpr === 1 ? `estatico-${modo}-${vp}` : null });
      resumo.estaticos[chave] = { ...resumirEstatico(r), fotos: r.fotos };
      exigir(r.falhas.length === 0, `Estático ${chave}: ${r.falhas.join('; ')}`);
      exigir(modo === 'bloqueado' ? r.m.estado === 'estatico' && r.m.ativa : r.m.estado === 'estatico' && !r.m.ativa, `Estático ${chave}: modo inesperado ${r.m.estado}/${r.m.ativa}`);
      if (r.fotos) resumo.estaticos[chave].folha = await folha(null, `folha-estatico-${modo}-${vp}`, r.fotos, nav);
    }
  }
  const todos = Object.values(resumo.estaticos);
  resumo.estaticosResumo = { paginas: todos.length, clsMax: Math.max(...todos.map(e => e.cls)), limiteCls: LIMITE_CLS, imagensPorPagina: IDS_ESTATICO.length,
    arquivosPorTela: Object.fromEntries(Object.entries(resumo.estaticos).filter(([k]) => k.startsWith('reduzido')).map(([k, e]) => [k, [...new Set(e.imagens.map(i => i.arquivo))].join('/')])) };
}
// Controles negativos do caminho estático: cada quebra, numa cópia do build, tem de violar a condição esperada.
async function controlesEstaticos() {
  const copia = mkdtempSync(join(tmpdir(), 'rov-estatico-negativo-'));
  cpSync(dist, copia, { recursive: true });
  const pagina = join(copia, 'teste-3d/viagem/index.html'), original = readFileSync(pagina, 'utf8');
  const estilo = (css) => (h) => h.replace('</head>', `<style>${css}</style></head>`);
  const quebras = {
    // Sem width/height e sem a proporção do CSS, as imagens sem dimensão empurram o texto quando chegam: CLS.
    cls: { tag: 'cls:', modo: 'reduzido', w: 1440, h: 900, html: (h) => estilo('.cartao__imagem{aspect-ratio:auto!important;height:auto!important}')(h.replace(/ width="1440" height="900"/g, '')) },
    preguica: { tag: 'preguiça:', modo: 'reduzido', w: 1440, h: 900, html: (h) => h.replace(/loading="lazy"/g, 'loading="eager"') },
    borrada: { tag: 'borrada:', modo: 'reduzido', w: 1440, h: 900, dpr: 2, html: (h) => h.replace(/srcset="([^"]*?) 720w, [^"]*? 1440w"/g, 'srcset="$1 720w"') },
    desperdicio: { tag: 'desperdício:', modo: 'reduzido', w: 375, h: 812, html: (h) => h.replace(/srcset="[^"]*? 720w, ([^"]*?) 1440w"/g, 'srcset="$1 1440w"') },
    proporcao: { tag: 'proporção:', modo: 'reduzido', w: 1440, h: 900, html: estilo('.cartao__imagem{height:200px!important;aspect-ratio:auto!important}') },
    largura: { tag: 'largura:', modo: 'reduzido', w: 375, h: 812, html: estilo('.cartao__figura{width:150vw!important;max-width:none!important}') },
    alt: { tag: 'alt:', modo: 'reduzido', w: 1440, h: 900, html: (h) => h.replace(/(<img class="cartao__imagem" src="\/media\/viagem\/estacao-[^"]*" srcset="[^"]*" )alt="[^"]*"/g, '$1alt="Robô"') },
    // O centro antigo: linhas de 1/6 da trilha com o cartão centrado (480 px vazios acima da oferta).
    centrado: { tag: 'vazio:', modo: 'bloqueado', w: 1440, h: 900, html: estilo('#viagem.ativa.estatica .viagem__cartoes{align-content:normal!important;grid-template-rows:repeat(6,minmax(0,1fr))!important}#viagem.ativa.estatica .cartao{align-self:stretch!important;min-height:80svh!important;align-items:center!important}') },
    trilha: { tag: 'trilha:', modo: 'bloqueado', w: 1440, h: 900, html: estilo('#viagem.ativa{height:auto!important}') },
    sobreposicao: { tag: 'sobreposição:', modo: 'reduzido', w: 1440, h: 900, html: estilo('.cartao{margin-bottom:-150px!important}') },
  };
  const nav = await abrirNavegador('swiftshader', copia);
  resumo.controlesEstaticos = {};
  try {
    for (const [nome, q] of Object.entries(quebras)) {
      process.stderr.write(`Controle negativo estático ${nome}\n`);
      writeFileSync(pagina, q.html(original));
      if (q.html(original) === original) throw new Error(`Quebra ${nome} não alterou o HTML`);
      const r = await medirEstatico(q.w, q.h, { nav, modo: q.modo, dpr: q.dpr ?? 1 });
      const violadas = r.falhas.filter(x => x.startsWith(q.tag));
      resumo.controlesEstaticos[nome] = { sha256Html: hash(readFileSync(pagina)), condicao: q.tag, violadas, cls: r.m.cls, rejeitou: violadas.length > 0 };
      exigir(violadas.length > 0, `Controle estático ${nome} foi aceito (esperava violar "${q.tag}")`);
    }
  } finally { await nav.fechar(); rmSync(copia, { recursive: true, force: true }); }
}
// Tamanho de quadro por nível: mediana de 12 quadros (rAF) no nível fixo, sem a guarda, perto da Agenda (a cena mais pesada).
// Informativa no SwiftShader (tempos de software); o limite de 50 ms só é julgado pela guarda de desempenho, nas etapas acima.
async function niveisFixos() {
  resumo.desempenho.niveis = {};
  // No SwiftShader um quadro leva mais de 90 ms e o atraso se sobrepõe ao desenho: o controle usa 800 ms, acima de qualquer quadro medido.
  const ATRASO = `window.__atrasos=[];const raf=window.requestAnimationFrame;window.requestAnimationFrame=fn=>raf(()=>{const t=performance.now();setTimeout(()=>{window.__atrasos.push(performance.now()-t);fn(performance.now())},800)});`;
  const medir = async (nivel, w, h, antes = '') => {
    const a = await abrir(w, h, { consulta: `?verificar=1&guarda=0&qualidade=${nivel}`, antes });
    await ir(a, TRECHOS.agenda[0] + (TRECHOS.agenda[1] - TRECHOS.agenda[0]) * .76, false);
    await a.avaliar('window.__viagemCena.esperarCargas()');
    await esperar(a, 'Math.abs(window.__viagem.info().renderP-window.__viagem.info().alvo)<.002', 90000);
    const t = await a.avaliar(`new Promise((ok) => { const d = []; let u = 0; const f = (n) => { if (u) d.push(n - u); u = n; if (d.length >= 12) ok(d); else requestAnimationFrame(f); }; requestAnimationFrame(f); setTimeout(() => ok(d), 100000); })`);
    const info = await a.avaliar('window.__viagemCena.info()');
    await fechar(a);
    return { t, info };
  };
  for (const [nivel, w, h] of [['medio', 768, 1024], ['baixo', 375, 812]]) {
    process.stderr.write(`Quadro no nível ${nivel}\n`);
    const { t, info } = await medir(nivel, w, h);
    resumo.desempenho.niveis[nivel] = { tela: `${w}x${h}`, amostras: t.length, p50: quantil(t, .5), p95: quantil(t, .95), limiteGuarda: GUARDA_MS,
      abaixoDoLimite: quantil(t, .5) <= GUARDA_MS, nivel: info.nivel, render: info.render, renderer: info.renderer };
    exigir(t.length === 12 && quantil(t, .5) > 0 && info.nivel === nivel, `Quadro no nível ${nivel}: medida inválida`);
  }
  // Controle negativo da medida: o mesmo nível com 800 ms de atraso injetado em cada rAF tem de medir pelo menos 700 ms (o quadro passa a ser dominado pelo atraso).
  process.stderr.write('Quadro no nível baixo com atraso injetado\n');
  const limpo = resumo.desempenho.niveis.baixo.p50, { t } = await medir('baixo', 375, 812, ATRASO);
  resumo.desempenho.niveis.controleAtraso = { p50Limpo: limpo, p50ComAtraso: quantil(t, .5), atrasoInjetadoMs: 800, rejeitou: quantil(t, .5) >= 700 };
  exigir(resumo.desempenho.niveis.controleAtraso.rejeitou, `Controle da medida por nível: atraso de 800 ms não apareceu (${limpo} -> ${quantil(t, .5)})`);
}
function inspecionar(){
  // Folhas que a pessoa abre: a viagem e os caminhos de falha de cada tamanho.
  resumo.folhasInspecao=TELAS.flatMap(([w,h])=>{const vp=`${w}x${h}`;return [resumo.telas[vp]?.folha,resumo.telas[vp]?.folhaVolta,resumo.folhasFalhas?.[vp]].filter(Boolean).map(f=>({tela:vp,...f}));});
  if(resumo.baixo?.folha)resumo.folhasInspecao.push({tela:'baixo / 375x812',...resumo.baixo.folha});
  if(resumo.home?.folha)resumo.folhasInspecao.push({tela:'home (/) p = 0 e 0,3',...resumo.home.folha});
  // Caminho estático com os 7 quadros (sem a viagem e depois da carga) e os 14 arquivos WebP gravados.
  for(const [chave,e] of Object.entries(resumo.estaticos??{}))if(e.folha)resumo.folhasInspecao.push({tela:`estático ${chave}`,...e.folha});
  for(const id of IDS_ESTATICO)for(const largura of [1440,720]){const arquivo=join(dist,'..','public/media/viagem',`estacao-${id}-${largura}.webp`);
    resumo.folhasInspecao.push({tela:`quadro ${id} ${largura}`,arquivo,sha256:hash(readFileSync(arquivo))});}
  const modelo=join(pasta,'notas-modelo.json');
  writeFileSync(modelo,JSON.stringify({rodada:join(pasta,'resumo.json'),metodo:'Folhas abertas com a ferramenta de imagem; nota escrita depois de ver cada uma.',
    folhas:Object.fromEntries(resumo.folhasInspecao.map(f=>[f.arquivo,{sha256:f.sha256,nota:'pendente'}]))},null,2));
  resumo.inspecaoVisual={estado:'pendente',modeloDeNotas:modelo,comando:`node scripts/check-viagem.mjs --notas <notas.json>`};
  process.stderr.write(`INSPECAO pendente: abra as folhas e preencha ${modelo}\n`);
}
let total;
try{
  // O relógio global deixa tempo para a limpeza antes do timeout externo (o comando do portão usa 25 minutos). A rodada leva
  // cerca de 17 minutos no SwiftShader com a etapa da home; 22 mantêm folga sem passar do timeout externo.
  total=setTimeout(()=>{falhas.push('Prazo global de 22 minutos esgotado');finalizar().finally(()=>process.exit(1))},22*60000);
  navegador=await abrirNavegador();
  // ROV_VIAGEM_SO=etapa,etapa roda só parte das etapas (depuração); uma rodada parcial nunca passa.
  const so=process.env.ROV_VIAGEM_SO?.split(',');
  const etapa=async(nome,f)=>{if(so&&!so.includes(nome))return;const t0=Date.now();try{await f();}finally{(resumo.etapasSegundos??={})[nome]=(Date.now()-t0)/1000;}};
  const soEstaticos = process.env.ROV_VIAGEM_ESTATICOS === '1' && so?.join(',') === 'estaticos,controlesEstaticos';
  if(so && !soEstaticos)falhas.push(`Rodada parcial: ${so.join(',')}`);
  // O GLB lento (~22 s de rede) corre numa aba parada enquanto a rodada normal trabalha.
  const lento=!so||so.includes('glbLento')?glbLentoParalelo(navegador):null;
  if(lento)await lento.abriu;
  // O capturador chama estas medidas separadamente, antes do portão completo.
  if(soEstaticos) { await etapa('estaticos',estaticos); await etapa('controlesEstaticos',controlesEstaticos); }
  await etapa('normal',normal);
  await etapa('caminho',caminho);
  await etapa('transicoes',transicoes);
  if(lento)await etapa('glbLento',()=>glbLento(lento));
  await etapa('descartar',descartar);
  await etapa('falhas',falhasPrevistas);
  await etapa('home',home);
  await etapa('teclado',teclado);
  await etapa('bfcache',bfcache);
  await etapa('laco',laçoEQualidade);
  await etapa('desempenho',()=>desempenho('swiftshader'));
  await etapa('lento',()=>desempenho('lento',navegador,true));
  if(process.env.ROV_VIAGEM_NIVEIS === '1') await etapa('niveis',niveisFixos);
  await etapa('controles',controlesNegativos);
  if(!so && process.env.ROV_SEM_GPU!=='1'){
    await navegador.fechar();navegador=await abrirNavegador('hardware');
    await desempenho('hardware');resumo.gpu='executada';
  }
  if(!so){await folhasFalhas();inspecionar();}
}catch(e){falhas.push(e.stack??String(e));}
finally{clearTimeout(total);await finalizar();}
async function finalizar(){
  for(const a of abertos){try{await a.fechar()}catch{}}abertos.clear();
  servidorLento?.closeAllConnections();if(servidorLento?.listening)await new Promise(ok=>servidorLento.close(ok));
  for(const n of [negativo,navegador,navEstatico]){try{await n?.fechar()}catch(e){falhas.push(`Limpeza: ${e.message}`)}}negativo=navegador=navEstatico=null;
  resumo.ok=falhas.length===0;
  resumo.sumario={
    ok:resumo.ok, gpu:resumo.gpu, duracaoSegundos:(Date.now()-iniciado)/1000,
    telas:Object.keys(resumo.telas),
    capturasIda:Object.values(resumo.telas).reduce((n,t)=>n+t.ida.length,0),
    capturasVolta:Object.values(resumo.telas).reduce((n,t)=>n+t.volta.length,0),
    chamadasMax:Math.max(0,...Object.values(resumo.telas).flatMap(t=>[...t.ida,...t.volta].map(r=>r.render.calls))),
    triangulosMax:Math.max(0,...Object.values(resumo.telas).flatMap(t=>[...t.ida,...t.volta].map(r=>r.render.triangles))),
    chamadasBaixoMax:Math.max(0,...(resumo.baixo?.quadros??[]).map(r=>r.render.calls)),
    triangulosBaixoMax:Math.max(0,...(resumo.baixo?.quadros??[]).map(r=>r.render.triangles)),
    contrasteMinimo:Math.min(...Object.values(resumo.telas).flatMap(t=>t.ida.map(r=>r.cartao.contrasteMinimo))),
    ciclosDescarte:resumo.descarte.length,
    caminhosFalha:Object.keys(resumo.falhasPrevistas),
    controlesNegativos:Object.values(resumo.controlesNegativos).filter(c=>c.rejeitou).length,
    nivelSwiftShader:resumo.desempenho.swiftshader?.nivelQueSegurou??null,
    caminhoLento:resumo.desempenho.lento?.nivelQueSegurou??null,
    bfcache:resumo.bfcache?{passou:resumo.bfcache.passou,persistida:resumo.bfcache.persistida,estado:resumo.bfcache.depois.estado}:null,
    glbLento:resumo.glbLento?{passou:resumo.glbLento.passou,segundosAtePronto:resumo.glbLento.segundosAtePronto,estado:resumo.glbLento.estado}:null,
    travessiaCanal255Max:Math.max(0,...Object.values(resumo.telas).flatMap(t=>t.ida.filter(r=>r.p===P_TRAVESSIA).map(r=>r.pixels.fracaoCanal255)),...(resumo.baixo?.quadros??[]).filter(q=>q.pixels).map(q=>q.pixels.fracaoCanal255)),
    oclusaoTelaMax:Math.max(0,...Object.values(resumo.telas).flatMap(t=>t.ida.filter(r=>r.oclusao).map(r=>Math.max(r.oclusao.roboCobre,r.oclusao.barrasCobrem))),...(resumo.baixo?.quadros??[]).filter(q=>q.oclusao).map(q=>Math.max(q.oclusao.roboCobre,q.oclusao.barrasCobrem))),
    estaticos:resumo.estaticosResumo??null,
    home:resumo.home?{html:resumo.home.html?.problemas.length===0,controlesHtml:Object.values(resumo.home.html?.controles??{}).filter(c=>c.rejeitou).length,telas3d:Object.keys(resumo.home.telas??{}),estaticos:Object.keys(resumo.home.estaticos??{}),menorContrasteCabecalho:Math.min(...Object.values(resumo.home.telas??{}).flatMap(t=>t.quadros.filter(q=>q.cabecalhoContraste).map(q=>q.cabecalhoContraste.minimo)))}:null,
    controlesEstaticos:Object.values(resumo.controlesEstaticos??{}).filter(c=>c.rejeitou).length,
    quadroPorNivel:Object.fromEntries(Object.entries(resumo.desempenho.niveis??{}).filter(([n])=>n!=='controleAtraso').map(([n,r])=>[n,{p50:r.p50,p95:r.p95,abaixoDoLimite:r.abaixoDoLimite}])),
    controleMedidaPorNivel:resumo.desempenho.niveis?.controleAtraso??null,
    inspecaoVisual:resumo.inspecaoVisual.estado??'pendente',
    relatorio:join(pasta,'resumo.json'),falhas,
  };
  writeFileSync(join(pasta,'resumo.json'),JSON.stringify(resumo,null,2));
  process.stdout.write(JSON.stringify(resumo,null,2)+'\n');process.exitCode=resumo.ok?0:1;
}
