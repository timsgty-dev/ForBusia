import themeUrl from "../../assets/quest/film/siege-theme.mp3?url";
import thingsUrl from "../../assets/quest/film/siege-things.aac";
import { playRecording, recording, type Playback } from "../film/recording";
import type { Levels } from "../film/voice";
import { ENTER, FILM_END, LAUNCH } from "./times";

/* The author's song as it is, and the things (scripts/film-sounds/siege.mjs): both begin with the film. */
export const siegeTheme = recording(themeUrl, 0.78);
export const siegeThings = recording(thingsUrl, 0.85);

/** The song is held back a little, so that its strongest hit has where to go. */
const levels: Levels = [[0, 0.86], [ENTER, 0.95], [LAUNCH - 0.12, 1.12], [FILM_END - 1, 0.7]];

/** The song gives way to his words, but not to his laugh: there it is at its strongest. */
const LOUD_FROM = LAUNCH - 0.12;
const withVoice = (under: (levels: Levels) => Levels): Levels => [
  ...under(levels).filter(([second]) => second < LOUD_FROM),
  ...levels.filter(([second]) => second >= LOUD_FROM),
];

export const playSiegeTheme = async (from: number, isWanted: () => boolean, under: (levels: Levels) => Levels): Promise<Playback | null> => {
  const buffer = await siegeTheme.prepare();
  return isWanted() ? playRecording(buffer, siegeTheme.volume, from, withVoice(under)) : null;
};
