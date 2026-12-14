import mainUrl from "../assets/quest/theme/stranger.mp3";
import endUrl from "../assets/quest/theme/stranger-end.mp3";
import { soundOutput } from "./sfx";

/**
 * The stranger's theme. It is first heard in the editor's office (chapter 2) and
 * then every time he appears; the prologue keeps its own music. One piece of the
 * track up to its loudest hit, then the last chord of the same track dies away.
 */

/** Seconds of the theme where it strikes; the film is cut to them. */
export const themeHits = { lamp: 7.73, full: 13.34, midnight: 29.34 } as const;

/** Both files begin a little earlier than they are needed. */
const MAIN_LEAD_S = 1;
const END_LEAD_S = 0.5;

type Parts = { main: AudioBuffer; end: AudioBuffer };

let bytes: Promise<ArrayBuffer[]> | null = null;
let parts: Promise<Parts> | null = null;

/** Downloads the theme before it is needed. */
export function preloadStrangerTheme(): Promise<ArrayBuffer[]> {
  if (!bytes) {
    bytes = Promise.all(
      [mainUrl, endUrl].map(async (url) => (await fetch(url)).arrayBuffer()),
    );
    bytes.catch(() => {
      // try again next time
      bytes = null;
    });
  }
  return bytes;
}

async function decode(ctx: AudioContext): Promise<Parts> {
  // decoding empties the buffer it is given
  const [main, end] = (await preloadStrangerTheme()).map((buffer) => buffer.slice(0));
  return { main: await ctx.decodeAudioData(main), end: await ctx.decodeAudioData(end) };
}

export type ThemePlayback = {
  /** Second of the theme that sounds now. */
  position: () => number;
  stop: (fadeS?: number) => void;
};

/** Null while the sound is not allowed or the theme cannot be loaded. */
export async function playStrangerTheme(
  from = 0,
  isWanted: () => boolean = () => true,
  volume = 0.85,
  /** From this second of the theme on it is that loud, 1 is as usual. */
  levels: readonly (readonly [second: number, level: number])[] = [],
): Promise<ThemePlayback | null> {
  const sound = soundOutput();
  if (!sound) return null;
  const { ctx, out } = sound;
  parts ??= decode(ctx);
  let loaded: Parts;
  try {
    loaded = await parts;
  } catch {
    parts = null;
    return null;
  }
  if (!isWanted()) return null;

  const bus = ctx.createGain();
  const now = ctx.currentTime + 0.03;
  bus.gain.setValueAtTime(0, now);
  bus.gain.linearRampToValueAtTime(volume, now + (from > 0 ? 0.3 : 0.8));
  bus.connect(out);

  const shape = ctx.createGain();
  shape.gain.value = levels.filter(([second]) => second <= from).pop()?.[1] ?? 1;
  for (const [second, level] of levels) {
    if (second > from) shape.gain.setTargetAtTime(level, now + second - from, 0.12);
  }
  shape.connect(bus);

  const sources: AudioBufferSourceNode[] = [];
  const play = (buffer: AudioBuffer, at: number, offset: number) => {
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.connect(gain).connect(shape);
    source.start(at, offset);
    sources.push(source);
    return gain.gain;
  };

  const { midnight } = themeHits;
  const hitAt = now + Math.max(0, midnight - from);
  if (from < midnight) {
    play(loaded.main, now, MAIN_LEAD_S + from).setTargetAtTime(0, hitAt + 0.15, 0.22);
  }
  const past = Math.max(0, from - midnight);
  play(loaded.end, hitAt, END_LEAD_S + past).setTargetAtTime(0, hitAt + 4, 1);

  return {
    position: () => Math.max(from, from + ctx.currentTime - now),
    stop: (fadeS = 0.4) => {
      const end = ctx.currentTime;
      bus.gain.cancelScheduledValues(end);
      bus.gain.setTargetAtTime(0, end, fadeS / 4);
      sources.forEach((source) => source.stop(end + fadeS + 0.1));
      window.setTimeout(() => bus.disconnect(), (fadeS + 0.5) * 1000);
    },
  };
}
