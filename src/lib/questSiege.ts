import type { Evidence } from "../config/questIdeas";
import { appConfig } from "../config/app";
import { siegeRules, siege } from "../config/questSiege";
import { readCafe } from "../storage/questCafe";
import { readSiege, siegeStages, type SiegeState } from "../storage/questSiege";
import { toDateKey } from "./eventDates";
import { wallStringToUtcMs } from "../time/warsaw";

/** Set by the author menu. Only on the dev server. */
const EARLY_KEY = "kotik.quest.siege.early.v1";

export function keepSiegeDate() {
  window.localStorage.removeItem(EARLY_KEY);
}

export function openSiegeEarly() {
  window.localStorage.setItem(EARLY_KEY, "1");
}

export function isSiegeOpen(): boolean {
  if (import.meta.env.DEV && window.localStorage.getItem(EARLY_KEY) === "1") return true;
  return siegeRules.ready && Date.now() >= wallStringToUtcMs(siegeRules.opensAt, appConfig.timeZone) && readCafe().pinned;
}

const index = (stage: SiegeState["stage"]) => siegeStages.indexOf(stage);

/** The whole app is his. */
export const isSiegeLocking = () => isSiegeOpen() && index(readSiege().stage) < index("door");

/** The app is hers again, Oreshek is still inside. */
export const isRescueWaiting = () => {
  const { stage } = readSiege();
  return isSiegeOpen() && index(stage) >= index("door") && stage !== "done";
};

/** When the seal lets the app go: every step of the night takes some hours off, never below the least. */
export function sealOpensAt({ startedAt = Date.now(), windows, reply, stage }: SiegeState): number {
  const steps = [windows.length >= siegeRules.windowsNeeded, reply !== undefined, index(stage) >= index("farewell")];
  const hours = Math.max(siegeRules.minHours, siegeRules.maxHours - siegeRules.stepHours * steps.filter(Boolean).length);
  return startedAt + hours * 3_600_000;
}

/** From this moment a few more touches get her past the cat. */
export const catOpensAt = (startedAt = Date.now()) =>
  wallStringToUtcMs(`${toDateKey(startedAt + siegeRules.catDays * 86_400_000)}T${siegeRules.catHour}`, appConfig.timeZone);

const rows = ["ЙЦУКЕНГШЩЗХ", "ФЫВАПРОЛДЖЭ", "ЯЧСМИТЬБЮ"];

/** Gosha's cipher: the row and the place of a letter on the phone keyboard. */
export const goshaCipher = (word: string) =>
  [...word]
    .map((letter) => {
      const row = rows.findIndex((line) => line.includes(letter));
      return `${row + 1}·${rows[row].indexOf(letter) + 1}`;
    })
    .join("  ");

/** Back in the headquarters he is still lying there. */
export const isWakeWaiting = () => {
  const { stage, woke } = readSiege();
  return isSiegeOpen() && stage === "done" && !woke;
};

/** The empty frame of the ambush holds this chapter's clue once he has coughed it up. */
export const filledClue = (clue: Evidence): Evidence =>
  clue.id === "empty" && readSiege().woke ? { ...clue, ...siege.clue, id: "endocarp", look: "ink" } : clue;
