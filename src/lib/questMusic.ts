import { soundOutput, whenSoundReady } from "./sfx";

/**
 * Background music of the quest: the track from src/assets/quest/music
 * (any .mp3 or .m4a put there), «Arithmophobia» by Shapiano.
 * Without the file the old synthesised tune plays: a slow night waltz in A minor. A soft pad, a plucked bass, a celesta, and
 * once in a while the three notes the stranger whistles in the prologue.
 */

/** Loudness of the music, 0–1. */
const VOLUME = 0.7;
const BEAT_S = 0.74;
const BAR_S = BEAT_S * 3;
const FADE_IN_S = 3;
const LOOKAHEAD_S = 1.5;
/** Loudness of the recorded track, 0–1. */
const TRACK_VOLUME = 0.22;
/** Speed of the recorded track: below 1 it is slower and deeper. */
const TRACK_SPEED = 0.78;
/** The track sounds as if from behind a wall: higher sounds are cut, in Hz. */
const TRACK_MUFFLE = 1100;
/** It slowly drifts nearer and farther, so the circles are not all alike. */
const TRACK_DRIFT = { period: 67, muffle: 400, volume: 0.06 };

const trackUrl: string | undefined = Object.values(
  import.meta.glob<string>("../assets/quest/music/*.{mp3,m4a}", {
    eager: true,
    query: "?url",
    import: "default",
  }),
)[0];

const OFF_KEY = "kotik.quest.music.off.v1";

/** One chord per bar: bass note, then the notes of the pad. */
const chords = [
  "A2 E3 A3 C4 B4", "A2 E3 G3 C4 E4", "F2 F3 A3 C4 E4", "F2 F3 A3 C4 G4",
  "D2 F3 A3 C4 E4", "D2 F3 A3 C4 D4", "E2 E3 A3 B3 D4", "E2 E3 G#3 B3 D4",
  "A2 E3 A3 C4 E4", "G2 E3 G3 C4 E4", "F2 F3 A3 C4 E4", "D2 F3 A3 D4 E4",
  "B2 F3 A3 B3 D4", "E2 E3 G#3 B3 D4", "A2 E3 A3 C4 B4", "A2 E3 A3 C4 E4",
];

/**
 * Celesta, «beat:note» inside a bar, bars are divided by «|».
 * The three verses are played one after another over the same chords.
 */
const verses = [
  `0:E5 2:A5 | 0:B5 1.5:C6 | 0:A5 | - | 0:F5 2:A5 | 0:E5 | 0:D5 2:B4 | -
   | 0:E5 2:A5 | 0:G5 1.5:E5 | 0:C5 2:E5 | 0:D5 | 0:F5 1:D5 2:B4 | 0:G#4 | 0:A4 | -`,
  `- | 1:E5 1.5:A5 2:C6 | 0:E6 | 2:C6 | 0:D6 1.5:C6 | 0:A5 | 0:B5 2:A5 | 0:G#5
   | - | 1:C5 1.5:E5 2:G5 | 0:A5 | 1:F5 2:D5 | 0:B4 1:D5 2:F5 | 0:E5 | 0:C5 2:B4 | 0:A4`,
  `0:A4 1:C5 2:E5 | - | 0:A4 1:C5 2:F5 | - | 0:D5 1:F5 2:A5 | - | 0:B4 1:D5 2:E5 | -
   | 0:C5 1:E5 2:A5 | 0:G5 | 0:F5 2:C5 | - | 0:D5 2:F5 | 0:E5 2:D5 | 0:C5 | -`,
].map((verse) =>
  verse.split("|").map((bar) =>
    bar
      .trim()
      .split(/\s+/)
      .filter((item) => item !== "-")
      .map((item) => {
        const [beat, name] = item.split(":");
        return { beat: Number(beat), freq: frequency(name) };
      }),
  ),
);

/** The whistle sounds over the two last, quiet bars of the second verse. */
const WHISTLE_BAR = 2 * chords.length - 1;
const whistle = ["E6", "D6", "G6"].map(frequency);

function frequency(name: string): number {
  const steps: Record<string, number> = {
    C: 0, D: 2, E: 4, F: 5, G: 7, "G#": 8, A: 9, B: 11,
  };
  const midi = 12 * (Number(name.slice(-1)) + 1) + steps[name.slice(0, -1)];
  return 440 * 2 ** ((midi - 69) / 12);
}

type VoiceOptions = {
  type?: OscillatorType;
  peak: number;
  attack: number;
  /** When the note starts to fade, and how slowly. */
  hold?: number;
  fade: number;
  detune?: number;
};

function voice(c: BaseAudioContext, out: AudioNode, freq: number, at: number, o: VoiceOptions) {
  const { type = "sine", peak, attack, hold = attack, fade, detune = 0 } = o;
  const osc = c.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  osc.detune.value = detune;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(peak, at + attack);
  gain.gain.setTargetAtTime(0, at + hold, fade);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + hold + fade * 7);
}

type Room = { pad: AudioNode; dry: AudioNode; far: AudioNode };

/** A filter for the pad and the echo of a large empty room. */
function makeRoom(c: BaseAudioContext, out: AudioNode): Room {
  const length = Math.floor(c.sampleRate * 3.2);
  const buffer = c.createBuffer(2, length, c.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
    }
  }
  const echo = c.createConvolver();
  echo.buffer = buffer;
  const warm = c.createBiquadFilter();
  warm.type = "lowpass";
  warm.frequency.value = 2600;
  echo.connect(warm).connect(out);

  const dry = c.createGain();
  const send = c.createGain();
  send.gain.value = 0.5;
  dry.connect(out);
  dry.connect(send).connect(echo);

  const pad = c.createBiquadFilter();
  pad.type = "lowpass";
  pad.frequency.value = 620;
  pad.connect(dry);
  return { pad, dry, far: echo };
}

/** Writes one bar of the waltz to the audio clock. */
function playBar(c: BaseAudioContext, room: Room, bar: number, at: number) {
  const inVerse = bar % chords.length;
  const verse = Math.floor(bar / chords.length) % verses.length;
  const [bass, ...pad] = chords[inVerse].split(" ").map(frequency);

  for (const freq of pad) {
    for (const detune of [-5, 5]) {
      voice(c, room.pad, freq, at, {
        type: "triangle", peak: 0.032, attack: 0.9, hold: BAR_S * 0.9, fade: 0.5, detune,
      });
    }
  }

  voice(c, room.dry, bass, at, { peak: 0.2, attack: 0.02, fade: 0.55 });
  voice(c, room.dry, bass * 2, at, { type: "triangle", peak: 0.045, attack: 0.01, fade: 0.25 });
  if (inVerse % 2 === 1) {
    voice(c, room.dry, bass * 1.5, at + BEAT_S * 2, { peak: 0.1, attack: 0.02, fade: 0.35 });
  }

  for (const { beat, freq } of verses[verse][inVerse]) {
    // a live hand is never exactly on the beat
    const when = at + beat * BEAT_S + Math.random() * 0.025;
    const peak = 0.1 + Math.random() * 0.03;
    voice(c, room.dry, freq, when, { peak, attack: 0.005, fade: 0.6 });
    voice(c, room.dry, freq * 2, when, { peak: peak * 0.28, attack: 0.004, fade: 0.3 });
    voice(c, room.dry, freq * 4, when, { peak: peak * 0.08, attack: 0.003, fade: 0.1 });
  }

  if (bar % (chords.length * verses.length) === WHISTLE_BAR) {
    whistle.forEach((freq, i) => {
      voice(c, room.far, freq, at + BEAT_S * (0.5 + i * 0.8), {
        peak: 0.05, attack: 0.08, hold: 0.35, fade: 0.15,
      });
    });
  }
}

/**
 * The recording plays from its quiet start and then circles for ever between
 * two places where the same bar sounds at the same speed, so the seam is not
 * heard. The numbers fit only this recording; its fading end is never reached.
 */
const LOOP = { duration: 42.4, start: 6.04, end: 27.324, blend: 0.06 };

type Track = { buffer: AudioBuffer; start: number; end: number };

let track: Promise<Track> | null = null;
/** Where the music stopped, in seconds of the recording. */
let trackPosition = 0;

async function loadTrack(url: string, c: BaseAudioContext): Promise<Track> {
  const response = await fetch(url);
  const buffer = await c.decodeAudioData(await response.arrayBuffer());
  // another recording simply starts again from the beginning
  if (Math.abs(buffer.duration - LOOP.duration) > 0.2) {
    return { buffer, start: 0, end: buffer.duration };
  }
  // the last moment before the jump flows into the sound that precedes the start
  const length = Math.round(LOOP.blend * buffer.sampleRate);
  const from = Math.round(LOOP.start * buffer.sampleRate) - length;
  const to = Math.round(LOOP.end * buffer.sampleRate) - length;
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i += 1) {
      const part = (i + 1) / length;
      data[to + i] = data[to + i] * (1 - part) + data[from + i] * part;
    }
  }
  return {
    buffer,
    start: (from + length) / buffer.sampleRate,
    end: (to + length) / buffer.sampleRate,
  };
}

/** Loops the recorded track; after a pause it goes on from the same place. */
function playTrack(url: string, c: AudioContext, out: AudioNode): () => void {
  let stopped = false;
  let stop = () => {};
  track ??= loadTrack(url, c);
  track.then(
    ({ buffer, start, end }) => {
      if (stopped) return;
      const source = c.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = start;
      source.loopEnd = end;
      source.playbackRate.value = TRACK_SPEED;
      const wall = c.createBiquadFilter();
      wall.type = "lowpass";
      wall.Q.value = 0.5;
      wall.frequency.value = TRACK_MUFFLE;
      const distance = c.createGain();
      const gain = c.createGain();
      const drift = c.createOscillator();
      drift.frequency.value = 1 / TRACK_DRIFT.period;
      const driftMuffle = c.createGain();
      driftMuffle.gain.value = TRACK_DRIFT.muffle;
      drift.connect(driftMuffle).connect(wall.frequency);
      const driftVolume = c.createGain();
      driftVolume.gain.value = TRACK_DRIFT.volume / TRACK_VOLUME;
      drift.connect(driftVolume).connect(distance.gain);
      const startedAt = c.currentTime;
      const startedFrom = trackPosition;
      gain.gain.setValueAtTime(0, startedAt);
      gain.gain.setTargetAtTime(TRACK_VOLUME, startedAt, startedFrom ? 0.3 : FADE_IN_S / 3);
      source.connect(wall).connect(distance).connect(gain).connect(out);
      drift.start(startedAt);
      source.start(startedAt, startedFrom);
      stop = () => {
        const now = c.currentTime;
        const position = startedFrom + (now - startedAt) * TRACK_SPEED;
        trackPosition =
          position < end ? position : start + ((position - start) % (end - start));
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0, now, 0.15);
        source.stop(now + 1);
        drift.stop(now + 1);
      };
    },
    () => {
      // try to load it again next time
      track = null;
    },
  );
  return () => {
    stopped = true;
    stop();
  };
}

/** Plays until the returned function fades it out. */
function play(): () => void {
  const sound = soundOutput();
  if (!sound) return () => {};
  const { ctx: c, out } = sound;
  if (trackUrl) return playTrack(trackUrl, c, out);
  const bus = c.createGain();
  bus.gain.setValueAtTime(0, c.currentTime);
  bus.gain.linearRampToValueAtTime(VOLUME, c.currentTime + FADE_IN_S);
  bus.connect(out);
  const room = makeRoom(c, bus);

  let bar = 0;
  let nextAt = c.currentTime + 0.2;
  const schedule = () => {
    // after a frozen tab go on from now instead of catching up
    if (nextAt < c.currentTime) nextAt = c.currentTime + 0.1;
    while (nextAt < c.currentTime + LOOKAHEAD_S) {
      playBar(c, room, bar, nextAt);
      bar += 1;
      nextAt += BAR_S;
    }
  };
  schedule();
  const timer = window.setInterval(schedule, 400);

  return () => {
    window.clearInterval(timer);
    const now = c.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(0, now, 0.25);
    window.setTimeout(() => bus.disconnect(), 2000);
  };
}

/* ---------- on and off ---------- */

/** The quest screens want music; the player obeys unless it is switched off. */
let wanted = false;
let stopPlaying: (() => void) | null = null;
const listeners = new Set<() => void>();

export function isQuestMusicOn(): boolean {
  try {
    return window.localStorage.getItem(OFF_KEY) !== "1";
  } catch {
    return true;
  }
}

export function subscribeQuestMusic(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function update() {
  const should = wanted && isQuestMusicOn() && document.visibilityState === "visible";
  if (should && !stopPlaying) {
    let stop = () => {};
    const cancel = whenSoundReady(() => {
      stop = play();
    });
    stopPlaying = () => {
      cancel();
      stop();
    };
  } else if (!should && stopPlaying) {
    stopPlaying();
    stopPlaying = null;
  }
}

/** Keeps the music going until the returned function is called. */
export function holdQuestMusic(): () => void {
  wanted = true;
  update();
  document.addEventListener("visibilitychange", update);
  return () => {
    wanted = false;
    document.removeEventListener("visibilitychange", update);
    update();
  };
}

/** The choice is remembered. */
export function toggleQuestMusic() {
  try {
    if (isQuestMusicOn()) window.localStorage.setItem(OFF_KEY, "1");
    else window.localStorage.removeItem(OFF_KEY);
  } catch {
    // storage may be unavailable (private mode)
  }
  update();
  listeners.forEach((listener) => listener());
}
