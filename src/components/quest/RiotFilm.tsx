import { useState } from "react";
import { riotFilm as t } from "../../config/questRiotFilm";
import { makeRiotFilm } from "../../lib/riotFilm/film";
import { playRiotTheme, riotTheme, riotThings } from "../../lib/riotFilm/sounds";
import * as T from "../../lib/riotFilm/times";
import { prepareRiotVoice, riotCues } from "../../lib/riotFilm/voices";
import { FilmScreen, inTime, type FilmSpec } from "./FilmScreen";
import "../../styles/quest-paper.css";
import "../../styles/quest-riot-film.css";

/** The words are painted, so their fonts must be there before. */
const loadFonts = () => Promise.all(["400 30px 'Yeseva One'", "400 30px Oswald", "600 30px Oswald", "700 64px Oswald"].map((font) => document.fonts.load(font, "Переворот ДОЛОЙ")));

const film: FilmSpec = {
  label: t.label,
  closeLabel: t.close,
  // the picture shows its words itself: here they are only heard
  lines: riotCues,
  voices: prepareRiotVoice,
  musicUnderVoice: 0.75,
  sounds: riotThings,
  playMusic: playRiotTheme,
  picture: async () => {
    await inTime(loadFonts());
    return makeRiotFilm();
  },
  end: T.FILM_END,
  finishAt: Infinity,
  finish: "",
  endsItself: true,
  rehearse: [T.FLAME, T.BOOTS + 0.5, T.COAT + 1, T.WHOLE + 0.3, T.CHESS + 1.3, T.QUARREL + 0.3, T.ON_TABLE + 0.3, T.DOWN + 0.4, T.DARE + 1, T.HANDS + 1, T.TORN + 0.3, T.STEPS[2], T.STAY + 0.8, T.WEARS + 1, T.KING + 0.3, T.PAINT + 0.8, T.SIGN + 0.2, T.FACES + 1, T.FOREST + 0.3, T.ABOVE + 1, T.RAGE[1] + 0.3, T.RAGE[2] + 0.3, T.TWO_HEADS + 1.5, T.TITLE + 0.5],
};

type Props = { onDone: () => void; /** Already touched the screen: no need to wait for it. */ ready?: boolean };

/**
 * «Бунт»: the gnomes throw their boss down and crown his empty coat. Chapter 5 begins with it.
 * A phone gives no sound before a touch, so the film waits for one before a door with light under it.
 */
export function RiotFilm({ onDone, ready = false }: Props) {
  const [started, setStarted] = useState(ready);
  if (!started)
    return (
      <button type="button" className="rf-gate" onClick={() => setStarted(true)}>
        <i aria-hidden="true" />
        <span>{t.gate}</span>
      </button>
    );
  return (
    <div className="riot-film">
      <FilmScreen film={film} onFinish={onDone} onClose={onDone} />
    </div>
  );
}

export const prepareRiotFilm = () => Promise.all([riotTheme.prepare(), riotThings.prepare(), prepareRiotVoice()]);
