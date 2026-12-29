import { appConfig } from "../config/app";
import { coup, coupClue, coupOrders, coupRules, type MarkPlace } from "../config/questCoup";
import type { Evidence } from "../config/questIdeas";
import { readCoup } from "../storage/questCoup";
import { readSiege } from "../storage/questSiege";
import { wallStringToUtcMs } from "../time/warsaw";

/** Set by the author menu: the chapter and all its dates are passed. Only on the dev server. */
const EARLY_KEY = "kotik.quest.coup.early.v1";

export function keepCoupDate() {
  window.localStorage.removeItem(EARLY_KEY);
}

export function openCoupEarly() {
  window.localStorage.setItem(EARLY_KEY, "1");
}

export const isCoupTime = (at: string): boolean =>
  Date.now() >= wallStringToUtcMs(at, appConfig.timeZone) ||
  (import.meta.env.DEV && window.localStorage.getItem(EARLY_KEY) === "1");

/** The day of the game: it turns over at five in the morning, so a late evening is still today. */
export const gameDay = (): string =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: appConfig.timeZone }).format(new Date(Date.now() - 5 * 3_600_000));

/**
 * One new thing a day: not before its own date, and not before the morning after the last order was solved.
 * A missed day waits; nothing piles up. The night in between is real even when the author has passed the dates.
 */
export function isNextDue(at: string, caughtOn = readCoup().caughtOn): boolean {
  if (!caughtOn) return isCoupTime(at);
  const morning = `${new Date(Date.parse(caughtOn) + 86_400_000).toISOString().slice(0, 10)}T10:00:00`;
  return isCoupTime(at) && Date.now() >= wallStringToUtcMs(morning, appConfig.timeZone);
}

/** The council opens on the evening she picked. */
export const isCouncilTime = (): boolean => isCoupTime(`2027-02-0${readCoup().councilDay ?? 6}T10:00:00`);

/** The order of today, found or still hidden; null while the next one is not due. */
export function dueOrder() {
  const { met, caught, caughtOn, found } = readCoup();
  const order = coupOrders.find((o) => !caught.includes(o.id));
  return met && order && isNextDue(coupRules.opensAt, caughtOn) ? { order, found: found.includes(order.id) } : null;
}

/** The order whose mark waits at this place now. */
export function hiddenAt(place: MarkPlace): string | null {
  const due = dueOrder();
  return isCoupOpen() && due && !due.found && due.order.place === place ? due.order.id : null;
}

/** Chapter 5 comes after the siege, not before its date. */
export const isCoupOpen = (): boolean => isCoupTime(coupRules.opensAt) && readSiege().stage === "done";

/** This gnome has gone underground: no chat, no work, till the coup is over. */
export function isUnderground(id: string): boolean {
  const { caught, stormed } = readCoup();
  return !stormed && coupOrders.some((order) => order.gnome === id && caught.includes(order.id));
}

/** The envelope of the boss, once it is taken from the chapter. */
export const coupClues = (): Evidence[] => (readCoup().pinned ? [coupClue] : []);

/** What Орешек calls to while the chapter is open and not done. */
export function coupCall(): { text: string; answer: string } | null {
  if (!isCoupOpen()) return null;
  const state = readCoup();
  const n = coup.nut;
  const call = (text: string) => ({ text, answer: n.answer });
  if (state.pinned) return null;
  if (!state.met) return call(n.riot);
  if (state.caught.length < coupOrders.length) {
    return dueOrder() ? call(n.orders) : null;
  }
  if (!state.proofDone) return isNextDue(coupRules.proofAt) ? call(n.proof) : null;
  if (!state.stormed) return isCouncilTime() ? call(n.council) : null;
  return call(n.pin);
}
