import { bureauLessons } from "../config/questBureauSchool";
import { readWelcome, writeWelcome } from "../storage/bureauWelcome";
import { readCase } from "../storage/questCase";
import { readMarket } from "../storage/questMarket";
import { schoolProgress } from "./schoolProgress";

export const bureauSchool = schoolProgress(
  bureauLessons.map((l) => l.id),
  () => readWelcome().school,
  (school) => writeWelcome({ school }),
);

// kept for this visit too: with a full phone it would otherwise come back at every tap on «Карта»
let seen = false;
export const isWelcomeSeen = () => seen || readWelcome().shown;

/**
 * Показывать ли при первом заходе на карту знакомство с Бюро (фильм, потом обучение). Все условия только здесь:
 * пролог, обучение с Орешком и Рынок пройдены, и знакомства ещё не было. Даты нет.
 */
export const isBureauWelcomeDue = () => readMarket().told && readCase().step === "done" && !isWelcomeSeen();

export function markWelcomeSeen() {
  seen = true;
  writeWelcome({ shown: true });
}

/** For the author's menu: as if she had never met the Bureau. */
export function resetWelcome() {
  seen = false;
  bureauSchool.reset();
  writeWelcome({ shown: false });
}
