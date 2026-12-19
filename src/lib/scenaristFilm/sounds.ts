import soundsUrl from "../../assets/quest/theme/scenarist-sounds.aac";
import themeUrl from "../../assets/quest/theme/scenarist-theme.aac";
import voice1 from "../../assets/quest/voice/scenarist1.mp3";
import voice2 from "../../assets/quest/voice/scenarist2.mp3";
import voice3 from "../../assets/quest/voice/scenarist3.mp3";
import voice4 from "../../assets/quest/voice/scenarist4.mp3";
import { playRecording, recording } from "../film/recording";
import { prepareLines, type FilmLine, type Levels } from "../film/voice";
import { BREATH, CHAPTER, FADE, HIT, LAMP, TEAR } from "./times";
import { loadVillain } from "./villain";

/*
 * Both recordings are as long as the film. scenarist-theme.aac is the author's song from
 * 1:05.0 to its end (scripts/scenarist-film/cut-theme.sh); scenarist-sounds.aac holds the
 * typewriter, the lamp, the paper, the basket, the coat and the empty hall
 * (scripts/film-sounds/scenarist.mjs). The voice (scenarist1-4.mp3, one per line of
 * scenaristFilm.lines) is he himself thinking aloud: Prince Nur, recorded on vidIQ on 18.12.2026.
 */
export const scenaristSounds = recording(soundsUrl, 1.2);
const scenaristTheme = recording(themeUrl, 0.9);

/** The music is low under the first keys, full from the bass on, loudest on the hit. */
const themeLevels: Levels = [
  [0, 0.75],
  [LAMP, 0.85],
  [CHAPTER - 0.02, 1.05],
  [BREATH, 1],
  [TEAR, 1.05],
  [HIT - 0.02, 1.25],
  [HIT + 4, 1],
  [FADE, 1],
];

export async function playScenaristTheme(from: number, isWanted: () => boolean, under: (levels: Levels) => Levels) {
  const buffer = await scenaristTheme.prepare();
  return isWanted() ? playRecording(buffer, scenaristTheme.volume, from, under(themeLevels)) : null;
}

let voice: Promise<(FilmLine | null)[]> | null = null;
export const prepareScenaristVoice = () => (voice ??= prepareLines([voice1, voice2, voice3, voice4]));

/** Called ahead, so that the film begins without a pause. */
export function preloadScenaristFilm() {
  scenaristSounds.prepare().catch(() => null);
  scenaristTheme.prepare().catch(() => null);
  loadVillain().catch(() => null);
}
