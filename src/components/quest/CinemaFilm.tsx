import { useState } from "react";
import { creditsFilm as t, questCinema, withMovies } from "../../config/questCinema";
import { questPaper } from "../../config/questPaper";
import { makeFilm } from "../../lib/cinemaFilm/film";
import { cinemaSounds, prepareCinemaVoice } from "../../lib/cinemaFilm/sounds";
import { CAFE, COUNT, FILM_END, LIFT, NAPKIN, TABLE, WRITE } from "../../lib/cinemaFilm/times";
import { playStrangerTheme } from "../../lib/strangerTheme";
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

/** His theme stays under the hall and the leader, and is loudest on its hits. */
const THEME_VOLUME = 0.62;
const themeLevels = [
  [0, 0.55],
  [CAFE - 0.15, 1.35],
  [CAFE + 2, 0.9],
  [TABLE - 0.15, 1.4],
  [TABLE + 2, 0.75],
  [WRITE, 0.6],
  [LIFT - 0.15, 1.45],
] as const;

const loadFonts = () =>
  Promise.all(
    ['700 60px "Old Standard TT"', "700 60px Caveat", "700 20px Nunito"].map((font) =>
      document.fonts.load(font, "Титры Мой любимый"),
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
  words: "ink",
  picture: async () => {
    await inTime(loadFonts());
    return makeFilm({
      credits: creditsOf(readCinema()),
      stars: t.napkinStars,
      napkin: t.napkin.map(withMovies),
      cafe: questCinema.cafe,
      movie: questCinema.movie,
      paper: questPaper.name,
    });
  },
  rehearse: [0.5, 3, ...COUNT, CAFE + 0.3, TABLE + 0.3, NAPKIN + 0.3, WRITE + 2, LIFT + 0.4].map((from) => from + 0.1),
  voices: prepareCinemaVoice,
  sounds: cinemaSounds,
  playMusic: (from, isWanted, under) =>
    playStrangerTheme(from, isWanted, THEME_VOLUME, under(themeLevels)),
});

/** «После титров»: the empty hall, the leader, and him in a café with a napkin. */
export function CinemaFilm({ onFinish, onClose }: Props) {
  const [film] = useState(filmOf);
  return <FilmScreen film={film} onFinish={onFinish} onClose={onClose} />;
}
