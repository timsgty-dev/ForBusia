#!/bin/sh
# The music of «После титров»: the author's song from its start to 1:41, coming in 3 s
# after the film begins. Its first drop (0:16) lands on the first frame after the leader,
# the quiet middle (0:48–1:02) carries the talk, the second drop (1:02.6) the name of the
# project; the end fades out before its third drop.
#   sh scripts/cinema-film/cut-theme.sh song.mp3 src/assets/quest/theme/cinema-theme.aac
# The seconds of the film that hang on this cut are in src/lib/cinemaFilm/times.ts.
ffmpeg -v error -y -i "$1" -filter_complex \
  "[0:a]atrim=0:101.4,asetpts=PTS-STARTPTS,afade=t=out:st=97.5:d=3.9,adelay=3000|3000[o]" \
  -map "[o]" -ar 44100 -ac 2 -c:a aac -b:a 128k -f adts "$2"
