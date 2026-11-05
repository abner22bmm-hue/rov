import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

for (const file of ['links-seo.mjs', 'formulario.mjs', 'responsivo-acessibilidade.mjs', 'regressao-rodada2.mjs', 'regressao-rodada3.mjs', 'zonas-texto.mjs']) {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL(file, import.meta.url))], { stdio: 'inherit', env: process.env });
  if (result.status !== 0) process.exitCode = 1;
}
