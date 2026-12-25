import { prepareLines, type FilmLine, type Speaker, type Tone } from "../film/voice";

/*
 * Who says what in the last film, and when. The words are drawn by the film itself (config/questBureauFinal.ts,
 * lettering in letters.ts); here are only the seconds of the song at which every recorded cue begins. The files
 * are cut by scripts/bureau-final/cut-voices.sh. She never speaks, and neither does the man by the wall.
 */
/** leader — the narrator of part 1: there he does not tell, he shouts them forward. */
type Who = "leader" | "squad" | "narrator" | "gnome" | "clerk";
type Cue = readonly [at: number, file: string, who: Who];

const cues: Record<1 | 2, readonly Cue[]> = {
  1: [
    [0.72, "01", "leader"],
    [3.75, "02", "leader"],
    [6.65, "03", "leader"],
    [8.75, "04", "clerk"],
    // the doors fly off
    [12.52, "hurrah", "squad"],
    [15.75, "05", "leader"],
    [18.7, "06", "leader"],
    [21.8, "07", "gnome"],
    [24.75, "08", "gnome"],
    [26.95, "09", "gnome"],
  ],
  2: [
    [33.4, "10", "narrator"],
    [39, "11", "narrator"],
    [45, "12", "narrator"],
    [51, "13", "narrator"],
    [55.4, "14", "narrator"],
    // the answer waits until the thing is seen
    [57.85, "15", "gnome"],
    [59.05, "16", "gnome"],
    [60.85, "17", "gnome"],
    [62.1, "18", "gnome"],
    [63.85, "19", "gnome"],
    [65.15, "20", "gnome"],
    [76.6, "21", "narrator"],
    [79.6, "22", "narrator"],
    [91.6, "23", "clerk"],
    [99, "24", "narrator"],
    // the same two lines, the same recording as on the fifth floor of «Лифт»
    [105.85, "lift-19", "narrator"],
    [107.3, "lift-20", "narrator"],
  ],
};

const files = import.meta.glob<string>(["../../assets/quest/voice/bureau-final/*.mp3", "../../assets/quest/voice/bureau/{19,20}.mp3"], { query: "?url", import: "default", eager: true });
const urlOf = (file: string) =>
  files[file.startsWith("lift-") ? `../../assets/quest/voice/bureau/${file.slice(5)}.mp3` : `../../assets/quest/voice/bureau-final/${file}.mp3`];

const SPEAKERS: Record<Who, Speaker> = {
  // the shouts ring in the halls
  leader: { pitch: 1, tempo: 1, shadow: 0, room: 0.16 },
  squad: { pitch: 1, tempo: 1, shadow: 0, room: 0.22 },
  // as recorded, like in «Лифт»
  narrator: { pitch: 1, tempo: 1, shadow: 0, room: 0.05 },
  gnome: { pitch: 1.12, tempo: 1.06, shadow: 0, room: 0.12 },
  clerk: { pitch: 1, tempo: 1, shadow: 0, room: 0.1 },
};
/** Takes back the depth that lib/film/voice.ts adds to the dark narrator. */
const plain = (volume: number): Tone => ({ bass: -3, body: 1.5, speech: -1, air: -2, volume });
const TONES: Record<Who, Tone> = { leader: plain(0.66), squad: plain(0.66), narrator: plain(0.62), gnome: plain(0.62), clerk: plain(0.62) };

/** For FilmScreen: a cue is over when the next begins. */
export const finalCues = (part: 1 | 2) =>
  cues[part].map(([from], i, all) => ({ from, to: Math.min(from + 1, all[i + 1]?.[0] ?? Infinity), text: "", silent: true }));

const prepared: Partial<Record<1 | 2, Promise<(FilmLine | null)[]>>> = {};
export const prepareFinalVoice = (part: 1 | 2) =>
  (prepared[part] ??= prepareLines(
    cues[part].map(([, file]) => urlOf(file)),
    Object.fromEntries(cues[part].map(([, , who], i) => [i, TONES[who]])),
    Object.fromEntries(cues[part].map(([, , who], i) => [i, SPEAKERS[who]])),
  ));
