import soundsUrl from "../../assets/quest/theme/cinema-sounds.aac";
import themeUrl from "../../assets/quest/theme/cinema-theme.aac";
import voice1 from "../../assets/quest/voice/cinema1.mp3";
import voice2 from "../../assets/quest/voice/cinema2.mp3";
import voice3 from "../../assets/quest/voice/cinema3.mp3";
import voice4 from "../../assets/quest/voice/cinema4.mp3";
import voice5 from "../../assets/quest/voice/cinema5.mp3";
import voice6 from "../../assets/quest/voice/cinema6.mp3";
import voice7 from "../../assets/quest/voice/cinema7.mp3";
import voice8 from "../../assets/quest/voice/cinema8.mp3";
import voice9 from "../../assets/quest/voice/cinema9.mp3";
import voice10 from "../../assets/quest/voice/cinema10.mp3";
import voice11 from "../../assets/quest/voice/cinema11.mp3";
import voice12 from "../../assets/quest/voice/cinema12.mp3";
import voice13 from "../../assets/quest/voice/cinema13.mp3";
import voice14 from "../../assets/quest/voice/cinema14.mp3";
import voice15 from "../../assets/quest/voice/cinema15.mp3";
import { playRecording, recording } from "../film/recording";
import { NARRATOR, prepareLines, type FilmLine, type Levels, type Speaker } from "../film/voice";
import { BEAM, BLACKOUT, DROP, HUSH, PROJECT, QUIET, WORRY } from "./times";

/*
 * Both recordings are as long as the film. cinema-theme.aac is the cut of the
 * author's song (its start to 1:41, 3 s in; scripts/cinema-film/cut-theme.sh); cinema-sounds.aac
 * holds the hall, the seats, the lights, the projector, the leader, the street, the
 * tram, the cup, the pen, the drops and the door (scripts/film-sounds/cinema.mjs).
 * The voices (cinema1-15.mp3, one per line of creditsFilm.lines; 14-15 are the name of the project, recorded later) were recorded on vidIQ on
 * 16.12.2026: the narrator and he himself are Prince Nur, the little one is Nikolay.
 */
export const cinemaSounds = recording(soundsUrl, 1.2);
const cinemaTheme = recording(themeUrl, 0.9);

/**
 * The music sinks when the lights go out, as if the hall swallowed it, comes back with
 * the projector, holds its breath before the drop and is loudest on it.
 */
const themeLevels: Levels = [
  [0, 0.85],
  [BLACKOUT, 0.3],
  [BEAM + 0.2, 0.8],
  [DROP - 0.4, 0.35],
  [DROP - 0.02, 1.2],
  [DROP + 4, 1],
  [WORRY, 1.05],
  [HUSH, 0.6],
  [PROJECT - 0.02, 1.3],
  [PROJECT + 5, 1],
  [QUIET, 1],
];

export async function playCinemaTheme(from: number, isWanted: () => boolean, under: (levels: Levels) => Levels) {
  const buffer = await cinemaTheme.prepare();
  return isWanted() ? playRecording(buffer, cinemaTheme.volume, from, under(themeLevels)) : null;
}

/** The little one at the table: higher and quicker, no dark shadow, a small room. */
const LITTLE: Speaker = { pitch: 1.1, tempo: 1.06, shadow: 0, room: 0.12 };
/** He himself: as dark as the narrator, but he does not drag: his line ends on the drop. */
const HIM: Speaker = { ...NARRATOR, tempo: 1.0 };
/**
 * The name of the project: slower than anything else, with more of the low shadow and
 * a longer echo, proud and secret. One take cut in two (the whole one and a whispered
 * one are kept in scripts/cinema-film/takes).
 */
const NAME: Speaker = { pitch: 0.78, tempo: 0.76, shadow: 0.42, room: 0.5 };

const prepareVoice = () =>
  prepareLines(
    // in the order of creditsFilm.lines: the two words of the name come before the coffee
    [voice1, voice2, voice3, voice4, voice5, voice6, voice7, voice8, voice9, voice10, voice11, voice14, voice15, voice12, voice13],
    {},
    { 6: LITTLE, 7: LITTLE, 8: LITTLE, 9: LITTLE, 10: HIM, 11: NAME, 12: NAME },
  );

let voice: Promise<(FilmLine | null)[]> | null = null;
export const prepareCinemaVoice = () => (voice ??= prepareVoice());

/** Called when the cinema screen opens: the film begins without a pause. */
export function preloadCinemaFilm() {
  cinemaSounds.prepare().catch(() => null);
  cinemaTheme.prepare().catch(() => null);
}
