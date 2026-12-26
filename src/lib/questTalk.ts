import { appConfig } from "../config/app";
import type { Evidence } from "../config/questIdeas";
import { clueReadings, questTalk } from "../config/questTalk";
import { readCafe } from "../storage/questCafe";
import { readSiege } from "../storage/questSiege";
import { readTalk, type TalkState } from "../storage/questTalk";
import { wallStringToUtcMs } from "../time/warsaw";
import { cafeClues, isCafeOpen } from "./questCafe";
import { cinemaClues } from "./questCinema";
import { filmClues } from "./questFilm";
import { boardItems } from "./questMarket";
import { paperClues } from "./questPaper";
import { tramClues } from "./questTram";
import { yadvigaClues } from "./questYadviga";

/** ms until it is too late to guess; null when the report is closed. */
export const talkTimeLeft = (talk: TalkState = readTalk()): number | null =>
  talk.closed ? null : wallStringToUtcMs(questTalk.until, appConfig.timeZone) - Date.now();

/** After the hack the envelope with the bet can be opened, closed report or not. */
const isEnvelopeDue = (talk: TalkState): boolean => talk.sealed && Boolean(talk.bet) && Boolean(readSiege().woke);

export const isBetWaiting = (talk: TalkState = readTalk()): boolean => isEnvelopeDue(talk) && !talk.opened;

/** Comes with the empty frame; a closed report can always be read again. */
export function isTalkOpen(): boolean {
  const left = talkTimeLeft();
  return isCafeOpen() && readCafe().pinned && (left === null || left > 0 || isEnvelopeDue(readTalk()));
}

export type TalkStage = "hello" | "table" | "theatre" | "bet" | "report";

export function talkStage(talk: TalkState): TalkStage {
  if (!talk.begun) return "hello";
  if (!talk.laid) return "table";
  if (!talk.shown) return "theatre";
  return talk.sealed ? "report" : "bet";
}

/** The clues she has, in the order of the story; the empty frame is the last one. */
export const tableClues = (): Evidence[] =>
  [
    ...boardItems().evidence,
    ...paperClues(),
    ...tramClues(),
    ...yadvigaClues(),
    ...cinemaClues(),
    ...filmClues(),
    ...cafeClues(),
  ].filter(({ id }) => id in clueReadings);

/** What she has written about him, a line for a clue. */
export const conclusions = ({ readings }: TalkState): { id: string; text: string }[] =>
  Object.keys(clueReadings).flatMap((id) => {
    const reading = clueReadings[id][readings[id]];
    return reading ? [{ id, text: reading.text }] : [];
  });

/** What Орешек calls to; null when there is nothing to do. */
export function talkCall(): { text: string; answer: string; quiet: boolean } | null {
  const talk = readTalk();
  const n = questTalk.nut;
  if (isBetWaiting(talk) && isTalkOpen()) return { text: questTalk.bet.waiting, answer: n.unfinishedAnswer, quiet: false };
  if (talk.closed || !isTalkOpen()) return null;
  return talk.begun
    ? { text: n.unfinished, answer: n.unfinishedAnswer, quiet: true }
    : { text: n.lead, answer: n.leadAnswer, quiet: false };
}
