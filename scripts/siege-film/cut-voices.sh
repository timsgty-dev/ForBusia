#!/usr/bin/env bash
# Cuts the voice of «Эндокарп» into one file per cue of src/lib/siegeFilm/voices.ts:
#   bash scripts/siege-film/cut-voices.sh
# One take (vidIQ dialogue, 26.12.2026, 5 credits): he is Prince Nur (gJEfHTTiifXEDmO687lC), as in the other films.
# Not used: 8.64-9.95, «Не делай этого» read by Papa: in the picture it is a message from the reporter.
# name, then from-to in the take. The files are cut tight: the length of a line decides how long the music gives way.
set -euo pipefail
cd "$(dirname "$0")"
OUT=../../src/assets/quest/voice/siege
mkdir -p "$OUT"
rm -f "$OUT"/*.mp3
while read -r name a b; do
  ffmpeg -nostdin -v error -y -i takes/voices.mp3 -af "atrim=$a:$b,asetpts=PTS-STARTPTS,afade=t=in:d=0.01,areverse,afade=t=in:d=0.04,areverse" -ac 1 -b:a 128k "$OUT/$name.mp3"
done <<'LINES'
hear 0.14 1.08
hums 1.40 2.17
days 2.49 3.59
passing 3.88 5.75
drawn 6.05 7.41
here 7.61 8.40
sought 10.16 11.77
let 12.11 12.59
busy 12.86 13.78
prepared 14.13 15.49
surprises 15.59 16.46
hush 16.80 17.29
early 17.42 18.05
looked 18.44 20.51
never 20.77 21.61
saw 21.71 22.62
well 23.02 23.83
look 24.09 25.00
fade 25.35 26.46
all 26.57 27.20
project 27.53 28.98
launch 29.14 30.01
laugh 30.07 34.92
LINES
