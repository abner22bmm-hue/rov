// Gera midia-originais/img/prompts/<nome>.txt, ORDEM.txt e o ASSETS.md (status lido do disco).
// Uso: node assets.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { IMAGENS, promptCodex } from './imagens.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../..');
const IMG = path.join(ROOT, 'midia-originais/img');
const PROMPTS = path.join(IMG, 'prompts');
fs.mkdirSync(PROMPTS, { recursive: true });

// registro de tentativas (preenchido por gerar-imagens.sh): nome;inicio;fim;resultado
const logFile = path.join(IMG, 'geracao.log');
const log = fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8').trim().split('\n').filter(Boolean) : [];

fs.writeFileSync(path.join(PROMPTS, 'ORDEM.txt'), IMAGENS.map((i) => i.nome).join('\n') + '\n');
let usadas = 0;
const linhas = [];
for (const [n, img] of IMAGENS.entries()) {
  const p = promptCodex(img);
  fs.writeFileSync(path.join(PROMPTS, `${img.nome}.txt`), p + '\n');
  const png = path.join(IMG, `${img.nome}.png`);
  let status = 'pendente';
  let dims = '';
  if (fs.existsSync(png)) {
    const m = await sharp(png).metadata();
    dims = `${m.width}x${m.height}`;
    status = 'ok';
    usadas++;
  }
  const tent = log.filter((l) => l.startsWith(img.nome + ';'));
  const data = tent.length ? tent[tent.length - 1].split(';')[2] : '';
  linhas.push({ n: n + 1, img, p, status, dims, data, tent: tent.length });
}

const md = [];
md.push('# ASSETS — imagens geradas (gerador nativo do Codex CLI)');
md.push('');
md.push('Limite do projeto: 45 imagens (todas as gerações contam, inclusive testes). Gerador único permitido para imagens: Codex CLI (`codex exec`, ferramenta nativa de imagem).');
md.push('');
md.push('## Contagem');
md.push('');
md.push(`- Imagens geradas com sucesso: **${usadas}** de 45.`);
md.push('- Tentativas sem imagem (não consomem o limite, registradas por transparência):');
md.push('  - 2026-10-24 02:46 e 02:56, orquestrador, prompt do quadro do hero 16:9: a 1ª travou esperando stdin; a 2ª retornou "You\'ve hit your usage limit ... try again at 7:36 AM". Nenhuma imagem.');
md.push('  - 2026-10-24 02:59, MÍDIA, mesmo prompt com `-m gpt-6-luna`: mesmo erro de limite de uso. Nenhuma imagem.');
md.push('- O quadro inicial do hero deixou de ser necessário: o hero foi gerado em texto-para-vídeo (ver VIDEOS.md) e o poster é o primeiro frame do vídeo.');
md.push('');
md.push('## Como gerar o que está pendente');
md.push('');
md.push('```bash');
md.push('bash instagram/_studio/gerar-imagens.sh            # todas as pendentes, na ordem de ORDEM.txt, 4 em paralelo');
md.push('bash instagram/_studio/gerar-imagens.sh problema contato   # só algumas');
md.push('```');
md.push('O script copia os PNG para `midia-originais/img/`, roda `derivar.mjs` (WebP 800x500 e 1600x1000 das seções que já têm foto), regenera este arquivo e recompõe os posts do Instagram que usam foto.');
md.push('');
md.push('## Lista (ordem = prioridade)');
md.push('');
md.push('| # | Arquivo bruto | Uso | Formato | Status | Dimensões | Data |');
md.push('|---|---|---|---|---|---|---|');
for (const l of linhas) {
  md.push(`| ${l.n} | midia-originais/img/${l.img.nome}.png | ${l.img.uso} | ${l.img.formato} | ${l.status} | ${l.dims} | ${l.data} |`);
}
md.push('');
md.push('Enquanto uma imagem de seção do site estiver pendente, nada é publicado em `public/media/img/` e o site mostra as próprias ilustrações SVG (decisão D12). `derivar.mjs` gera os WebP do contrato assim que o PNG existir.');
md.push('');
md.push('## Prompts completos');
md.push('');
for (const l of linhas) {
  md.push(`### ${l.n}. ${l.img.nome}`);
  md.push('');
  md.push('```text');
  md.push(l.p);
  md.push('```');
  md.push('');
}
md.push('## Imagens feitas em código (não contam no limite)');
md.push('');
md.push('- Marca: `public/media/brand/*` (instagram/_studio/build-brand.mjs).');
md.push('- Open Graph: `public/media/og/*.jpg` (instagram/_studio/compose-og.mjs), tipográficas.');
md.push('- Instagram: perfil, destaques, carrosséis e posts tipográficos (instagram/_studio/compose-instagram.mjs). Rodada 2: o plano caiu de 15 para 11 imagens, porque as capas de P04, P06, P10 e P12 passaram a layouts só tipográficos (número e lista).');
md.push('- Posters do hero e capas dos Reels: frames extraídos dos vídeos (ffmpeg), não são gerações novas.');
fs.writeFileSync(path.join(ROOT, 'ASSETS.md'), md.join('\n') + '\n');
console.log(`ASSETS.md ok; ${usadas}/45 usadas; ${IMAGENS.length} planejadas`);
