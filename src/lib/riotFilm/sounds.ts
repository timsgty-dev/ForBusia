import themeUrl from "../../assets/quest/film/riot-theme.mp3?url";
import thingsUrl from "../../assets/quest/film/riot-things.aac";
import { playRecording, recording, type Playback } from "../film/recording";
import type { Levels } from "../film/voice";
import { FILM_END, OUT } from "./times";

/* The song (scripts/riot-film/place.mjs puts it at its place) and the things (scripts/film-sounds/riot.mjs): both begin with the film. */
export const riotTheme = recording(themeUrl, 0.55);
export const riotThings = recording(thingsUrl, 0.8);

/** The song keeps its own loud and quiet. */
const levels: Levels = [[0, 1], [OUT, 1], [FILM_END, 1]];

export const playRiotTheme = async (from: number, isWanted: () => boolean, under: (levels: Levels) => Levels): Promise<Playback | null> => {
  const buffer = await riotTheme.prepare();
  return isWanted() ? playRecording(buffer, riotTheme.volume, from, under(levels)) : null;
};
