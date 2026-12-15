import soundsUrl from "../../assets/quest/theme/tram-sounds.aac";
import themeUrl from "../../assets/quest/theme/tram-theme.aac";
import voice1 from "../../assets/quest/voice/tram1.mp3";
import voice2 from "../../assets/quest/voice/tram2.mp3";
import voice3 from "../../assets/quest/voice/tram3.mp3";
import voice4 from "../../assets/quest/voice/tram4.mp3";
import voice5 from "../../assets/quest/voice/tram5.mp3";
import voice6 from "../../assets/quest/voice/tram6.mp3";
import { playRecording, recording } from "../film/recording";
import { prepareLines, type FilmLine, type Levels } from "../film/voice";
import { DARK, HIT, LAST, QUIET, RISE } from "./times";

/*
 * Both recordings are as long as the film. tram-theme.aac is the cut of its song
 * (0:55.4–1:25.4, then 2:02.7 to the quiet end; scripts/tram-film/cut-theme.sh);
 * tram-sounds.aac holds the bell, the wheels, the punch, the door, the rush of the
 * tram and the stamp (scripts/film-sounds/tram.mjs).
 */

export const tramSounds = recording(soundsUrl, 0.95);
const tramTheme = recording(themeUrl, 0.9);

/** The ride is a little quieter, so that the drop is the loudest moment. */
const themeLevels: Levels = [
  [0, 0.8], [DARK, 0.85], [RISE, 1], [HIT - 0.15, 1.2], [HIT + 3, 1], [LAST - 0.1, 1.1], [QUIET, 1],
];

export async function playTramTheme(from: number, isWanted: () => boolean, under: (levels: Levels) => Levels) {
  const buffer = await tramTheme.prepare();
  return isWanted() ? playRecording(buffer, tramTheme.volume, from, under(themeLevels)) : null;
}

/** One file for every line of `tramFilm.lines`. */
const prepareVoice = () => prepareLines([voice1, voice2, voice3, voice4, voice5, voice6]);

let voice: Promise<(FilmLine | null)[]> | null = null;
export const prepareTramVoice = () => (voice ??= prepareVoice());

/** Called when the chat with the driver opens: the film begins without a pause. */
export function preloadTramFilm() {
  tramSounds.prepare().catch(() => null);
  tramTheme.prepare().catch(() => null);
  prepareTramVoice().catch(() => null);
}
