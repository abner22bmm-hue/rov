#!/usr/bin/env bash
# Confere os entregáveis de mídia contra o contrato do PLANO (caminhos, dimensões, peso, áudio). Uso: bash verificar.sh
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"; cd "$ROOT"
falhas=0
dim() { ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0:s=x "$1" 2>/dev/null; }
chk() { # arquivo dimensão_esperada
  if [ ! -f "$1" ]; then echo "FALTA  $1"; falhas=$((falhas+1)); return; fi
  local d; d="$(dim "$1")"
  if [ -n "$2" ] && [ "$d" != "$2" ]; then echo "ERRO   $1 = $d (esperado $2)"; falhas=$((falhas+1)); else echo "ok     $1 ${d}"; fi
}
B=public/media/brand
for f in rov-symbol.svg rov-logo-on-light.svg rov-logo-on-dark.svg favicon.svg; do chk $B/$f ""; done
chk $B/rov-logo-on-light.png 1320x400; chk $B/rov-logo-on-dark.png 1320x400; chk $B/rov-symbol-512.png 512x512
chk $B/favicon-32.png 32x32; chk $B/apple-touch-icon.png 180x180; chk $B/icon-192.png 192x192; chk $B/icon-512.png 512x512
V=public/media/video
chk $V/hero-16x9.mp4 1280x720; chk $V/hero-9x16.mp4 720x1280; chk $V/hero-16x9-poster.webp 1280x720; chk $V/hero-9x16-poster.webp 720x1280
for v in $V/hero-16x9.mp4 $V/hero-9x16.mp4; do
  s=$(stat -c %s $v); a=$(ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 $v | wc -l); c=$(ffprobe -v error -select_streams v:0 -show_entries stream=codec_name -of csv=p=0 $v)
  if [ "$s" -le 4000000 ] && [ "$a" = 0 ] && [ "$c" = h264 ]; then echo "ok     $v ${s} B, h264, sem áudio"; else echo "ERRO   $v ${s} B, codec $c, áudio $a"; falhas=$((falhas+1)); fi
done
# vídeo da página /sobre/ (rodada 4, F13): ≤ 2,5 MB, poster ≤ 100 KB
chk $V/sobre-16x9.mp4 1280x720; chk $V/sobre-16x9-poster.webp 1280x720
v=$V/sobre-16x9.mp4
if [ -f $v ]; then
  s=$(stat -c %s $v); a=$(ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 $v | wc -l); c=$(ffprobe -v error -select_streams v:0 -show_entries stream=codec_name -of csv=p=0 $v)
  if [ "$s" -le 2500000 ] && [ "$a" = 0 ] && [ "$c" = h264 ]; then echo "ok     $v ${s} B, h264, sem áudio"; else echo "ERRO   $v ${s} B, codec $c, áudio $a"; falhas=$((falhas+1)); fi
fi
p=$V/sobre-16x9-poster.webp
if [ -f $p ]; then s=$(stat -c %s $p); if [ "$s" -le 100000 ]; then echo "ok     $p ${s} B"; else echo "ERRO   $p ${s} B (> 100 KB)"; falhas=$((falhas+1)); fi; fi
# imagens de seção: só existem quando há foto do Codex (D12); sem foto, nenhum arquivo provisório pode sobrar
for n in problema sobre solucao-site solucao-agente solucao-site-e-agente agente-atendimento-whatsapp contato; do
  if [ -f midia-originais/img/$n.png ]; then chk public/media/img/$n-800.webp 800x500; chk public/media/img/$n-1600.webp 1600x1000
  elif ls public/media/img/$n-*.webp >/dev/null 2>&1; then echo "ERRO   public/media/img/$n-*.webp sem foto de origem (provisória)"; falhas=$((falhas+1))
  else echo "pend.  public/media/img/$n-{800,1600}.webp (sem foto ainda; o site usa a ilustração SVG)"; fi
done
for n in default home sobre solucoes solucao-site solucao-agente solucao-site-e-agente agentes agente-atendimento-whatsapp contato legal; do chk public/media/og/$n.jpg 1200x630; done
I=instagram
for f in arrobas.md bio.md legendas-e-hashtags.md calendario-30-dias.md; do chk $I/$f ""; done
chk $I/perfil-1080.png 1080x1080; chk $I/grade-preview.png ""
for n in sobre agentes sites processo contato; do chk $I/destaques/$n.png 1080x1920; done
for d in $I/posts/*/; do
  if [ -f "$d/reel.mp4" ]; then
    chk "$d/reel.mp4" 1080x1920; chk "$d/capa.jpg" 1080x1920
    du=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$d/reel.mp4"); echo "       duração $du s"
    awk -v x="$du" 'BEGIN{exit !(x>=15 && x<=30)}' || { echo "ERRO   duração fora de 15-30 s"; falhas=$((falhas+1)); }
  else
    for s in "$d"slide-*.png; do chk "$s" 1080x1350; done
  fi
done
# Reels em motion design: reel-motion.mp4 + capa-motion.jpg ao lado de reel.mp4/capa.jpg.
# 1080x1920, 15-30 s, ≤ 15 MB, H.264 High yuv420p 24 fps, faixa AAC estéreo (silenciosa), faststart (moov antes de mdat)
nm=0
for d in $I/posts/*-reel-*/; do
  v="${d}reel-motion.mp4"; chk "$v" 1080x1920; chk "${d}capa-motion.jpg" 1080x1920
  [ -f "$v" ] || continue; nm=$((nm+1))
  s=$(stat -c %s "$v"); du=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$v")
  vi=$(ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,profile,pix_fmt,r_frame_rate -of csv=p=0 "$v")
  au=$(ffprobe -v error -select_streams a -show_entries stream=codec_name,channels -of csv=p=0 "$v")
  mo=$(LC_ALL=C grep -obUa moov "$v" | head -1 | cut -d: -f1); md=$(LC_ALL=C grep -obUa mdat "$v" | head -1 | cut -d: -f1)
  if [ "$s" -le 15000000 ] && awk -v x="$du" 'BEGIN{exit !(x>=15 && x<=30)}' && [ "$vi" = "h264,High,yuv420p,24/1" ] && [ "$au" = "aac,2" ] && [ -n "$mo" ] && [ -n "$md" ] && [ "$mo" -lt "$md" ]; then
    echo "ok     $v ${s} B, ${du} s, $vi, áudio $au, faststart"
  else echo "ERRO   $v ${s} B, ${du} s, vídeo $vi, áudio $au, moov $mo mdat $md"; falhas=$((falhas+1)); fi
done
if [ "$nm" != 4 ]; then echo "ERRO   Reels em motion: $nm (esperado 4)"; falhas=$((falhas+1)); else echo "Reels em motion: $nm (esperado 4)"; fi
echo "Posts: $(ls -d $I/posts/*/ | wc -l) (esperado 12)"
echo "Imagens Codex usadas: $(ls midia-originais/img/*.png 2>/dev/null | wc -l) de 45"
echo "Falhas: $falhas"
