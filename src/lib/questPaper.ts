import { appConfig } from "../config/app";
import type { Evidence } from "../config/questIdeas";
import {
  issue,
  paperEvidence,
  questPaper,
  rubrics,
  type PageTemplate,
  type Rubric,
} from "../config/questPaper";
import { readMarket } from "../storage/questMarket";
import { readPaper, type PaperState } from "../storage/questPaper";
import { wallStringToUtcMs } from "../time/warsaw";
import { isMarketDone, isMarketOpen } from "./questMarket";

/** Set by the author menu: a chapter can be seen before its date. Only on the dev server. */
const EARLY_KEY = "kotik.quest.early.v1";

/** The ads can be read: the newspaper is back, and the film about the editor was watched. */
export function areAdsOpen(): boolean {
  const { received, filmSeen } = readPaper();
  return received && filmSeen && isPaperOpen();
}

export function keepPaperDate() {
  window.localStorage.removeItem(EARLY_KEY);
}

export function openPaperEarly() {
  window.localStorage.setItem(EARLY_KEY, "1");
}

/** The letter comes after chapter 1, not before questPaper.opensAt. */
export function isPaperOpen(): boolean {
  const opensAt = questPaper.opensAt
    ? wallStringToUtcMs(questPaper.opensAt, appConfig.timeZone)
    : 0;
  const isTime =
    Date.now() >= opensAt ||
    (import.meta.env.DEV && window.localStorage.getItem(EARLY_KEY) === "1");
  return isTime && isMarketOpen() && isMarketDone(readMarket());
}

/** What the rubric still lacks: «Не хватает: …». */
export function rubricGaps(rubric: Rubric, paper: PaperState): string[] {
  const item = paper.items[rubric.id];
  const { headline, text, photo } = questPaper.gaps;
  return [
    ...(rubric.headline && !item?.headline?.trim() ? [headline] : []),
    ...(item?.text?.trim() ? [] : [text]),
    ...(rubric.photo && !item?.photo ? [photo] : []),
  ];
}

export function isRubricReady(rubric: Rubric, paper: PaperState): boolean {
  return rubricGaps(rubric, paper).length === 0;
}

export function isPaperReady(paper: PaperState): boolean {
  return rubrics.every((rubric) => isRubricReady(rubric, paper));
}

export type Sheet = PageTemplate & { own: boolean };

/** The pages in order. A sent newspaper has no blank ones. */
export function paperPages(paper: PaperState, editable: boolean): Sheet[] {
  const built = issue.pages.map((page) => ({ ...page, own: false }));
  const own = paper.pages.map((page) => ({ ...page, rubrics: [], notes: [], own: true }));
  const at = built.findIndex((page) => page.id === "culture");
  const all = [...built.slice(0, at), ...own, ...built.slice(at)];
  if (editable) return all;
  return all.filter(
    (page) =>
      page.rubrics.length > 0 ||
      page.notes.length > 0 ||
      paper.stories.some((story) => story.page === page.id),
  );
}

/** The page with the corrections, once it hangs on the board. */
export function paperClues(): Evidence[] {
  return readPaper().pinned ? [{ ...paperEvidence, id: "paper", look: "paper" }] : [];
}
