import { plannedEvents } from "../config/events";
import type { PlannedEvent } from "../config/events";
import { byDate } from "./eventDates";

/** Today's and future events, nearest first; undated ones last. */
export function upcomingEvents(todayKey: string): PlannedEvent[] {
  return plannedEvents
    .filter((event) => !event.date || event.date >= todayKey)
    .sort(byDate);
}
