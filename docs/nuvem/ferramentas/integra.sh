#!/bin/bash
# uso: integra.sh <t> <sha7 revisado> <print1.png> <print2.png>
# Merge --no-ff em feat/porta-3d, build + links, 2 prints em docs/nuvem/prints/<t>/. Não commita o ESTADO nem faz push.
set -u
t=$1; s7=$2; p1=$3; p2=$4
. ~/rov-env.sh
cd /home/user/rov || exit 2
[ "$(git branch --show-current)" = feat/porta-3d ] || { echo "fora do feat/porta-3d"; exit 2; }
[ -z "$(git status --short)" ] || { echo "árvore suja"; git status --short; exit 2; }
[ "$(git rev-parse --short=7 dispatch/viagem-3d/$t)" = "$s7" ] || { echo "topo do branch != $s7"; exit 2; }
git merge --no-ff "dispatch/viagem-3d/$t" -m "merge(3d): $t da viagem (revisão PASS $s7)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_014a93BuUinnfM36o38EDen5" || exit 3
d=~/evid/$t/integracao; mkdir -p "$d"
flock /tmp/rov-pesado.lock timeout -k 30s 20m npm run build > "$d/build.log" 2>&1; echo "build exit=$?" | tee "$d/resumo.txt"
flock /tmp/rov-pesado.lock timeout -k 30s 20m npm run check:links > "$d/links.log" 2>&1; echo "check:links exit=$?" | tee -a "$d/resumo.txt"
mkdir -p "docs/nuvem/prints/$t"
for p in "$p1" "$p2"; do
  b=$(basename "$p" .png); o="docs/nuvem/prints/$t/$b.jpg"
  convert "$p" -resize '1440x1440>' -quality 85 "$o"
  q=80; while [ $(stat -c %s "$o") -gt 1000000 ] && [ $q -gt 40 ]; do convert "$p" -resize '1440x1440>' -quality $q "$o"; q=$((q-10)); done
  echo "print $o $(stat -c %s "$o") B" | tee -a "$d/resumo.txt"
done
git status --short
