import { appConfig } from "../config/app";
import type { Evidence } from "../config/questIdeas";
import {
  driver,
  DRIVER_ID,
  questTram,
  tramEvidence,
  tramLines,
  type TramLine,
} from "../config/questTram";
import { readTram, writeTram, type TramState } from "../storage/questTram";
import { wallStringToUtcMs } from "../time/warsaw";
import { greetFrom } from "./adTalk";

const HOUR = 3_600_000;

/** ms until the tram is gone; null when the ride is over and nothing presses any more. */
export function tramTimeLeft(tram: TramState): number | null {
  if (tram.endedAt) return null;
  const until = wallStringToUtcMs(questTram.until, appConfig.timeZone);
  return until + (tram.boardedAt ? questTram.graceHours * HOUR : 0) - Date.now();
}

/** Nobody got on in time, or the ride was left unfinished. */
export function isTramMissed(tram: TramState): boolean {
  const left = tramTimeLeft(tram);
  return left !== null && left <= 0;
}

export const lineOf = (tram: TramState): TramLine =>
  tramLines.find(({ n }) => n === tram.line) ?? tramLines[0];

/** Puts the number of the tram into a text. */
export const withNumber = (text: string, tram = readTram()) =>
  text.replaceAll("{n}", String(tram.line ?? ""));

/** A random number, never the same one again. */
export function drawLine(previous?: number): { line: number; stops: number } {
  const others = tramLines.filter(({ n }) => n !== previous);
  const [from, to] = questTram.stops;
  return {
    line: others[Math.floor(Math.random() * others.length)].n,
    stops: from + Math.floor(Math.random() * (to - from + 1)),
  };
}

export function stopsText(count: number): string {
  const [one, few, many] = questTram.ticket.stops;
  const rest = count % 10;
  const teen = count % 100 > 10 && count % 100 < 15;
  return `${count} ${!teen && rest === 1 ? one : !teen && rest > 1 && rest < 5 ? few : many}`;
}

/** The ride is over: the driver writes first. False when there was no room for it. */
export function endRide(place: string): boolean {
  const at = Date.now();
  if (!writeTram({ place, endedAt: at })) return false;
  greet(at);
  return true;
}

export const greet = (at: number) =>
  greetFrom(DRIVER_ID, driver.hello.map((text) => withNumber(text)), at);

/* ---------- the board ---------- */

export function tramClues(): Evidence[] {
  const tram = readTram();
  if (!tram.pinned) return [];
  const put = (text: string) => withNumber(text, tram);
  return [
    {
      ...tramEvidence,
      id: "tram",
      look: "tram",
      side: true,
      caption: put(tramEvidence.caption),
      facts: tramEvidence.facts.map(([label, value]): [string, string] => [label, put(value)]),
    },
  ];
}
