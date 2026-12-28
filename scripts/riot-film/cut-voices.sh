#!/usr/bin/env bash
# Cuts the voices of «Бунт» into one file per cue of src/lib/riotFilm/voices.ts:
#   bash scripts/riot-film/cut-voices.sh
# One take (vidIQ dialogue, 28.12.2026, 14 credits). Папа is Callum (N2lVS1w4EtoT3dr4eOWO), the boss Prince Nur
# (gJEfHTTiifXEDmO687lC), the speaker and the impostor Brian (nPczCjzI2devNBz1zQrb), the crowd Charlie
# (IKne3meq5aSn9XLyUdCD), Liam (TX3LPaxmHKxFdv7VOQHJ) and Will (bIHbv24MWmeRgasZH58o).
# name, then from-to in the take.
set -euo pipefail
cd "$(dirname "$0")"
OUT=../../src/assets/quest/voice/riot
mkdir -p "$OUT"
rm -f "$OUT"/*.mp3
while read -r name a b; do
  ffmpeg -nostdin -v error -y -i takes/voices.mp3 -af "atrim=$a:$b,asetpts=PTS-STARTPTS,afade=t=in:d=0.01,areverse,afade=t=in:d=0.04,areverse" -ac 1 -b:a 128k "$OUT/$name.mp3" &
done <<'LINES'
more 0 1.48
feet 1.60 2.79
scared 2.95 4.37
warned 4.44 5.71
froze 5.83 8.15
listen 8.32 9.80
whom 9.91 11.56
uhuh 11.67 12.59
enough 12.74 14.47
frozen 14.59 15.97
against 16.05 17.71
chair 17.82 19.84
quiet 19.97 20.72
sit 20.76 21.49
yourself 21.51 22.51
silent 22.64 24.96
cold 25.27 27.99
afraid 28.25 29.92
nobody 30.17 31.80
need 32.10 33.44
stuck 36.18 37.33
coat 37.48 38.81
size 39.02 40.86
none 41.19 41.89
stay 42.14 43.14
paper 43.36 44.43
snort 44.54 44.92
giggle 45.09 46.09
tales 46.17 48.61
corner 49.00 51.60
smile 51.86 54.26
wait 54.65 56.28
nomore 56.76 58.06
rustle 58.41 60.12
fear 60.49 61.84
seeks 62.34 64.16
here 64.52 65.15
always 65.45 68.64
time 68.97 69.94
candle 70.29 73.00
hunt 73.45 75.75
we 76.03 77.88
end 78.19 79.66
forever 79.79 80.95
LINES
wait
# «ДОЛОЙ!» of the whole crowd: three shouts, each three times, at different heights, not quite together
shout() { echo "[0:a]atrim=$1:$2,asetpts=PTS-STARTPTS,aresample=44100,asetrate=44100*$3,aresample=44100,adelay=$4,volume=$5"; }
A="33.50 34.30"; B="34.35 35.18"; C="35.20 36.08"
ffmpeg -nostdin -v error -y -i takes/voices.mp3 -filter_complex "$(shout $A 1.05 0 1)[a];$(shout $B 1.16 25 0.9)[b];$(shout $C 0.94 10 1)[c];$(shout $A 0.84 60 0.8)[d];$(shout $B 0.98 85 0.7)[e];$(shout $C 1.14 45 0.7)[f];$(shout $A 1.22 110 0.5)[g];$(shout $B 0.88 130 0.6)[h];$(shout $C 0.82 95 0.7)[i];[a][b][c][d][e][f][g][h][i]amix=inputs=9:normalize=0,volume=0.4,alimiter=limit=0.9" -ac 1 -b:a 128k "$OUT/down.mp3"
