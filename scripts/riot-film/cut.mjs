// The song of «Бунт», 3:54 made 2:42 without a seam to be heard: twice it steps over a piece that comes again,
// and only where the sound before and after the step is the same to the sample (its machine repeats itself).
// node scripts/riot-film/cut.mjs   (needs ffmpeg) → src/assets/quest/film/riot-theme.mp3
import { spawnSync } from "node:child_process";
import * as T from "../../src/lib/riotFilm/times.ts";

const FROM = "scripts/riot-film/song-2.mp3";
const SR = 44100;
const run = (args, input) => { const r = spawnSync("ffmpeg", ["-v", "error", ...args], { input, maxBuffer: 1e9 }); if (r.status !== 0) throw new Error(String(r.stderr || r.error)); return r.stdout; };
const raw = run(["-i", FROM, "-ac", "2", "-ar", String(SR), "-f", "f32le", "-"]);
const song = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));

/** at: the second of the song where it steps; over: how many seconds are left out. */
const STEPS = [{ at: 91.96, over: 64 }, { at: 205.96, over: 8 }];
const alike = (a, b, n) => { let [ab, aa, bb] = [0, 0, 0]; for (let i = -n; i < n; i += 1) { const p = song[(a + i) * 2]; const q = song[(b + i) * 2]; ab += p * q; aa += p * p; bb += q * q; } return ab / Math.sqrt(aa * bb); };
const FADE = Math.round(0.012 * SR);
let out = song;
let gone = 0;
for (const { at, over } of STEPS) {
  const a = Math.round(at * SR);
  let best = [-1, 0];
  for (let o = -200; o <= 200; o += 1) { const r = alike(a, a + over * SR + o, 0.3 * SR); if (r > best[0]) best = [r, o]; }
  if (best[0] < 0.94) throw new Error(`the step at ${at} would be heard: ${best[0]}`);
  const skip = over * SR + best[1];
  const here = a - gone;
  const next = new Float32Array(out.length - skip * 2);
  next.set(out.subarray(0, here * 2)); next.set(out.subarray((here + skip) * 2), here * 2);
  for (let i = 0; i < FADE; i += 1) for (const ch of [0, 1]) { const p = i / FADE; const k = (here - FADE + i) * 2 + ch; next[k] = out[k] * (1 - p) + out[k + skip * 2] * p; }
  out = next; gone += skip;
  console.log(`шаг на ${(here / SR).toFixed(2)}: совпадение ${(best[0] * 100).toFixed(1)}%`);
}

/* The song plays on, but as if from behind a wall: for the exile and for the one candle. Forward and back, so nothing shifts. */
const soft = new Float32Array(out);
const a = 1 - Math.exp((-2 * Math.PI * 520) / SR);
for (const ch of [0, 1]) for (let pass = 0; pass < 2; pass += 1) {
  let y = 0; for (let i = ch; i < soft.length; i += 2) { y += (soft[i] - y) * a; soft[i] = y; }
  y = 0; for (let i = soft.length - 2 + ch; i >= 0; i -= 2) { y += (soft[i] - y) * a; soft[i] = y; }
}
const line = (points) => (t) => { let j = 0; while (j < points.length - 2 && points[j + 1][0] <= t) j += 1; const [[t0, v0], [t1, v1]] = [points[j], points[j + 1]]; return v0 + (v1 - v0) * Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); };
const wall = line([[0, 0], [T.HEAP, 0], [T.HEAP + 1.6, 0.75], [T.DOOR - 1.2, 0.75], [T.DOOR - 0.04, 0], [T.ONE_LEFT - 0.4, 0], [T.ONE_LEFT + 1, 0.9], [T.FACES_2, 0.85], [T.WAVES[0] - 0.04, 0], [999, 0]]);
const db = line([[0, 3.5], [T.CAP - 0.9, 3.5], [T.CAP - 0.5, 0], [T.HEAP, 0], [T.HEAP + 1.6, -3], [T.DOOR - 1.2, -3], [T.DOOR - 0.04, 0], [T.ONE_LEFT - 0.4, 0], [T.ONE_LEFT + 1, -6], [T.FACES_2, -5], [T.WAVES[0] - 0.04, 0], [999, 0]]);
const all = new Float32Array(Math.max(out.length, Math.ceil(T.FILM_END * SR) * 2));
for (let i = 0; i < out.length; i += 2) { const t = i / 2 / SR; const w = wall(t); const g = 10 ** (db(t) / 20) * 0.89; for (const ch of [0, 1]) all[i + ch] = (out[i + ch] * (1 - w) + soft[i + ch] * w) * g; }
run(["-y", "-f", "f32le", "-ar", String(SR), "-ac", "2", "-i", "-", "-af", "alimiter=limit=0.95:level=disabled:latency=1", "-c:a", "libmp3lame", "-b:a", "192k", "src/assets/quest/film/riot-theme.mp3"], Buffer.from(all.buffer));
