import { plannedEvents } from "../config/events";
import type { PlannedEvent, ShownEvent } from "../config/events";
import { byDate } from "./eventDates";
import { answeredSurveyDays } from "../storage/surveyLocal";

/** A surprise shows its teaser until its survey day is answered. */
function shown(event: PlannedEvent, answered: Set<number>): ShownEvent {
  const { surprise } = event;
  if (!surprise || answered.has(surprise.surveyDay)) return event;
  return { ...event, title: surprise.title, note: surprise.note, locked: true };
}

/** Today's and future events, nearest first; undated ones last. */
export function upcomingEvents(todayKey: string): ShownEvent[] {
  const answered = answeredSurveyDays();
  return plannedEvents
    .filter((event) => !event.date || event.date >= todayKey)
    .sort(byDate)
    .map((event) => shown(event, answered));
}
