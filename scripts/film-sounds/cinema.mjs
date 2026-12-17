// The things heard in «После титров»: node scripts/film-sounds/cinema.mjs src/assets/quest/theme/cinema-sounds.aac
// The seconds come from the film itself; its music (cinema-theme.aac) plays over it.
import {
  BEAM, BLACKOUT, BRIM, BURN, CITY, COUNT, DONE, DRIPS, DROP, FILM_END, GLITCHES, GRIN, GRIN_SHOWS, HUSH, LAST,
  BOARD, LEAVE, LIFT, TRAM_COMES, TRAM_GOES, TRAM_STOPS, LIGHTS_UP, NAPKIN, NO_WAY, OVER, PROJECT, RISE, SIP, STREET, TABLE, TRAM, UP, WINDOW, WORRY, WRITE,
} from "../../src/lib/cinemaFilm/times.ts";
import { blip, noise, put, reseed, rise, save, shaped, swell, tone, track } from "./kit.mjs";

let crackle = 7;
const chance = () => ((crackle = (crackle * 16807) % 2147483647) / 2147483647);

reseed(3105);
const b = track(FILM_END + 3);
const step = (soft = 1) => noise(0.16, 120, 900 * soft, 0.01, 0.05);
const clink = () => tone([[3150, 1], [4720, 0.5], [6200, 0.25]], 0.5, 0.001, 0.14);
const plop = () => tone([[620, 1], [930, 0.3]], 0.35, 0.002, 0.08, 0.45);

// the hall: a far murmur of people leaving, the credits' hum of the projector
put(b, 0.2, shaped(BLACKOUT - 0.2, 250, 1400, [[0, 0.05], [3, 0.06], [LIGHTS_UP, 0.07], [BLACKOUT - 0.3, 0.06], [BLACKOUT - 0.2, 0]]), 1, -0.2);
for (let at = 0.2; at < BLACKOUT; at += 1 / 24) put(b, at, noise(0.02, 1400, 5000, 0.001, 0.006), 0.06, 0.4);
for (const [at, pan] of [[1.4, -0.7], [2.2, 0.6], [3.6, -0.4], [5.1, 0.7], [7.0, -0.6], [8.8, 0.5]]) put(b, at, step(0.7), 0.15, pan);
// the lamps of the hall come up with a soft electric hum
put(b, LIGHTS_UP, tone([[100, 1], [200, 0.4]], 1.6, 0.2, 1.2), 0.08);
// she waves her twig arm: a dry little rustle
put(b, LIGHTS_UP + 0.5, noise(0.4, 1500, 6000, 0.04, 0.2), 0.08, -0.3);
// they get up: two seats fold up, snow creaks, and they hop to the aisle hand in hand
put(b, RISE + 0.9, noise(0.5, 300, 3000, 0.05, 0.2), 0.14, -0.2);
put(b, RISE + 1.6, noise(0.12, 90, 700, 0.002, 0.05), 0.5, -0.3);
put(b, RISE + 2.0, noise(0.12, 90, 700, 0.002, 0.05), 0.45, 0.3);
const crunch = () => noise(0.13, 600, 4200, 0.004, 0.06);
// six steps, as many as the rocks of their waddle in the film
for (let k = 0; k < 6; k += 1) {
  const at = UP + 0.1 + ((BLACKOUT - 0.05 - UP - 0.1) * (k + 1)) / 6.2;
  put(b, at, crunch(), 0.3, -0.1 - k * 0.1);
  put(b, at + 0.03, crunch(), 0.22, 0.1 - k * 0.1);
}

// every light goes out at once: a heavy switch, the hum is cut
put(b, BLACKOUT, noise(0.06, 40, 400, 0.001, 0.05), 1.0);
put(b, BLACKOUT, tone([[55, 1], [110, 0.5]], 1.2, 0.002, 0.5), 0.5);
put(b, BLACKOUT + 0.01, noise(0.03, 2000, 7000, 0.001, 0.01), 0.4, 0.3);
// silence, then the projector starts by itself: a motor winds up, the shutter rattles
put(b, BEAM - 0.5, rise(0.55, 200, 2400), 0.22);
put(b, BEAM, noise(0.05, 400, 4000, 0.001, 0.02), 0.6);
for (let at = BEAM; at < BURN; at += 1 / 24) {
  const ramp = Math.min(1, (at - BEAM) / 0.6);
  put(b, at, noise(0.02, 1200, 6000, 0.001, 0.006), 0.12 + 0.18 * ramp, 0.1);
}
put(b, BEAM, shaped(BURN - BEAM, 70, 300, [[0, 0], [0.5, 0.12], [BURN - BEAM, 0.14]]), 1);
// the leader: a beep on every number
for (const at of COUNT) put(b, at, tone([[1000, 1]], 0.14, 0.002, 0.06), 0.45);
// the film stops in the gate and burns: a crackle and a hiss into the drop
for (let at = BURN; at < DROP; at += 0.018) put(b, at, noise(0.015, 2000, 9000, 0.001, 0.005), 0.12 + chance() * 0.25, (chance() - 0.5) * 0.6);
put(b, BURN, swell(DROP - BURN + 0.1, 1500, 9000), 0.3);

// the drop: a deep hit under the music as the lamp comes on
put(b, DROP, tone([[48, 1], [96, 0.35]], 1.8, 0.004, 0.7), 0.7);
put(b, DROP + 0.02, noise(0.04, 2000, 8000, 0.001, 0.01), 0.4);

// the street: wind and the hush of snow
put(b, STREET, shaped(TABLE - STREET + 0.2, 250, 1800, [[0, 0.12], [TABLE - STREET, 0.1], [TABLE - STREET + 0.2, 0]]), 1, -0.3);
for (const [at, pan] of [[STREET + 0.7, -0.6], [STREET + 1.2, -0.5]]) put(b, at, step(0.5), 0.16, pan);
// a tram rushes past, its bell
put(b, TRAM - 0.5, swell(1.9, 80, 1600), 0.55, 0);
put(b, TRAM - 0.3, shaped(1.6, 40, 220, [[0, 0], [0.6, 0.35], [1.6, 0]]), 1);
put(b, TRAM - 0.4, tone([[1568, 1], [2350, 0.4]], 0.9, 0.002, 0.3), 0.14, 0.7);
put(b, TRAM - 0.15, tone([[1568, 1], [2350, 0.4]], 0.9, 0.002, 0.3), 0.12, 0.6);

// inside: a quiet room of cups and talk
// (it thins out while they talk and is gone in the silence before the name)
put(b, TABLE, shaped(FILM_END + 2 - TABLE, 250, 1600, [
  [0, 0.06], [NAPKIN - TABLE, 0.045], [WORRY - TABLE, 0.03], [GRIN - TABLE, 0.015], [HUSH - TABLE - 0.1, 0.01], [HUSH - TABLE, 0],
  [LIFT - TABLE - 0.3, 0], [LIFT - TABLE + 0.5, 0.045], [LEAVE - TABLE, 0.05], [FILM_END + 2 - TABLE, 0.02],
]), 1, 0.25);
for (let at = TABLE + 0.2; at < SIP - 0.1; at += (Math.PI * 2) / 4) put(b, at, clink(), 0.18, -0.1);
for (const [at, pan] of [[TABLE + 1.2, 0.8], [NAPKIN + 2.6, -0.7], [LIFT - 1.2, 0.6]]) put(b, at, clink(), 0.07, pan);
// he drinks: the cup leaves the saucer, a quiet sip, and it goes back
put(b, SIP + 0.25, clink(), 0.12);
put(b, SIP + 0.95, noise(0.35, 500, 3500, 0.05, 0.12), 0.08);
put(b, SIP + 1.95, tone([[2600, 1], [3900, 0.4]], 0.3, 0.001, 0.08), 0.14);

// the little one on the table: he shifts on his bronze feet, a dull metal knock
const knock = () => tone([[310, 1], [740, 0.4], [1230, 0.2]], 0.4, 0.002, 0.1);
for (const [at, v] of [[TABLE + 0.6, 0.12], [OVER + 1.4, 0.16], [WORRY + 0.3, 0.2], [NO_WAY + 0.2, 0.26], [NO_WAY + 2.6, 0.18]]) put(b, at, knock(), v, -0.4);
// behind the glass the wind presses on the window
put(b, WINDOW, shaped(WORRY - WINDOW + 0.5, 200, 1200, [[0, 0], [1, 0.1], [WORRY - WINDOW, 0.08], [WORRY - WINDOW + 0.5, 0]]), 1, -0.5);
// the lamp over the table swings and creaks
put(b, BRIM + 0.3, noise(0.6, 300, 1100, 0.15, 0.3), 0.12, 0.3);
put(b, BRIM + 2.7, noise(0.6, 280, 1000, 0.15, 0.3), 0.1, -0.3);
// he smiles: a low breath in the dark
put(b, GRIN_SHOWS, noise(0.9, 90, 600, 0.2, 0.5), 0.22);
// the name: a deep hit that shakes the floor, and a long tail
put(b, PROJECT, tone([[38, 1], [57, 0.5], [76, 0.3]], 3.5, 0.003, 1.6), 0.95);
put(b, PROJECT, noise(0.5, 40, 300, 0.002, 0.3), 0.8);
put(b, PROJECT + 0.01, noise(0.08, 2000, 9000, 0.001, 0.03), 0.5);
put(b, PROJECT + 0.05, swell(2.6, 3000, 200), 0.18);
// each letter lands like a stone slab (the same hits as LETTER_HITS in the film)
[0.5, 1.0, 1.24, 2.0, 2.24, 2.5, 3.0, 3.24].forEach((at, i) => {
  put(b, PROJECT + at, tone([[52 + i * 3, 1], [104 + i * 6, 0.3]], 0.9, 0.003, 0.3), 0.4);
  put(b, PROJECT + at, noise(0.12, 80, 1200, 0.001, 0.06), 0.35, (i - 3.5) * 0.12);
});
// the seal: two plates swing in and lock with a clang, then light hisses out of the seam
put(b, PROJECT + 3.55, rise(0.45, 300, 2500), 0.2);
put(b, PROJECT + 4.0, tone([[90, 1], [181, 0.6], [362, 0.35], [727, 0.2]], 2.4, 0.002, 0.9), 0.55);
put(b, PROJECT + 4.0, noise(0.3, 60, 900, 0.001, 0.15), 0.6);
put(b, PROJECT + 4.05, swell(1.4, 2000, 9000), 0.22);
put(b, PROJECT + 5.6, rise(0.4, 600, 6000), 0.25);
// over the city: high wind
put(b, CITY, shaped(LIFT - CITY + 0.3, 300, 2400, [[0, 0], [1.2, 0.14], [LIFT - CITY - 0.5, 0.12], [LIFT - CITY + 0.3, 0]]), 1, 0.1);
put(b, CITY + 0.2, swell(3, 400, 2600), 0.15, -0.4);

// the pen on the napkin: short strokes
for (let at = WRITE; at < DONE - 0.3; at += 0.17) {
  put(b, at, noise(0.12, 2500, 8500, 0.01, 0.05), 0.12 + (Math.floor(at * 7) % 3) * 0.04, 0.2);
}
put(b, NAPKIN + 0.1, swell(0.5, 900, 3500), 0.15, 0.4);
put(b, DONE + 0.1, noise(0.05, 400, 2500, 0.001, 0.02), 0.3, 0.3);

// the cup is lifted, slowly: porcelain on paper, a drop lets go and lands
put(b, LIFT + 0.15, noise(0.25, 500, 3000, 0.02, 0.08), 0.3);
put(b, LIFT + 0.1, shaped(1.8, 60, 400, [[0, 0], [1, 0.12], [1.8, 0]]), 1);
put(b, LIFT + 1.77, plop(), 0.35);
// the drops on the napkin, the last one the heaviest
DRIPS.forEach((at, i) => {
  put(b, at - 0.25, rise(0.25, 1500, 6000), 0.06);
  put(b, at, plop(), 0.35 + i * 0.12, (i - 1) * 0.3);
  put(b, at, noise(0.2, 300, 2500, 0.002, 0.06), 0.2 + i * 0.08);
});

// he leaves: chair, steps, the bell of the door, the door, a gust of the street
put(b, LEAVE + 0.1, noise(0.3, 120, 900, 0.01, 0.12), 0.4, -0.2);
for (let k = 0; k < 5; k += 1) put(b, LEAVE + 0.5 + k * 0.42, step(1 - k * 0.12), 0.35 - k * 0.05, 0.1);
put(b, LEAVE + 1.6, tone([[2093, 1], [2637, 0.6], [3136, 0.4]], 1.6, 0.002, 0.5), 0.22, 0.5);
put(b, LEAVE + 1.75, tone([[2349, 1], [2960, 0.5]], 1.4, 0.002, 0.45), 0.16, 0.5);
put(b, LEAVE + 1.7, shaped(1.8, 400, 3000, [[0, 0.12], [1.8, 0]]), 1, 0.4);
// the door stays open: the street comes in, the wind, the door creaking on its hinge
put(b, LEAVE + 2.0, shaped(FILM_END - LEAVE - 2, 200, 2400, [[0, 0], [0.4, 0.13], [3, 0.1], [FILM_END - LEAVE - 2, 0.05]]), 1, 0.4);
for (let k = 0; k < 5; k += 1) put(b, LEAVE + 2.6 + k * 1.6 + chance() * 0.4, tone([[180 + chance() * 60, 1], [260, 0.4]], 0.5, 0.08, 0.3, 1.3), 0.05, 0.5);
// his steps on the snow of the pavement, muffled, further away
for (let k = 0; k < 4; k += 1) put(b, LEAVE + 2.5 + k * 0.38, step(0.7 - k * 0.1), 0.2 - k * 0.03, 0.4);
// the tram: comes in with a rumble, rails squeal as it brakes, the bell
put(b, TRAM_COMES - 0.4, shaped(TRAM_STOPS - TRAM_COMES + 0.8, 35, 240, [[0, 0], [0.8, 0.3], [TRAM_STOPS - TRAM_COMES + 0.3, 0.28], [TRAM_STOPS - TRAM_COMES + 0.8, 0.05]]), 1, 0.7);
put(b, TRAM_COMES, swell(TRAM_STOPS - TRAM_COMES, 100, 1400), 0.3, 0.6);
put(b, TRAM_STOPS - 0.9, tone([[3100, 1], [3650, 0.5]], 0.9, 0.1, 0.4, 0.92), 0.05, 0.3);
put(b, TRAM_COMES + 0.5, tone([[1568, 1], [2350, 0.4]], 0.9, 0.002, 0.3), 0.14, 0.6);
put(b, TRAM_COMES + 0.75, tone([[1568, 1], [2350, 0.4]], 0.9, 0.002, 0.3), 0.12, 0.5);
// it stands humming; the doors hiss open, and shut
put(b, TRAM_STOPS, shaped(TRAM_GOES - TRAM_STOPS, 80, 160, [[0, 0.05], [TRAM_GOES - TRAM_STOPS, 0.05]]), 1, 0.1);
put(b, TRAM_STOPS + 0.2, noise(0.45, 1500, 7000, 0.01, 0.3), 0.14, 0.1);
put(b, TRAM_STOPS + 0.6, noise(0.06, 200, 1200, 0.001, 0.05), 0.2, 0.1);
put(b, BOARD + 0.3, noise(0.08, 150, 900, 0.001, 0.06), 0.15, 0.1);
put(b, TRAM_GOES - 0.6, noise(0.45, 1500, 7000, 0.01, 0.3), 0.12, 0.1);
put(b, TRAM_GOES - 0.2, noise(0.06, 200, 1200, 0.001, 0.05), 0.2, 0.1);
// and it leaves, two rings, the hum rising and fading away to the left
put(b, TRAM_GOES - 0.1, tone([[1568, 1], [2350, 0.4]], 0.9, 0.002, 0.3), 0.12, 0);
put(b, TRAM_GOES + 0.15, tone([[1568, 1], [2350, 0.4]], 0.9, 0.002, 0.3), 0.1, -0.1);
put(b, TRAM_GOES, shaped(4, 35, 260, [[0, 0.05], [1.2, 0.3], [4, 0]]), 1, -0.5);
put(b, TRAM_GOES, rise(2.2, 120, 700), 0.07, -0.4);

// he breaks into squares for a blink
for (const at of GLITCHES) put(b, at, blip(0.12), 0.3);
// the last look: one low warm note
put(b, LAST + 1.2, tone([[220, 1], [330, 0.4], [440, 0.2]], 3, 0.6, 1.6), 0.08);

// life around them: people brushing past close to the lens, a waiter, trams outside
const whoosh = () => swell(0.7, 300, 3200);
for (const [at, pan] of [[STREET + 1.5, -0.5], [TABLE + 2.75, -0.6], [WINDOW + 3.2, 0.6]]) {
  put(b, at - 0.35, whoosh(), 0.3, pan);
  put(b, at - 0.2, step(0.9), 0.25, pan);
  put(b, at + 0.15, step(0.8), 0.2, pan);
}
for (const at of [WORRY + 1.6, NO_WAY + 0.8]) {
  put(b, at, shaped(1.8, 40, 260, [[0, 0], [0.8, 0.18], [1.8, 0]]), 1, 0.3);
  put(b, at + 0.5, tone([[1568, 1], [2350, 0.4]], 0.8, 0.002, 0.3), 0.04, 0.6);
}
// the moth ticks against the lamp shade
for (let k = 0; k < 6; k += 1) put(b, BRIM + 0.4 + k * 0.55 + chance() * 0.2, noise(0.02, 3000, 9000, 0.001, 0.008), 0.08, 0.2);
// the tram far below the city, its bell
put(b, CITY + 1.2, tone([[1568, 1], [2350, 0.4]], 1.2, 0.002, 0.5), 0.06, -0.3);
put(b, CITY + 0.4, shaped(4.4, 40, 300, [[0, 0], [2, 0.08], [4.4, 0]]), 1, -0.2);

save(b, process.argv[2] || "cinema-sounds.aac");
