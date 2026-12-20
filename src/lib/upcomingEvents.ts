import { appConfig } from "../config/app";
import { chapterBanners, chapterBannerTexts, chapterOpens } from "../config/chapterBanners";
import type { ChapterBannerPlan } from "../config/chapterBanners";
import { plannedEvents } from "../config/events";
import type { PlannedEvent, ShownEvent } from "../config/events";
import { byDate, toDateKey } from "./eventDates";
import { answeredSurveyDays } from "../storage/surveyLocal";
import { wallStringToUtcMs } from "../time/warsaw";

/** A surprise shows its teaser until its survey day is answered. */
function shown(event: PlannedEvent, answered: Set<number>): ShownEvent {
  const { surprise } = event;
  if (!surprise || answered.has(surprise.surveyDay)) return event;
  return { ...event, title: surprise.title, note: surprise.note, locked: true };
}

/** An hour like «2026-12-18T20:00» has come, by the clock of the phone. */
const hasCome = (moment: string, nowMs: number) => new Date(moment).getTime() <= nowMs;

const leads = (event: PlannedEvent, nowMs: number) =>
  Boolean(event.leadsFrom && hasCome(event.leadsFrom, nowMs));

const waits = (event: PlannedEvent, todayKey: string) =>
  !event.date || Boolean(event.leadsOnDay && event.date > todayKey);

/** The «mystery» banner leads: from this minute the quest behind «Начать» is open. */
export function isMysteryOpen(nowMs: number): boolean {
  return plannedEvents.some((event) => event.look === "mystery" && leads(event, nowMs));
}

/** The banner of a chapter. The name is left to the banner: only it knows whether she may see it. */
export function chapterEvent(plan: ChapterBannerPlan): ShownEvent | null {
  const opensAt = chapterOpens[plan.chapter];
  if (!opensAt) return null;
  const opensAtMs = wallStringToUtcMs(opensAt, appConfig.timeZone);
  return {
    title: `Глава ${plan.chapter}`,
    kind: "other",
    date: opensAt.slice(0, 10),
    newChapter: { ...plan, opensAtMs },
  };
}

/** The nearest chapter: whole days, from the midnight a week before to the end of its day. */
function nextChapter(nowMs: number): ShownEvent | undefined {
  return chapterBanners
    .map(chapterEvent)
    .filter((event) => event !== null)
    .filter(({ date }) => {
      const midnight = wallStringToUtcMs(`${date}T00:00:00`, appConfig.timeZone);
      const from = midnight - chapterBannerTexts.daysBefore * 86_400_000;
      return nowMs >= from && nowMs < midnight + 86_400_000;
    })
    .sort(byDate)[0];
}

/** The leading event, then today's and future ones, nearest first; undated last. */
export function upcomingEvents(nowMs: number): ShownEvent[] {
  const todayKey = toDateKey(nowMs);
  const answered = answeredSurveyDays();
  const chapter = nextChapter(nowMs);
  const others = plannedEvents
    .filter((event) => !event.date || event.date >= todayKey)
    .filter((event) => !event.until || !hasCome(event.until, nowMs))
    // the ball of yarn steps aside for a new chapter and comes back after it
    .filter((event) => !(chapter && event.look === "mystery" && leads(event, nowMs)))
    // the ones that wait for their day stand in the list as if undated
    .sort((a, b) => {
      const leading = Number(leads(b, nowMs)) - Number(leads(a, nowMs));
      if (leading) return leading;
      const waiting = Number(waits(a, todayKey)) - Number(waits(b, todayKey));
      return waiting || (waits(a, todayKey) ? 0 : byDate(a, b));
    })
    .map((event) => shown(event, answered));
  return chapter ? [chapter, ...others] : others;
}
