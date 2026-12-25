import { useState } from "react";
import { bureauFinal as t } from "../../config/questBureauFinal";
import { finalCrew } from "../../lib/bureauFinal/crew";
import { makeFinal } from "../../lib/bureauFinal/film";
import { finalSounds, finalTheme, playFinalTheme } from "../../lib/bureauFinal/sounds";
import { finalCues, prepareFinalVoice } from "../../lib/bureauFinal/voices";
import { AWAY, BRIDGE, BURST, BUTTONS, CAGE, CAT, CLUES, CRASH, DING, FACES, FILM_END, FLIGHTS, FORM, GUARD, HALLWAY, HOLD, HOUSE, INSIDE, JAR, LET_GO, LOCKS, MARKET, OUT, PART1_END, PART2, POP, RAISE, RESUME, RUB, SEARCH, SHAFT, SHUT, SLAM, SQUAD, STAMP, STOP, TOWERS, TRAM,  WEIGHTLESS } from "../../lib/bureauFinal/times";
import { FilmScreen, inTime, type FilmSpec } from "./FilmScreen";
import "../../styles/quest-market.css";
import "../../styles/quest-paper.css";
import "../../styles/quest-bureau-film.css";

type Props = {
  /** 1 — on the way to the fifth office, 2 — after she has signed there. */
  part: 1 | 2;
  /** Her signature (storage/questBureau.ts), it is written with light. */
  sign?: string;
  /** Watched to the last button. */
  onFinish: () => void;
  /** Left before the end. */
  onClose: () => void;
};

/** The plates are painted once, so their fonts must be there before. */
const loadFonts = () =>
  Promise.all(["400 20px Oswald", "600 20px Oswald", "700 20px Oswald", "400 20px 'PT Serif'", "italic 400 20px 'PT Serif'", "700 20px Caveat"].map((font) => document.fonts.load(font, "Отдел ТИШИНЫ 365")));

const film = (part: 1 | 2, sign?: string): FilmSpec => ({
  label: t.label,
  closeLabel: t.close,
  lines: finalCues(part),
  voices: () => prepareFinalVoice(part),
  sounds: finalSounds[part],
  playMusic: playFinalTheme(part),
  // the song leads this film: it only steps aside for the words
  musicUnderVoice: 0.7,
  picture: async () => {
    await inTime(loadFonts());
    return makeFinal(part, finalCrew(), sign);
  },
  ...(part === 1
    ? {
        // the cat goes on purring until she presses
        end: PART1_END + 60,
        finishAt: PART1_END - 0.4,
        finish: t.lookRound,
        rehearse: [1, SQUAD + 1.4, HOUSE + 1, HALLWAY + 1, GUARD + 0.5, CRASH + 0.1, STOP + 0.5, BURST + 1, INSIDE + 1, ...CLUES.map((at) => at + 0.2), RAISE + 0.8, SLAM + 0.3, CAT + 1, RUB + 2],
      }
    : {
        start: PART2,
        end: FILM_END,
        finishAt: FILM_END - 0.7,
        finish: t.finish,
        hold: { at: HOLD, resume: RESUME, button: t.stamp, hint: t.stampHint },
        rehearse: [PART2 + 1, ...FLIGHTS.map((at) => at + 0.5), ...LOCKS.map((at) => at + 2), ...SEARCH.map((at) => at + 1.6), HOLD, STAMP + 0.2, JAR + 1, POP + 0.6, OUT + 0.5, OUT + 1.6, BRIDGE + 1, TRAM + 1.6, TOWERS + 1, MARKET + 1, FORM + 1, ...FACES.map((at) => at + 0.3), AWAY + 2, SHUT + 2.2, CAGE + 1, BUTTONS + 2, LET_GO + 0.5, WEIGHTLESS + 1, SHAFT + 0.5, DING + 2],
      }),
});

/** «Последний этаж»: how the fifth office fell, and who was in it. */
export function BureauFinalFilm({ part, sign, onFinish, onClose }: Props) {
  const [spec] = useState(() => film(part, sign));
  return (
    <div className="bureau-film">
      <FilmScreen film={spec} onFinish={onFinish} onClose={onClose} />
    </div>
  );
}

export const prepareBureauFinal = () => Promise.all([finalTheme.prepare(), finalSounds[1].prepare(), finalSounds[2].prepare(), prepareFinalVoice(1), prepareFinalVoice(2)]);
