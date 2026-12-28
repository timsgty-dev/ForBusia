import { appConfig } from "../config/app";
import { emptyEvidence, questCafe } from "../config/questCafe";
import type { Evidence } from "../config/questIdeas";
import type { Route } from "../hooks/useRoute";
import { readCafe } from "../storage/questCafe";
import { readCinema } from "../storage/questCinema";
import { wallStringToUtcMs } from "../time/warsaw";
import { cinemaCall, isCinemaOpen } from "./questCinema";
import { coupCall } from "./questCoup";

/** Set by the author menu: the chapter can be seen before its date. Only on the dev server. */
const EARLY_KEY = "kotik.quest.cafe.early.v1";

export function keepCafeDate() {
  window.localStorage.removeItem(EARLY_KEY);
}

export function openCafeEarly() {
  window.localStorage.setItem(EARLY_KEY, "1");
}

/** Chapter 4 comes after chapter 3, not before questCafe.opensAt. */
export function isCafeOpen(): boolean {
  const isTime =
    Date.now() >= wallStringToUtcMs(questCafe.opensAt, appConfig.timeZone) ||
    (import.meta.env.DEV && window.localStorage.getItem(EARLY_KEY) === "1");
  return isTime && isCinemaOpen() && readCinema().pinned;
}

type Call = { text: string; answer: string; route: Route; chapter: number };

function cafeCall(): Call | null {
  if (!isCafeOpen()) return null;
  const { wiped, closed, filmSeen, pinned } = readCafe();
  const n = questCafe.nut;
  const call = (text: string, answer: string): Call => ({ text, answer, route: { name: "questCafe" }, chapter: 4 });
  if (pinned) return null;
  if (!wiped) return call(n.quiet, n.quietAnswer);
  if (!closed) return call(n.watch, n.watchAnswer);
  if (!filmSeen) return call(n.film, n.filmAnswer);
  return call(n.frame, n.frameAnswer);
}

/** What Орешек calls to while a dated chapter (3, 4 or 5) is open and not done. */
export function chapterCall(): Call | null {
  const cinema = cinemaCall();
  if (cinema) return { ...cinema, route: { name: "questCinema" }, chapter: 3 };
  const cafe = cafeCall();
  if (cafe) return cafe;
  const coup = coupCall();
  return coup ? { ...coup, route: { name: "questCoup" }, chapter: 5 } : null;
}

/** The empty frame, once it hangs on the board. */
export function cafeClues(): Evidence[] {
  return readCafe().pinned ? [{ ...emptyEvidence, id: "empty", look: "empty" }] : [];
}
