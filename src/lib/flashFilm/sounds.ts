import soundsUrl from "../../assets/quest/theme/flash-sounds.aac";
import themeUrl from "../../assets/quest/theme/flash-theme.aac";
import voice1 from "../../assets/quest/voice/flash1.mp3";
import voice2 from "../../assets/quest/voice/flash2.mp3";
import voice3 from "../../assets/quest/voice/flash3.mp3";
import voice4 from "../../assets/quest/voice/flash4.mp3";
import { playRecording, recording } from "../film/recording";
import { prepareLines, type Levels } from "../film/voice";
import { CLICK, HIT, PICTURE, STILL, PULL } from "./times";

/* Both recordings are made by makeSounds.ts and are as long as the film. */

/** Shutters, flashes, lamps, steps and the thread. */
export const flashSounds = recording(soundsUrl, 1.05);
/** One minute of the song. */
const flashTheme = recording(themeUrl, 0.9);

/** The run up is a little quieter, so that the drop is the loudest moment. */
const themeLevels: Levels = [
  [0, 0.8], [CLICK, 0.9], [HIT - 0.15, 1.2], [STILL, 0.85], [PULL, 1.15], [PICTURE, 1],
];

export async function playFlashTheme(from: number, isWanted: () => boolean, under: (levels: Levels) => Levels) {
  const buffer = await flashTheme.prepare();
  return isWanted() ? playRecording(buffer, flashTheme.volume, from, under(themeLevels)) : null;
}

/** One file for every line of `flashFilm.lines`; they were recorded duller than the lines of the editor. */
const prepareVoice = () =>
  prepareLines([voice1, voice2, voice3, voice4], {
    0: { bass: -2, body: -2, speech: 4, air: 4, volume: 1 },
    1: { bass: 0, body: 0, speech: 0, air: 4, volume: 1 },
    2: { bass: -3, body: -2, speech: 2, air: 4, volume: 1 },
    3: { bass: -3, body: -2, speech: 2, air: 4, volume: 1 },
  });

let voice: ReturnType<typeof prepareVoice> | null = null;
export const prepareFlashVoice = () => (voice ??= prepareVoice());

/** Called when the lab opens: the film begins without a pause. */
export function preloadFlashFilm() {
  flashSounds.prepare().catch(() => null);
  flashTheme.prepare().catch(() => null);
  prepareFlashVoice().catch(() => null);
}
