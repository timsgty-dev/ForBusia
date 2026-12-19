import { useState } from "react";
import { gnomesFilm as t } from "../../config/questGnomesFilm";
import { loadImages } from "../../lib/film/images";
import { makeFilm } from "../../lib/gnomesFilm/film";
import { gnomesSounds, mouthsOf, playGnomesTheme, prepareGnomesVoice } from "../../lib/gnomesFilm/sounds";
import {
  ANSWER, BOTH, BREAK, CANDLES, CITY, CUP, DIVE, DOOR_UP, DOORS, EMPTY, FEAR, FILM_END, FLAME, GROW, HER, HUSH, INSIDE, LIFT, NEAR, PAIR, PAPA,
  PHOTO, SHOUT, SLIDE, SMILE, STAMP, STATIONS, TIP, TURN, VOICE,
} from "../../lib/gnomesFilm/times";
import { isPhotoRef, readPhoto } from "../../lib/paperPhotos";
import { FilmScreen, inTime, type FilmSpec } from "./FilmScreen";
import "../../styles/quest-market.css";
import "../../styles/quest-paper.css";
import "../../styles/quest-cinema.css";
import "../../styles/quest-gnomes-film.css";

/** A data URL or "idb:…", see lib/paperPhotos. */
type Photo = string | null | undefined;

type Props = {
  /** Her photo of the third chair: the film begins with it. Without it a chair is drawn. */
  chair?: Photo;
  /** Her photos from the square (chapter 1): they hang on the gnomes' wall. */
  square?: readonly Photo[];
  /** Watched to the last button. */
  onFinish: () => void;
  /** Left before the end. */
  onClose: () => void;
};

const urlOf = (photo: Photo) => (photo && isPhotoRef(photo) ? readPhoto(photo) : photo);

const loadFonts = () =>
  Promise.all(
    ['400 60px "Yeseva One"', '700 20px "Old Standard TT"', 'italic 400 20px "Old Standard TT"', "700 60px Caveat"].map((font) =>
      document.fonts.load(font, "ТИШИНА Папа гномов Репортёр сыр"),
    ),
  );

const talksOf = (who: string) => t.lines.filter((line) => line.who === who).map(({ from, to }) => [from, to] as const);

const filmOf = ({ chair, square = [] }: Pick<Props, "chair" | "square">): FilmSpec => ({
  label: t.label,
  closeLabel: t.close,
  end: FILM_END,
  lines: t.lines,
  finishAt: t.finishAt,
  finish: t.finish,
  words: "cinema",
  picture: async () => {
    const [images, , voice] = await Promise.all([
      inTime(loadImages([chair, ...square].map(urlOf))),
      inTime(loadFonts()),
      inTime(prepareGnomesVoice()),
    ]);
    return makeFilm(
      {
        shout: t.shout,
        her: t.her,
        papa: t.papa,
        reporter: t.reporter,
        wall: t.wall,
        rite: t.rite,
        talks: { papa: talksOf("papa"), reporter: talksOf("dark") },
        mouth: voice?.some(Boolean) ? mouthsOf(voice) : undefined,
      },
      { chair: images?.[0] ?? null, square: images?.slice(1) ?? [] },
    );
  },
  rehearse: [
    PHOTO + 1, GROW, CANDLES[2], ...STATIONS, FLAME, SHOUT, SLIDE, PAPA, CUP, CUP + 3, TIP, LIFT + 1, DIVE, HUSH, CITY, DOORS, DOOR_UP, INSIDE, BREAK, VOICE,
    TURN, NEAR, HER, STAMP, PAIR, FEAR, ANSWER, SMILE, BOTH, EMPTY,
  ].map((from) => from + 0.1),
  voices: prepareGnomesVoice,
  sounds: gnomesSounds,
  playMusic: playGnomesTheme,
});

/** «Гномы гадают»: the empty throne, Papa and the coffee grounds, the reporter who knows more. */
export function GnomesFilm({ chair, square, onFinish, onClose }: Props) {
  const [film] = useState(() => filmOf({ chair, square }));
  return (
    <div className="gnomes-film">
      <FilmScreen film={film} onFinish={onFinish} onClose={onClose} />
    </div>
  );
}
