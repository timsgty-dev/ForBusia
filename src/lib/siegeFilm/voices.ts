import { NARRATOR, prepareLines, type FilmLine, type Speaker, type Tone } from "../film/voice";
import { LAUGH, STORM } from "./times";

/*
 * His voice in «Эндокарп». The words are drawn by the film itself (config/questSiegeFilm.ts, words.ts);
 * here are only the seconds of the song at which each piece begins: a piece waits for its word on the
 * screen. The files are cut by scripts/siege-film/cut-voices.sh.
 */
/** tempo — if not the narrator's: some words have to end before a hit of the song. */
type Cue = readonly [at: number, file: string, speaker?: Partial<Speaker>];

const cues: readonly Cue[] = [
  [0.9, "hear"],
  [4.3, "hums"],
  [6.9, "days"],
  [17.15, "passing"],
  [21.65, "drawn"],
  [23.3, "here"],
  [36.92, "sought", { tempo: 1 }],
  [41.4, "let"],
  [42.15, "busy", { tempo: 0.95 }],
  [43.62, "prepared", { tempo: 1 }],
  [45.05, "surprises"],
  [55.05, "hush"],
  [55.85, "early"],
  [65.15, "looked"],
  [69.15, "never"],
  [70.25, "saw"],
  [72.65, "well"],
  [73.9, "look"],
  [85, "fade"],
  [86.35, "all", { tempo: 0.8 }],
  [91.42, "project", { tempo: 1 }],
  // it ends just before the strongest hit
  [93, "launch", { tempo: 1.02, shadow: 0.4 }],
  [LAUGH, "laugh", { tempo: 0.92, room: 0.4 }],
  // the same laugh once more, but by now it is not quite a man
  [STORM, "laugh", { pitch: 0.66, tempo: 0.98, shadow: 0.55, room: 0.55 }],
];

const files = import.meta.glob<string>("../../assets/quest/voice/siege/*.mp3", { query: "?url", import: "default", eager: true });

/** For FilmScreen: only heard, and over when the next begins. */
export const siegeCues = cues.map(([from], i) => ({ from, to: Math.min(from + 1, cues[i + 1]?.[0] ?? Infinity), text: "", silent: true }));

/** The song is the main thing here: he stands a little above it, and laughs inside it. */
const tone = (volume: number): Tone => ({ bass: 0, body: 0, speech: 0, air: 0, volume });
/** Where the song itself is loud, he speaks louder. */
const OVER_LOUD_SONG = new Set(["drawn", "here", "hush", "early", "looked", "never", "look", "fade", "all"]);
const toneOf = ([at, file]: Cue) => tone(at >= STORM ? 0.7 : at >= LAUGH ? 0.92 : OVER_LOUD_SONG.has(file) ? 1 : 0.82);

let prepared: Promise<(FilmLine | null)[]> | null = null;
export const prepareSiegeVoice = () =>
  (prepared ??= prepareLines(
    cues.map(([, file]) => files[`../../assets/quest/voice/siege/${file}.mp3`]),
    Object.fromEntries(cues.map((cue, i) => [i, toneOf(cue)])),
    Object.fromEntries(cues.map(([, , speaker], i) => [i, { ...NARRATOR, ...speaker }])),
  ));
