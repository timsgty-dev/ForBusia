import soundsUrl from "../../assets/quest/theme/gnomes-sounds.aac";
import themeUrl from "../../assets/quest/theme/gnomes-theme.aac";
import { gnomesFilm } from "../../config/questGnomesFilm";
import { playRecording, recording } from "../film/recording";
import { NARRATOR, prepareLines, type FilmLine, type Levels, type Speaker, type Tone } from "../film/voice";
import type { Who } from "./figures";
import { ANSWER, BREAK, HEAVE, HER, SMILE, SWIRL, VOICE, WALL } from "./times";

/*
 * Both recordings are as long as the film. gnomes-theme.aac is the author's song put
 * together anew (scripts/gnomes-film/cut-theme.sh); gnomes-sounds.aac holds the candles,
 * the mumbling crowd, the coin, the cup, the sand and the steps (scripts/film-sounds/
 * gnomes.mjs). The voices (voice/gnomes/01–29.mp3, one per recorded line) are cut
 * by scripts/gnomes-film/cut-voices.sh: the narrator is Prince Nur, Papa is Callum, the
 * reporter is Nikolay, the same one as at the table in chapter 3, the crowd is three voices.
 */
export const gnomesSounds = recording(soundsUrl, 1);
const gnomesTheme = recording(themeUrl, 0.85);

/** Lower under the argument, the chant over the cup and the first words of the reporter; untouched on the hits. */
const themeLevels: Levels = [
  [0, 1],
  [WALL, 0.8],
  [31, 1],
  [SWIRL, 0.6],
  [HEAVE, 1],
  [BREAK, 1],
  [VOICE, 0.85],
  [HER - 0.05, 1.05],
  [ANSWER - 1.7, 0.65],
  [SMILE - 0.05, 1.05],
  [SMILE + 3, 0.95],
];

const HITS = [[HER - 0.25, HER + 3], [SMILE - 0.25, SMILE + 3]] as const;

export async function playGnomesTheme(from: number, isWanted: () => boolean, under: (levels: Levels) => Levels) {
  const buffer = await gnomesTheme.prepare();
  // on the hits the music does not step back for the words
  const loud = under(themeLevels).map(([second, level]) =>
    HITS.some(([a, z]) => second >= a && second < z) ? ([second, Math.max(level, 0.8)] as const) : ([second, level] as const),
  );
  return isWanted() ? playRecording(buffer, gnomesTheme.volume, from, loud) : null;
}

/* ---------- the voices ---------- */

/** Papa: old, heavy, hoarse; the hall answers him, but without the shadow of the stranger. */
const PAPA: Speaker = { pitch: 0.82, tempo: 0.94, shadow: 0.16, room: 0.24 };
/** The shout that stops the music: the whole hall rings. */
const SHOUT: Speaker = { pitch: 0.74, tempo: 0.76, shadow: 0.5, room: 0.62 };
/** The reporter as he is known from chapter 3, only slow now, from the far end of the hall. */
const REPORTER: Speaker = { pitch: 1, tempo: 0.92, shadow: 0.06, room: 0.3 };
/** «…с ней»: close to the ear, lower than he ever spoke. */
const HERS: Speaker = { pitch: 0.9, tempo: 0.78, shadow: 0.3, room: 0.4 };
const SMILED: Speaker = { pitch: 0.94, tempo: 0.86, shadow: 0.2, room: 0.42 };
/** The crowd: small, quick, each with a height of his own. */
const little = (pitch: number, tempo = 1.14): Speaker => ({ pitch, tempo, shadow: 0, room: 0.2 });
const THIN = little(1.12);
const FAT = little(0.98, 1.18);
const SMALL = little(1.24);

/** By the number of the recorded line, from 0. */
const SPEAKERS: Record<number, Speaker> = {
  0: NARRATOR, 1: NARRATOR,
  2: THIN, 3: FAT, 4: SMALL, 5: FAT, 6: THIN, 7: SMALL, 8: THIN, 9: FAT, 10: little(1.1, 1.18),
  11: SHOUT, 12: PAPA, 13: SMALL, 14: FAT, 15: THIN, 16: { ...PAPA, tempo: 1.1 }, 17: { ...PAPA, tempo: 1.04 }, 18: little(1.2, 1), 19: little(1.1, 1),
  20: PAPA, 21: { ...PAPA, tempo: 0.86, shadow: 0.28, room: 0.36 },
  22: { ...REPORTER, tempo: 1.02, room: 0.42 }, 23: REPORTER, 24: { ...REPORTER, tempo: 0.86, room: 0.2 }, 25: HERS,
  26: { ...PAPA, pitch: 0.86 }, 27: REPORTER, 28: SMILED,
};
const tone = (volume: number, air = 0): Tone => ({ bass: 0, body: 0, speech: 0, air, volume });
const TONES: Record<number, Tone> = {
  // the crowd stays behind the two who matter; whispers have too much air
  ...Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9, 13, 14, 15].map((i) => [i, tone(0.78)])),
  10: tone(0.85), 18: tone(0.8, -4), 19: tone(0.8),
  11: tone(1.3), 25: tone(1.35), 27: tone(0.95, -4), 28: tone(1.15),
};

const files = import.meta.glob<string>("../../assets/quest/voice/gnomes/*.mp3", { eager: true, query: "?url", import: "default" });
/** The chant of the rite is only mumbled, in gnomes-sounds.aac: the files go by the other lines. */
const recorded = gnomesFilm.lines.filter((line) => !line.chant);
const urls = recorded.map((_, i) => files[`../../assets/quest/voice/gnomes/${String(i + 1).padStart(2, "0")}.mp3`]);

let voice: Promise<(FilmLine | null)[]> | null = null;
/** One for every line of the film, null for the chant. */
export const prepareGnomesVoice = () =>
  (voice ??= prepareLines(urls, TONES, SPEAKERS).then((said) =>
    gnomesFilm.lines.map((line) => (line.chant ? null : said[recorded.indexOf(line)])),
  ));

const STEP_S = 0.04;
/** How far each of the two opens his mouth, 0–1, read from the recorded words themselves. */
export function mouthsOf(lines: readonly (FilmLine | null)[]): (who: Who, t: number) => number {
  const spoken = gnomesFilm.lines.flatMap((words, index) => {
    const line = lines[index];
    const i = recorded.indexOf(words);
    // «…с ней» and «Он улыбался» are his as well, only drawn in another way
    const who: Who | null = words.who === "papa" || i === 11 ? "papa" : words.who === "dark" || i >= 25 ? "reporter" : null;
    if (!line || !who) return [];
    const data = line.voice.getChannelData(0);
    const step = Math.round(line.voice.sampleRate * line.speaker.pitch * STEP_S);
    const open: number[] = [];
    for (let from = 0; from < data.length; from += step) {
      let sum = 0;
      for (let k = from; k < Math.min(data.length, from + step); k += 1) sum += data[k] ** 2;
      open.push(Math.sqrt(sum / step));
    }
    const most = Math.max(...open, 0.001);
    return [{ who, from: words.from, open: open.map((one) => one / most) }];
  });
  return (who, t) => {
    for (const line of spoken) {
      const at = (t - line.from) / STEP_S;
      if (line.who !== who || at < 0 || at >= line.open.length) continue;
      const i = Math.floor(at);
      const now = line.open[i] + ((line.open[i + 1] ?? 0) - line.open[i]) * (at - i);
      return now < 0.07 ? 0 : 0.08 + 0.56 * now ** 0.7;
    }
    return 0;
  };
}

/** Called before the film opens: it begins without a pause. */
export function preloadGnomesFilm() {
  gnomesSounds.prepare().catch(() => null);
  gnomesTheme.prepare().catch(() => null);
  prepareGnomesVoice().catch(() => null);
}
