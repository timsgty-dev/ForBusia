import { useState } from "react";
import { scenaristFilm as t } from "../../config/questScenarist";
import { makeFilm } from "../../lib/scenaristFilm/film";
import { playScenaristTheme, prepareScenaristVoice, scenaristSounds } from "../../lib/scenaristFilm/sounds";
import {
  CHAPTER, CHAPTER_WORD, FAST, FILM_END, HIT, HOVER, LAMP, LAMP_OFF, MORNING, NAME, SCENES, SHEET, SIP, SPEED, STACK, STAND, STOP, TEAR, THROW,
} from "../../lib/scenaristFilm/times";
import { loadVillain } from "../../lib/scenaristFilm/villain";
import { FilmScreen, inTime, type FilmSpec } from "./FilmScreen";
import "../../styles/quest-market.css";
import "../../styles/quest-paper.css";
import "../../styles/quest-cinema.css";

type Props = {
  /** Watched to the last button. */
  onFinish: () => void;
  /** Left before the end. */
  onClose: () => void;
};

const loadFonts = () =>
  Promise.all(['700 26px "Courier New"', 'italic 400 20px "Old Standard TT"', '700 250px "Old Standard TT"'].map((font) => document.fonts.load(font, "СЦЕНАРИЙ ГЛАВА 123")));

const filmOf = (): FilmSpec => ({
  label: t.label,
  closeLabel: t.close,
  end: FILM_END,
  lines: [...t.lines],
  finishAt: MORNING + 6,
  finish: t.finish,
  words: "cinema",
  picture: async () => {
    await inTime(Promise.all([loadFonts(), loadVillain()]));
    return makeFilm({
      word: t.word,
      name: t.name,
      cross: t.cross,
      scenes: t.scenes,
      chapter: t.chapter,
      cipher: t.cipher,
      binned: t.binned,
    });
  },
  rehearse: [0.5, LAMP + 0.5, SHEET + 2, NAME + 3, HOVER, SPEED + 1, ...SCENES.map((s) => s + 1.2), CHAPTER, CHAPTER_WORD + 2, SIP + 1, FAST + 1, FAST + 2, FAST + 3.5, FAST + 5, STOP + 1,
    TEAR + 1, THROW + 1, HIT, STACK + 1, STAND + 2, LAMP_OFF + 1, MORNING + 1, MORNING + 5].map((from) => from + 0.1),
  voices: prepareScenaristVoice,
  sounds: scenaristSounds,
  playMusic: playScenaristTheme,
});

/** «Сценарист»: he types their story at night, the name of chapter 4 goes into the basket, the script lies on her seat. */
export function ScenaristFilm({ onFinish, onClose }: Props) {
  const [film] = useState(filmOf);
  return <FilmScreen film={film} onFinish={onFinish} onClose={onClose} />;
}
