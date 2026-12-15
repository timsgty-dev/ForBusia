#!/bin/sh
# The music of «Последний рейс»: 0:55.4–1:25.4 of its song (the drop is at 1:13.9),
# then 2:02.685 on: the last hit of the drop and the quiet end. A short crossfade on the join.
#   sh scripts/tram-film/cut-theme.sh song.mp3 src/assets/quest/theme/tram-theme.aac
# The seconds of the film that hang on this cut are in src/lib/tramFilm/times.ts.
ffmpeg -v error -y -i "$1" -filter_complex \
  "[0:a]atrim=55.4:85.395,asetpts=PTS-STARTPTS,afade=t=in:d=0.5[a];[0:a]atrim=122.685:130.2,asetpts=PTS-STARTPTS,afade=t=out:st=5.0:d=2.5[b];[a][b]acrossfade=d=0.015:c1=tri:c2=tri[o]" \
  -map "[o]" -ar 44100 -ac 2 -c:a aac -b:a 128k -f adts "$2"
