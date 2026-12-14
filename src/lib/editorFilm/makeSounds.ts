import { encodeAac, render, soundKit } from "../film/soundKit";
import { lerp } from "./art";
import { filmTimes } from "./film";

/*
 * Everything that is heard in the film besides his theme: wind, paper, the
 * clock, the presses, the pen. The app does not use this file, it plays
 * src/assets/quest/theme/editor-sounds.aac. After a change here record it anew:
 * in the browser of the dev server call recordEditorSounds() and save the bytes.
 */

const { BEAT, CLOCK, DESK, LAMP, FACE, NIB, FULL, PARADE, FREEZE, TURN, MIDNIGHT } = filmTimes;
/** Longer than the film: the wind dies away under the last page. */
const LENGTH_S = 38;

function compose(c: OfflineAudioContext) {
  const { between, tone, puff, going, flap, flaps, slap, whoosh, cloth, scratch, step, tick, bell, clunk } =
    soundKit(c, 1204);

  /* ---------- the film, shot by shot ---------- */

  // the wind lives outside and comes back when the window goes dark
  const wind: [number, number][] = [
    [1.5, 0.3], [CLOCK, 0.4], [DESK - 0.1, 0.34], [DESK + 0.05, 0.025], [MIDNIGHT, 0.02],
    [MIDNIGHT + 0.5, 0.42], [32.8, 0.34], [34, 0.12], [37.5, 0],
  ];
  going(wind, 480, { sway: 240, q: 0.9, pan: -0.25 });
  going(wind.map(([at, level]) => [at, level * 0.45]), 1150, { sway: 420, q: 2.5, pan: 0.35 });

  // a late tram somewhere below
  tone(1.7, 1480, { peak: 0.035, length: 0.9, pan: 0.6, wet: 0.5 });
  tone(2.05, 1480, { peak: 0.03, length: 0.9, pan: 0.65, wet: 0.5 });
  // her newspaper flies away from us to the tower
  flaps(0.5, 5, 0.13, (p) => lerp(0.5, 0.08, p), (p) => Math.cos(p * 7.5 + 2.2) * (1 - p));
  whoosh(0.4, 1, 0.3, -0.5);

  // his steps behind the glass
  [5.45, 5.9, 6.33, 6.72].forEach((at, i) => step(at, 0.34 + i * 0.05, -0.75 + i * 0.25, true));
  // through the glass
  whoosh(6.5, 0.9, 0.5, 0, 250, 3600);
  [2093, 2794, 3520, 4699].forEach((freq, i) => tone(7.1 + i * 0.05, freq, { peak: 0.04, length: 1, pan: i * 0.3 - 0.45, wet: 0.5 }));

  // the clock is heard outside only from near, inside all the time
  for (let i = 0, at = FULL - BEAT * 15; at < MIDNIGHT - 0.2; i += 1, at += BEAT) {
    if (at < 3.4) continue;
    const loud = at < DESK ? lerp(0.05, 0.22, (at - 3.4) / (DESK - 3.4))
      : at < FULL ? 0.2
      : at < FREEZE ? 0.1
      : lerp(0.26, 0.5, (at - FREEZE) / (MIDNIGHT - FREEZE));
    tick(at, loud, i % 2 === 1);
  }

  // the desk: the paper lands, the lamp blinks and burns
  puff(DESK, { from: 2400, to: 1200, q: 0.8, peak: 0.28, attack: 0.1, length: 0.35, pan: 0.3 });
  slap(DESK + 0.28, 0.45);
  for (const [at, loud] of [[LAMP, 0.4], [LAMP + 0.07, 0.2], [LAMP + 0.13, 0.3]]) {
    puff(at, { from: 2600, q: 4, peak: loud, length: 0.03 });
    tone(at, 100, { type: "sawtooth", peak: loud * 0.3, length: 0.07 });
  }
  tone(LAMP + 0.13, 2350, { type: "triangle", peak: 0.04, length: 0.5 });
  tone(LAMP + 0.15, 100, { type: "sawtooth", peak: 0.025, attack: 0.2, length: 3.4, wet: 0 });
  cloth(8.15, 1, 0.3, 0.45);
  puff(9.15, { from: 1300, q: 2, peak: 0.16, length: 0.05, pan: 0.2 });

  // there is no face, but he breathes
  puff(FACE + 0.15, { from: 500, to: 1100, q: 0.9, peak: 0.26, attack: 0.5, length: 0.8, pan: -0.1, wet: 0.05 });
  puff(FACE + 0.95, { from: 950, to: 380, q: 0.9, peak: 0.32, attack: 0.25, length: 1, pan: 0.1, wet: 0.05 });
  cloth(FACE + 0.1, 0.5, 0.1);

  // the pen rings, the drop grows, tears off and falls
  tone(NIB + 0.05, 3140, { peak: 0.06, length: 0.9, wet: 0.4 });
  tone(NIB + 0.05, 5270, { peak: 0.03, length: 0.5, wet: 0.4 });
  tone(11.6, 260, { peak: 0.07, attack: 1, length: 1.26, to: 620 });
  tone(12.86, 420, { peak: 0.3, length: 0.09, to: 1250, wet: 0.5 });
  puff(12.9, { from: 3000, to: 700, q: 3, peak: 0.12, attack: 0.3, length: 0.42, wet: 0.2 });

  // it lands
  tone(FULL, 95, { peak: 0.8, length: 1.3, to: 34, wet: 0.5 });
  puff(FULL, { filter: "lowpass", from: 3800, to: 260, peak: 0.6, attack: 0.003, length: 0.4, wet: 0.5 });
  for (let i = 0; i < 9; i += 1) {
    tone(FULL + 0.05 + i * between(0.03, 0.07), between(500, 1500), { peak: 0.09, length: 0.06, to: between(1400, 2400), pan: between(-0.8, 0.8), wet: 0.4 });
  }
  whoosh(FULL + 0.05, 1.6, 0.45, 0, 2200, 260);

  // the lamps and the presses, one pair after another, all on the beat
  for (let i = 0; i < 4; i += 1) {
    const from = FULL + 0.5 + i * BEAT;
    const near = 0.5 + i * 0.16;
    clunk(from, 0.5 * near + 0.1, i % 2 ? 0.7 : -0.7);
    for (let at = FULL + BEAT * (i + 1); at < FREEZE - 0.05; at += BEAT) {
      const loud = near * (at > PARADE - 0.1 ? 0.2 : 0.3);
      const pan = i % 2 ? 0.65 : -0.65;
      tone(at, 88, { peak: loud, length: 0.14, to: 48, pan, wet: 0.3 });
      puff(at, { from: 1300 + i * 260, q: 4, peak: loud * 0.7, length: 0.06, pan, wet: 0.4 });
      puff(at + BEAT * (i % 2 ? 0.5 : 0.25), { from: 2700, q: 3, peak: loud * 0.4, length: 0.04, pan: -pan, wet: 0.4 });
      if (i === 3) puff(at + BEAT * 0.5, { filter: "highpass", from: 3600, peak: 0.07, attack: 0.03, length: 0.2, pan, wet: 0.3 });
    }
  }
  // paper runs over the rollers
  going([[FULL + 0.5, 0], [FULL + 3, 0.1], [PARADE, 0.07], [FREEZE - 0.05, 0.07], [FREEZE + 0.3, 0]], 2300, { q: 1.2 });
  // a storm of pages around him
  flaps(FULL + 0.3, FREEZE, 0.085, (p) => (p < 0.2 ? lerp(0.1, 0.3, p * 5) : lerp(0.3, 0.16, p)), () => between(-0.95, 0.95), 0.3);
  // he conducts: the sleeves cut the air
  for (let i = 1; i < 8; i += 1) whoosh(FULL + i * BEAT - 0.2, 0.34, 0.16, i % 2 ? 0.35 : -0.35, 400, 1500);

  // page after page comes up to us and gets a red mark
  for (let k = 0; k < 4; k += 1) {
    const at = PARADE + k * BEAT;
    const side = k % 2 ? 1 : -1;
    whoosh(at - 0.34, 0.4, 0.4, -side * 0.3);
    flap(at, 0.5, 0);
    scratch(at + 0.03, at + 0.31, 0.5, side * 0.15);
    whoosh(at + 0.34, 0.4, 0.34, side * 0.8, 700, 2800);
  }

  // everything stops at once: the machines run down
  tone(FREEZE, 170, { type: "sawtooth", peak: 0.09, length: 0.9, to: 30, wet: 0.5 });
  tone(FREEZE, 70, { peak: 0.5, length: 0.9, to: 32, wet: 0.6 });
  puff(FREEZE, { from: 2600, to: 200, q: 0.8, peak: 0.35, attack: 0.01, length: 0.8, wet: 0.6 });
  flaps(FREEZE + 0.1, FREEZE + 0.8, 0.16, (p) => lerp(0.35, 0.1, p), () => 0);
  slap(FREEZE + 0.8, 0.25);
  // the only sound in the silence is the pen
  cloth(FREEZE + 0.9, 0.55, 0.18, 0.5);
  puff(FREEZE + 1.48, { from: 2200, q: 3, peak: 0.3, length: 0.03, pan: 0.3 });
  scratch(FREEZE + 1.5, FREEZE + 3.2, 0.6, 0.3);
  tone(FREEZE + 3.25, 900, { peak: 0.12, length: 0.06, to: 500, pan: 0.3 });
  cloth(FREEZE + 3.4, 0.7, 0.2, 0.6);

  // he turns: the coat, the heels, the floor
  cloth(TURN + 0.3, 1.5, 0.42);
  step(TURN + 0.45, 0.45, -0.2);
  step(TURN + 1.05, 0.5, 0.2);
  step(TURN + 1.72, 0.6, 0);
  for (let i = 0; i < 12; i += 1) {
    tone(TURN + 0.75 + i * 0.028, 210 + i * 9 + between(-12, 12), { type: "sawtooth", peak: 0.025, length: 0.035, wet: 0.5 });
  }
  // the clockwork winds itself up for the strike
  for (let i = 0, at = TURN + 1.8; at < MIDNIGHT - 0.05; i += 1, at += lerp(0.11, 0.045, Math.min(1, i / 12))) {
    puff(at, { from: 1900 + i * 90, q: 6, peak: 0.16 + i * 0.012, length: 0.03, pan: i % 2 ? 0.3 : -0.3, wet: 0.4 });
  }
  whoosh(TURN + 1.7, MIDNIGHT - TURN - 1.7, 0.4, 0, 200, 3200);

  // midnight
  bell(MIDNIGHT, 0.4);
  bell(MIDNIGHT + BEAT * 3, 0.16);
  bell(MIDNIGHT + BEAT * 6, 0.1);
  tone(MIDNIGHT, 80, { peak: 0.8, length: 1.5, to: 30, wet: 0.5 });
  [2637, 3136, 3951, 5274, 6272].forEach((freq, i) => tone(MIDNIGHT + i * 0.02, freq, { peak: 0.045, length: 1.5, pan: i * 0.4 - 0.8, wet: 0.5 }));
  whoosh(MIDNIGHT + 0.05, 1.3, 0.55, 0, 260, 2400);
  // the window goes dark
  for (const at of [1.2, 1.28, 1.36]) tone(MIDNIGHT + at, 110, { type: "sawtooth", peak: 0.08, length: 0.06 });
  clunk(MIDNIGHT + 1.4, 0.4, 0);
  // the pages rush past us over the city
  flaps(MIDNIGHT + 0.15, 33, 0.06, (p) => Math.sin(Math.min(1, p * 1.25) * Math.PI) * 0.4 + 0.06, () => between(-1, 1));
  for (const [at, pan] of [[30.9, -0.8], [31.5, 0.9], [32, -0.6], [32.4, 0.7]]) whoosh(at - 0.3, 0.5, 0.34, pan, 350, 2600);
  // the last one comes right up to the glass
  flaps(MIDNIGHT + 2, 33.1, 0.1, (p) => lerp(0.08, 0.6, p * p), (p) => Math.sin(p * 6) * 0.5 * (1 - p));
  slap(33.15, 0.6);
  puff(33.3, { from: 1900, to: 900, q: 0.9, peak: 0.12, attack: 0.1, length: 0.5 });
}

export const recordEditorSounds = async () => encodeAac(await render(LENGTH_S, compose));
