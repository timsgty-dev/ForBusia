export type DayPart = "morning" | "day" | "evening" | "night";

/** Part of the day in the given timezone (drives the sky on the home screen). */
export function dayPart(nowMs: number, timeZone: string): DayPart {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(nowMs),
  );
  if (hour >= 6 && hour < 10) return "morning";
  if (hour >= 10 && hour < 16) return "day";
  if (hour >= 16 && hour < 21) return "evening";
  return "night";
}
