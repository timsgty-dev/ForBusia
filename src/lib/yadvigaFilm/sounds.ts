import soundsUrl from "../../assets/quest/theme/yadviga-sounds.aac";
import themeUrl from "../../assets/quest/theme/yadviga-theme.mp3";
import voice1 from "../../assets/quest/voice/yadviga1.mp3";
import voice2 from "../../assets/quest/voice/yadviga2.mp3";
import voice3 from "../../assets/quest/voice/yadviga3.mp3";
import voice4 from "../../assets/quest/voice/yadviga4.mp3";
import voice5 from "../../assets/quest/voice/yadviga5.mp3";
import { playRecording, recording } from "../film/recording";
import { prepareLines, type FilmLine, type Levels } from "../film/voice";
import { BURST, DARK, NOTE } from "./times";

/*
 * yadviga-theme.mp3 is 32 seconds of the song (1:36–2:08) with its own fade at
 * the end. yadviga-sounds.aac is made by scripts/film-sounds/yadviga.mjs.
 */

/** The clock, the lid, the pencil, the window, the steps. */
export const yadvigaSounds = recording(soundsUrl, 0.95);
const yadvigaTheme = recording(themeUrl, 0.9);

/** Quieter in the dark, so that the whole music at the window is the loudest moment. */
const themeLevels: Levels = [[0, 0.9], [DARK, 0.8], [NOTE, 0.85], [BURST - 0.1, 1.1]];

export async function playYadvigaTheme(from: number, isWanted: () => boolean, under: (levels: Levels) => Levels) {
  const buffer = await yadvigaTheme.prepare();
  return isWanted() ? playRecording(buffer, yadvigaTheme.volume, from, under(themeLevels)) : null;
}

/** One file for every line of `yadvigaFilm.lines`. */
const prepareVoice = () => prepareLines([voice1, voice2, voice3, voice4, voice5]);

let voice: Promise<(FilmLine | null)[]> | null = null;
export const prepareYadvigaVoice = () => (voice ??= prepareVoice());

/** Called when her chat opens: the film begins without a pause. */
export function preloadYadvigaFilm() {
  yadvigaSounds.prepare().catch(() => null);
  yadvigaTheme.prepare().catch(() => null);
  prepareYadvigaVoice().catch(() => null);
}
