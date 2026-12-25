import stormUrl from "../../assets/quest/film/bureau-final-1.aac";
import freedomUrl from "../../assets/quest/film/bureau-final-2.aac";
import themeUrl from "../../assets/quest/film/bureau-final-theme.mp3?url";
import { playRecording, recording, type Playback } from "../film/recording";
import type { Levels } from "../film/voice";
import { LET_GO, PART1_END, SHUT } from "./times";

/*
 * The song is one for both parts and lies as the author gave it up to the last lift (scripts/film-sounds/bureau-final-song.mjs); the things (scripts/film-sounds/bureau-final.mjs)
 * have a track for each part, which begins together with it.
 */
export const finalTheme = recording(themeUrl, 0.6);
export const finalSounds = { 1: recording(stormUrl, 0.75), 2: recording(freedomUrl, 0.42) } as const;

/** In part 1 the song gives way to the things. It ends in the quiet room: the song goes away, the cat stays. */
const levels: Record<1 | 2, Levels> = { 1: [[0, 0.8], [PART1_END - 0.9, 0.5], [PART1_END - 0.4, 0.2], [PART1_END, 0]], 2: [[0, 0.86], [SHUT, 0.75], [LET_GO - 0.1, 1]] };

export const playFinalTheme = (part: 1 | 2) => async (from: number, isWanted: () => boolean, under: (levels: Levels) => Levels): Promise<Playback | null> => {
  const buffer = await finalTheme.prepare();
  return isWanted() ? playRecording(buffer, finalTheme.volume, from, under(levels[part])) : null;
};
