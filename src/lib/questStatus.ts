import { appConfig } from "../config/app";
import type { QuestPoint } from "../config/quest";
import { chatContacts } from "../config/questChat";
import { markerOrder, type MarkerKind } from "../config/questMarkers";
import { wallStringToUtcMs } from "../time/warsaw";

export type PointStatus = {
  point: QuestPoint;
  kind: MarkerKind;
  /** Secret not unlocked yet — not shown at all. */
  hidden: boolean;
  done: boolean;
  /** Archived because the deadline passed (not done). */
  expired: boolean;
  /** ms until it opens (locked) or until the deadline (urgent), else null. */
  msLeft: number | null;
};

const toMs = (wall?: string) =>
  wall ? wallStringToUtcMs(wall, appConfig.timeZone) : null;

export function pointStatus(
  point: QuestPoint,
  doneIds: string[],
  nowMs: number,
): PointStatus {
  const done = doneIds.includes(point.id);
  const opensAt = toMs(point.opensAt);
  const until = toMs(point.until);
  const hidden =
    point.kind === "secret" &&
    !done &&
    doneIds.filter((id) => id !== point.id).length < (point.showAfterDone ?? 0);

  let kind: MarkerKind = point.kind;
  let expired = false;
  let msLeft: number | null = null;

  if (done) {
    kind = "archive";
  } else if (opensAt !== null && nowMs < opensAt) {
    kind = "locked";
    msLeft = opensAt - nowMs;
  } else if (until !== null && nowMs >= until) {
    kind = "archive";
    expired = true;
  } else if (until !== null) {
    msLeft = until - nowMs;
  }

  return { point, kind, hidden, done, expired, msLeft };
}

/** Most important first (urgent … archive). */
export function byPriority(a: PointStatus, b: PointStatus): number {
  return markerOrder.indexOf(a.kind) - markerOrder.indexOf(b.kind);
}

/** Visible tasks that still count: expired ones can't be done, so they don't. */
export function questProgress(statuses: PointStatus[]) {
  const counted = statuses.filter((s) => !s.hidden && !s.expired);
  return { done: counted.filter((s) => s.done).length, total: counted.length };
}

/** Character pins show the chat contact's face. */
export function pinEmoji(point: QuestPoint): string {
  if (point.kind === "character" && point.contactId) {
    return chatContacts.find((c) => c.id === point.contactId)?.emoji ?? point.emoji;
  }
  return point.emoji;
}

/** "2 д 4 ч", "3 ч 15 мин", "12 мин". */
export function formatLeft(ms: number): string {
  const min = Math.max(1, Math.ceil(ms / 60_000));
  const d = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  if (d > 0) return `${d} д ${h} ч`;
  if (h > 0) return `${h} ч ${m} мин`;
  return `${m} мин`;
}
