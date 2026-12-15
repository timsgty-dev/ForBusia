// Tools for the things heard in the films: made from noise and tones, then put into one track.
// Needs ffmpeg on the PATH (or its path in FFMPEG) to write AAC.
import { spawnSync } from "node:child_process";

export const SR = 44100;

let seed = 5;
/** The same noise every time the script runs. */
export function reseed(s) {
  seed = s >>> 0;
}
const rand = () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const white = (n) => Float32Array.from({ length: n }, () => rand() * 2 - 1);

/** A track of this many seconds, two channels. */
export function track(seconds) {
  const n = Math.round(seconds * SR);
  return [new Float32Array(n), new Float32Array(n)];
}

/** Rises in `att` seconds, then dies away with the time constant `dec`. */
export function env(n, att, dec) {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const t = i / SR;
    out[i] = Math.min(t / Math.max(att, 1e-4), 1) * Math.exp(-Math.max(t - att, 0) / dec);
  }
  return out;
}

function biquad(x, type, f, q = 0.707) {
  const w = (2 * Math.PI * Math.min(f, SR * 0.45)) / SR;
  const a = Math.sin(w) / (2 * q);
  const cos = Math.cos(w);
  let b0, b1, b2;
  if (type === "low") [b0, b1, b2] = [(1 - cos) / 2, 1 - cos, (1 - cos) / 2];
  else [b0, b1, b2] = [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2];
  const a0 = 1 + a;
  const a1 = -2 * cos;
  const a2 = 1 - a;
  const out = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i += 1) {
    const y = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y;
    out[i] = y;
  }
  return out;
}
/** Only the frequencies between lo and hi, twice filtered on each side. */
export function band(x, lo, hi) {
  let y = x;
  if (lo > 20) y = biquad(biquad(y, "high", lo), "high", lo);
  if (hi < SR / 2.2) y = biquad(biquad(y, "low", hi), "low", hi);
  // bring the level back to that of the noise
  let s = 0;
  for (const v of y) s += v * v;
  const rms = Math.sqrt(s / Math.max(1, y.length)) || 1;
  return y.map((v) => (v / rms) * 0.5);
}
const mul = (a, b) => a.map((v, i) => v * (b[i] ?? 0));

/** Tones [[hz, amp], …]; glide — how much the pitch is multiplied by the end. */
export function tone(freqs, length, att = 0.003, dec = 0.3, glide = 1) {
  const n = Math.round(SR * length);
  const out = new Float32Array(n);
  for (const [f, amp] of freqs) {
    let phase = 0;
    for (let i = 0; i < n; i += 1) {
      phase += (2 * Math.PI * f * glide ** (i / n)) / SR;
      out[i] += amp * Math.sin(phase);
    }
  }
  return mul(out, env(n, att, dec));
}
export function noise(length, lo, hi, att = 0.003, dec = 0.1) {
  const n = Math.round(SR * length);
  return mul(band(white(n), lo, hi), env(n, att, dec));
}
/** A short digital blip, like a picture breaking into squares. */
export function blip(length = 0.09) {
  const n = Math.round(SR * length);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const f = i < n / 2 ? 1760 : 1320;
    const sq = Math.sign(Math.sin((2 * Math.PI * f * i) / SR));
    out[i] = Math.round(sq * 4) / 4 * 0.5 * (1 - i / n);
  }
  return out;
}

/** Noise that swells and goes: a whoosh. */
export function swell(length, lo, hi) {
  const n = Math.round(SR * length);
  const x = band(white(n), lo, hi);
  return x.map((v, i) => v * Math.sin((Math.PI * i) / n) ** 2);
}
/** Noise that grows to its end: a riser. */
export function rise(length, lo, hi) {
  const n = Math.round(SR * length);
  const x = band(white(n), lo, hi);
  return x.map((v, i) => v * (i / n) ** 2.2);
}
/** A low rumble shaped by a curve of levels [[second, level], …]. */
export function shaped(length, lo, hi, curve) {
  const n = Math.round(SR * length);
  const x = band(white(n), lo, hi);
  return x.map((v, i) => {
    const t = i / SR;
    let k = 0;
    while (k < curve.length - 1 && curve[k + 1][0] <= t) k += 1;
    const [t0, l0] = curve[k];
    const [t1, l1] = curve[Math.min(k + 1, curve.length - 1)];
    const p = t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 0;
    return v * (l0 + (l1 - l0) * p);
  });
}

/** Puts a sound into the track at a second; pan −1 left … 1 right. */
export function put(tr, at, sig, gain = 1, pan = 0) {
  const i0 = Math.round(at * SR);
  const l = Math.cos(((pan + 1) * Math.PI) / 4) * 1.414 * gain;
  const r = Math.sin(((pan + 1) * Math.PI) / 4) * 1.414 * gain;
  for (let i = 0; i < sig.length; i += 1) {
    const k = i0 + i;
    if (k < 0 || k >= tr[0].length) continue;
    tr[0][k] += sig[i] * l;
    tr[1][k] += sig[i] * r;
  }
}

/** A small hall: four combs and two all-passes on each side. */
function reverb(tr, wet = 0.16) {
  const combs = [1116, 1188, 1277, 1356];
  const passes = [556, 441];
  return tr.map((x, side) => {
    const out = new Float32Array(x.length);
    for (const d0 of combs) {
      const d = d0 + side * 23;
      const buf = new Float32Array(d);
      let k = 0, low = 0;
      for (let i = 0; i < x.length; i += 1) {
        const y = buf[k];
        low = y * 0.6 + low * 0.4;
        buf[k] = x[i] + low * 0.8;
        out[i] += y / combs.length;
        k = (k + 1) % d;
      }
    }
    let y = out;
    for (const d of passes) {
      const buf = new Float32Array(d);
      const next = new Float32Array(y.length);
      let k = 0;
      for (let i = 0; i < y.length; i += 1) {
        const b = buf[k];
        next[i] = -y[i] + b;
        buf[k] = y[i] + b * 0.5;
        k = (k + 1) % d;
      }
      y = next;
    }
    return x.map((v, i) => v + y[i] * wet);
  });
}

/** Evens the level, rounds the peaks and writes AAC. */
export function save(tr, path) {
  const [l, r] = reverb(tr);
  let peak = 1e-6;
  for (let i = 0; i < l.length; i += 1) peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
  const raw = new Float32Array(l.length * 2);
  for (let i = 0; i < l.length; i += 1) {
    raw[i * 2] = Math.tanh((l[i] / peak) * 1.3) * 0.9;
    raw[i * 2 + 1] = Math.tanh((r[i] / peak) * 1.3) * 0.9;
  }
  const done = spawnSync(
    process.env.FFMPEG || "ffmpeg",
    ["-v", "error", "-y", "-f", "f32le", "-ar", String(SR), "-ac", "2", "-i", "-", "-c:a", "aac", "-b:a", "128k", "-f", "adts", path],
    { input: Buffer.from(raw.buffer) },
  );
  if (done.status !== 0) throw new Error(String(done.stderr || done.error));
}
