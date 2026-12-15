import { appConfig } from "../config/app";
import { napkinEvidence, questCinema } from "../config/questCinema";
import type { Evidence } from "../config/questIdeas";
import { readCinema } from "../storage/questCinema";
import { readPaper } from "../storage/questPaper";
import { wallStringToUtcMs } from "../time/warsaw";
import { isPaperOpen } from "./questPaper";

/** Set by the author menu: the chapter can be seen before its date. Only on the dev server. */
const EARLY_KEY = "kotik.quest.cinema.early.v1";

export function keepCinemaDate() {
  window.localStorage.removeItem(EARLY_KEY);
}

export function openCinemaEarly() {
  window.localStorage.setItem(EARLY_KEY, "1");
}

/** Chapter 3 comes after chapter 2, not before questCinema.opensAt. */
export function isCinemaOpen(): boolean {
  const isTime =
    Date.now() >= wallStringToUtcMs(questCinema.opensAt, appConfig.timeZone) ||
    (import.meta.env.DEV && window.localStorage.getItem(EARLY_KEY) === "1");
  return isTime && isPaperOpen() && readPaper().pinned;
}

/** What Орешек calls to while the chapter is open and not done; null once it is done. */
export function cinemaCall(): { text: string; answer: string } | null {
  if (!isCinemaOpen()) return null;
  const { tickets, filmSeen, pinned } = readCinema();
  const n = questCinema.nut;
  const { seats, snack, reviewed, studied } = readCinema();
  if (pinned) return null;
  if (!seats || !snack) return { text: n.lead, answer: n.leadAnswer };
  if (!tickets) return { text: n.tickets, answer: n.ticketsAnswer };
  if (!reviewed) return { text: n.review, answer: n.reviewAnswer };
  if (!filmSeen) return { text: n.scene, answer: n.sceneAnswer };
  if (!studied) return { text: n.study, answer: n.studyAnswer };
  return { text: n.pin, answer: n.pinAnswer };
}

/** The napkin, once it hangs on the board. */
export function cinemaClues(): Evidence[] {
  return readCinema().pinned ? [{ ...napkinEvidence, id: "napkin", look: "napkin" }] : [];
}
