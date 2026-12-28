import { NARRATOR, prepareLines, type FilmLine, type Speaker, type Tone } from "../film/voice";

/*
 * Who says what in «Бунт», and when. The words are drawn by the film itself (config/questRiotFilm.ts, words.ts);
 * here are only the seconds of the song at which every recorded cue begins. The files are cut by
 * scripts/riot-film/cut-voices.sh. The speaker on the table and the one in the coat are one actor: who shouted
 * the boss down took his coat. In the coat he is two voices at once, and neither may tell who is inside.
 */
type Who = "papa" | "bitter" | "boss" | "g1" | "g2" | "g3" | "crowd" | "speaker" | "twin" | "last";
/** tempo — if not the speaker's own: some words have to end before the next ones. */
type Cue = readonly [at: number, file: string, who: Who, tempo?: number];

const cues: readonly Cue[] = [
  [0.1, "more", "papa"],
  [3.05, "feet", "papa"],
  [5.02, "scared", "papa"],
  [8.02, "warned", "papa"],
  [10.05, "froze", "papa"],
  [14.02, "listen", "papa"],
  [16.02, "whom", "papa"],
  [25.02, "uhuh", "boss"],
  [26.5, "enough", "g1", 1.16],
  [28, "frozen", "g2"],
  [29.5, "against", "g3", 1.12],
  [31, "chair", "g1", 1.2],
  // after the third blow of the staff
  [34.05, "quiet", "papa", 0.86],
  [37, "sit", "g2"],
  [37.5, "yourself", "g3"],
  [43, "silent", "speaker"],
  [45.5, "cold", "speaker", 1.12],
  [48, "afraid", "speaker"],
  [50, "nobody", "speaker"],
  [54, "need", "speaker"],
  [58, "down", "crowd"],
  [64.2, "stuck", "speaker"],
  [66, "coat", "speaker"],
  [78.5, "size", "bitter"],
  [81, "none", "bitter"],
  [82.28, "stay", "speaker"],
  // both end before the door slams
  [83.18, "paper", "speaker", 1.2],
  [88.75, "snort", "g1"],
  [89.25, "giggle", "g3"],
  [98, "tales", "twin"],
  [104.4, "corner", "twin"],
  [107.5, "smile", "twin", 1.2],
  [109.5, "wait", "twin"],
  [112, "nomore", "twin", 1.24],
  [113.05, "rustle", "twin", 1.05],
  [114.7, "fear", "twin", 1.08],
  [116, "seeks", "twin"],
  [118, "here", "twin"],
  [120, "always", "twin"],
  [124.3, "time", "twin"],
  [126, "candle", "twin", 1.18],
  [128.3, "hunt", "twin", 1.04],
  [130.65, "we", "twin"],
  [135, "end", "twin"],
  [137.5, "forever", "last"],
];

const files = import.meta.glob<string>("../../assets/quest/voice/riot/*.mp3", { query: "?url", import: "default", eager: true });

/** For FilmScreen: only heard, and over when the next begins. */
export const riotCues = cues.map(([from], i) => ({ from, to: Math.min(from + 1, cues[i + 1]?.[0] ?? Infinity), text: "", silent: true }));

const SPEAKERS: Record<Who, Speaker> = {
  // as in «Гномы гадают»
  papa: { pitch: 0.82, tempo: 1, shadow: 0.16, room: 0.2 },
  bitter: { pitch: 0.82, tempo: 0.94, shadow: 0.2, room: 0.34 },
  boss: NARRATOR,
  // the crowd: small, each with a height of his own
  g1: { pitch: 1.1, tempo: 1.08, shadow: 0, room: 0.16 },
  g2: { pitch: 1.24, tempo: 1.05, shadow: 0, room: 0.16 },
  g3: { pitch: 1.02, tempo: 1.05, shadow: 0, room: 0.16 },
  crowd: { pitch: 1, tempo: 0.8, shadow: 0, room: 0.4 },
  speaker: { pitch: 0.94, tempo: 1.03, shadow: 0.12, room: 0.24 },
  // the shadow is the second voice
  twin: { pitch: 0.84, tempo: 1, shadow: 0.7, room: 0.3 },
  last: { pitch: 0.78, tempo: 0.8, shadow: 0.8, room: 0.6 },
};
/** Takes back the depth that lib/film/voice.ts adds to the dark narrator. */
const plain = (volume: number): Tone => ({ bass: -3, body: 1.5, speech: 0, air: 0, volume });
const dark = (volume: number): Tone => ({ bass: 0, body: 0, speech: 1.5, air: 1, volume });
const TONES: Record<Who, Tone> = {
  papa: dark(0.72), bitter: dark(0.62), boss: dark(0.6),
  g1: plain(0.76), g2: plain(0.76), g3: plain(0.76), crowd: plain(1.15),
  speaker: dark(0.76), twin: dark(0.78), last: dark(0.88),
};
/** Snorts are small sounds, and at 124 the song stops: there he need not be loud. */
const VOLUMES: Record<string, number> = { snort: 0.5, giggle: 0.6, stay: 0.62, paper: 0.66, time: 0.56, quiet: 0.95 };

let prepared: Promise<(FilmLine | null)[]> | null = null;
export const prepareRiotVoice = () =>
  (prepared ??= prepareLines(
    cues.map(([, file]) => files[`../../assets/quest/voice/riot/${file}.mp3`]),
    Object.fromEntries(cues.map(([, file, who], i) => [i, { ...TONES[who], volume: VOLUMES[file] ?? TONES[who].volume }])),
    Object.fromEntries(cues.map(([, , who, tempo], i) => [i, { ...SPEAKERS[who], ...(tempo ? { tempo } : {}) }])),
  ));
