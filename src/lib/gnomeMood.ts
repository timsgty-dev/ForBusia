/**
 * Почему дружбу нельзя просчитать: настроение гнома на сегодня, «опять то же самое»,
 * разброс, скука без неё и капризы. Всё правится тут; цифр она нигде не видит.
 */
import type { SourceId } from "../config/questFriendship";

/** One mood a day for each gnome; in a bad one a good deed backfires, but never a real one. */
export const moods = [-0.5, 0.4, 0.8, 1, 1.3, 1.8];
/** The same thing as last times: less and less, then it annoys him. */
export const fatigue = [1, 0.7, 0.4, -0.3];
/** For how many days he remembers what she did, today included. */
export const MEMORY_DAYS = 2;
/** Her real deed (the lantern) and his favourite treat only grow the friendship, at worst this much of it. */
export const REAL_FLOOR = 0.4;
export const SPREAD = [0.7, 1.3];
/** Friendship from the app in one day with one gnome; the lantern and the first meeting are above it. */
export const DAY_CAP = 22;
/** Points kept above the fifth heart, so that one small grumble does not take it. */
export const FIFTH_RESERVE = 40;
/** What happens without her deeds: longing and whims. */
export const drift = { fromHearts: 3, awayDays: 4, miss: [4, 8], whimChance: 0.12, upShare: 0.45, whim: [6, 18] };

const moodyLines = [
  "Не сегодня. Я не в духе.",
  "Ты ни при чём. Просто всё бесит, и ты тоже.",
  "Хотела как лучше. Вышло как вышло.",
  "У меня бронза чешется. Не до тебя.",
  "Добро засчитаю в другой день. Сегодня не принимаю.",
  "Голубь занял моё лучшее место. Всё остальное потом.",
];
const boredLines = [
  "Опять то же самое.",
  "Ты по списку со мной дружишь?",
  "Это уже было. Я всё помню.",
  "Удиви меня чем-нибудь другим.",
  "Я выучил это наизусть. Хватит.",
];
export const missLine = "Пропала и пропала. Я не скучаю. Я считаю дни.";
export const whims = {
  up: ["Думал о тебе. Не зазнавайся.", "Сегодня ты мне нравишься больше. Без причины.", "Приснилась. Вела себя прилично."],
  down: ["Приснилась. Нахамила мне во сне. Обидно.", "Перечитал переписку. Что-то ты там не так сказала.", "Голубь про тебя гадости говорил. Я поверил."],
};

export const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];
export const between = (a: number, b: number) => Math.round(a + Math.random() * (b - a));

export function moodToday(id: string): number {
  let h = 0;
  for (const c of `${id}|${new Date().toDateString()}`) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return moods[h % moods.length];
}

/** How he looks today, under his name in the chat: the only hint she gets. */
export function moodNote(id: string): string | null {
  const mood = moodToday(id);
  return mood < 0 ? "не в духе" : mood === Math.max(...moods) ? "подозрительно добрый" : null;
}

/**
 * What her deed is worth to him now, and what he says if it went wrong.
 * The talk and the errand happen once: they only vary, they never backfire.
 * Neither does news he himself asked for (lib/questRadio.ts).
 */
export function weigh(id: string, source: SourceId, change: number, recent: SourceId[], sure = false): { change: number; line?: string } {
  if (!change) return { change };
  const spread = SPREAD[0] + Math.random() * (SPREAD[1] - SPREAD[0]);
  if (source === "theme" || source === "errand" || source === "news" || change < 0) return { change: Math.round(change * spread) };
  const real = sure || source === "lantern";
  let mood = moodToday(id);
  let tired = fatigue[Math.min(fatigue.length - 1, recent.filter((s) => s === source).length)];
  if (real) [mood, tired] = [Math.max(mood, REAL_FLOOR), Math.max(tired, REAL_FLOOR)];
  const size = Math.max(1, Math.round(change * Math.abs(mood * tired) * spread));
  if (mood > 0 && tired > 0) return { change: size };
  return { change: -size, line: pick(tired < 0 ? boredLines : moodyLines) };
}
