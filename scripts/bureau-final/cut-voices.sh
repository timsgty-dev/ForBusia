#!/usr/bin/env bash
# Cuts the voices of «Последний этаж» into one file per cue of src/lib/bureauFinal/voices.ts:
#   bash scripts/bureau-final/cut-voices.sh
# Two takes (vidIQ dialogue, 25.12.2026): takes/voices.mp3 for part 2, takes/storm.mp3 for part 1, which is shouted; the narrator is Bill (pqHfZKP75CvOlQylNhV4),
# the gnome Charlie (IKne3meq5aSn9XLyUdCD), Параграф Eric (cjVigY5qzO86Huf0OWal), the clerk Will (bIHbv24MWmeRgasZH58o).
# take, name, tempo, then from-to in the take; a second from-to is joined after a pause of 0.12 s.
set -euo pipefail
cd "$(dirname "$0")"
OUT=../../src/assets/quest/voice/bureau-final
mkdir -p "$OUT"
rm -f "$OUT"/*.mp3
piece() { echo "[0:a]atrim=$1:$2,asetpts=PTS-STARTPTS,afade=t=in:d=0.02,areverse,afade=t=in:d=0.06,areverse"; }
while read -r take name tempo a b c d; do
  if [ -n "${c:-}" ]; then
    graph="$(piece "$a" "$b"),apad=pad_dur=0.12[a];$(piece "$c" "$d")[b];[a][b]concat=n=2:v=0:a=1,atempo=$tempo"
  else
    graph="$(piece "$a" "$b"),atempo=$tempo"
  fi
  ffmpeg -nostdin -v error -y -i "takes/$take.mp3" -filter_complex "$graph" -ac 1 -b:a 128k "$OUT/$name.mp3"
done <<'LINES'
storm 01 1 0 1.92
storm 02 1 2.10 3.77
storm 03 1.08 3.94 6.30
storm 04 1 6.48 8.52
storm 05 1 12.43 14.42
storm 06 1 14.73 16.36
storm 07 1 16.43 17.88
storm 08 1 18.11 18.70
storm 09 1 19.02 20.27
voices 10 1 19.15 21.12
voices 11 1 21.31 23.50
voices 12 1 23.72 24.91
voices 13 1 25.03 26.64
voices 14 1 26.81 28.82
voices 15 1 28.95 29.71
voices 16 1 29.99 30.65
voices 17 1 30.83 31.47
voices 18 1 31.65 32.46
voices 19 1 32.62 33.48
voices 20 1 33.59 34.42
voices 21 1 34.58 36.22
voices 22 1 36.32 37.54
voices 23 1 37.63 38.72 38.86 39.95
voices 24 1 40.04 42.58
LINES

# «Ура!» of the whole squad: three shouts, each twice, small voices of different heights, not quite together
shout() { echo "[0:a]atrim=$1:$2,asetpts=PTS-STARTPTS,aresample=44100,asetrate=44100*$3,aresample=44100,adelay=$4,volume=$5"; }
ffmpeg -nostdin -v error -y -i takes/storm.mp3 -filter_complex "$(shout 8.64 9.90 1.12 0 1)[a];$(shout 10.00 11.12 1.2 40 0.9)[b];$(shout 11.20 12.32 1.06 20 0.9)[c];$(shout 8.64 9.90 1.3 110 0.6)[d];$(shout 10.00 11.12 1.02 150 0.6)[e];$(shout 11.20 12.32 1.24 90 0.6)[f];[a][b][c][d][e][f]amix=inputs=6:normalize=0,volume=0.45,alimiter=limit=0.9" -ac 1 -b:a 128k "$OUT/hurrah.mp3"
