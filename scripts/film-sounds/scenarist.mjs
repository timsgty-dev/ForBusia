// The things heard in «Сценарист»: node scripts/film-sounds/scenarist.mjs src/assets/quest/theme/scenarist-sounds.aac
// The seconds come from the film itself (times.ts, typing.ts); its music (scenarist-theme.aac) plays over it.
import {
  BLANK, BREATH, CHAPTER, CLOCK, COAT, CRUMPLE, DING, DOOR, DOOR_SHUT, LEVER, SHADOW, FADE, FAST, FILM_END, HAT, HIT, HOVER, KEYS, LAMP, LAMP_OFF, MORNING, NAME_BACK, PEAKS,
  FLASHES, SLASHES, CHAPTER_WORD, SCENES, SHEET, SHEET_IN, SIP, SPEED, STACK, STAND, STOP, TEAR, THROW,
} from "../../src/lib/scenaristFilm/times.ts";
import { allKeys, chapterKeys } from "../../src/lib/scenaristFilm/typing.ts";
import { noise, put, reseed, rise, save, shaped, swell, tone, track } from "./kit.mjs";

let crackle = 11;
const chance = () => ((crackle = (crackle * 16807) % 2147483647) / 2147483647);

reseed(5112);
const b = track(FILM_END + 2);

/** One key of an old typewriter: the thump of the type bar, the hard tick of the letter on the platen. */
const key = (at, gain = 1, pan = 0) => {
  put(b, at, noise(0.05, 120, 1200, 0.001, 0.018), 0.55 * gain, pan);
  put(b, at + 0.012, noise(0.025, 2200, 8000, 0.0005, 0.006), 0.5 * gain, pan);
  put(b, at + 0.012, tone([[1800 + chance() * 500, 1], [3300, 0.4]], 0.05, 0.0005, 0.01), 0.06 * gain, pan);
};
/** The carriage thrown back: a long ratchet, a thud at the end. */
const carriage = (at, length = 0.45, gain = 1) => {
  for (let x = 0; x < length; x += 0.028) put(b, at + x, noise(0.015, 1500, 6000, 0.0005, 0.004), 0.16 * gain, -0.3 + x);
  put(b, at, swell(length, 400, 3000), 0.12 * gain, 0);
  put(b, at + length, noise(0.08, 80, 900, 0.001, 0.04), 0.5 * gain, 0.2);
};
const bell = (at, gain = 1) => put(b, at, tone([[2637, 1], [3951, 0.45], [5274, 0.2]], 1.6, 0.001, 0.45), 0.28 * gain, 0.35);
/** A sheet slid into the roller: paper on paper, the knob turns. */
const sheet = (at, gain = 1) => {
  put(b, at, noise(0.35, 1500, 7000, 0.03, 0.12), 0.25 * gain);
  for (let k = 0; k < 6; k += 1) put(b, at + 0.3 + k * 0.05, noise(0.01, 2000, 6000, 0.0005, 0.004), 0.18 * gain);
};
const click = (at, gain = 1) => {
  put(b, at, noise(0.02, 1500, 7000, 0.0005, 0.005), 0.6 * gain, -0.4);
  put(b, at + 0.004, noise(0.03, 200, 1500, 0.0005, 0.01), 0.5 * gain, -0.4);
};

// the room: a low hum of the night, a far car once
put(b, 0, shaped(FILM_END, 60, 600, [[0, 0.03], [LAMP_OFF, 0.03], [LAMP_OFF + 1, 0.015], [MORNING, 0.02], [FILM_END, 0]]), 1, 0);
put(b, 8.5, swell(3.5, 150, 1400), 0.05, -0.8);

// every key that prints a letter
for (const at of allKeys) key(at, 0.75 + chance() * 0.35, (chance() - 0.5) * 0.3);
// the single keys in the dark, louder: there is nothing else
for (const at of KEYS) key(at, 1.3, (chance() - 0.5) * 0.4);

// the lamp: a click, the hum of its bulb from now on (loud only in the silence)
click(LAMP);
put(b, LAMP, shaped(LAMP_OFF - LAMP, 95, 260, [
  [0, 0.04], [5, 0.025], [BREATH - LAMP - 0.3, 0.025], [BREATH - LAMP, 0.09], [TEAR - LAMP, 0.09], [TEAR - LAMP + 0.3, 0.03], [LAMP_OFF - LAMP, 0.03],
]), 1, -0.4);
// the sheet goes in, the knob ratchets
sheet(SHEET_IN);
// he goes back over the name with the backspace, five quick ticks, to strike it out
for (let k = 0; k < 9; k += 1) put(b, NAME_BACK + k * 0.04, noise(0.012, 1500, 6000, 0.0005, 0.004), 0.25, -0.1);
// the hands hang over the keys: only the clock ticks
// (the clock ticks on whole seconds, as its second hand jumps in the picture; near in the clock shot)
for (let at = Math.ceil(HOVER); at < SPEED; at += 1) {
  const near = at >= CLOCK && at < SHADOW + 0.5 ? 1 : 0;
  put(b, at, noise(0.015, 2500, 8000, 0.0005, 0.004), 0.22 + near * 0.3, 0.5 - near * 0.5);
  put(b, at, tone([[4200, 1], [6100, 0.4]], 0.04, 0.0005, 0.01), 0.05 + near * 0.1, 0.5 - near * 0.5);
}
// the lever thrown: a metal whip and a chrome clack
put(b, LEVER + 0.1, rise(DING - LEVER - 0.1, 600, 7000), 0.18, -0.6);

// the run-up: the type bars rattle faster and faster (speedKeys, in allKeys) into the bell
carriage(DING - 0.48, 0.46, 1.2);
bell(DING, 1.3);
// every scene: the carriage goes back, a bell on the hit, a world comes up with a breath
SCENES.forEach((at, i) => {
  if (i > 0) {
    carriage(at - 0.3, 0.28, 0.8);
    bell(at, 0.8);
  }
  put(b, at + 1.0, swell(1.2, 600, 4000), 0.07, (i - 1.5) * 0.3);
});

// 1, the rink: the ice cracks open, then rings as the firs, the lights and the snowmen grow
put(b, SCENES[0], noise(0.5, 900, 7000, 0.001, 0.12), 0.3);
[2093, 2637, 3136, 3520, 4186, 5274, 6272].forEach((f, i) => put(b, SCENES[0] + 0.28 + i * 0.13, tone([[f, 1], [f * 2.76, 0.25]], 1.1, 0.001, 0.28), 0.075, (i % 2 ? 1 : -1) * 0.5));
put(b, SCENES[0] + 0.55, swell(1.6, 3000, 9000), 0.07, 0.3);
// 2, the market: the stalls spring up one by one, the shutters and the charge of the flashes
for (let k = 0; k < 5; k += 1) put(b, SCENES[1] + 0.2 + k * 0.08, noise(0.1, 150, 1800, 0.001, 0.03), 0.4, (k - 2) * 0.3);
FLASHES.forEach((f, i) => {
  const side = i % 2 ? 0.6 : -0.6;
  put(b, SCENES[1] + f, noise(0.03, 1800, 9000, 0.0005, 0.007), 0.55, side);
  put(b, SCENES[1] + f + 0.045, noise(0.03, 1200, 6000, 0.0005, 0.008), 0.4, side);
  put(b, SCENES[1] + f, noise(0.16, 80, 700, 0.001, 0.05), 0.22, side);
});
// 3, the newsroom: the paper whirls from ear to ear, the red pencil cuts through
for (let k = 0; k < 16; k += 1) put(b, SCENES[2] + k * 0.15, noise(0.16, 900, 7000, 0.03, 0.05), 0.15, Math.sin(k * 1.1) * 0.8);
for (const s of SLASHES) {
  put(b, SCENES[2] + s - 0.05, rise(0.09, 1500, 9000), 0.45, -0.3);
  put(b, SCENES[2] + s + 0.03, noise(0.3, 200, 5000, 0.001, 0.07), 0.4, 0.3);
}
// 4, the cinema: the projector runs, the leader counts three, two, one
for (let at = SCENES[3]; at < CHAPTER - 0.12; at += 1 / 18) put(b, at, noise(0.012, 900, 4500, 0.0005, 0.004), 0.12, 0.2);
for (let k = 0; k < 3; k += 1) put(b, SCENES[3] + k * ((CHAPTER - SCENES[3]) / 3), tone([[1000, 1]], 0.1, 0.002, 0.2), 0.16);

// the bass: both his hands come down
put(b, CHAPTER - 0.5, rise(0.5, 300, 7000), 0.3);
put(b, CHAPTER, tone([[41, 1], [82, 0.4]], 1.6, 0.003, 0.6), 0.6);
// the red-hot letters: each flies in, is driven into its place and hisses
chapterKeys.filter((at) => at >= CHAPTER_WORD - 0.01).forEach((at, i, all) => {
  const last = i === all.length - 1 ? 1.5 : 1;
  const side = (i / (all.length - 1) - 0.5) * 1.1;
  put(b, at - 0.16, rise(0.16, 400, 5000), 0.2, side);
  put(b, at, noise(0.14, 50, 700, 0.001, 0.05), 0.75 * last, side * 0.4);
  put(b, at, tone([[523, 1], [1410, 0.7], [2890, 0.45], [4630, 0.2]], 0.7, 0.0008, 0.16), 0.16 * last, side);
  put(b, at + 0.02, noise(0.5, 4000, 11000, 0.005, 0.14), 0.1 * last, side);
});
put(b, CHAPTER, noise(0.1, 60, 500, 0.001, 0.06), 0.8);
// he raises the cup to it, the iron still hisses
put(b, SIP, shaped(2.6, 4000, 10000, [[0, 0.05], [2.6, 0]]), 1, 0);
put(b, SIP + 0.5, tone([[3150, 1], [4720, 0.5]], 0.4, 0.001, 0.12), 0.12, 0.4);
put(b, SIP + 1.2, noise(0.35, 500, 3500, 0.05, 0.12), 0.08, 0.4);
// the fast sheet goes in; the lamp buzzes and blinks on the peaks of the bass
sheet(FAST + 0.05, 0.9);
// the storm of the cipher: the wind grows and grows, the signs go past the ears; it all stops at once
put(b, FAST, shaped(STOP - FAST, 180, 1500, [[0, 0.02], [4, 0.14], [STOP - FAST - 0.02, 0.4], [STOP - FAST, 0]]), 1, 0);
put(b, FAST + 2, shaped(STOP - FAST - 2, 1500, 6500, [[0, 0], [STOP - FAST - 2.02, 0.13], [STOP - FAST - 2, 0]]), 1, 0);
for (let at = FAST + 0.3, k = 0; at < STOP - 0.3; at += 0.42 - 0.3 * ((at - FAST) / (STOP - FAST)), k += 1) {
  put(b, at, swell(0.28, 500 + chance() * 600, 3500), 0.1 + 0.12 * ((at - FAST) / (STOP - FAST)), k % 2 ? 0.85 : -0.85);
}
for (const at of PEAKS) put(b, at, noise(0.25, 90, 3000, 0.002, 0.08), 0.12, -0.4);
// he stops: a last key, half pressed
put(b, STOP + 0.25, noise(0.04, 300, 1500, 0.001, 0.02), 0.2);
// in the stillness: a slow heartbeat and the clock, until he tears the sheet
for (let at = STOP + 0.6; at < TEAR - 0.2; at += 0.95) {
  put(b, at, tone([[52, 1], [78, 0.3]], 0.25, 0.004, 0.09), 0.5);
  put(b, at + 0.16, tone([[48, 1], [70, 0.3]], 0.22, 0.004, 0.08), 0.32);
}
for (let at = Math.ceil(STOP); at < TEAR; at += 1) put(b, at, noise(0.015, 2500, 8000, 0.0005, 0.004), 0.3, 0.3);

// the tear: the sheet torn out of the roller, the paper crumpled, louder and louder
put(b, TEAR, noise(0.3, 800, 7000, 0.002, 0.1), 0.9, 0);
put(b, TEAR + 0.02, rise(0.04, 2000, 8000), 0.4);
for (let k = 0; k < 14; k += 1) put(b, TEAR + k * 0.012, noise(0.01, 1500, 6000, 0.0005, 0.004), 0.35, 0.1);
put(b, TEAR, noise(0.12, 60, 400, 0.002, 0.05), 0.5);
for (let at = CRUMPLE; at < THROW - 0.1; at += 0.03 + chance() * 0.05) {
  const grow = (at - CRUMPLE) / (THROW - CRUMPLE);
  put(b, at, noise(0.04 + chance() * 0.05, 1200, 9000, 0.001, 0.02), (0.1 + grow * 0.35) * (0.6 + chance() * 0.6), (chance() - 0.5) * 0.4);
}
// what hung in the air falls, like glass a long way off
for (let k = 0; k < 26; k += 1) {
  const f = 2400 + chance() * 4200;
  put(b, TEAR + 0.25 + (k / 26) ** 0.7 * 1.2 + chance() * 0.06, tone([[f, 1], [f * 1.51, 0.4]], 0.3, 0.0008, 0.06), 0.05, (chance() - 0.5) * 1.6);
}
// the throw: a slow whoosh through the light
put(b, THROW, swell(HIT - THROW, 200, 2500), 0.3, -0.2);
// the basket: a dry thump of paper on paper, the deepest hit under the music
put(b, HIT, noise(0.25, 200, 4000, 0.002, 0.08), 0.7, 0.3);
put(b, HIT, tone([[45, 1], [90, 0.4]], 2, 0.004, 0.8), 0.6);

// calm again: the sheets go onto the stack
for (let k = 0; k < 4; k += 1) put(b, STACK + 1.2 + k * 1.1, noise(0.2, 800, 5000, 0.02, 0.07), 0.12, 0.4);
// the empty sheet on the top, the chair pushed back, his steps, the coat, the hat
put(b, BLANK + 0.4, noise(0.25, 800, 5000, 0.02, 0.08), 0.16, 0.4);
put(b, STAND, noise(0.35, 100, 900, 0.01, 0.12), 0.45, -0.1);
for (let k = 0; k < 3; k += 1) put(b, STAND + 0.45 + k * 0.38, noise(0.16, 120, 900, 0.01, 0.05), 0.3, 0.3 + k * 0.1);
put(b, COAT - 0.35, swell(0.75, 120, 1600), 0.6, 0);
put(b, COAT + 0.12, noise(0.3, 70, 900, 0.002, 0.09), 0.45, -0.2);
put(b, COAT + 0.1, noise(1, 300, 3500, 0.05, 0.3), 0.16, 0.3);
put(b, HAT, noise(0.25, 400, 3000, 0.03, 0.08), 0.12, 0.5);
// the lamp goes off: the click, the hum is cut
click(LAMP_OFF, 1.3);
// the door: the latch, the hinge, the stairs; and shut
put(b, DOOR, noise(0.05, 800, 5000, 0.001, 0.02), 0.35, 0.7);
put(b, DOOR + 0.1, tone([[340, 1], [510, 0.4]], 0.6, 0.1, 0.3, 1.3), 0.05, 0.7);
put(b, DOOR + 0.1, shaped(DOOR_SHUT - DOOR, 200, 1800, [[0, 0], [0.4, 0.04], [DOOR_SHUT - DOOR - 0.4, 0.04], [DOOR_SHUT - DOOR, 0]]), 1, 0.7);
for (let k = 0; k < 2; k += 1) put(b, DOOR + 0.6 + k * 0.4, noise(0.14, 120, 900, 0.01, 0.05), 0.18, 0.7);
put(b, DOOR_SHUT, noise(0.18, 50, 600, 0.001, 0.08), 0.8, 0.6);
put(b, DOOR_SHUT + 0.02, noise(0.04, 1500, 6000, 0.001, 0.01), 0.3, 0.6);
// morning in the empty hall: the air, a far door, nobody
put(b, MORNING, shaped(FADE + 3 - MORNING, 200, 2600, [[0, 0], [0.8, 0.07], [FADE - MORNING, 0.06], [FADE + 3 - MORNING, 0]]), 1, 0.2);
put(b, MORNING + 2.6, noise(0.5, 100, 800, 0.03, 0.2), 0.12, -0.7);

save(b, process.argv[2] || "scenarist-sounds.aac");
