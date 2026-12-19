#!/bin/sh
# The music of «Сценарист»: the author's song from 1:05.0 to its end (2:27.3), the film's
# second 0 is 1:05.0 of the song. Its quiet fall carries the first sheets, the bass at 1:35
# the name of chapter 4, the main hit at 1:59.93 the basket; the song fades out by itself.
#   sh scripts/scenarist-film/cut-theme.sh song.mp3 src/assets/quest/theme/scenarist-theme.aac
# The seconds of the film that hang on this cut are in src/lib/scenaristFilm/times.ts.
ffmpeg -v error -y -i "$1" -filter_complex \
  "[0:a]atrim=65:147.3,asetpts=PTS-STARTPTS,afade=t=in:d=0.3,afade=t=out:st=81.9:d=0.4[o]" \
  -map "[o]" -ar 44100 -ac 2 -c:a aac -b:a 128k -f adts "$2"
