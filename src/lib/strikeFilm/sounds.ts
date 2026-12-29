import themeUrl from "../../assets/quest/film/strike-theme.mp3?url";
import thingsUrl from "../../assets/quest/film/strike-things.aac";
import { playRecording, recording, type Playback } from "../film/recording";
import type { Levels } from "../film/voice";
import { FILM_END } from "./times";

/* The song (scripts/strike-film/place.mjs) and the things (scripts/film-sounds/strike.mjs): both begin with the film. */
export const strikeTheme = recording(themeUrl, 0.6);
export const strikeThings = recording(thingsUrl, 0.7);

/** The song keeps its own loud and quiet. */
const levels: Levels = [[0, 1], [FILM_END, 1]];

export const playStrikeTheme = async (from: number, isWanted: () => boolean, under: (levels: Levels) => Levels): Promise<Playback | null> => {
  const buffer = await strikeTheme.prepare();
  return isWanted() ? playRecording(buffer, strikeTheme.volume, from, under(levels)) : null;
};
