#!/bin/bash
# Verificação final (seção 6-4) em feat/porta-3d, com ROV_SEM_GPU=1 e o lock. Logs em ~/evid/final/<sha7>/.
set -u
. ~/rov-env.sh
cd /home/user/rov || exit 2
[ "$(git branch --show-current)" = feat/porta-3d ] || { echo "fora do feat/porta-3d"; exit 2; }
sha=$(git rev-parse --short=7 HEAD); d=~/evid/final/$sha; mkdir -p "$d"; : > "$d/resumo.txt"
n=0
roda() { n=$((n+1)); local nn; nn=$(printf %02d $n); local nome=$1; shift
  echo "\$ $*" > "$d/$nn-$nome.log"
  flock /tmp/rov-pesado.lock timeout -k 30s 20m "$@" >> "$d/$nn-$nome.log" 2>&1; local rc=$?
  echo "$nn $nome exit=$rc" >> "$d/resumo.txt"; }
git_() { n=$((n+1)); local nn; nn=$(printf %02d $n); local nome=$1; shift
  echo "\$ git $*" > "$d/$nn-$nome.log"; git "$@" >> "$d/$nn-$nome.log" 2>&1; echo "$nn $nome exit=$?" >> "$d/resumo.txt"; }
roda npm-run-build npm run build
roda npm-run-check-links npm run check:links
roda npm-run-check-overflow npm run check:overflow
roda npm-run-check-a11y npm run check:a11y
git_ git-checkout-axe checkout -- verificacao/a11y/axe.json
roda npm-run-check-teclado npm run check:teclado
git_ git-checkout-teclado checkout -- verificacao/a11y/teclado.json verificacao/a11y/teclado.md
roda node-check-viagem node scripts/check-viagem.mjs
echo "git status --short: $(git status --short | wc -l) linhas" >> "$d/resumo.txt"
echo "git log origin/main..main: $(git log --oneline origin/main..main | wc -l) commits" >> "$d/resumo.txt"
echo "HEAD $(git rev-parse HEAD)" >> "$d/resumo.txt"
cat "$d/resumo.txt"
