import { bureauLessons, bureauPortions } from "../config/questBureauSchool";
import { departments, questBureau } from "../config/questBureau";
import { readBureau } from "../storage/questBureau";
import { readHQ } from "../storage/questHQ";
import { readWelcome, writeWelcome } from "../storage/bureauWelcome";
import { gnomeFriends } from "../config/questGnomes";
import { readQuestDone } from "../storage/quest";
import { readCase } from "../storage/questCase";
import { readMarket } from "../storage/questMarket";
import { schoolProgress } from "./schoolProgress";

export const bureauSchool = schoolProgress(
  bureauLessons.map((l) => l.id),
  () => readWelcome().school,
  (school) => writeWelcome({ school }),
  {
    portions: bureauPortions,
    ready: (i) => {
      const { lifted, won, signed } = readBureau();
      // the paper on the Market; the first grey districts; enough of them for the first office; an office closed
      if (i === 0) return true;
      if (i === 1) return lifted.includes(questBureau.start.decree.id);
      if (i === 2) return signed.length > 0 || won.length >= (departments[0].need ?? 1);
      return signed.length > 0;
    },
  },
);

// kept for this visit too: with a full phone it would otherwise come back at every tap on «Карта»
let seen = false;
export const isWelcomeSeen = () => seen || readWelcome().shown;

/**
 * Показывать ли при первом заходе на карту знакомство с Бюро (фильм, потом обучение). Все условия только здесь:
 * пролог, обучение с Орешком и Рынок пройдены, один гном работает в штабе, другой свободен (его и посылать),
 * и знакомства ещё не было. Даты нет.
 */
export const isBureauWelcomeDue = () => readMarket().told && readCase().step === "done" && !isWelcomeSeen() && hasTeam();

function hasTeam(): boolean {
  const { staff } = readHQ();
  const done = readQuestDone();
  return staff.length > 0 && gnomeFriends.some(({ id }) => done.includes(id) && !staff.some((w) => w.id === id));
}

export function markWelcomeSeen() {
  if (!isWelcomeSeen()) bureauSchool.begin();
  seen = true;
  writeWelcome({ shown: true });
}

/** For the author's menu: as if she had never met the Bureau. */
export function resetWelcome() {
  seen = false;
  bureauSchool.reset();
  writeWelcome({ shown: false });
}
