/*
 * The track the author gave for the screens of the hack (not the song of the film), made endless: it plays from the start,
 * and in its last bar the place it returns to is already sounding under it. The page
 * loops between LOOP_FROM and LOOP_TO (src/lib/siege/ambience.ts).
 * node scripts/siege-music/make-loop.mjs <track.mp3>
 */
import { spawnSync } from "node:child_process";
import { writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const RATE = 44100;
const BAR = 2.0202;
/** The same passage sounds in both places, 64 bars apart: found by comparing the harmony around every pair. */
const BACK_TO = 81.59;
const LEAVE_AT = 210.88;
/** The track grows out of silence by itself, this only hides a click. */
const FADE_IN = 0.5;
const OPENING_S = 56;
const OPENING_GAIN = 1.45;

const run = (args, input) => {
  const done = spawnSync("ffmpeg", ["-v", "error", "-y", ...args], { input, maxBuffer: 1 << 30 });
  if (done.status) throw new Error(String(done.stderr));
  return done.stdout;
};
const raw = run(["-i", process.argv[2], "-ac", "2", "-ar", String(RATE), "-f", "f32le", "-"]);
const x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
const at = (s) => Math.round(s * RATE);

// slide one side by up to 80 ms until the two waves agree best
const a = at(BACK_TO);
const span = at(BAR);
const like = (b, step) => {
  let ab = 0, aa = 0, bb = 0;
  for (let i = -span; i < 0; i += step) {
    const p = x[(a + i) * 2] + x[(a + i) * 2 + 1];
    const q = x[(b + i) * 2] + x[(b + i) * 2 + 1];
    ab += p * q; aa += p * p; bb += q * q;
  }
  return ab / Math.sqrt(aa * bb);
};
let b = at(LEAVE_AT);
let best = -1;
for (let d = -at(0.08); d <= at(0.08); d += 2) {
  const score = like(at(LEAVE_AT) + d, 7);
  if (score > best) [best, b] = [score, at(LEAVE_AT) + d];
}

// a little after the join, so that the coder has the same sound on both sides
const out = new Float32Array((b + at(0.25)) * 2);
out.set(x.subarray(0, b * 2));
for (let i = 0; i < span; i += 1) {
  const p = i / span;
  // equal power when the waves differ, equal sum when they are the same
  const same = Math.max(0, best);
  const down = Math.cos((p * Math.PI) / 2) * (1 - same) + (1 - p) * same;
  const up = Math.sin((p * Math.PI) / 2) * (1 - same) + p * same;
  for (const c of [0, 1]) out[(b - span + i) * 2 + c] = x[(b - span + i) * 2 + c] * down + x[(a - span + i) * 2 + c] * up;
}
out.set(x.subarray(a * 2, (a + at(0.25)) * 2), b * 2);
for (let i = 0; i < at(FADE_IN); i += 1) for (const c of [0, 1]) out[i * 2 + c] *= (i / at(FADE_IN)) ** 2;
// the quiet opening falls on the first screens: a phone must be heard there too
for (let i = 0; i < at(OPENING_S); i += 1) {
  const p = Math.min(1, (at(OPENING_S) - i) / at(BAR));
  for (const c of [0, 1]) out[i * 2 + c] *= 1 + (OPENING_GAIN - 1) * p;
}
// the track is mastered to the very top: room for the coder
for (let i = 0; i < out.length; i += 1) out[i] *= 0.8;

const file = join(tmpdir(), "siege-loop.f32");
writeFileSync(file, Buffer.from(out.buffer));
run(["-f", "f32le", "-ar", String(RATE), "-ac", "2", "-i", file, "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "128k", "src/assets/quest/film/siege-loop.mp3"]);
rmSync(file);
console.log(`likeness ${best.toFixed(3)}  LOOP_FROM ${(a / RATE).toFixed(4)}  LOOP_TO ${(b / RATE).toFixed(4)}`);
