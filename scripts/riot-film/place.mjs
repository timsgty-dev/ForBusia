// The song of «Бунт»: In the Hall of the Mountain King, Trailer 4 (Sascha Ende, ende.app, CC BY 4.0), whole and with no cuts.
// node scripts/riot-film/place.mjs   (needs ffmpeg) → src/assets/quest/film/riot-theme.mp3
// Only its first seconds, almost silent, are left out, so that its last blow (162) falls on the title.
import { spawnSync } from "node:child_process";
import * as T from "../../src/lib/riotFilm/times.ts";

const from = 162 - T.OUT;
const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", "scripts/riot-film/song-4.mp3", "-map_metadata", "-1", "-vn", "-af", `aresample=44100,atrim=start=${from},asetpts=PTS-STARTPTS,afade=t=in:d=0.4,apad,atrim=0:${T.FILM_END},afade=t=out:st=${T.FILM_END - 0.4}:d=0.4`, "-c:a", "libmp3lame", "-b:a", "192k", "src/assets/quest/film/riot-theme.mp3"]);
if (r.status !== 0) throw new Error(String(r.stderr || r.error));
console.log(`песня с ${from} с`);
