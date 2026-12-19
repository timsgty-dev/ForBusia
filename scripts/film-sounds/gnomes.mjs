// The things heard in «Гномы гадают»: node scripts/film-sounds/gnomes.mjs src/assets/quest/theme/gnomes-sounds.aac
// The seconds come from the film itself; its music (gnomes-theme.aac) plays over it.
// The words are recorded apart (voice/gnomes): here the crowd only mumbles behind them, in a made-up gnome language.
import {
  ANSWER, BOOK, BOOK_OPENS, BREAK, CANDLES, CITY, COIN_FALLS, CUP, DIVE, DOOR_UP, DOORS, EMPTY, FILM_END, GROW, HEAVE, HER, KNOCK, LAST_DOOR, LIFT, NEAR, PAIR,
  PAPA, PHOTO_DIES, SHOUT, SLIDE, SMILE, STAMP, STAMP_BURNS, STEP, SWIRL, THRONE, TIP, TURN, BOOT, CAKE, WALL,
} from "../../src/lib/gnomesFilm/times.ts";
import { SR, band, noise, put, reseed, rise, save, shaped, swell, tone, track } from "./kit.mjs";

let r = 11;
const chance = () => ((r = (r * 16807) % 2147483647) / 2147483647);
const between = (a, b) => a + chance() * (b - a);

reseed(1219);
const b = track(FILM_END + 2);
const clink = () => tone([[3150, 1], [4720, 0.5], [6200, 0.25]], 0.5, 0.001, 0.14);
const thud = (k = 1) => tone([[52, 1], [78, 0.6], [104, 0.3]], 1.1, 0.002, 0.28 * k, 0.8);

/* ---------- gnome talk: a buzzing voice through two moving formants ---------- */

const VOWELS = [[730, 1090], [570, 840], [300, 870], [440, 1020], [530, 1840], [390, 1990]];
/** One word of 2–4 syllables; `up` ends it like a question. */
function word(pitch, syllables, speed = 1, up = 0) {
  const one = 0.13 / speed;
  const n = Math.round(SR * one * syllables);
  const buzz = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i += 1) {
    const p = i / n;
    const f = pitch * (1 + 0.12 * Math.sin(p * Math.PI * syllables) + up * p * p * 0.5 - 0.1 * p);
    phase = (phase + f / SR) % 1;
    buzz[i] = (1 - 2 * phase) * 0.6;
  }
  const out = new Float32Array(n);
  for (let s = 0; s < syllables; s += 1) {
    const [f1, f2] = VOWELS[Math.floor(chance() * VOWELS.length)];
    const from = Math.round((s * n) / syllables);
    const to = Math.round(((s + 1) * n) / syllables);
    const piece = buzz.slice(from, to);
    const a = band(piece, f1 * 0.8, f1 * 1.25);
    const c = band(piece, f2 * 0.85, f2 * 1.18);
    for (let i = 0; i < piece.length; i += 1) {
      const p = i / piece.length;
      out[from + i] = (a[i] + c[i] * 0.55) * Math.min(1, p * 7) * Math.min(1, (1 - p) * 4);
    }
  }
  return out;
}
/** Someone talks from a to z. */
function talk(a, z, pitch, gain, pan, speed = 1) {
  for (let at = a; at < z; ) {
    const n = 1 + Math.floor(chance() * 4);
    const w = word(pitch * between(0.92, 1.12), n, speed, chance() > 0.7 ? 1 : 0);
    if (at + w.length / SR > z) break;
    put(b, at, w, gain * between(0.7, 1.1), pan);
    at += w.length / SR + between(0.03, 0.28) / speed;
  }
}

/* ---------- 1. the café in the photo, and the chair ---------- */

put(b, 0, shaped(PHOTO_DIES + 2.4, 250, 1600, [[0, 0], [0.8, 0.11], [PHOTO_DIES, 0.09], [PHOTO_DIES + 0.9, 0.03], [PHOTO_DIES + 2.3, 0]]), 1);
for (const [at, pan] of [[0.5, 0.2], [0.95, 0.2], [1.4, 0.2], [3.3, -0.6], [4.5, 0.6]]) put(b, at, clink(), 0.14, pan);
// the lights of the photo go out one by one
for (const at of [PHOTO_DIES, PHOTO_DIES + 0.8, PHOTO_DIES + 1.6]) {
  put(b, at, noise(0.05, 60, 900, 0.001, 0.03), 0.7);
  put(b, at, tone([[60, 1]], 0.5, 0.002, 0.16), 0.35);
}
// wood cracks and stretches
for (let at = GROW; at < THRONE + 0.6; at += between(0.09, 0.3)) {
  put(b, at, noise(between(0.03, 0.12), 180, between(900, 2600), 0.001, 0.03), between(0.25, 0.6), between(-0.5, 0.5));
  put(b, at, tone([[between(90, 240), 1]], 0.3, 0.02, 0.1, between(0.6, 1.6)), 0.14, between(-0.4, 0.4));
}
put(b, GROW, rise(THRONE - GROW, 40, 160), 0.6);
put(b, THRONE, thud(1.6), 0.7);

/* ---------- 2. candles and the argument ---------- */

CANDLES.forEach((at, i) => {
  put(b, at, swell(0.5, 300, 3800), 0.4, [-0.5, 0.5, 0][i]);
  put(b, at, thud(), 0.6);
});
// many of them at once, louder and louder; then nothing at all
put(b, CANDLES[0], shaped(SHOUT - CANDLES[0], 220, 900, [[0, 0], [1, 0.06], [12, 0.14], [SHOUT - CANDLES[0], 0.24]]), 1);
for (const [pitch, pan, from, gain] of [
  [118, -0.8, 13.9, 0.16], [176, 0.7, 14.4, 0.15], [96, 0.35, 15, 0.17], [214, -0.4, 16, 0.13], [142, 0.95, 18, 0.15],
  [250, -0.95, 21, 0.12], [108, -0.15, 23, 0.18], [190, 0.5, 25, 0.16], [132, -0.6, 27.5, 0.22], [226, 0.15, 28.2, 0.2],
]) talk(from, SHOUT - 0.12, pitch, gain, pan, 1 + (from > 24 ? 0.25 : 0));
// laughter at «влюбился»
for (let k = 0; k < 9; k += 1) put(b, 27.35 + k * 0.14, word(between(150, 230), 1, 1.7), 0.3, between(-0.8, 0.8));
// mugs and fists on the table
for (const at of [17.5, 20.65, 24.15, 28.7, 29.6, 30.2, 30.7]) put(b, at, noise(0.08, 60, 700, 0.001, 0.05), 0.5, between(-0.7, 0.7));

/* ---------- 3. «Тишина!» ---------- */

// a fist; the shout itself is recorded
put(b, SHOUT, thud(2.2), 1.3);
put(b, SHOUT, noise(0.1, 60, 1400, 0.001, 0.07), 1.1);
// a coin rolls and lies down
for (let k = 0, at = SHOUT + 0.5, gap = 0.17; at < COIN_FALLS + 0.2 && k < 40; k += 1) {
  put(b, at, tone([[4200, 1], [6350, 0.6], [8100, 0.3]], 0.12, 0.001, 0.03), 0.16, 0.4 - k * 0.02);
  at += gap;
  gap = Math.max(0.028, gap * 0.87);
}
put(b, SLIDE, thud(1.5), 0.5);
for (const at of [SLIDE + 1.1, SLIDE + 2]) put(b, at, tone([[170, 1], [255, 0.5]], 0.6, 0.15, 0.2, 1.5), 0.07, 0.4);
// his banner: the velvet runs down from its rod, snaps and sways; the rod rings a little
put(b, PAPA - 0.28, swell(0.3, 300, 2600), 0.5, 0.5);
put(b, PAPA, noise(0.09, 90, 1500, 0.001, 0.05), 1, 0.4);
put(b, PAPA, thud(1.2), 0.5);
put(b, PAPA + 0.03, tone([[830, 1], [1990, 0.4]], 0.5, 0.002, 0.12), 0.07, 0.5);
for (const [d, g] of [[0.26, 0.16], [0.56, 0.08]]) put(b, PAPA + d, swell(0.22, 200, 1300), g, 0.5);

/* ---------- 4. the cup and the grounds ---------- */

const china = (k = 1) => tone([[780 * k, 1], [1270 * k, 0.7], [2890 * k, 0.4]], 0.9, 0.001, 0.22);
// two of them carry it: quick boots, the coffee laps, it is put down on the saucer
for (let at = CUP, k = 0; at < CUP + 1.5; at += 0.15, k += 1) put(b, at, noise(0.06, 110, 900, 0.002, 0.03), 0.28, -0.7 + (at - CUP) * 0.5 + (k % 2 ? 0.1 : -0.1));
for (const d of [0.3, 0.85, 1.35]) put(b, CUP + d, swell(0.4, 260, 1300), 0.1, -0.3);
put(b, CUP + 1.75, china(1.15), 0.2);
put(b, CUP + 1.75, noise(0.05, 300, 3000, 0.001, 0.03), 0.4);
// the book comes up behind the table and its cover flies over
put(b, BOOK - 0.4, swell(0.45, 200, 1600), 0.25);
put(b, BOOK, noise(0.08, 70, 900, 0.001, 0.05), 0.7);
put(b, BOOK_OPENS, swell(0.6, 500, 4200), 0.3);
put(b, BOOK_OPENS + 0.5, noise(0.05, 200, 3500, 0.001, 0.03), 0.45);
// three rounds: the coffee runs round the side, from ear to ear; they murmur to it all together
for (let k = 0; k < 9; k += 1) {
  const at = SWIRL + k * ((HEAVE - 0.3 - SWIRL) / 9);
  put(b, at, swell(0.5, 320, 1700), 0.17, Math.sin(k * 2.1) * 0.7);
}
const murmur = (from, beats) => {
  for (const [d, syllables] of beats) {
    for (const [pitch, pan, late] of [[104, -0.5, 0], [139, 0.45, 0.02], [186, 0.05, 0.035]]) put(b, from + d + late, word(pitch * (1 - d * 0.05), syllables, 1.05), 0.34, pan);
  }
};
murmur(42.85, [[0, 2], [0.42, 2], [0.84, 1], [1.0, 2]]);
murmur(44.55, [[0, 2], [0.32, 1], [0.55, 1], [0.78, 3]]);
// «and one, and two», and it is in the air
for (const [d, k] of [[0.1, 1], [0.55, 1.12]]) {
  for (const [pitch, pan] of [[112, -0.4], [150, 0.4]]) put(b, HEAVE + d, word(pitch * k, 1, 0.8, 0.6), 0.24, pan);
  put(b, HEAVE + d + 0.34, china(1.1), 0.12 * k);
}
for (const [pitch, pan] of [[130, -0.4], [176, 0.4]]) put(b, TIP - 0.66, word(pitch, 1, 0.6, 1.4), 0.3, pan);
put(b, TIP - 0.6, swell(0.6, 240, 2400), 0.5);
put(b, TIP - 0.3, swell(0.36, 350, 1900), 0.4);
put(b, TIP, noise(0.09, 120, 5000, 0.001, 0.05), 1);
put(b, TIP, china(), 0.45);
put(b, TIP, thud(1.4), 0.7);
put(b, TIP + 0.02, noise(0.5, 500, 3600, 0.004, 0.14), 0.4);
// it dances on its rim, quicker and quieter, as in the picture: the rim knocks when the swing passes the middle
for (let k = 1; k < 24; k += 1) {
  const d = (-17 + Math.sqrt(17 * 17 + 64 * k * Math.PI)) / 32;
  const loud = Math.exp(-d * 3.4);
  if (loud < 0.05) break;
  put(b, TIP + d, china(1.05 + (k % 2) * 0.06), 0.26 * loud, k % 2 ? 0.2 : -0.2);
  put(b, TIP + d, noise(0.03, 900, 6000, 0.001, 0.012), 0.5 * loud, k % 2 ? 0.2 : -0.2);
}
// drops fall on the table, then it only drips; somebody knocks on the bottom
for (const d of [0.42, 0.5, 0.56, 0.63, 0.75, 1.35]) put(b, TIP + d, tone([[between(500, 1100), 1]], 0.12, 0.002, 0.03, 1.7), 0.14, between(-0.7, 0.7));
for (const at of KNOCK) {
  put(b, at, tone([[620, 1], [1480, 0.5]], 0.2, 0.001, 0.05), 0.4, -0.1);
  put(b, at, noise(0.03, 200, 2400, 0.001, 0.015), 0.5, -0.1);
}
// it comes off with a smack and a ring, and all of them breathe in
put(b, LIFT, shaped(0.26, 500, 2600, [[0, 0], [0.22, 0.3], [0.26, 0]]), 1);
put(b, LIFT + 0.22, tone([[240, 1]], 0.16, 0.001, 0.05, 2.6), 0.5);
put(b, LIFT + 0.24, china(1.3), 0.2);
put(b, LIFT + 0.5, swell(1.1, 700, 3600), 0.22);
// the strips of the book fall in; everybody jumps
for (const at of [BOOT, CAKE, CAKE + 1.15]) {
  put(b, at + 0.15, swell(0.2, 1200, 7000), 0.35);
  put(b, at + 0.4, noise(0.09, 90, 700, 0.001, 0.05), 0.5);
}
// the sand: always moving, rushing into every figure
put(b, TIP + 0.1, shaped(BREAK + 1.2 - TIP, 2600, 9500, [
  [0, 0.16], [1.5, 0.07], [DIVE - TIP - 0.3, 0.05], [DIVE - TIP, 0.16], [BOOT - TIP, 0.06], [CITY - TIP, 0.12], [DOORS - TIP, 0.05],
  [LAST_DOOR - TIP, 0.03], [DOOR_UP - TIP - 0.5, 0.12], [DOOR_UP - TIP + 1, 0.03], [BREAK - TIP - 0.2, 0.03], [BREAK - TIP, 0.22], [BREAK + 1.1 - TIP, 0],
]), 1);
put(b, DIVE, swell(1.2, 120, 2400), 0.6);
for (const at of [BOOT, CAKE, CITY]) put(b, at - 0.25, swell(0.5, 1500, 8000), 0.4);
// doors go by on both sides, faster and faster
for (let at = DOORS + 0.3, gap = 0.75, k = 0; at < LAST_DOOR; k += 1) {
  put(b, at, swell(0.34, 90, 900), 0.4, k % 2 ? 0.8 : -0.8);
  at += gap;
  gap = Math.max(0.16, gap * 0.88);
}
for (const at of [LAST_DOOR + 0.4, LAST_DOOR + 2.4]) put(b, at, tone([[210, 1], [316, 0.6]], 1.3, 0.4, 0.5, 1.7), 0.1);
put(b, DOOR_UP, thud(2.4), 1.1);
put(b, DOOR_UP, noise(0.12, 50, 900, 0.001, 0.09), 0.9);

/* ---------- 5. the reporter ---------- */

// the candles go out from the edges to the middle
for (let k = 0; k < 6; k += 1) put(b, BREAK + 0.15 + k * 0.3, noise(0.22, 700, 5200, 0.01, 0.07), 0.24, (k % 2 ? 1 : -1) * (1 - k * 0.15));
// all of them turn round; his notebook snaps shut
put(b, TURN, swell(0.6, 400, 2600), 0.2);
put(b, TURN + 1.15, noise(0.035, 500, 6000, 0.001, 0.015), 0.9, 0.1);
put(b, STEP, thud(1.8), 0.9);
put(b, STEP, noise(0.14, 90, 800, 0.003, 0.06), 0.5);
// one heart
for (const at of [NEAR + 0.3, NEAR + 1.35, NEAR + 2.1]) {
  put(b, at, tone([[46, 1], [70, 0.4]], 0.3, 0.005, 0.08), 0.8);
  put(b, at + 0.2, tone([[42, 1], [64, 0.4]], 0.3, 0.005, 0.08), 0.55);
}
put(b, HER, thud(2.6), 1.2);
put(b, STAMP, thud(2.2), 1.3);
put(b, STAMP, noise(0.07, 80, 2600, 0.001, 0.05), 1.2);
// the newspaper slaps on the wall, the pencil goes in and shivers
put(b, STAMP, noise(0.12, 1200, 7500, 0.001, 0.05), 0.5, -0.4);
put(b, STAMP + 0.02, tone([[190, 1], [380, 0.4]], 0.45, 0.001, 0.11, 2.4), 0.3, -0.4);
put(b, STAMP_BURNS, swell(0.8, 900, 6000), 0.4);
put(b, PAIR, swell(0.9, 2600, 9500), 0.35);
put(b, ANSWER + 0.2, noise(0.3, 400, 1800, 0.1, 0.1), 0.1);
put(b, SMILE, thud(2.4), 1.1);
put(b, EMPTY + 0.4, shaped(2.6, 60, 260, [[0, 0], [0.8, 0.14], [2.6, 0]]), 1);
put(b, EMPTY + 1.5, noise(0.5, 600, 4200, 0.02, 0.14), 0.16);
put(b, WALL, swell(0.8, 200, 1500), 0.14);

save(b, process.argv[2]);
