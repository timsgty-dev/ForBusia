import { useState } from "react";
import { bureauFilm as t } from "../../config/questBureauFilm";
import { makeFilm } from "../../lib/bureauFilm/film";
import { bureauSounds, playBureauTheme, prepareBureauVoice } from "../../lib/bureauFilm/sounds";
import { BLINK, DANCE, DRAIN, FILM_END, FLOORS, HOUSE, HUSH, JAR, LAMP, LANDINGS, LIFTING, PIN, STAMPS, TITLE, UP, VISITS } from "../../lib/bureauFilm/times";
import { FilmScreen, inTime, type FilmSpec } from "./FilmScreen";
import "../../styles/quest-market.css";
import "../../styles/quest-paper.css";
import "../../styles/quest-bureau-film.css";

type Props = {
  /** Watched to the last button. */
  onFinish: () => void;
  /** Left before the end. */
  onClose: () => void;
};

/** The plates are painted once, so their fonts must be there before. */
const loadFonts = () =>
  Promise.all(
    ["400 20px Oswald", "600 20px Oswald", "700 20px Oswald", "italic 400 20px 'PT Serif'", "400 20px Nunito", "400 20px 'Yeseva One'", "400 20px 'Old Standard TT'", "700 20px Caveat"].map(
      (font) => document.fonts.load(font, "Отдел БЮРО СКУКИ 90°"),
    ),
  );

const film: FilmSpec = {
  label: t.label,
  closeLabel: t.close,
  end: FILM_END,
  lines: [...t.lines],
  finishAt: PIN + 0.6,
  finish: t.finish,
  picture: async () => {
    await inTime(loadFonts());
    return makeFilm(t);
  },
  rehearse: [1, DANCE + 1, LANDINGS[3], ...VISITS.map((at) => at + 1.6), DRAIN + 0.5, LIFTING + 2, JAR + 2.6, HUSH + 2, ...FLOORS.map((at) => at + 5), BLINK + 0.5, HOUSE + 1, STAMPS[3] + 0.1, UP + 2, UP + 4, TITLE + 1, LAMP + 2],
  voices: prepareBureauVoice,
  sounds: bureauSounds,
  playMusic: playBureauTheme,
};

/** «Лифт»: how the colours were taken from the city, and the five who did it. */
export function BureauFilm({ onFinish, onClose }: Props) {
  const [spec] = useState(film);
  return (
    <div className="bureau-film">
      <FilmScreen film={spec} onFinish={onFinish} onClose={onClose} />
    </div>
  );
}
