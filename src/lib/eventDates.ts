import type { PlannedEvent } from "../config/events";

function toDate(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function toDateKey(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Nearest first; events without a time or a date go last. */
export function byDate(a: PlannedEvent, b: PlannedEvent): number {
  const key = (event: PlannedEvent) =>
    `${event.date ?? "9999"} ${event.time ?? "99"}`;
  return key(a).localeCompare(key(b));
}

export function daysUntil(date: string, todayKey: string): number {
  // rounding absorbs the 23/25-hour days of clock changes
  return Math.round(
    (toDate(date).getTime() - toDate(todayKey).getTime()) / 86_400_000,
  );
}

export function daysWord(n: number): string {
  const tens = n % 100;
  const ones = n % 10;
  if (tens >= 11 && tens <= 14) return "дней";
  if (ones === 1) return "день";
  if (ones >= 2 && ones <= 4) return "дня";
  return "дней";
}

export function formatUntil(days: number): string {
  if (days === 0) return "Сегодня";
  if (days === 1) return "Завтра";
  if (days === 2) return "Послезавтра";
  return `Через ${days} ${daysWord(days)}`;
}

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("ru-RU", options);
  return (date: string) => formatter.format(toDate(date));
};

export const formatLongDate = format({
  weekday: "long",
  day: "numeric",
  month: "long",
});
export const formatMonthShort = format({ month: "short" });

export function dayNumber(date: string): number {
  return toDate(date).getDate();
}
