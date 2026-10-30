#!/usr/bin/env node
// Quadros fixos da viagem (/teste-3d/viagem/): um por momento, renderizados pela própria cena 3D no nível `alto`,
// salvos em public/media/viagem/estacao-<id>-1440.webp e -720.webp para o caminho estático da página.
//   node scripts/capturar-estacoes-viagem.mjs             captura e grava as 16 imagens (exige dist/ novo)
//   node scripts/capturar-estacoes-viagem.mjs --conferir  recaptura numa pasta temporária e confere as 16 gravadas
//   node scripts/capturar-estacoes-viagem.mjs --og        grava só public/media/og/home.jpg (cena da porta, 1200 x 630)
// Renderer: o `alto` pede o hardware (--use-angle=d3d11, PC com GPU). Com ROV_SEM_GPU=1 captura no SwiftShader no
// mesmo `alto` (a mesma imagem, só mais lenta), registra "gpu": "pulada: sem GPU" e o renderer usado.
// O --conferir confere as gravadas (arquivos, dimensões, limite de 1 MB, sondas de imagem em branco/quebrada), compara
// cada uma com a recaptura e prova a própria sonda num controle negativo (cópia do build com o canvas escondido).
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { dist, raiz } from './lib/navegador.mjs';
import { abrirNavegador, dimensoesWebp, dormir, hash } from './capturar-site-viagem.mjs';
import { ESTACOES, TRECHOS } from '../src/scripts/viagem/roteiro.js';

const ROTA = '/teste-3d/viagem/?verificar=1&manual=1&qualidade=alto&guarda=0';
const LARGURAS = [1440, 720];
const TELA = [1440, 900];
const LIMITE_BYTES = 1024 * 1024;
const QUALIDADE_WEBP = 92;
// Momento = id da imagem e progresso p do scroll em que a cena para. As estações param no pico do gesto
// (0,76 do trecho, o mesmo ponto onde o check da viagem mede gesto, destaque e enquadramento). O telão para no
// último instante do trecho dele (o trecho é [início, fim): p = fim já é a vitrine) e a vitrine, em p = 1, com o
// notebook e o celular lado a lado e as capturas já rolando até o fim.
export const MOMENTOS = [
  { id: 'porta', p: 0 },
  { id: 'sala', p: TRECHOS.travessia[1] },
  ...ESTACOES.map((e) => ({ id: e.id, p: TRECHOS[e.id][0] + (TRECHOS[e.id][1] - TRECHOS[e.id][0]) * 0.76 })),
  { id: 'tela', p: TRECHOS.tela[1] - 1e-4 },
  { id: 'vitrine', p: 1 },
];
export const arquivoDe = (id, largura) => `estacao-${id}-${largura}.webp`;

// Sonda numérica de uma imagem decodificada: uma imagem em branco, toda preta ou sem o objeto reprova.
// Sem fundo escuro uniforme (desvio), com luz suficiente (claros) e com o âmbar da marca (ambar).
const SONDA = `(async (dados) => {
  const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(dados), (c) => c.charCodeAt(0))], { type: 'image/webp' }));
  const c = document.createElement('canvas'); c.width = bitmap.width; c.height = bitmap.height;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(bitmap, 0, 0); bitmap.close();
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
  let soma = 0, quadrados = 0, claros = 0, ambar = 0, n = 0;
  for (let y = 0; y < height; y += 2) for (let x = 0; x < width; x += 2) {
    const i = (y * width + x) * 4, r = data[i], g = data[i + 1], b = data[i + 2];
    const l = .2126 * r + .7152 * g + .0722 * b; soma += l; quadrados += l * l; n++;
    if (r > 65 && g > 55 && b > 40) claros++;
    if (r > 110 && r - b > 55 && g > r * .35 && g < r * .92) ambar++;
  }
  const media = soma / n;
  // Miniatura 48x30 para comparar a recaptura com a gravada sem depender de bytes idênticos.
  const m = document.createElement('canvas'); m.width = 48; m.height = 30;
  const mc = m.getContext('2d', { willReadFrequently: true }); mc.drawImage(c, 0, 0, 48, 30);
  const mini = Array.from(mc.getImageData(0, 0, 48, 30).data);
  return { largura: width, altura: height, luminanciaMedia: media, desvio: Math.sqrt(Math.max(0, quadrados / n - media * media)),
    fracaoClara: claros / n, ambar, mini };
})`;
// Limites das sondas: medidos nas 16 imagens boas (ver "sondas" no JSON); uma imagem em branco/preta fica abaixo.
const LIMITES = { desvio: 6, fracaoClara: 0.002, ambar: 40 };
const sondaOk = (s) => s.desvio >= LIMITES.desvio && s.fracaoClara >= LIMITES.fracaoClara && s.ambar >= LIMITES.ambar;
// Diferença média absoluta (0 a 255) entre as miniaturas de duas imagens.
const diferencaMini = (a, b) => a.reduce((soma, v, i) => soma + (i % 4 === 3 ? 0 : Math.abs(v - b[i])), 0) / ((a.length / 4) * 3);
const DIFERENCA_MAXIMA = 6;

async function sondar(aba, buffer) {
  const { mini, ...resto } = await aba.avaliar(`${SONDA}(${JSON.stringify(buffer.toString('base64'))})`);
  return { ...resto, mini };
}

/** Passa por todos os momentos numa só página e devolve os quadros (Buffer WebP) por largura. */
async function capturarMomentos(navegador, rodada, momentos = MOMENTOS) {
  const aba = await navegador.aba();
  const quadros = [];
  try {
    await aba.cdp('Emulation.setScrollbarsHidden', { hidden: true });
    await aba.tamanho(...TELA);
    await aba.ir(ROTA);
    await aba.esperar('!!window.__viagem');
    await aba.esperar('window.__viagem.info().estado === "pronto" || window.__viagem.info().encerrado');
    const inicio = await aba.avaliar('window.__viagem.info()');
    if (inicio.estado !== 'pronto') throw new Error(`Viagem não iniciou: ${JSON.stringify(inicio)}`);
    // Só a cena: sem cartões HTML, sem cabeçalho e sem o link de pular. A composição volta ao centro (a câmera da
    // viagem desloca a imagem para dar lugar ao cartão; na página estática o cartão fica ao lado da imagem).
    await aba.avaliar(`(() => { const s = document.createElement('style');
      s.textContent = '.viagem__cartoes, .viagem__pular, header.topo, #viagem-depois { visibility: hidden !important }'; document.head.append(s); })()`);
    const renderer = await aba.avaliar('window.__viagemCena.info().renderer');
    rodada.renderer = renderer;
    const software = /SwiftShader|llvmpipe|Software/i.test(renderer ?? '');
    if (process.env.ROV_SEM_GPU !== '1' && software) throw new Error(`O \`alto\` pede o renderer de hardware; veio ${renderer}. Em ambiente sem GPU use ROV_SEM_GPU=1.`);
    for (const { id, p } of momentos) {
      process.stderr.write(`Momento ${id} (p = ${p.toFixed(4)})\n`);
      await aba.avaliar(`window.__viagem.progresso(${p})`);
      await aba.avaliar('window.__viagemCena.esperarCargas()');
      await aba.avaliar('window.__viagemCena.avancar(150)');
      const info = await aba.avaliar(`(() => { const o = window.__viagemCena.objetos(); o.camera.clearViewOffset(); if (${JSON.stringify(id)} === 'tela') { o.camera.rotateX(.08); o.camera.updateMatrixWorld(); } o.ambiente.renderizar();
        const i = window.__viagemCena.info(); return { p: i.p, nivel: i.nivel, estacoes: i.estacoes.map((e) => ({ id: e.id, carregado: e.carregado, visivel: e.visivel, destaque: e.destaque, t: e.t })), tela: i.tela, vitrine: i.vitrine, render: i.render }; })()`);
      if (info.nivel !== 'alto') throw new Error(`Nível ${info.nivel} no momento ${id}: o quadro tem de sair no alto.`);
      const estacao = info.estacoes.find((e) => e.id === id);
      if (estacao && !(estacao.carregado && estacao.visivel && estacao.destaque > 0.95 && estacao.t > 0.7)) throw new Error(`Gesto de ${id} fora do pico: ${JSON.stringify(estacao)}`);
      if (id === 'tela' && !info.tela.pronto) throw new Error('Telão sem textura no momento da captura.');
      if (id === 'vitrine' && !(info.vitrine?.pronto && info.vitrine.texturas === 2 && info.vitrine.visivel && info.vitrine.revelado >= 0.99 && info.vitrine.blocosMontados === info.vitrine.blocos)) {
        throw new Error(`Vitrine sem as capturas ou fora do fim da montagem: ${JSON.stringify(info.vitrine)}`);
      }
      // Dois quadros de pintura para o compositor entregar o último desenho.
      await aba.avaliar('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))');
      const caixa = await aba.avaliar(`(() => { const r = document.querySelector('[data-cena]').getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; })()`);
      if (Math.round(caixa.width) !== TELA[0] || Math.round(caixa.height) !== TELA[1]) throw new Error(`Palco ${caixa.width}x${caixa.height} fora de ${TELA.join('x')} em ${id}`);
      for (const largura of LARGURAS) {
        const { data } = await aba.cdp('Page.captureScreenshot', { format: 'webp', quality: QUALIDADE_WEBP, captureBeyondViewport: false,
          clip: { x: caixa.x, y: caixa.y, width: TELA[0], height: TELA[1], scale: largura / TELA[0] } });
        quadros.push({ id, p, largura, dados: Buffer.from(data, 'base64'), render: info.render });
      }
    }
    // Telão já com a textura? esperarCargas aguarda; a sonda do check da viagem cobre o conteúdo dele.
    return quadros;
  } finally { await aba.fechar().catch(() => {}); }
}

// Imagem de compartilhamento da home: a cena da porta (p = 0) num quadro de 1200 x 630, JPEG de qualidade 88, o mesmo
// formato das outras de public/media/og/. A câmera da viagem desloca a porta para a direita e deixa a parede branca à
// esquerda, onde entram só o logotipo da ROV e o título da porta (roteiro.js), em grafite.
const OG = { arquivo: 'public/media/og/home.jpg', largura: 1200, altura: 630, qualidade: 88 };

async function capturarOg() {
  const modo = process.env.ROV_SEM_GPU === '1' ? 'swiftshader' : 'hardware';
  const navegador = await abrirNavegador(modo);
  try {
    const aba = await navegador.aba();
    await aba.cdp('Emulation.setScrollbarsHidden', { hidden: true });
    await aba.tamanho(OG.largura, OG.altura);
    await aba.ir(ROTA);
    await aba.esperar('!!window.__viagem');
    await aba.esperar('window.__viagem.info().estado === "pronto" || window.__viagem.info().encerrado');
    const inicio = await aba.avaliar('window.__viagem.info()');
    if (inicio.estado !== 'pronto') throw new Error(`Viagem não iniciou: ${JSON.stringify(inicio)}`);
    await aba.avaliar(`(() => { const s = document.createElement('style');
      s.textContent = '.viagem__acoes, .viagem__pular, #viagem-depois, header.topo .menu-botao, header.topo .menu { visibility: hidden !important }'; document.head.append(s); })()`);
    await aba.avaliar('window.__viagem.progresso(0)');
    await aba.avaliar('window.__viagemCena.esperarCargas()');
    await aba.avaliar('window.__viagemCena.avancar(150)');
    await aba.avaliar('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))');
    const { data } = await aba.cdp('Page.captureScreenshot', { format: 'jpeg', quality: OG.qualidade, captureBeyondViewport: false,
      clip: { x: 0, y: 0, width: OG.largura, height: OG.altura, scale: 1 } });
    writeFileSync(join(raiz, OG.arquivo), Buffer.from(data, 'base64'));
    console.log(JSON.stringify({ og: OG.arquivo, tamanho: `${OG.largura}x${OG.altura}`, bytes: Buffer.from(data, 'base64').length }));
  } finally { await navegador.fechar(); }
}

async function capturar() {
  const conferir = process.argv.includes('--conferir');
  if (!existsSync(join(dist, 'teste-3d/viagem/index.html'))) throw new Error('dist/ sem a viagem. Rode "npm run build" antes.');
  const semGpu = process.env.ROV_SEM_GPU === '1';
  const modo = semGpu ? 'swiftshader' : 'hardware';
  const destino = conferir ? mkdtempSync(join(tmpdir(), 'rov-estacoes-recaptura-')) : join(raiz, 'public/media/viagem');
  mkdirSync(destino, { recursive: true });
  const rodada = { conferir, gpu: semGpu ? 'pulada: sem GPU' : 'executada', modo, renderer: null, nivel: 'alto', tela: TELA.join('x'), qualidadeWebp: QUALIDADE_WEBP };
  const falhas = [];
  const exigir = (ok, msg) => { if (!ok) falhas.push(msg); return Boolean(ok); };
  let quadros;
  const navegador = await abrirNavegador(modo);
  try { quadros = await capturarMomentos(navegador, rodada); } finally { await navegador.fechar(); }
  for (const q of quadros) writeFileSync(join(destino, arquivoDe(q.id, q.largura)), q.dados);

  // Confere as gravadas (em modo normal são as acabadas de gravar) e compara com a recaptura.
  const sonda = await abrirNavegador(modo);
  const imagens = [];
  let aba;
  try {
    aba = await sonda.aba();
    await aba.ir('/teste-3d/viagem/?verificar=1');
    for (const { id, p } of MOMENTOS) for (const largura of LARGURAS) {
      const arquivo = arquivoDe(id, largura), caminho = join(raiz, 'public/media/viagem', arquivo);
      const registro = { id, p, largura, arquivo, caminho, existe: existsSync(caminho) };
      imagens.push(registro);
      if (!exigir(registro.existe, `Falta ${arquivo}`)) continue;
      const gravada = readFileSync(caminho), nova = readFileSync(join(destino, arquivo));
      const [w, h] = dimensoesWebp(gravada);
      Object.assign(registro, { dimensoes: [w, h], bytes: gravada.length, sha256: hash(gravada) });
      exigir(w === largura && h === Math.round(TELA[1] * largura / TELA[0]), `${arquivo}: dimensões ${w}x${h}`);
      exigir(gravada.length > 0 && gravada.length <= LIMITE_BYTES, `${arquivo}: ${gravada.length} bytes (limite ${LIMITE_BYTES})`);
      registro.sonda = await sondar(aba, gravada);
      registro.sondaOk = sondaOk(registro.sonda);
      exigir(registro.sondaOk, `${arquivo}: sonda de imagem reprovou ${JSON.stringify({ ...registro.sonda, mini: undefined })}`);
      if (conferir) {
        const outra = await sondar(aba, nova);
        registro.recaptura = { caminho: join(destino, arquivo), sha256: hash(nova), bytes: nova.length, dimensoes: dimensoesWebp(nova), diferencaMedia: diferencaMini(registro.sonda.mini, outra.mini) };
        exigir(registro.recaptura.diferencaMedia <= DIFERENCA_MAXIMA, `${arquivo}: recaptura difere ${registro.recaptura.diferencaMedia.toFixed(2)} (máximo ${DIFERENCA_MAXIMA})`);
        exigir(registro.recaptura.dimensoes[0] === w && registro.recaptura.dimensoes[1] === h, `${arquivo}: dimensões da recaptura`);
      }
      delete registro.sonda.mini;
    }
  } finally { await sonda.fechar(); }
  // Cada 720 é a mesma cena do 1440 (a diferença das miniaturas é pequena entre os pares).
  rodada.controleNegativo = null;
  if (conferir) rodada.controleNegativo = await controleNegativo(modo, imagens, exigir);
  if (conferir) {
    const teste = spawnSync(process.execPath, [join(raiz, 'scripts/check-viagem.mjs')], {
      env: { ...process.env, ROV_VIAGEM_ESTATICOS: '1', ROV_VIAGEM_SO: 'estaticos,controlesEstaticos' },
      encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
    });
    process.stderr.write(teste.stderr ?? '');
    if (teste.error) throw teste.error;
    const resultado = JSON.parse(teste.stdout);
    rodada.estaticos = resultado.estaticos;
    rodada.estaticosResumo = resultado.estaticosResumo;
    rodada.controlesEstaticos = resultado.controlesEstaticos;
    rodada.estaticosExitCode = teste.status;
    exigir(teste.status === 0, `Verificação estática falhou: ${resultado.falhas.join('; ')}`);
  }
  const resumo = { ...rodada, imagens, bytes: imagens.reduce((s, i) => s + (i.bytes ?? 0), 0), limites: { ...LIMITES, diferencaMaxima: DIFERENCA_MAXIMA, bytes: LIMITE_BYTES }, falhas, ok: falhas.length === 0 };
  console.log(JSON.stringify(resumo, null, 2));
  if (!resumo.ok) process.exitCode = 1;
}

// Controle negativo: cópia do build com o canvas escondido recaptura o momento `atendimento`; a mesma sonda tem de
// reprovar o quadro. Também reprova uma imagem sintética toda preta.
async function controleNegativo(modo, imagens, exigir) {
  const copia = mkdtempSync(join(tmpdir(), 'rov-estacoes-negativo-'));
  const resultado = { copia };
  try {
    cpSync(dist, copia, { recursive: true });
    const pagina = join(copia, 'teste-3d/viagem/index.html');
    writeFileSync(pagina, readFileSync(pagina, 'utf8').replace('</head>', '<style>[data-cena] canvas{visibility:hidden!important}</style></head>'));
    const navegador = await abrirNavegador(modo, copia);
    try {
      const rodada = {};
      const quadros = await capturarMomentos(navegador, rodada, MOMENTOS.filter((m) => m.id === 'atendimento'));
      const aba = await navegador.aba();
      try {
        await aba.ir('/teste-3d/viagem/?verificar=1');
        const quebrado = quadros.find((q) => q.largura === 1440);
        resultado.canvasEscondido = { sha256: hash(quebrado.dados), bytes: quebrado.dados.length, sonda: await sondar(aba, quebrado.dados) };
        const { mini: _m, ...visivel } = resultado.canvasEscondido.sonda; resultado.canvasEscondido.sonda = visivel;
        resultado.canvasEscondido.rejeitou = !sondaOk(resultado.canvasEscondido.sonda);
        exigir(resultado.canvasEscondido.rejeitou, 'Controle negativo: a sonda aceitou o quadro com o canvas escondido');
        // Preto puro: gerado no navegador e codificado em WebP.
        const preto = await aba.avaliar(`(async () => { const c = document.createElement('canvas'); c.width = 1440; c.height = 900;
          const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1440, 900);
          return (await new Promise((r) => c.toBlob(r, 'image/webp', .8)).then((b) => b.arrayBuffer()).then((a) => btoa(String.fromCharCode(...new Uint8Array(a))))); })()`);
        const s = await sondar(aba, Buffer.from(preto, 'base64'));
        const { mini: _n, ...pretoVisivel } = s;
        resultado.preto = { sonda: pretoVisivel, rejeitou: !sondaOk(s) };
        exigir(resultado.preto.rejeitou, 'Controle negativo: a sonda aceitou uma imagem preta');
        // A comparação com a gravada também falha: o quadro quebrado difere muito do `atendimento` bom.
        const boa = imagens.find((i) => i.id === 'atendimento' && i.largura === 1440);
        const gravada = await sondar(aba, readFileSync(boa.caminho));
        resultado.diferencaParaAGravada = diferencaMini(gravada.mini, s.mini);
        resultado.diferencaRejeitou = resultado.diferencaParaAGravada > DIFERENCA_MAXIMA;
        exigir(resultado.diferencaRejeitou, 'Controle negativo: a comparação aceitou uma imagem preta como recaptura');
      } finally { await aba.fechar().catch(() => {}); }
    } finally { await navegador.fechar(); }
  } finally { rmSync(copia, { recursive: true, force: true }); }
  return resultado;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  (process.argv.includes('--og') ? capturarOg() : capturar()).catch((erro) => { console.error(erro.stack); process.exitCode = 1; });
}
