import { useMemo } from "react";
import { strikeFilm as t } from "../../config/questStrikeFilm";
import { LOYAL, type Loyal } from "../../lib/strikeFilm/cast";
import { makeStrikeFilm } from "../../lib/strikeFilm/film";
import { playStrikeTheme, strikeTheme, strikeThings } from "../../lib/strikeFilm/sounds";
import * as T from "../../lib/strikeFilm/times";
import { prepareStrikeVoice, strikeCues } from "../../lib/strikeFilm/voices";
import { FilmScreen, inTime, type FilmSpec } from "./FilmScreen";
import "../../styles/quest-paper.css";
import "../../styles/quest-riot-film.css";

/** The words, the names and the banner are painted, so their fonts must be there before. */
const loadFonts = () => Promise.all(["400 30px 'Yeseva One'", "600 30px Oswald", "700 64px Oswald", "700 17px 'Old Standard TT'"].map((font) => document.fonts.load(font, "Виватек ЗАМЕНА XII")));

const spec = (stand: readonly string[]): FilmSpec => ({
  label: t.label,
  closeLabel: t.close,
  // the picture shows its words itself: here they are only heard
  lines: strikeCues,
  voices: prepareStrikeVoice,
  musicUnderVoice: 0.7,
  sounds: strikeThings,
  playMusic: playStrikeTheme,
  picture: async () => {
    await inTime(loadFonts());
    return makeStrikeFilm(stand.filter((id): id is Loyal => (LOYAL as readonly string[]).includes(id)));
  },
  end: T.FILM_END,
  finishAt: Infinity,
  finish: "",
  endsItself: true,
  // the first look at a scene paints its houses: better before the film than in it
  rehearse: [3, 7.8, 12, 15, 16.2, 19, 20.5, 29, 30.5, 32, 41, 44, 47, 50, 52.5, 54.6, 56, 57.5, 60, 62, 77, 82.5, 87, 92, 95, 97, 99, 106, 109, 114, 116, 118, 120, 123, 126, 128.5, 130, 135, 136, 139, 142, 147.5, 153.5, 156, 160, 161.5],
});

/** After «Сейчас!»: her five leap, he runs, and the coat turns out to be two. stand: who she put where. */
export function StrikeFilm({ stand = [], onDone }: { stand?: readonly string[]; onDone: () => void }) {
  const key = stand.join();
  const film = useMemo(() => spec(key.split(",")), [key]);
  return (
    <div className="riot-film">
      <FilmScreen film={film} onFinish={onDone} onClose={onDone} />
    </div>
  );
}

export const prepareStrikeFilm = () => Promise.all([strikeTheme.prepare(), strikeThings.prepare(), prepareStrikeVoice()]);
