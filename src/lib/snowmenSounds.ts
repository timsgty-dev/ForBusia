/**
 * Sounds of the two snowmen, synthesised in the browser: soft hops in time
 * with the animation and a short childish giggle from each of them.
 */

/** Overall loudness, 0–1. */
const VOLUME = 0.85;
/** Same as the hop in snowmen.css. */
const HOP_S = 0.42;

type Voice = {
  /** When this one touches the ground for the first time. */
  firstHop: number;
  /** Notes of the hops: a pentatonic scale, so that they always sound together. */
  notes: number[];
  /** Giggle: start as a part of the run, pitch, vowel and number of «hi». */
  giggleAt: number;
  pitch: number;
  formants: [freq: number, q: number, level: number][];
  syllables: number;
};

const bow: Voice = {
  firstHop: HOP_S,
  notes: [523, 587, 659, 784, 880],
  giggleAt: 0.2,
  pitch: 560,
  // a smiling «и»
  formants: [[560, 4, 1], [2500, 9, 0.3], [3500, 10, 0.12]],
  syllables: 5,
};

const hat: Voice = {
  firstHop: HOP_S - 0.17,
  notes: [392, 440, 523, 587, 659],
  giggleAt: 0.52,
  pitch: 440,
  // a rounder «е»
  formants: [[640, 4, 1], [2050, 8, 0.32], [3100, 10, 0.1]],
  syllables: 4,
};

function noise(ctx: BaseAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Gain that swells from silence to `peak` and dies away. */
function envelope(ctx: BaseAudioContext, at: number, peak: number, attack: number, length: number) {
  const node = ctx.createGain();
  node.gain.setValueAtTime(0, at);
  node.gain.linearRampToValueAtTime(peak, at + attack);
  node.gain.setTargetAtTime(0, at + attack, (length - attack) / 4);
  return node;
}

function hop(ctx: BaseAudioContext, out: AudioNode, snow: AudioBuffer, at: number, note: number) {
  // «puff» of the snow
  const puff = ctx.createBufferSource();
  puff.buffer = snow;
  const soft = ctx.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.setValueAtTime(1500, at);
  soft.frequency.exponentialRampToValueAtTime(350, at + 0.12);
  puff.connect(soft).connect(envelope(ctx, at, 0.2, 0.012, 0.15)).connect(out);
  puff.start(at, (at * 7.3) % 0.8, 0.2);

  // and a little rising «boop» of the jump itself
  const boop = ctx.createOscillator();
  boop.frequency.setValueAtTime(note * 0.8, at + 0.03);
  boop.frequency.exponentialRampToValueAtTime(note, at + 0.11);
  boop.connect(envelope(ctx, at + 0.03, 0.13, 0.02, 0.2)).connect(out);
  boop.start(at + 0.03);
  boop.stop(at + 0.3);
}

function giggle(ctx: BaseAudioContext, out: AudioNode, breath: AudioBuffer, start: number, voice: Voice) {
  const mouth = ctx.createGain();
  const soft = ctx.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.value = 4200;
  for (const [freq, q, level] of voice.formants) {
    const formant = ctx.createBiquadFilter();
    formant.type = "bandpass";
    formant.frequency.value = freq;
    formant.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = level;
    mouth.connect(formant).connect(gain).connect(soft);
  }
  soft.connect(out);

  let at = start;
  for (let i = 0; i < voice.syllables; i += 1) {
    const length = 0.12 - i * 0.006;
    // goes up for a moment, then runs down, getting quieter: a real giggle
    const pitch = voice.pitch * [1, 1.12, 1.06, 0.98, 0.9][i % 5];
    const loud = 0.34 * (1 - i * 0.13);

    const air = ctx.createBufferSource();
    air.buffer = breath;
    air.connect(envelope(ctx, at, loud * 0.35, 0.02, 0.06)).connect(mouth);
    air.start(at, (i * 0.17) % 0.8, 0.1);

    const voiced = at + 0.03;
    const cords = ctx.createOscillator();
    cords.type = "triangle";
    const edge = ctx.createOscillator();
    edge.type = "sawtooth";
    const edgeLevel = ctx.createGain();
    edgeLevel.gain.value = 0.35;
    const tone = envelope(ctx, voiced, loud, 0.022, length);
    for (const osc of [cords, edge]) {
      osc.frequency.setValueAtTime(pitch * 0.94, voiced);
      osc.frequency.linearRampToValueAtTime(pitch * 1.04, voiced + 0.03);
      osc.frequency.linearRampToValueAtTime(pitch * 0.86, voiced + length);
      osc.start(voiced);
      osc.stop(voiced + length + 0.06);
    }
    cords.connect(tone);
    edge.connect(edgeLevel).connect(tone);
    tone.connect(mouth);

    at += length + 0.045;
  }
}

/** Puts the whole run on the timeline of `ctx`, starting at `start`. */
export function scheduleSnowmen(ctx: BaseAudioContext, out: AudioNode, start: number, runS: number) {
  const buffer = noise(ctx);
  for (const voice of [bow, hat]) {
    // the sound crosses the screen together with them
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(-0.7, start);
    pan.pan.linearRampToValueAtTime(0.7, start + runS);
    pan.connect(out);

    let i = 0;
    for (let t = voice.firstHop; t < runS - 0.1; t += HOP_S) {
      hop(ctx, pan, buffer, start + t, voice.notes[i % voice.notes.length]);
      i += 1;
    }
    giggle(ctx, pan, buffer, start + runS * voice.giggleAt, voice);
  }
}

/**
 * Plays the run; call it from the tap that starts it. The returned function
 * fades the sound out, e.g. when the show is skipped.
 */
export function playSnowmen(runMs: number): () => void {
  const ctx = new AudioContext();
  void ctx.resume();
  const master = ctx.createGain();
  master.gain.value = VOLUME;
  master.connect(ctx.destination);
  scheduleSnowmen(ctx, master, ctx.currentTime + 0.03, runMs / 1000);

  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
    window.setTimeout(() => void ctx.close(), 400);
  };
}
