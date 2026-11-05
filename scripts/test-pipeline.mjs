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
    '-f', 'lavfi', '-i', 'testsrc2=size=1920x1080:rate=30:duration=8',
    '-f', 'lavfi', '-i', 'sine=frequency=440:duration=8',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest',
    path.join(tmp, 'assets/videos/S5.mp4')], { encoding: 'utf8' });
  confere(gera.status === 0, 'vídeo de teste S5.mp4 gerado (8 s, 1080p, 30 fps, com áudio)');
  if (gera.status !== 0) throw new Error(gera.stderr);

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
    const s5 = man.chapters.find((c) => c.id === 'S5');
    const outros = man.chapters.filter((c) => c.id !== 'S5');
    confere(s5?.source === 'video', 'S5 passou de placeholder para vídeo no manifest');
    confere(outros.every((c) => c.source === 'placeholder'), 'os demais trechos continuam placeholder');
    // v12 fase 3: o S5 usa fps 'nativo' nas duas telas (motion.ts): o vídeo de teste tem 30 fps, 8 s → 240 quadros.
    confere(s5?.frames?.desktop === 240, `quadros desktop = 8x30 (nativo) = 240 (manifest: ${s5?.frames?.desktop})`);
    confere(s5?.frames?.mobile === 240, `quadros mobile = 8x30 (nativo) = 240 (manifest: ${s5?.frames?.mobile})`);
    const conta = async (d) => (existsSync(d) ? (await readdir(d)).filter((f) => f.endsWith('.webp')).length : 0);
    const nd = await conta(path.join(tmp, 'public/frames/desktop/S5'));
    const nm = await conta(path.join(tmp, 'public/frames/mobile/S5'));
    confere(nd === 240, `arquivos .webp desktop em disco = ${nd}`);
    confere(nm === 240, `arquivos .webp mobile em disco = ${nm}`);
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
