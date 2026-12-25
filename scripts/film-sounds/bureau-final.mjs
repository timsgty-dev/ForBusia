// The things heard in the first part of the last film of the Bureau (the second: bureau-final-2.mjs):
// node scripts/film-sounds/bureau-final.mjs src/assets/quest/film
// The seconds come from the film itself; the song (bureau-final-theme.mp3) plays over it.
import * as T from "../../src/lib/bureauFinal/times.ts";
import { SR, noise, put, reseed, rise, save, shaped, swell, tone, track } from "./kit.mjs";

let r = 41;
const chance = () => ((r = (r * 16807) % 2147483647) / 2147483647);
const between = (a, b) => a + chance() * (b - a);
reseed(3107);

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

/* ---------- part 1 ---------- */
tr = track(T.PART1_END + 62);
const whoosh = (seconds = 0.3) => swell(seconds, 300, 4200);
const metal = (f, long = 0.9) => tone([[f, 1], [f * 1.52, 0.6], [f * 2.31, 0.5], [f * 3.7, 0.3], [f * 5.2, 0.16]], long, 0.001, long * 0.24);
const wood = (f = 130) => tone([[f, 1], [f * 1.7, 0.6], [f * 2.9, 0.25]], 0.28, 0.001, 0.05, 0.75);
const flutter = (from, count, gain, spread = 0.9) => { for (let i = 0; i < count; i += 1) at(from + chance() * spread, noise(between(0.05, 0.16), 1500, 8000, 0.004, 0.05), gain * between(0.4, 1), between(-0.9, 0.9)); };
const fizz = (from, to, gain, pan) => { at(from, shaped(to - from, 3500, 11000, [[0, 0], [0.15, 1], [to - from - 0.15, 1], [to - from, 0]]), 0.16 * gain, pan); for (let s = from; s < to; s += between(0.03, 0.12)) at(s, click(), gain * between(0.15, 0.5), pan + between(-0.2, 0.2)); };
/** Heels on stone, with the room answering. */
const heel = (room = 0) => (s, gain, pan) => { at(s, wood(210), gain, pan); at(s, noise(0.04, 1200, 6000, 0.001, 0.01), gain * 0.7, pan); if (room) { at(s + 0.11, wood(200), gain * 0.3 * room, -pan); at(s + 0.23, wood(190), gain * 0.14 * room, pan); } };
const walk = (from, to, foot, gain) => { for (let s = 0.698 + Math.ceil((from - 0.698) / T.BEAT - 0.01) * T.BEAT; s < to; s += T.BEAT) { foot(s, gain, -0.1); for (let i = 0; i < 4; i += 1) foot(s + 0.02 + chance() * 0.06, gain * 0.4, between(-0.7, 0.7)); } };

// the street: wind, snow under the boots, the flag
at(0, shaped(T.HALLWAY, 160, 900, [[0, 0.3], [2, 0.5], [T.HOUSE, 0.24], [5.4, 0.5], [T.HALLWAY, 0]]), 0.9);
steps(0.6, T.SQUAD, crunch, 1.5); steps(0.6, T.SQUAD, () => thud(0.6), 0.5); steps(T.HOUSE, T.HALLWAY, crunch, 1.1);
// the four strips
for (let i = 0; i < 4; i += 1) { const s = T.SQUAD + (i * T.BEAT) / 2; at(s - 0.13, whoosh(0.2), 0.8, i % 2 ? 0.6 : -0.6); at(s, metal(620 + i * 90, 0.5), 0.3, i % 2 ? 0.4 : -0.4); at(s, thud(0.7), 0.7); }
fizz(T.SQUAD + T.BEAT / 2, T.HOUSE, 0.7, -0.4);
// the house: a hum, the windows, the searchlights go out, the leaves groan
at(T.HOUSE, metal(82, 2.6), 0.6); at(T.HOUSE, tone([[50, 1], [100, 0.5], [150, 0.2]], T.HALLWAY - T.HOUSE, 0.4, 2), 0.24);
for (let n = 8; n < 15; n += 1) at(T.half(n), click(), 1, n % 2 ? 0.5 : -0.5);
at(T.HOUSE + 1.9, knock(95), 1); at(T.HOUSE + 1.92, metal(300, 0.4), 0.2);
at(T.HOUSE + 1.5, creak(1.1, 58), 0.75, -0.3); at(T.HOUSE + 1.6, creak(1, 71), 0.55, 0.3); at(T.HOUSE + 2.45, thud(1.1), 0.9);
at(T.HOUSE + 0.5, whoosh(1.2), 0.3);
// the corridor: the lamps buzz, the doors fly open, a chair falls behind one of them
at(T.HALLWAY, shaped(T.STOP - T.HALLWAY, 95, 125, [[0, 1], [T.STOP - T.HALLWAY - 0.1, 1], [T.STOP - T.HALLWAY, 0]]), 0.5);
walk(T.HALLWAY, T.GUARD, heel(1), 0.75); walk(T.GUARD_END, T.STOP, heel(1), 0.75);
for (const n of [17, 18, 20, 21, 22, 24]) { const pan = n % 2 ? 0.7 : -0.7; at(T.half(n) - 0.03, click(), 1.3, pan); at(T.half(n), creak(0.3, 85), 0.4, pan); at(T.half(n) + 0.24, wood(105), 1.3, pan); at(T.half(n) + 0.25, thud(0.6), 0.6, pan); }
at(T.half(18) + 0.4, knock(150), 0.5, -0.8); at(T.half(18) + 0.52, knock(210), 0.4, -0.8);
flutter(T.HALLWAY + 0.4, 9, 0.35, 1.6);
fizz(T.HALLWAY, T.STOP, 0.35, 0.5);
// the secretary: he is up, the barrier is down, the stamp strikes the counter
at(T.GUARD - 0.02, whoosh(0.3), 1); at(T.GUARD + 0.06, wood(90), 1.2); flutter(T.GUARD, 8, 0.6, 0.4);
at(T.GUARD + 0.1, creak(0.24, 120), 0.4, 0.4); at(T.GUARD + 0.36, metal(410, 0.9), 0.8, 0.2); at(T.GUARD + 0.36, thud(1), 0.9); at(T.GUARD + 0.48, metal(430, 0.4), 0.3, 0.2);
at(T.GUARD + 0.75, thud(1.5), 1.3, 0.2); at(T.GUARD + 0.75, wood(82), 1.6, 0.2); at(T.GUARD + 0.78, clink(2100), 0.3, 0.3); flutter(T.GUARD + 0.78, 12, 0.6, 0.5);
// they go through
boom(T.CRASH, 1); at(T.CRASH, wood(70), 1.8); at(T.CRASH + 0.02, noise(0.5, 300, 5000, 0.001, 0.12), 0.9); at(T.CRASH + 0.03, metal(360, 1.1), 0.7, -0.5);
for (let i = 0; i < 9; i += 1) at(T.CRASH + 0.05 + chance() * 0.34, wood(between(90, 240)), between(0.3, 0.8), between(-0.8, 0.8));
flutter(T.CRASH, 26, 0.6, 0.4); at(T.CRASH + 0.04, tone([[300, 1], [604, 0.4]], 0.34, 0.02, 0.2, 2.1), 0.35, 0.5);
// before the doors: a draught, the pencil goes back, her mitten falls
at(T.STOP, tone([[60, 1], [90, 0.4]], 1.3, 0.2, 0.9), 0.3); at(T.STOP, shaped(1.3, 300, 900, [[0, 0], [0.5, 0.4], [1.3, 0.6]]), 0.4);
for (const d of [0.12, 0.52, 0.9]) at(T.STOP + d, thud(0.5), 0.8);
at(T.STOP + 0.3, creak(0.62, 66), 0.5, 0.3); fizz(T.STOP, T.BURST, 0.3, 0.6); at(T.BURST - 0.26, whoosh(0.26), 1.1);
// the doors
boom(T.BURST, 1.6); at(T.BURST, wood(62), 2); at(T.BURST, metal(190, 1.6), 0.7); at(T.BURST, noise(2, 200, 5000, 0.004, 0.55), 0.6);
for (let i = 0; i < 12; i += 1) at(T.BURST + 0.06 + chance() * 0.7, wood(between(80, 260)), between(0.2, 0.7), between(-0.9, 0.9));
at(T.BURST + 0.95, thud(1.2), 1, -0.7); at(T.BURST + 1.12, thud(1.1), 0.9, 0.7);
flutter(T.BURST + 0.1, 40, 0.5, 2.2);
for (let i = 0; i < 26; i += 1) at(T.BURST + 0.3 + i * 0.12 + chance() * 0.08, clink(between(2600, 5200)), 0.13 * (1 - i / 32), between(-0.8, 0.8));
for (const d of [0.7, 1.9, 3.1]) at(T.BURST + d, creak(0.7, 100), 0.2 * (1 - d / 5), d % 1 > 0.5 ? 0.4 : -0.4);
// the hall answers every step; a clock somewhere
at(T.BURST + 0.6, shaped(T.CLUES[0] - T.BURST - 0.6, 70, 380, [[0, 0], [1, 0.4], [T.CLUES[0] - T.BURST - 0.7, 0.4], [T.CLUES[0] - T.BURST - 0.6, 0]]), 0.6);
walk(T.BURST + 0.5, T.CLUES[0], heel(2), 1.7); fizz(T.BURST + 0.5, T.CLUES[0], 0.3, 0.5);
for (let s = T.INSIDE, n = 0; s < T.RAISE; s += T.BEAT / 2, n += 1) at(s, wood(n % 2 ? 820 : 960), 0.55, 0.5);
// three things that are wrong
T.CLUES.forEach((when) => { at(when - 0.1, whoosh(0.2), 0.6); at(when, thud(0.8), 0.8); });
at(T.CLUES[0] + 0.12, clink(2500), 1.1, 0.2); at(T.CLUES[0] + 0.2, clink(3300), 0.7, 0.3); at(T.CLUES[0], shaped(1.1, 3000, 9000, [[0, 0], [0.3, 0.3], [1.1, 0]]), 0.4);
at(T.CLUES[1] + 0.3, metal(1500, 0.3), 0.5, 0.4); at(T.CLUES[1] + 0.4, creak(0.5, 110), 0.5); at(T.CLUES[1] + 0.52, wood(170), 0.9, 0.3); at(T.CLUES[1] + 0.8, wood(190), 0.4, 0.3);
at(T.CLUES[2] + 0.05, creak(0.9, 44), 1.6);
// the act goes up and comes down
at(T.RAISE + 0.05, paper(), 1); at(T.RAISE + 0.4, paper(), 0.7); at(T.RAISE, rise(T.SLAM - T.RAISE - 0.05, 200, 3000), 0.5); at(T.SLAM - 0.24, whoosh(0.24), 1.1);
boom(T.SLAM, 1.4); at(T.SLAM, wood(88), 1.8); at(T.SLAM, paper(), 1.6); flutter(T.SLAM + 0.05, 14, 0.5, 0.8);
at(T.SLAM + 0.34, clink(2700), 0.9, -0.5); at(T.SLAM + 0.41, clink(3100), 0.5, -0.5); at(T.SLAM + 0.5, clink(2900), 0.24, -0.5); at(T.SLAM + 0.36, wood(150), 1.1, 0.6);
// the chair: a long groan of iron, then it stops
at(T.TURN, creak(T.CAT - T.TURN, 34), 1.1); at(T.TURN + 0.15, creak(0.8, 51), 0.5, 0.3); at(T.TURN, shaped(T.CAT - T.TURN, 60, 300, [[0, 0], [0.7, 1], [T.CAT - T.TURN, 0.4]]), 0.7);
for (let i = 0; i < 11; i += 1) at(T.TURN + 0.1 + (i / 11) ** 0.8 * 0.9, click(), 0.9, 0.2);
at(T.CAT, thud(1), 1); at(T.CAT + 0.02, metal(240, 0.6), 0.4); at(T.CAT + 0.3, creak(0.3, 60), 0.3);
// he says it himself
const meow = tone([[560, 1], [1120, 0.7], [1680, 0.5], [2240, 0.26], [2800, 0.12]], 0.62, 0.09, 0.3, 0.82);
at(T.CAT + 0.85, meow, 0.5);
at(T.RUB - 0.5, creak(0.2, 80), 0.4); at(T.RUB - 0.45, whoosh(0.5), 0.6); at(T.RUB + 0.02, thud(0.5), 0.6);
for (const d of [0.18, 0.42, 0.66, 0.9]) at(T.RUB + d, thud(0.2), 0.4, 0.5 - d * 0.6);
at(T.RUB + 1, purr(60), 0.75, -0.2);
for (let s = T.RUB + 0.4, n = 0; s < T.PART1_END + 60; s += 1, n += 1) at(s, wood(n % 2 ? 820 : 960), 0.12, 0.5);
save(tr, `${process.argv[2]}/bureau-final-1.aac`);

// part 2 has a script of its own: bureau-final-2.mjs
