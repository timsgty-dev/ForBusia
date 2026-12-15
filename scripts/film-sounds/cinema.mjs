// The things heard in «После титров»: node scripts/film-sounds/cinema.mjs src/assets/quest/theme/cinema-sounds.aac
// The seconds come from the film itself; his theme plays over it.
import { CAFE, COUNT, DONE, FILM_END, GLITCHES, LEADER, LIFT, NAPKIN, TABLE, WRITE } from "../../src/lib/cinemaFilm/times.ts";
import { blip, noise, put, reseed, rise, save, shaped, swell, tone, track } from "./kit.mjs";

reseed(3104);
const b = track(FILM_END + 2);
const step = (soft = 1) => noise(0.16, 120, 900 * soft, 0.01, 0.05);
const clink = () => tone([[3150, 1], [4720, 0.5], [6200, 0.25]], 0.5, 0.001, 0.14);

// the projector: a fast soft rattle that grows over the leader and stops at the cut
for (let at = 0.2; at < CAFE - 0.05; at += 1 / 24) {
  const loud = at < LEADER ? 0.1 : 0.22;
  put(b, at, noise(0.02, 1400, 5000, 0.001, 0.006), loud, 0.35);
}
put(b, 0, shaped(CAFE, 80, 400, [[0, 0.06], [LEADER, 0.08], [CAFE - 0.1, 0.1], [CAFE, 0]]), 1, 0.3);

// the hall empties: steps, seats folding up, far murmurs
for (const [at, pan] of [[0.6, -0.7], [1.0, -0.5], [1.5, 0.6], [1.9, 0.4], [2.4, -0.3], [3.1, 0.7], [3.5, 0.5]]) {
  put(b, at, step(0.7), 0.25, pan);
}
for (const [at, pan] of [[0.9, -0.6], [2.2, 0.5], [3.3, -0.2]]) put(b, at, noise(0.12, 90, 700, 0.002, 0.05), 0.4, pan);
put(b, 0.2, shaped(4.5, 300, 1400, [[0, 0.05], [2, 0.04], [4.5, 0]]), 1, -0.2);
// the screen goes white
put(b, 4.85, rise(0.45, 800, 6000), 0.18);

// the leader: a beep on every number
for (const at of COUNT) put(b, at, tone([[1000, 1]], 0.12, 0.002, 0.05), 0.35);
put(b, CAFE - 0.35, swell(0.35, 2000, 8000), 0.25);

// the street: wind and the hush of snow; the lights inside come on
put(b, CAFE, shaped(TABLE - CAFE + 0.2, 250, 1800, [[0, 0.12], [TABLE - CAFE, 0.1], [TABLE - CAFE + 0.2, 0]]), 1, -0.3);
put(b, CAFE, noise(0.04, 2000, 8000, 0.001, 0.01), 0.5, 0.2);
put(b, CAFE + 0.02, tone([[100, 1], [200, 0.3]], 0.6, 0.01, 0.25), 0.15);
for (const [at, pan] of [[9.4, -0.6], [9.95, -0.5], [11.6, 0.6], [12.1, 0.7]]) put(b, at, step(0.5), 0.18, pan);

// inside: a quiet room of cups and talk, the spoon goes round
put(b, TABLE, shaped(LIFT + 4 - TABLE, 250, 1600, [[0, 0.06], [NAPKIN - TABLE, 0.05], [LIFT + 4 - TABLE, 0.03]]), 1, 0.25);
for (const [at, pan] of [[TABLE + 1.1, 0.8], [TABLE + 3.6, -0.8], [TABLE + 6.2, 0.6], [WRITE + 2, -0.7]]) {
  put(b, at, clink(), 0.08, pan);
}
for (let at = TABLE + 0.4; at < NAPKIN - 0.3; at += (Math.PI * 2) / 4) put(b, at, clink(), 0.2, -0.1);

// the pen on the napkin: short strokes
for (let at = WRITE; at < DONE - 0.4; at += 0.17) {
  put(b, at, noise(0.12, 2500, 8500, 0.01, 0.05), 0.12 + (Math.floor(at * 7) % 3) * 0.04, 0.2);
}
put(b, NAPKIN + 0.2, swell(0.5, 900, 3500), 0.15, 0.4);
put(b, DONE + 0.1, noise(0.05, 400, 2500, 0.001, 0.02), 0.3, 0.3);

// the cup comes off the napkin; the bell of the door, the door
put(b, LIFT - 0.1, noise(0.08, 500, 3000, 0.003, 0.03), 0.35);
put(b, LIFT - 0.05, rise(0.7, 400, 3000), 0.15);
put(b, LIFT + 1.3, tone([[2093, 1], [2637, 0.6], [3136, 0.4]], 1.6, 0.002, 0.5), 0.2, 0.6);
put(b, LIFT + 1.45, tone([[2349, 1], [2960, 0.5]], 1.4, 0.002, 0.45), 0.15, 0.6);
put(b, LIFT + 2.2, noise(0.3, 60, 500, 0.003, 0.09), 0.45, 0.7);
put(b, LIFT + 2.4, shaped(1.2, 400, 3000, [[0, 0.1], [1.2, 0]]), 1, 0.7);

// he breaks into squares for a blink
for (const at of GLITCHES) put(b, at, blip(0.12), 0.3);

save(b, process.argv[2] || "cinema-sounds.aac");
