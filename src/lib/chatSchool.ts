import { lessons } from "../config/questSchool";
import { changeDialog, readDialog } from "../storage/questDialog";
import { schoolProgress } from "./schoolProgress";

export const chatSchool = schoolProgress(
  lessons.map((l) => l.id),
  () => readDialog().school,
  (school) => changeDialog((d) => void (d.school = school)),
);

export const tourDue = () => chatSchool.open() && !chatSchool.read().house;
export const setHouseShown = () => chatSchool.write({ house: true });
export const nextLesson = chatSchool.next;
export const finishLesson = chatSchool.finish;
export const offerSchool = chatSchool.offer;
/** For the author's menu and the stand. */
export const resetSchool = chatSchool.reset;
