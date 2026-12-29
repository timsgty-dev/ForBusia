#!/usr/bin/env bash
# Cuts the voices of the film after «Сейчас!» into one file per cue of src/lib/strikeFilm/voices.ts:
#   bash scripts/strike-film/cut-voices.sh [jessica|sarah]
# The word after it is her voice: takes/she.mp3 (2 credits) has Jessica (cgSgspJ2msm6clMCkdW9) and Sarah
# (EXAVITQu4vr4xnSDxMaL); Marina of the first take was too old for her.
# The rest is one take (vidIQ dialogue, 29.12.2026, 7 credits). The impostor is Brian (nPczCjzI2devNBz1zQrb), Фанфарка Laura (FGY2WhTYpPnrIDTdsKH5), Виватек Harry (SOYHLrjzK2X1ezoPC6cr), the radio
# Charlie (IKne3meq5aSn9XLyUdCD), the coach Liam (TX3LPaxmHKxFdv7VOQHJ), a gnome of hers Will (bIHbv24MWmeRgasZH58o).
# name, then from-to in the take.
set -euo pipefail
cd "$(dirname "$0")"
OUT=../../src/assets/quest/voice/strike
mkdir -p "$OUT"
rm -f "$OUT"/*.mp3
cut() { # take, then lines of a name and from-to
  while read -r name a b; do
  ffmpeg -nostdin -v error -y -i "takes/$1.mp3" -af "atrim=$a:$b,asetpts=PTS-STARTPTS,afade=t=in:d=0.01,areverse,afade=t=in:d=0.04,areverse" -ac 1 -b:a 128k "$OUT/$name.mp3" &
  done
}
cut voices <<'LINES'
circled 0 1.02
can 1.16 2.28
said 2.40 4.92
city 5.11 6.72
hunting 10.98 12.30
deaf 12.44 13.82
chess 13.88 15.16
all 16.72 18.98
followed 22.06 23.88
yours 25.88 27.24
mine 27.28 28.28
left 28.40 29.99
above 30.04 32.10
alone 32.18 33.88
creaks 33.96 36.33
ear 36.38 38.02
bands 38.08 39.32
hi 42.82 44.04
betrayed 44.12 45.52
knees 45.58 47.42
LINES
if [ "${1:-jessica}" = sarah ]; then cut she <<'LINES'
over 8.08 9.80
whom 9.94 11.22
you 11.40 12.48
echoed 12.63 13.74
look 13.87 14.68
where 14.70 15.50
LINES
else cut she <<'LINES'
over 0.05 1.88
whom 2.29 3.60
you 3.70 4.84
echoed 4.88 5.97
look 6.10 6.93
where 6.96 7.72
LINES
fi
wait
# an old street horn: no lows, no highs, a rattle
ffmpeg -nostdin -v error -y -i takes/voices.mp3 -af "atrim=8.90:10.80,asetpts=PTS-STARTPTS,highpass=f=480:p=2,highpass=f=480,lowpass=f=2900:p=2,volume=9dB,asoftclip=type=tanh:threshold=0.5,lowpass=f=3600,volume=-4dB" -ac 1 -b:a 128k "$OUT/wave.mp3"
# «Мы кричали не за вас!» of all four: two shouts of the same length, each at two heights, not quite together
shout() { echo "[0:a]atrim=$1,asetpts=PTS-STARTPTS,atempo=$2,aresample=44100,asetrate=44100*$3,aresample=44100,atempo=1/$3,adelay=$4,volume=$5"; }
A="39.33:40.82"; B="40.92:42.72"
ffmpeg -nostdin -v error -y -i takes/voices.mp3 -filter_complex "$(shout $A 0.93 1.06 0 1)[a];$(shout $B 1.1 1.0 20 1)[b];$(shout $A 0.93 0.88 45 0.8)[c];$(shout $B 1.1 1.16 60 0.7)[d];[a][b][c][d]amix=inputs=4:normalize=0,volume=0.5,alimiter=limit=0.9" -ac 1 -b:a 128k "$OUT/notforyou.mp3"
