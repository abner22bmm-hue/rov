// Teste de ponta a ponta do pipeline de mídia (docs/FASES.md, Fase 3).
// Cria uma pasta temporária com um S5.mp4 sintético (testsrc2, 8 s, 1080p, 30 fps, com áudio),
// roda uma cópia do extract-frames.mjs lá dentro e confere o resultado. Não toca em assets/ nem public/ do projeto.
// Uso: npm run test:pipeline
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const t0 = Date.now();
const falhas = [];
const confere = (ok, msg) => {
  console.log(`[teste] ${ok ? 'ok    ' : 'FALHOU'} ${msg}`);
  if (!ok) falhas.push(msg);
};

const tmp = await mkdtemp(path.join(os.tmpdir(), 'rov-pipeline-'));
try {
  console.log(`[teste] pasta temporária: ${tmp}`);
  await mkdir(path.join(tmp, 'scripts'), { recursive: true });
  await mkdir(path.join(tmp, 'src/config'), { recursive: true });
  await mkdir(path.join(tmp, 'assets/videos'), { recursive: true });
  await mkdir(path.join(tmp, 'assets/keyframes/from-video'), { recursive: true });
  await cp(path.join(RAIZ, 'scripts/extract-frames.mjs'), path.join(tmp, 'scripts/extract-frames.mjs'));
  await cp(path.join(RAIZ, 'src/config/motion.ts'), path.join(tmp, 'src/config/motion.ts'));
  await cp(path.join(RAIZ, 'package.json'), path.join(tmp, 'package.json'));
  await symlink(path.join(RAIZ, 'node_modules'), path.join(tmp, 'node_modules'), 'dir');

  const gera = spawnSync(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', 'testsrc2=size=1920x1080:rate=30:duration=24.1',
    '-f', 'lavfi', '-i', 'sine=frequency=440:duration=25',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-frames:v', '721', '-c:a', 'aac', '-shortest',
    path.join(tmp, 'assets/videos/S5.mp4')], { encoding: 'utf8' });
  confere(gera.status === 0, 'vídeo de teste S5.mp4 gerado (721 quadros, 1080p, 30 fps, com áudio, como o S5+S5b+S6)');
  if (gera.status !== 0) throw new Error(gera.stderr);

  // v16: L0 (loop 193 quadros a 24 fps, crossfade 0,25 s -> 7,79 s), S1 (241 quadros, semEmenda) e S1b (193 quadros, emenda com S1).
  const geraL0 = spawnSync(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', 'testsrc2=size=1922x1080:rate=24:duration=8.1',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-frames:v', '193',
    path.join(tmp, 'assets/videos/L0-hero-loop.mp4')], { encoding: 'utf8' });
  confere(geraL0.status === 0, 'vídeo de teste L0-hero-loop.mp4 gerado (193 quadros, 1922×1080, 24 fps)');
  const geraS1 = spawnSync(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', 'testsrc2=size=1920x1080:rate=24:duration=10.1',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-frames:v', '241',
    path.join(tmp, 'assets/videos/S1.mp4')], { encoding: 'utf8' });
  confere(geraS1.status === 0, 'vídeo de teste S1.mp4 gerado (241 quadros, 1080p, 24 fps)');
  const geraS1b = spawnSync(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', 'smptebars=size=1922x1080:rate=24:duration=8.1',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-frames:v', '193',
    path.join(tmp, 'assets/videos/S1b.mp4')], { encoding: 'utf8' });
  confere(geraS1b.status === 0, 'vídeo de teste S1b.mp4 gerado (193 quadros, 1922×1080, 24 fps)');

  // v12 fase 3: diretórios gerados que já não estão no manifest (trecho/loop que saiu do filme) são removidos.
  await mkdir(path.join(tmp, 'public/frames/desktop/S3'), { recursive: true });
  await mkdir(path.join(tmp, 'public/video'), { recursive: true });
  await mkdir(path.join(tmp, 'public/keyframes'), { recursive: true });
  const { writeFile } = await import('node:fs/promises');
  await writeFile(path.join(tmp, 'public/frames/desktop/S3/0001.webp'), 'x');
  await writeFile(path.join(tmp, 'public/video/L2.mp4'), 'x');
  await writeFile(path.join(tmp, 'public/keyframes/S3-fim-1920.webp'), 'x');
  await writeFile(path.join(tmp, 'public/keyframes/K0-1920.webp'), 'x'); // não é gerado por trecho/loop: fica

  const roda = () => spawnSync(process.execPath, ['scripts/extract-frames.mjs'], { cwd: tmp, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const t1 = Date.now();
  const r1 = roda();
  console.log(`[teste] 1ª execução: código ${r1.status}, ${((Date.now() - t1) / 1000).toFixed(1)}s`);
  confere(r1.status === 0, 'pipeline terminou sem erro');
  if (r1.status !== 0) console.log(r1.stdout + r1.stderr);

  const manPath = path.join(tmp, 'public/frames/manifest.json');
  confere(existsSync(manPath), 'manifest.json gerado');
  if (existsSync(manPath)) {
    const man = JSON.parse(await readFile(manPath, 'utf8'));
    const s1 = man.chapters.find((c) => c.id === 'S1');
    const s1b = man.chapters.find((c) => c.id === 'S1b');
    const s5 = man.chapters.find((c) => c.id === 'S5');
    const s5b = man.chapters.find((c) => c.id === 'S5b');
    const s6 = man.chapters.find((c) => c.id === 'S6');
    const l0 = man.loops.find((l) => l.id === 'L0');
    const outros = man.chapters.filter((c) => !['S1', 'S1b', 'S5', 'S5b', 'S6'].includes(c.id));
    confere(s5?.source === 'video' && s5b?.source === 'video' && s6?.source === 'video', 'S5, S5b e S6 (recorte do mesmo arquivo) passaram de placeholder para vídeo no manifest');
    confere(s1?.source === 'video' && s1b?.source === 'video' && l0?.source === 'video', 'L0, S1 e S1b passaram de placeholder para vídeo no manifest');
    confere(outros.every((c) => c.source === 'placeholder'), 'os demais trechos (sem vídeo no teste: S7–S9) continuam placeholder');
    // v17: S1 e S1b interpolados a 48 fps no desktop (`interpolar: 48`); o celular segue a 24 fps nativos.
    // S1 = 479 desktop / 240 celular; S1b = 383 / 192; S5/S5b/S6 = 241 quadros cada.
    confere(s1?.frames?.desktop === 479 && s1?.frames?.mobile === 240, `S1 = mergulho = 479/240 quadros (manifest: ${s1?.frames?.desktop}/${s1?.frames?.mobile})`);
    confere(s1b?.frames?.desktop === 383 && s1b?.frames?.mobile === 192, `S1b = pouso = 383/192 quadros (manifest: ${s1b?.frames?.desktop}/${s1b?.frames?.mobile})`);
    confere(l0?.seconds === 7.79, `L0 = loop com crossfade de 0,25 s = 7,79 s (manifest: ${l0?.seconds}s)`);
    confere(s5?.frames?.desktop === 241 && s5?.frames?.mobile === 241, `S5 = recorte 0–240 = 241 quadros (manifest: ${s5?.frames?.desktop}/${s5?.frames?.mobile})`);
    confere(s5b?.frames?.desktop === 241 && s5b?.frames?.mobile === 241, `S5b = recorte 240–480 = 241 quadros (manifest: ${s5b?.frames?.desktop}/${s5b?.frames?.mobile})`);
    confere(s6?.frames?.desktop === 241 && s6?.frames?.mobile === 241, `S6 = recorte 480–720 = 241 quadros (manifest: ${s6?.frames?.desktop}/${s6?.frames?.mobile})`);
    const emenda1b = man.seams?.find((s) => s.from === 'S1' && s.to === 'S1b');
    confere(Boolean(emenda1b && emenda1b.blended === 3), `emenda S1 → S1b com fusão de 3 quadros (manifest: ${JSON.stringify(emenda1b)})`);
    const conta = async (d) => (existsSync(d) ? (await readdir(d)).filter((f) => f.endsWith('.webp')).length : 0);
    confere((await conta(path.join(tmp, 'public/frames/desktop/S1'))) === 479 && (await conta(path.join(tmp, 'public/frames/mobile/S1'))) === 240, 'arquivos .webp do S1 em disco = 479 desktop / 240 celular');
    confere((await conta(path.join(tmp, 'public/frames/desktop/S1b'))) === 383 && (await conta(path.join(tmp, 'public/frames/mobile/S1b'))) === 192, 'arquivos .webp do S1b em disco = 383 desktop / 192 celular');
    confere((await conta(path.join(tmp, 'public/frames/desktop/S5'))) === 241 && (await conta(path.join(tmp, 'public/frames/mobile/S5'))) === 241, 'arquivos .webp do S5 em disco = 241 (desktop e celular)');
    confere((await conta(path.join(tmp, 'public/frames/desktop/S5b'))) === 241 && (await conta(path.join(tmp, 'public/frames/mobile/S5b'))) === 241, 'arquivos .webp do S5b em disco = 241 (desktop e celular)');
    confere((await conta(path.join(tmp, 'public/frames/desktop/S6'))) === 241 && (await conta(path.join(tmp, 'public/frames/mobile/S6'))) === 241, 'arquivos .webp do S6 em disco = 241 (desktop e celular)');
    confere(existsSync(path.join(tmp, 'public/video/L0.mp4')) && existsSync(path.join(tmp, 'public/video/L0-m.webm')), 'arquivos do loop L0 (mp4/webm) gerados');
    // As emendas S5 → S5b e S5b → S6 são contínuas (mesmo quadro 240 e mesmo quadro 480).
    const ult5 = await readFile(path.join(tmp, 'public/frames/desktop/S5/0241.webp'));
    const pri5b = await readFile(path.join(tmp, 'public/frames/desktop/S5b/0001.webp'));
    confere(ult5.equals(pri5b), 'emenda S5 → S5b contínua: último quadro do S5 = primeiro do S5b (mesmo quadro 240)');
    const ult5b = await readFile(path.join(tmp, 'public/frames/desktop/S5b/0241.webp'));
    const pri6 = await readFile(path.join(tmp, 'public/frames/desktop/S6/0001.webp'));
    confere(ult5b.equals(pri6), 'emenda S5b → S6 contínua: último quadro do S5b = primeiro do S6 (mesmo quadro 480)');
    confere(existsSync(path.join(tmp, 'public/keyframes/S6-fim-1920.webp')), 'keyframe S6-fim gerado (último quadro do recorte)');
    confere(existsSync(path.join(tmp, 'public/keyframes/S5b-fim-1920.webp')), 'keyframe S5b-fim gerado (último quadro do voo)');
    confere(existsSync(path.join(tmp, 'public/keyframes/S5-inicio-1920.webp')) && Boolean(s5?.keyframeInicio), 'keyframe S5-inicio gerado e no manifest (keyframeInicio)');
    confere(!existsSync(path.join(tmp, 'public/frames/desktop/S3')) && !existsSync(path.join(tmp, 'public/video/L2.mp4')) && !existsSync(path.join(tmp, 'public/keyframes/S3-fim-1920.webp')), 'limpeza: frames, vídeo e keyframe órfãos (S3, L2) removidos');
    confere(existsSync(path.join(tmp, 'public/keyframes/K0-1920.webp')), 'limpeza: keyframe de reserva K0 preservado');
    confere(existsSync(path.join(tmp, 'public/keyframes/S5-fim-1920.webp')) && existsSync(path.join(tmp, 'public/keyframes/S5-fim-960.webp')), 'keyframe S5-fim gerado (1920 e 960)');
  }

  // Sem áudio: nenhum .mp4 normalizado nem de saída pode ter faixa de áudio
  const mp4s = [];
  for (const dir of ['.cache/normalized', 'public/video']) {
    const d = path.join(tmp, dir);
    if (existsSync(d)) for (const f of await readdir(d)) if (f.endsWith('.mp4')) mp4s.push(path.join(d, f));
  }
  const comAudio = mp4s.filter((f) => /Audio:/.test(spawnSync(ffmpegPath, ['-hide_banner', '-i', f], { encoding: 'utf8' }).stderr));
  confere(mp4s.length > 0 && comAudio.length === 0, `áudio descartado (${mp4s.length} mp4 conferidos, ${comAudio.length} com áudio)`);

  const t2 = Date.now();
  const r2 = roda();
  console.log(`[teste] 2ª execução: código ${r2.status}, ${((Date.now() - t2) / 1000).toFixed(1)}s`);
  confere(r2.status === 0 && /S5:.*\[inalterado\]/.test(r2.stdout), 'segunda execução saiu "inalterado" para S5');
  confere(!/\(\d+(\.\d+)?s\)/.test(r2.stdout.split('\n').filter((l) => l.includes('S5')).join('\n')), 'segunda execução não reprocessou S5');
} catch (e) {
  falhas.push(e.message);
  console.error(`[teste] erro inesperado: ${e.message}`);
} finally {
  await rm(tmp, { recursive: true, force: true });
  console.log('[teste] pasta temporária apagada');
}

const seg = ((Date.now() - t0) / 1000).toFixed(1);
if (falhas.length) {
  console.error(`[teste] FALHOU (${falhas.length}) em ${seg}s`);
  process.exit(1);
}
console.log(`[teste] tudo certo em ${seg}s`);
