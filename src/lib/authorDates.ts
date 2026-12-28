import { afterTasteTwo, chapterTitle } from "../config/questChapters";
import { appConfig } from "../config/app";
import { plannedEvents } from "../config/events";
import { questCafe } from "../config/questCafe";
import { questCinema } from "../config/questCinema";
import { questPaper } from "../config/questPaper";
import { pupils, type Pupil } from "../config/questPupils";
import { departments } from "../config/questBureau";
import { questTalk } from "../config/questTalk";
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
  needs?: "chapter1" | "paperSent" | "chapter2" | "chapter3";
  /** Not confirmed by the author yet. */
  draft?: boolean;
  /** A side quest, not a chapter. */
  side?: boolean;
  /** Too late after it: red. */
  limited?: boolean;
  /** Not the quest: the survey and the other events. */
  outside?: boolean;
  /** The plot names only the day, not the hour. */
  wholeDay?: boolean;
};

export type DateKind = "main" | "side" | "limited" | "other";

export const kindOf = ({ limited, side, outside }: AuthorDate): DateKind =>
  limited ? "limited" : side ? "side" : outside ? "other" : "main";

const at = (wall: string) => wallStringToUtcMs(wall, appConfig.timeZone);
const hash = (route: Route) => hrefFor(route).slice(1);

/** The finished newspaper comes the morning after the first evening, if it is sent at once. */
function paperBack(opensAt: string): number {
  const morning = new Date(Date.parse(`${opensAt.slice(0, 10)}T12:00:00Z`) + 86_400_000);
  const hour = String(questPaper.morningHour).padStart(2, "0");
  return at(`${morning.toISOString().slice(0, 10)}T${hour}:00:00`);
}

function appDates(): AuthorDate[] {
  const dates: AuthorDate[] = getBusiDays(realNow(), appConfig.timeZone)
    .filter((day) => !day.unlocked)
    .map((day) => ({
      id: `survey-${day.day}`,
      at: at(day.unlockAt),
      title: `Вопрос анкеты ${day.day}`,
      note: day.day === 20 ? "Последний. После ответа в событиях открывается сюрприз." : undefined,
      hash: hash({ name: "busiDays" }),
      outside: true,
    }));

  for (const event of plannedEvents) {
    if (event.leadsFrom) {
      dates.push({
        id: `event-${event.title}`,
        at: at(event.leadsFrom),
        title: event.look === "mystery" ? "Открывается квест" : event.title,
        note: event.look === "mystery" ? "Баннер «Что-то особенное» и кнопка «Начать»." : undefined,
        hash: hash({ name: "home" }),
        outside: event.look !== "mystery",
      });
    } else if (event.date) {
      dates.push({
        id: `event-${event.title}`,
        at: at(`${event.date}T00:00:00`),
        title: event.title,
        note: "Главный баннер в событиях.",
        hash: hash({ name: "events" }),
        outside: true,
      });
    }
  }

  if (questPaper.opensAt) {
    dates.push({
      id: "paper",
      at: at(questPaper.opensAt),
      title: `${chapterTitle(2)} (${questPaper.title})`,
      note: "Приходит письмо из редакции.",
      hash: hash({ name: "quest" }),
      needs: "chapter1",
    });
    dates.push({
      id: "paper-back",
      at: paperBack(questPaper.opensAt),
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
  dates.push({
    id: "cafe",
    at: at(questCafe.opensAt),
    title: `${chapterTitle(4)} (${questCafe.title})`,
    note: "Новых следов нет. Засада в кофейне, вечером анимация.",
    hash: hash({ name: "questTasks" }),
    needs: "chapter3",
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
  const office = { hash: hash({ name: "questMap" }), needs: "chapter1" as const, side: true };
  for (const { id, boss, empty, day, title } of departments) {
    if (boss || empty) dates.push({ ...office, id: `bureau-${id}`, at: at(`${day}T00:00:00`), title: `${title}: кабинет открыт`, note: empty ? "Районы не нужны: кабинет не заперт. И каждую неделю в тот же день." : "Если свободны шесть районов. И каждую неделю в тот же день." });
  }
  const tram = { hash: hash({ name: "questTram" }), needs: "paperSent" as const, side: true, limited: true };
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
  story("2027-01-21", `«${afterTasteTwo}» и взлом «Эндокарп»`, { draft: true }),
  story("2027-01-30", `${chapterTitle(5)}: бунт гномов`),
  story("2027-02-03", `${chapterTitle(5)}: фальшивая газета`),
  story("2027-02-06", `${chapterTitle(5)}: военный совет, без телефона`, { draft: true }),
  story("2027-02-12", `${chapterTitle(6)}: вопросы к ужину`, { draft: true }),
  story("2027-02-14", `${chapterTitle(6)}: ужин 14 февраля`),
  story("2027-02-19", `${chapterTitle(7)} (Суд)`, { draft: true }),
];

/** When a side quest opens: a day, or only what must be done before it. */
export type SideTime = {
  /** Not earlier than this. */
  from?: number;
  /** Instead of the day, when there is none. */
  after?: string;
  /** Too late from this moment on. */
  until?: number;
  note: string;
};

/** Новый доп. квест — новая строка здесь и в sideQuests (authorCatalog.ts). */
export function sideTimes() {
  const ads: Partial<SideTime> = questPaper.opensAt
    ? { from: paperBack(questPaper.opensAt) }
    : { after: "после газеты" };
  const gnomes: SideTime = { after: "после главы 1", note: "Метки появляются на карте, когда пройдена глава 1." };
  const tram: SideTime = {
    ...ads,
    until: at(questTram.until),
    note: "Объявление в готовой газете: она приходит утром после отправки. Кто не сел в трамвай до полуночи 31 декабря, остался без билета.",
  };
  const yadviga: SideTime = {
    ...ads,
    note: "Объявление в готовой газете: она приходит утром после отправки. Срока нет.",
  };
  const film: SideTime = {
    from: at(questCinema.opensAt),
    note: "Открывается, когда салфетка из главы 3 висит на доске. Лучше до 17 января: в сцене спойлер названия главы 4.",
  };
  const talk: SideTime = {
    from: at(questCafe.opensAt),
    until: at(questTalk.until),
    note: "Открывается, когда пустая рамка из главы 4 висит на доске. После взлома «Эндокарп» гадать уже поздно.",
  };
  const bureau: SideTime = {
    after: "после Рынка",
    note: "Начинается по кнопке «Карта»: фильм и обучение. Срока нет. Двое гномов в день по два часа, один район в день сама. После шести районов из десяти кабинет, но только в его день недели. Пока готов отдел раннего сна.",
  };
  const pupil = ({ opensAt }: Pupil): SideTime => ({
    from: at(opensAt),
    note: "В этот день, если пройдена глава 2. Срока нет.",
  });
  return { gnomes, tram, yadviga, film, talk, bureau, pupil };
}

/** Everything after the real today, nearest first. */
export const authorDates = (): AuthorDate[] =>
  [...appDates(), ...storyDates()]
    .filter((date) => date.at > realNow())
    .sort((a, b) => a.at - b.at);
