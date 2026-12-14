import { appConfig } from "../config/app";
import { plannedEvents } from "../config/events";
import { questPaper } from "../config/questPaper";
import { hrefFor, type Route } from "../hooks/useRoute";
import { getBusiDays } from "../time/busiDays";
import { wallStringToUtcMs } from "../time/warsaw";
import { realNow } from "./authorClock";

/**
 * Для меню автора: всё, что впереди по календарю. Даты приложения берутся из его
 * настроек, поэтому всегда верны. Даты сюжета (story) переписаны сюда из
 * docs/quest/story-data.js: когда глава готова, убрать её отсюда и добавить в appDates.
 */
export type AuthorDate = {
  id: string;
  at: number;
  title: string;
  note?: string;
  /** Where the app opens on that day. Without it the date is only in the plot so far. */
  hash?: string;
  /** What is done in the quest by then; nothing while the quest is shut. */
  needs?: "chapter1" | "paperSent";
  /** Not confirmed by the author yet. */
  draft?: boolean;
  /** A side quest, not a chapter. */
  side?: boolean;
  /** The plot names only the day, not the hour. */
  wholeDay?: boolean;
};

const at = (wall: string) => wallStringToUtcMs(wall, appConfig.timeZone);
const hash = (route: Route) => hrefFor(route).slice(1);

function appDates(): AuthorDate[] {
  const dates: AuthorDate[] = getBusiDays(realNow(), appConfig.timeZone)
    .filter((day) => !day.unlocked)
    .map((day) => ({
      id: `survey-${day.day}`,
      at: at(day.unlockAt),
      title: `Вопрос анкеты ${day.day}`,
      note: day.day === 20 ? "Последний. После ответа в событиях открывается сюрприз." : undefined,
      hash: hash({ name: "busiDays" }),
    }));

  for (const event of plannedEvents) {
    if (event.leadsFrom) {
      dates.push({
        id: `event-${event.title}`,
        at: at(event.leadsFrom),
        title: event.look === "mystery" ? "Открывается квест" : event.title,
        note: event.look === "mystery" ? "Баннер «Что-то особенное» и кнопка «Начать»." : undefined,
        hash: hash({ name: "home" }),
      });
    } else if (event.date) {
      dates.push({
        id: `event-${event.title}`,
        at: at(`${event.date}T00:00:00`),
        title: event.title,
        note: "Главный баннер в событиях.",
        hash: hash({ name: "events" }),
      });
    }
  }

  if (questPaper.opensAt) {
    const opens = at(questPaper.opensAt);
    dates.push({
      id: "paper",
      at: opens,
      title: `Глава 2: ${questPaper.title}`,
      note: "Приходит письмо из редакции.",
      hash: hash({ name: "quest" }),
      needs: "chapter1",
    });
    const morning = new Date(Date.parse(`${questPaper.opensAt.slice(0, 10)}T12:00:00Z`) + 86_400_000);
    const hour = String(questPaper.morningHour).padStart(2, "0");
    dates.push({
      id: "paper-back",
      at: at(`${morning.toISOString().slice(0, 10)}T${hour}:00:00`),
      title: "Приходит готовая газета",
      note: "Если отправить её в первый же вечер.",
      hash: hash({ name: "home" }),
      needs: "paperSent",
    });
  }
  return dates;
}

const story = (day: string, title: string, rest: Partial<AuthorDate> = {}): AuthorDate => ({
  id: `story-${day}`,
  at: at(`${day}T12:00:00`),
  title,
  wholeDay: true,
  ...rest,
});

export const storyDates = (): AuthorDate[] => [
  story("2026-12-31", "Случайный трамвай", { note: "Последний день для поездки.", side: true }),
  story("2027-01-04", "Глава 3: Кино", { draft: true }),
  story("2027-01-05", "Гоша, лицей № 14", { side: true }),
  story("2027-01-11", "Даник, лицей № 14", { side: true }),
  story("2027-01-15", "Кароль, лицей № 14", { side: true }),
  story("2027-01-17", "Глава 4: Кофейня", { draft: true }),
  story("2027-01-30", "Глава 5: Пластилин", { draft: true }),
  story("2027-02-12", "Глава 6: вопросы к ужину", { draft: true }),
  story("2027-02-14", "Глава 6: ужин 14 февраля"),
  story("2027-02-19", "Глава 7: Суд", { draft: true }),
];

/** Side quests of the plot that have no day of their own. */
export const undatedSideQuests = [
  { title: "Секретный ингредиент", note: "Из объявления Ядвиги в газете." },
  { title: "Его любимый фильм", note: "Киновечер и сцена после титров." },
];

/** Everything after the real today, nearest first. */
export const authorDates = (): AuthorDate[] =>
  [...appDates(), ...storyDates()]
    .filter((date) => date.at > realNow())
    .sort((a, b) => a.at - b.at);
