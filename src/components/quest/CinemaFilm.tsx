import { useState } from "react";
import { creditsFilm as t, questCinema, withMovies } from "../../config/questCinema";
import { questPaper } from "../../config/questPaper";
import { makeFilm } from "../../lib/cinemaFilm/film";
import { cinemaSounds, playCinemaTheme, prepareCinemaVoice } from "../../lib/cinemaFilm/sounds";
import {
  BEAM, BLACKOUT, BRIM, CITY, CLOSER, COUNT, DRIPS, FACES, FILM_END, GRIN, LAST, LEAVE, LIFT, NAPKIN, NO_WAY, OVER, PROJECT, RISE,
  SIP, STREET, TABLE, TITLE, TRAM, WINDOW, WORRY,
} from "../../lib/cinemaFilm/times";
import { readCinema } from "../../storage/questCinema";
import { creditsOf } from "./CinemaSteps";
import { FilmScreen, inTime, type FilmSpec } from "./FilmScreen";
import "../../styles/quest-market.css";
import "../../styles/quest-paper.css";

type Props = {
  /** Watched to the last button. */
  onFinish: () => void;
  /** Left before the end. */
  onClose: () => void;
};

const loadFonts = () =>
  Promise.all(
    ['700 60px "Old Standard TT"', 'italic 400 20px "Old Standard TT"', "700 60px Caveat", "700 20px Nunito"].map((font) =>
      document.fonts.load(font, "ТИТРОВ ЭНДОКАРП Мой любимый Kawiarnia"),
    ),
  );

const filmOf = (): FilmSpec => ({
  label: t.label,
  closeLabel: t.close,
  end: FILM_END,
  lines: t.lines,
  finishAt: t.finishAt,
  finish: t.finish,
  endsOnPaper: true,
  words: "cinema",
  picture: async () => {
    await inTime(loadFonts());
    return makeFilm({
      credits: creditsOf(readCinema()),
      napkin: {
        cafe: questCinema.cafe,
        cafeRest: t.napkinCafeRest,
        address: t.napkinAddress,
        lines: t.napkin.map(withMovies),
        stars: t.napkinStars,
        clear: t.napkinClear,
      },
      movie: questCinema.movie,
      paper: questPaper.name,
      title: t.title,
      subtitle: t.subtitle,
      project: t.project,
      projectWord: t.projectWord,
      talks: t.lines.flatMap(({ from, to, who }) => (who === "little" ? [[from, to] as const] : [])),
    });
  },
  rehearse: [
    0.5, FACES, RISE, BLACKOUT, BEAM, ...COUNT, TITLE, STREET, TRAM + 0.5, TABLE, SIP, NAPKIN, CLOSER, OVER, WINDOW, WORRY, BRIM,
    NO_WAY, GRIN + 1, PROJECT, CITY + 2, LIFT, ...DRIPS, LEAVE, LAST,
  ].map(
    (from) => from + 0.1,
  ),
  voices: prepareCinemaVoice,
  sounds: cinemaSounds,
  playMusic: playCinemaTheme,
});

/** «После титров»: the two of them in the hall, the leader, and him in a café with a napkin. */
export function CinemaFilm({ onFinish, onClose }: Props) {
  const [film] = useState(filmOf);
  return <FilmScreen film={film} onFinish={onFinish} onClose={onClose} />;
}
