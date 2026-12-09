// Pipeline de mídia (docs/MOTION.md): normaliza os vídeos e gera quadros .webp, loops, keyframes e o manifest.
// Uso: node scripts/extract-frames.mjs [--force] [--only S1,L0]
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, writeFile, rename, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import sharp from 'sharp';
import { chapters, loops, motion, fpsDoTrecho } from '../src/config/motion.ts';

const VERSAO = '1.2.0'; // mude ao alterar a lógica: invalida o cache
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = {
  videos: path.join(RAIZ, 'assets/videos'),
  kfAssets: path.join(RAIZ, 'assets/keyframes'),
  kfVideo: path.join(RAIZ, 'assets/keyframes/from-video'),
  norm: path.join(RAIZ, '.cache/normalized'),
  tmp: path.join(RAIZ, '.cache/tmp'),
  estado: path.join(RAIZ, '.cache/frames-state.json'),
  frames: path.join(RAIZ, 'public/frames'),
  video: path.join(RAIZ, 'public/video'),
  kfPublic: path.join(RAIZ, 'public/keyframes'),
};
const DESK = { fps: motion.fps.desktop, w: 1440, h: 810, q: 85 };
const MOB = { fps: motion.fps.mobile, w: 720, h: 405, q: 78 };
const FADE_LOOP_S = 1;
const TEMA_PLACEHOLDER = { theme: 'light-on-dark', tint: '#BFE3FF' };
const FOCUS_PADRAO = [0.62, 0.45];

const args = process.argv.slice(2);
const FORCE = args.includes('--force');
const ONLY = (() => {
  const i = args.indexOf('--only');
  return i >= 0 && args[i + 1] ? new Set(args[i + 1].split(',').map((s) => s.trim())) : null;
})();

// ---------- utilitários ----------

/** Executa o ffmpeg e devolve o stderr; rejeita com o final do log se falhar. */
function ffmpeg(argv) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegPath, ['-hide_banner', '-nostdin', '-y', ...argv], { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => (err += d));
    p.on('error', reject);
    p.on('close', (code) =>
      code === 0 ? resolve(err) : reject(new Error(`ffmpeg falhou (${code}): ${err.trim().split('\n').slice(-6).join(' | ')}`)),
    );
  });
}

function hashArquivo(arq) {
  return new Promise((resolve, reject) => {
    const h = createHash('sha1');
    createReadStream(arq).on('data', (d) => h.update(d)).on('end', () => resolve(h.digest('hex'))).on('error', reject);
  });
}
const hashTexto = (t) => createHash('sha1').update(t).digest('hex');

async function listar(dir, ext) {
  try {
    return (await readdir(dir)).filter((f) => f.endsWith(ext)).sort();
  } catch {
    return [];
  }
}
const existe = (...arqs) => arqs.every((a) => existsSync(a));
const num4 = (i) => String(i).padStart(4, '0');
const arredonda = (v, n = 2) => Number(v.toFixed(n));

/** Conta quadros decodificando até o fim (ffprobe não vem no pacote). */
async function contarQuadros(arq) {
  const err = await ffmpeg(['-i', arq, '-map', '0:v:0', '-f', 'null', '-']);
  const m = [...err.matchAll(/frame=\s*(\d+)/g)].pop();
  if (!m) throw new Error(`não consegui contar os quadros de ${arq}`);
  return Number(m[1]);
}

// ---------- normalização ----------

/** fps da origem, lido do cabeçalho (ffprobe não vem no pacote). */
async function fpsDaOrigem(entrada) {
  const err = await new Promise((resolve) => {
    const p = spawn(ffmpegPath, ['-hide_banner', '-nostdin', '-i', entrada], { stdio: ['ignore', 'ignore', 'pipe'] });
    let e = '';
    p.stderr.on('data', (d) => (e += d));
    p.on('close', () => resolve(e));
  });
  const m = err.match(/Video:.*?,\s*([\d.]+)\s*fps/);
  if (!m) throw new Error(`não consegui ler o fps de ${entrada}`);
  return Number(m[1]);
}

/** fps por tela e do normalizado de um trecho (override `fps` e `pularInicio` do item em motion.ts). 'nativo' = fps da origem.
 *  O normalizado fica no maior dos dois; `pularInicio` conta quadros desse fps (quadros pretos sobrando da edição). */
async function planoDoTrecho(cfg, entrada) {
  const pedido = { desktop: fpsDoTrecho(cfg, 'desktop'), mobile: fpsDoTrecho(cfg, 'mobile') };
  const nativo = Object.values(pedido).includes('nativo') ? await fpsDaOrigem(entrada) : 0;
  // v17: `interpolar` (fps alvo, só desktop) gera quadros novos entre os do vídeo (minterpolate, compensação de movimento);
  // o celular segue no fps pedido (nativo = o da origem), tirado do normalizado interpolado.
  const interp = cfg.interpolar ?? 0;
  const desk = interp || (pedido.desktop === 'nativo' ? nativo : pedido.desktop);
  const mob = pedido.mobile === 'nativo' ? nativo : pedido.mobile;
  return { desk, mob, norm: Math.max(desk, mob), pular: cfg.pularInicio ?? 0, interp: interp > 0 };
}

/** Qualquer entrada → 1920×1080, fps do normalizado (24 por padrão), sem áudio, H.264 (.cache/normalized/<id>.mp4). */
async function normalizar(id, entrada, opc = {}) {
  const saida = path.join(P.norm, `${id}.mp4`);
  await mkdir(P.norm, { recursive: true });
  const pula = opc.pular ? `,trim=start_frame=${opc.pular},setpts=PTS-STARTPTS` : '';
  const taxa = opc.interp
    ? `minterpolate=fps=${opc.fps}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1`
    : `fps=${opc.fps ?? 24}`;
  await ffmpeg([
    '-i', entrada, '-map', '0:v:0', '-an',
    '-vf', `scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1,${taxa}${pula}`,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p', saida,
  ]);
  return saida;
}

/** Espera TODAS as tarefas terminarem (nada de processo órfão) e só então propaga o primeiro erro. */
async function todos(promessas) {
  const r = await Promise.allSettled(promessas);
  const ruim = r.find((x) => x.status === 'rejected');
  if (ruim) throw ruim.reason;
  return r.map((x) => x.value);
}

/** Troca uma pasta/arquivo público pela versão nova já validada. */
async function trocar(origem, destino) {
  await rm(destino, { recursive: true, force: true });
  await mkdir(path.dirname(destino), { recursive: true });
  await rename(origem, destino);
}

const jaNormalizados = new Set(); // com --force, normaliza cada vídeo uma só vez por execução

/** Reaproveita o normalizado se foi feito a partir do mesmo vídeo. */
async function garantirNormalizado(id, entrada, hashVideo, estado, opc = {}) {
  const arq = path.join(P.norm, `${id}.mp4`);
  const reg = estado.norm[id];
  const chave = hashVideo + VERSAO + (opc.fps && (opc.fps !== 24 || opc.pular || opc.interp) ? `|${opc.fps}|${opc.pular ?? 0}${opc.interp ? '|i' : ''}` : '');
  if ((!FORCE || jaNormalizados.has(id)) && reg?.hash === chave && existsSync(arq)) return { arq, quadros: reg.quadros };
  jaNormalizados.add(id);
  await normalizar(id, entrada, opc);
  const quadros = await contarQuadros(arq);
  estado.norm[id] = { hash: chave, quadros };
  return { arq, quadros };
}

/** v12: trecho recortado (`recorte` em motion.ts) → filtro `trim` sobre o normalizado, em quadros inclusivos; '' sem recorte. */
const filtroRecorte = (cfg) => (cfg.recorte ? `trim=start_frame=${cfg.recorte.de}:end_frame=${cfg.recorte.ate + 1},setpts=PTS-STARTPTS,` : '');

/** O quadro de índice `n` (base 0) do normalizado, em PNG. */
async function quadroN(norm, n, png) {
  await ffmpeg(['-i', norm, '-an', '-vf', `select=eq(n\\,${n})`, '-vsync', '0', '-frames:v', '1', png]);
  if (!existsSync(png)) throw new Error(`o quadro ${n} não existe em ${norm}`);
}
/** Primeiro quadro do trecho (o `recorte.de`, se houver). */
async function primeiroQuadro(norm, png, cfg = {}) {
  if (cfg.recorte) return quadroN(norm, cfg.recorte.de, png);
  await ffmpeg(['-i', norm, '-frames:v', '1', png]);
}
/** Último quadro do trecho (o `recorte.ate`, se houver). */
async function ultimoQuadro(norm, png, cfg = {}) {
  if (cfg.recorte) return quadroN(norm, cfg.recorte.ate, png);
  await ffmpeg(['-sseof', '-1', '-i', norm, '-update', '1', '-an', png]);
}

// ---------- imagens, tema e keyframes ----------

const sRGBparaLinear = (c) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();

/** Luminância relativa média (por pixel, em luz linear) e cor média da imagem. */
async function analisarCor(png) {
  const { data, info } = await sharp(png).resize(96, 54, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let lum = 0, r = 0, g = 0, b = 0;
  const n = info.width * info.height;
  for (let i = 0; i < data.length; i += 3) {
    r += data[i]; g += data[i + 1]; b += data[i + 2];
    lum += 0.2126 * sRGBparaLinear(data[i]) + 0.7152 * sRGBparaLinear(data[i + 1]) + 0.0722 * sRGBparaLinear(data[i + 2]);
  }
  return { luminancia: lum / n, tint: hex(r / n, g / n, b / n) };
}
const temaDe = (lum) => (lum > 0.6 ? 'dark-on-light' : 'light-on-dark');

/** PNG 1920×1080 → webp 1920 e 960 em public/keyframes (nome-1920.webp / nome-960.webp). */
async function publicarKeyframe(png, nome, destino = P.kfPublic) {
  await mkdir(destino, { recursive: true });
  for (const w of [1920, 960]) {
    await sharp(png).resize({ width: w }).webp({ quality: 85, effort: 6, smartSubsample: true }).toFile(path.join(destino, `${nome}-${w}.webp`));
  }
}
const kfPorTela = (nome) => ({ desktop: `/keyframes/${nome}-1920.webp`, mobile: `/keyframes/${nome}-960.webp` });

// ---------- trechos ----------

async function gerarSequencia(norm, dir, cfg) {
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  await ffmpeg([
    '-i', norm, '-an',
    '-vf', `${cfg.recorte ? filtroRecorte({ recorte: cfg.recorte }) : ''}fps=${cfg.fps},scale=${cfg.w}:${cfg.h}:flags=lanczos`,
    // bgra: o libwebp recebe RGB convertido em BT.709 (fiel ao vídeo); com yuv420p o WebP sai com desvio de cor
    '-c:v', 'libwebp', '-quality', String(cfg.q), '-compression_level', '4', '-pix_fmt', 'bgra', '-start_number', '1',
    path.join(dir, '%04d.webp'),
  ]);
  return validarSequencia(dir);
}

/** Confere que existem 0001…N, todos com tamanho > 0; devolve N. */
async function validarSequencia(dir) {
  const arqs = await listar(dir, '.webp');
  if (!arqs.length) throw new Error(`nenhum quadro gerado em ${dir}`);
  for (let i = 0; i < arqs.length; i++) {
    const esperado = `${num4(i + 1)}.webp`;
    if (arqs[i] !== esperado) throw new Error(`sequência incompleta em ${dir}: faltou ${esperado}`);
    if ((await stat(path.join(dir, esperado))).size <= 0) throw new Error(`quadro vazio: ${esperado} em ${dir}`);
  }
  return arqs.length;
}

const rgbDe = async (src, cfg) =>
  sharp(src).resize(cfg.w, cfg.h, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });

/** quadro_i = último_anterior × (1 − α) + quadro_i × α, α = (i+1)/(n+1). */
/** Mistura a partir dos PNG sem perda de `dirPng` (não do WebP já codificado) e codifica uma vez só. */
async function fundirEmenda(dir, cfg, ultimoPng, n, dirPng) {
  const ref = (await rgbDe(ultimoPng, cfg)).data;
  const total = (await listar(dir, '.webp')).length;
  const qtd = Math.min(n, total);
  for (let i = 0; i < qtd; i++) {
    const arq = path.join(dir, `${num4(i + 1)}.webp`);
    const { data, info } = await sharp(path.join(dirPng, `${num4(i + 1)}.png`)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const a = (i + 1) / (n + 1);
    const out = Buffer.alloc(data.length);
    for (let k = 0; k < data.length; k++) out[k] = ref[k] * (1 - a) + data[k] * a;
    await sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } }).webp({ quality: cfg.q }).toFile(arq + '.tmp');
    await rename(arq + '.tmp', arq);
  }
  return qtd;
}

async function ssim(pngA, pngB) {
  const err = await ffmpeg(['-i', pngA, '-i', pngB, '-lavfi', 'ssim', '-f', 'null', '-']);
  const m = err.match(/All:([\d.]+)/);
  if (!m) throw new Error('não consegui ler o SSIM do ffmpeg');
  return Number(m[1]);
}

/** Processa um trecho com vídeo. `anterior` = { id, ultimoPng } do trecho de vídeo imediatamente anterior, se houver. */
async function processarTrecho(cfg, video, hashVideo, estado, anterior) {
  const plano = await planoDoTrecho(cfg, video);
  const desk = { ...DESK, ...cfg.webp?.desktop, fps: plano.desk, recorte: cfg.recorte };
  const mob = { ...MOB, ...cfg.webp?.mobile, fps: plano.mob, recorte: cfg.recorte };
  const { arq: norm } = await garantirNormalizado(cfg.id, video, hashVideo, estado, { fps: plano.norm, pular: plano.pular, interp: plano.interp });
  const tmp = path.join(P.tmp, cfg.id);
  await rm(tmp, { recursive: true, force: true });
  await mkdir(tmp, { recursive: true });
  await mkdir(P.kfVideo, { recursive: true });
  // Tudo é gerado em .cache/tmp e só publicado depois de validado
  const dirD = path.join(P.tmp, `${cfg.id}-desktop`);
  const dirM = path.join(P.tmp, `${cfg.id}-mobile`);

  const [nD, nM] = await todos([gerarSequencia(norm, dirD, desk), gerarSequencia(norm, dirM, mob)]);

  // v12: aviso se o primeiro quadro ainda é quase preto (sobra da edição): a transição do hero terminaria numa tela
  // preta. Corrige-se com `pularInicio` no trecho (quadros do fps normalizado).
  {
    const m = (await sharp(path.join(dirD, '0001.webp')).removeAlpha().greyscale().stats()).channels[0].mean;
    if (m < 25) console.warn(`[frames] AVISO ${cfg.id}: o primeiro quadro está quase preto (luminância média ${m.toFixed(0)}/255); use \`pularInicio\` em src/config/motion.ts`);
  }

  // Emenda com o trecho anterior
  let seam = null;
  if (anterior && motion.seamBlend.enabled && !cfg.semEmenda) {
    const primeiro = path.join(tmp, 'primeiro.png');
    await primeiroQuadro(norm, primeiro, cfg);
    const nota = await ssim(anterior.ultimoPng, primeiro);
    let fundidos = 0;
    if (nota < motion.seamBlend.threshold) {
      // Os primeiros n quadros saem em PNG sem perda (mesmo escalonamento da sequência) para a mistura
      const n = motion.seamBlend.frames;
      const pngD = path.join(tmp, 'emenda-desk');
      const pngM = path.join(tmp, 'emenda-mobile');
      await mkdir(pngD, { recursive: true });
      await mkdir(pngM, { recursive: true });
      await ffmpeg(['-i', norm, '-an', '-vf', `${filtroRecorte(cfg)}fps=${desk.fps},scale=${desk.w}:${desk.h}:flags=lanczos`, '-frames:v', String(n), '-start_number', '1', path.join(pngD, '%04d.png')]);
      await ffmpeg(['-i', norm, '-an', '-vf', `${filtroRecorte(cfg)}fps=${mob.fps},scale=${mob.w}:${mob.h}:flags=lanczos`, '-frames:v', String(n), '-start_number', '1', path.join(pngM, '%04d.png')]);
      fundidos = await fundirEmenda(dirD, desk, anterior.ultimoPng, n, pngD);
      await fundirEmenda(dirM, mob, anterior.ultimoPng, n, pngM);
    }
    seam = { from: anterior.id, to: cfg.id, ssim: arredonda(nota, 3), blended: fundidos };
  }

  // Keyframe de chegada = último quadro normalizado
  const fim = path.join(tmp, `${cfg.id}-fim.png`);
  await ultimoQuadro(norm, fim, cfg);
  const cor = await analisarCor(fim);
  const kfTmp = path.join(tmp, 'kf');
  await publicarKeyframe(fim, `${cfg.id}-fim`, kfTmp);
  // v12: 1º quadro como keyframe (fundo estático de "Como funciona": o croqui é o quadro 0 do S5).
  const inicio = path.join(tmp, `${cfg.id}-inicio.png`);
  if (cfg.keyframeInicio) {
    await primeiroQuadro(norm, inicio, cfg);
    await publicarKeyframe(inicio, `${cfg.id}-inicio`, kfTmp);
  }

  // Publicação: só agora as saídas antigas são trocadas
  await trocar(dirD, path.join(P.frames, 'desktop', cfg.id));
  await trocar(dirM, path.join(P.frames, 'mobile', cfg.id));
  for (const w of [1920, 960]) await trocar(path.join(kfTmp, `${cfg.id}-fim-${w}.webp`), path.join(P.kfPublic, `${cfg.id}-fim-${w}.webp`));
  await trocar(fim, path.join(P.kfVideo, `${cfg.id}-fim.png`));
  if (cfg.keyframeInicio) {
    for (const w of [1920, 960]) await trocar(path.join(kfTmp, `${cfg.id}-inicio-${w}.webp`), path.join(P.kfPublic, `${cfg.id}-inicio-${w}.webp`));
    await trocar(inicio, path.join(P.kfVideo, `${cfg.id}-inicio.png`));
  }
  await rm(tmp, { recursive: true, force: true });

  return {
    tipo: 'trecho', video: true,
    frames: { desktop: nD, mobile: nM },
    seconds: arredonda(nD / desk.fps),
    fps: { desktop: desk.fps, mobile: mob.fps }, pularInicio: plano.pular,
    theme: temaDe(cor.luminancia), tint: cor.tint, seam, keyframeInicio: Boolean(cfg.keyframeInicio),
  };
}

// ---------- loops ----------

/** Loop sem emenda: o último segundo do original funde no primeiro; o vídeo final fica 1 s mais curto. */
function filtroLoop(N, F) {
  const M = N - F;
  const expr = `A*(1-N/${F})+B*N/${F}`;
  return [
    '[0:v]split=3[a][b][c]',
    `[a]trim=start_frame=${M}:end_frame=${N},setpts=PTS-STARTPTS[tail]`,
    `[b]trim=start_frame=0:end_frame=${F},setpts=PTS-STARTPTS[head]`,
    `[c]trim=start_frame=${F}:end_frame=${M},setpts=PTS-STARTPTS[rest]`,
    `[tail][head]blend=all_expr='${expr}'[mix]`,
    '[mix][rest]concat=n=2:v=1:a=0[out]',
  ].join(';');
}

async function processarLoop(cfg, video, hashVideo, estado) {
  const { arq: norm, quadros: N } = await garantirNormalizado(cfg.id, video, hashVideo, estado);
  const fadeS = cfg.fadeSegundos ?? FADE_LOOP_S;
  const F = Math.max(2, Math.round(fadeS * 24));
  const tmp = path.join(P.tmp, cfg.id);
  const out = path.join(tmp, 'out'); // nomes finais, mas ainda fora de public/
  await rm(tmp, { recursive: true, force: true });
  await mkdir(out, { recursive: true });

  // Vídeo curto (< 3× crossfade): sem crossfade, avisando
  const semFade = N < 3 * F;
  let mestre = norm;
  if (semFade) {
    console.warn(`[frames] AVISO ${cfg.id}: vídeo com menos de 3 s (${(N / 24).toFixed(2)} s); loop gerado SEM crossfade (pode haver salto na emenda).`);
  } else {
    mestre = path.join(tmp, 'mestre.mp4');
    await ffmpeg([
      '-i', norm, '-filter_complex', filtroLoop(N, F), '-map', '[out]', '-an', '-r', '24',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', mestre,
    ]);
  }

  const saida = (sufixo, ext) => path.join(out, `${cfg.id}${sufixo}.${ext}`);
  const mp4 = (w, destino) => ffmpeg([
    '-i', mestre, '-an', '-vf', `scale=${w}:-2`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '26',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', destino,
  ]);
  const webm = (w, destino) => ffmpeg([
    '-i', mestre, '-an', '-vf', `scale=${w}:-2`, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36',
    '-row-mt', '1', '-cpu-used', '3', '-pix_fmt', 'yuv420p', destino,
  ]);
  await todos([mp4(1920, saida('', 'mp4')), mp4(720, saida('-m', 'mp4'))]);
  await todos([webm(1920, saida('', 'webm')), webm(720, saida('-m', 'webm'))]);

  // Pôster = primeiro quadro do loop final
  const posterPng = path.join(tmp, 'poster.png');
  await primeiroQuadro(mestre, posterPng);
  await sharp(posterPng).resize({ width: 1920 }).webp({ quality: 80, effort: 6, smartSubsample: true }).toFile(saida('', 'webp'));
  await sharp(posterPng).resize({ width: 960 }).webp({ quality: 75, effort: 6, smartSubsample: true }).toFile(saida('-m', 'webp'));

  // Keyframe de início = primeiro quadro do vídeo normalizado (o mesmo de onde o S seguinte parte)
  const inicio = path.join(tmp, `${cfg.id}-inicio.png`);
  await primeiroQuadro(norm, inicio);
  const kfTmp = path.join(tmp, 'kf');
  await publicarKeyframe(inicio, `${cfg.id}-inicio`, kfTmp);
  const cor = await analisarCor(posterPng);

  // Valida e só então publica
  for (const s of ['', '-m']) for (const e of ['mp4', 'webm', 'webp']) {
    if ((await stat(saida(s, e))).size <= 0) throw new Error(`saída vazia: ${cfg.id}${s}.${e}`);
  }
  for (const s of ['', '-m']) for (const e of ['mp4', 'webm', 'webp']) {
    await trocar(saida(s, e), path.join(P.video, `${cfg.id}${s}.${e}`));
  }
  for (const w of [1920, 960]) await trocar(path.join(kfTmp, `${cfg.id}-inicio-${w}.webp`), path.join(P.kfPublic, `${cfg.id}-inicio-${w}.webp`));
  await trocar(inicio, path.join(P.kfVideo, `${cfg.id}-inicio.png`));
  await rm(tmp, { recursive: true, force: true });
  return {
    tipo: 'loop', video: true,
    seconds: arredonda((semFade ? N : N - F) / 24),
    theme: temaDe(cor.luminancia), tint: cor.tint,
  };
}

// ---------- cache de estado ----------

async function lerEstado() {
  try {
    const e = JSON.parse(await readFile(P.estado, 'utf8'));
    return { itens: e.itens ?? {}, norm: e.norm ?? {} };
  } catch {
    return { itens: {}, norm: {} };
  }
}
async function salvarEstado(estado) {
  await mkdir(path.dirname(P.estado), { recursive: true });
  await writeFile(P.estado, JSON.stringify(estado, null, 2));
}

/** Todos os artefatos registrados existem e não estão vazios? */
async function saidasExistem(id, reg) {
  if (!reg.video) return true;
  const ok = async (...arqs) => {
    for (const a of arqs) {
      try { if ((await stat(a)).size <= 0) return false; } catch { return false; }
    }
    return true;
  };
  if (reg.tipo === 'trecho') {
    for (const [tela, n] of [['desktop', reg.frames.desktop], ['mobile', reg.frames.mobile]]) {
      const dir = path.join(P.frames, tela, id);
      if ((await listar(dir, '.webp')).length !== n) return false;
      if (!(await ok(path.join(dir, num4(1) + '.webp'), path.join(dir, num4(n) + '.webp')))) return false;
    }
    return ok(
      path.join(P.kfVideo, `${id}-fim.png`),
      path.join(P.kfPublic, `${id}-fim-1920.webp`), path.join(P.kfPublic, `${id}-fim-960.webp`),
      ...(reg.keyframeInicio ? [path.join(P.kfPublic, `${id}-inicio-1920.webp`), path.join(P.kfPublic, `${id}-inicio-960.webp`)] : []),
    );
  }
  return ok(
    ...['', '-m'].flatMap((s) => ['mp4', 'webm', 'webp'].map((e) => path.join(P.video, `${id}${s}.${e}`))),
    path.join(P.kfVideo, `${id}-inicio.png`),
    path.join(P.kfPublic, `${id}-inicio-1920.webp`), path.join(P.kfPublic, `${id}-inicio-960.webp`),
  );
}

// ---------- limpeza ----------

/**
 * v12: apaga o que o pipeline gerou em execuções anteriores e que já não está no filme (trecho ou loop que saiu de
 * `src/config/motion.ts`): `public/frames/<tela>/<id>`, `public/video/<id>[-m].*` e `public/keyframes/<id>-(fim|inicio)-*`.
 * Sem isso, quadros órfãos iam para o deploy à toa. Nunca toca em `assets/` nem em arquivos que o script não gera
 * (`K0`, `K1`, máscaras, og). Não roda com `--only`.
 */
async function limparGerados(registros) {
  const trechosComVideo = new Set(chapters.filter((c) => registros[c.id]?.video).map((c) => c.id));
  const loopsComVideo = new Set(loops.filter((l) => registros[l.id]?.video).map((l) => l.id));
  const removidos = [];
  for (const tela of ['desktop', 'mobile']) {
    const base = path.join(P.frames, tela);
    if (!existsSync(base)) continue;
    for (const nome of await readdir(base)) {
      if (trechosComVideo.has(nome)) continue;
      await rm(path.join(base, nome), { recursive: true, force: true });
      removidos.push(`frames/${tela}/${nome}`);
    }
  }
  if (existsSync(P.video)) {
    for (const nome of await readdir(P.video)) {
      const m = /^(.+?)(-m)?\.(mp4|webm|webp)$/.exec(nome);
      if (!m || loopsComVideo.has(m[1])) continue;
      await rm(path.join(P.video, nome), { force: true });
      removidos.push(`video/${nome}`);
    }
  }
  if (existsSync(P.kfPublic)) {
    for (const nome of await readdir(P.kfPublic)) {
      const m = /^(.+)-(fim|inicio)-(1920|960)\.webp$/.exec(nome);
      if (!m) continue;
      const vivo = m[2] === 'fim'
        ? trechosComVideo.has(m[1])
        : loopsComVideo.has(m[1]) || (trechosComVideo.has(m[1]) && chapters.find((c) => c.id === m[1])?.keyframeInicio);
      // Um keyframe de reserva (K0, K1…) de trecho/loop em placeholder também é gerado por este script: fica se o id existe.
      const existe = m[2] === 'fim' ? chapters.some((c) => c.id === m[1]) : loops.some((l) => l.id === m[1]);
      if (vivo || (existe && !registros[m[1]]?.video)) continue;
      await rm(path.join(P.kfPublic, nome), { force: true });
      removidos.push(`keyframes/${nome}`);
    }
  }
  if (removidos.length) console.log(`[frames] limpeza: ${removidos.length} item(ns) órfão(s) removido(s) de public/ (${removidos.slice(0, 12).join(', ')}${removidos.length > 12 ? ', …' : ''})`);
}

// ---------- orquestração ----------

function descreve(id, reg, nota) {
  if (!reg.video) return `${id}: placeholder (sem vídeo) — ${reg.seconds}s, tema ${reg.theme}`;
  const partes = [`${id}: vídeo`];
  if (reg.tipo === 'trecho') partes.push(`${reg.frames.desktop} quadros desktop / ${reg.frames.mobile} mobile`);
  else partes.push('loop mp4+webm+pôster (desktop e mobile)');
  partes.push(`${reg.seconds}s`, `tema ${reg.theme}`, reg.tint);
  if (reg.seam) partes.push(`emenda ${reg.seam.from}→${reg.seam.to} SSIM ${reg.seam.ssim.toFixed(3)} (${reg.seam.blended} fundidos)`);
  return partes.join(', ') + (nota ? ` [${nota}]` : '');
}

async function main() {
  const t0 = Date.now();
  const estado = await lerEstado();
  const falhas = [];
  const params = JSON.stringify({ DESK, MOB, seam: motion.seamBlend, fade: FADE_LOOP_S });

  // Ordem do filme: L0, trechos, loops de meio (depois do último trecho da mesma seção), LF no fim.
  const filme = [];
  const loopsPorSecao = (sec) => loops.filter((l) => l.section === sec);
  const temTrechoNaSecao = (sec) => chapters.some((c) => c.section === sec);
  loops.filter((l) => !temTrechoNaSecao(l.section) && l.id !== 'LF').forEach((l) => filme.push({ tipo: 'loop', cfg: l }));
  chapters.forEach((c, i) => {
    filme.push({ tipo: 'trecho', cfg: c, idx: i });
    const ultimo = c.section && chapters.findLastIndex((x) => x.section === c.section) === i;
    if (ultimo) loopsPorSecao(c.section).forEach((l) => filme.push({ tipo: 'loop', cfg: l }));
  });
  loops.filter((l) => l.id === 'LF').forEach((l) => filme.push({ tipo: 'loop', cfg: l }));

  const registros = {}; // id -> registro usado no manifest
  let anterior = null; // último trecho de vídeo imediatamente anterior (para a emenda)
  let hashAnterior = '';

  for (const item of filme) {
    const { cfg, tipo } = item;
    const id = cfg.id;
    // v12: um trecho pode recortar o vídeo de outro (`arquivo`), ex.: S5 e S6 dividem o S5 estendido (`recorte`).
    const arqVideo = path.join(P.videos, `${tipo === 'loop' ? cfg.file : (cfg.arquivo ?? id)}.mp4`);
    const temVideo = existsSync(arqVideo);
    try {
      if (!temVideo) {
        // Placeholder: limpa saídas antigas, se houver
        if (tipo === 'trecho') await Promise.all(['desktop', 'mobile'].map((d) => rm(path.join(P.frames, d, id), { recursive: true, force: true })));
        registros[id] = { tipo, video: false, seconds: cfg.placeholderSeconds ?? 0, ...TEMA_PLACEHOLDER };
        delete estado.itens[id];
        if (tipo === 'trecho') anterior = null;
        console.log(`[frames] ${descreve(id, registros[id])}`);
        continue;
      }
      const hashVideo = await hashArquivo(arqVideo);
      const extra = tipo === 'trecho' && (cfg.fps || cfg.pularInicio || cfg.semEmenda || cfg.keyframeInicio || cfg.recorte || cfg.webp || cfg.interpolar)
        ? JSON.stringify({
            f: cfg.fps ?? null, p: cfg.pularInicio ?? 0, s: cfg.semEmenda ?? false, k: cfg.keyframeInicio ?? false,
            ...(cfg.recorte ? { r: cfg.recorte } : {}),
            ...(cfg.webp ? { w: cfg.webp } : {}),
            ...(cfg.interpolar ? { i: cfg.interpolar } : {}),
          })
        : tipo === 'loop' && cfg.fadeSegundos !== undefined
          ? JSON.stringify({ fade: cfg.fadeSegundos })
          : '';
      const hashItem = hashTexto([hashVideo, VERSAO, params, tipo === 'trecho' ? (anterior ? anterior.hashVideo : '-') : '', extra].join('|'));
      const selecionado = !ONLY || ONLY.has(id);
      const reg0 = estado.itens[id];
      let reg;
      if (reg0 && reg0.hash === hashItem && !FORCE && (await saidasExistem(id, reg0.reg)) || (reg0 && !selecionado)) {
        reg = reg0.reg;
        if (selecionado) console.log(`[frames] ${descreve(id, reg, 'inalterado')}`);
        else console.log(`[frames] ${id}: fora do --only, mantido`);
      } else {
        const t = Date.now();
        // Antes de tocar nas saídas, o registro sai do cache: uma queda no meio nunca deixa saída parcial "válida"
        delete estado.itens[id];
        await salvarEstado(estado);
        reg = tipo === 'trecho'
          ? await processarTrecho(cfg, arqVideo, hashVideo, estado, anterior)
          : await processarLoop(cfg, arqVideo, hashVideo, estado);
        estado.itens[id] = { hash: hashItem, reg };
        await salvarEstado(estado);
        console.log(`[frames] ${descreve(id, reg)} (${((Date.now() - t) / 1000).toFixed(1)}s)`);
      }
      registros[id] = reg;
      if (tipo === 'trecho') {
        // Último quadro normalizado serve de referência para a emenda seguinte
        const norm = path.join(P.norm, `${id}.mp4`);
        const ultimoPng = path.join(P.tmp, `${id}-ultimo.png`);
        const plano = await planoDoTrecho(cfg, arqVideo);
        const { arq } = await garantirNormalizado(id, arqVideo, hashVideo, estado, { fps: plano.norm, pular: plano.pular, interp: plano.interp });
        await mkdir(P.tmp, { recursive: true });
        await ultimoQuadro(arq ?? norm, ultimoPng, cfg);
        anterior = { id, ultimoPng, hashVideo };
        // Se um loop de vídeo da seção fica entre este trecho e o próximo (ex.: L2 em "O problema"), o próximo
        // não parte do último quadro deste: não há emenda a fundir.
        if (cfg.section && loopsPorSecao(cfg.section).some((l) => existsSync(path.join(P.videos, `${l.file}.mp4`)))) anterior = null;
      }
    } catch (e) {
      falhas.push(`${id}: ${e.message}`);
      console.error(`[frames] ERRO em ${id}: ${e.message}`);
      if (tipo === 'trecho') anterior = null;
    }
  }

  // Reserva: K0/K1 só entram se não houver vídeo do S1
  if (!registros.S1?.video) {
    for (const k of ['K0', 'K1']) {
      const png = path.join(P.kfAssets, `${k}.png`);
      if (existsSync(png)) {
        await publicarKeyframe(png, k);
        console.log(`[frames] ${k}: reserva copiada para public/keyframes`);
      }
    }
  }

  await salvarEstado(estado);
  await rm(P.tmp, { recursive: true, force: true });

  if (falhas.length) {
    console.error(`[frames] FALHOU (${falhas.length}): ${falhas.join('; ')}. Manifest não atualizado.`);
    process.exit(1);
  }

  // Manifest
  const ordemDe = (id) => filme.findIndex((f) => f.cfg.id === id) + 1;
  // Versão de cada vídeo nas URLs (?v=…): o vercel.json guarda /frames, /video e /keyframes por 1 ano (immutable)
  // e os nomes não mudam (0001.webp, L0.mp4). Trocar um vídeo muda o hash e quem já visitou baixa o novo.
  const rev = (id) => (estado.itens[id]?.hash ?? '').slice(0, 10);
  const comV = (url, id) => (rev(id) ? `${url}?v=${rev(id)}` : url);
  const porTelaV = (o, id) => ({ desktop: comV(o.desktop, id), mobile: comV(o.mobile, id) });
  const manifest = {
    version: 2,
    generatedAt: new Date().toISOString(),
    fps: { desktop: DESK.fps, mobile: MOB.fps },
    sizes: { desktop: { width: DESK.w, height: DESK.h }, mobile: { width: MOB.w, height: MOB.h } },
    loops: loops.map((l) => {
      const r = registros[l.id];
      const base = { id: l.id, section: l.section, source: r.video ? 'video' : 'placeholder' };
      if (!r.video) return { ...base, theme: r.theme, tint: r.tint };
      return {
        ...base,
        mp4: porTelaV({ desktop: `/video/${l.id}.mp4`, mobile: `/video/${l.id}-m.mp4` }, l.id),
        webm: porTelaV({ desktop: `/video/${l.id}.webm`, mobile: `/video/${l.id}-m.webm` }, l.id),
        poster: porTelaV({ desktop: `/video/${l.id}.webp`, mobile: `/video/${l.id}-m.webp` }, l.id),
        seconds: r.seconds, theme: r.theme, tint: r.tint,
      };
    }),
    chapters: chapters.map((c) => {
      const r = registros[c.id];
      const comum = {
        id: c.id, order: ordemDe(c.id), section: c.section,
        source: r.video ? 'video' : 'placeholder',
        seconds: r.seconds,
        frames: r.video ? r.frames : { desktop: 0, mobile: 0 },
      };
      if (r.video) {
        comum.path = { desktop: `/frames/desktop/${c.id}/`, mobile: `/frames/mobile/${c.id}/` };
        comum.keyframe = porTelaV(kfPorTela(`${c.id}-fim`), c.id);
        if (rev(c.id)) comum.rev = rev(c.id);
        if (r.keyframeInicio) comum.keyframeInicio = porTelaV(kfPorTela(`${c.id}-inicio`), c.id);
      }
      return {
        ...comum, ext: 'webp',
        theme: c.theme ?? r.theme, tint: r.tint,
        fps: r.video && r.fps ? r.fps : { desktop: DESK.fps, mobile: MOB.fps },
        focus: c.focus ?? FOCUS_PADRAO, cues: c.cues ?? [],
      };
    }),
    seams: chapters.map((c) => registros[c.id]?.seam).filter(Boolean),
  };
  if (!ONLY) await limparGerados(registros);
  await mkdir(P.frames, { recursive: true });
  await writeFile(path.join(P.frames, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`[frames] manifest.json gravado (${manifest.chapters.length} trechos, ${manifest.loops.length} loops, ${manifest.seams.length} emendas)`);
  console.log(`[frames] concluído em ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

main().catch((e) => {
  console.error(`[frames] ERRO: ${e.stack ?? e.message}`);
  process.exit(1);
});
