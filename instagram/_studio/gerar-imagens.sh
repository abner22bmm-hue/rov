#!/usr/bin/env bash
# Gera as imagens pendentes com o gerador nativo do Codex CLI e produz os derivados do contrato.
# Uso:
#   bash instagram/_studio/gerar-imagens.sh                 # todas as pendentes, na ordem de ORDEM.txt
#   bash instagram/_studio/gerar-imagens.sh problema sobre  # só as indicadas
# Variáveis opcionais: PARALELO (padrão 4), LIMITE (padrão 45), CODEX_ARGS (ex.: '-m gpt-6-luna').
set -u
STUDIO="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$STUDIO/../.." && pwd)"
IMG="$ROOT/midia-originais/img"
PROMPTS="$IMG/prompts"
TRAB="$IMG/_trabalho"
LOGS="$IMG/logs"
PARALELO="${PARALELO:-4}"
LIMITE="${LIMITE:-45}"
CODEX_ARGS="${CODEX_ARGS:-}"
GEN_DIR="$HOME/.codex/generated_images"
mkdir -p "$TRAB" "$LOGS"
# dependências do _studio (node_modules não vai para o git)
[ -d "$STUDIO/node_modules/sharp" ] || (cd "$STUDIO" && npm ci --no-audit --no-fund)
touch "$IMG/geracao.log"

if [ "$#" -gt 0 ]; then NOMES=("$@"); else mapfile -t NOMES < <(tr -d '\r' < "$PROMPTS/ORDEM.txt" | sed '/^$/d'); fi

usadas() { ls "$IMG"/*.png 2>/dev/null | wc -l | tr -d ' '; }

gera_uma() {
  local nome="$1"
  local prompt="$PROMPTS/$nome.txt"
  local dir="$TRAB/$nome"
  local inicio fim marca
  [ -f "$prompt" ] || { echo "[$nome] sem prompt em $prompt"; return 1; }
  rm -rf "$dir"; mkdir -p "$dir"
  marca="$dir/.inicio"; touch "$marca"
  inicio="$(date '+%Y-%m-%d %H:%M')"
  echo "[$nome] gerando ($inicio)..."
  # stdin fechado: sem isso o codex exec fica esperando entrada
  codex exec --skip-git-repo-check -s workspace-write $CODEX_ARGS -C "$dir" "$(cat "$prompt")" < /dev/null > "$LOGS/$nome.log" 2>&1
  local saida=""
  if [ -f "$dir/$nome.png" ]; then
    saida="$dir/$nome.png"
  else
    saida="$(ls -t "$dir"/*.png 2>/dev/null | head -1)"
    if [ -z "$saida" ] && [ -d "$GEN_DIR" ]; then
      saida="$(find "$GEN_DIR" -type f \( -name '*.png' -o -name '*.webp' -o -name '*.jpg' \) -newer "$marca" -printf '%T@ %p\n' 2>/dev/null | sort -nr | head -1 | cut -d' ' -f2-)"
    fi
  fi
  fim="$(date '+%Y-%m-%d %H:%M')"
  if [ -n "$saida" ] && [ -f "$saida" ]; then
    case "$saida" in
      *.png) cp "$saida" "$IMG/$nome.png" ;;
      *) node -e "require('sharp')(process.argv[1]).png().toFile(process.argv[2])" "$saida" "$IMG/$nome.png" ;;
    esac
    echo "$nome;$inicio;$fim;ok" >> "$IMG/geracao.log"
    echo "[$nome] ok -> midia-originais/img/$nome.png"
    rm -rf "$dir"
  else
    echo "$nome;$inicio;$fim;falhou" >> "$IMG/geracao.log"
    echo "[$nome] FALHOU (ver midia-originais/img/logs/$nome.log)"; tail -3 "$LOGS/$nome.log"
  fi
}

cd "$STUDIO"  # node resolve sharp a partir daqui
ativos=0
for nome in "${NOMES[@]}"; do
  if [ -f "$IMG/$nome.png" ]; then echo "[$nome] já existe, pulando"; continue; fi
  if [ "$(( $(usadas) + ativos ))" -ge "$LIMITE" ]; then echo "Limite de $LIMITE imagens atingido; parando."; break; fi
  gera_uma "$nome" &
  ativos=$((ativos + 1))
  if [ "$ativos" -ge "$PARALELO" ]; then wait -n; ativos=$((ativos - 1)); fi
done
wait

echo "Gerando derivados e ASSETS.md..."
node "$STUDIO/derivar.mjs" && node "$STUDIO/assets.mjs"
[ -f "$STUDIO/compose-instagram.mjs" ] && node "$STUDIO/compose-instagram.mjs"
echo "Imagens usadas: $(usadas) de $LIMITE"
