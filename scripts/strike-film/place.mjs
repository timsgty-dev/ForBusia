// The song of the film after «Сейчас!»: the whole of «Pursuit» by Scott Buckley (CC BY 4.0), with no cuts, and how loud it is.
// node scripts/strike-film/place.mjs   (needs ffmpeg) → src/assets/quest/film/strike-theme.mp3, src/lib/strikeFilm/loud.ts
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import * as T from "../../src/lib/strikeFilm/times.ts";

const run = (args) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { maxBuffer: 1 << 28 });
const out = "src/assets/quest/film/strike-theme.mp3";
run(["-i", "scripts/strike-film/song.mp3", "-map_metadata", "-1", "-vn", "-af", `aresample=44100,apad,atrim=0:${T.FILM_END}`, "-c:a", "libmp3lame", "-b:a", "192k", out]);

// how loud it is, ten times a second, one letter each: a is silence, z is the loudest chord
const b = run(["-i", out, "-ac", "1", "-ar", "22050", "-f", "f32le", "-"]);
const x = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
const rms = Array.from({ length: Math.ceil(T.CUT * 10) + 10 }, (_, i) => {
  const [from, to] = [Math.max(0, (i - 0.8) * 2205) | 0, ((i + 0.8) * 2205) | 0];
  let sum = 0;
  for (let j = from; j < to; j += 1) sum += (x[j] ?? 0) ** 2;
  return 20 * Math.log10(Math.sqrt(sum / (to - from)) + 1e-6);
});
const top = Math.max(...rms);
const text = rms.map((db) => String.fromCharCode(97 + Math.round(25 * Math.min(1, Math.max(0, (db - top + 30) / 30))))).join("");
writeFileSync("src/lib/strikeFilm/loud.ts", `/* Made by scripts/strike-film/place.mjs: how loud the song is, ten letters a second, a…z. */
const LOUD =
  "${text}";

/** 0 it can hardly be heard … 1 the loudest chord. The snow, the lights and the camera breathe with it. */
export const loud = (t: number) => {
  const f = Math.min(Math.max(0, t * 10), LOUD.length - 2);
  const i = Math.floor(f);
  const [a, b] = [LOUD.charCodeAt(i) - 97, LOUD.charCodeAt(i + 1) - 97];
  return (a + (b - a) * (f - i)) / 25;
};
`);
console.log(text.length / 10, "s");
