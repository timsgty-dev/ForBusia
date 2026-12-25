// The things heard in the second part of the last film of the Bureau:
// node scripts/film-sounds/bureau-final-2.mjs src/assets/quest/film
// The seconds come from the film itself; the song (bureau-final-theme.mp3) plays over it.
import * as T from "../../src/lib/bureauFinal/times.ts";
import { SR, noise, put, reseed, rise, save, shaped, swell, tone, track } from "./kit.mjs";

let r = 41;
const chance = () => ((r = (r * 16807) % 2147483647) / 2147483647);
const between = (a, b) => a + chance() * (b - a);
reseed(3108);

let tr;
let zero = 0;
const at = (second, sig, gain = 1, pan = 0) => put(tr, second - zero, sig, gain, pan);

const thud = (k = 1) => tone([[52, 1], [78, 0.6], [104, 0.3]], 1.1, 0.002, 0.26 * k, 0.8);
const knock = (f = 190) => tone([[f, 1], [f * 2.2, 0.5]], 0.2, 0.001, 0.04, 0.7);
const clink = (f = 3150) => tone([[f, 1], [f * 1.5, 0.5], [f * 1.97, 0.25]], 0.6, 0.001, 0.16);
const ding = () => tone([[1318, 1], [2637, 0.45], [3951, 0.16], [5290, 0.07]], 2.6, 0.002, 0.8);
const paper = () => noise(0.16, 1500, 8000, 0.001, 0.05);
const crunch = () => noise(0.14, 600, 4200, 0.005, 0.06);
const click = () => noise(0.03, 1800, 7000, 0.001, 0.008);
const bell = (f) => tone([[f, 1], [f * 2.01, 0.6], [f * 2.76, 0.4], [f * 5.4, 0.15]], 2.4, 0.002, 0.8);
const creak = (length, f) => {
  const n = Math.round(SR * length);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i += 1) {
    const p = i / n;
    phase = (phase + (f * (1 + 0.5 * p + 0.2 * Math.sin(p * 21))) / SR) % 1;
    out[i] = (phase < 0.1 ? 1 : -0.1) * Math.sin(Math.PI * p);
  }
  return out;
};
/** A cat is glad. */
const purr = (seconds) => shaped(seconds, 60, 420, [[0, 0], [0.4, 1], [seconds - 0.4, 1], [seconds, 0]]).map((v, i) => v * (0.35 + 0.65 * Math.max(0, Math.sin((i / SR) * 2 * Math.PI * 25))) * (0.7 + 0.3 * Math.sin((i / SR) * 4.2)));
const boom = (when, gain = 1) => { at(when, thud(1.6), gain); at(when, noise(0.9, 40, 420, 0.002, 0.25), 0.7 * gain); at(when, noise(0.12, 900, 6000, 0.001, 0.03), 0.4 * gain); };
const steps = (from, to, sound, gain) => { for (let s = 0.698 + Math.ceil((from - 0.698) / T.BEAT) * T.BEAT; s < to; s += T.BEAT) for (let i = 0; i < 4; i += 1) at(s + chance() * 0.03, sound(), gain * between(0.5, 1), between(-0.7, 0.7)); };


/* ---------- the big movements ---------- */
zero = T.PART2;
tr = track(T.FILM_END - zero + 2);
for (let i = 0; i < 4; i += 1) {
  const [from, fly, lock] = [T.STROKES[i], T.FLIGHTS[i], T.LOCKS[i]];
  for (let s = from + 0.3; s < fly; s += between(0.09, 0.17)) at(s, noise(between(0.06, 0.14), 2500, 9000, 0.02, 0.05), 0.12, between(-0.3, 0.3));
  for (let j = 0; j < 7; j += 1) at(from + 0.4 + j * 0.16, tone([[1568 * 2 ** ([0, 2, 4, 7, 9, 12, 14][j] / 12), 1]], 0.4, 0.004, 0.12), 0.04, between(-0.6, 0.6));
  at(fly - 0.05, swell(0.5, 400, 5000), 0.5, i % 2 ? 0.5 : -0.5);
  at(lock - 0.6, rise(0.58, 900, 6000), 0.24);
  at(lock, noise(0.1, 300, 4000, 0.001, 0.03), 0.9); at(lock, tone([[420, 1], [980, 0.6], [1610, 0.4]], 0.5, 0.001, 0.1), 0.5); at(lock, thud(0.8), 0.7);
  at(lock + 0.46, clink(900), 0.6); at(lock + 0.47, knock(130), 0.8);
  at(lock + 0.1, swell(1.1, 300, 3500), 0.3);
}
for (let j = 0; j < 8; j += 1) at(T.LOCKS[0] + 0.25 + j * 0.09, click(), 0.6, j % 2 ? 0.5 : -0.5);
for (let s = 0; s < 2.4; s += 0.09) at(T.LOCKS[0] + 0.3 + s, click(), 0.16);
for (let j = 0; j < 7; j += 1) at(T.LOCKS[1] + 0.6 + j * 0.36, tone([[180, 1], [361, 0.4]], 0.36, 0.05, 0.2, j % 2 ? 1.6 : 0.6), 0.2, j % 2 ? 0.4 : -0.4);
for (let j = 0; j < 24; j += 1) at(T.LOCKS[2] + 0.3 + j * 0.09, noise(0.07, 700, 4000, 0.02, 0.03), 0.24, between(-0.8, 0.8));
for (let j = 0; j < 4; j += 1) at(T.LOCKS[2] + 0.2 + j * 0.75, bell(523), 0.16);
for (let j = 0; j < 26; j += 1) { at(T.LOCKS[3] + 0.2 + j * 0.085, tone([[260, 1]], 0.12, 0.002, 0.04, 1.9), 0.24, between(-0.4, 0.6)); at(T.LOCKS[3] + 1.8 + j * 0.06, knock(150), 0.1, between(-0.8, 0.8)); }
T.PANELS.forEach((when, i) => { at(when, thud(0.7), 0.8, i % 2 ? 0.6 : -0.6); at(when, noise(0.08, 900, 7000, 0.001, 0.02), 0.4, i % 2 ? 0.6 : -0.6); });
at(T.BLANK, shaped(2.4, 60, 240, [[0, 0.5], [2.4, 0]]), 0.5);
T.SEARCH.forEach((when) => at(when - 0.05, swell(0.4, 300, 3000), 0.4));
at(T.SEARCH[0] + 0.1, swell(0.5, 900, 4500), 0.3); at(T.SEARCH[0] + 1.05, tone([[620, 1], [1240, 0.5]], 0.5, 0.06, 0.2, 0.75), 0.14);
at(T.SEARCH[1] + 0.6, creak(0.4, 90), 0.5);
for (let j = 0; j < 16; j += 1) at(T.SEARCH[1] + 1.55 + j * 0.055, knock(between(100, 170)), 0.45, between(-0.6, 0.6));
at(T.SEARCH[1] + 1.94, knock(300), 0.5, -0.6);
at(T.SEARCH[2] + 0.75, noise(0.5, 1200, 6000, 0.05, 0.2), 0.45); for (let j = 0; j < 7; j += 1) at(T.SEARCH[2] + 0.76 + j * 0.05, clink(2400 + j * 90), 0.08);
at(T.SEARCH[2] + 1.5, tone([[70, 1], [74, 1]], 1.6, 0.8, 0.8), 0.2);
T.CUTS.forEach((when, i) => { at(when, thud(0.6 + i * 0.08), 0.5 + i * 0.05); at(when - 0.12, swell(0.16, 700, 5000), 0.2 + i * 0.03); });
at(T.RESUME, swell(0.22, 300, 5000), 0.8);
boom(T.STAMP, 1.9);
at(T.STAMP, noise(2.2, 60, 900, 0.004, 0.6), 0.6);
at(T.JAR, clink(1900), 0.6); at(T.JAR, knock(), 0.6);
for (let s = T.JAR + 0.3, gap = 0.16; s < T.POP; s += gap, gap *= 0.9) at(s, clink(between(1700, 2300)), 0.18 + 0.2 * ((s - T.JAR) / 1.5), between(-0.3, 0.3));
at(T.BRIDGE, swell(2, 200, 2600), 0.4, -0.3);
at(T.TRAM + 0.1, shaped(2.7, 70, 700, [[0, 0], [1.1, 0.8], [2.7, 0]]), 0.6);
for (const d of [0.5, 0.72, 1.3, 1.52]) at(T.TRAM + d, bell(1244), 0.24, d < 1 ? -0.5 : 0.5);
for (let s = T.half(226); s < T.MARKET; s += T.BEAT) { at(s, bell(294), 0.5, -0.5); at(s + T.BEAT / 2, bell(370), 0.42, 0.5); }
const cheer = (from, to, gain) => at(from, shaped(to - from, 400, 2600, [[0, 0], [0.4, 1], [to - from - 0.5, 0.8], [to - from, 0]]).map((v, i) => v * (0.7 + 0.3 * Math.sin((i / SR) * 41) * Math.sin((i / SR) * 7.3))), gain);
cheer(T.MARKET, T.AWAY + 1, 0.34);
at(T.AWAY + 1, shaped(T.SHUT - T.AWAY - 1, 300, 1800, [[0, 0.24], [3, 0.12], [T.SHUT - T.AWAY - 1, 0.02]]), 0.6);
for (let n = 0; n < 11; n += 1) { const when = T.half(234 + n * 2); const pan = Math.sin(n * 2.4) * 0.7; at(when, noise(0.6, 50, 700, 0.002, 0.16), 0.36, pan); for (let i = 0; i < 14; i += 1) at(when + 0.12 + chance() * 0.9, click(), 0.12 * chance(), pan); }
at(T.FORM + 1.2, paper(), 0.5);
at(T.FACES[3] + 0.1, tone([[1047, 1], [1319, 0.7], [1568, 0.7]], 0.9, 0.004, 0.3), 0.12);
steps(T.AWAY, T.SHUT - 1, crunch, 0.4);
at(T.SHUT - 1.7, creak(1.65, 52), 0.35); boom(T.SHUT, 0.9);
at(T.SHUT, shaped(T.PRESS - T.SHUT, 70, 260, [[0, 0.1], [2, 0.2], [T.PRESS - T.SHUT, 0.3]]), 0.6);
for (let s = 0; s < 1.5; s += 0.62) at(T.SHUT + 0.4 + s, creak(0.3, 120), 0.07, 0.3);
at(T.STEP - 0.05, noise(0.9, 900, 5000, 0.06, 0.3), 0.4, -0.3); at(T.STEP, thud(0.7), 0.7, -0.3); at(T.STEP + 0.55, thud(0.5), 0.6, -0.2);
for (const s of [0.1, 0.55, 1, 1.3]) at(T.CAGE + s, knock(110), 0.7, -0.1);
for (let i = 0; i < 12; i += 1) at(T.BUTTONS - 0.5 + i * 0.036, noise(0.05, 1500, 7500, 0.001, 0.012), 0.24, i % 2 ? 0.4 : -0.4);
at(T.BUTTONS - 0.03, knock(90), 0.8);
for (let i = 0; i < 5; i += 1) { at(T.BUTTONS + i * 0.13, click(), 0.9); at(T.BUTTONS + i * 0.13, tone([[440 - i * 50, 1]], 0.14, 0.002, 0.04, 0.6), 0.3); }
at(T.SIXTH, noise(0.4, 600, 4000, 0.04, 0.12), 0.5, 0.3); at(T.SIXTH + 0.42, tone([[98, 1], [147, 0.5]], 1.2, 0.2, 0.6), 0.3);
at(T.PRESS, click(), 1.6); at(T.PRESS, knock(70), 1.4);

/* ---------- voices of the things ---------- */
const wood = (f = 130) => tone([[f, 1], [f * 1.7, 0.6], [f * 2.9, 0.25]], 0.28, 0.001, 0.05, 0.75);
const metal = (f, long = 0.9) => tone([[f, 1], [f * 1.52, 0.6], [f * 2.31, 0.5], [f * 3.7, 0.3], [f * 5.2, 0.16]], long, 0.001, long * 0.24);
const whoosh = (seconds = 0.3) => swell(seconds, 300, 4200);
const mix = (a, b, k) => a + (b - a) * k;
/** A pigeon talks to itself. */
const coo = (f = 330) => tone([[f, 1], [f * 2, 0.24]], 0.42, 0.08, 0.2, 0.86).map((v, i) => v * (0.6 + 0.4 * Math.sin((i / SR) * 2 * Math.PI * 24)));
const wings = (when, count, gain, pan = 0) => { for (let i = 0; i < count; i += 1) at(when + i * 0.062, noise(0.05, 500, 3600, 0.012, 0.02), gain * (1 - i / count / 1.5), pan + (i / count) * 0.5); };
/** A little man shouts for joy. */
const hey = (f = 520) => { const n = Math.round(SR * 0.34); const v = new Float32Array(n); let phase = 0; for (let i = 0; i < n; i += 1) { const p = i / n; phase += (2 * Math.PI * f * (1 + 0.5 * Math.sin(Math.PI * p))) / SR; for (let h = 1; h < 7; h += 1) v[i] += Math.sin(phase * h) / h ** (h * f > 900 && h * f < 2600 ? 0.7 : 1.5); v[i] *= Math.sin(Math.PI * p) ** 0.7 * 0.5; } return v; };
const gull = () => tone([[1250, 1], [2500, 0.6], [3750, 0.3]], 0.34, 0.05, 0.16, 0.7);
const splash = () => noise(0.5, 500, 5000, 0.02, 0.16);
const beats = (from, to, step = T.BEAT) => { const list = []; for (let s = 0.698 + Math.ceil((from - 0.698) / step - 0.001) * step; s < to - 0.01; s += step) list.push(s); return list; };

/* ---------- the signature and the four houses ---------- */
T.STROKES.forEach((from, i) => {
  // the pen really scratches the paper
  for (let s = from + (i ? 0.08 : 0.35); s < T.FLIGHTS[i] - 0.1; s += between(0.1, 0.19)) at(s, noise(between(0.07, 0.15), 1800, 7000, 0.015, 0.06), 0.42, between(-0.25, 0.25));
  const long = T.LOCKS[i] - T.FLIGHTS[i];
  at(T.FLIGHTS[i], whoosh(Math.min(1.2, long)), 0.9, i % 2 ? 0.4 : -0.4);
  // the lock is shaken before it breaks, the chain falls in links
  for (let s = 0.46; s > 0.03; s -= 0.07) at(T.LOCKS[i] - s, metal(between(900, 1300), 0.16), 0.32, between(-0.3, 0.3));
  at(T.LOCKS[i], metal(520, 1.2), 1); at(T.LOCKS[i] + 0.46, metal(700, 0.7), 0.9, 0.2);
  for (let j = 0; j < 5; j += 1) at(T.LOCKS[i] + 0.52 + j * 0.07, clink(between(1300, 2100)), 0.4 - j * 0.06, 0.25);
});
// sleep: springs of the beds, pillows, glad voices
beats(T.LOCKS[0] + 0.5, T.STROKES[1]).forEach((s, n) => { at(s, tone([[210, 1], [430, 0.5]], 0.3, 0.004, 0.12, 1.7), 0.4, n % 2 ? 0.5 : -0.5); at(s + 0.37, thud(0.4), 0.7, n % 2 ? 0.5 : -0.5); at(s + 0.2, hey(480 + n * 60), 0.2, n % 2 ? 0.6 : -0.6); });
for (let j = 0; j < 9; j += 1) at(T.LOCKS[0] + 0.65 + j * 0.2, noise(0.16, 200, 1500, 0.01, 0.06), 0.6, j % 2 ? 0.6 : -0.6);
at(T.LOCKS[0] + 1, bell(660), 0.4);
// lines: the lamps spring up, the sledge
[0.4, 0.4, 0.58, 0.58].forEach((d, j) => at(T.LOCKS[1] + d, tone([[150 + j * 40, 1], [320 + j * 80, 0.5]], 0.5, 0.004, 0.2, 1.9), 0.5, j % 2 ? 0.5 : -0.5));
at(T.LOCKS[1] + 0.7, shaped(1.75, 900, 5200, [[0, 0], [0.8, 0.3], [1.6, 1], [1.75, 0]]), 0.55); at(T.LOCKS[1] + 1.55, hey(600), 0.45, 0.2);
for (const d of [0.9, 1.2, 1.5, 1.8, 2.1]) at(T.LOCKS[1] + d, clink(2800), 0.36, 0.3);
// quiet: wings, a big bell, somebody sings
wings(T.LOCKS[2] + 0.4, 26, 0.55, -0.4); wings(T.LOCKS[2] + 0.75, 22, 0.45, 0.2);
for (const d of [0.25, 1, 1.75]) at(T.LOCKS[2] + d, bell(392), 0.55);
[0, 4, 7, 12, 7, 4].forEach((n, j) => at(T.LOCKS[2] + 0.75 + j * 0.25, hey(392 * 2 ** (n / 12)), 0.24, j % 2 ? 0.5 : -0.5));
// food: the chimney spits, the doughnuts bounce, somebody has caught one
for (let j = 0; j < 14; j += 1) at(T.LOCKS[3] + 0.2 + j * 0.17, tone([[240, 1], [480, 0.3]], 0.14, 0.002, 0.045, 2.1), 0.55, 0.35);
for (let j = 0; j < 12; j += 1) at(T.LOCKS[3] + 1.5 + j * 0.09, tone([[170 + (j * 53) % 120, 1]], 0.16, 0.003, 0.06, 1.4), 0.4, between(-0.8, 0.8));
at(T.LOCKS[3] + 1.4, hey(560), 0.4, -0.5); at(T.LOCKS[3] + 1.75, hey(660), 0.4, 0.5);

/* ---------- nobody signs ---------- */
at(T.BLANK + 0.5, paper(), 1); beats(T.BLANK + 0.6, T.SEARCH[0], T.BEAT / 2).forEach((s, n) => at(s, wood(n % 2 ? 820 : 960), 0.7, 0.4));
at(T.SEARCH[0] + 0.08, noise(0.55, 400, 3200, 0.1, 0.24), 0.9); at(T.SEARCH[0] + 1.05, tone([[560, 1], [1120, 0.7], [1680, 0.5], [2240, 0.24]], 0.55, 0.08, 0.26, 0.82), 0.5);
at(T.SEARCH[1] + 0.55, creak(0.5, 74), 1); at(T.SEARCH[1] + 1, wood(110), 1);
for (let j = 0; j < 16; j += 1) at(T.SEARCH[1] + 1.5 + j * 0.055, wood(between(130, 250)), 0.8, between(-0.7, 0.7));
at(T.SEARCH[1] + 1.95, wood(330), 1.1, -0.6);
at(T.SEARCH[2] + 0.75, noise(0.45, 700, 5200, 0.04, 0.2), 1); for (let j = 0; j < 9; j += 1) at(T.SEARCH[2] + 0.76 + j * 0.045, metal(1500 + j * 70, 0.14), 0.3, j % 2 ? 0.6 : -0.6);
// it breathes, the wall
at(T.SEARCH[2] + 1.7, shaped(1.5, 200, 1100, [[0, 0], [0.6, 0.7], [0.85, 0.05], [1.1, 0.5], [1.5, 0]]), 0.6);
T.CUTS.forEach((when, i) => { at(when, wood(84 + i * 6), 1); at(when, metal(300 + i * 40, 0.4), 0.24); });
at(T.CUTS[4] + 0.3, tone([[340, 1], [180, 0.7]], 0.2, 0.02, 0.08, 0.6), 0.8);
at(T.CUTS[7], whoosh(0.4), 0.8);

/* ---------- the stamp, the jar, the colour ---------- */
// the jar is torn from inside: it boils, the glass sings higher and higher, the strings snap, the cork creeps
at(T.JAR + 0.2, shaped(T.POP - T.JAR - 0.2, 150, 900, [[0, 0], [T.POP - T.JAR - 0.25, 1.1], [T.POP - T.JAR - 0.2, 0]]), 0.9);
at(T.JAR + 0.5, tone([[620, 1], [1243, 0.5], [1870, 0.2]], T.POP - T.JAR - 0.5, 0.7, 3, 1.9), 0.14);
for (let j = 0; j < 30; j += 1) at(T.JAR + 0.3 + (j / 30) ** 0.7 * 1.1, tone([[between(260, 640), 1]], 0.08, 0.004, 0.03, 1.9), 0.55, between(-0.4, 0.4));
T.STRINGS.forEach((s, i) => { at(s, tone([[330 + i * 110, 1], [670 + i * 210, 0.6]], 0.4, 0.001, 0.12, 0.6), 1, i ? 0.4 : -0.4); at(s, noise(0.07, 1200, 8000, 0.001, 0.02), 1.2); at(s + 0.03, creak(0.2, 150 + i * 40), 0.8); at(s + 0.05, clink(3300 + i * 500), 0.6); for (let j = 0; j < 5; j += 1) at(s + 0.06 + j * 0.026, clink(between(3600, 6000)), 0.22, between(-0.3, 0.3)); at(s + 0.04, shaped(T.POP - s - 0.04, 3500, 10000, [[0, 0.5], [T.POP - s - 0.05, 1], [T.POP - s - 0.04, 0]]), 0.3); });
// the shot, the fountain, the blots on the wall, folders fall
at(T.POP, tone([[210, 1], [430, 0.7], [860, 0.3]], 0.22, 0.001, 0.05, 2.6), 2.2); boom(T.POP, 1.2); at(T.POP + 0.02, noise(0.5, 900, 9000, 0.001, 0.12), 1);
at(T.POP + 0.08, whoosh(0.36), 1.3, 0.6);
at(T.POP, shaped(T.OUT - T.POP + 0.4, 250, 2600, [[0, 0.3], [0.2, 1], [1, 0.8], [T.OUT - T.POP + 0.4, 0]]).map((v, i) => v * (0.75 + 0.25 * Math.sin((i / SR) * 2 * Math.PI * 13))), 0.9);
const splat = (s, gain, pan) => { at(s, noise(0.2, 250, 2600, 0.002, 0.05), gain, pan); at(s, tone([[between(150, 260), 1]], 0.14, 0.002, 0.04, 0.5), gain, pan); at(s + 0.07, tone([[between(500, 900), 1]], 0.07, 0.003, 0.03, 1.7), gain * 0.4, pan); };
for (let j = 0; j < 10; j += 1) splat(T.POP + 0.16 + j * 0.075, 0.9, j % 2 ? 0.6 : -0.6);
for (let j = 0; j < 6; j += 1) at(T.POP + 0.34 + j * 0.05, wood(100 + j * 14), 0.7, j % 2 ? 0.7 : -0.7);
at(T.OUT - 0.28, whoosh(0.55), 1.5);
// out through the roof, over the town, seven colours fall one after another, each has its note
boom(T.OUT, 1); for (let j = 0; j < 7; j += 1) at(T.OUT + 0.05 + j * 0.05, wood(between(120, 260)), 0.6, between(-0.7, 0.7));
for (let j = 0; j < 7; j += 1) { const pan = [-0.5, -0.2, 0.3, 0.6, -0.9, 0.9, 0][j]; const down = T.OUT + 0.92 + j * 0.09; at(T.OUT + 0.2 + j * 0.06, tone([[500 + j * 60, 1]], 0.7, 0.2, 0.5, 1.7), 0.09, pan); splat(down, 1.1, pan); at(down, bell(523 * 2 ** ([0, 2, 4, 5, 7, 9, 12][j] / 12)), 0.42, pan); }
at(T.OUT + 1.1, swell(2.2, 160, 2600), 0.7); for (let j = 0; j < 24; j += 1) at(T.OUT + 1.2 + j * 0.075, clink(between(1800, 4200)), 0.2, between(-0.9, 0.9));
[1.6, 1.85, 2.1, 2.4, 2.8].forEach((d, j) => at(T.OUT + d, hey(440 + j * 70), 0.4, j % 2 ? 0.6 : -0.6));
at(T.STAMP, wood(64), 2); at(T.STAMP + 0.02, metal(140, 1.8), 0.6); at(T.STAMP + 0.3, clink(2300), 0.6, 0.5); at(T.STAMP + 0.42, clink(2500), 0.4, 0.5);
for (const [d, pan] of [[0.4, -0.7], [0.62, -0.6], [1.5, 0.7], [1.72, 0.6], [2.4, 0]]) at(T.BRIDGE + d, gull(), 0.42, pan);
at(T.BRIDGE + 0.3, splash(), 0.6, -0.4); at(T.BRIDGE + 1.6, splash(), 0.5, 0.4);
for (let j = 0; j < 14; j += 1) at(T.BRIDGE + 0.2 + j * 0.13, click(), 0.9, mix(-0.8, 0.8, j / 13));
// the tram: rails, brakes, its bell
for (const d of [0.3, 0.42, 0.95, 1.07, 1.6, 1.72]) { at(T.TRAM + d, metal(170, 0.3), 0.5, d - 1); at(T.TRAM + d, knock(90), 1, d - 1); }
for (const d of [0.5, 0.68, 1.3, 1.48]) at(T.TRAM + d, metal(1240, 0.9), 0.6, d - 0.9);
[1.4, 1.6, 1.85, 2.1].forEach((d, j) => at(T.TRAM + d, hey(480 + j * 60), 0.36, j / 2 - 0.7));
wings(T.TOWERS + 0.5, 30, 0.4, -0.5); wings(T.TOWERS + 1.2, 22, 0.35, 0.3);

/* ---------- the feast ---------- */
const clap = () => noise(0.05, 900, 4200, 0.001, 0.014);
beats(T.MARKET, T.AWAY).forEach((s) => { for (let i = 0; i < 9; i += 1) at(s + T.BEAT / 2 + chance() * 0.05, clap(), between(0.25, 0.6), between(-0.9, 0.9)); for (let i = 0; i < 4; i += 1) at(s + chance() * 0.03, thud(0.4), 0.5, between(-0.7, 0.7)); });
beats(T.MARKET + 0.7, T.FACES[0], T.BEAT * 2).forEach((s, n) => at(s, hey(520 + (n % 3) * 90), 0.36, n % 2 ? 0.7 : -0.7));
for (let n = 0; n < 11; n += 1) { const when = T.half(234 + n * 2); const pan = Math.sin(n * 2.4) * 0.7; at(when - 0.34, tone([[900, 1]], 0.34, 0.05, 0.4, 2), 0.1, pan); at(when, thud(0.9), 0.6, pan); at(when, noise(0.7, 90, 1600, 0.002, 0.2), 0.6, pan); }
at(T.FORM + 0.3, paper(), 1.2); at(T.FORM + 1.2, paper(), 1.2); at(T.FORM + 2.3, tone([[320, 1], [640, 0.4]], 0.3, 0.004, 0.14, 1.9), 0.7);
beats(T.FORM + 1.9, T.FACES[0], T.BEAT / 2).forEach((s, n) => at(s, wood(n % 2 ? 210 : 170), 1, n % 2 ? 0.5 : -0.5));
at(T.FACES[0], metal(880, 0.5), 0.4); at(T.FACES[0] + 0.1, shaped(0.6, 3000, 8000, [[0, 0.6], [0.6, 0]]), 0.5);
[0, 4, 7, 9, 7, 12].forEach((n, j) => at(T.FACES[1] + j * 0.12, tone([[587 * 2 ** (n / 12), 1], [1174 * 2 ** (n / 12), 0.6], [1761 * 2 ** (n / 12), 0.4]], 0.16, 0.02, 0.1), 0.3, 0.2));
// pan Ned: his bone on the wood, his pigeons
at(T.FACES[2], wood(620), 1.7, 0.2); at(T.FACES[2] + 0.02, clink(1500), 0.4, 0.2); at(T.FACES[2] + 0.16, coo(320), 0.7, -0.5); at(T.FACES[2] + 0.44, coo(360), 0.5, 0.5); wings(T.FACES[2] + 0.1, 10, 0.9, 0.3);
at(T.FACES[3] + 0.08, whoosh(0.5), 0.6); at(T.FACES[3] + 0.4, tone([[620, 1], [1240, 0.7], [1860, 0.4]], 0.34, 0.06, 0.2, 1.25), 0.45);
beats(T.AWAY, T.SHUT - 0.9, T.BEAT / 2).forEach((s, n) => { const far = 1 - (s - T.AWAY) / (T.SHUT - T.AWAY); for (let i = 0; i < 3; i += 1) at(s + chance() * 0.08, crunch(), (0.25 + 0.75 * far) * between(0.4, 0.9), between(-0.6, 0.6)); if (n % 4 === 0) at(s, clink(2900), 0.24 * far, 0.5); });
at(T.SHUT - 1.7, creak(1.6, 58), 1, -0.4); at(T.SHUT - 1.6, creak(1.5, 71), 0.8, 0.4); at(T.SHUT, wood(60), 1.8); at(T.SHUT + 0.06, metal(210, 1.4), 0.6); at(T.SHUT + 0.34, metal(900, 0.3), 0.5);

/* ---------- nobody is here ---------- */
for (let s = 0.36, n = 0; T.SHUT + s < T.BUTTONS; s += T.BEAT, n += 1) at(T.SHUT + s, wood(n % 2 ? 820 : 960), 0.5, 0.5);
at(T.SHUT + 0.3, creak(0.5, 95), 0.3, 0.3); at(T.SHUT + 0.95, creak(0.45, 88), 0.24, 0.3);
at(T.STEP - 0.12, noise(1, 700, 4200, 0.09, 0.3), 1, -0.3);
for (let j = 0; j < 14; j += 1) at(T.STEP + 0.1 + j * 0.07, noise(0.04, 1500, 6500, 0.001, 0.012), 0.5, between(-0.6, 0.2));
for (let j = 0; j < 8; j += 1) at(T.STEP + j * 0.085, click(), 1, 0.3); at(T.STEP, tone([[100, 1], [200, 0.7], [300, 0.5]], 0.7, 0.01, 0.5), 0.2, 0.3);
at(T.STEP + 1.3, noise(0.5, 400, 2400, 0.1, 0.2), 0.5);
for (const s of [0.1, 0.549, 0.998, 1.447]) { at(T.CAGE + s, wood(120), 1.5, -0.1); at(T.CAGE + s + 0.13, wood(112), 0.45, 0.3); at(T.CAGE + s, thud(0.7), 0.8); }
for (let i = 0; i < 13; i += 1) at(T.BUTTONS - 0.5 + i * 0.036, metal(1300 + i * 40, 0.1), 0.36, i % 2 ? 0.4 : -0.4);
at(T.BUTTONS - 0.02, metal(300, 0.8), 0.8); at(T.BUTTONS - 0.02, wood(80), 1.4);
for (let i = 0; i < 5; i += 1) at(T.BUTTONS + i * 0.13, wood(500 - i * 60), 1);
at(T.SIXTH, metal(440, 0.5), 0.5, 0.3); at(T.SIXTH + 0.1, creak(0.34, 130), 0.5, 0.3); at(T.SIXTH + 0.45, wood(140), 0.9, 0.5);

/* ---------- down ---------- */
at(T.PRESS, metal(120, 1.6), 0.8);
for (let s = T.PRESS + 0.06; s < T.PRESS + 0.75; s += between(0.05, 0.12)) at(s, noise(0.05, 2000, 9000, 0.001, 0.015), 0.6, between(-0.6, 0.6));
at(T.PRESS + 0.75, metal(70, 2.4), 1);
at(T.PRESS + 0.75, shaped(T.LET_GO - T.PRESS - 0.8, 40, 260, [[0, 0], [1, 0.5], [T.LET_GO - T.PRESS - 0.85, 1.1], [T.LET_GO - T.PRESS - 0.8, 0]]), 1);
at(T.PRESS + 0.95, creak(0.9, 38), 1); at(T.SNAPS[1] + 0.2, creak(0.5, 52), 1); at(T.SNAPS[2] + 0.12, creak(0.34, 74), 1.1);
// strand by strand
T.SNAPS.forEach((s, i) => { at(s, metal(1100 + i * 260, 1), 1.1, i % 2 ? 0.5 : -0.5); at(s, tone([[520 + i * 90, 1], [1050 + i * 180, 0.5]], 0.6, 0.001, 0.24, 0.4), 0.8); at(s, noise(0.1, 900, 8000, 0.001, 0.03), 1); at(s + 0.09, thud(1.2), 1.1); at(s + 0.1, metal(200, 0.6), 0.6); });
at(T.LET_GO - 0.5, rise(0.4, 300, 6000), 0.7);
boom(T.LET_GO, 1.6); at(T.LET_GO, metal(700, 1.4), 1); at(T.LET_GO, tone([[1400, 1], [2100, 0.5]], 0.9, 0.001, 0.4, 0.2), 0.7);
at(T.LET_GO + 0.18, whoosh(0.4), 1.2, 0.5);
const fall = T.DING - T.LET_GO;
at(T.LET_GO, shaped(fall - 0.1, 90, 1500, [[0, 0.2], [0.8, 0.7], [2.5, 0.8], [fall - 0.4, 1.2], [fall - 0.1, 0]]), 0.62);
at(T.LET_GO, shaped(fall - 0.1, 2500, 7000, [[0, 0], [0.4, 0.5], [fall - 0.4, 0.8], [fall - 0.1, 0]]), 0.15);
// every lamp and every joint of the rails goes by
for (const s of beats(T.LET_GO + 0.3, T.DING - 0.2, T.BEAT / 2)) { at(s - 0.1, swell(0.24, 300, 2600), 0.75, -0.7); at(s, metal(150, 0.2), 0.5, 0.5); at(s + 0.07, metal(165, 0.2), 0.4, -0.5); }
for (let s = T.LET_GO + 0.4; s < T.DING - 0.3; s += between(0.16, 0.42)) at(s, noise(between(0.05, 0.14), 3000, 11000, 0.004, 0.05), 0.4, between(-0.9, 0.9));
// inside: the papers, the cup, the numbers, the hat
for (let j = 0; j < 9; j += 1) at(T.WEIGHTLESS + 0.1 + j * 0.24, paper(), 0.7, between(-0.7, 0.7));
for (const d of [0.5, 0.62, 1.3, 1.9]) at(T.WEIGHTLESS + d, clink(2100 + d * 400), 0.6, 0.6);
for (let s = T.WEIGHTLESS; s < T.SHAFT; s += 1 / 11.5) at(s, click(), 0.55, 0.1);
at(T.HAT_ON - 0.2, whoosh(0.2), 0.9); at(T.HAT_ON, wood(240), 2); at(T.HAT_ON, thud(1), 1); at(T.HAT_ON + 0.24, wood(260), 0.7);
at(T.SHAFT, whoosh(0.6), 1.2); at(T.SHAFT, tone([[640, 1], [960, 0.4]], T.DING - T.SHAFT - 0.1, 0.05, 1.2, 0.3), 0.4);
// far below
at(T.DING - 0.1, thud(1.4), 0.8);
at(T.DING, ding(), 1.5); at(T.DING + 0.05, shaped(1.3, 200, 1300, [[0, 0], [0.3, 0.8], [1.1, 0.5], [1.3, 0]]), 0.6); at(T.DING + 1.2, wood(100), 0.7);
at(T.DING + 0.3, shaped(3.9, 110, 420, [[0, 0], [1, 0.6], [3.2, 0.6], [3.9, 0]]), 0.4);
for (let j = 0; j < 4; j += 1) { const s = T.DING + 1.15 + (j + 0.5) * (Math.PI / 7); at(s, wood(128), 1.3 - j * 0.2); at(s + 0.16, wood(120), 0.5, 0.4); }
at(T.DING + 2.98, noise(0.3, 700, 3000, 0.08, 0.1), 0.5); at(T.DING + 3.36, wood(250), 0.6);
at(T.DING + 3.35, shaped(0.85, 200, 1300, [[0, 0], [0.2, 0.6], [0.75, 0.5], [0.85, 0]]), 0.6); at(T.DING + 4.18, thud(1.6), 1.6); at(T.DING + 4.18, metal(180, 0.6), 0.5);

// a few blows are much louder than all the rest: round them, so that the small things are heard over the song
for (const side of tr) for (let i = 0; i < side.length; i += 1) side[i] = Math.tanh(side[i] * 1.25);
save(tr, `${process.argv[2]}/bureau-final-2.aac`);
