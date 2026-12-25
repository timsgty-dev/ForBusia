import soundsUrl from "../../assets/quest/theme/bureau-sounds.aac";
import themeUrl from "../../assets/quest/film/bureau-theme.mp3?url";
import { playRecording, recording, type Playback } from "../film/recording";
import { prepareLines, type FilmLine, type Levels, type Speaker, type Tone } from "../film/voice";
import { FLOORS } from "./times";

/*
 * Both recordings are as long as the film. bureau-theme.mp3 is the author's song as it is;
 * bureau-sounds.aac holds the crowd, the umbrellas, the jar, the lift and the steps
 * (scripts/film-sounds/bureau.mjs).
 */
export const bureauTheme = recording(themeUrl, 0.54);
export const bureauSounds = recording(soundsUrl, 1);

/** On the floor of silence the song sounds as from under a pillow. */
const levels: Levels = [
  [FLOORS[2] + 0.1, 0.06],
  [FLOORS[3] - 0.12, 1],
];

export const playBureauTheme = async (
  from: number,
  isWanted: () => boolean,
  under: (levels: Levels) => Levels,
): Promise<Playback | null> => {
  const buffer = await bureauTheme.prepare();
  return isWanted() ? playRecording(buffer, bureauTheme.volume, from, under(levels)) : null;
};

/*
 * The narrator is Bill, an old man who saw it all and tells it as a secret. One file for every line
 * of `bureauFilm.lines`, by number (scripts/bureau-film/cut-voices.sh). The author wants him as he
 * was recorded: no lowering, no shadow, no effects.
 */
const files = import.meta.glob<string>("../../assets/quest/voice/bureau/*.mp3", { query: "?url", import: "default", eager: true });
const urls = Object.keys(files).sort().map((name) => files[name]);
const HIMSELF: Speaker = { pitch: 1, tempo: 1, shadow: 0, room: 0.05 };
/** Takes back the depth that lib/film/voice.ts adds to the dark narrator. */
const PLAIN: Tone = { bass: -3, body: 1.5, speech: -1, air: -2, volume: 0.62 };
const each = <T,>(one: T): Record<number, T> => Object.fromEntries(urls.map((_, i) => [i, one]));

let voice: Promise<(FilmLine | null)[]> | null = null;
export const prepareBureauVoice = () => (voice ??= prepareLines(urls, each(PLAIN), each(HIMSELF)));

export const prepareBureauFilm = () =>
  Promise.all([bureauTheme.prepare(), bureauSounds.prepare(), prepareBureauVoice()]);
