import { seeded } from "../editorFilm/art";

/*
 * Makes the sounds of the films. The app does not use this file: it takes too
 * long for a phone, so the result is recorded into src/assets/quest/theme.
 */

const RATE = 44100;

type Place = { pan?: number; /** How much of the empty hall is heard, 0–1. */ wet?: number };
type Tone = Place & { type?: OscillatorType; peak: number; attack?: number; length: number; to?: number };
type Puff = Place & {
  filter?: BiquadFilterType; from: number; to?: number; q?: number;
  peak: number; attack?: number; length: number;
};

/** Instruments to make the sounds of a film from. */
export function soundKit(c: OfflineAudioContext, seed: number) {
  const random = seeded(seed);
  const between = (a: number, b: number) => a + random() * (b - a);

  // two seconds of noise for everything that rustles
  const noise = c.createBuffer(1, RATE * 2, RATE);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = random() * 2 - 1;

  // quiet things come closer, the loud hits stay where they are
  const out = c.createGain();
  out.gain.value = 2.2;
  const limiter = c.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.knee.value = 8;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.15;
  out.connect(limiter).connect(c.destination);

  // the echo of the hall behind the clock
  const walls = c.createBuffer(2, Math.floor(RATE * 2.4), RATE);
  for (let channel = 0; channel < 2; channel += 1) {
    const wall = walls.getChannelData(channel);
    for (let i = 0; i < wall.length; i += 1) wall[i] = (random() * 2 - 1) * (1 - i / wall.length) ** 3.5;
  }
  const hall = c.createConvolver();
  hall.buffer = walls;
  hall.connect(out);

  const place = (node: AudioNode, { pan = 0, wet = 0.15 }: Place) => {
    const panner = c.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    node.connect(panner).connect(out);
    if (wet > 0) {
      const send = c.createGain();
      send.gain.value = wet;
      panner.connect(send).connect(hall);
    }
  };
  const envelope = (at: number, peak: number, attack: number, length: number) => {
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.setTargetAtTime(0, at + attack, Math.max(0.005, (length - attack) / 4));
    return gain;
  };

  const tone = (at: number, freq: number, o: Tone) => {
    const { type = "sine", peak, attack = 0.005, length, to } = o;
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, at + length);
    place(osc.connect(envelope(at, peak, attack, length)), o);
    osc.start(at);
    osc.stop(at + length * 1.6);
  };
  const puff = (at: number, o: Puff) => {
    const { filter = "bandpass", from, to, q = 1, peak, attack = 0.004, length } = o;
    const source = c.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const f = c.createBiquadFilter();
    f.type = filter;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, at);
    if (to) f.frequency.exponentialRampToValueAtTime(to, at + length);
    place(source.connect(f).connect(envelope(at, peak, attack, length)), o);
    source.start(at, random() * 1.5);
    source.stop(at + length * 1.6);
  };
  /** Something that goes on: its loudness is given point by point. */
  const going = (points: [number, number][], from: number, o: { filter?: BiquadFilterType; q?: number; sway?: number; pan?: number }) => {
    const source = c.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const f = c.createBiquadFilter();
    f.type = o.filter ?? "bandpass";
    f.frequency.value = from;
    f.Q.value = o.q ?? 0.8;
    if (o.sway) {
      const lfo = c.createOscillator();
      lfo.frequency.value = 0.31;
      const depth = c.createGain();
      depth.gain.value = o.sway;
      lfo.connect(depth).connect(f.frequency);
      lfo.start();
    }
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, 0);
    for (const [at, level] of points) gain.gain.linearRampToValueAtTime(level, at);
    place(source.connect(f).connect(gain), { pan: o.pan, wet: 0 });
    source.start();
  };

  /* ---------- things ---------- */

  /** One beat of a page in the air. */
  const flap = (at: number, loud: number, pan: number, wet = 0.15) => {
    puff(at, { from: between(700, 1300), to: between(1800, 3000), q: 0.8, peak: loud, attack: 0.018, length: 0.1, pan, wet });
    puff(at + 0.02, { filter: "highpass", from: 4200, peak: loud * 0.35, attack: 0.01, length: 0.05, pan, wet });
  };
  const flaps = (from: number, to: number, every: number, loud: (p: number) => number, pan: (p: number) => number, wet?: number) => {
    for (let at = from; at < to; at += every * between(0.7, 1.3)) {
      const p = (at - from) / (to - from);
      flap(at, loud(p) * between(0.6, 1), pan(p), wet);
    }
  };
  /** A sheet lands flat. */
  const slap = (at: number, loud: number, pan = 0) => {
    puff(at, { filter: "lowpass", from: 2600, to: 300, peak: loud, attack: 0.003, length: 0.14, pan });
    tone(at, 130, { peak: loud * 0.7, length: 0.12, to: 65, pan });
  };
  const whoosh = (at: number, length: number, loud: number, pan: number, low = 300, high = 2200) =>
    puff(at, { from: low, to: high, q: 0.9, peak: loud, attack: length * 0.65, length, pan });
  const cloth = (at: number, length: number, loud: number, pan = 0) => {
    for (let t = 0; t < length; t += 0.06) {
      puff(at + t, { from: between(500, 1100), q: 0.9, peak: loud * Math.sin(((t + 0.03) / length) * Math.PI) * between(0.6, 1), attack: 0.03, length: 0.12, pan });
    }
  };
  /** A steel nib on rough paper. */
  const scratch = (from: number, to: number, loud: number, pan = 0) => {
    for (let at = from; at < to; at += 0.026) {
      const speed = 0.6 + 0.4 * Math.sin((at - from) * 13);
      puff(at, { from: between(2600, 4600), q: 2.2, peak: loud * speed * between(0.5, 1), attack: 0.008, length: 0.05, pan, wet: 0.08 });
    }
  };
  const step = (at: number, loud: number, pan: number, muffled = false) => {
    puff(at, { filter: "lowpass", from: muffled ? 320 : 900, peak: loud, attack: 0.004, length: 0.1, pan, wet: 0.4 });
    tone(at, 78, { peak: loud * 0.9, length: 0.13, to: 52, pan, wet: 0.3 });
    if (!muffled) puff(at + 0.07, { from: 1600, q: 2, peak: loud * 0.3, length: 0.05, pan, wet: 0.4 });
  };
  /** The great clockwork: tick and tock differ. */
  const tick = (at: number, loud: number, tock: boolean) => {
    puff(at, { from: tock ? 1500 : 2100, q: 5, peak: loud, length: 0.04, wet: 0.35 });
    tone(at, tock ? 190 : 240, { type: "triangle", peak: loud * 0.6, length: 0.16, wet: 0.35 });
    puff(at + 0.05, { from: 3400, q: 6, peak: loud * 0.25, length: 0.025, wet: 0.35 });
  };
  const bell = (at: number, loud: number) => {
    for (const [ratio, level, length] of [[0.5, 0.7, 6], [1, 1, 5], [1.19, 0.5, 4], [1.5, 0.3, 3], [2, 0.45, 2.600], [2.74, 0.2, 1.4], [4.1, 0.1, 0.7]]) {
      tone(at, 147 * ratio, { peak: loud * level, length, wet: 0.3 });
    }
    puff(at, { from: 1800, q: 1.5, peak: loud * 0.7, length: 0.05 });
  };
  const clunk = (at: number, loud: number, pan: number) => {
    puff(at, { from: 1700, q: 3, peak: loud, length: 0.06, pan, wet: 0.5 });
    tone(at, 105, { type: "square", peak: loud * 0.35, length: 0.14, to: 60, pan, wet: 0.5 });
    tone(at + 0.02, 1180, { type: "triangle", peak: loud * 0.16, length: 0.25, pan, wet: 0.5 });
  };

  return { between, tone, puff, going, flap, flaps, slap, whoosh, cloth, scratch, step, tick, bell, clunk };
}

const PEAK = 0.9;

/** `loudest` brings the highest peak to the limit; without it only too loud a sound is made quieter. */
export async function render(
  seconds: number,
  compose: (c: OfflineAudioContext) => void,
  loudest = true,
): Promise<AudioBuffer> {
  const c = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
  compose(c);
  const buffer = await c.startRendering();
  let peak = 0;
  for (const channel of [0, 1]) for (const v of buffer.getChannelData(channel)) peak = Math.max(peak, Math.abs(v));
  const gain = loudest ? PEAK / peak : Math.min(1, PEAK / peak);
  for (const channel of [0, 1]) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i += 1) data[i] *= gain;
  }
  return buffer;
}

/** The sound as an .aac file. */
export async function encodeAac(buffer: AudioBuffer, bitrate = 128000): Promise<Blob> {
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let failure: unknown;
  const encoder = new AudioEncoder({
    output: (chunk) => {
      const bytes = new Uint8Array(chunk.byteLength);
      chunk.copyTo(bytes);
      chunks.push(bytes);
    },
    error: (error) => (failure = error),
  });
  encoder.configure({ codec: "mp4a.40.2", sampleRate: RATE, numberOfChannels: 2, bitrate, aac: { format: "adts" } } as AudioEncoderConfig);
  const FRAMES = 4096;
  for (let from = 0; from < buffer.length; from += FRAMES) {
    const frames = Math.min(FRAMES, buffer.length - from);
    const data = new Float32Array(frames * 2);
    for (const channel of [0, 1]) data.set(buffer.getChannelData(channel).subarray(from, from + frames), channel * frames);
    encoder.encode(new AudioData({
      format: "f32-planar", sampleRate: RATE, numberOfChannels: 2, numberOfFrames: frames,
      timestamp: (from / RATE) * 1e6, data,
    }));
  }
  await encoder.flush();
  if (failure) throw failure;
  return new Blob(chunks, { type: "audio/aac" });
}
