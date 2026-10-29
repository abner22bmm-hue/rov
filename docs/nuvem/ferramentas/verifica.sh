#!/bin/bash
# uso: verifica.sh <t> <base> <check-script.mjs> <arquivo May change>...
# Roda a Verification do brief no worktree, na ordem, com lock; grava em ~/evid/<t>/<sha7>/.
set -u
t=$1; base=$2; chk=$3; shift 3
. ~/rov-env.sh
cd ~/wt/$t || exit 2
sha=$(git rev-parse --short=7 HEAD)
d=~/evid/$t/$sha; mkdir -p "$d"; : > "$d/resumo.txt"
n=0
roda() { n=$((n+1)); local nn; nn=$(printf %02d $n); local nome=$1; shift
  echo "\$ $*" > "$d/$nn-$nome.log"
  flock /tmp/rov-pesado.lock timeout -k 30s 20m "$@" >> "$d/$nn-$nome.log" 2>&1; local rc=$?
  echo "$nn $nome exit=$rc" >> "$d/resumo.txt"; }
roda npm-run-build npm run build
[ "${CONFERIR:-0}" = 1 ] && roda node-capturar-estacoes-conferir node scripts/capturar-estacoes-viagem.mjs --conferir
roda npm-run-check-links npm run check:links
roda npm-run-check-overflow npm run check:overflow
roda npm-run-check-a11y npm run check:a11y
n=$((n+1)); nn=$(printf %02d $n); echo '$ git checkout -- verificacao/a11y/axe.json' > "$d/$nn-git-checkout-axe.log"
git checkout -- verificacao/a11y/axe.json >> "$d/$nn-git-checkout-axe.log" 2>&1; echo "$nn git-checkout-axe exit=$?" >> "$d/resumo.txt"
if [ "${TECLADO:-0}" = 1 ]; then
  roda npm-run-check-teclado npm run check:teclado
  n=$((n+1)); nn=$(printf %02d $n); echo '$ git checkout -- verificacao/a11y/teclado.json verificacao/a11y/teclado.md' > "$d/$nn-git-checkout-teclado.log"
  git checkout -- verificacao/a11y/teclado.json verificacao/a11y/teclado.md >> "$d/$nn-git-checkout-teclado.log" 2>&1; echo "$nn git-checkout-teclado exit=$?" >> "$d/resumo.txt"
fi
roda "node-$(basename "$chk" .mjs)" node "scripts/$chk"
# conferências extras
git diff --name-only "$base..HEAD" > "$d/escopo.txt"
fora=0; while read -r f; do ok=0; for m in "$@"; do [ "$f" = "$m" ] && ok=1; done; [ $ok = 1 ] || { echo "FORA DO ESCOPO: $f" >> "$d/resumo.txt"; fora=1; }; done < "$d/escopo.txt"
echo "escopo ⊆ May change: $([ $fora = 0 ] && echo sim || echo NAO) ($(wc -l < "$d/escopo.txt") arquivos)" >> "$d/resumo.txt"
git status --short > "$d/status.txt"; echo "git status --short: $(wc -l < "$d/status.txt") linhas" >> "$d/resumo.txt"
git diff "$base..HEAD" -- src | grep -nE '^\+.*\b(debugger|console\.log)\b' > "$d/debug.txt"; echo "debugger/console.log novos em src/: $(wc -l < "$d/debug.txt")" >> "$d/resumo.txt"
echo "HEAD $(git rev-parse HEAD)" >> "$d/resumo.txt"
cat "$d/resumo.txt"
