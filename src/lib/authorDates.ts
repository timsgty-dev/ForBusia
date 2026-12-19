import { afterTasteTwo, chapterTitle } from "../config/questChapters";
import { appConfig } from "../config/app";
import { plannedEvents } from "../config/events";
import { questCinema } from "../config/questCinema";
import { questPaper } from "../config/questPaper";
import { pupils } from "../config/questPupils";
import { questTram } from "../config/questTram";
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
  needs?: "chapter1" | "paperSent" | "chapter2";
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
      title: `${chapterTitle(2)} (${questPaper.title})`,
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
  dates.push({
    id: "cinema",
    at: at(questCinema.opensAt),
    title: `${chapterTitle(3)} (${questCinema.title})`,
    note: "Афиша в задачах: сходить в кино и сфотографировать билеты.",
    hash: hash({ name: "questTasks" }),
    needs: "chapter2",
  });
  for (const pupil of pupils) {
    dates.push({
      id: `pupil-${pupil.id}`,
      at: at(pupil.opensAt),
      title: `${pupil.name}, лицей № 14`,
      note: "В задачах и на карте появляется лицей. Код с карточки вводится в поиск в чатах.",
      hash: hash({ name: "questTasks" }),
      needs: "chapter2",
      side: true,
    });
  }
  const tram = { hash: hash({ name: "questTram" }), needs: "paperSent" as const, side: true };
  dates.push(
    {
      ...tram,
      id: "tram-last",
      at: at(questTram.until) - 12 * 3_600_000,
      title: questTram.title,
      note: "Последний день, чтобы сесть в трамвай.",
    },
    {
      ...tram,
      id: "tram-gone",
      at: at(questTram.until),
      title: "Рейс ушёл",
      note: "Кто не успел, остался без билета.",
      hash: hash({ name: "questTram" }),
    },
  );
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
  story("2027-01-17", `${chapterTitle(4)} (Кофейня)`, { draft: true }),
  story("2027-01-21", `«${afterTasteTwo}» и взлом «Эндокарп»`, { draft: true }),
  story("2027-01-30", `${chapterTitle(5)} (Пластилин)`, { draft: true }),
  story("2027-02-12", `${chapterTitle(6)}: вопросы к ужину`, { draft: true }),
  story("2027-02-14", `${chapterTitle(6)}: ужин 14 февраля`),
  story("2027-02-19", `${chapterTitle(7)} (Суд)`, { draft: true }),
];

/** Side quests of the plot that have no day of their own. */
export const undatedSideQuests = [
  { title: "Его любимый фильм", note: "Открывается, когда салфетка на доске. Лучше до 17 января: в сцене спойлер названия главы 4." },
];

/** Everything after the real today, nearest first. */
export const authorDates = (): AuthorDate[] =>
  [...appDates(), ...storyDates()]
    .filter((date) => date.at > realNow())
    .sort((a, b) => a.at - b.at);
