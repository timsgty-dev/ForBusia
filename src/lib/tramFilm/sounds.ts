import soundsUrl from "../../assets/quest/theme/tram-sounds.aac";
import themeUrl from "../../assets/quest/theme/tram-theme.aac";
import { playRecording, recording } from "../film/recording";
import type { FilmLine, Levels } from "../film/voice";
import { DARK, HIT, LAST, MIRROR } from "./times";

/*
 * Both recordings are as long as the film. tram-theme.aac is the cut of its song
 * (2:22.5–2:51.5, with a fade at both ends); tram-sounds.aac holds the bell, the
 * wheels, the brakes, the punch, the wind and the wipers.
 */

export const tramSounds = recording(soundsUrl, 0.95);
const tramTheme = recording(themeUrl, 0.9);

/** The ride is a little quieter, so that the drop is the loudest moment. */
const themeLevels: Levels = [
  [0, 0.8], [DARK, 0.8], [MIRROR, 1], [HIT - 0.15, 1.2], [HIT + 3, 1], [LAST - 0.1, 1.1],
];

export async function playTramTheme(from: number, isWanted: () => boolean, under: (levels: Levels) => Levels) {
  const buffer = await tramTheme.prepare();
  return isWanted() ? playRecording(buffer, tramTheme.volume, from, under(themeLevels)) : null;
}

/** The film has no narrator: its words are only read. */
export const noVoice = async (): Promise<(FilmLine | null)[]> => [];

/** Called when the chat with the driver opens: the film begins without a pause. */
export function preloadTramFilm() {
  tramSounds.prepare().catch(() => null);
  tramTheme.prepare().catch(() => null);
}
