// The things heard in «Одолжил»: node scripts/film-sounds/yadviga.mjs src/assets/quest/theme/yadviga-sounds.aac
// The seconds come from the film itself.
import {
  BOW, BURST, COMPARE, DARK, DROP, HOLD, JAR, LID, MUSIC_S, NOTE, PAST, REACH, ROOFS, SCREW, SHADOW, STILL,
} from "../../src/lib/yadvigaFilm/times.ts";
import { blip, noise, put, reseed, rise, save, shaped, swell, tone, track } from "./kit.mjs";

reseed(2208);
const b = track(MUSIC_S + 1);
const tick = (tock) => noise(0.05, tock ? 1800 : 2600, tock ? 5000 : 7000, 0.001, 0.012);
const step = (soft = 1) => noise(0.18, 120, 900 * soft, 0.01, 0.05);
const rustle = (s) => swell(s, 1500, 7000);
const ratchet = (s, rate) => {
  const out = noise(s, 2000, 7000, 0.002, 1);
  return out.map((v, i) => v * (Math.sin((i / 44100) * rate * Math.PI * 2) > 0.6 ? 1 : 0.05));
};
const snore = (loud) => shaped(1.1, 60, 500 + loud * 400, [[0, 0], [0.5, 1], [0.8, 0.6], [1.1, 0]]);
const shimmer = (s) => {
  // the gold light: small bells, high and soft
  const out = new Float32Array(Math.round(44100 * s));
  [1568, 2093, 2637, 3136, 3951].forEach((f, k) => {
    const one = tone([[f, 1]], s - k * 0.12, 0.01, 0.5);
    for (let i = 0; i < one.length; i += 1) out[i + Math.round(k * 0.12 * 44100)] += one[i] * 0.3;
  });
  return out;
};

// the clock: loud in the warm kitchen, quieter in the dark, every beat
for (let second = 0; second < MUSIC_S; second += 1) {
  const loud = second < DARK ? 0.5 : second < NOTE ? 0.22 : second < BURST ? 0.12 : second >= STILL ? 0.22 : 0;
  if (loud) put(b, second, tick(second % 2 === 1), loud, 0.5);
}
// the room: a low hum, the wind in the gap of the window
put(b, 0, shaped(MUSIC_S, 200, 700, [[0, 0.03], [MUSIC_S, 0.03]]), 1);
put(b, 0, shaped(MUSIC_S, 300, 2500, [[0, 0.04], [DARK, 0.04], [DARK + 1, 0.09], [BURST, 0.09], [BURST + 0.4, 0.3], [STILL, 0.08], [STILL + 2, 0.03], [MUSIC_S, 0.03]]), 1, -0.5);
// Yadviga snores in her armchair
for (const [at, loud] of [[2.7, 0.3], [6.9, 0.2], [BOW + 0.1, 1], [15.1, 0.25], [STILL + 0.8, 0.25]]) put(b, at, snore(loud), 0.25 + loud * 0.35, -0.6);
// the lamp goes out
put(b, DARK - 0.04, noise(0.03, 2000, 8000, 0.001, 0.006), 0.9, 0.2);
// soft steps of somebody careful
for (const [at, pan] of [[SHADOW + 0.2, -0.6], [SHADOW + 0.8, -0.4], [6.4, -0.2], [PAST + 0.1, 0.1], [PAST + 0.7, 0.3]]) put(b, at, step(0.8), 0.4, pan);
// the lid: four turns of the thread, a little pop of air, the gold light
for (let i = 0; i < 4; i += 1) put(b, LID + 0.45 + i * 0.5, ratchet(0.36, 38), 0.45, 0.1);
put(b, NOTE - 0.65, noise(0.05, 2500, 8000, 0.001, 0.01), 0.4);
put(b, NOTE - 0.7, shimmer(2.2), 0.35, 0.1);
// the bow: the coat rustles; he takes the light: it goes up and into his pocket
put(b, BOW + 0.2, rustle(0.6), 0.35, -0.2);
put(b, REACH + 0.3, step(0.8), 0.35, 0.3);
put(b, REACH + 0.5, rise(HOLD - REACH - 0.6, 1500, 7000), 0.2, -0.3);
put(b, HOLD - 0.2, shimmer(1.2), 0.25, -0.5);
// the folded note in his fingers, then into the jar
put(b, HOLD + 0.2, rustle(0.35), 0.4);
put(b, DROP, swell(0.4, 900, 3000), 0.12);
put(b, DROP + 0.48, tone([[2400, 1], [3700, 0.4]], 0.4, 0.001, 0.12), 0.3);
put(b, DROP + 0.5, noise(0.05, 300, 2000, 0.001, 0.02), 0.5);
// the lid back on, softly
put(b, SCREW + 0.45, noise(0.04, 2500, 8000, 0.001, 0.008), 0.4);
for (let i = 0; i < 3; i += 1) put(b, SCREW + 0.6 + i * 0.32, ratchet(0.26, 40), 0.35, -0.1);
// the window flies open: a knock, the gust, the curtain; Yadviga wakes with a breath
put(b, BURST - 0.02, noise(0.25, 60, 600, 0.002, 0.08), 0.9, -0.4);
put(b, BURST, swell(1.4, 400, 3000), 0.9, -0.2);
for (let i = 0; i < 5; i += 1) put(b, BURST + 0.15 + i * 0.17, rustle(0.16), 0.5 - i * 0.06, -0.3);
put(b, BURST + 0.35, swell(0.45, 500, 2500), 0.25, -0.6);
// the steps over the roofs, the jump, the landing; the gold trail rings
const from = ROOFS + 0.3;
const to = STILL - 0.3;
const middle = (from + to) / 2;
for (let at = from; at < to; at += 0.23) {
  if (Math.abs(at - middle) < 0.32) continue;
  put(b, at, step(), 0.4, -0.8 + ((at - from) / (to - from)) * 1.6);
}
put(b, middle - 0.32, swell(0.6, 600, 2400), 0.35);
put(b, middle + 0.32, step(), 0.7, 0.1);
put(b, ROOFS + 0.5, shimmer(2.5), 0.12);
// the note unfolds, the red words come, and a pencil rings the letters
put(b, JAR + 0.6, rustle(0.45), 0.7);
put(b, JAR + 1.05, rustle(0.45), 0.6);
put(b, COMPARE, swell(0.5, 800, 4000), 0.35);
for (let k = 0; k < 3; k += 1) put(b, COMPARE + 0.7 + k * 0.45, noise(0.32, 2500, 9000, 0.02, 0.15), 0.3, -0.2 + k * 0.2);
put(b, COMPARE + 2.2, tone([[220, 1], [330, 0.4]], 1.6, 0.01, 0.6), 0.25);
// the shadow, and him at the top of the jump, break into squares for a blink
put(b, BOW + (REACH - BOW) * 0.47, blip(0.11), 0.3, 0.2);
put(b, (ROOFS + 0.3 + STILL - 0.3) / 2 - 0.05, blip(), 0.28);
save(b, process.argv[2] || "yadviga-sounds.aac");
