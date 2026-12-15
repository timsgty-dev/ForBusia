// The things heard in «Последний рейс»: node scripts/film-sounds/tram.mjs src/assets/quest/theme/tram-sounds.aac
// The seconds come from the film itself.
import { CUTS, DARK, FILM_END, HIT, INSIDE, LAST, MIRROR, PASS_HITS, QUIET, RISE, SEAT, STAMP, WALK } from "../../src/lib/tramFilm/times.ts";
import { blip, noise, put, reseed, rise, save, shaped, SR, swell, tone, track } from "./kit.mjs";

reseed(9157);
const b = track(FILM_END + 1.5);
const LAMPS = [7.39, 8.1, 8.65, 10.18, 10.76, 11.24, 11.71];
const bell = () => tone([[1320, 1], [2640, 0.5], [3960, 0.25]], 1.4, 0.003, 0.45);
const clack = () => noise(0.1, 400, 2500, 0.002, 0.02);
const step = (soft = 1) => noise(0.16, 150, 1400 * soft, 0.01, 0.05);

// the street: wind, the tram comes out of the snow, its bell
put(b, 0, shaped(INSIDE, 30, 220, [[0, 0.05], [3, 0.6], [INSIDE, 0.9]]), 0.5);
put(b, 0, swell(4, 150, 900), 0.22);
put(b, 1.0, bell(), 0.35, 0.1);
put(b, 1.4, bell(), 0.3, 0.1);
// the car: a low rumble and the joints of the rails
put(b, INSIDE, shaped(DARK - INSIDE, 30, 160, [[0, 0.7], [DARK - INSIDE - 0.2, 0.6], [DARK - INSIDE, 0]]), 0.4);
for (let at = INSIDE + 0.1; at < DARK - 0.3; at += 0.77) {
  put(b, at, clack(), 0.3, -0.3);
  put(b, at + 0.13, clack(), 0.26, 0.3);
}
// the lamps blink: an electric buzz, and the hat is there
put(b, 6.25, noise(0.36, 90, 400, 0.002, 0.3).map((v, i) => v * (Math.sin(i / 90) > 0 ? 1 : 0.2)), 0.35);
// a street lamp passes the mirror on each hit
for (const at of LAMPS) put(b, at - 0.15, swell(0.75, 300, 3000), 0.2, 0.6);
put(b, MIRROR, swell(0.6, 200, 900), 0.15);
// the quick cuts: the leather of the glove, the machine, the button, the seat
put(b, CUTS[0], noise(0.3, 400, 3000, 0.02, 0.1), 0.35, -0.2);
put(b, CUTS[1] + 0.05, noise(0.25, 1500, 6000, 0.01, 0.06), 0.3);
put(b, CUTS[1] + 0.3, tone([[700, 1], [1400, 0.3]], 0.22, 0.002, 0.09), 0.3);
put(b, CUTS[2] + 0.15, tone([[988, 1]], 0.5, 0.002, 0.25), 0.3, 0.2);
put(b, CUTS[2] + 0.4, tone([[784, 1]], 0.7, 0.002, 0.3), 0.28, 0.2);
put(b, CUTS[3], noise(0.4, 200, 1200, 0.03, 0.15), 0.35);
// the lights go out: the power drops
put(b, DARK, tone([[110, 1], [55, 0.6]], 0.9, 0.002, 0.3, 0.35), 0.7);
put(b, DARK, noise(0.06, 1500, 6000, 0.001, 0.02), 0.4);
// the door: a hiss, the wind of the street, his steps in the snow, the door shuts
put(b, DARK + 0.4, swell(0.8, 2000, 7000), 0.3);
put(b, DARK + 0.5, swell(2.2, 200, 1200), 0.25, -0.2);
for (const at of [DARK + 1.0, DARK + 1.3, DARK + 1.6, DARK + 1.9]) put(b, at, step(0.8), 0.28, 0.1);
put(b, DARK + 2.5, swell(0.5, 2000, 7000), 0.25);
put(b, DARK + 2.95, noise(0.2, 60, 500, 0.002, 0.07), 0.55);
// the climb to the drop
put(b, RISE, rise(HIT - RISE, 300, 6000), 0.35);
// the drop: a boom, the tram rushes past, a window whooshes on each hit
put(b, HIT, tone([[60, 1], [90, 0.5]], 1.3, 0.002, 0.4, 0.6), 0.9);
put(b, HIT, noise(0.5, 300, 6000, 0.002, 0.12), 0.6);
const passN = Math.round(SR * 5.5);
const roar = shaped(5.5, 40, 900, [[0, 1], [3.8, 0.8], [5.5, 0]]);
for (let i = 0; i < passN; i += 1) {
  // the tram goes from left to right
  const p = i / passN;
  b[0][Math.round(HIT * SR) + i] += roar[i] * 0.55 * (1 - p);
  b[1][Math.round(HIT * SR) + i] += roar[i] * 0.55 * (0.3 + p);
}
PASS_HITS.forEach((at, i) => {
  put(b, at - 0.05, swell(0.35, 800, 5000), 0.2, -0.8 + i * 0.18);
  if (i % 2 === 0) put(b, at, noise(0.12, 3000, 9000, 0.001, 0.03), 0.18, 0.2);
});
// the stop: the tram far off, his small quick steps, the wind
put(b, WALK + 0.3, bell(), 0.1, 0.3);
put(b, WALK, swell(SEAT - WALK + 0.5, 200, 1200), 0.22);
for (let at = WALK + 0.3, i = 0; at < WALK + 3.1; at += 0.27, i += 1) put(b, at, step(), 0.24 * (1 - i / 14), 0.1);
// the empty seat: the car goes on, the rails slow down
put(b, SEAT, shaped(LAST - SEAT, 30, 160, [[0, 0.7], [LAST - SEAT, 0.3]]), 0.35);
for (const [at, g] of [[SEAT + 0.2, 0.3], [SEAT + 1.0, 0.25], [SEAT + 1.9, 0.2]]) {
  put(b, at, noise(0.1, 400, 2500, 0.002, 0.02), g, -0.3);
  put(b, at + 0.16, noise(0.1, 400, 2500, 0.002, 0.02), g * 0.9, 0.3);
}
// the last hit, then the quiet: the paper, and the stamp comes down
put(b, LAST, tone([[70, 1]], 1.0, 0.002, 0.3, 0.7), 0.7);
put(b, LAST, noise(0.3, 1500, 6000, 0.005, 0.08), 0.35);
put(b, QUIET + 0.2, noise(0.5, 1500, 7000, 0.05, 0.15), 0.15);
put(b, STAMP + 0.18, tone([[85, 1], [170, 0.3]], 0.7, 0.002, 0.12, 0.8), 1);
put(b, STAMP + 0.18, noise(0.12, 600, 5000, 0.001, 0.03), 0.6);
// the picture breaks into squares for a blink: in the mirror, and on him in the drop
put(b, 10.2, blip(), 0.35, 0.1);
put(b, PASS_HITS[6], blip(), 0.3, 0.2);
save(b, process.argv[2] || "tram-sounds.aac");
