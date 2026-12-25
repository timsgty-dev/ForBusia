// The things heard in «Лифт»: node scripts/film-sounds/bureau.mjs src/assets/quest/theme/bureau-sounds.aac
// The seconds come from the film itself; the song (film/bureau-theme.mp3) plays over it.
import {
  BANS, BAR, BEAT, BLINK, BREAK, CORK, DANCE, DRAIN, FILM_END, FLOORS, FREEZE, GROUND, HOUSE, HUSH, JAR, LAMP, LANDINGS, LIDS, LIFT_STOPS, LIFTING, PAPERS, PIN,
  SECOND, STAMPS, TITLE, UNCORK, UP, VISITS, WORK, bar,
} from "../../src/lib/bureauFilm/times.ts";
import { SR, band, noise, put, reseed, rise, save, shaped, swell, tone, track } from "./kit.mjs";

let r = 23;
const chance = () => ((r = (r * 16807) % 2147483647) / 2147483647);
const between = (a, b) => a + chance() * (b - a);
reseed(2512);
const b = track(FILM_END + 2);

/* ---------- the things themselves ---------- */

const VOWELS = [[730, 1090], [570, 840], [300, 870], [440, 1020], [530, 1840], [390, 1990]];
/** A voice without words: a buzz through two formants. */
function voice(pitch, seconds, [f1, f2], bend = 0) {
  const n = Math.round(SR * seconds);
  const buzz = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i += 1) {
    const p = i / n;
    phase = (phase + (pitch * (1 + bend * p + 0.03 * Math.sin(p * 14))) / SR) % 1;
    buzz[i] = (1 - 2 * phase) * 0.6;
  }
  const a = band(buzz, f1 * 0.8, f1 * 1.25);
  const c = band(buzz, f2 * 0.85, f2 * 1.18);
  return a.map((v, i) => (v + c[i] * 0.5) * Math.min(1, (i / n) * 9) * Math.min(1, (1 - i / n) * 3));
}
/** Many people far away. */
function crowd(from, to, gain) {
  for (let at = from; at < to; at += between(0.05, 0.16)) put(b, at, voice(between(150, 330), between(0.1, 0.24), VOWELS[Math.floor(chance() * 6)], between(-0.2, 0.2)), gain * between(0.4, 1), between(-0.9, 0.9));
}
function laugh(at, pitch, count, gain, pan) {
  for (let i = 0; i < count; i += 1) {
    put(b, at + i * 0.145, noise(0.05, 900, 4200, 0.01, 0.02), gain * 0.35, pan);
    put(b, at + i * 0.145 + 0.02, voice(pitch * (1.12 - i * 0.03), 0.11, VOWELS[0], -0.18), gain, pan);
  }
}
/** A tone whose pitch and level follow a curve [[second, hz, level], …], with overtones: a motor. */
function motor(length, curve, tones = [[1, 1], [2, 0.5], [3, 0.28], [5.02, 0.12]]) {
  const n = Math.round(SR * length);
  const out = new Float32Array(n);
  const phases = tones.map(() => 0);
  let k = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / SR;
    while (k < curve.length - 2 && curve[k + 1][0] <= t) k += 1;
    const [t0, f0, l0] = curve[k];
    const [t1, f1, l1] = curve[k + 1];
    const p = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    const f = (f0 + (f1 - f0) * p) * (1 + 0.006 * Math.sin(t * 47));
    let v = 0;
    tones.forEach(([m, amp], j) => {
      phases[j] += (2 * Math.PI * f * m) / SR;
      v += amp * Math.sin(phases[j]);
    });
    out[i] = v * (l0 + (l1 - l0) * p) * (0.86 + 0.14 * Math.sin(t * 2 * Math.PI * 23));
  }
  return out;
}
const thud = (k = 1) => tone([[52, 1], [78, 0.6], [104, 0.3]], 1.1, 0.002, 0.26 * k, 0.8);
const knock = () => tone([[190, 1], [420, 0.5]], 0.2, 0.001, 0.04, 0.7);
const clink = (f = 3150) => tone([[f, 1], [f * 1.5, 0.5], [f * 1.97, 0.25]], 0.6, 0.001, 0.16);
const ding = () => tone([[1318, 1], [2637, 0.45], [3951, 0.16], [5290, 0.07]], 2.2, 0.002, 0.65);
const paper = () => noise(0.16, 1500, 8000, 0.001, 0.05);
const crunch = () => noise(0.14, 600, 4200, 0.005, 0.06);
const click = () => noise(0.02, 1800, 7000, 0.001, 0.006);
/** A lattice door: many small irons, one after another, then the lock. */
function lattice(at, seconds, gain = 1) {
  for (let i = 0; i < 15; i += 1) {
    const p = i / 14;
    const when = at + seconds * (p + 0.03 * chance());
    put(b, when, noise(0.05, 1500, 7500, 0.001, 0.012), 0.16 * gain, -0.4 + p * 0.8);
    put(b, when, tone([[between(1700, 2600), 1], [between(3200, 4700), 0.6]], 0.12, 0.001, 0.025), 0.07 * gain, 0.4 - p * 0.8);
  }
  put(b, at + seconds, noise(0.1, 200, 2600, 0.001, 0.03), 0.42 * gain);
  put(b, at + seconds, tone([[310, 1], [742, 0.5], [1190, 0.3]], 0.3, 0.001, 0.07), 0.2 * gain);
}

/* ---------- 1. the party ---------- */

crowd(0, PAPERS + 1.5, 0.05);
put(b, 0, shaped(VISITS[0], 300, 2400, [[0, 0.05], [DANCE, 0.07], [PAPERS + 1, 0.05], [VISITS[0], 0]]), 1);
for (const [at, pitch, n, pan] of [[1.9, 330, 4, -0.6], [4.4, 230, 5, 0.6], [6.6, 380, 4, 0.1], [8.3, 260, 5, -0.4], [10.6, 340, 6, 0.5], [12.9, 240, 5, -0.6], [15.1, 390, 6, 0.3], [17, 280, 5, -0.2]]) laugh(at, pitch, n, 0.17, pan);
// fireworks: a whistle up, a bang, sparks
for (let n = 0; n < 15; n += 1) {
  const at = bar(n);
  const pan = Math.sin(n * 2.4) * 0.7;
  put(b, at - 0.55, tone([[900, 1]], 0.55, 0.2, 0.5, 2.3), 0.035, pan);
  put(b, at, noise(0.6, 50, 700, 0.002, 0.16), 0.42, pan);
  for (let i = 0; i < 22; i += 1) put(b, at + 0.12 + chance() * 1.1, click(), 0.12 * chance(), pan + between(-0.3, 0.3));
}
// little bells keep the beat
for (let at = 0.88; at < PAPERS; at += BEAT) for (const f of [5200, 6400]) put(b, at, tone([[f, 1], [f * 1.41, 0.5]], 0.12, 0.001, 0.03), 0.028, 0.5);
// gnomes jump, doughnuts fly
for (let at = 0.88 + BEAT * 2; at < DANCE; at += BEAT * 2) put(b, at, crunch(), 0.16, between(-0.5, 0.5));
for (let i = 0; i < 9; i += 1) put(b, DANCE + 0.3 + i * 0.93, swell(0.5, 700, 3600), 0.16, i % 2 ? 0.6 : -0.6);

/* ---------- 2. the men with umbrellas ---------- */

put(b, PAPERS, shaped(VISITS[0] - PAPERS + 0.6, 180, 1300, [[0, 0], [1.4, 0.22], [4, 0.2], [VISITS[0] - PAPERS + 0.6, 0]]), 1);
for (let i = 0; i < 14; i += 1) {
  // cloth opens and flaps
  put(b, PAPERS + 0.35 + i * 0.27, noise(0.22, 120, 1500, 0.006, 0.06), 0.26 * between(0.5, 1), between(-0.9, 0.9));
}
put(b, PAPERS + 0.4, tone([[82, 1], [123, 0.5], [164, 0.3]], 4.4, 1.6, 1.6), 0.12);
LANDINGS.forEach((at, i) => {
  put(b, at, thud(0.7), 0.6, [-0.6, 0.6, -0.2, 0.2][i]);
  put(b, at, crunch(), 0.55, [-0.6, 0.6, -0.2, 0.2][i]);
});
BANS.forEach((at, i) => {
  const pan = [-0.3, 0.2, -0.2, 0][i];
  put(b, VISITS[i], swell(0.6, 200, 1800), 0.3, -pan);
  if (i !== 2) put(b, at - 0.2, crunch(), 0.4, -pan * 2);
  put(b, at, paper(), 0.8, pan);
  put(b, at, thud(0.8), 0.75);
  put(b, at, noise(0.7, 90, 500, 0.01, 0.22), 0.3);
});
// a laugh that is cut in two; its letters fall into the snow
laugh(VISITS[0] + 0.02, 300, 5, 0.42, -0.2);
for (let i = 0; i < 6; i += 1) put(b, BANS[0] + 0.52 + i * 0.05, knock(), 0.3, between(-0.6, 0.3));
// the snowman hops, then his snow creaks as he straightens
for (let i = 0; i < 2; i += 1) put(b, VISITS[1] + BEAT * (i + 0.2), crunch(), 0.4, 0.2);
for (let i = 0; i < 6; i += 1) put(b, BANS[1] + 0.05 + i * 0.045, noise(0.05, 500, 2600, 0.004, 0.02), 0.32, 0.2);
// the firework bursts, hangs and falls down like nails
put(b, VISITS[2] + 0.05, noise(0.7, 50, 900, 0.002, 0.2), 0.6);
put(b, BANS[2] + 0.02, tone([[2400, 1], [3600, 0.5]], 0.5, 0.01, 0.2, 0.5), 0.09);
for (let i = 0; i < 36; i += 1) put(b, BANS[2] + 0.75 + chance() * 0.65, clink(between(2200, 5200)), 0.07, between(-0.7, 0.5));
// bulbs go out: tick, tick, tick; the last one buzzes alone
for (let i = 0; i < 16; i += 1) if (i !== 3) put(b, BANS[3] + i * 0.062, tone([[between(1500, 2300), 1]], 0.07, 0.001, 0.014, 0.5), 0.28, -0.7 + (i % 8) * 0.2);
put(b, BANS[3] + 1, motor(0.5, [[0, 120, 0], [0.1, 120, 0.1], [0.5, 118, 0.04]], [[1, 1], [2, 0.8], [6, 0.5]]), 0.5);

/* ---------- 3. the jar ---------- */

put(b, DRAIN + 0.15, clink(2100), 0.3);
put(b, DRAIN + 0.16, noise(0.1, 200, 2000, 0.001, 0.03), 0.4);
// the stopper comes out
put(b, UNCORK, tone([[420, 1], [840, 0.3]], 0.12, 0.002, 0.035, 2.4), 0.7);
put(b, UNCORK, noise(0.06, 500, 5000, 0.001, 0.015), 0.4);
const windLong = JAR - UNCORK;
put(b, UNCORK, shaped(windLong + 0.5, 160, 900, [[0, 0], [1.5, 0.28], [windLong - 0.5, 0.42], [windLong + 0.5, 0.05]]), 1, -0.3);
put(b, UNCORK, shaped(windLong + 0.5, 900, 3200, [[0, 0], [2.5, 0.09], [windLong - 0.5, 0.17], [windLong + 0.5, 0.02]]), 1, 0.4);
// the wind turns round: it comes and goes from side to side
for (let at = UNCORK + 0.6, i = 0; at < JAR - 0.4; at += 0.6, i += 1) put(b, at, swell(0.9, 260 + i * 40, 1500 + i * 150), 0.24, i % 2 ? 0.8 : -0.8);
// seven colours sing as they go in
[523, 587, 659, 784, 880, 1047, 1175].forEach((f, i) => {
  put(b, LIFTING + i * 0.8, tone([[f, 1], [f * 2, 0.4], [f * 3.01, 0.15]], 2.2, 0.35, 0.6, 0.72), 0.085, Math.sin(i * 2) * 0.7);
});
// paint gurgles
for (let at = LIFTING + 0.5; at < CORK; at += between(0.09, 0.24)) put(b, at, tone([[between(260, 620), 1]], 0.09, 0.008, 0.03, between(1.4, 2)), at > JAR ? 0.24 : 0.12, between(-0.3, 0.3));
put(b, JAR, tone([[1568, 1], [2349, 0.6], [3136, 0.3]], 2.4, 0.5, 0.9), 0.05);
put(b, CORK - 0.35, noise(0.35, 700, 2600, 0.2, 0.1), 0.2);
put(b, CORK, thud(0.8), 0.9);
put(b, CORK, tone([[260, 1], [390, 0.4]], 0.16, 0.001, 0.05, 0.6), 0.7);
put(b, CORK + 0.02, clink(1750), 0.3);

/* ---------- 4. the lift comes out of the ground ---------- */

const rises = LIFT_STOPS - GROUND;
put(b, GROUND - 0.15, shaped(rises + 0.5, 28, 130, [[0, 0], [0.3, 0.75], [rises, 0.6], [rises + 0.5, 0]]), 1);
for (let i = 0; i < 18; i += 1) put(b, GROUND + chance() * 0.7, noise(0.12, 150, 1500, 0.004, 0.04), 0.24, between(-0.7, 0.7));
// chains and the winch, then it stops
put(b, GROUND + 0.2, motor(rises - 0.1, [[0, 42, 0], [0.3, 58, 0.24], [rises - 0.4, 66, 0.24], [rises - 0.1, 34, 0]]), 0.9);
for (let at = GROUND + 0.3; at < LIFT_STOPS - 0.05; at += 0.085) put(b, at, noise(0.03, 1200, 4800, 0.001, 0.009), 0.22 + 0.06 * chance(), 0.2);
put(b, LIFT_STOPS, thud(1), 0.95);
put(b, LIFT_STOPS + 0.02, noise(0.4, 1800, 7000, 0.02, 0.14), 0.16);
put(b, LIFT_STOPS + 0.1, ding(), 0.3);
lattice(LIFT_STOPS + 0.12, 0.4, 0.8);

/* ---------- 5. five floors ---------- */

FLOORS.forEach((at, i) => {
  // the cabin is already moving when the picture changes, it stops with a jolt and rings
  if (i) {
    lattice(at - 0.36, 0.2, 0.7);
    put(b, at - 0.24, motor(0.85, [[0, 48, 0], [0.18, 82, 0.34], [0.5, 74, 0.3], [0.85, 36, 0]]), 1);
    put(b, at - 0.2, swell(0.7, 180, 1200), 0.3);
  }
  put(b, at + 0.5, thud(0.5), 0.55);
  put(b, at + 0.56, ding(), i === 2 ? 0.2 : 0.3);
  lattice(at + 0.12, 0.38, 0.8);
  // the hum of a standing lift
  const stay = (FLOORS[i + 1] ?? HOUSE) - at - 0.9;
  put(b, at + 0.6, motor(stay, [[0, 50, 0], [0.4, 50, 0.05], [stay - 0.2, 50, 0.05], [stay, 50, 0]], [[1, 1], [2, 0.7], [4, 0.2]]), i === 2 ? 0.35 : 0.6);
});
const [sleep, lines, quiet, food, grey] = FLOORS;
// clocks that do not agree; every window goes out with a breath
for (let at = sleep + 0.7; at < lines - 0.4; at += 0.5) put(b, at, tone([[2300, 1], [3500, 0.4]], 0.05, 0.001, 0.012), 0.16, -0.7);
for (let at = sleep + 0.83; at < lines - 0.4; at += 0.61) put(b, at, tone([[1700, 1], [2900, 0.4]], 0.05, 0.001, 0.014), 0.13, 0.7);
for (let i = 0; i < 9; i += 1) put(b, sleep + 0.75 + i * 0.39, noise(0.24, 700, 3200, 0.02, 0.07), 0.16, between(-0.4, 0.5));
put(b, sleep + 0.4, noise(0.9, 200, 1400, 0.2, 0.3), 0.18);
put(b, sleep + 4.4, noise(0.6, 300, 1800, 0.05, 0.18), 0.4, 0.2);
put(b, sleep + 4.7, tone([[330, 1], [495, 0.5]], 0.9, 0.02, 0.3, 0.45), 0.14, 0.2);
// hard heels at right angles, the cat, the line pulled straight
for (const at of [0.3, 0.45, 0.6, 0.75, 1.18, 1.33, 1.48, 1.6]) put(b, lines + at, tone([[880, 1], [1420, 0.6]], 0.07, 0.001, 0.016), 0.36, -0.4 + at * 0.3);
for (let at = lines + 0.7; at < lines + BAR * 2; at += 0.35) put(b, at, noise(0.05, 300, 1200, 0.004, 0.015), 0.12, -0.5);
put(b, lines + BAR, tone([[147, 1], [294, 0.6], [441, 0.4], [588, 0.2]], 1.2, 0.002, 0.3, 1.25), 0.34);
put(b, lines + BAR * 2 - 0.12, voice(560, 0.5, [900, 1900], 0.45), 0.17, -0.5);
put(b, lines + 0.4, noise(0.12, 900, 5200, 0.001, 0.04), 0.3);
// silk on the floor, a tied bell, then nothing but a heart; the viewer's own eyelids are loud
put(b, quiet + 0.2, noise(1.5, 2200, 7000, 0.6, 0.4), 0.09, 0.3);
for (const at of [0.8, 1.7, 2.5]) put(b, quiet + at, tone([[210, 1], [340, 0.5]], 0.5, 0.004, 0.1), 0.16, 0.7);
put(b, quiet + 1.9, noise(0.9, 2600, 6500, 0.05, 0.4), 0.045);
for (const at of [FREEZE + 0.15, FREEZE + 0.36, FREEZE + 0.95, FREEZE + 1.16]) put(b, at, tone([[50, 1], [76, 0.4]], 0.4, 0.006, 0.09), 0.55);
put(b, BLINK, thud(1.3), 1);
put(b, BLINK + 0.17, thud(0.7), 0.55);
// lids fly, land somewhere, the porridge breathes, sugar falls, spoons touch
LIDS.forEach((at, i) => {
  const pan = -0.7 + i * 0.35;
  put(b, at, clink(2093), 0.2, pan);
  put(b, at, tone([[1240, 1], [1870, 0.7], [2990, 0.4]], 0.9, 0.001, 0.22), 0.13, pan);
  put(b, at + 0.75, noise(0.09, 1500, 6000, 0.001, 0.03), 0.15, pan * 1.2);
  for (let k = 0; k < 4; k += 1) put(b, at + 0.3 + k * between(0.3, 0.55), tone([[between(130, 210), 1]], 0.13, 0.01, 0.04, 1.8), 0.24, pan);
});
for (let at = food + 0.6; at < grey - 0.5; at += 0.07) put(b, at, click(), 0.035 * chance(), 0.5);
for (let at = food + 0.9; at < grey - 0.5; at += between(0.35, 0.8)) put(b, at, clink(between(3600, 5600)), 0.035, between(-0.5, 0.5));
// a lamp hums and creaks; somebody breathes in the wallpaper, a board gives
put(b, grey + 0.6, motor(4.9, [[0, 100, 0], [0.3, 100, 0.12], [4.6, 100, 0.12], [4.9, 100, 0]], [[1, 1], [2, 0.6], [3, 0.3], [7, 0.14]]), 0.55, 0.3);
for (let i = 0; i < 3; i += 1) put(b, grey + 0.8 + i * 1.65, tone([[620, 1], [930, 0.6], [1340, 0.3]], 0.5, 0.16, 0.12, i % 2 ? 0.86 : 1.14), 0.035, 0.4);
for (const at of [1.8, 3.2]) put(b, grey + at, swell(1.1, 350, 1500), 0.2, -0.6);
put(b, grey + BAR * 3, tone([[170, 1], [255, 0.7], [410, 0.4]], 0.5, 0.05, 0.12, 1.4), 0.3, -0.6);
put(b, grey + BAR * 3 + 0.05, thud(0.6), 0.4, -0.5);

/* ---------- 6. the whole house and the stamps ---------- */

put(b, HOUSE - 0.05, swell(1.4, 120, 1300), 0.5);
put(b, HOUSE, motor(2.6, [[0, 40, 0.2], [1.6, 52, 0.12], [2.6, 40, 0]]), 0.6);
STAMPS.forEach((at, i) => {
  put(b, at - 0.13, swell(0.16, 500, 3000), 0.3);
  put(b, at, thud(1.1), 1);
  put(b, at, noise(0.16, 150, 1900, 0.001, 0.05), 0.75);
  put(b, at + 0.02, tone([[95, 1], [143, 0.5]], 0.4, 0.001, 0.1), 0.4, i % 2 ? 0.2 : -0.2);
});
put(b, STAMPS[3] + 0.4, noise(0.05, 300, 2600, 0.001, 0.02), 0.6);
put(b, STAMPS[3] + 0.42, tone([[220, 1], [110, 0.6]], 0.7, 0.002, 0.22, 0.4), 0.14);

/* ---------- 7. up and through the roof ---------- */

const climb = BREAK - UP;
put(b, UP, thud(0.8), 0.7);
lattice(UP, 0.18, 0.8);
put(b, UP + 0.1, motor(climb - 0.1, [[0, 38, 0.1], [0.6, 62, 0.3], [1.8, 118, 0.4], [climb - 0.1, 230, 0.5]]), 0.85);
put(b, UP + 0.1, rise(climb - 0.1, 300, 3200), 0.4);
// the floors go past faster and faster
for (let f = 0; f < 5; f += 1) {
  const k = ((f + 0.4) / 4.92) ** (1 / 1.75);
  put(b, UP + 0.15 + k * (climb - 0.15), noise(0.1, 400, 3800, 0.002, 0.03), 0.42, f % 2 ? 0.4 : -0.4);
  put(b, UP + 0.15 + k * (climb - 0.15), tone([[700 + f * 130, 1]], 0.2, 0.002, 0.06), 0.1);
}
for (let i = 0; i < 8; i += 1) put(b, BREAK - 0.42 + i * 0.05, noise(0.05, 900, 5000, 0.001, 0.014), 0.4, between(-0.5, 0.5));
put(b, BREAK, thud(2), 1.15);
put(b, BREAK, noise(1.6, 40, 1500, 0.002, 0.34), 1.05);
put(b, BREAK, noise(0.4, 1200, 7000, 0.001, 0.1), 0.55);
for (let i = 0; i < 26; i += 1) put(b, BREAK + 0.02 + chance() * 0.35, noise(0.08, 500, 3600, 0.001, 0.02), 0.4 * chance(), between(-0.8, 0.8));
// tiles and planks come down again
for (let i = 0; i < 34; i += 1) {
  const at = BREAK + 1.1 + chance() * 1.5;
  put(b, at, chance() > 0.4 ? knock() : clink(between(1100, 2100)), 0.17 * between(0.4, 1), between(-0.9, 0.9));
}
put(b, BREAK + 0.1, shaped(TITLE - BREAK, 200, 1500, [[0, 0], [0.5, 0.3], [2, 0.2], [TITLE - BREAK, 0.05]]), 1);
put(b, BREAK + 0.15, motor(2.6, [[0, 230, 0.26], [1.2, 150, 0.16], [2.6, 96, 0.06]]), 0.6);
// big lamps are switched on, one house after another
for (let i = 0; i < 5; i += 1) {
  const at = BREAK + 0.6 + i * 0.24;
  put(b, at, noise(0.08, 90, 1200, 0.001, 0.03), 0.65, [-0.8, 0.8, -0.5, 0.5, 0.3][i]);
  put(b, at, tone([[100, 1], [200, 0.5]], 0.8, 0.02, 0.24), 0.13, [-0.8, 0.8, -0.5, 0.5, 0.3][i]);
}

/* ---------- 8. the name and the last paper ---------- */

for (const at of [TITLE, SECOND, WORK]) {
  put(b, at, thud(1.2), 0.85);
  put(b, at, noise(0.14, 200, 2200, 0.001, 0.04), 0.45);
}
for (let i = 0; i < 24; i += 1) {
  // the clock runs down
  const at = TITLE + 0.1 + (WORK - TITLE - 0.1) * (i / 24) ** 1.7;
  put(b, at, tone([[2300, 1], [3500, 0.4]], 0.05, 0.001, 0.012), 0.2, i % 2 ? 0.2 : -0.2);
}
put(b, LAMP - 0.2, shaped(FILM_END - LAMP + 1.6, 200, 1100, [[0, 0], [0.6, 0.15], [2.4, 0.13], [FILM_END - LAMP + 1.6, 0]]), 1, -0.2);
put(b, LAMP, motor(2.9, [[0, 100, 0], [0.4, 100, 0.07], [2.4, 100, 0.07], [2.9, 100, 0]], [[1, 1], [2, 0.6], [6, 0.2]]), 0.5, -0.2);
put(b, PIN, paper(), 0.8);
put(b, PIN, knock(), 0.75);
put(b, PIN + 0.26, knock(), 0.5);
for (let i = 0; i < 4; i += 1) put(b, LAMP + 1.6 + i * 0.36, crunch(), 0.36 - i * 0.05, 0.2 + i * 0.12);

// where the song is thick, the small things must be louder to be heard
const louder = [[0, 2], [PAPERS, 2], [PAPERS + 1, 1.25], [JAR, 1.25], [HUSH, 1], [FLOORS[0] + 0.5, 1.8], [FLOORS[2] - 0.6, 1.8], [FLOORS[2], 0.8], [FLOORS[3], 0.8], [FLOORS[3] + 0.4, 1.6], [HOUSE, 1.5], [STAMPS[0] - 0.4, 1], [FILM_END + 2, 1]];
for (const side of b) {
  let k = 0;
  for (let i = 0; i < side.length; i += 1) {
    const t = i / SR;
    while (k < louder.length - 2 && louder[k + 1][0] <= t) k += 1;
    const [t0, l0] = louder[k];
    const [t1, l1] = louder[k + 1];
    side[i] *= l0 + (l1 - l0) * Math.min(1, (t - t0) / (t1 - t0));
  }
}

save(b, process.argv[2]);
