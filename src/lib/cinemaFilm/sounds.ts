import soundsUrl from "../../assets/quest/theme/cinema-sounds.aac";
import { recording } from "../film/recording";
import type { FilmLine } from "../film/voice";
import { preloadStrangerTheme } from "../strangerTheme";

/*
 * The projector, the hall, the leader, the street, the spoon, the pen and the
 * door: everything heard besides his theme. One recording as long as the film
 * (scripts/film-sounds/cinema.mjs). The narrator is not recorded yet: the words
 * are only on the screen.
 */
export const cinemaSounds = recording(soundsUrl, 1.2);

export const prepareCinemaVoice = async (): Promise<(FilmLine | null)[]> => [];

/** Called when the cinema screen opens: the film begins without a pause. */
export function preloadCinemaFilm() {
  cinemaSounds.prepare().catch(() => null);
  preloadStrangerTheme().catch(() => null);
}
