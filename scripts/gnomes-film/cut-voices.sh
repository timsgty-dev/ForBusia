#!/usr/bin/env bash
# Cuts the takes of «Гномы гадают» into one file per line of gnomesFilm.lines, without those marked chant (01.mp3 is the first).
#   bash scripts/gnomes-film/cut-voices.sh [callum|harry]
# The takes were recorded on vidIQ on 19.12.2026. Papa was read by two voices: Callum is in the film,
# Harry is the spare. Line 17 was recorded again later: papa-grounds.mp3 has both voices. The seconds are the real pauses: the turn times of the service come 0.3 s early.
set -euo pipefail
cd "$(dirname "$0")"
OUT=../../src/assets/quest/voice/gnomes
PAPA=${1:-callum}
mkdir -p "$OUT"
cut() { # line take from to
  ffmpeg -v error -y -ss "$3" -to "$4" -i "takes/$2.mp3" -ac 1 -af "afade=t=in:d=0.01,areverse,afade=t=in:d=0.04,areverse" -b:a 128k "$OUT/$1.mp3"
}
cut 01 narrator-reporter 0.08 1.86
cut 02 narrator-reporter 5.08 6.42
cut 03 crowd 0.05 1.45
cut 04 crowd 1.55 3.76
cut 05 crowd 3.80 5.00
cut 06 crowd 5.05 6.98
cut 07 crowd 7.03 8.83
cut 08 crowd 8.88 10.12
cut 09 crowd 10.19 11.50
cut 10 crowd 11.55 12.72
# three of them at once: each cuts in on the one before
ffmpeg -v error -y -i takes/crowd.mp3 -filter_complex "\
[0]atrim=12.78:13.64,asetpts=PTS-STARTPTS[a];\
[0]atrim=13.67:14.84,asetpts=PTS-STARTPTS,adelay=620:all=1[b];\
[0]atrim=14.86:16.30,asetpts=PTS-STARTPTS,volume=1.4,adelay=1300:all=1[c];\
[a][b][c]amix=inputs=3:normalize=0:duration=longest,volume=0.7" -ac 1 -b:a 128k "$OUT/11.mp3"
if [ "$PAPA" = harry ]; then
  P=(1.12 1.95 4.90 7.22 9.28 10.92 15.28 18.67 20.38 21.62 23.56 25.10 26.88 28.22)
else
  P=(0.06 0.98 2.24 4.68 7.45 9.12 11.20 14.84 18.97 20.16 21.85 23.32 25.35 26.72)
fi
i=0
for line in 12 13 17 18 21 22 27; do cut $line papa "${P[i]}" "${P[i+1]}"; i=$((i + 2)); done
if [ "$PAPA" = harry ]; then cut 17 papa-grounds 3.00 5.24; else cut 17 papa-grounds 0.17 2.62; fi
cut 14 crowd 16.34 17.24
cut 15 crowd 17.31 17.93
cut 16 crowd 17.99 19.37
cut 19 crowd 19.47 20.45
cut 20 crowd 20.59 21.74
cut 23 narrator-reporter 2.05 5.02
cut 24 narrator-reporter 6.52 7.60
cut 25 narrator-reporter 7.83 9.31
cut 26 narrator-reporter 9.33 10.20
cut 28 narrator-reporter 10.44 11.34
cut 29 narrator-reporter 11.57 12.96
