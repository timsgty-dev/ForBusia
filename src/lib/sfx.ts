/**
 * Small sound effects, synthesised in the browser like the snowmen and the
 * music box: no files to load. Browsers only allow sound after a tap, so the
 * one shared AudioContext is made on the first tap; effects asked for before
 * that are skipped silently.
 */

const VOLUME = 0.55;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;

/** Makes (or wakes) the context; call only from a tap. */
function wake(): AudioContext | null {
  if (!ctx) {
    try {
      ctx = new AudioContext();
    } catch {
      return null;
    }
    master = ctx.createGain();
    master.gain.value = VOLUME;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** The context if sound is allowed already, else null. */
function ready(): { ctx: AudioContext; out: GainNode; now: number } | null {
  if (!ctx || !master || ctx.state === "closed") return null;
  if (document.visibilityState === "hidden") return null;
  return { ctx, out: master, now: ctx.currentTime + 0.01 };
}

/** Lets later effects play: the first tap anywhere opens the sound. */
export function installSfx() {
  const unlock = () => {
    wake();
  };
  // iOS opens the sound only on the end of a touch, others on its start
  for (const type of ["pointerdown", "touchend", "click", "keydown"]) {
    window.addEventListener(type, unlock, { capture: true, passive: true });
  }
}

function noise(c: AudioContext): AudioBuffer {
  if (!noiseBuffer) {
    noiseBuffer = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

type ToneOptions = {
  type?: OscillatorType;
  peak?: number;
  attack?: number;
  length?: number;
  /** Frequency at the end of the attack + `slideS`. */
  slideTo?: number;
  slideS?: number;
  pan?: number;
};

function tone(at: number, freq: number, options: ToneOptions = {}) {
  const r = ready();
  if (!r) return;
  const {
    type = "sine",
    peak = 0.2,
    attack = 0.006,
    length = 0.2,
    slideTo,
    slideS = 0.08,
    pan = 0,
  } = options;
  const osc = r.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + slideS);
  const gain = r.ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(peak, at + attack);
  gain.gain.setTargetAtTime(0, at + attack, (length - attack) / 4);
  const panner = r.ctx.createStereoPanner();
  panner.pan.value = pan;
  osc.connect(gain).connect(panner).connect(r.out);
  osc.start(at);
  osc.stop(at + length + 0.1);
}

type NoiseOptions = {
  filter?: BiquadFilterType;
  from: number;
  to?: number;
  q?: number;
  peak?: number;
  attack?: number;
  length?: number;
};

function hiss(at: number, options: NoiseOptions) {
  const r = ready();
  if (!r) return;
  const { filter = "bandpass", from, to, q = 1, peak = 0.2, attack = 0.005, length = 0.15 } = options;
  const src = r.ctx.createBufferSource();
  src.buffer = noise(r.ctx);
  const f = r.ctx.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, at);
  if (to) f.frequency.exponentialRampToValueAtTime(to, at + length);
  const gain = r.ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(peak, at + attack);
  gain.gain.setTargetAtTime(0, at + attack, (length - attack) / 4);
  src.connect(f).connect(gain).connect(r.out);
  src.start(at, Math.random() * 0.5, length + 0.2);
}

/** A soft rounded note with a quiet octave above: sounds like a little bell. */
function bell(at: number, freq: number, peak = 0.16, length = 0.9) {
  tone(at, freq, { type: "sine", peak, length, attack: 0.004 });
  tone(at, freq * 2, { type: "sine", peak: peak * 0.3, length: length * 0.5 });
  tone(at, freq * 3.01, { type: "sine", peak: peak * 0.08, length: length * 0.3 });
}

/** C major scale, so that any run of notes sounds friendly. */
const scale = [261.6, 293.7, 329.6, 349.2, 392, 440, 493.9];
const note = (step: number) => scale[step % 7] * 2 ** Math.floor(step / 7);

/* ---------- effects ---------- */

/** Light bubbly pop: taps on cards and buttons. */
export function sfxTap() {
  const r = ready();
  if (!r) return;
  tone(r.now, 520, { peak: 0.18, length: 0.12, slideTo: 880, slideS: 0.05 });
  hiss(r.now, { from: 3000, q: 2, peak: 0.05, length: 0.03 });
}

/** Tiny tick for picking an option. */
export function sfxSelect() {
  const r = ready();
  if (!r) return;
  tone(r.now, 1320, { type: "triangle", peak: 0.09, length: 0.07 });
}

/** Two bright notes: an answer is saved. */
export function sfxSuccess() {
  const r = ready();
  if (!r) return;
  bell(r.now, note(9), 0.15, 0.6);
  bell(r.now + 0.11, note(11), 0.17, 0.9);
}

/** One step up a scale: day `index` (from 0) is ticked off. */
export function sfxCount(index: number) {
  const r = ready();
  if (!r) return;
  tone(r.now, note(7 + index), { type: "triangle", peak: 0.11, length: 0.16 });
  tone(r.now, note(7 + index) * 2, { peak: 0.04, length: 0.1 });
}

/** Glittering run: something turns into something else. */
export function sfxSparkle(delayS = 0) {
  const r = ready();
  if (!r) return;
  for (let i = 0; i < 7; i += 1) {
    bell(r.now + delayS + i * 0.055, note(14 + ((i * 3) % 8)), 0.06, 0.4);
  }
}

/** Chocolates dropping into the box, one plop every `stepS`, from `delayS`. */
export function sfxPlops(count: number, delayS: number, stepS: number) {
  const r = ready();
  if (!r) return;
  for (let i = 0; i < count; i += 1) {
    const at = r.now + delayS + i * stepS;
    const pan = ((i % 5) - 2) * 0.2;
    tone(at, 420 - (i % 5) * 30, { peak: 0.13, length: 0.12, slideTo: 180, slideS: 0.09, pan });
  }
}

/** A lid shut on a box. */
export function sfxThud(delayS = 0) {
  const r = ready();
  if (!r) return;
  const at = r.now + delayS;
  tone(at, 150, { peak: 0.35, length: 0.25, slideTo: 60, slideS: 0.15 });
  hiss(at, { filter: "lowpass", from: 900, to: 200, peak: 0.18, length: 0.18 });
}

/** A lid popping off a box. */
export function sfxLidPop(delayS = 0) {
  const r = ready();
  if (!r) return;
  const at = r.now + delayS;
  hiss(at, { from: 1800, q: 3, peak: 0.12, length: 0.05 });
  tone(at, 300, { peak: 0.2, length: 0.16, slideTo: 720, slideS: 0.07 });
}

/** Rising notes, a bit like a music box: the happy end of something. */
export function sfxChime(delayS = 0) {
  const r = ready();
  if (!r) return;
  [7, 9, 11, 14, 16].forEach((step, i) => {
    bell(r.now + delayS + i * 0.12, note(step), 0.14, 1.3);
  });
}

/** Wrapping paper being torn. */
export function sfxRip() {
  const r = ready();
  if (!r) return;
  for (let i = 0; i < 6; i += 1) {
    hiss(r.now + i * 0.07, {
      from: 1200 + i * 350,
      to: 2600 + i * 300,
      q: 1.5,
      peak: 0.13 - i * 0.012,
      length: 0.09,
    });
  }
}

/* ---------- Орешек ---------- */

/** Runs `play` as soon as sound is allowed: now, or right after the first tap. */
export function whenSoundReady(play: () => void): () => void {
  if (ctx && ctx.state !== "closed") {
    play();
    return () => {};
  }
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    off();
    // let the tap open the context first
    window.setTimeout(play, 0);
  };
  const off = () => {
    for (const type of ["pointerdown", "touchend", "click", "keydown"]) {
      window.removeEventListener(type, go, true);
    }
  };
  for (const type of ["pointerdown", "touchend", "click", "keydown"]) {
    window.addEventListener(type, go, true);
  }
  return () => {
    done = true;
    off();
  };
}

type Vowel = "a" | "i" | "o";
const vowels: Record<Vowel, [number, number, number][]> = {
  a: [[850, 5, 1], [1450, 7, 0.5], [2800, 9, 0.15]],
  i: [[480, 5, 1], [2600, 9, 0.35], [3400, 10, 0.12]],
  o: [[560, 5, 1], [950, 6, 0.45], [2600, 10, 0.08]],
};

/** One syllable of a small high voice: his «ха», «хи», «ой». */
function syllable(at: number, pitch: number, length: number, vowel: Vowel, loud: number, endPitch = pitch * 0.9, pan = 0) {
  const r = ready();
  if (!r) return;
  const c = r.ctx;
  const mouth = c.createGain();
  const panner = c.createStereoPanner();
  panner.pan.value = pan;
  panner.connect(r.out);
  for (const [freq, q, level] of vowels[vowel]) {
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.value = level * 2.2;
    mouth.connect(f).connect(g).connect(panner);
  }
  const env = c.createGain();
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(loud, at + 0.02);
  env.gain.setTargetAtTime(0, at + length * 0.6, length / 5);
  env.connect(mouth);
  const osc = c.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(pitch, at);
  osc.frequency.linearRampToValueAtTime(endPitch, at + length);
  osc.connect(env);
  osc.start(at);
  osc.stop(at + length + 0.15);
  // the breathy «х» before the vowel
  hiss(at - 0.03, { from: 2400, q: 0.8, peak: loud * 0.5, length: 0.06 });
}

/** Light quick steps on the snow for `lengthS`, moving across the stereo field. */
export function sfxSteps(lengthS: number, stepS = 0.12, fromPan = 0, toPan = 0, delayS = 0) {
  const r = ready();
  if (!r) return;
  const count = Math.max(1, Math.round(lengthS / stepS));
  for (let i = 0; i < count; i += 1) {
    const at = r.now + delayS + i * stepS;
    const pan = fromPan + ((toPan - fromPan) * i) / count;
    const r2 = ready();
    if (!r2) return;
    const src = r2.ctx.createBufferSource();
    src.buffer = noise(r2.ctx);
    const f = r2.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = i % 2 ? 1700 : 1300;
    f.Q.value = 1.2;
    const g = r2.ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.11, at + 0.004);
    g.gain.setTargetAtTime(0, at + 0.01, 0.018);
    const p = r2.ctx.createStereoPanner();
    p.pan.value = pan;
    src.connect(f).connect(g).connect(p).connect(r2.out);
    src.start(at, Math.random() * 0.8, 0.1);
  }
}

/** «Ой!» — he trips. */
export function sfxOops(delayS = 0) {
  const r = ready();
  if (!r) return;
  syllable(r.now + delayS, 620, 0.22, "o", 0.3, 980);
}

/** Face first into the snow. */
export function sfxFlop(delayS = 0) {
  const r = ready();
  if (!r) return;
  const at = r.now + delayS;
  hiss(at, { filter: "lowpass", from: 2200, to: 300, peak: 0.32, attack: 0.008, length: 0.35 });
  tone(at, 120, { peak: 0.28, length: 0.2, slideTo: 55, slideS: 0.12 });
}

/** Shakes the snow off himself: «брр». */
export function sfxShake(delayS = 0) {
  const r = ready();
  if (!r) return;
  for (let i = 0; i < 9; i += 1) {
    hiss(r.now + delayS + i * 0.045, { from: 2600, q: 1, peak: 0.08, length: 0.035 });
  }
  syllable(r.now + delayS + 0.05, 300, 0.4, "o", 0.12, 260);
}

/** «Пс-с». */
export function sfxPsst() {
  const r = ready();
  if (!r) return;
  hiss(r.now, { filter: "highpass", from: 1500, peak: 0.2, length: 0.03 });
  hiss(r.now + 0.08, { filter: "highpass", from: 4500, peak: 0.14, attack: 0.05, length: 0.45 });
  hiss(r.now + 0.62, { filter: "highpass", from: 4500, peak: 0.12, attack: 0.04, length: 0.35 });
}

/** A speech bubble pops up. */
export function sfxBubble() {
  const r = ready();
  if (!r) return;
  tone(r.now, 700, { peak: 0.14, length: 0.14, slideTo: 1400, slideS: 0.06 });
}

/** A tap on a locked button: a dull «bonk». */
export function sfxLocked() {
  const r = ready();
  if (!r) return;
  tone(r.now, 220, { type: "square", peak: 0.07, length: 0.1, slideTo: 160, slideS: 0.08 });
  tone(r.now, 110, { peak: 0.2, length: 0.12 });
}

/** He can barely hold his laughter: a stifled «хи». */
export function sfxSnicker() {
  const r = ready();
  if (!r) return;
  syllable(r.now, 760, 0.09, "i", 0.12, 720);
}

/** Bursts out laughing: «ха-ха-ха-ха!». */
export function sfxLaugh() {
  const r = ready();
  if (!r) return;
  const pitches = [640, 700, 660, 610, 570, 540, 520];
  pitches.forEach((pitch, i) => {
    syllable(r.now + i * 0.16, pitch, 0.12, i % 3 === 2 ? "i" : "a", 0.3 - i * 0.025, pitch * 0.88);
  });
}

/* ---------- the dark scene behind «Что-то особенное» ---------- */

/** A deep rush, as if falling into the night: the card opens up. */
export function sfxWhoosh() {
  const r = ready();
  if (!r) return;
  hiss(r.now, { filter: "bandpass", from: 250, to: 1600, q: 0.7, peak: 0.22, attack: 0.35, length: 1 });
  tone(r.now, 90, { peak: 0.22, attack: 0.3, length: 1.4, slideTo: 45, slideS: 1.2 });
}

/** Wind and a low hum in the dark; returns a function that fades them out. */
export function sfxDarkness(): () => void {
  const r = ready();
  if (!r) return () => {};
  const c = r.ctx;
  const bus = c.createGain();
  bus.gain.setValueAtTime(0, r.now);
  bus.gain.linearRampToValueAtTime(1, r.now + 2.5);
  bus.connect(r.out);

  const hum = [55, 55.6, 82.4].map((freq) => {
    const osc = c.createOscillator();
    osc.frequency.value = freq;
    const g = c.createGain();
    g.gain.value = 0.07;
    osc.connect(g).connect(bus);
    osc.start(r.now);
    return osc;
  });

  const wind = c.createBufferSource();
  wind.buffer = noise(c);
  wind.loop = true;
  const band = c.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 420;
  band.Q.value = 0.9;
  const sway = c.createOscillator();
  sway.frequency.value = 0.13;
  const swayDepth = c.createGain();
  swayDepth.gain.value = 220;
  sway.connect(swayDepth).connect(band.frequency);
  const windLevel = c.createGain();
  windLevel.gain.value = 0.09;
  wind.connect(band).connect(windLevel).connect(bus);
  wind.start(r.now);
  sway.start(r.now);

  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    const now = c.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(0, now, 0.4);
    for (const node of [...hum, wind, sway]) node.stop(now + 2);
  };
}

/** Slow steps on stone, with a little echo: you walk towards the light. */
export function sfxWalk(lengthS: number, stepS = 0.62, delayS = 0) {
  const r = ready();
  if (!r) return;
  const c = r.ctx;
  const echo = c.createDelay();
  echo.delayTime.value = 0.19;
  const echoLevel = c.createGain();
  echoLevel.gain.value = 0.28;
  echo.connect(echoLevel).connect(r.out);
  const count = Math.floor(lengthS / stepS);
  for (let i = 0; i < count; i += 1) {
    const at = r.now + delayS + i * stepS;
    // a little louder as you come closer to whatever is there
    const loud = 0.12 + (0.1 * i) / count;
    const src = c.createBufferSource();
    src.buffer = noise(c);
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 700;
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(loud, at + 0.006);
    g.gain.setTargetAtTime(0, at + 0.01, 0.03);
    const p = c.createStereoPanner();
    p.pan.value = i % 2 ? 0.15 : -0.15;
    src.connect(f).connect(g).connect(p);
    p.connect(r.out);
    p.connect(echo);
    src.start(at, Math.random() * 0.8, 0.15);
    tone(at, 70, { peak: loud * 0.8, length: 0.09 });
  }
}

/** Faint crackle of a small flame for `lengthS`. */
export function sfxCrackle(lengthS: number, delayS = 0) {
  const r = ready();
  if (!r) return;
  for (let t = 0; t < lengthS; t += 0.06 + Math.random() * 0.22) {
    hiss(r.now + delayS + t, { from: 2500 + Math.random() * 3000, q: 4, peak: 0.02 + Math.random() * 0.04, length: 0.015 });
  }
}

/** The flame goes out: a short breath and the click of a lighter's lid. */
export function sfxSnuff(delayS = 0) {
  const r = ready();
  if (!r) return;
  const at = r.now + delayS;
  hiss(at, { filter: "lowpass", from: 2600, to: 300, peak: 0.2, attack: 0.02, length: 0.35 });
  tone(at + 0.32, 2900, { type: "triangle", peak: 0.08, length: 0.04 });
  tone(at + 0.33, 1700, { type: "square", peak: 0.04, length: 0.05 });
}

/** A low «dun» in the dark, before the words. */
export function sfxSting(delayS = 0) {
  const r = ready();
  if (!r) return;
  const at = r.now + delayS;
  tone(at, 73.4, { peak: 0.32, attack: 0.02, length: 2.6 });
  tone(at, 110, { peak: 0.1, attack: 0.02, length: 1.8 });
  tone(at, 155.6, { type: "triangle", peak: 0.04, attack: 0.3, length: 2.4 });
}

/** A barely heard tick for every whispered letter. */
export function sfxWhisper() {
  const r = ready();
  if (!r) return;
  hiss(r.now, { filter: "highpass", from: 3800, peak: 0.035, length: 0.04 });
}

const ruVowels = /[аеёиоуыэюя]/gi;
const whisperVowels: [number, number][] = [[700, 1200], [450, 2200], [550, 900], [350, 2600], [600, 1700]];

/**
 * A whispered word: breath shaped by vowels, one burst per syllable.
 * `pan` puts the voice to one side; near 1 or −1 it is right at your ear.
 */
export function sfxWhisperWord(word: string, pan = 0) {
  const r = ready();
  if (!r) return;
  const c = r.ctx;
  const syllables = Math.max(1, (word.match(ruVowels) ?? []).length);
  const panner = c.createStereoPanner();
  panner.pan.value = pan;
  panner.connect(r.out);
  let at = r.now;
  for (let i = 0; i < syllables; i += 1) {
    const length = 0.09 + Math.random() * 0.05;
    const [f1, f2] = whisperVowels[(word.charCodeAt(i) + i) % whisperVowels.length];
    const src = c.createBufferSource();
    src.buffer = noise(c);
    const env = c.createGain();
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(0.5, at + 0.02);
    env.gain.setTargetAtTime(0, at + length * 0.7, length / 4);
    for (const [freq, level] of [[f1, 1], [f2, 0.6], [5200, 0.25]] as const) {
      const f = c.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = freq;
      f.Q.value = freq > 4000 ? 2 : 6;
      const g = c.createGain();
      g.gain.value = level * 0.5;
      env.connect(f).connect(g).connect(panner);
    }
    src.connect(env);
    src.start(at, Math.random() * 0.8, length + 0.2);
    at += length + 0.02;
  }
}

/** A slow breath very close, on one side: somebody is right next to you. */
export function sfxBreath(delayS = 0, pan = -0.85) {
  const r = ready();
  if (!r) return;
  const c = r.ctx;
  const panner = c.createStereoPanner();
  panner.pan.value = pan;
  panner.connect(r.out);
  [0, 1.5].forEach((offset, i) => {
    const at = r.now + delayS + offset;
    const src = c.createBufferSource();
    src.buffer = noise(c);
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(i ? 900 : 600, at);
    f.frequency.linearRampToValueAtTime(i ? 500 : 1100, at + 1.1);
    f.Q.value = 0.8;
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.16, at + 0.45);
    g.gain.linearRampToValueAtTime(0, at + 1.2);
    src.connect(f).connect(g).connect(panner);
    src.start(at, Math.random() * 0.5, 1.3);
  });
}

export type TenseMusic = {
  /** Silence for a moment (the flame goes out), then slowly back. */
  cut: (silenceS: number, backS: number) => void;
  /** From here on the heartbeat in the bass is heard. */
  heartbeat: () => void;
  stop: () => void;
};

/**
 * Quiet, tense music in D minor: a dark pad with a semitone rubbing in it,
 * a few far-away notes with echo, and later a heartbeat in the bass.
 */
export function startTenseMusic(): TenseMusic {
  const r = ready();
  const none: TenseMusic = { cut: () => {}, heartbeat: () => {}, stop: () => {} };
  if (!r) return none;
  const c = r.ctx;
  const bus = c.createGain();
  bus.gain.setValueAtTime(0, r.now);
  bus.gain.linearRampToValueAtTime(0.8, r.now + 4);
  bus.connect(r.out);

  // echo for the far-away notes
  const echo = c.createDelay(1.5);
  echo.delayTime.value = 0.6;
  const feedback = c.createGain();
  feedback.gain.value = 0.45;
  const echoTone = c.createBiquadFilter();
  echoTone.type = "lowpass";
  echoTone.frequency.value = 2000;
  echo.connect(echoTone).connect(feedback).connect(echo);
  echoTone.connect(bus);

  // the pad: D, A and a rubbing E♭, slowly swelling
  const padFilter = c.createBiquadFilter();
  padFilter.type = "lowpass";
  padFilter.frequency.value = 700;
  const padLevel = c.createGain();
  padLevel.gain.value = 0.05;
  const swell = c.createOscillator();
  swell.frequency.value = 0.07;
  const swellDepth = c.createGain();
  swellDepth.gain.value = 0.025;
  swell.connect(swellDepth).connect(padLevel.gain);
  padFilter.connect(padLevel).connect(bus);
  const pad = [146.8, 147.5, 220, 311.1].map((freq) => {
    const osc = c.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq;
    osc.connect(padFilter);
    osc.start(r.now);
    return osc;
  });
  swell.start(r.now);

  const BEAT = 0.8;
  // a slow, broken line, high and far: D F E · A B♭ A
  const melody: [number, number][] = [[0, 587.3], [3, 698.5], [6, 659.3], [9, 440], [12, 466.2], [14, 440]];
  let beating = false;
  let beat = 0;
  let nextAt = r.now + 2;

  const pluck = (at: number, freq: number) => {
    const osc = c.createOscillator();
    osc.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.06, at + 0.01);
    g.gain.setTargetAtTime(0, at + 0.02, 0.6);
    osc.connect(g);
    g.connect(bus);
    g.connect(echo);
    osc.start(at);
    osc.stop(at + 3);
  };

  const thump = (at: number, loud: number) => {
    const osc = c.createOscillator();
    osc.frequency.setValueAtTime(70, at);
    osc.frequency.exponentialRampToValueAtTime(40, at + 0.15);
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(loud, at + 0.01);
    g.gain.setTargetAtTime(0, at + 0.02, 0.06);
    osc.connect(g).connect(bus);
    osc.start(at);
    osc.stop(at + 0.5);
  };

  const timer = window.setInterval(() => {
    while (nextAt < c.currentTime + 1) {
      const step = beat % 16;
      for (const [at, freq] of melody) if (at === step) pluck(nextAt, freq);
      if (beating && step % 2 === 0) {
        thump(nextAt, 0.3);
        thump(nextAt + 0.24, 0.18);
      }
      beat += 1;
      nextAt += BEAT;
    }
  }, 250);

  let stopped = false;
  return {
    cut: (silenceS, backS) => {
      const now = c.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(0, now, 0.03);
      bus.gain.setValueAtTime(0, now + silenceS);
      bus.gain.linearRampToValueAtTime(0.9, now + silenceS + backS);
    },
    heartbeat: () => {
      beating = true;
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      window.clearInterval(timer);
      const now = c.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(0, now, 0.4);
      for (const osc of [...pad, swell]) osc.stop(now + 2);
    },
  };
}
