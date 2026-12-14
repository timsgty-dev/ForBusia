import { lerp } from "../editorFilm/art";
import { encodeAac, render, soundKit } from "../film/soundKit";
import {
  BEAT, CHASE, CLICK, DARKROOM, EYES, HEART, HIT, OUT_1, OUT_2, PICTURE, PULL, SERIES, SQUARE, STILL, VOLLEY,
} from "./times";

/*
 * The music and the things of the film «Вспышка». The app does not use this file,
 * it plays flash-theme.aac and flash-sounds.aac from src/assets/quest/theme. After
 * a change here record them anew: in the browser of the dev server call
 * recordFlashMusic(the whole song) and recordFlashSounds() and save the bytes.
 */

/* ---------- the music: one minute of the song, cut to the shots ---------- */

/** Seconds of the song: the drop, and the last lonely hit of its quiet end. */
const SONG_DROP = 122.11;
const SONG_LAST_HIT = 190.12;
const MUSIC_S = HEART + 1.2;

export async function recordFlashMusic(song: AudioBuffer) {
  const music = await render(
    MUSIC_S,
    (c) => {
      const take = (from: number, at: number, until: number, level: [number, number][]) => {
        const source = c.createBufferSource();
        source.buffer = song;
        const gain = c.createGain();
        gain.gain.setValueAtTime(0, 0);
        for (const [second, value] of level) gain.gain.linearRampToValueAtTime(value, second);
        source.connect(gain);
        source.start(at, from);
        source.stop(until);
        return gain;
      };
      // after the flash we are deaf for a moment, and under water while the world stands still
      const ears = c.createBiquadFilter();
      ears.type = "lowpass";
      ears.Q.value = 0.8;
      const open = 20000;
      const hear = ears.frequency;
      hear.setValueAtTime(open, 0);
      hear.setValueAtTime(open, HIT + 0.3);
      hear.exponentialRampToValueAtTime(650, HIT + 0.5);
      hear.setValueAtTime(650, HIT + 0.8);
      hear.exponentialRampToValueAtTime(open, VOLLEY - BEAT);
      hear.setValueAtTime(open, STILL);
      hear.exponentialRampToValueAtTime(420, STILL + 0.25);
      hear.setValueAtTime(420, PULL - BEAT * 2);
      hear.exponentialRampToValueAtTime(open, PULL);
      ears.connect(c.destination);
      take(SONG_DROP - HIT, 0, PICTURE + 0.5, [
        [0.3, 0.9], [PICTURE - 0.02, 0.9], [PICTURE + 0.4, 0],
      ]).connect(ears);
      // the quiet end is brought nearer; its last hit closes the heart
      const end = PICTURE + 0.1;
      take(SONG_LAST_HIT - (HEART - end), end, MUSIC_S, [
        [end, 0], [end + 0.5, 1.7], [HEART - 0.4, 1.7], [HEART - 0.05, 1.25], [MUSIC_S, 1.25],
      ]).connect(c.destination);
    },
    false,
  );
  return encodeAac(music, 160000);
}

/* ---------- the things ---------- */

/** Longer than the film: the wind dies away under the last picture. */
const SOUNDS_S = 41;

function compose(c: OfflineAudioContext) {
  const { between, tone, puff, going, flaps, slap, whoosh, cloth, scratch, step, bell, clunk } = soundKit(c, 815);

  /** A shutter: the mirror, the curtain, the mirror again. */
  const shutter = (at: number, loud: number, pan = 0, wet = 0.2) => {
    puff(at, { from: 3100, q: 3, peak: loud, attack: 0.001, length: 0.02, pan, wet });
    tone(at, 210, { type: "triangle", peak: loud * 0.5, length: 0.04, to: 120, pan, wet });
    puff(at + 0.045, { from: 5200, q: 2, peak: loud * 0.5, attack: 0.001, length: 0.018, pan, wet });
    puff(at + 0.085, { from: 2300, q: 3, peak: loud * 0.8, attack: 0.001, length: 0.028, pan, wet });
  };
  /** A flash bulb: a pop, a breath of fire, and the glass that cools. */
  const bulb = (at: number, loud: number, pan = 0) => {
    puff(at, { filter: "highpass", from: 1900, peak: loud, attack: 0.001, length: 0.07, pan, wet: 0.45 });
    puff(at, { from: 5200, to: 900, q: 0.7, peak: loud * 0.6, attack: 0.004, length: 0.34, pan, wet: 0.4 });
    tone(at, 150, { peak: loud * 0.6, length: 0.12, to: 55, pan });
    tone(at + 0.02, 7400, { peak: loud * 0.05, attack: 0.02, length: 0.5, to: 5200, pan });
  };
  /** A charging flash whines higher and higher. */
  const charge = (at: number, length: number, loud: number, pan: number, low = 1900, high = 8200) => {
    tone(at, low, { peak: loud, attack: length * 0.85, length, to: high, pan, wet: 0.2 });
    tone(at, low * 1.012, { type: "triangle", peak: loud * 0.4, attack: length * 0.85, length, to: high * 1.02, pan, wet: 0.2 });
  };
  /** The film is wound: small teeth one after another. */
  const wind = (at: number, loud: number, pan = 0, teeth = 6) => {
    for (let i = 0; i < teeth; i += 1) {
      puff(at + i * 0.026, { from: 2500 + i * 170, q: 6, peak: loud, attack: 0.001, length: 0.016, pan, wet: 0.15 });
    }
  };
  const glass = (at: number, loud: number, pan: number) => {
    for (let i = 0; i < 4; i += 1) {
      tone(at + i * between(0.04, 0.09), between(2600, 5200), { peak: loud / (i + 1), length: 0.16, pan, wet: 0.5 });
    }
  };
  const boom = (at: number, loud: number, wet = 0.6) => {
    tone(at, 92, { peak: loud, length: 1.2, to: 31, wet });
    puff(at, { filter: "lowpass", from: 2400, to: 180, peak: loud * 0.6, attack: 0.002, length: 0.4, wet });
  };
  /** The big switch of a floodlight. */
  const off = (at: number, pan: number) => {
    clunk(at, 0.8, pan);
    // short: after the second one there must be silence
    tone(at, 90, { peak: 0.5, length: 0.4, to: 38, pan, wet: 0.12 });
    tone(at + 0.03, 100, { type: "sawtooth", peak: 0.09, length: 0.7, to: 46, pan, wet: 0.6 });
    for (let i = 0; i < 5; i += 1) tone(at + 0.35 + i * 0.16, 3300 + i * 260, { peak: 0.025, length: 0.05, pan, wet: 0.5 });
  };
  const heartbeat = (at: number, loud: number) => {
    tone(at, 62, { peak: loud, length: 0.16, to: 38, wet: 0.1 });
    tone(at + 0.2, 54, { peak: loud * 0.7, length: 0.18, to: 34, wet: 0.1 });
  };
  /** A drop falls into the tray. */
  const drop = (at: number, loud: number, pan: number) => {
    tone(at, between(700, 950), { peak: loud, length: 0.07, to: between(1500, 2100), pan, wet: 0.6 });
    tone(at + 0.07, 480, { peak: loud * 0.4, length: 0.06, to: 800, pan, wet: 0.6 });
  };
  /** A string that is drawn tight and let ring. */
  const twang = (at: number, freq: number, loud: number, pan: number) => {
    for (const [ratio, level] of [[1, 1], [2.01, 0.5], [3.03, 0.3], [5.1, 0.12]]) {
      tone(at, freq * ratio, { type: "triangle", peak: loud * level, length: 1.5 / ratio ** 0.5, to: freq * ratio * 0.985, pan, wet: 0.5 });
    }
  };

  /* ---------- the film, shot by shot ---------- */

  // 0: the paper under our hand, then we fall into it
  puff(0.05, { from: 2600, to: 900, q: 0.8, peak: 0.3, attack: 0.05, length: 0.4, pan: -0.3 });
  scratch(0.4, 0.75, 0.12, 0.3);
  whoosh(0.6, 3.1, 0.5, 0, 160, 1500);
  // the thread stirs
  for (const [at, pan] of [[0.95, 0.5], [1.5, 0.3], [2.1, 0.1], [2.65, 0]]) cloth(at, 0.34, 0.16, pan);
  tone(1.2, 58, { peak: 0.18, attack: 1.8, length: 2.6, to: 41 });

  // 3.8: the lab. The lamp hums, the drops fall, the pegs creak
  clunk(DARKROOM, 0.4, 0.1);
  tone(DARKROOM, 100, { type: "sawtooth", peak: 0.035, attack: 0.2, length: 6, wet: 0 });
  tone(DARKROOM, 200, { peak: 0.04, attack: 0.2, length: 6, wet: 0 });
  for (const [at, pan] of [[0.35, -0.5], [1.15, -0.4], [1.9, -0.55], [2.45, -0.4], [3.2, -0.5]]) drop(DARKROOM + at, 0.16, pan);
  for (const [at, pan] of [[1.15, -0.2], [2.2, 0.2], [3.5, 0.4]]) {
    for (let i = 0; i < 7; i += 1) {
      tone(DARKROOM + at + i * 0.034, 560 + i * 22 + between(-30, 30), { type: "sawtooth", peak: 0.028, length: 0.03, pan, wet: 0.4 });
    }
    cloth(DARKROOM + at, 0.3, 0.16, pan);
  }
  // he walks through the photos, from the left to the right
  for (let i = 0; i < 8; i += 1) step(DARKROOM + 0.22 + i * BEAT, 0.42, lerp(-0.8, 0.9, i / 7));

  // 7.6: over the square
  whoosh(CHASE - 0.5, 1, 0.5, 0, 260, 2600);
  for (let i = 0; i < 8; i += 1) {
    const at = CHASE + i * BEAT;
    clunk(at, 0.42, -0.35);
    tone(at, 2300, { type: "triangle", peak: 0.05, length: 0.18, to: 900, pan: -0.35, wet: 0.5 });
    whoosh(at + 0.02, 0.4, 0.2, -0.7, 1300, 320);
  }
  bell(CHASE + BEAT * 3, 0.2);
  bell(CHASE + BEAT * 6, 0.14);
  flaps(CHASE + 1.2, CHASE + 3.2, 0.055, (p) => Math.sin(p * Math.PI) * 0.32 + 0.04, (p) => lerp(0.8, -0.4, p), 0.3);
  // the wind of the empty square
  const air: [number, number][] = [
    [CHASE - 0.3, 0.02], [CHASE + 0.4, 0.3], [SQUARE, 0.34], [OUT_2, 0.26], [OUT_2 + 0.3, 0], [PICTURE, 0],
    [PICTURE + 1.5, 0.12], [HEART, 0.12], [SOUNDS_S - 0.5, 0],
  ];
  going(air, 430, { sway: 210, q: 0.9, pan: -0.25 });
  going(air.map(([at, level]) => [at, level * 0.4]), 1100, { sway: 400, q: 2.5, pan: 0.35 });

  // 11.3: the floodlights buzz until somebody turns them off
  tone(SQUARE, 100, { type: "sawtooth", peak: 0.03, length: OUT_2 - SQUARE, wet: 0.1 });
  cloth(SQUARE + 0.2, 0.7, 0.15, 0.1);
  off(OUT_1, -0.7);
  off(OUT_2, 0.7);
  // one click right at the ear
  shutter(CLICK, 0.75, 0.85, 0.02);

  // 13.9: the red lights
  for (const [at, pan] of [[0, -0.6], [0.12, 0.6]]) tone(EYES + at, 1850, { type: "square", peak: 0.05, length: 0.06, pan, wet: 0.3 });
  for (let i = 0; i < 10; i += 1) tone(EYES + 0.36 + i * 0.025, 1500 + i * 60, { type: "square", peak: 0.028, length: 0.03, pan: between(-0.9, 0.9), wet: 0.3 });
  for (let i = 0; i < 26; i += 1) wind(EYES + 0.6 + i * 0.021, 0.07, between(-1, 1), 2);
  for (const [at, pan] of [[0.15, -0.9], [0.5, 0.8], [0.85, -0.5]]) step(EYES + at, 0.3, pan);
  charge(EYES + 0.1, HIT - EYES - 0.12, 0.07, -0.6);
  charge(EYES + 0.3, HIT - EYES - 0.32, 0.07, 0.6, 2300, 9300);
  charge(EYES + 0.55, HIT - EYES - 0.57, 0.1, 0, 1400, 7000);
  whoosh(EYES + 0.3, HIT - EYES - 0.32, 0.4, 0, 200, 5200);

  // 15.1: all of them at once; then the ears ring
  for (let i = 0; i < 14; i += 1) bulb(HIT + i * 0.011, 0.5 / (1 + i * 0.12), between(-1, 1));
  boom(HIT, 1);
  shutter(HIT, 0.8);
  tone(HIT + 0.1, 5900, { peak: 0.07, attack: 0.1, length: 2, to: 5750, wet: 0 });
  tone(HIT + 0.1, 6080, { peak: 0.05, attack: 0.1, length: 1.6, wet: 0 });
  for (let i = 0; i < 6; i += 1) glass(HIT + 0.4 + i * 0.17, 0.07, between(-0.9, 0.9));

  // 17: a flash on every beat, nearer and nearer
  for (let i = 0; i < 8; i += 1) {
    const at = VOLLEY + i * BEAT;
    const near = 0.4 + i * 0.07;
    const pan = i === 7 ? 0 : (i % 2 ? 0.6 : -0.6) * (1 - i * 0.06);
    bulb(at, near, pan);
    shutter(at, near * 0.8, pan * 0.4);
    wind(at + 0.2, 0.16, -pan * 0.6);
    step(at + BEAT * 0.5, 0.2 + i * 0.04, pan);
    if (i % 2) glass(at + 0.28, 0.07, pan);
  }

  // 20.8: the world stands still; only a heart is heard
  bulb(STILL, 0.8);
  boom(STILL, 0.8, 1);
  puff(STILL, { filter: "lowpass", from: 900, to: 90, peak: 0.4, attack: 0.01, length: 1.6, wet: 0.8 });
  for (let i = 0; i < 4; i += 1) heartbeat(STILL + BEAT + i * BEAT * 2, 0.75);
  tone(STILL + 0.3, 52, { peak: 0.2, attack: 1, length: 3.6, wet: 0.5 });
  for (let i = 0; i < 9; i += 1) tone(STILL + 0.5 + i * 0.34, between(1900, 4200), { peak: 0.018, attack: 0.12, length: 0.7, pan: between(-0.9, 0.9), wet: 0.9 });
  whoosh(PULL - 1.1, 1.1, 0.4, 0, 150, 2600);

  // 24.6: the leather creaks, and he pulls
  for (let i = 0; i < 14; i += 1) {
    tone(PULL + 0.05 + i * 0.026, 170 + i * 10 + between(-14, 14), { type: "sawtooth", peak: 0.045, length: 0.03, wet: 0.25 });
  }
  const jerk = PULL + BEAT;
  [196, 233, 294, 392, 466].forEach((freq, i) => twang(jerk + i * 0.014, freq, 0.13, i * 0.4 - 0.8));
  whoosh(jerk - 0.12, 0.3, 0.5, 0, 500, 3000);
  boom(jerk, 0.5);
  // the cameras turn: tripods click, lenses whirr
  for (let row = 0; row < 4; row += 1) {
    for (let i = 0; i < 4; i += 1) {
      const at = PULL + 1.42 + row * 0.09 + i * 0.1;
      clunk(at + 0.3, 0.12 + (3 - row) * 0.03, (i % 2 ? 1 : -1) * (0.2 + i * 0.2));
      wind(at, 0.1, (i % 2 ? -1 : 1) * 0.6, 5);
    }
  }
  for (const [at, pan] of [[2.1, -0.5], [2.35, 0.5], [2.6, 0]]) {
    tone(PULL + at, 320, { type: "sawtooth", peak: 0.035, attack: 0.08, length: 0.6, to: 560, pan, wet: 0.2 });
    puff(PULL + at + 0.6, { from: 2600, q: 5, peak: 0.16, length: 0.02, pan });
  }
  charge(SERIES - 0.85, 0.83, 0.08, 0, 2100, 8800);

  // 28.3: right in the face
  for (let i = 0; i < 4; i += 1) {
    const at = SERIES + i * BEAT;
    bulb(at, 0.9, [-0.3, 0.3, -0.15, 0][i]);
    shutter(at, 0.8);
    wind(at + 0.16, 0.2, i % 2 ? -0.3 : 0.3, 7);
    puff(at + 0.05, { from: 3600, q: 1.4, peak: 0.14, attack: 0.02, length: 0.28, wet: 0.3 });
  }
  // the glove comes over the lens
  cloth(SERIES + BEAT * 1.9, 0.5, 0.35, 0.4);
  for (let i = 0; i < 12; i += 1) {
    tone(SERIES + BEAT * 2.7 + i * 0.03, 130 + i * 6 + between(-10, 10), { type: "sawtooth", peak: 0.06, length: 0.035, wet: 0.05 });
  }
  puff(SERIES + BEAT * 3.2, { filter: "lowpass", from: 700, to: 160, peak: 0.55, attack: 0.1, length: 0.4, wet: 0 });
  shutter(PICTURE, 1);
  clunk(PICTURE + 0.03, 0.6, 0);
  boom(PICTURE, 0.85, 0.8);

  // 30.2: the camera gives out the photo, and it falls on the stones
  tone(PICTURE + 0.2, 128, { type: "sawtooth", peak: 0.1, attack: 0.03, length: 0.62, to: 148, wet: 0.1 });
  puff(PICTURE + 0.2, { from: 1500, to: 2200, q: 2, peak: 0.12, attack: 0.04, length: 0.6, wet: 0.1 });
  flaps(PICTURE + 0.5, PICTURE + 0.93, 0.09, () => 0.22, (p) => lerp(0.5, 0, p));
  slap(PICTURE + 0.95, 0.5);
  puff(PICTURE + 1.15, { from: 2100, q: 1, peak: 0.13, length: 0.06 });
  // the thread runs over the stones
  for (let at = PICTURE + 1.6; at < HEART - 0.4; at += 0.42) cloth(at, 0.4, 0.07, Math.sin(at * 1.8) * 0.6);
  // he goes away
  for (let i = 0; i < 9; i += 1) step(PICTURE + 2 + i * BEAT * 1.5, 0.26 * 0.84 ** i, lerp(0.2, 0.9, i / 8), i > 3);
  heartbeat(HEART, 0.6);
  twang(HEART, 294, 0.06, 0);
}

export const recordFlashSounds = async () => encodeAac(await render(SOUNDS_S, compose));
