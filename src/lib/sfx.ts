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
