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
