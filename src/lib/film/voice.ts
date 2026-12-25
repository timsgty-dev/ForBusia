import { lowerVoice, soundOutput } from "../sfx";

/*
 * The narrator of the films. He is made lower and slower than recorded, a still
 * lower shadow speaks together with him, and the echo is that of an empty tower.
 */

/** How much lower than recorded he speaks, and how fast. */
const PITCH = 0.8;
const TEMPO = 0.88;
/** The shadow is that much lower than he is. */
const SHADOW_PITCH = PITCH * 0.72;
const SHADOW = 0.3;
/** All lines are brought to this loudness, then to their place in the mix. */
const TARGET_RMS = 0.16;
const VOLUME = 1.45;
const ROOM = 0.34;
const ROOM_S = 2.8;

/** Corrections for a line that was recorded duller than the others, dB. */
export type Tone = { bass: number; body: number; speech: number; air: number; volume: number };
const EVEN: Tone = { bass: 0, body: 0, speech: 0, air: 0, volume: 1 };

/**
 * Who says a line, when it is not the narrator: how high and fast, how much of the
 * low shadow and of the echo. The narrator is the default.
 */
export type Speaker = { pitch: number; tempo: number; shadow: number; room: number };
export const NARRATOR: Speaker = { pitch: PITCH, tempo: TEMPO, shadow: SHADOW, room: ROOM };

export type FilmLine = {
  tone: Tone;
  speaker: Speaker;
  voice: AudioBuffer;
  shadow: AudioBuffer;
  /** Loudness of the words as they were recorded. */
  rms: number;
  /** How long he speaks. */
  seconds: number;
};

/** Leaves only the words and measures them: the pauses around do not count. */
function trim(buffer: AudioBuffer): { words: AudioBuffer; rms: number } {
  const data = buffer.getChannelData(0);
  const step = Math.round(buffer.sampleRate * 0.02);
  const energy: number[] = [];
  for (let i = 0; i + step <= data.length; i += step) {
    let sum = 0;
    for (let k = i; k < i + step; k += 1) sum += data[k] ** 2;
    energy.push(sum / step);
  }
  const floor = energy.reduce((most, one) => Math.max(most, one), 0) * 0.005;
  const loud = energy.flatMap((one, i) => (one > floor ? [i] : []));
  const first = Math.max(0, (loud[0] ?? 0) - 3) * step;
  const last = Math.min(data.length, ((loud[loud.length - 1] ?? energy.length) + 8) * step);
  const words = new AudioBuffer({
    length: Math.max(1, last - first),
    numberOfChannels: 1,
    sampleRate: buffer.sampleRate,
  });
  words.copyToChannel(data.slice(first, last), 0);
  const mean = loud.reduce((sum, i) => sum + energy[i], 0) / Math.max(1, loud.length);
  return { words, rms: Math.sqrt(mean) };
}

async function prepareLine(url: string | undefined, tone: Tone, speaker: Speaker): Promise<FilmLine | null> {
  if (!url) return null;
  try {
    const bytes = await (await fetch(url)).arrayBuffer();
    const c = new OfflineAudioContext(1, 1, 44100);
    const { words, rms } = trim(await c.decodeAudioData(bytes));
    const shadowPitch = speaker.pitch * (SHADOW_PITCH / PITCH);
    return {
      tone,
      speaker,
      // a voice as recorded needs no work: many lines are ready at once
      voice: speaker.pitch === 1 && speaker.tempo === 1 ? words : lowerVoice(c, words, speaker.pitch, speaker.tempo),
      shadow: speaker.shadow ? lowerVoice(c, words, shadowPitch, speaker.tempo) : words,
      rms,
      seconds: words.duration / speaker.tempo,
    };
  } catch {
    return null;
  }
}

/** Downloads the lines and makes them dark before they are needed. */
export const prepareLines = (
  urls: readonly (string | undefined)[],
  tones: Record<number, Tone> = {},
  speakers: Record<number, Speaker> = {},
): Promise<(FilmLine | null)[]> =>
  Promise.all(urls.map((url, line) => prepareLine(url, tones[line] ?? EVEN, speakers[line] ?? NARRATOR)));

const rooms = new WeakMap<BaseAudioContext, AudioBuffer>();

/** The echo of a tall stone room: noise that dies away and loses its brightness. */
function room(c: BaseAudioContext): AudioBuffer {
  let echo = rooms.get(c);
  if (echo) return echo;
  const length = Math.round(c.sampleRate * ROOM_S);
  echo = c.createBuffer(2, length, c.sampleRate);
  for (let side = 0; side < 2; side += 1) {
    const data = echo.getChannelData(side);
    let soft = 0;
    for (let i = 0; i < length; i += 1) {
      const p = i / length;
      soft += (Math.random() * 2 - 1 - soft) * (0.35 - 0.3 * p);
      data[i] = soft * Math.exp(-6 * p);
    }
  }
  rooms.set(c, echo);
  return echo;
}

/** Puts one line into a mix; returns what fades it out. */
export function connectVoice(c: BaseAudioContext, line: FilmLine, out: AudioNode, at: number): () => void {
  const filter = (type: BiquadFilterType, frequency: number, gain = 0) => {
    const node = c.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.gain.value = gain;
    node.Q.value = 0.8;
    return node;
  };
  const gain = (value: number) => {
    const node = c.createGain();
    node.gain.value = value;
    return node;
  };

  const level = gain(TARGET_RMS / Math.max(line.rms, 0.005));
  const speak = (buffer: AudioBuffer, pitch: number, volume: number, top: number) => {
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = pitch;
    source.connect(filter("lowpass", top)).connect(gain(volume)).connect(level);
    source.start(at);
    return source;
  };
  const sources = [
    speak(line.voice, line.speaker.pitch, 1, 9000),
    speak(line.shadow, line.speaker.pitch * (SHADOW_PITCH / PITCH), line.speaker.shadow, 1100),
  ];

  const even = c.createDynamicsCompressor();
  even.threshold.value = -24;
  even.ratio.value = 4;
  even.attack.value = 0.003;
  even.release.value = 0.16;
  const { tone } = line;
  const bus = gain(VOLUME * tone.volume);
  level
    .connect(filter("lowshelf", 110, tone.bass))
    .connect(filter("peaking", 260, tone.body))
    .connect(filter("peaking", 1700, tone.speech))
    .connect(filter("highshelf", 3000, tone.air))
    .connect(filter("highpass", 45))
    // depth of the chest, less of the boxy middle, clear consonants over the music
    .connect(filter("peaking", 100, 4))
    .connect(filter("peaking", 400, -2.5))
    .connect(filter("peaking", 2800, 3))
    .connect(even)
    .connect(bus);
  bus.connect(out);
  const echo = c.createConvolver();
  echo.buffer = room(c);
  bus.connect(echo).connect(gain(line.speaker.room)).connect(out);

  return () => {
    const now = c.currentTime;
    bus.gain.setTargetAtTime(0, now, 0.05);
    sources.forEach((source) => source.stop(now + 0.4));
  };
}

export type Levels = readonly (readonly [second: number, level: number])[];

/** The same levels, but quieter by `depth` while he speaks. */
export function makeRoom(
  levels: Levels,
  starts: readonly number[],
  voices: readonly (FilmLine | null)[],
  depth: number,
): Levels {
  const at = (second: number) => levels.filter(([from]) => from <= second).pop()?.[1] ?? 1;
  const spans = starts.flatMap((from, i) => {
    const line = voices[i];
    return line ? [{ from: from - 0.2, to: from + line.seconds }] : [];
  });
  const isSpoken = (second: number) => spans.some(({ from, to }) => second >= from && second < to);
  return [...levels.map(([from]) => from), ...spans.flatMap(({ from, to }) => [from, to])]
    .sort((a, b) => a - b)
    .map((second) => [second, at(second) * (isSpoken(second) ? depth : 1)] as const);
}

/** Says this line now; returns a function that silences him. */
export function playLine(line: FilmLine | null | undefined): () => void {
  const sound = soundOutput();
  if (!sound || !line) return () => {};
  return connectVoice(sound.ctx, line, sound.out, sound.ctx.currentTime + 0.02);
}
