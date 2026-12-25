// The song of the last film of the Bureau, with an ending made of its own parts, so that the fall of the lift has music:
// node scripts/film-sounds/bureau-final-song.mjs <the author's mp3> src/assets/quest/film/bureau-final-theme.mp3
// Up to PRESS the song is as the author gave it. Every seam stands on a beat (80 a minute).
import { spawnSync } from "node:child_process";
import * as T from "../../src/lib/bureauFinal/times.ts";

const [, , song, out] = process.argv;
const strong = T.half(194); // the strongest hit of the song
const quiet = T.half(284); // its quiet part, after the doors have shut
const EDGE = 0.012;

/** A piece of the song: from its second `from`, `long` seconds, heard at the second `at` of the film. */
const piece = (n, from, long, at, effects = "") =>
  `[p${n}]atrim=${from}:${from + long},asetpts=PTS-STARTPTS,afade=t=in:d=${EDGE},${effects}adelay=${Math.round(at * 1000)}:all=1[o${n}];`;

const fall = T.DING - T.LET_GO;
const last = T.FILM_END - T.DING + 0.6;
const graph = `[0:a]aresample=44100,aformat=channel_layouts=stereo,asplit=5[p0][p1][p2][p3][p4];` +
  `[p0]atrim=0:${T.PRESS},asetpts=PTS-STARTPTS,afade=t=out:st=${T.PRESS - 0.03}:d=0.03[o0];` +
  // through the floor: only the low pulse, it comes nearer
  piece(1, T.PRESS, T.LET_GO - T.PRESS - 0.12, T.PRESS, `lowpass=f=210,lowpass=f=210,volume='1.5+0.45*t':eval=frame,afade=t=out:st=${T.LET_GO - T.PRESS - 0.2}:d=0.08,`) +
  piece(2, strong, fall, T.LET_GO, `volume=1.12,afade=t=out:st=${fall - 0.05}:d=0.05,`) +
  // the last hit rings on in the shaft
  piece(3, strong + fall - 0.4, 0.4, T.DING - 0.4, `highpass=f=180,lowpass=f=2600,apad=pad_dur=3,aecho=0.8:0.9:190|375|750:0.5|0.36|0.2,volume='if(lt(t,0.4),0,0.55)':eval=frame,`) +
  piece(4, quiet, last, T.DING, `volume=1.15,afade=t=in:d=0.25,afade=t=out:st=${last - 1.5}:d=1.5,`) +
  `[o0][o1][o2][o3][o4]amix=inputs=5:normalize=0:duration=longest,alimiter=limit=0.97:level=0,atrim=0:${T.FILM_END + 0.6}[out]`;

const done = spawnSync(process.env.FFMPEG || "ffmpeg", ["-v", "error", "-y", "-i", song, "-filter_complex", graph, "-map", "[out]", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "160k", out], { encoding: "utf8" });
if (done.status !== 0) throw new Error(done.stderr || String(done.error));
