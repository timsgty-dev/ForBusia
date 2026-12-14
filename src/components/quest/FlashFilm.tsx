import { useState } from "react";
import { flashFilm as t, tracePlaces } from "../../config/questMarket";
import { loadImages } from "../../lib/film/images";
import { makeFilm } from "../../lib/flashFilm/film";
import { flashSounds, playFlashTheme, prepareFlashVoice } from "../../lib/flashFilm/sounds";
import { CHASE, DARKROOM, FILM_END, HIT, PICTURE, PULL, SERIES, SQUARE, STILL, VOLLEY } from "../../lib/flashFilm/times";
import type { MarketState } from "../../storage/questMarket";
import { FilmScreen, inTime, type FilmSpec } from "./FilmScreen";
import "../../styles/quest-paper.css";

type Props = {
  photos: MarketState["photos"];
  /** Watched to the last button. */
  onFinish: () => void;
  /** Left before the end. */
  onClose: () => void;
};

const filmOf = (photos: MarketState["photos"]): FilmSpec => ({
  label: t.label,
  closeLabel: t.close,
  end: FILM_END,
  lines: t.lines,
  finishAt: t.finishAt,
  finish: t.finish,
  picture: async () => makeFilm((await inTime(loadImages(tracePlaces.map(({ id }) => photos[id])))) ?? []),
  rehearse: [DARKROOM, CHASE, SQUARE, HIT - 0.3, HIT, VOLLEY, STILL, PULL, PULL + 2, SERIES, PICTURE + 5].map((from) => from + 0.1),
  voices: prepareFlashVoice,
  sounds: flashSounds,
  playMusic: playFlashTheme,
});

/** «Вспышка»: after the third photo she learns who has been taking pictures of whom. */
export function FlashFilm({ photos, onFinish, onClose }: Props) {
  const [film] = useState(() => filmOf(photos));
  return <FilmScreen film={film} onFinish={onFinish} onClose={onClose} />;
}
