import { useState } from "react";
import { siegeFilm as t } from "../../config/questSiegeFilm";
import { makeSiegeFilm } from "../../lib/siegeFilm/film";
import { playSiegeTheme, siegeThings, siegeTheme } from "../../lib/siegeFilm/sounds";
import { EMPTY, FILM_END, GRANTED, LAUGH, LAUNCH, LOW, PHONE, PULL, SCREENS, SPLIT, STORM, TAGS, THREAD, WAKE } from "../../lib/siegeFilm/times";
import { prepareSiegeVoice, siegeCues } from "../../lib/siegeFilm/voices";
import { FilmScreen, inTime, type FilmSpec } from "./FilmScreen";
import "../../styles/quest-market.css";
import "../../styles/quest-paper.css";
import "../../styles/quest-siege-film.css";

/** The words are painted, so their fonts must be there before. */
const loadFonts = () => Promise.all(["400 31px Oswald", "600 20px Oswald", "700 44px Oswald"].map((font) => document.fonts.load(font, "Эндокарп Enter 365")));

const film: FilmSpec = {
  label: t.label,
  closeLabel: t.close,
  // the picture shows its words itself; here they are only heard
  lines: siegeCues,
  voices: prepareSiegeVoice,
  musicUnderVoice: 0.8,
  sounds: siegeThings,
  playMusic: playSiegeTheme,
  picture: async () => {
    await inTime(loadFonts());
    return makeSiegeFilm();
  },
  end: FILM_END,
  finishAt: Infinity,
  finish: "",
  endsItself: true,
  rehearse: [1, TAGS[0] + 0.3, THREAD[2] + 0.5, PHONE + 1.5, EMPTY + 1, WAKE + 0.3, SCREENS + 3, SPLIT + 1.5, GRANTED + 0.3, LAUNCH + 0.1, LAUGH + 0.4, LOW + 0.5, STORM + 0.7, PULL + 3, FILM_END - 0.2],
};

type Props = { onDone: () => void; /** Already touched the screen: no need to wait for it. */ ready?: boolean };

/**
 * «Эндокарп»: his room, his laugh, and into the screen. It ends in the first picture of the
 * hack. A phone gives no sound before a touch, so the film waits for one in the dark.
 */
export function SiegeFilm({ onDone, ready = false }: Props) {
  const [started, setStarted] = useState(ready);
  if (!started)
    return (
      <button type="button" className="sf-gate" onClick={() => setStarted(true)}>
        <i aria-hidden="true" />
        <span>{t.gate}</span>
      </button>
    );
  return (
    <div className="siege-film">
      <FilmScreen film={film} onFinish={onDone} onClose={onDone} />
    </div>
  );
}

export const prepareSiegeFilm = () => Promise.all([siegeTheme.prepare(), siegeThings.prepare(), prepareSiegeVoice()]);
