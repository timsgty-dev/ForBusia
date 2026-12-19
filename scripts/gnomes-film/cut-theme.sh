#!/bin/sh
# The music of «Гномы гадают»: the author's song, its parts in a new order.
#   film 0–31.2    song 23.0–54.2   quiet, then it begins to climb; the shout cuts it off
#   film 33.0–39.7 song 54.2–61.0   he comes out of his shadow
#   film 39.7–86   song 69.7–116    the long climb, its peak, the break, one lonely hit
#   film 86–107.5  song 1.2–23      a hum, the two hardest hits (3.80 → 88.55, 5.25 → 90.0)
#   sh scripts/gnomes-film/cut-theme.sh song.mp3 src/assets/quest/theme/gnomes-theme.aac
# The seconds of the film that hang on this cut are in src/lib/gnomesFilm/times.ts.
ffmpeg -v error -y -i "$1" -filter_complex "
[0:a]asplit=4[a][b][c][d];
[a]atrim=23.0:54.2,asetpts=PTS-STARTPTS,afade=t=in:d=1.2,afade=t=out:st=31.12:d=0.08[a1];
[b]atrim=54.2:61.15,asetpts=PTS-STARTPTS,afade=t=in:d=0.04,afade=t=out:st=6.7:d=0.25,adelay=32950:all=1[b1];
[c]atrim=69.65:116.4,asetpts=PTS-STARTPTS,afade=t=in:d=0.25,afade=t=out:st=45.6:d=1.1,adelay=39600:all=1[c1];
[d]atrim=1.0:23.4,asetpts=PTS-STARTPTS,afade=t=in:d=0.6,afade=t=out:st=20.9:d=1.5,adelay=85750:all=1[d1];
[a1][b1][c1][d1]amix=inputs=4:normalize=0:duration=longest,alimiter=limit=0.95:level=0[m]" \
  -map "[m]" -ar 44100 -ac 2 -c:a aac -b:a 128k -f adts "$2"
