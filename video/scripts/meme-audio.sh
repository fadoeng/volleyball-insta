#!/usr/bin/env bash
# Baut den Ton fürs Meme-Reel: deutsche ElevenLabs-Aufnahme schneller und höher (TEMPO aus src/meme/sprache.ts),
# die deutschen "Huss" raus, dreimal das Original-"Huss huss huss" (public/audio/huss.wav) rein.
# Aufruf: scripts/meme-audio.sh <aufnahme.mp3>   ->  public/audio/meme.mp3
set -euo pipefail
cd "$(dirname "$0")/.."
IN="$1"
TEMPO=1.18
HUSS_START=6.1   # Sekunden im fertigen Ton, wie in sprache.ts
HUSS_BLOCK=0.59
CUT_A=6.08       # deutsche Aufnahme (fertiges Tempo): bis hier vor den Huss
CUT_B=7.95       # ab hier nach den Huss ("Wir haben nämlich ...")
D=public/audio
ffmpeg -v error -y -i "$IN" -af "asetrate=44100*${TEMPO},aresample=44100" -ac 2 -ar 44100 "$D/de.wav"
END_B=$(python3 -c "print($HUSS_START + 3 * $HUSS_BLOCK)")
ffmpeg -v error -y -i "$D/de.wav" -i "$D/huss.wav" -filter_complex "
  [0:a]atrim=0:${CUT_A},asetpts=PTS-STARTPTS,apad=whole_dur=${HUSS_START}[a];
  [1:a]asplit=3[h1][h2][h3];
  [h1]apad=whole_dur=${HUSS_BLOCK}[p1];
  [h2]apad=whole_dur=${HUSS_BLOCK}[p2];
  [h3]apad=whole_dur=$(python3 -c "print(${CUT_B} - ${HUSS_START} - 2 * ${HUSS_BLOCK})")[p3];
  [0:a]atrim=start=${CUT_B},asetpts=PTS-STARTPTS[b];
  [a][p1][p2][p3][b]concat=n=5:v=0:a=1,loudnorm=I=-14:TP=-1[out]" -map "[out]" -b:a 192k "$D/meme.mp3"
echo "fertig: $D/meme.mp3 (Huss bis ${END_B}s)"
