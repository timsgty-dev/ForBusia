import { chatPortions, lessons } from "../config/questSchool";
import { REPORTER_ID } from "../config/questGnomes";
import { changeDialog, readDialog } from "../storage/questDialog";
import { readGnome } from "../storage/questGnomes";
import { foundGnomes } from "./gnomeTrust";
import { shownClues } from "./questDialog";
import { readRadio } from "./questRadio";
import { schoolProgress } from "./schoolProgress";

const friends = () => foundGnomes().filter((g) => g.id !== REPORTER_ID);

export const chatSchool = schoolProgress(
  lessons.map((l) => l.id),
  () => readDialog().school,
  (school) => changeDialog((d) => void (d.school = school)),
  {
    portions: chatPortions,
    // before the first gnome she has found herself there is nobody to try it on
    open: () => friends().length > 0 || Boolean(readDialog().school?.house),
    ready: (i, passed) => {
      // to talk; to ask about clues once they know each other; the news; the case of three
      if (i === 0) return true;
      if (i === 1) return shownClues().length > 0 && friends().some((g) => readGnome(g.id).warm);
      if (i === 2) return passed(1) && Object.keys(readRadio().pocket).length > 0;
      return passed(1) && Boolean(readDialog().week);
    },
  },
);

export const tourDue = () => chatSchool.open() && !chatSchool.read().house;
export function setHouseShown() {
  // shown again from the memo it changes nothing
  if (chatSchool.read().house) return;
  chatSchool.write({ house: true });
  chatSchool.begin();
}
export const nextLesson = chatSchool.next;
export const finishLesson = chatSchool.finish;
export const offerSchool = chatSchool.offer;
/** For the author's menu and the stand. */
export const resetSchool = chatSchool.reset;
