import { useState } from "react";
import { thiefNote, yadvigaFilm as t } from "../../config/questYadviga";
import { loadImages } from "../../lib/film/images";
import { isPhotoRef, readPhoto } from "../../lib/paperPhotos";
import { makeFilm } from "../../lib/yadvigaFilm/film";
import { playYadvigaTheme, prepareYadvigaVoice, yadvigaSounds } from "../../lib/yadvigaFilm/sounds";
import { BURST, COMPARE, DROP, FILM_END, JAR, LID, NOTE, REACH, ROOFS, STILL } from "../../lib/yadvigaFilm/times";
import { readYadviga } from "../../storage/questYadviga";
import { FilmScreen, inTime, type FilmSpec } from "./FilmScreen";
import "../../styles/quest-paper.css";
import "../../styles/quest-market.css";

type Props = {
  /** Watched to the last button. */
  onFinish: () => void;
  /** Left before the end. */
  onClose: () => void;
};

/** Their photo of the cookies, if there is one. */
const cookiesUrl = async () => {
  const photo = readYadviga().photo;
  if (!photo) return null;
  return isPhotoRef(photo) ? ((await readPhoto(photo)) ?? null) : photo;
};

/** The handwriting must be there before the first word is written. */
const loadHand = () => document.fonts?.load('700 64px Caveat', 'Одолжил. Верну').catch(() => null) ?? Promise.resolve(null);

const film: () => FilmSpec = () => ({
  label: t.label,
  closeLabel: t.close,
  end: FILM_END,
  lines: t.lines,
  finishAt: t.finishAt,
  finish: t.finish,
  endsOnPaper: true,
  words: "ink",
  picture: async () => {
    const [[cookies]] = await Promise.all([inTime(loadImages([cookiesUrl()])).then((x) => x ?? [null]), inTime(loadHand())]);
    return makeFilm(cookies ?? null, [thiefNote[0], thiefNote[1]], t.compare);
  },
  rehearse: [1, 3, 6, LID + 1, NOTE + 1, REACH + 1, DROP + 0.3, BURST + 0.3, ROOFS + 1, STILL + 1, JAR + 1.5, COMPARE + 1.5].map((from) => from + 0.1),
  voices: prepareYadvigaVoice,
  sounds: yadvigaSounds,
  playMusic: playYadvigaTheme,
});

/** «Одолжил»: how the polite thief took Yadviga's secret ingredient. Shown before her note goes on the board. */
export function YadvigaFilm({ onFinish, onClose }: Props) {
  const [spec] = useState(film);
  return <FilmScreen film={spec} onFinish={onFinish} onClose={onClose} />;
}
