import { soundOutput } from "../sfx";
import type { Levels } from "./voice";

export type Recording = { prepare: () => Promise<AudioBuffer>; volume: number };

export type Playback = {
  /** Second of the recording that sounds now. */
  position: () => number;
  stop: (fadeS?: number) => void;
};

/** A sound file that is downloaded once; `prepare` may be called ahead. */
export function recording(url: string, volume: number, rate = 44100): Recording {
  let loading: Promise<AudioBuffer> | null = null;
  const prepare = () => {
    if (!loading) {
      loading = (async () => {
        const bytes = await (await fetch(url)).arrayBuffer();
        // works before the first tap too, unlike the shared context
        return new OfflineAudioContext(2, 1, rate).decodeAudioData(bytes);
      })();
      loading.catch(() => {
        // try again next time
        loading = null;
      });
    }
    return loading;
  };
  return { prepare, volume };
}

/** Plays from this second of the film; null while the sound is not allowed. */
export function playRecording(
  buffer: AudioBuffer,
  volume: number,
  from: number,
  levels: Levels = [],
): Playback | null {
  const sound = soundOutput();
  if (!sound || from >= buffer.duration) return null;
  const { ctx, out } = sound;
  const now = ctx.currentTime + 0.02;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = volume * (levels.filter(([second]) => second <= from).pop()?.[1] ?? 1);
  for (const [second, level] of levels) {
    if (second > from) gain.gain.setTargetAtTime(volume * level, now + second - from, 0.1);
  }
  source.connect(gain).connect(out);
  source.start(now, from);
  return {
    position: () => Math.max(from, from + ctx.currentTime - now),
    stop: (fadeS = 0.4) => {
      const end = ctx.currentTime;
      gain.gain.cancelScheduledValues(end);
      gain.gain.setTargetAtTime(0, end, fadeS / 4);
      source.stop(end + fadeS + 0.1);
    },
  };
}
