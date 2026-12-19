import { wallStringToUtcMs } from "./warsaw";

export function isMomentReached(
  nowMs: number,
  unlockAt: string | null,
  timeZone: string,
): boolean {
  if (!unlockAt) return false;
  return nowMs >= wallStringToUtcMs(unlockAt, timeZone);
}

export function remainingMs(
  nowMs: number,
  unlockAt: string | null,
  timeZone: string,
): number {
  if (!unlockAt) return 0;
  return Math.max(0, wallStringToUtcMs(unlockAt, timeZone) - nowMs);
}

export function formatHms(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}
