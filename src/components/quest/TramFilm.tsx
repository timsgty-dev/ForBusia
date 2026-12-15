import { useState } from "react";
import { questTram, tramFilm as t } from "../../config/questTram";
import { loadImages } from "../../lib/film/images";
import { isPhotoRef, readPhoto } from "../../lib/paperPhotos";
import { makeFilm } from "../../lib/tramFilm/film";
import { noVoice, playTramTheme, tramSounds } from "../../lib/tramFilm/sounds";
import { BRAKE, CAB, FILM_END, FLIGHT, HIT, INSIDE, LAST, MIRROR, STOP } from "../../lib/tramFilm/times";
import { readTram } from "../../storage/questTram";
import { FilmScreen, inTime, type FilmSpec } from "./FilmScreen";
import "../../styles/quest-market.css";
import "../../styles/quest-paper.css";

type Props = {
  /** Watched to the last button. */
  onFinish: () => void;
  /** Left before the end. */
  onClose: () => void;
};

/** In the author's menu there may be no ticket yet. */
const SAMPLE_LINE = 17;

const loadFonts = () =>
  Promise.all(
    ['700 60px Fredoka', "700 60px Caveat", "700 20px Nunito"].map((font) => document.fonts.load(font, "№ 12 Трамвай")),
  );

const loadPlace = async () => {
  const { place } = readTram();
  if (!place) return null;
  const [photo] = await loadImages([isPhotoRef(place) ? readPhoto(place).catch(() => null) : place]);
  return photo;
};

const filmOf = (): FilmSpec => ({
  label: t.label,
  closeLabel: t.close,
  end: FILM_END,
  lines: t.lines,
  finishAt: t.finishAt,
  finish: t.finish,
  picture: async () => {
    const [place] = await Promise.all([inTime(loadPlace()), inTime(loadFonts())]);
    return makeFilm(
      { line: String(readTram().line ?? SAMPLE_LINE), kind: t.kind, carrier: questTram.ticket.carrier },
      place ?? null,
    );
  },
  rehearse: [0.5, INSIDE, BRAKE, MIRROR, HIT, FLIGHT, CAB, STOP, LAST].map((from) => from + 0.1),
  voices: noVoice,
  sounds: tramSounds,
  playMusic: playTramTheme,
});

/** «Последний рейс»: the tram of her number, a hat at the window and the ticket he forgot. */
export function TramFilm({ onFinish, onClose }: Props) {
  const [film] = useState(filmOf);
  return <FilmScreen film={film} onFinish={onFinish} onClose={onClose} />;
}
