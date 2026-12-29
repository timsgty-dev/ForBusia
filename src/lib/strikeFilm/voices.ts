import { prepareLines, type FilmLine, type Speaker, type Tone } from "../film/voice";

/*
 * Who says what after «Сейчас!», and when. The words are drawn by the film itself (config/questStrikeFilm.ts);
 * here are only the seconds of the song at which every recorded cue begins. The files are cut by
 * scripts/strike-film/cut-voices.sh. The impostor has the double voice of «Бунт» until it breaks at 102.94.
 */
type Who = "twin" | "she" | "radio" | "top" | "low" | "gnome" | "coach" | "four";
/** tempo — if not the speaker's own: some words have to end before the next ones. */
type Cue = readonly [at: number, file: string, who: Who, tempo?: number];

const cues: readonly Cue[] = [
  [40.6, "circled", "twin"],
  [41.6, "can", "twin"],
  [43, "said", "twin"],
  [46, "city", "twin"],
  [49.1, "over", "she"],
  [51.98, "wave", "radio"],
  [61.8, "hunting", "twin"],
  [63.95, "deaf", "twin"],
  [65.35, "chess", "twin"],
  [67.55, "whom", "she"],
  [69.8, "all", "twin"],
  [72.5, "you", "she"],
  [73.75, "echoed", "she"],
  [75.55, "followed", "twin"],
  [77.6, "look", "she"],
  [78.45, "where", "she"],
  // it breaks in the middle of the word, and another one ends the sentence
  [101.2, "yours", "twin", 0.84],
  [102.94, "mine", "top"],
  [103.88, "left", "top", 1.14],
  [105.32, "above", "low"],
  [107.95, "alone", "gnome"],
  [109.86, "creaks", "top", 1.26],
  [111.72, "ear", "low"],
  [135.35, "bands", "coach"],
  [137.6, "notforyou", "four"],
  [142.1, "hi", "top", 0.94],
  [154.9, "betrayed", "low"],
  [156.8, "knees", "top"],
];

const files = import.meta.glob<string>("../../assets/quest/voice/strike/*.mp3", { query: "?url", import: "default", eager: true });

/** For FilmScreen: only heard, and over when the next begins. */
export const strikeCues = cues.map(([from], i) => ({ from, to: Math.min(from + 1, cues[i + 1]?.[0] ?? Infinity), text: "", silent: true }));

const SPEAKERS: Record<Who, Speaker> = {
  // as in «Бунт»
  twin: { pitch: 0.84, tempo: 1, shadow: 0.7, room: 0.3 },
  // soft and near, as recorded: the author chose it so
  she: { pitch: 1, tempo: 1, shadow: 0, room: 0.14 },
  radio: { pitch: 1, tempo: 1, shadow: 0, room: 0.4 },
  top: { pitch: 1.1, tempo: 1.06, shadow: 0, room: 0.16 },
  low: { pitch: 1.04, tempo: 1.04, shadow: 0, room: 0.16 },
  gnome: { pitch: 1.1, tempo: 1, shadow: 0, room: 0.16 },
  coach: { pitch: 1.04, tempo: 1, shadow: 0, room: 0.2 },
  four: { pitch: 1, tempo: 1, shadow: 0, room: 0.34 },
};
/** Takes back the depth that lib/film/voice.ts adds to the dark narrator. The song is quiet nearly wherever they speak, so they need not be loud. */
const plain = (volume: number): Tone => ({ bass: -3, body: 1.5, speech: 0, air: 0, volume });
const dark = (volume: number): Tone => ({ bass: 0, body: 0, speech: 1.5, air: 1, volume });
const TONES: Record<Who, Tone> = {
  twin: dark(0.52), she: { bass: -4, body: 0.5, speech: -1.5, air: 1, volume: 0.68 }, radio: plain(0.72),
  top: plain(0.58), low: plain(0.58), gnome: plain(0.6), coach: plain(0.86), four: plain(0.84),
};
const VOLUMES: Record<string, number> = { can: 0.47, followed: 0.42, hi: 0.42 };

let prepared: Promise<(FilmLine | null)[]> | null = null;
export const prepareStrikeVoice = () =>
  (prepared ??= prepareLines(
    cues.map(([, file]) => files[`../../assets/quest/voice/strike/${file}.mp3`]),
    Object.fromEntries(cues.map(([, file, who], i) => [i, { ...TONES[who], volume: VOLUMES[file] ?? TONES[who].volume }])),
    Object.fromEntries(cues.map(([, , who, tempo], i) => [i, { ...SPEAKERS[who], ...(tempo ? { tempo } : {}) }])),
  ));
