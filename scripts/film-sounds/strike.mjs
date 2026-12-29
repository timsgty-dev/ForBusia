// The things heard in the film after «Сейчас!», the end of chapter 5:
// node scripts/film-sounds/strike.mjs src/assets/quest/film
// The seconds come from the film itself. The song (strike-theme.mp3) plays over it, so every scene says how far under
// the song its things must lie, and the script measures the song and sets the scene to that level by itself.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as T from "../../src/lib/strikeFilm/times.ts";
import { SR, noise, reseed, rise, shaped, swell, tone } from "./kit.mjs";

let r = 77;
const chance = () => ((r = (r * 16807) % 2147483647) / 2147483647);
const between = (a, b) => a + chance() * (b - a);
reseed(5205);

/* ---------- the track ---------- */
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const THEME = fileURLToPath(new URL("../../src/assets/quest/film/strike-theme.mp3", import.meta.url));
/** How loud the film plays the song and the things: src/lib/strikeFilm/sounds.ts. */
const [THEME_VOLUME, THINGS_VOLUME] = [0.6, 0.7];
const LENGTH = Math.round((T.FILM_END + 0.6) * SR);
const heard = spawnSync(FFMPEG, ["-v", "error", "-i", THEME, "-f", "f32le", "-ar", String(SR), "-ac", "2", "-"], { maxBuffer: 1 << 28 });
if (heard.status !== 0) throw new Error(String(heard.stderr || heard.error));
const songRaw = new Float32Array(heard.stdout.buffer.slice(heard.stdout.byteOffset, heard.stdout.byteOffset + heard.stdout.length));
const song = [0, 1].map((side) => Float32Array.from({ length: LENGTH }, (_, i) => (songRaw[i * 2 + side] ?? 0) * THEME_VOLUME));
const master = [new Float32Array(LENGTH), new Float32Array(LENGTH)];

const BLOCK = Math.round(SR * 0.06);
/** Loudness as the ear takes it (less of the deep, more of the bright), a number for every 0.06 s. */
function ear(sides) {
  const out = new Float64Array(Math.ceil(sides[0].length / BLOCK));
  const [a, b] = [1 - Math.exp((-2 * Math.PI * 120) / SR), 1 - Math.exp((-2 * Math.PI * 1500) / SR)];
  for (const x of sides) {
    let low = 0, mid = 0;
    for (let i = 0; i < x.length; i += 1) { low += a * (x[i] - low); const h = x[i] - low; mid += b * (h - mid); const y = h + 0.58 * (h - mid); out[(i / BLOCK) | 0] += (y * y) / BLOCK / 2; }
  }
  return out;
}
const songEar = ear(song);
/** Where the song is nearly silent, the things are measured against this. */
const FLOOR = 10 ** (-46 / 10);

/** A room: eight combs and four all-passes, `long` from 0 (an alley) to 1 (a square at night). */
function room(sides, wet, long) {
  if (!wet) return sides;
  const back = 0.7 + long * 0.23;
  return sides.map((x, side) => {
    let y = new Float32Array(x.length);
    for (const d0 of [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617]) {
      const d = d0 + side * 23; const buf = new Float32Array(d); let k = 0, low = 0;
      for (let i = 0; i < x.length; i += 1) { const v = buf[k]; low = v * 0.72 + low * 0.28; buf[k] = x[i] + low * back; y[i] += v * 0.125; k = k + 1 === d ? 0 : k + 1; }
    }
    for (const d0 of [556, 441, 341, 225]) {
      const d = d0 + side * 23; const buf = new Float32Array(d); const next = new Float32Array(y.length); let k = 0;
      for (let i = 0; i < y.length; i += 1) { const b = buf[k]; next[i] = b - y[i]; buf[k] = y[i] + b * 0.5; k = k + 1 === d ? 0 : k + 1; }
      y = next;
    }
    return x.map((v, i) => v + y[i] * wet);
  });
}

let bus = null;
let busFrom = 0;
/** Puts a sound into the scene; pan −1 left … 1 right, or [from, to] when it flies across. */
const at = (second, sig, gain = 1, pan = 0) => {
  const i0 = Math.round((second - busFrom) * SR); const [p0, p1] = Array.isArray(pan) ? pan : [pan, pan]; const n = sig.length;
  for (let i = 0; i < n; i += 1) {
    const k = i0 + i; if (k < 0 || k >= bus[0].length) continue;
    const p = ((p0 + ((p1 - p0) * i) / n + 1) * Math.PI) / 4;
    bus[0][k] += sig[i] * Math.cos(p) * 1.414 * gain; bus[1][k] += sig[i] * Math.sin(p) * 1.414 * gain;
  }
};
/**
 * One scene with its own room. `under` — by how many dB its strong moments lie under the song at the same moment.
 * `open` — nothing of it may sound before this second; `cut` — a second at which nothing of it may sound any more (it fades over `fade` before it).
 */
function scene(name, from, to, under, draw, { wet = 0.25, long = 0.35, tail = 2, open = null, cut = null, fade = 0.3 } = {}) {
  busFrom = Math.max(0, from - 0.6);
  const n = Math.min(LENGTH, Math.round((to + tail) * SR)) - Math.round(busFrom * SR);
  bus = [new Float32Array(n), new Float32Array(n)];
  draw();
  bus = room(bus, wet, long);
  const i0 = Math.round(busFrom * SR);
  const end = Math.min(LENGTH, cut === null ? i0 + n : Math.round(cut * SR)); const soft = (cut === null ? 0.5 : fade) * SR;
  for (const x of bus) for (let i = 0; i < n; i += 1) { const left = end - i0 - i; if (left < soft) { const p = Math.max(0, left / soft); x[i] *= p * p * (3 - 2 * p); } }
  if (open !== null) for (const x of bus) x.fill(0, 0, Math.round(open * SR) - i0);
  const mine = ear(bus); const top = Math.max(...mine); const ratios = [];
  const b0 = i0 / BLOCK;
  for (let i = 0; i < mine.length; i += 1) {
    if (mine[i] < top / 300) continue;
    let s = 0; for (let k = -4; k <= 4; k += 1) s += songEar[Math.round(b0 + i + k)] ?? 0;
    ratios.push((mine[i] * (THINGS_VOLUME ** 2)) / Math.max(FLOOR, s / 9));
  }
  ratios.sort((a, b) => a - b);
  const gain = Math.sqrt(10 ** (-under / 10) / ratios[Math.floor(ratios.length * 0.92)]);
  let peak = 0;
  for (let side = 0; side < 2; side += 1) for (let i = 0; i < n; i += 1) { const v = bus[side][i] * gain; peak = Math.max(peak, Math.abs(v)); master[side][i0 + i] += v; }
  console.log(`${name.padEnd(12)} ${from.toFixed(1).padStart(6)}–${to.toFixed(1).padEnd(6)} −${under} dB  gain ${gain.toFixed(3)}  peak ${peak.toFixed(2)}`);
}

/* ---------- what sounds are made of ---------- */
const wave = (length, f) => { const n = Math.round(length * SR); return Float32Array.from({ length: n }, (_, i) => f(i / SR, i / n)); };
const add = (...sigs) => { const out = new Float32Array(Math.max(...sigs.map((s) => s.length))); for (const s of sigs) for (let i = 0; i < s.length; i += 1) out[i] += s[i]; return out; };
const times = (sig, k) => sig.map((v) => v * k);
const mix = (a, b, p) => a + (b - a) * p;
/** The arch of a breath or of a passing thing; `peak` — where its top is, 0 … 1. */
const arch = (p, peak = 0.5, sharp = 2) => (p <= 0 || p >= 1 ? 0 : Math.sin((Math.PI / 2) * (p < peak ? p / peak : (1 - p) / (1 - peak))) ** sharp);
/** Air: noise through one moving window. hz(p), level(p, t); q — how narrow it is. */
function air(length, hz, q, level) {
  let a = 0, b = 0;
  return wave(length, (t, p) => {
    const f = Math.min(hz(p, t), 16000); const g = Math.tan((Math.PI * f) / SR); const k = 1 / q; const a1 = 1 / (1 + g * (g + k));
    const x = chance() * 2 - 1; const v1 = a1 * (a + g * (x - b)); const v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b;
    return ((v1 * k * 0.5) / (0.577 * Math.sqrt((Math.PI * f) / q / SR))) * level(p, t);
  });
}
/** Slow chance: a line that wanders between 0 and 1, `rate` turns a second. */
function wander(rate) {
  const dots = Array.from({ length: 512 }, chance);
  return (t) => { const f = t * rate; const i = Math.floor(f); const p = f - i; return mix(dots[i & 511], dots[(i + 1) & 511], p * p * (3 - 2 * p)); };
}
/** A struck thing: every overtone [times, level, seconds of ringing] dies in its own time. */
const struck = (hz, parts, length, att = 0.0008) => wave(length, (t) => { let v = 0; for (const [k, amp, dec] of parts) v += amp * Math.sin(2 * Math.PI * hz * k * t) * Math.exp(-t / dec); return v * Math.min(1, t / att) * Math.min(1, (length - t) / 0.01); });
/** Wood, leather or a rope that gives way little by little: it sticks and slips. */
function creak(length, rate, bodies, level = (p) => arch(p, 0.4, 1)) {
  const out = new Float32Array(Math.round((length + 0.08) * SR));
  for (let t = 0; t < length; ) {
    const p = t / length; const amp = level(p) * between(0.6, 1); const i0 = Math.round(t * SR); const bend = between(0.96, 1.04);
    for (let i = 0; i < 0.05 * SR && i0 + i < out.length; i += 1) { const u = i / SR; let v = 0; for (const [hz, a, dec] of bodies) v += a * Math.sin(2 * Math.PI * hz * bend * u) * Math.exp(-u / dec); out[i0 + i] += v * amp; }
    t += 1 / (rate(p) * between(0.8, 1.25));
  }
  return out;
}
const WOOD = [[410, 1, 0.009], [930, 0.6, 0.006], [1720, 0.35, 0.004]];
const ROPE = [[620, 0.8, 0.006], [1350, 0.7, 0.004], [2500, 0.4, 0.002]];
const LEATHER = [[260, 1, 0.007], [560, 0.7, 0.005], [1150, 0.3, 0.003]];
/** A string of a lute: a burst of noise that runs round. */
function pluck(hz, length, soft = 0.5) {
  const d = Math.round(SR / hz); const buf = Float32Array.from({ length: d }, () => chance() * 2 - 1); let k = 0;
  return wave(length, (t, p) => { const n = k + 1 === d ? 0 : k + 1; const v = buf[k]; buf[k] = (buf[k] * (1 - soft) + buf[n] * soft) * 0.996; k = n; return v * Math.min(1, (1 - p) * 8); });
}

/* ---------- the things ---------- */
const thud = (k = 1) => tone([[50, 1], [76, 0.6], [104, 0.3], [160, 0.16]], 1.1, 0.002, 0.2 * k, 0.75);
const boom = (when, g = 1) => { at(when, thud(1.6), 0.8 * g); at(when, noise(0.7, 40, 500, 0.002, 0.2), 0.7 * g); at(when, noise(0.12, 700, 5000, 0.001, 0.03), 0.4 * g); };
/** Two soft beats; the overtones let a small speaker give them too. */
const heart = (when, g = 1) => { const beat = (hz) => tone([[hz, 1], [hz * 2, 0.45], [hz * 3, 0.22]], 0.4, 0.008, 0.075, 0.7); at(when, beat(58), g); at(when + 0.25, beat(51), 0.65 * g); };
/** Cloth: it does not hiss evenly, it flutters. */
const cloth = (when, long, g = 1, pan = 0, body = 1) => {
  const a = wander(26); const b = wander(9);
  at(when, air(long, (p, t) => (700 + 1500 * b(t)) * body, 0.75, (p, t) => arch(p, 0.35, 1.4) * (0.25 + 1.1 * a(t) ** 2)), 0.8 * g, pan);
};
/** Something passes the ear. */
const whoosh = (when, long, g = 1, pan = 0, top = 2600, low = 380) => {
  at(when - long * 0.6, air(long, (p) => low + (top - low) * arch(p, 0.6, 1.6), 1.3, (p) => arch(p, 0.6, 2.4)), 1.1 * g, pan);
  at(when - long * 0.5, air(long * 0.9, (p) => (low + (top - low) * arch(p, 0.55, 1.6)) * 2.3, 1, (p) => arch(p, 0.55, 3)), 0.3 * g, pan);
};
/** A step in the snow: the heel, then the toe, and it squeaks a little. Eight of each, so that no two run together. */
const steps = [0.8, 1.25].map((small) => Array.from({ length: 8 }, () => {
  const out = new Float32Array(Math.round(0.42 * SR)); const lay = (t, sig, g) => { const i0 = Math.round(t * SR); for (let i = 0; i < sig.length && i0 + i < out.length; i += 1) out[i0 + i] += sig[i] * g; };
  for (let k = 0; k < 26; k += 1) { const t = (k < 14 ? 0 : 0.075 / small) + chance() ** 1.5 * 0.07; const lo = between(700, 2300) * small; lay(t, noise(0.035, lo, lo * 2.6, 0.001, between(0.003, 0.009)), between(0.15, 0.5)); }
  const hz = between(1500, 2100) * small; lay(0.02, air(0.1, (p) => hz * (1 + p * 0.25), 7, (p) => arch(p, 0.5, 2)), 0.32);
  lay(0, tone([[92 * small, 1], [150 * small, 0.5]], 0.16, 0.003, 0.035, 0.7), 0.7);
  return out;
}));
let foot = 0;
const snow = (when, g = 1, pan = 0) => at(when, steps[0][(foot += 1) % 8], g, pan);
const boots = (when, g = 1, pan = 0) => at(when, steps[1][(foot += 3) % 8], g, pan);
/** One breath: `out` of the chest or into it; `size` 1 for him, 1.35 for her. */
const breath = (when, long, out, g = 1, size = 1, pan = 0) => {
  const shape = out ? (p) => arch(p, 0.22, 1.3) : (p) => arch(p, 0.7, 1.5);
  at(when, air(long, (p) => (out ? mix(980, 620, p) : mix(1150, 1700, p)) * size, 2.2, shape), 0.8 * g, pan);
  at(when, air(long, (p) => (out ? mix(2700, 2100, p) : mix(3000, 3700, p)) * size, 2.4, shape), 0.3 * g, pan);
  if (out) at(when, air(long, () => 380 * size, 1.5, shape), 0.25 * g, pan);
};
/** Wind that wanders; level is a curve [[second, level], …] like in the kit. */
const wind = (when, length, hz, curve, g = 1, pan = 0) => {
  const [a, b] = [wander(0.55), wander(0.8)]; const line = (t) => { let k = 0; while (k < curve.length - 2 && curve[k + 1][0] <= t) k += 1; const [t0, l0] = curve[k]; const [t1, l1] = curve[k + 1]; return mix(l0, l1, Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))); };
  at(when, air(length, (p, t) => hz * (0.7 + 0.9 * a(t)), 2.6, (p, t) => line(t) * (0.35 + 0.8 * b(t))), 0.8 * g, pan);
  at(when, air(length, (p, t) => hz * 2.1 * (0.8 + 0.6 * b(t)), 6, (p, t) => line(t) * a(t) ** 2), 0.28 * g, Array.isArray(pan) ? pan : -pan);
};
/** A tiny tone of a snowflake. */
const flake = (when, hz, g = 1, pan = 0) => at(when, struck(hz, [[1, 1, 0.5], [2.003, 0.3, 0.25], [3.01, 0.1, 0.1]], 1.8, 0.012), 0.5 * g, pan);
const glass = (when, g = 1, pan = 0) => at(when, struck(between(1700, 3300), [[1, 1, 0.05], [1.73, 0.7, 0.035], [2.81, 0.5, 0.02]], 0.35), 0.45 * g, pan);
const metal = (when, g = 1, pan = 0, hz = 520) => { at(when, struck(hz, [[1, 0.8, 0.28], [2.32, 0.7, 0.2], [3.87, 0.5, 0.12], [5.9, 0.35, 0.07]], 1.2), 0.5 * g, pan); at(when, noise(0.05, 1500, 8000, 0.0008, 0.01), 0.6 * g, pan); };
/** Brass of the lantern: thin and dry. */
const brass = (when, g = 1, pan = 0) => { const hz = between(1750, 2150); at(when, struck(hz, [[1, 0.7, 0.03], [1.49, 0.6, 0.022], [2.7, 0.4, 0.012]], 0.14), 0.5 * g, pan); };
const wood = (when, g = 1, pan = 0, hz = 210) => { at(when, struck(hz, [[1, 1, 0.045], [2.2, 0.6, 0.03], [4.1, 0.35, 0.014]], 0.3), 0.8 * g, pan); at(when, noise(0.05, 500, 4000, 0.0008, 0.012), 0.6 * g, pan); };
/** Shutters fly open: a latch, two boards, and the hinge. */
const shutters = (when, g = 1, pan = 0) => { at(when - 0.09, creak(0.09, (p) => 60 + 90 * p, WOOD), 0.5 * g, pan); wood(when, g, pan, between(230, 330)); wood(when + between(0.05, 0.09), 0.7 * g, pan, between(260, 380)); };
const drop = (when, hz, g = 1, pan = 0) => { at(when, tone([[hz, 1]], 0.12, 0.002, 0.022, 1.9), g, pan); at(when + 0.045, tone([[hz * 1.5, 1]], 0.1, 0.002, 0.016, 1.5), 0.45 * g, pan); };
const slap = (when, g = 1, pan = 0) => { at(when, noise(0.14, 500, 3600, 0.0015, 0.03), 0.8 * g, pan); at(when, tone([[150, 1], [240, 0.5]], 0.16, 0.002, 0.03, 0.7), 0.6 * g, pan); };
/** Cloth that tears from one moment to another: thread after thread, thicker where `dense` is high. */
const tear = (from, to, g = 1, dense = () => 1, pan = [0, 0]) => {
  for (let t = from; t < to; ) { const p = (t - from) / (to - from); const lo = mix(1700, 800, p) * between(0.7, 1.4); at(t, noise(0.03, lo, lo * between(2.5, 5), 0.0006, between(0.003, 0.008)), g * dense(p) * between(0.4, 1.1), mix(pan[0], pan[1], p) + between(-0.2, 0.2)); t += between(0.004, 0.02) / dense(p); }
};
const thread = (when, g = 1, pan = 0) => { at(when, tone([[between(900, 1900), 1]], 0.06, 0.0005, 0.01, 1.4), 0.6 * g, pan); at(when, noise(0.03, 1800, 8000, 0.0005, 0.005), 0.7 * g, pan); };
/** Voices of a square far away: soft bands with no words. */
const crowd = (from, to, level) => { for (let t = from; t < to; t += 0.06) { const f = between(190, 460); const p = (t - from) / (to - from); at(t, swell(between(0.25, 0.6), f, f * 3), level(p) * between(0.3, 1), between(-0.9, 0.9)); } };
/** The second of every step of hers between two moments. */
const strides = (from, to) => { const out = []; let was = Math.floor(T.strides(from) + 1e-6); for (let t = from; t < to; t += 0.001) { const now = Math.floor(T.strides(t) + 1e-6); if (now > was) out.push({ t, n: now }); was = now; } return out; };

/* ---------- 1. the quiet before the fight ---------- */
scene("snowflake", 0, T.LANDS - 0.2, 5, () => {
  wind(0, T.LANDS + 1.5, 620, [[0, 0], [1.5, 0.5], [5, 0.8], [T.LANDS - 1, 1], [T.LANDS + 1.4, 0]], 0.16, [-0.4, 0.4]);
  // the song begins on A, and the snowflake keeps to it
  [[0.22, 1760, -0.5], [0.52, 2637, 0.45], [0.8, 3520, -0.15]].forEach(([p, hz, pan], i) => flake(mix(T.FLAKE, T.LANDS, p), hz, 0.8 + i * 0.9, pan));
}, { wet: 0.6, long: 0.9 });
scene("it lands", T.LANDS, T.LANDS + 0.3, 9, () => {
  at(T.LANDS, noise(0.2, 250, 1900, 0.012, 0.04), 0.9); at(T.LANDS, tone([[140, 1], [210, 0.4]], 0.25, 0.01, 0.05, 0.8), 0.4);
}, { wet: 0.4, long: 0.6 });
scene("he waits", T.LANDS + 0.6, T.EYES[0], 9, () => {
  breath(T.LANDS + 0.75, 1, false, 0.6); breath(T.LANDS + 1.9, 1.5, true, 0.8); breath(T.LANDS + 3.45, 0.9, false, 0.5);
  heart(T.LANDS + 1.75, 0.9); heart(T.LANDS + 3.3, 1);
});
scene("eyes", T.EYES[0], T.MATCH, 9, () => T.EYES.forEach((when, i) => {
  const pan = [-0.7, 0.65, -0.35, 0.8, -0.85][i];
  if (i % 2) at(when - 0.04, creak(0.3, (p) => 34 + 40 * p, LEATHER), 0.9, pan); else at(when - 0.04, creak(0.26, (p) => 70 - 35 * p, WOOD), 0.8, pan);
  cloth(when, 0.3, 0.25, pan);
}), { wet: 0.5, long: 0.6 });
scene("match", T.MATCH - 0.3, T.WICK - 0.1, 5, () => {
  // the head scrapes over the box, spits, and burns
  at(T.MATCH - 0.24, air(0.26, (p) => 2600 + 2200 * p, 1.4, (p) => p ** 1.4), 0.9, [-0.15, 0.1]);
  at(T.MATCH, noise(0.5, 1300, 9000, 0.03, 0.1), 1.1); at(T.MATCH, air(0.7, (p) => 420 + 500 * arch(p, 0.2), 1, (p) => arch(p, 0.18, 1.5)), 0.7);
  for (let k = 0; k < 16; k += 1) at(T.MATCH + 0.06 + chance() * 0.8, noise(0.02, 2200, 9000, 0.0005, 0.003), between(0.2, 0.7), between(-0.2, 0.2));
  at(T.MATCH + 0.4, air(1.2, () => 900, 0.8, (p) => 0.2 * (1 - p)), 0.5);
}, { wet: 0.2 });
scene("wick", T.WICK - 0.1, T.LIFT - 0.1, 6, () => {
  at(T.WICK - 0.05, air(0.6, (p) => 230 + 420 * arch(p, 0.3), 0.9, (p) => arch(p, 0.25, 1.6)), 1.4);
  for (let k = 0; k < 9; k += 1) at(T.WICK + 0.3 + k * 0.13 + chance() * 0.1, noise(0.02, 1600, 7000, 0.0005, 0.004), between(0.2, 0.55), 0.05);
  // the little door of the lantern
  const door = T.WICK + 0.88; at(door - 0.2, creak(0.17, (p) => 90 + 60 * p, [[1500, 0.7, 0.004], [2700, 0.5, 0.003]]), 0.35, 0.1); brass(door, 1.3, 0.1); at(door + 0.05, struck(1240, [[1, 0.7, 0.05], [2.4, 0.4, 0.03]], 0.3), 0.5, 0.1);
}, { wet: 0.2 });
scene("lift", T.LIFT, T.HOLD, 8, () => {
  cloth(T.LIFT, 0.8, 1); cloth(T.LIFT + 0.7, 0.8, 0.7, 0.1, 0.8);
  at(T.LIFT + 0.12, creak(0.8, (p) => 26 + 50 * p, [[980, 0.6, 0.006], [1900, 0.5, 0.004], [420, 0.5, 0.008]]), 0.6, 0.15);
  [0.45, 0.8, 1.2].forEach((d, i) => brass(T.LIFT + d, 0.6 - i * 0.12, 0.15));
}, { cut: T.HOLD + 0.1, fade: 0.2 });
// everything holds its breath
scene("hold", T.HOLD - 0.05, T.STRIPS[0], 5, () => breath(T.HOLD - 0.05, 0.5, false, 1.1), { cut: T.STRIPS[0] - 0.02, fade: 0.06 });

/* ---------- 2. «Сейчас!» ---------- */
scene("strips", T.STRIPS[0] - 0.3, T.DIVE - 0.3, 3.5, () => {
  T.STRIPS.forEach((when, i) => {
    const side = i % 2 ? 1 : -1;
    whoosh(when, 0.42, 1.2, [side, side * 0.15], 5200, 500); at(when, noise(0.09, 250, 3200, 0.0008, 0.018), 1.3, side * 0.2); at(when, thud(0.45), 0.9);
    at(when - 0.02, struck(2300, [[1, 0.5, 0.06], [1.52, 0.4, 0.04], [2.31, 0.3, 0.03]], 0.4), 0.3, side * 0.4);
  });
  const [lute, sail, shield, lantern, dive] = T.STRIPS;
  // a string of the lute snaps
  at(lute + 0.24, times(pluck(349.2, 0.9, 0.35), 1.1), 1, -0.3); at(lute + 0.27, tone([[1397, 1], [2094, 0.5]], 0.3, 0.001, 0.05, 0.45), 0.6, -0.3); at(lute + 0.24, noise(0.03, 1500, 9000, 0.0005, 0.006), 0.8, -0.3);
  cloth(sail + 0.16, 0.5, 2, [0.5, -0.1], 0.6); slap(sail + 0.34, 1.1, 0.2); cloth(sail + 0.6, 0.5, 1.1, 0.1, 0.6);
  metal(shield + 0.24, 1.7, -0.2, 415); metal(shield + 0.3, 0.7, -0.1, 610);
  // a signal lantern claps its shutter twice, and a short whistle answers
  [0.2, 0.42].forEach((d) => { brass(lantern + d, 1.6, 0.35); wood(lantern + d, 0.45, 0.35, 420); });
  at(lantern + 0.68, wave(0.34, (t, p) => Math.sin(2 * Math.PI * (2093 * t + 300 * t * t)) * arch(p, 0.2, 0.7) * 0.5), 0.8, 0.3);
  at(dive + 0.2, air(1.2, (p) => mix(2600, 420, p), 1.4, (p) => arch(p, 0.7, 1.6)), 1.2, [-0.5, 0.3]);
}, { wet: 0.2, cut: T.DIVE + 0.2 });
scene("dive", T.DIVE, T.LOOKS[0], 5, () => {
  const long = T.LOOKS[0] - T.DIVE;
  at(T.DIVE, air(long, (p) => 260 + 2400 * p ** 2, 1.2, (p) => 0.25 + 0.75 * p ** 1.6), 1.1, [-0.3, 0.2]); at(T.DIVE, rise(long, 1800, 7500), 0.45, 0.2);
  cloth(T.DIVE + 0.1, long - 0.2, 0.9, 0, 0.7);
}, { cut: T.LOOKS[0] + 0.12, fade: 0.12 });
scene("looks", T.LOOKS[0], T.LOOK_UP, 6, () => {
  T.LOOKS.forEach((when, i) => {
    const way = i % 2 ? -1 : 1; const wide = [0.6, 1, 0.75, 1][i];
    whoosh(when + 0.08, 0.36, 1.3, [way * wide, -way * wide], 4200, 450);
    breath(when + 0.34, 0.26, false, 1.5); breath(when + 0.66, 0.42, true, 1.9 + i * 0.1); heart(when + 0.42, 1 + i * 0.2); if (i > 0) heart(when + 1.02, 1 + i * 0.2);
    // and somebody comes nearer
    for (let k = 0; k < 2 + i; k += 1) snow(when + 0.4 + (k * 1) / (2 + i), 0.55 + i * 0.22, [0.5, -0.7, 0.8, -0.5][(i + k) % 4]);
  });
}, { wet: 0.12, long: 0.1, cut: T.LOOK_UP + 0.2 });
scene("darts", T.DARTS[0], T.LOOK_UP, 4, () => {
  T.DARTS.forEach((when, i) => { whoosh(when + 0.03, 0.2, 1, i % 2 ? [0.6, -0.6] : [-0.6, 0.6], 5200, 900); if (i % 2 === 0) heart(when + 0.1, 1.5); });
}, { wet: 0.12, long: 0.1, cut: T.LOOK_UP + 0.3 });
scene("he looks up", T.LOOK_UP, T.TOWER, 8, () => at(T.LOOK_UP - 0.05, air(T.TOWER - T.LOOK_UP + 0.1, (p) => mix(500, 2300, p), 1.6, (p) => arch(p, 0.65, 1.6)), 1), { wet: 0.4, long: 0.7 });
const tick = (when, g, low) => { wood(when, 0.6 * g, 0.1, low ? 300 : 360); at(when, struck(low ? 880 : 1050, [[1, 0.8, 0.05], [2.6, 0.5, 0.03], [4.3, 0.25, 0.012]], 0.3), 0.7 * g, 0.1); };
scene("tower", T.TOWER, T.CITY - 0.3, 9, () => {
  wind(T.TOWER - 0.1, T.CITY - T.TOWER, 430, [[0, 0], [0.8, 1], [T.SPEECH - T.TOWER, 0.7], [T.CITY - T.TOWER - 0.1, 0]], 0.55, [-0.6, 0.6]);
  for (let t = T.TOWER + 0.35, k = 0; t < T.SPEECH - 0.1; t += 0.85, k += 1) tick(t, 1, k % 2);
}, { wet: 0.5, long: 0.7 });
scene("windows", T.CITY, T.DOOM - 0.2, 8, () => T.WINDOWS.forEach((when, i) => {
  const pan = -0.8 + i * 0.4; shutters(when + 0.03, 1, pan); at(when, struck(2400 + i * 160, [[1, 0.6, 0.02], [1.6, 0.4, 0.012]], 0.1), 0.35, pan);
  for (let k = 0; k <= i; k += 1) shutters(when + 0.14 + chance() * 0.25, 0.35, between(-0.9, 0.9));
}), { wet: 0.55, long: 0.6 });
scene("doom", T.DOOM, T.RADIO - 0.4, 6, () => { cloth(T.DOOM + 0.1, 0.9, 1.4, -0.1, 0.7); at(T.DOOM + 0.15, thud(0.7), 0.7); cloth(T.DOOM + 1.2, 1, 0.8, 0.2, 0.7); at(T.DOOM + 1.3, creak(0.5, (p) => 40 + 30 * p, LEATHER), 0.5); });

/* ---------- 3. the friends of the revolt ---------- */
scene("radio", T.RADIO, T.COACH, 6, () => {
  at(T.RADIO, noise(0.5, 700, 5200, 0.002, 0.14), 1.2);
  // the loudspeakers squeal on C, the note of the song
  at(T.RADIO + 0.08, wave(0.75, (t, p) => Math.tanh(1.6 * Math.sin(2 * Math.PI * (2093 * t + 6 * Math.sin(t * 21)))) * arch(p, 0.25, 1.2)), 0.5, -0.4);
  at(T.RADIO + 0.16, wave(0.7, (t, p) => Math.sin(2 * Math.PI * (1046 * t + 9 * Math.sin(t * 13))) * arch(p, 0.3, 1.2)), 0.35, 0.45);
  for (let t = T.RADIO + 0.25; t < T.COACH - 0.1; t += between(0.02, 0.13)) at(t, noise(0.03, 900, 5200, 0.0005, between(0.002, 0.008)), between(0.3, 1), between(-0.8, 0.8));
  at(T.RADIO + 0.3, shaped(T.COACH - T.RADIO - 0.3, 900, 3800, [[0, 0.5], [0.8, 0.3], [T.COACH - T.RADIO - 0.35, 0.25], [T.COACH - T.RADIO - 0.3, 0]]), 0.3);
}, { wet: 0.35, cut: T.WHISTLE });
scene("whistle", T.COACH, T.PAINT - 0.1, 7, () => {
  whoosh(T.COACH + 0.05, 0.35, 0.8, [-0.7, 0.5]); breath(T.COACH + 0.22, 0.3, false, 0.9);
  // a pea dances in it
  for (const [d, long] of [[0, 0.2], [0.27, 0.52]]) {
    at(T.WHISTLE + d, wave(long, (t, p) => { const pea = Math.sin(2 * Math.PI * 34 * t); return (Math.sin(2 * Math.PI * 2794 * t + 2.4 * pea) + 0.35 * Math.sin(2 * Math.PI * 5588 * t + 4 * pea)) * (0.65 + 0.35 * pea) * Math.min(1, t / 0.012, (1 - p) * 9); }), 0.6, 0.15);
    at(T.WHISTLE + d, noise(long, 2200, 8000, 0.01, long), 0.18, 0.15);
  }
}, { wet: 0.3 });
scene("paint", T.PAINT, T.PAPERS, 6, () => {
  const long = T.PAPERS - T.PAINT + 0.2; const a = wander(7);
  at(T.PAINT - 0.1, air(long, (p) => 260 + 620 * arch(p, 0.45), 0.8, (p, t) => arch(p, 0.4, 1) * (0.5 + 0.7 * a(t))), 1.5, [-0.7, 0.6]);
  at(T.PAINT - 0.05, air(long, (p) => 1100 + 900 * arch(p, 0.4), 1.6, (p, t) => arch(p, 0.4, 1.2) * a(t + 3)), 0.6, [-0.7, 0.6]);
  for (let k = 0; k < 22; k += 1) { const p = k / 22; at(T.PAINT + 0.1 + p * 1.3, tone([[between(170, 420), 1]], 0.13, 0.008, 0.03, between(1.7, 2.6)), 0.7, mix(-0.7, 0.7, p) + between(-0.2, 0.2)); }
  slap(T.PAINT + 0.62, 1.4, 0.1); slap(T.PAINT + 0.72, 0.8, 0.4);
}, { wet: 0.15 });
scene("papers", T.PAPERS, T.SETTLE, 7, () => {
  whoosh(T.PAPERS + 0.05, 0.4, 0.9, [-0.5, 0.5], 3500);
  for (let t = T.PAPERS; t < T.SETTLE + 0.1; t += 0.011) { const lo = between(1100, 2600); at(t, noise(0.09, lo, lo * 3, between(0.004, 0.02), between(0.008, 0.03)), between(0.15, 0.6) * (1 - ((t - T.PAPERS) / 1.7) ** 2), between(-1, 1)); }
}, { wet: 0.15, tail: 0.6 });
scene("last sheets", T.SETTLE + 0.05, T.TOUCH - 0.05, 3, () => {
  for (let k = 0; k < 9; k += 1) cloth(T.SETTLE + 0.1 + (k / 9) * 0.6, 0.22, 0.75 * (1 - k / 14), between(-0.8, 0.8), 1.9);
}, { wet: 0.4, long: 0.6, tail: 0.6 });
/** She touches him, and he falls apart: a breath of air, and then a whole post office on the ground. */
scene("he is paper", T.TOUCH - 0.02, T.HATCH - 0.05, 4, () => {
  at(T.TOUCH, noise(0.05, 300, 2600, 0.002, 0.02), 0.7); whoosh(T.TOUCH + 0.14, 0.3, 0.8, [-0.1, 0.1], 3200);
  for (let t = T.TOUCH + 0.05; t < T.HATCH; t += 0.01) { const p = (t - T.TOUCH) / (T.HATCH - T.TOUCH); const lo = between(900, 2600); at(t, noise(0.09, lo, lo * 3, between(0.003, 0.015), between(0.008, 0.03)), between(0.2, 0.75) * arch(p, 0.45, 1), between(-0.4, 0.3)); }
}, { wet: 0.2, tail: 0.5 });
/** Iron goes over stone, and shuts. */
scene("hatch", T.HATCH + 0.1, T.BEHIND, 3, () => {
  const long = T.SHUT - T.HATCH - 0.16; const a = wander(31);
  at(T.HATCH + 0.16, air(long, (p) => 340 + 260 * p, 1.6, (p, t) => Math.min(1, p * 6) * (0.45 + 0.75 * a(t))), 1.7, [0.5, 0]); at(T.HATCH + 0.16, air(long, () => 2100, 2.2, (p, t) => Math.min(1, p * 6) * a(t + 2) * 0.8), 0.7, [0.5, 0]);
  at(T.SHUT, thud(0.9), 0.9); metal(T.SHUT, 1.3, 0, 236); metal(T.SHUT + 0.07, 0.5, 0.1, 251); slap(T.SHUT + 0.08, 0.8, 0.2);
}, { wet: 0.35, long: 0.6 });
/** Behind their backs: a plate on a hat. */
scene("behind", T.BEHIND, T.HUNT - 0.05, 3, () => {
  metal(T.BEHIND + 0.05, 0.6, -0.3, 262); at(T.BEHIND + 0.3, air(0.2, () => 900, 1.4, (p) => arch(p, 0.5, 1)), 0.7, [-0.3, -0.5]); cloth(T.BEHIND + 0.3, 0.3, 1, -0.2);
  metal(T.BEHIND + 0.5, 1.1, -0.5, 236); for (let i = 1; i < 6; i += 1) metal(T.BEHIND + 0.5 + i * 0.075 - i * i * 0.004, 0.45 / i, -0.5, 240 + i * 6);
  breath(T.BEHIND + 0.55, 0.26, false, 1.3, 1.2, 0.3); cloth(T.BEHIND + 0.64, 0.3, 1.2, [-0.2, 0.3]); [0.76, 0.9, 1.03].forEach((d, i) => boots(T.BEHIND + d, 1 - i * 0.15, i * 0.3));
}, { wet: 0.3, long: 0.6 });

/* ---------- 4. the chase, through her eyes ---------- */
/** She runs: steps on the beat, a breath in for two steps and out for two, the lantern in her hand. */
const run = (from, to, { hard, quiet = () => 1, skip = () => false, echo = () => false }) => strides(from, to).forEach(({ t, n }) => {
  const g = quiet(t); const side = n % 2 ? 0.16 : -0.16; if (skip(t)) return;
  snow(t, g * (n % 4 === 0 ? 1.12 : 1) * (hard ? 1.25 : 0.85), side); if (hard) at(t, thud(0.3), 0.5 * g);
  if (echo(t)) [0.12, 0.24, 0.35].forEach((d, i) => { snow(t + d, g * (0.6 - i * 0.17), i % 2 ? 0.6 : -0.6); wood(t + d, 0.18 * g, i % 2 ? 0.6 : -0.6); });
  if (((n % 4) + 4) % 4 === 0) breath(t + 0.03, 0.62, false, g * (hard ? 1.05 : 0.5), 1.35); if (((n % 4) + 4) % 4 === 2) breath(t + 0.05, 0.66, true, g * (hard ? 1.35 : 0.62), 1.35);
  brass(t + 0.07 + chance() * 0.02, g * (hard ? 0.85 : 0.34), 0.45); if (hard || n % 2) brass(t + 0.21 + chance() * 0.03, g * (hard ? 0.55 : 0.2), 0.5);
  if (n % 4 === 1) at(t + 0.1, creak(0.12, () => 90, [[1650, 0.6, 0.004], [2900, 0.4, 0.002]]), g * (hard ? 0.35 : 0.18), 0.45);
});
scene("hunt", T.HUNT + 0.2, T.LOOKS_BACK, 7, () => {
  const quiet = (t) => Math.min(1, 0.35 + (t - T.HUNT) * 0.4) * (t > T.LOOKS_BACK ? Math.max(0, 1 - (t - T.LOOKS_BACK) / 1.1) : 1);
  run(T.HUNT + 0.2, T.HUSH - 0.3, { hard: false, quiet });
  for (let t = T.HUNT + 0.3; t < T.LOOKS_BACK + 0.4; t += between(0.25, 0.28)) boots(t, 0.24 * quiet(t), between(-0.25, 0.1));
  wind(T.HUNT, T.HUSH - T.HUNT - 0.2, 500, [[0, 0], [2, 1], [T.LOOKS_BACK - T.HUNT, 0.8], [T.HUSH - T.HUNT - 0.3, 0]], 0.13);
}, { cut: T.HUSH - 0.06, fade: 0.5, wet: 0.15 });
scene("no crowd", T.LOOKS_BACK, T.HUSH, 7, () => {
  whoosh(T.LOOKS_BACK + 0.05, 0.4, 0.5, [0.5, -0.5], 2200); crowd(T.LOOKS_BACK, T.HUSH - 0.35, (p) => 1.1 * (1 - p) ** 1.5); for (let t = T.LOOKS_BACK; t < T.HUSH - 0.4; t += 0.05) snow(t, 0.16 * (1 - (t - T.LOOKS_BACK) / 1.1), between(-0.9, 0.9));
}, { wet: 0.5, long: 0.6, cut: T.HUSH - 0.02, fade: 0.7 });
// not a sound but one snowflake
scene("snowflake 2", T.HUSH + 0.3, T.CHASE, 0, () => flake(T.HUSH + 0.42, 1760, 1), { wet: 0, cut: T.CHASE, fade: 0.4 });
const [stall, stall2, turn, under, pig, turn2, falls, falls2] = T.BARS;
scene("chase", T.CHASE, T.JUMP, 7, () => {
  run(T.CHASE - 0.02, T.JUMP - 0.12, { hard: true, skip: (t) => t > pig - 0.1 && t < pig + 0.5, echo: (t) => t > under - 0.1 && t < under + 1.05 });
  for (let t = T.CHASE + 0.1; t < T.JUMP; t += between(0.21, 0.25)) boots(t, 0.42, between(-0.5, 0.4));
  wind(T.CHASE, T.JUMP - T.CHASE + 0.3, 780, [[0, 0], [0.15, 1], [T.JUMP - T.CHASE, 1], [T.JUMP - T.CHASE + 0.3, 0]], 0.42, 0.2);
}, { wet: 0.12, long: 0.15, open: T.CHASE });
scene("in the way", T.CHASE, T.JUMP - 0.1, 5, () => {
  boom(T.CHASE, 0.5); whoosh(T.CHASE + 0.26, 0.4, 1, [-0.6, 0.6], 4200);
  [[stall, -0.75], [stall2, 0.75]].forEach(([when, pan]) => {
    // boards, pots, and then leaves and water all over the snow
    whoosh(when, 0.36, 1, [pan * 0.2, pan], 3600); wood(when, 1.7, pan, 170); wood(when + 0.06, 1.2, pan * 0.7, 260); wood(when + 0.15, 0.9, pan, 330); at(when + 0.02, creak(0.16, (p) => 150 - 60 * p, WOOD), 0.8, pan);
    for (let k = 0; k < 9; k += 1) glass(when + 0.05 + k * 0.045 + chance() * 0.03, 0.9 - k * 0.07, pan * between(0.4, 1.2)); cloth(when + 0.15, 0.7, 1, pan * 0.6, 1.8);
  });
  // boots slide
  whoosh(turn + 0.05, 0.4, 0.9, [0.6, -0.8], 3400); at(turn - 0.02, air(0.5, (p) => mix(3300, 1500, p), 1.6, (p, t) => arch(p, 0.3, 1.2) * (0.7 + 0.5 * Math.sin(t * 190))), 1.2, [0.3, -0.5]);
  whoosh(under + 0.02, 0.5, 0.9, 0, 1500, 200); whoosh(under + 1.05, 0.4, 0.7, 0, 2600);
  cloth(pig - 0.12, 0.6, 1.8, 0, 0.8); snow(pig + 0.5, 1.8); at(pig + 0.5, thud(0.6), 1.2); at(pig + 0.18, struck(698.5, [[1, 1, 0.4], [2.01, 0.5, 0.3], [2.98, 0.35, 0.18], [5.2, 0.15, 0.06]], 1.4), 0.7, 0.1);
  whoosh(turn2 + 0.05, 0.4, 1, [-0.6, 0.8], 3400); at(turn2, air(0.35, (p) => mix(2900, 1600, p), 1.6, (p) => arch(p, 0.3, 1.2)), 0.8, [-0.2, 0.5]);
  // barrels are thrown under her feet
  whoosh(falls - 0.02, 0.4, 1, [0.8, 0], 1900); [0, 0.13, 0.29, 0.47, 0.6].forEach((d, i) => { wood(falls + 0.02 + d, 1.9 - i * 0.33, 0.5 - i * 0.25, 120 + i * 14); at(falls + 0.02 + d, thud(0.35), 0.7 - i * 0.1, 0.4 - i * 0.2); });
  at(falls + 0.1, creak(0.6, (p) => 26 + 14 * p, WOOD), 0.6, [0.4, -0.5]);
  // a roof drops its snow right on her, and a mitten wipes it off
  at(falls2 - 0.32, air(0.36, (p) => mix(2400, 700, p), 1.2, (p) => p ** 1.8), 0.9); at(falls2, thud(0.7), 1.4); at(falls2, noise(0.4, 160, 1500, 0.004, 0.075), 1.7); at(falls2 + 0.03, noise(0.5, 1200, 4200, 0.03, 0.12), 0.5);
  [[0.4, -0.5, 0.4], [0.76, 0.5, -0.4]].forEach(([d, p0, p1]) => cloth(falls2 + d, 0.34, 1.7, [p0, p1], 1.3)); for (let k = 0; k < 8; k += 1) at(falls2 + 0.5 + k * 0.09, noise(0.04, 700, 3000, 0.003, 0.01), 0.35, between(-0.6, 0.6));
}, { wet: 0.22, long: 0.3, open: T.CHASE });
scene("leap", T.JUMP, T.WALL - 0.1, 4, () => {
  const land = T.WALL - 0.3; const long = land - T.JUMP;
  snow(T.JUMP - 0.04, 1.6); breath(T.JUMP - 0.1, 0.3, false, 1.5, 1.35); cloth(T.JUMP, 0.8, 1.8, 0, 0.7);
  at(T.JUMP + 0.1, air(long, (p) => 380 + 1300 * p ** 1.5, 1.3, (p) => arch(p, 0.6, 1.2)), 1.1, [-0.4, 0.4]); for (let k = 0; k < 7; k += 1) cloth(T.JUMP + 0.45 + k * 0.17, 0.2, 0.9, k % 2 ? 0.4 : -0.4, 0.8);
}, { wet: 0.2, cut: T.WALL + 0.4 });

/* ---------- 5. the dead end ---------- */
scene("wall", T.WALL - 0.32, T.STEPS[0], 5, () => {
  snow(T.WALL - 0.3, 1.5); at(T.WALL - 0.3, thud(0.5), 0.9); [0.1, 0.2].forEach((d) => snow(T.WALL - 0.3 + d, 0.6)); brass(T.WALL - 0.2, 0.7, 0.4);
  at(T.WALL, tone([[88, 1], [140, 0.6], [210, 0.3]], 0.35, 0.004, 0.06, 0.7), 1.3); cloth(T.WALL - 0.02, 0.3, 1.2); for (let k = 0; k < 7; k += 1) at(T.WALL + 0.15 + k * 0.07 + chance() * 0.05, noise(0.03, 1200, 5000, 0.0008, 0.005), 0.3, between(-0.3, 0.3));
  breath(T.WALL + 0.25, 0.42, true, 1.2, 1.35); breath(T.WALL + 0.76, 0.36, false, 0.8, 1.35); breath(T.WALL + 1.2, 0.5, true, 0.9, 1.35);
}, { wet: 0.35, long: 0.2 });
scene("steps", T.STEPS[0], T.VOICE, 3, () => T.STEPS.forEach((when, i) => {
  for (let k = 0; k < 6; k += 1) snow(when + (k ? chance() * 0.06 : 0), (k ? 0.45 : 1) * (0.75 + i * 0.12), k ? between(-0.9, 0.9) : 0); at(when, thud(0.4), 0.8); at(when + 0.12, creak(0.14, (p) => 60 + 40 * p, LEATHER), 0.35, i % 2 ? 0.5 : -0.5);
}), { wet: 0.4, long: 0.3 });
/** The rope with the washing over the alley. */
const rope = (when, long, g = 1, pan = 0.2) => at(when, creak(long, (p) => 24 + 26 * arch(p, 0.5, 1), ROPE), g, pan);
/** The two in one coat: each pulls to its own side. */
const tug = (when, g, k) => { const way = k % 2 ? 1 : -1; cloth(when, 0.34, g, [0, way * 0.45], 0.8); at(when + 0.06, creak(0.2, (p) => 40 + 60 * p, LEATHER), 0.35 * g, way * 0.3); };
scene("the coat 1", T.VOICE, T.QUARREL, 9, () => {
  cloth(T.VOICE + 0.2, 0.6, 0.6); rope(T.VOICE + 0.9, 0.7, 0.4, -0.3);
  [0.05, 0.55, 1.2, 1.7].forEach((d, i) => tug(T.BREAKS + d, 0.8, i));
  slap(T.SECOND - 0.25, 0.7, 0.2); [0.2, 0.9, 1.5].forEach((d, i) => tug(T.SECOND + d, 0.75, i + 1)); rope(T.SECOND + 1.9, 0.6, 0.4, 0.35);
  // the small boots under the hem
  [0.15, 0.42, 0.65, 0.84, 1.25, 1.5].forEach((d, i) => boots(T.GNOMES + d, 0.55, i % 2 ? 0.2 : -0.2)); tug(T.GNOMES + 1.1, 0.7, 0);
}, { wet: 0.35, long: 0.2 });
scene("the coat 2", T.QUARREL, T.SWELL, 5, () => {
  for (let t = T.QUARREL + 0.1, k = 0; t < T.SWELL - 0.15; t += mix(0.52, 0.34, (t - T.QUARREL) / (T.SWELL - T.QUARREL)), k += 1) { tug(t, 0.7 + k * 0.05, k); if (k % 3 === 1) slap(t + 0.12, 0.8, k % 2 ? 0.35 : -0.35); if (k % 2) boots(t + 0.2, 0.6, k % 4 > 1 ? 0.3 : -0.3); }
  rope(T.QUARREL_2 - 0.5, 0.6, 0.45, -0.35);
}, { wet: 0.35, long: 0.2 });
scene("seams", T.SWELL, T.RIP, 6, () => {
  const long = T.RIP - T.SWELL;
  for (let k = 0; k < 9; k += 1) { const p = k / 9; tug(T.SWELL + p * long, 0.8 + p * 0.5, k); }
  at(T.SWELL, creak(long - 0.05, (p) => 18 + 95 * p ** 2, LEATHER, (p) => 0.25 + 0.75 * p), 0.6, [-0.3, 0.3]); at(T.STRAIN, creak(T.RIP - T.STRAIN - 0.04, (p) => 40 + 140 * p ** 2, ROPE, (p) => 0.2 + p), 0.6, [0.3, -0.2]);
  for (let t = T.SPLIT; t < T.RIP - 0.05; ) { const p = (t - T.SPLIT) / (T.RIP - T.SPLIT); thread(t, 0.7 + p * 0.5, between(-0.4, 0.4)); t += mix(0.62, 0.035, p ** 0.6) * between(0.75, 1.2); }
}, { wet: 0.25, cut: T.RIP + 0.05, fade: 0.08 });

/* ---------- 6. the coat ---------- */
scene("rip", T.RIP, T.HAT - 0.3, 5, () => {
  boom(T.RIP, 1.1); tear(T.RIP, T.RIP + 2.3, 1.1, (p) => (p < 0.12 ? 1.5 : 0.65 + 0.5 * Math.sin(p * 21) ** 2) * (p > 0.9 ? 1.5 : 1), [-0.1, 0.15]);
  at(T.RIP, air(2.3, (p) => mix(1500, 520, p), 1, (p, t) => (0.35 + 0.3 * Math.sin(t * 9) ** 2) * Math.min(1, (1 - p) * 9)), 0.8); cloth(T.RIP + 0.15, 1.2, 1.6, [0, -0.8], 0.6); cloth(T.RIP + 0.3, 1.2, 1.6, [0, 0.8], 0.6); thread(T.RIP + 2.32, 1.6); at(T.RIP + 2.32, thud(0.6), 0.9);
}, { wet: 0.25 });
scene("hat", T.HAT, T.FALL, 9, () => {
  // it turns in the air: a soft beat of the brim, slower and slower
  for (let t = T.HAT + 0.05, k = 0; t < T.FLY - 0.1; t += 0.16 + k * 0.012, k += 1) at(t, air(0.17, (p) => 480 + 700 * arch(p), 1.2, (p) => arch(p, 0.45, 2)), 0.9, k % 2 ? 0.3 : -0.3);
  whoosh(T.FLY + 0.2, 1, 1.7, [-0.4, 0.5], 1900, 260); wind(T.FLY, T.FALL - T.FLY, 640, [[0, 0], [0.5, 1], [2, 0.8], [T.FALL - T.FLY, 0]], 1.1, [0.5, -0.5]);
  for (let k = 0; k < 15; k += 1) shutters(T.FLY + 0.75 + k * 0.12 + chance() * 0.08, 0.7, between(-0.95, 0.95));
}, { wet: 0.5, long: 0.6 });
scene("buttons", T.BUTTONS[0], T.BUTTONS[4] + 1, 5, () => T.BUTTONS.forEach((when, i) => {
  // the song is in F minor here: F, A flat, B flat, C, and F above
  const hz = [1396.9, 1661.2, 1864.7, 2093, 2793.8][i]; const pan = [-0.6, 0.55, 0, -0.45, 0.4][i];
  const ring = (t, g) => { at(t, struck(hz, [[1, 1, 0.42], [2, 0.4, 0.2], [3.01, 0.22, 0.1], [5.4, 0.12, 0.03]], 1.8), 0.8 * g, pan); at(t, noise(0.02, 2500, 9000, 0.0004, 0.004), 0.5 * g, pan); };
  ring(when, 1); [[0.58, 0.4], [1.16, 0.16], [1.45, 0.08]].forEach(([d, g]) => ring(when + d, g));
}), { wet: 0.45, long: 0.6 });
scene("fall", T.FALL, T.REVEAL - 0.05, 7, () => {
  cloth(T.FALL + 0.1, 0.9, 1.3, -0.15, 0.55); cloth(T.FALL + 0.55, 0.95, 1.8, 0.15, 0.5); at(T.FALL + 1.25, thud(0.8), 1.3); at(T.FALL + 1.25, noise(0.3, 200, 2200, 0.008, 0.07), 1);
});
scene("reveal", T.REVEAL, T.FACES[0] - 0.4, 7, () => {
  at(T.REVEAL - 0.03, noise(0.06, 1500, 9000, 0.001, 0.012), 1.2); at(T.REVEAL, air(1.1, (p) => mix(3600, 700, p), 0.9, (p) => arch(p, 0.08, 1.6)), 1.2); at(T.REVEAL, thud(1), 1);
  breath(T.REVEAL + 1.2, 0.5, false, 0.9, 1.2, -0.4); breath(T.REVEAL + 1.32, 0.5, false, 0.8, 1.4, 0.5);
}, { wet: 0.4, long: 0.5 });
scene("faces", T.FACES[0] - 0.2, T.BANDS - 0.1, 6, () => T.FACES.forEach((when, i) => {
  const side = i % 2 ? 1 : -1; whoosh(when, 0.34, 1, [side * 0.9, side * 0.1], 3000, 450); at(when, noise(0.05, 300, 2200, 0.001, 0.014), 0.7, side * 0.2);
  breath(when + 0.13, 0.24, false, 1.3, [1.35, 1.1, 1, 1.25, 1.45][i], side * 0.3);
}));
/** The linen gives up with a crack; then the bands drop on the snow, one on another. */
scene("bands", T.BANDS + 0.05, T.CLOSE - 0.05, 7, () => {
  cloth(T.BANDS + 0.12, 0.25, 0.8, 0.3); at(T.BANDS + 0.38, creak(T.BAND_FALLS[0] - T.BANDS - 0.4, (p) => 50 + 130 * p, ROPE), 0.6, 0.1);
  tear(T.BAND_FALLS[0] - 0.06, T.BAND_FALLS[0] + 0.16, 1.6); thread(T.BAND_FALLS[0], 1.4, 0.1); whoosh(T.BAND_FALLS[0] + 0.1, 0.24, 0.9, [0, 0.7], 3000);
  T.BAND_FALLS.forEach((when, i) => { const from = i ? when : T.BAND_HEAP + 0.02; const pan = [-0.3, 0.3, -0.6, 0.6][i]; cloth(from - 0.06, 0.4, 1.3, [pan, 0], 1.2); at(from + 0.42, noise(0.16, 260, 2400, 0.003, 0.04), 1.2, pan * 0.2); snow(from + 0.43, 0.6, pan * 0.2); });
});
scene("they close", T.CLOSE, T.STILL, 6, () => {
  for (let t = T.CLOSE, k = 0; t < T.STILL - 0.2; t += between(0.045, 0.075), k += 1) { const p = (t - T.CLOSE) / (T.STILL - T.CLOSE); (k % 3 ? snow : boots)(t, (0.35 + 0.85 * p) * between(0.6, 1), between(-1, 1) * (1 - p * 0.5)); }
  [0.12, 0.06].forEach((d) => { snow(T.STILL - d, 1.2, d > 0.1 ? -0.3 : 0.3); });
}, { wet: 0.25, cut: T.STILL + 0.45, fade: 0.35 });

/* ---------- 7. the towel ---------- */
scene("still", T.STILL + 0.6, T.TOWEL - 0.1, -2, () => {
  drop(T.STILL + 1.05, 784, 1.1, -0.35); rope(T.HELLO + 0.55, 0.9, 0.55, 0.3); rope(T.HELLO + 2.1, 0.6, 0.3, 0.35);
  at(T.PEG, noise(0.2, 250, 1900, 0.01, 0.05), 0.7, 0.15); at(T.PEG, tone([[105, 1], [170, 0.5]], 0.2, 0.006, 0.04, 0.7), 0.5, 0.15); at(T.PEG + 0.05, noise(0.3, 1500, 5000, 0.02, 0.07), 0.16, 0.15);
  // the peg: every time slower
  [[0.5, 0.22, 44], [0.98, 0.32, 27], [1.52, 0.5, 15]].forEach(([d, long, rate], i) => at(T.PEG + d, creak(long, (p) => rate * (1 - p * 0.45), [[760, 0.9, 0.008], [1580, 0.6, 0.005], [2900, 0.25, 0.002]], (p) => Math.min(1, p * 8, (1 - p) * 5)), 0.6 + i * 0.12, 0.2));
}, { wet: 0.5, long: 0.6, cut: T.TOWEL });
scene("towel", T.TOWEL, T.TOWEL + 1.7, 5, () => {
  wood(T.TOWEL, 1.5, 0.2, 640); at(T.TOWEL, struck(1900, [[1, 0.7, 0.02], [1.7, 0.4, 0.012]], 0.1), 0.9, 0.2);
  cloth(T.TOWEL + 0.06, 0.42, 1.6, 0, 1.1); slap(T.TOWEL + 0.42, 0.7); cloth(T.TOWEL + 0.6, 0.35, 0.7, 0, 1.1);
  // and the peg, all by itself
  [[0.86, 1.1], [1.05, 0.6], [1.16, 0.35], [1.23, 0.2]].forEach(([d, g]) => { at(T.TOWEL + d, struck(1150, [[1, 1, 0.022], [2.3, 0.5, 0.012]], 0.12), g, 0.3); });
}, { wet: 0.3 });
scene("on the rope", T.TOWEL + 2.4, T.STAMP - 0.3, 8, () => { rope(T.TOWEL + 2.6, 0.8, 0.8, 0.3); cloth(T.TOWEL + 3.2, 0.6, 0.6, 0, 0.9); rope(T.TOWEL + 4.3, 0.7, 0.7, -0.2); cloth(T.TOWEL + 4.7, 0.6, 0.6, 0, 0.9); });
scene("stamp", T.STAMP, T.LEAVE - 0.2, 6, () => {
  slap(T.STAMP, 1.9); at(T.STAMP, thud(0.5), 0.9); at(T.STAMP + 0.03, air(0.22, (p) => mix(1900, 700, p), 1.5, (p) => arch(p, 0.2, 1.4)), 1);
  drop(T.STAMP + 0.72, 622, 1.1, 0.12); drop(T.STAMP + 1.24, 523, 1, -0.08);
});

/* ---------- 8. home ---------- */
scene("they leave", T.LEAVE, T.HAT_COMES, 5, () => [[0.47, 0, 1], [0.41, 0.17, 0.8]].forEach(([gap, late, g], who) => {
  for (let t = T.LEAVE + late, k = 0; t < T.HAT_COMES + 0.2; t += gap * between(0.97, 1.03), k += 1) { const p = (t - T.LEAVE) / (T.HAT_COMES - T.LEAVE); boots(t, g * (1 - 0.72 * Math.min(1, p)), mix(-0.15, 0.55, p) + (k % 2 ? 0.06 : -0.06) + who * 0.12); }
}), { wet: 0.35, long: 0.45 });
scene("hat comes", T.HAT_COMES, T.BELL - 0.1, 3, () => {
  const long = T.HAT_LANDS - T.HAT_COMES; for (let k = 0; k < 6; k += 1) { const p = k / 6; at(T.HAT_COMES + 0.1 + p * long, air(0.5, (q) => 420 + 520 * arch(q), 1.6, (q) => arch(q, 0.5, 2)), 0.3 + p * 0.3, k % 2 ? [0.5, -0.4] : [-0.5, 0.4]); }
  // felt in woollen mittens
  at(T.HAT_LANDS, noise(0.22, 200, 1700, 0.01, 0.05), 1); at(T.HAT_LANDS, tone([[120, 1], [190, 0.4]], 0.22, 0.006, 0.045, 0.75), 0.8); cloth(T.HAT_LANDS + 0.12, 0.4, 0.5, 0, 0.8);
}, { wet: 0.35, long: 0.5 });
scene("bell", T.BELL, T.FILM_END, -6, () => {
  // the song ends in F major, so the big bell has an A in it
  at(T.BELL, struck(174.6, [[1, 0.7, 1.6], [2, 1, 1.2], [2.52, 0.5, 0.75], [2.997, 0.45, 0.65], [4, 0.5, 0.5], [5.99, 0.2, 0.25], [8.1, 0.12, 0.1]], 3.6, 0.003), 1); at(T.BELL, noise(0.05, 400, 2600, 0.001, 0.014), 0.35);
}, { wet: 0.6, long: 1, cut: T.FILM_END - 0.1, fade: 1.4 });
scene("last wind", T.HAT_LANDS, T.FILM_END, 6, () => wind(T.HAT_LANDS, T.FILM_END - T.HAT_LANDS, 420, [[0, 0], [1.4, 0.8], [2.6, 1], [T.FILM_END - T.HAT_LANDS - 0.15, 0]], 0.5, [-0.4, 0.3]), { cut: T.FILM_END - 0.05, fade: 0.8 });

/* ---------- together with the song nothing may clip ---------- */
const CEILING = 0.93;
const need = new Float32Array(LENGTH).fill(1);
for (const side of [0, 1]) for (let i = 0; i < LENGTH; i += 1) {
  const v = Math.abs(master[side][i] * THINGS_VOLUME); if (v < 1e-5) continue;
  const same = song[side][i] * master[side][i] > 0 ? Math.abs(song[side][i]) : 0;
  need[i] = Math.min(need[i], Math.max(0.05, CEILING - same) / v, CEILING / (v / THINGS_VOLUME));
}
// the gain goes down 4 ms before a peak and comes back in 50 ms
const back = Math.exp(-1 / (0.05 * SR)); const ahead = Math.exp(-1 / (0.004 * SR)); let g = 1; let least = 1;
for (let i = 0; i < LENGTH; i += 1) { g = Math.min(need[i], 1 - (1 - g) * back); need[i] = g; }
g = 1;
for (let i = LENGTH - 1; i >= 0; i -= 1) { g = Math.min(need[i], 1 - (1 - g) * ahead); need[i] = g; least = Math.min(least, g); }

// an AAC decoder starts 1024 samples late, so the track is that much ahead
const LATE = 1024;
const raw = new Float32Array(LENGTH * 2);
for (let i = 0; i + LATE < LENGTH; i += 1) for (const side of [0, 1]) raw[i * 2 + side] = master[side][i + LATE] * need[i + LATE];
const path = `${process.argv[2] ?? "src/assets/quest/film"}/strike-things.aac`;
const done = spawnSync(FFMPEG, ["-v", "error", "-y", "-f", "f32le", "-ar", String(SR), "-ac", "2", "-i", "-", "-c:a", "aac", "-b:a", "128k", "-f", "adts", path], { input: Buffer.from(raw.buffer) });
if (done.status !== 0) throw new Error(String(done.stderr || done.error));
console.log(`limiter at most ${(20 * Math.log10(least)).toFixed(1)} dB; ${path}`);
