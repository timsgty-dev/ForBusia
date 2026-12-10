const pad = (n: number) => String(n).padStart(2, "0");

/** "14:05" for the message bubble. */
export function formatClock(at: number): string {
  const d = new Date(at);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Telegram-like time in the chat list: today → "14:05", yesterday → "вчера", else "07.12". */
export function formatListTime(at: number, now = Date.now()): string {
  const d = new Date(at);
  const today = new Date(now);
  if (d.toDateString() === today.toDateString()) return formatClock(at);
  const yesterday = new Date(now - 86_400_000);
  if (d.toDateString() === yesterday.toDateString()) return "вчера";
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
}

/** Date separator inside the chat: "Сегодня", "Вчера", "7 декабря". */
export function formatDay(at: number, now = Date.now()): string {
  const d = new Date(at);
  if (d.toDateString() === new Date(now).toDateString()) return "Сегодня";
  if (d.toDateString() === new Date(now - 86_400_000).toDateString()) return "Вчера";
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
}
