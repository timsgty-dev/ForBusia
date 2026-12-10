/**
 * A quiet music box synthesised in the browser: no audio files needed.
 * Both tunes are in the public domain.
 */

/** Overall loudness, 0–1. */
const VOLUME = 0.3;
const FADE_IN_S = 2;
const FADE_OUT_S = 0.8;
/** Silence between the tunes. */
const PAUSE_S = 3;
/** How far ahead notes are handed to the audio clock. */
const LOOKAHEAD_S = 1.5;

type Tune = {
  /** Seconds per beat unit. */
  beat: number;
  /** «note:length» in beat units, «-» is a rest. */
  melody: string;
  /** One broken chord per bar: notes are spread evenly over the bar. */
  bass: string[];
  bar: number;
  /** Length of the upbeat before the first full bar. */
  upbeat: number;
};

/** «Тихая ночь», F. X. Gruber, 1818. Unit: an eighth, bars of six. */
const silentNight: Tune = {
  beat: 0.46,
  bar: 6,
  upbeat: 0,
  melody: `
    G4:1.5 A4:.5 G4:1 E4:3      G4:1.5 A4:.5 G4:1 E4:3
    D5:2 D5:1 B4:3              C5:2 C5:1 G4:3
    A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3
    A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3
    D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3
    C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:6`,
  bass: [
    "C3 G3 E4", "C3 G3 E4", "G2 D3 B3", "C3 G3 E4", "F3 C4 A3", "C3 G3 E4",
    "F3 C4 A3", "C3 G3 E4", "G2 D3 F3", "C3 G3 E4", "C3 G3 G2 B3", "C3 G3 C4",
  ],
};

/** «О, ёлочка» (O Tannenbaum), a folk tune. Unit: a quarter, bars of three. */
const tannenbaumVerse =
  "C4:1 F4:.75 F4:.25 F4:1 G4:1 A4:.75 A4:.25 A4:1.5 A4:.5 G4:.5 A4:.5 Bb4:1 E4:1 G4:1 F4:1";
const tannenbaum: Tune = {
  beat: 0.74,
  bar: 3,
  upbeat: 1,
  melody: `${tannenbaumVerse}
    -:.5 C5:.5 C5:.5 A4:.5 D5:1.5 C5:.5 C5:.5 Bb4:.5 Bb4:1.5 Bb4:.5
    Bb4:.5 G4:.5 C5:1.5 Bb4:.5 Bb4:.5 A4:.5 A4:1
    ${tannenbaumVerse}`,
  bass: [
    "F3 C4 A3", "F3 C4 A3", "C3 G3 Bb3", "F3 C4 A3",
    "F3 Bb3 D4", "C3 G3 E4", "C3 G3 E4", "F3 C4 A3",
    "F3 C4 A3", "F3 C4 A3", "C3 G3 Bb3", "F3 C4 A3",
  ],
};

type Note = { at: number; freq: number; gain: number };

const semitones: Record<string, number> = {
  C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, Bb: 10, B: 11,
};

/** Frequency of «Bb4»; an octave up, where music boxes sound. */
function frequency(name: string): number {
  const octave = Number(name.slice(-1)) + 1;
  const midi = 12 * (octave + 1) + semitones[name.slice(0, -1)];
  return 440 * 2 ** ((midi - 69) / 12);
}

function compile({ beat, melody, bass, bar, upbeat }: Tune): {
  notes: Note[];
  length: number;
} {
  const notes: Note[] = [];
  let at = 0;
  for (const item of melody.trim().split(/\s+/)) {
    const [name, length] = item.split(":");
    if (name !== "-") notes.push({ at: at * beat, freq: frequency(name), gain: 1 });
    at += Number(length);
  }
  bass.forEach((chord, index) => {
    const names = chord.split(" ");
    names.forEach((name, i) => {
      const start = upbeat + index * bar + (i * bar) / names.length;
      notes.push({ at: start * beat, freq: frequency(name), gain: 0.34 });
    });
  });
  return { notes: notes.sort((a, b) => a.at - b.at), length: at * beat };
}

/** A plucked steel tooth: pure tone, a short overtone and a tiny click. */
function pluck(ctx: BaseAudioContext, out: AudioNode, { freq, gain }: Note, at: number) {
  const partials = [
    { ratio: 1, level: 0.5, decay: 2.4 },
    { ratio: 3.01, level: 0.1, decay: 0.8 },
    { ratio: 6.27, level: 0.035, decay: 0.16 },
  ];
  for (const { ratio, level, decay } of partials) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.frequency.value = freq * ratio;
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(level * gain, at + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    osc.connect(env).connect(out);
    osc.start(at);
    osc.stop(at + decay);
  }
}

/** Soft echo of a room. */
function room(ctx: BaseAudioContext): ConvolverNode {
  const length = Math.floor(ctx.sampleRate * 2.2);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
    }
  }
  const node = ctx.createConvolver();
  node.buffer = buffer;
  return node;
}

/**
 * Starts the music box and returns a function that fades it out.
 * Must be called from a tap: browsers do not allow sound otherwise.
 */
export function playMusicBox(): () => void {
  const ctx = new AudioContext();
  void ctx.resume();

  const master = ctx.createGain();
  master.gain.setValueAtTime(0, ctx.currentTime);
  master.gain.linearRampToValueAtTime(VOLUME, ctx.currentTime + FADE_IN_S);
  master.connect(ctx.destination);

  const input = ctx.createGain();
  const echo = ctx.createGain();
  echo.gain.value = 0.35;
  input.connect(master);
  input.connect(room(ctx)).connect(echo).connect(master);

  const tunes = [compile(silentNight), compile(tannenbaum)];
  let tune = 0;
  let index = 0;
  let startedAt = ctx.currentTime + 0.15;

  const schedule = () => {
    const until = ctx.currentTime + LOOKAHEAD_S;
    for (;;) {
      const { notes, length } = tunes[tune];
      if (index === notes.length) {
        startedAt += length + PAUSE_S;
        tune = (tune + 1) % tunes.length;
        index = 0;
        continue;
      }
      const at = startedAt + notes[index].at;
      if (at > until) return;
      pluck(ctx, input, notes[index], Math.max(at, ctx.currentTime));
      index += 1;
    }
  };
  schedule();
  const timer = window.setInterval(schedule, 400);

  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    window.clearInterval(timer);
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + FADE_OUT_S);
    window.setTimeout(() => void ctx.close(), FADE_OUT_S * 1000 + 100);
  };
}
