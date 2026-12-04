#!/usr/bin/env bash
# Baut den Ton fürs Meme-Reel: deutsche ElevenLabs-Aufnahme schneller und höher (TEMPO aus src/meme/sprache.ts),
# die deutschen "Huss" raus, dreimal das Original-"Huss huss huss" (public/audio/huss.wav) rein.
# Optional darunter Musik (public/audio/musik.mp3), die unter Sprache und Huss automatisch leiser wird.
# Aufruf: scripts/meme-audio.sh <aufnahme.mp3>   ->  public/audio/meme.wav
set -euo pipefail
cd "$(dirname "$0")/.."
IN="$1"
TEMPO=1.18
HUSS_START=6.1   # Sekunden im fertigen Ton, wie in sprache.ts
HUSS_BLOCK=0.85
CUT_A=6.08       # deutsche Aufnahme (fertiges Tempo): bis hier vor den Huss
CUT_B=7.95       # ab hier nach den Huss ("Wir haben nämlich ..."), folgt direkt auf den dritten Huss-Block
D=public/audio
ffmpeg -v error -y -i "$IN" -af "asetrate=44100*${TEMPO},aresample=44100" -ac 2 -ar 44100 "$D/de.wav"
END_B=$(python3 -c "print($HUSS_START + 3 * $HUSS_BLOCK)")
ffmpeg -v error -y -i "$D/de.wav" -i "$D/huss.wav" -filter_complex "
  [0:a]atrim=0:${CUT_A},asetpts=PTS-STARTPTS,apad=whole_dur=${HUSS_START}[a];
  [1:a]asplit=3[h1][h2][h3];
  [h1]apad=whole_dur=${HUSS_BLOCK}[p1];
  [h2]apad=whole_dur=${HUSS_BLOCK}[p2];
  [h3]apad=whole_dur=${HUSS_BLOCK}[p3];
  [0:a]atrim=start=${CUT_B},asetpts=PTS-STARTPTS[b];
  [a][p1][p2][p3][b]concat=n=5:v=0:a=1[out]" -map "[out]" "$D/stimme.wav"
if [ -f "$D/musik.mp3" ]; then
  LEN=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$D/stimme.wav")
  FADE=$(python3 -c "print(max(0, $LEN + 1.1 - 1.0))")
  # Musik unter die Stimme: Sidechain duckt die Musik, sobald gesprochen wird
  ffmpeg -v error -y -i "$D/stimme.wav" -i "$D/musik.mp3" -filter_complex "
    [0:a]asplit=2[v][k0];
    [k0]apad=whole_dur=$(python3 -c "print($LEN + 1.1)")[key];
    [1:a]atrim=0:$(python3 -c "print($LEN + 1.1)"),asetpts=PTS-STARTPTS,volume=0.55,afade=t=out:st=${FADE}:d=1.0[m];
    [m][key]sidechaincompress=threshold=0.03:ratio=8:attack=15:release=350:makeup=1[md];
    [v][md]amix=inputs=2:duration=longest:normalize=0,loudnorm=I=-14:TP=-1[out]" -map "[out]" "$D/meme.wav"
else
  ffmpeg -v error -y -i "$D/stimme.wav" -af "loudnorm=I=-14:TP=-1" "$D/meme.wav"
fi
echo "fertig: $D/meme.wav (Huss bis ${END_B}s)"
