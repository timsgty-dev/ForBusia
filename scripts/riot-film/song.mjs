// node song.mjs <mp3>: громкость, удары, паузы, темп
import { execFileSync } from "node:child_process";

const sr = 22050, hop = 512, dt = hop / sr;
const decode = (filter) => {
  const b = execFileSync("ffmpeg", ["-v", "error", "-i", process.argv[2], "-ac", "1", "-ar", String(sr), ...(filter ? ["-af", filter] : []), "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  return new Float32Array(b.buffer, b.byteOffset, b.length / 4);
};
const rms = (x) => Array.from({ length: Math.floor(x.length / hop) }, (_, i) => {
  let s = 0;
  for (let j = i * hop; j < (i + 1) * hop; j++) s += x[j] * x[j];
  return Math.sqrt(s / hop);
});
const full = rms(decode()), low = rms(decode("lowpass=f=150"));
const dur = full.length * dt;
const db = (v) => 20 * Math.log10(v + 1e-6);
const onset = (e) => e.map((v, i) => (i ? Math.max(0, db(v) - db(e[i - 1])) * Math.sqrt(v) : 0));
const on = onset(full), onLow = onset(low);
const mix = on.map((v, i) => v + onLow[i]);

// темп по автокорреляции
let best = [0, 0];
for (let bpm = 60; bpm <= 200; bpm += 0.1) {
  const lag = 60 / bpm / dt;
  let s = 0;
  for (let i = 0; i + 4 * lag + 1 < mix.length; i++)
    for (const k of [1, 2, 4]) { const p = i + lag * k, a = Math.floor(p); s += mix[i] * (mix[a] * (1 - p + a) + mix[a + 1] * (p - a)); }
  if (s > best[1]) best = [bpm, s];
}
console.log("длина", dur.toFixed(2), "с; темп", best[0].toFixed(1), "; такт", (240 / best[0]).toFixed(3));

const avg = (e, a, b) => { const s = e.slice(Math.max(0, a / dt | 0), b / dt | 0); return s.reduce((x, y) => x + y, 0) / (s.length || 1); };
console.log("\nсек | громкость дБ | бас дБ (по 2 с)");
for (let t = 0; t < dur; t += 2) console.log(t, db(avg(full, t, t + 2)).toFixed(1), db(avg(low, t, t + 2)).toFixed(1), "#".repeat(Math.max(0, Math.round(db(avg(full, t, t + 2)) + 40))));

console.log("\nрезкие вступления (после 1.5 с тише), сек: насколько дБ");
const jumps = [];
for (let t = 1.5; t < dur - 1; t += 0.05) jumps.push([t, db(avg(full, t, t + 0.7)) - db(avg(full, t - 1.5, t))]);
const pick = (list, n, gap) => list.sort((a, b) => b[1] - a[1]).reduce((r, x) => (r.length < n && r.every((y) => Math.abs(y[0] - x[0]) > gap) ? [...r, x] : r), []).sort((a, b) => a[0] - b[0]);
console.log(pick(jumps, 14, 4).map(([t, v]) => `${t.toFixed(2)}: ${v.toFixed(1)}`).join("\n"));
console.log("\nсамые сильные удары, сек: сила");
console.log(pick(mix.map((v, i) => [i * dt, v]), 40, 1.5).map(([t, v]) => `${t.toFixed(2)}:${v.toFixed(1)}`).join("  "));

console.log("\nпровалы (тише -30 дБ или на 10 дБ тише соседних)");
let from = null;
for (let t = 0; t < dur; t += 0.05) {
  const q = db(avg(full, t, t + 0.1)) < Math.max(-32, db(avg(full, t - 4, t + 4)) - 10);
  if (q && from === null) from = t;
  if (!q && from !== null) { if (t - from > 0.25) console.log(from.toFixed(2), "-", t.toFixed(2)); from = null; }
}
