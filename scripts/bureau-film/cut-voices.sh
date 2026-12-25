#!/usr/bin/env bash
# Cuts the narrator of «Лифт» into one file per line of bureauFilm.lines (config/questBureauFilm.ts):
#   bash scripts/bureau-film/cut-voices.sh
# One take of the whole text, read by Bill (vidIQ, pqHfZKP75CvOlQylNhV4) on 25.12.2026. He plays it as
# a secret, and it is only cut: his pace and pauses stay as they are.
set -euo pipefail
cd "$(dirname "$0")"
OUT=../../src/assets/quest/voice/bureau
mkdir -p "$OUT"
n=0
while read -r from to; do
  n=$((n + 1))
  ffmpeg -nostdin -v error -y -ss "$from" -to "$to" -i takes/bill.mp3 -ac 1 -af "afade=t=in:d=0.02,areverse,afade=t=in:d=0.08,areverse" -b:a 128k "$OUT/$(printf %02d $n).mp3"
done <<'LINES'
0.12 4.72
5.03 9.00
9.21 11.70
11.94 15.55
15.86 18.48
18.72 21.24
21.49 24.98
25.25 27.05
27.32 29.32
29.59 32.50
32.72 35.75
36.05 38.78
38.97 41.36
41.62 44.10
44.36 46.70
46.95 50.14
50.34 52.80
53.04 55.94
56.21 57.50
57.72 59.24
59.51 62.52
62.76 65.56
65.86 68.00
68.24 70.84
LINES
