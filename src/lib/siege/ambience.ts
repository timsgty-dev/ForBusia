/*
 * What the places of the hack sound like. Three layers: the author's endless track,
 * further away or nearer from place to place; an even background; and stray sounds
 * that come now and then from somewhere aside. Everything but the track is made here.
 */

import { useEffect } from "react";
import loopUrl from "../../assets/quest/film/siege-loop.mp3?url";
import { recording } from "../film/recording";
import { soundOutput } from "../sfx";
import type { Feel } from "./feelings";

export type Place = "cat" | "sea" | "under" | "hands" | "lanterns" | "white" | "void" | "run" | "machine" | "dead" | "cipher" | "lock" | "meet";

/** Where scripts/siege-music/make-loop.mjs has joined the end to the beginning. */
const LOOP_FROM = 81.59;
const LOOP_TO = 210.8838;
const CHANGE_S = 2.5;

type Kit = { ctx: AudioContext; bus: GainNode; echo: GainNode; noise: AudioBuffer };
let kit: Kit | null = null;

/** Null until she has touched the screen. */
function open(): Kit | null {
  const sound = soundOutput();
  if (!sound) return null;
  const { ctx, out } = sound;
  if (kit?.ctx === ctx) return kit;
  const bus = ctx.createGain();
  bus.connect(out);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const dots = noise.getChannelData(0);
  for (let i = 0; i < dots.length; i += 1) dots[i] = Math.random() * 2 - 1;
  // a big wet room: noise that dies away
  const room = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 2.6), ctx.sampleRate);
  for (const side of [0, 1]) {
    const wall = room.getChannelData(side);
    for (let i = 0; i < wall.length; i += 1) wall[i] = (Math.random() * 2 - 1) * (1 - i / wall.length) ** 3.2;
  }
  const echo = ctx.createGain();
  const hall = ctx.createConvolver();
  hall.buffer = room;
  echo.connect(hall).connect(bus);
  kit = { ctx, bus, echo, noise };
  return kit;
}

type Shot = { vol: number; len: number; delay?: number; /** -1 left, 1 right. */ pan?: number; /** How much of it the room gives back. */ far?: number; swell?: number };

/** The way out for one sound: its rise and fall, its side, its echo. */
function exit(k: Kit, { vol, len, delay = 0, pan = 0, far = 0.3, swell = 0.01 }: Shot) {
  const at = k.ctx.currentTime + 0.02 + delay;
  const gain = k.ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(vol, at + swell);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(len, swell + 0.02));
  const side = k.ctx.createStereoPanner();
  side.pan.value = pan;
  gain.connect(side).connect(k.bus);
  const send = k.ctx.createGain();
  send.gain.value = far;
  side.connect(send).connect(k.echo);
  return { at, gain };
}

function tone(type: OscillatorType, from: number, to: number, shot: Shot, shake?: { rate: number; depth: number }) {
  const k = open();
  if (!k) return;
  const { at, gain } = exit(k, shot);
  const source = k.ctx.createOscillator();
  source.type = type;
  source.frequency.setValueAtTime(from, at);
  source.frequency.exponentialRampToValueAtTime(to, at + shot.len);
  if (shake) {
    const lfo = k.ctx.createOscillator();
    const deep = k.ctx.createGain();
    lfo.frequency.value = shake.rate;
    deep.gain.value = shake.depth;
    lfo.connect(deep).connect(source.frequency);
    lfo.start(at);
    lfo.stop(at + shot.len + 0.05);
  }
  source.connect(gain);
  source.start(at);
  source.stop(at + shot.len + 0.05);
}

function hiss(type: BiquadFilterType, from: number, to: number, q: number, shot: Shot) {
  const k = open();
  if (!k) return;
  const { at, gain } = exit(k, shot);
  const source = k.ctx.createBufferSource();
  source.buffer = k.noise;
  source.loop = true;
  const filter = k.ctx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + shot.len);
  source.connect(filter).connect(gain);
  source.start(at, Math.random() * 3);
  source.stop(at + shot.len + 0.05);
}

const any = (a: number, b: number) => a + Math.random() * (b - a);
const aside = () => (Math.random() < 0.5 ? -1 : 1) * any(0.35, 0.95);

/* ---- stray sounds ---- */

const drip = () => {
  const pan = aside();
  const note = any(700, 1500);
  tone("sine", note, note * 1.9, { vol: 0.07, len: 0.07, pan, far: 1 });
  tone("sine", note * 0.8, note * 1.5, { vol: 0.035, len: 0.06, delay: 0.11, pan, far: 1 });
};
const creak = () => {
  const pan = aside();
  const base = any(60, 95);
  for (let i = 0; i < 9; i += 1) tone("sawtooth", base * (1 + i * 0.05), base * (1.1 + i * 0.05), { vol: 0.022, len: 0.07 + Math.random() * 0.05, delay: i * any(0.09, 0.13), pan, far: 0.7 });
};
/** Claws on wood, from inside. */
const scratch = () => {
  const pan = aside();
  const times = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < times; i += 1) hiss("bandpass", any(2600, 3400), 1500, 5, { vol: 0.13, len: 0.19, delay: i * 0.24, swell: 0.05, pan, far: 0.5 });
};
const growl = () => tone("sawtooth", 78, 52, { vol: 0.075, len: 1.9, swell: 0.7, pan: aside() * 0.5, far: 0.5 }, { rate: 24, depth: 26 });
/** Words that cannot be made out. */
const whisper = () => {
  const pan = aside();
  let at = 0;
  for (let i = 0; i < 6; i += 1) {
    const len = any(0.09, 0.24);
    hiss("bandpass", any(1300, 3600), any(1300, 3600), 6, { vol: 0.085, len, delay: at, swell: len * 0.4, pan, far: 0.8 });
    at += len + any(0.01, 0.09);
  }
};
const gust = () => hiss("bandpass", 320, 820, 2.5, { vol: 0.16, len: 3.6, swell: 1.7, pan: aside(), far: 0.4 });
/** A cathedral bell; `deep` when the water is over it. */
const bell = (deep = false) => {
  const pan = aside() * 0.6;
  const base = deep ? 164 : 220;
  [1, 2, 2.4, 3, 4.2].forEach((over, i) => tone("sine", base * over, base * over * 0.994, { vol: 0.055 / (1 + i * 0.7), len: 4.2 - i * 0.6, pan, far: 1 }));
};
export const rumble = () => {
  hiss("lowpass", 420, 90, 0.7, { vol: 0.42, len: 3.4, swell: 0.12, pan: aside() * 0.5, far: 0.8 });
  hiss("lowpass", 900, 160, 0.7, { vol: 0.12, len: 1.1, swell: 0.03, far: 0.8 });
};
/** The timbers of something big under the waves. */
const hull = () => tone("triangle", 210, 118, { vol: 0.05, len: 2.3, swell: 0.8, pan: aside(), far: 1 }, { rate: 5.5, depth: 16 });
const bubbles = () => {
  const pan = aside();
  for (let i = 0; i < 6; i += 1) tone("sine", any(170, 320), any(420, 700), { vol: 0.05, len: 0.1, delay: i * any(0.07, 0.16), pan, far: 0.6 });
};
const relay = () => {
  const pan = aside();
  for (let i = 0; i < 2 + Math.random() * 4; i += 1) hiss("highpass", 3000, 3000, 1, { vol: 0.07, len: 0.018, delay: i * any(0.05, 0.14), swell: 0.003, pan, far: 0.3 });
};
const modem = () => {
  const pan = aside();
  for (let i = 0; i < 12; i += 1) tone("square", any(600, 2400), any(600, 2400), { vol: 0.013, len: 0.05, delay: i * 0.055, pan, far: 0.2 });
};
/** A bad lamp. */
const buzz = () => {
  const pan = aside();
  for (let i = 0; i < 4; i += 1) tone("sawtooth", 100, 100, { vol: 0.034, len: any(0.04, 0.22), delay: i * any(0.12, 0.3), pan, far: 0.3 });
};
/** A music box that is running down. */
const musicBox = () => {
  const pan = aside();
  [880, 1047, 1319, 1175, 988, 880].forEach((note, i) => tone("sine", note * (1 - i * 0.006), note * 0.985, { vol: 0.042, len: 1.1, delay: i * (0.34 + i * 0.07), pan, far: 1 }));
};
const knock = () => {
  const pan = aside();
  for (const delay of [0, 0.32, 0.64]) {
    tone("sine", 190, 85, { vol: 0.17, len: 0.12, delay, pan, far: 0.8 });
    hiss("bandpass", 700, 400, 2, { vol: 0.09, len: 0.05, delay, pan, far: 0.8 });
  }
};
const keys = () => {
  const pan = aside();
  let at = 0;
  for (let i = 0; i < 7; i += 1) {
    hiss("bandpass", any(1800, 3200), 1400, 3, { vol: 0.08, len: 0.035, delay: at, swell: 0.004, pan, far: 0.4 });
    at += any(0.07, 0.24);
  }
};
const chain = () => {
  const pan = aside();
  for (let i = 0; i < 7; i += 1) tone("triangle", any(1500, 3300), any(1300, 2600), { vol: 0.026, len: 0.13, delay: i * any(0.05, 0.12), pan, far: 0.6 });
};
/** A clock that is out of breath: `n` ticks. */
const clock = (n = 5) => {
  const pan = aside() * 0.6;
  for (let i = 0; i < n; i += 1) hiss("bandpass", i % 2 ? 1500 : 2100, 1200, 8, { vol: 0.16, len: 0.045, delay: i * 0.62, swell: 0.004, pan, far: 0.5 });
};
const steps = () => {
  const pan = aside();
  for (let i = 0; i < 5; i += 1) hiss("lowpass", 700, 170, 1, { vol: 0.17, len: 0.13, delay: i * 0.4, pan: pan * (1 - i * 0.17), far: 0.5 });
};
const lampClink = () => {
  const pan = aside();
  [2093, 3136].forEach((note, i) => tone("sine", note, note, { vol: 0.03, len: 0.8, delay: i * 0.05, pan, far: 0.7 }));
};
const farChime = () => {
  const scale = [523, 587, 659, 784, 880, 1047];
  const pan = aside();
  for (let i = 0; i < 3; i += 1) tone("sine", scale[Math.floor(Math.random() * 6)], scale[Math.floor(Math.random() * 6)], { vol: 0.03, len: 1.6, delay: i * 0.35, pan, far: 1 });
};
const sour = () => tone("sine", any(900, 1300), any(500, 800), { vol: 0.022, len: 2.4, swell: 1, pan: aside(), far: 1 }, { rate: 6, depth: 30 });

type Stray = [from: number, to: number, play: () => void];
const strays: Record<Place, Stray[]> = {
  cat: [[3, 7, drip], [9, 19, scratch], [11, 24, creak], [14, 27, whisper], [17, 32, () => clock(4)]],
  sea: [[6, 12, gust], [9, 18, hull], [13, 24, () => bell(true)], [7, 15, bubbles]],
  under: [[0.8, 1.6, bubbles], [1.5, 3, hull]],
  hands: [[7, 14, scratch], [9, 18, gust], [10, 21, growl], [14, 26, () => bell(true)], [12, 25, whisper], [6, 13, drip]],
  lanterns: [[0.6, 0.9, steps], [1.6, 3, lampClink], [2, 4, farChime]],
  white: [[1.2, 2.4, relay]],
  void: [[3, 6, drip], [9, 16, sour], [12, 20, whisper]],
  run: [],
  machine: [[1.6, 4, relay], [3, 7, modem], [6, 12, buzz]],
  dead: [[4, 9, buzz], [8, 16, scratch], [10, 18, musicBox], [13, 24, creak], [12, 24, whisper], [15, 28, knock]],
  cipher: [[4, 8, keys], [6, 12, relay], [11, 21, growl], [8, 15, drip], [13, 25, whisper]],
  lock: [[5, 10, chain], [7, 14, () => clock(6)], [9, 18, creak], [12, 22, growl]],
  meet: [[3, 6, farChime], [8, 15, lampClink]],
};

/* ---- the even background ---- */

type Bed = { gain: GainNode; sources: AudioScheduledSourceNode[] };

/** Air through a filter that slowly breathes. */
function air(k: Kit, bed: Bed, type: BiquadFilterType, freq: number, q: number, vol: number, rate: number, sway: number) {
  const source = k.ctx.createBufferSource();
  source.buffer = k.noise;
  source.loop = true;
  const filter = k.ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = k.ctx.createGain();
  gain.gain.value = vol;
  const lfo = k.ctx.createOscillator();
  lfo.frequency.value = rate;
  const deep = k.ctx.createGain();
  deep.gain.value = freq * sway;
  const swell = k.ctx.createGain();
  swell.gain.value = vol * sway;
  lfo.connect(deep).connect(filter.frequency);
  lfo.connect(swell).connect(gain.gain);
  source.connect(filter).connect(gain).connect(bed.gain);
  bed.sources.push(source, lfo);
}

/** Notes that beat against each other. */
function hum(k: Kit, bed: Bed, type: OscillatorType, notes: number[], vol: number) {
  for (const note of notes) {
    const source = k.ctx.createOscillator();
    source.type = type;
    source.frequency.value = note;
    const gain = k.ctx.createGain();
    gain.gain.value = vol / notes.length;
    source.connect(gain).connect(bed.gain);
    bed.sources.push(source);
  }
}

const beds: Record<Place, (k: Kit, bed: Bed) => void> = {
  cat: (k, b) => (hum(k, b, "triangle", [110, 111.3, 164], 0.06), air(k, b, "lowpass", 380, 0.7, 0.09, 0.11, 0.5)),
  sea: (k, b) => (air(k, b, "lowpass", 560, 0.7, 0.2, 0.19, 0.6), air(k, b, "bandpass", 1900, 0.6, 0.035, 0.31, 0.5), air(k, b, "highpass", 4200, 0.5, 0.012, 0.07, 0.4)),
  under: (k, b) => (air(k, b, "lowpass", 220, 1, 0.32, 0.3, 0.4), hum(k, b, "sine", [98, 99], 0.06)),
  hands: (k, b) => (air(k, b, "bandpass", 430, 1.4, 0.13, 0.13, 0.6), hum(k, b, "triangle", [92.5, 98, 139], 0.06)),
  lanterns: (k, b) => (hum(k, b, "sine", [262, 330, 392], 0.05), air(k, b, "lowpass", 500, 0.7, 0.05, 0.2, 0.4)),
  white: (k, b) => hum(k, b, "sine", [3520, 3523], 0.012),
  void: (k, b) => (air(k, b, "lowpass", 260, 0.7, 0.1, 0.08, 0.4), hum(k, b, "sine", [146.8, 147.5], 0.035)),
  run: (k, b) => air(k, b, "bandpass", 900, 0.8, 0.2, 0.7, 0.6),
  machine: (k, b) => (hum(k, b, "sawtooth", [50, 100, 100.4], 0.03), air(k, b, "bandpass", 1200, 0.8, 0.035, 0.5, 0.3)),
  dead: (k, b) => (hum(k, b, "sawtooth", [100, 100.7], 0.016), air(k, b, "bandpass", 520, 1.2, 0.08, 0.12, 0.6)),
  cipher: (k, b) => (hum(k, b, "triangle", [98, 98.7, 147], 0.055), air(k, b, "lowpass", 420, 0.7, 0.07, 0.15, 0.5)),
  lock: (k, b) => (hum(k, b, "triangle", [87.3, 88.4, 123.5], 0.06), air(k, b, "lowpass", 340, 0.7, 0.08, 0.1, 0.5)),
  meet: (k, b) => (hum(k, b, "sine", [261.6, 329.6, 392, 392.8], 0.045), air(k, b, "lowpass", 600, 0.7, 0.03, 0.12, 0.4)),
};

/* ---- the track ---- */

/** Loudness of the track and how far it can be heard: 20000 is right here, 400 is behind a wall. */
const track: Record<Place, [volume: number, clear: number]> = {
  cat: [0.36, 1800],
  sea: [0.34, 5000],
  under: [0.48, 300],
  hands: [0.36, 20000],
  lanterns: [0.24, 9000],
  white: [0.14, 700],
  void: [0.29, 750],
  run: [0.41, 20000],
  machine: [0.3, 3000],
  dead: [0.31, 1300],
  cipher: [0.28, 3400],
  lock: [0.3, 2400],
  meet: [0.19, 6000],
};
/** A long track: unpacked at a lower rate, so that it takes less of the phone's memory. */
const song = recording(loopUrl, 1, 32000);
/** While the film before the hack is still on, so that the music is ready right after it. */
export const prepareTrack = () => void song.prepare().catch(() => null);

type Player = { source: AudioBufferSourceNode; filter: BiquadFilterNode; gain: GainNode };

/* ---- all of it together ---- */

let now: { place: Place; bed: Bed; timers: number[] } | null = null;
let player: Player | null = null;
let wanted: Place | null = null;
let leaving = 0;
let trying = 0;

function hush(fade: number) {
  if (!now || !kit) return;
  const { bed, timers } = now;
  now = null;
  timers.forEach((id) => window.clearTimeout(id));
  const at = kit.ctx.currentTime;
  bed.gain.gain.cancelScheduledValues(at);
  bed.gain.gain.setTargetAtTime(0, at, fade / 4);
  bed.sources.forEach((source) => source.stop(at + fade + 0.2));
}

function stopTrack(fade: number) {
  if (!player || !kit) return;
  const at = kit.ctx.currentTime;
  // it goes away from her and falls silent
  player.filter.frequency.setTargetAtTime(300, at, fade / 3);
  player.gain.gain.cancelScheduledValues(at);
  player.gain.gain.setTargetAtTime(0, at, fade / 4);
  player.source.stop(at + fade + 0.3);
  player = null;
}

function tuneTrack(k: Kit, place: Place) {
  if (!player) return;
  const [volume, clear] = track[place];
  // a wave closes over the ears at once, everything else changes slowly
  const slow = place === "under" || place === "run" ? 0.25 : CHANGE_S / 2.5;
  player.gain.gain.setTargetAtTime(volume, k.ctx.currentTime, slow);
  player.filter.frequency.setTargetAtTime(clear, k.ctx.currentTime, slow);
  // on the dead screen the tape is dying too
  player.source.playbackRate.setTargetAtTime(place === "dead" ? 0.93 : 1, k.ctx.currentTime, 0.8);
}

async function startTrack() {
  const buffer = await song.prepare().catch(() => null);
  const k = open();
  if (!buffer || !k || player || !wanted) return;
  const source = k.ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.loopStart = LOOP_FROM;
  source.loopEnd = LOOP_TO;
  const filter = k.ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 300;
  const gain = k.ctx.createGain();
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(k.bus);
  source.start(k.ctx.currentTime + 0.05);
  player = { source, filter, gain };
  tuneTrack(k, wanted);
}

/** Tries until the phone allows a sound, then lives until the place changes. */
function settle() {
  window.clearTimeout(trying);
  if (!wanted) return;
  const k = open();
  if (!k) {
    trying = window.setTimeout(settle, 400);
    return;
  }
  if (now?.place === wanted) return;
  hush(CHANGE_S);
  const place = wanted;
  const bed: Bed = { gain: k.ctx.createGain(), sources: [] };
  bed.gain.gain.value = 0;
  bed.gain.gain.setTargetAtTime(1, k.ctx.currentTime, place === "run" || place === "under" ? 0.15 : CHANGE_S / 4);
  bed.gain.connect(k.bus);
  beds[place](k, bed);
  bed.sources.forEach((source) => source.start());
  const timers: number[] = [];
  now = { place, bed, timers };
  strays[place].forEach(([from, to, play], i) => {
    const again = (first: boolean) => {
      timers[i] = window.setTimeout(() => {
        play();
        again(false);
      }, any(first ? from * 0.4 : from, to) * 1000);
    };
    again(true);
  });
  if (player) tuneTrack(k, place);
  else void startTrack();
}

function go(place: Place | null) {
  wanted = place;
  if (place) {
    window.clearTimeout(leaving);
    settle();
  } else {
    // the next picture is on its way: only if none comes does it all fade
    window.clearTimeout(leaving);
    leaving = window.setTimeout(() => {
      window.clearTimeout(trying);
      hush(3);
      stopTrack(4);
    }, 300);
  }
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (!kit) return;
    const away = document.visibilityState === "hidden";
    kit.bus.gain.setTargetAtTime(away ? 0 : 1, kit.ctx.currentTime, away ? 0.05 : 0.5);
  });
}

/** The sound of the place she is in; from picture to picture it flows without a break. */
export function useAmbience(place: Place) {
  useEffect(() => {
    go(place);
    return () => go(null);
  }, [place]);
}

/* ---- his voice without words ---- */

/** One squeak of a small creature. */
const squeak = (from: number, to: number, len: number, delay = 0, vol = 0.09) => {
  tone("triangle", from, to, { vol, len, delay, swell: 0.02, far: 0.25 }, { rate: 28, depth: from * 0.025 });
  tone("sine", from * 2, to * 2, { vol: vol * 0.3, len, delay, swell: 0.02, far: 0.25 });
};
const breath = (from: number, to: number, len: number, delay = 0) => hiss("bandpass", from, to, 2, { vol: 0.12, len, delay, swell: len * 0.35, far: 0.2 });

const sounds: Partial<Record<Feel, () => void>> = {
  terror: () => {
    breath(1200, 2600, 0.24);
    // his teeth
    for (let i = 0; i < 9; i += 1) hiss("bandpass", 3600, 3000, 6, { vol: 0.12, len: 0.025, delay: 0.4 + i * 0.075, swell: 0.004, far: 0.15 });
  },
  panic: () => (squeak(700, 1150, 0.16), squeak(950, 620, 0.22, 0.2)),
  recoil: () => (breath(1400, 3000, 0.14), squeak(620, 1300, 0.2, 0.08, 0.12)),
  plead: () => (squeak(620, 780, 0.2, 0, 0.06), squeak(780, 560, 0.34, 0.24, 0.06)),
  relief: () => (breath(1300, 2400, 0.2), breath(1900, 600, 0.9, 0.7), squeak(640, 400, 0.6, 0.75, 0.05)),
  brave: () => [660, 780, 880, 780, 940].forEach((note, i) => squeak(note, note * 1.12, 0.07, i * 0.1, 0.07)),
  sorrow: () => (breath(1500, 600, 0.8), squeak(520, 380, 0.7, 0.05, 0.05)),
  sob: () => {
    for (let i = 0; i < 3; i += 1) {
      breath(1000, 2100, 0.1, i * 0.44);
      squeak(720 - i * 60, 470 - i * 40, 0.27, 0.11 + i * 0.44, 0.08);
    }
  },
  blank: () => squeak(420, 540, 0.34, 0.1, 0.05),
  curious: () => (squeak(470, 460, 0.1, 0, 0.06), squeak(520, 820, 0.2, 0.15, 0.07)),
  secret: () => breath(2400, 1500, 0.3),
  hope: () => (breath(1200, 2000, 0.25), squeak(560, 760, 0.3, 0.22, 0.05)),
  resolve: () => (breath(900, 1500, 0.3), squeak(360, 330, 0.16, 0.36, 0.09)),
  anger: () => (squeak(520, 760, 0.12, 0, 0.11), squeak(800, 540, 0.24, 0.14, 0.11)),
  joy: () => [620, 830, 1050, 1250].forEach((note, i) => squeak(note, note * 1.15, 0.09, i * 0.09, 0.08)),
  love: () => (squeak(640, 900, 0.3, 0, 0.06), squeak(900, 760, 0.5, 0.32, 0.06)),
};

let spoke = 0;
/** For `Actor.onTurn`. Not oftener than once in a while: he must not twitter. */
export function utter(feel: Feel) {
  const at = performance.now();
  if (at - spoke < 700) return;
  spoke = at;
  sounds[feel]?.();
}

/* ---- the memories: each has a sound of its own ---- */

const remembered: Record<string, () => void> = {
  // the town hall strikes
  rynek: () => (bell(), window.setTimeout(bell, 700)),
  paper: () => [0, 0.22, 0.36].forEach((delay) => hiss("highpass", 2200, 4200, 0.8, { vol: 0.13, len: 0.2, delay, swell: 0.06, far: 0.2 })),
  // the projector starts
  cinema: () => {
    for (let i = 0; i < 26; i += 1) hiss("bandpass", 2600, 1900, 3, { vol: 0.1, len: 0.03, delay: i * (0.075 - i * 0.0009), swell: 0.004, far: 0.2 });
  },
  cafe: () => (tone("sine", 2350, 2330, { vol: 0.07, len: 0.6 }), tone("sine", 3150, 3130, { vol: 0.05, len: 0.5, delay: 0.16 }), hiss("bandpass", 900, 1500, 1, { vol: 0.07, len: 1.2, delay: 0.3, swell: 0.5 })),
  tram: () => [0, 0.2].forEach((delay) => [1245, 1865, 2490].forEach((note, i) => tone("sine", note, note * 0.997, { vol: 0.08 / (i + 1), len: 0.9, delay, far: 0.5 }))),
  cookie: () => [0, 0.07, 0.12, 0.3, 0.36].forEach((delay) => hiss("bandpass", any(1500, 3800), 900, 1.5, { vol: 0.2, len: 0.06, delay, swell: 0.004, far: 0.1 })),
  // someone grumbles kindly
  gnomes: () => [210, 185, 235, 170].forEach((note, i) => tone("sawtooth", note, note * 0.86, { vol: 0.05, len: 0.13, delay: i * 0.17, swell: 0.03 })),
  lanterns: () => (hiss("bandpass", 500, 2400, 1, { vol: 0.16, len: 0.6, swell: 0.12 }), lampClink()),
  hello: () => (tone("sine", 660, 990, { vol: 0.12, len: 0.11 }), tone("sine", 990, 1320, { vol: 0.12, len: 0.16, delay: 0.13 })),
  own: () => [1047, 1319, 1568, 2093, 2637].forEach((note, i) => tone("sine", note, note, { vol: 0.05, len: 0.9, delay: i * 0.08, far: 0.8 })),
};

/** The sound of one lit window. */
export const remember = (id: string) => (remembered[id] ?? remembered.own)();

/** The same window is taken away: everything falls and goes out. */
export const forget = () => (tone("triangle", 880, 150, { vol: 0.11, len: 1.2, far: 1 }), tone("sine", 1319, 210, { vol: 0.06, len: 1.4, delay: 0.1, far: 1 }));

export { steps as gnomeSteps };
