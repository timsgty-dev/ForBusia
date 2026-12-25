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
      adopt(new AudioContext());
    } catch {
      return null;
    }
  }
  // not only "suspended": after a call or a locked screen iOS says "interrupted"
  if (ctx && ctx.state !== "running" && ctx.state !== "closed") void ctx.resume().catch(() => {});
  return ctx;
}

function adopt(context: AudioContext) {
  ctx = context;
  master = ctx.createGain();
  master.gain.value = VOLUME;
  master.connect(ctx.destination);
}

/** The context if sound is allowed already, else null. */
function ready(): { ctx: AudioContext; out: GainNode; now: number } | null {
  if (!ctx || !master || ctx.state === "closed") return null;
  if (document.visibilityState === "hidden") return null;
  return { ctx, out: master, now: ctx.currentTime + 0.01 };
}

/** For longer music on the shared context; null until the first tap. */
export function soundOutput(): { ctx: AudioContext; out: AudioNode } | null {
  return ready();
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

/** Those who wait for the sound in whenSoundReady. */
const waiting = new Set<() => void>();
let probing = false;

/**
 * After a reload the browser may still allow sound without a new tap.
 * A trial context shows it: if it runs, it becomes the shared one.
 */
function probe() {
  if (ctx || probing) return;
  probing = true;
  let trial: AudioContext;
  try {
    trial = new AudioContext();
  } catch {
    return;
  }
  const check = () => {
    if (trial.state !== "running") return;
    trial.removeEventListener("statechange", check);
    if (ctx) {
      void trial.close();
      return;
    }
    adopt(trial);
    waiting.forEach((go) => go());
  };
  trial.addEventListener("statechange", check);
  check();
}

/** Runs `play` as soon as sound is allowed: now, or right after the first tap. */
export function whenSoundReady(play: () => void): () => void {
  if (ctx && ctx.state !== "closed") {
    play();
    return () => {};
  }
  let done = false;
  let timer = 0;
  const go = () => {
    if (done) return;
    done = true;
    off();
    // let the tap open the context first
    timer = window.setTimeout(play, 0);
  };
  const off = () => {
    waiting.delete(go);
    for (const type of ["pointerdown", "touchend", "click", "keydown"]) {
      window.removeEventListener(type, go, true);
    }
  };
  for (const type of ["pointerdown", "touchend", "click", "keydown"]) {
    window.addEventListener(type, go, true);
  }
  waiting.add(go);
  probe();
  return () => {
    done = true;
    window.clearTimeout(timer);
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

/* ---------- the quest prologue ---------- */

export type RinkMusic = {
  /** The music slows down and sinks, like a record losing power. */
  windDown: (lengthS: number) => void;
  stop: () => void;
};

/**
 * A bright winter tune on the rink: a glockenspiel melody in F major over
 * soft piano chords, a bass and sleigh bells. `windDown` slows it, lowers
 * it, muffles it and turns it to minor, as if the evening fades away.
 */
export function startRinkMusic(): RinkMusic {
  const r = ready();
  const none: RinkMusic = { windDown: () => {}, stop: () => {} };
  if (!r) return none;
  const c = r.ctx;
  const bus = c.createGain();
  bus.gain.value = 1;
  const muffle = c.createBiquadFilter();
  muffle.type = "lowpass";
  muffle.frequency.value = 12000;
  bus.connect(muffle).connect(r.out);

  const play = (at: number, freq: number, type: OscillatorType, peak: number, length: number, attack = 0.005) => {
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + attack);
    g.gain.setTargetAtTime(0, at + attack, length / 4);
    osc.connect(g).connect(bus);
    osc.start(at);
    osc.stop(at + length + 0.2);
  };
  const jingle = (at: number, peak: number) => {
    const src = c.createBufferSource();
    src.buffer = noise(c);
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 7500;
    f.Q.value = 6;
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.003);
    g.gain.setTargetAtTime(0, at + 0.004, 0.025);
    src.connect(f).connect(g).connect(bus);
    src.start(at, Math.random() * 0.8, 0.15);
  };

  // eight eighths per bar, 0 is a rest
  const melody = [
    [440, 523.3, 698.5, 659.3, 698.5, 0, 523.3, 0],
    [587.3, 698.5, 880, 784, 698.5, 0, 587.3, 0],
    [587.3, 698.5, 932.3, 880, 784, 698.5, 587.3, 0],
    [659.3, 784, 1046.5, 932.3, 880, 784, 659.3, 523.3],
  ];
  const chords = [
    [349.2, 440, 523.3],
    [293.7, 349.2, 440],
    [233.1, 293.7, 349.2],
    [261.6, 329.6, 392],
  ];
  const bass = [87.3, 73.4, 58.3, 65.4];
  // F major turns into F minor: A→A♭, D→D♭, E→E♭
  const toMinor = (f: number) => {
    const name = Math.round(12 * Math.log2(f / 440)) % 12;
    const n = (name + 12) % 12;
    return n === 0 || n === 5 || n === 7 ? f * 0.9439 : f;
  };

  let step = 0;
  let nextAt = r.now + 0.05;
  let fading: { from: number; until: number } | null = null;
  let stopped = false;
  const timer = window.setInterval(() => {
    while (!stopped && nextAt < c.currentTime + 1.2) {
      const k = fading ? Math.min(1, (nextAt - fading.from) / (fading.until - fading.from)) : 0;
      if (k >= 1) {
        stopped = true;
        break;
      }
      const eighth = 0.19 + 0.42 * k * k;
      const pitch = 1 - 0.16 * k;
      const minor = k > 0.25;
      const loud = (1 - 0.6 * k) * (k > 0.7 ? (1 - k) / 0.3 : 1);
      const tune = (f: number) => (minor ? toMinor(f) : f) * pitch;
      const bar = Math.floor(step / 8) % 4;
      const slot = step % 8;
      const m = melody[bar][slot];
      if (m) {
        play(nextAt, tune(m), "sine", 0.09 * loud, 0.5 + k);
        play(nextAt, tune(m) * 2, "sine", 0.02 * loud, 0.25);
        play(nextAt, tune(m), "triangle", 0.03 * loud, 0.15);
      }
      if (slot === 0 || slot === 4) {
        play(nextAt, tune(bass[bar]) * (slot === 4 ? 1.5 : 1), "triangle", 0.2 * loud, 0.35 + k);
      }
      if (slot === 2 || slot === 6) {
        for (const f of chords[bar]) play(nextAt, tune(f), "triangle", 0.035 * loud, 0.3 + k, 0.01);
      }
      // sleigh bells fade out first
      if (k < 0.45) jingle(nextAt, (slot % 2 ? 0.05 : 0.09) * (1 - k * 2));
      step += 1;
      nextAt += eighth;
    }
    if (stopped) window.clearInterval(timer);
  }, 100);

  return {
    windDown: (lengthS) => {
      const now = c.currentTime;
      fading = { from: now, until: now + lengthS };
      muffle.frequency.setValueAtTime(12000, now);
      muffle.frequency.exponentialRampToValueAtTime(500, now + lengthS);
      // the last notes ring out softly into silence
      bus.gain.setValueAtTime(1, now + lengthS * 0.6);
      bus.gain.linearRampToValueAtTime(0, now + lengthS + 1.5);
    },
    stop: () => {
      stopped = true;
      window.clearInterval(timer);
      bus.gain.setTargetAtTime(0, c.currentTime, 0.2);
    },
  };
}

/** Blades on ice: long swishes, left and right. */
export function sfxSkate(lengthS: number) {
  const r = ready();
  if (!r) return;
  for (let t = 0, i = 0; t < lengthS; t += 0.7 + Math.random() * 0.3, i += 1) {
    hiss(r.now + t, { from: 3800, to: 2200, q: 2.5, peak: 0.05, attack: 0.1, length: 0.5 });
  }
}

/** A big spotlight switched off: a heavy clunk and the hum dying. */
export function sfxSpotOff(delayS = 0) {
  const r = ready();
  if (!r) return;
  const at = r.now + delayS;
  hiss(at, { from: 1800, q: 3, peak: 0.25, length: 0.05 });
  tone(at, 90, { type: "square", peak: 0.08, length: 0.12 });
  tone(at, 120, { type: "sawtooth", peak: 0.03, length: 0.5, slideTo: 40, slideS: 0.5 });
}

/** Rain on stone and roofs until stopped; `level` 0..1. */
export function startRain(level = 1): () => void {
  const r = ready();
  if (!r) return () => {};
  const c = r.ctx;
  const src = c.createBufferSource();
  src.buffer = noise(c);
  src.loop = true;
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 900;
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 6000;
  const g = c.createGain();
  g.gain.setValueAtTime(0, r.now);
  g.gain.linearRampToValueAtTime(0.1 * level, r.now + 1.5);
  src.connect(hp).connect(lp).connect(g).connect(r.out);
  src.start(r.now);
  // single heavier drops now and then
  const drops = window.setInterval(() => {
    const r2 = ready();
    if (!r2) return;
    for (let i = 0; i < 3; i += 1) {
      tone(r2.now + Math.random() * 0.3, 1800 + Math.random() * 2400, { peak: 0.012 * level, length: 0.03, pan: Math.random() * 1.6 - 0.8 });
    }
  }, 300);
  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    window.clearInterval(drops);
    const now = c.currentTime;
    g.gain.cancelScheduledValues(now);
    g.gain.setTargetAtTime(0, now, 0.5);
    src.stop(now + 3);
  };
}

/** One note of a little music box: a plucked steel tooth, ringing in glass. */
export function sfxMusicBox(freq: number, lengthS = 1.6, peak = 0.11) {
  const r = ready();
  if (!r) return;
  tone(r.now, freq, { peak, length: lengthS, attack: 0.003 });
  tone(r.now, freq * 2.003, { peak: peak * 0.35, length: lengthS * 0.6, attack: 0.003 });
  tone(r.now, freq * 5.4, { peak: peak * 0.12, length: 0.12, attack: 0.002 });
  hiss(r.now, { from: 5200, q: 4, peak: peak * 0.25, length: 0.02 });
}

/** The low breath of a big dark room while the camera backs away. */
export function sfxRoomTone(lengthS: number) {
  const r = ready();
  if (!r) return;
  tone(r.now, 55, { peak: 0.1, attack: lengthS * 0.45, length: lengthS });
  tone(r.now, 82.6, { peak: 0.045, attack: lengthS * 0.5, length: lengthS });
}

/** A snow globe is shaken: the glass rings, the water swishes. */
export function sfxGlobeShake(pan = 0) {
  const r = ready();
  if (!r) return;
  tone(r.now, 2890, { peak: 0.04, length: 0.5, pan });
  tone(r.now, 4370, { peak: 0.02, length: 0.35, pan });
  hiss(r.now, { from: 700, to: 2200, q: 1.2, peak: 0.1, attack: 0.07, length: 0.26 });
}

/** A clock ticks; `deep` is the big clock of the tower. */
export function sfxTick(deep = false) {
  const r = ready();
  if (!r) return;
  hiss(r.now, { from: deep ? 900 : 3200, q: 5, peak: deep ? 0.22 : 0.1, length: 0.03 });
  tone(r.now, deep ? 210 : 1150, { type: "triangle", peak: deep ? 0.09 : 0.03, length: deep ? 0.22 : 0.04 });
}

/** Cloth against wood: the sleeve takes hold of the stand. */
export function sfxTouchWood() {
  const r = ready();
  if (!r) return;
  tone(r.now, 170, { peak: 0.14, length: 0.12, slideTo: 110 });
  hiss(r.now, { from: 900, q: 2, peak: 0.07, length: 0.05 });
}

/** The town hall clock strikes: deep bronze, far away. */
export function sfxClock(strikes: number, gapS = 0.9) {
  const r = ready();
  if (!r) return;
  for (let i = 0; i < strikes; i += 1) {
    const at = r.now + i * gapS;
    const loud = 0.2 * (1 - (i / strikes) * 0.4);
    tone(at, 98, { peak: loud, length: 3 });
    tone(at, 196.7, { peak: loud * 0.45, length: 2.2 });
    tone(at, 263, { peak: loud * 0.25, length: 1.6 });
    tone(at, 371, { peak: loud * 0.12, length: 1 });
  }
}

/**
 * Someone whistles a few notes through the lips: one pure high tone that
 * slides from note to note, wobbles a little, with breath around it.
 */
export function sfxWhistle(notes: number[] = [1318.5, 1174.7, 1568], delayS = 0) {
  const r = ready();
  if (!r) return;
  const c = r.ctx;
  const start = r.now + delayS;
  const lengths = notes.map((_, i) => (i === notes.length - 1 ? 0.95 : 0.4));
  const end = start + lengths.reduce((a, b) => a + b, 0);
  const pan = c.createStereoPanner();
  pan.pan.value = -0.25;
  pan.connect(r.out);

  const osc = c.createOscillator();
  const vib = c.createOscillator();
  vib.frequency.value = 6;
  const vibDepth = c.createGain();
  vibDepth.gain.setValueAtTime(0, start);
  vib.connect(vibDepth).connect(osc.frequency);
  const voice = c.createGain();
  voice.gain.setValueAtTime(0, start);
  osc.connect(voice).connect(pan);

  // the air through the lips, tuned to the same note
  const air = c.createBufferSource();
  air.buffer = noise(c);
  air.loop = true;
  const airTone = c.createBiquadFilter();
  airTone.type = "bandpass";
  airTone.Q.value = 9;
  const airGain = c.createGain();
  airGain.gain.setValueAtTime(0, start);
  air.connect(airTone).connect(airGain).connect(pan);

  let at = start;
  notes.forEach((freq, i) => {
    const length = lengths[i];
    if (i === 0) {
      // the first note scoops up from below
      osc.frequency.setValueAtTime(freq * 0.82, at);
      osc.frequency.exponentialRampToValueAtTime(freq, at + 0.07);
      airTone.frequency.setValueAtTime(freq * 0.82, at);
      airTone.frequency.exponentialRampToValueAtTime(freq, at + 0.07);
    } else {
      // a quick slide into the next note, lips never close
      osc.frequency.setValueAtTime(notes[i - 1], at);
      osc.frequency.exponentialRampToValueAtTime(freq, at + 0.06);
      airTone.frequency.setValueAtTime(notes[i - 1], at);
      airTone.frequency.exponentialRampToValueAtTime(freq, at + 0.06);
    }
    // each note leans in a little
    voice.gain.setValueAtTime(i === 0 ? 0 : 0.09, at);
    voice.gain.linearRampToValueAtTime(0.13, at + 0.05);
    voice.gain.linearRampToValueAtTime(0.1, at + length - 0.02);
    airGain.gain.setValueAtTime(0.035, at + 0.01);
    at += length;
  });
  // the last note wobbles and falls away
  vibDepth.gain.setValueAtTime(0, end - 0.95);
  vibDepth.gain.linearRampToValueAtTime(notes[notes.length - 1] * 0.018, end - 0.4);
  osc.frequency.setValueAtTime(notes[notes.length - 1], end - 0.2);
  osc.frequency.exponentialRampToValueAtTime(notes[notes.length - 1] * 0.88, end);
  voice.gain.setValueAtTime(0.1, end - 0.2);
  voice.gain.linearRampToValueAtTime(0, end);
  airGain.gain.setValueAtTime(0.035, end - 0.2);
  airGain.gain.linearRampToValueAtTime(0, end + 0.05);

  osc.start(start);
  vib.start(start);
  air.start(start, Math.random() * 0.5);
  osc.stop(end + 0.1);
  vib.stop(end + 0.1);
  air.stop(end + 0.1);
}

/** Paper: an envelope slides into a bag. */
export function sfxRustle(delayS = 0) {
  const r = ready();
  if (!r) return;
  for (let i = 0; i < 7; i += 1) {
    hiss(r.now + delayS + i * 0.07 + Math.random() * 0.04, { from: 2500 + Math.random() * 2500, q: 1.5, peak: 0.06, length: 0.08 });
  }
}

/** Something small and hard falls on the cobbles: «тук. тук-тук» and rolls off. */
export function sfxBounce(delayS = 0) {
  const r = ready();
  if (!r) return;
  const at = r.now + delayS;
  [0, 0.55, 0.78, 0.92, 1.0].forEach((t, i) => {
    const loud = 0.16 * (1 - i * 0.17);
    tone(at + t, 1900, { type: "triangle", peak: loud, length: 0.05, pan: 0.1 * i });
    hiss(at + t, { from: 3500, q: 6, peak: loud * 0.4, length: 0.02 });
  });
  // rolling away into the dark
  for (let t = 1.1; t < 2.1; t += 0.05) {
    hiss(at + t, { from: 2600, q: 5, peak: 0.02 * (2.1 - t), length: 0.02 });
  }
}

/** The street lamp buzzes, clicks and goes out. */
export function sfxLampOut(delayS = 0) {
  const r = ready();
  if (!r) return;
  const at = r.now + delayS;
  [0, 0.25, 0.4].forEach((t) => tone(at + t, 120, { type: "sawtooth", peak: 0.03, length: 0.1 }));
  hiss(at + 0.62, { from: 2200, q: 4, peak: 0.2, length: 0.04 });
  tone(at + 0.62, 1300, { type: "square", peak: 0.04, length: 0.03 });
}

/** The lamp comes back on with a soft hum. */
export function sfxLampOn(delayS = 0) {
  const r = ready();
  if (!r) return;
  const at = r.now + delayS;
  hiss(at, { from: 2000, q: 4, peak: 0.12, length: 0.03 });
  tone(at, 100, { type: "sawtooth", peak: 0.02, attack: 0.1, length: 1.2 });
}

const voices = new Map<string, Promise<AudioBuffer | null>>();

/** Loads a recorded line once; later calls reuse it. */
function loadVoice(url: string): Promise<AudioBuffer | null> {
  let loading = voices.get(url);
  if (!loading) {
    loading = fetch(url)
      .then((res) => res.arrayBuffer())
      .then((data) => (ctx ? ctx.decodeAudioData(data) : null))
      .then((buffer) => (buffer && ctx ? lowerVoice(ctx, buffer) : null))
      .catch(() => null);
    voices.set(url, loading);
  }
  return loading;
}

/**
 * Squeezes a line in time without changing its pitch (WSOLA: short
 * overlapping pieces, each placed where it joins the last one best),
 * so that played at the rate `pitch` it sounds lower at `tempo` speed.
 */
export function lowerVoice(
  c: BaseAudioContext,
  input: AudioBuffer,
  pitch = VOICE_PITCH,
  tempo = VOICE_TEMPO,
): AudioBuffer {
  const sr = input.sampleRate;
  const x = new Float32Array(input.length);
  for (let ch = 0; ch < input.numberOfChannels; ch += 1) {
    const d = input.getChannelData(ch);
    for (let i = 0; i < d.length; i += 1) x[i] += d[i] / input.numberOfChannels;
  }
  const stretch = pitch / tempo;
  const frame = Math.round(0.06 * sr);
  const hopOut = frame >> 1;
  const hopIn = hopOut / stretch;
  const tolerance = Math.round(0.015 * sr);
  const outLength = Math.ceil(x.length * stretch) + frame;
  const y = new Float32Array(outLength);
  const weight = new Float32Array(outLength);
  const hann = new Float32Array(frame);
  for (let i = 0; i < frame; i += 1) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (frame - 1));
  let prev = 0;
  for (let k = 0; ; k += 1) {
    const out = k * hopOut;
    const nominal = Math.round(k * hopIn);
    if (nominal + frame >= x.length || out + frame >= outLength) break;
    let at = nominal;
    if (k > 0) {
      // the piece that would naturally follow the last one
      const natural = prev + hopOut;
      let best = -Infinity;
      for (let d = -tolerance; d <= tolerance; d += 1) {
        const cand = nominal + d;
        if (cand < 0 || cand + frame >= x.length || natural + frame >= x.length) continue;
        let score = 0;
        for (let i = 0; i < hopOut; i += 2) score += x[cand + i] * x[natural + i];
        if (score > best) {
          best = score;
          at = cand;
        }
      }
    }
    for (let i = 0; i < frame; i += 1) {
      y[out + i] += x[at + i] * hann[i];
      weight[out + i] += hann[i];
    }
    prev = at;
  }
  for (let i = 0; i < outLength; i += 1) if (weight[i] > 0.1) y[i] /= weight[i];
  const result = c.createBuffer(1, outLength, sr);
  result.copyToChannel(y, 0);
  return result;
}

/** Fetches the lines ahead, so each one starts right on time. */
export function preloadVoices(urls: string[]) {
  if (ctx) urls.forEach(loadVoice);
}

/** How much lower the narrator speaks: 0.8 is about four semitones down. */
export const VOICE_PITCH = 0.8;
/** How fast he speaks: a little slower than recorded. */
export const VOICE_TEMPO = 0.95;

/**
 * A narrator's line: lower than recorded and close, as if said right
 * next to you. Dry, no echo; only the ringing top is softened.
 * Returns a stop function.
 */
export function playVoice(url: string): () => void {
  let source: AudioBufferSourceNode | null = null;
  let cancelled = false;
  loadVoice(url).then((buffer) => {
    const r = ready();
    if (!r || !buffer || cancelled) return;
    const c = r.ctx;
    source = c.createBufferSource();
    source.buffer = buffer;
    // the line was squeezed in time (lowerVoice), so playing it slower
    // lowers the voice without dragging the words
    source.playbackRate.value = VOICE_PITCH;
    const rumble = c.createBiquadFilter();
    rumble.type = "highpass";
    rumble.frequency.value = 60;
    // a little warmth
    const chest = c.createBiquadFilter();
    chest.type = "peaking";
    chest.frequency.value = 180;
    chest.Q.value = 0.9;
    chest.gain.value = 2.5;
    // softer top, so he does not ring
    const soft = c.createBiquadFilter();
    soft.type = "highshelf";
    soft.frequency.value = 4500;
    soft.gain.value = -4;
    const level = c.createGain();
    level.gain.value = 1.4;
    source.connect(rumble).connect(chest).connect(soft).connect(level).connect(r.out);
    source.start(r.now);
  });
  return () => {
    cancelled = true;
    try {
      source?.stop();
    } catch {
      // already finished
    }
  };
}

/** The bell of a tram: «дзынь-дзынь». */
export function sfxTramBell(delayS = 0) {
  const r = ready();
  if (!r) return;
  for (const gap of [0, 0.24]) {
    const at = r.now + delayS + gap;
    tone(at, 1245, { peak: 0.16, attack: 0.002, length: 0.9 });
    tone(at, 2960, { peak: 0.07, attack: 0.002, length: 0.5 });
    tone(at, 4410, { peak: 0.03, attack: 0.002, length: 0.25 });
  }
}

/** One card of an old departure board falls over. */
export function sfxFlap() {
  const r = ready();
  if (!r) return;
  hiss(r.now, { from: 1800 + Math.random() * 900, q: 2, peak: 0.09, length: 0.035 });
}

/** The punch bites through a ticket. */
export function sfxPunch(delayS = 0) {
  const r = ready();
  if (!r) return;
  const at = r.now + delayS;
  hiss(at, { from: 2600, q: 3, peak: 0.25, length: 0.04 });
  tone(at + 0.05, 190, { peak: 0.25, length: 0.16, slideTo: 80 });
}

/** The kitchen timer: three short bursts of a small bell. */
export function sfxKitchenTimer() {
  const r = ready();
  if (!r) return;
  for (let burst = 0; burst < 3; burst += 1) {
    for (let hit = 0; hit < 6; hit += 1) {
      const at = r.now + burst * 0.85 + hit * 0.07;
      tone(at, 2090, { peak: 0.14, attack: 0.002, length: 0.16 });
      tone(at, 3520, { peak: 0.06, attack: 0.002, length: 0.1 });
    }
  }
}

/* ---------- the bench by the river ---------- */

/** A domino put down on wood. */
export function sfxBone(delayS = 0) {
  const r = ready();
  if (!r) return;
  const at = r.now + delayS;
  hiss(at, { from: 2200, q: 5, peak: 0.22, length: 0.03 });
  tone(at, 320, { type: "triangle", peak: 0.14, length: 0.06 });
}

/** Quiet water under the bench, and a duck now and then. Returns a stop function. */
export function startRiver(): () => void {
  const r = ready();
  if (!r) return () => {};
  const c = r.ctx;
  const src = c.createBufferSource();
  src.buffer = noise(c);
  src.loop = true;
  const low = c.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 480;
  const level = c.createGain();
  level.gain.setValueAtTime(0, r.now);
  level.gain.linearRampToValueAtTime(0.05, r.now + 2);
  src.connect(low).connect(level).connect(r.out);
  src.start(r.now);
  const duck = window.setInterval(() => {
    syllable(c.currentTime + 0.05, 420, 0.09, "a", 0.07, 300, 0.6);
    syllable(c.currentTime + 0.2, 400, 0.11, "a", 0.05, 280, 0.6);
  }, 13_000);
  return () => {
    window.clearInterval(duck);
    level.gain.cancelScheduledValues(c.currentTime);
    level.gain.setTargetAtTime(0, c.currentTime, 0.2);
    src.stop(c.currentTime + 1);
  };
}
