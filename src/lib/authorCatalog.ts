import { appConfig } from "../config/app";
import { gnomeFriends } from "../config/questGnomes";
import { pupils } from "../config/questPupils";
import { questTram } from "../config/questTram";
import { writeLuck } from "../storage/questLuck";
import { authorAnimations, type AuthorAnimation } from "./authorAnimations";
import { authorDates, kindOf, sideTimes, type DateKind, type SideTime } from "./authorDates";
import { resetSchool } from "./chatSchool";
import { setMagpie } from "./questMagpie";
import { bureauLessons } from "../config/questBureauSchool";
import { resetHQSchool } from "./hqSchool";
import { author as hq } from "./questHQ";
import { almost } from "./questLanterns";
import {
  bureauDays,
  openBureauSchool,
  bureauSteps,
  filmStep,
  filmSteps,
  gnomeStages,
  jumpTo,
  moments,
  pupilStage,
  pupilStages,
  refreshScreen,
  saveMoment,
  setBureau,
  setFilm,
  setGnomes,
  setPupil,
  setTalk,
  setTram,
  setYadviga,
  talkStep,
  talkSteps,
  tramStage,
  tramStages,
  travelBureau,
  travelTo,
  yadvigaStage,
  yadvigaStages,
} from "./questMoments";
import { townTomorrow } from "./questTown";

/**
 * Для меню автора: всё, что в нём можно запустить, одним списком. По нему работают поиск
 * и «Недавнее», а страницы меню запускают действия по id. Новая глава, анимация, дата или
 * шаг Бюро попадает сюда сама; новый доп. квест — строка в sideQuests, кнопка штаба — в hqTools.
 */
export type Action = {
  id: string;
  title: string;
  /** Under the title: which chapter, quest or day it belongs to. */
  where: string;
  group: GroupId;
  tone: DateKind;
  /** More words to find it by. */
  words?: string;
  animation?: AuthorAnimation;
  run?: () => Promise<unknown>;
};

export const groups = [
  { id: "main", title: "Квест" },
  { id: "side", title: "Доп. квесты" },
  { id: "gnomes", title: "Гномы" },
  { id: "hq", title: "Штаб" },
  { id: "bureau", title: "Бюро Скуки" },
  { id: "films", title: "Анимации" },
  { id: "dates", title: "Даты" },
] as const;
export type GroupId = (typeof groups)[number]["id"];

export const dayText = (at: number) =>
  new Intl.DateTimeFormat("ru", { timeZone: appConfig.timeZone, day: "numeric", month: "long" }).format(at);

/* ---------- the side quests ---------- */

export type SideQuest = {
  id: string;
  title: string;
  time: SideTime;
  /** More words to find it by. */
  words: string;
  stages: { title: string }[];
  current: () => number | null;
  set: (stage: number) => Promise<unknown>;
  hint?: string;
};

/** In the order they open. The gnomes, the headquarters and the Bureau have pages of their own. */
export function sideQuests(): SideQuest[] {
  const times = sideTimes();
  return [
    {
      id: "tram",
      title: questTram.title,
      time: times.tram,
      words: "трамвай водитель билет рейс",
      stages: tramStages,
      current: tramStage,
      set: setTram,
      hint: "Глава 1 и газета засчитаются, если ещё не пройдены. Как рейс уходит, видно в «Датах»: 1 января.",
    },
    {
      id: "yadviga",
      title: "Секретный ингредиент",
      time: times.yadviga,
      words: "ядвига кухня печенье рецепт",
      stages: yadvigaStages,
      current: yadvigaStage,
      set: setYadviga,
    },
    {
      id: "film",
      title: "Его любимый фильм",
      time: times.film,
      words: "киновечер сценарист",
      stages: filmSteps,
      current: filmStep,
      set: setFilm,
      hint: "Глава 3 засчитается, если ещё не пройдена. Цифры на пустой странице можно прочитать после урока Гоши.",
    },
    {
      id: "talk",
      title: "Разговор с Орешком",
      time: times.talk,
      words: "театр теней отчёт",
      stages: talkSteps,
      current: talkStep,
      set: setTalk,
      hint: "Главы 3 и 4 засчитаются, если ещё не пройдены.",
    },
    ...pupils.map((pupil) => ({
      id: `pupil-${pupil.id}`,
      title: pupil.task.title,
      time: times.pupil(pupil),
      words: `${pupil.name} лицей ученик урок`,
      stages: pupilStages,
      current: () => pupilStage(pupil.id),
      set: (stage: number) => setPupil(pupil.id, stage),
      hint: `Код на карточке: ${pupil.code}. Глава 2 засчитается, если ещё не пройдена; лицей откроется раньше даты.`,
    })),
  ];
}

/* ---------- the headquarters ---------- */

const CHAT = "/quest/chat";
const resetLuck = () => writeLuck({ taken: false, drunkWith: "", usedOn: "" });

type Tool = { id: string; title: string; run: () => unknown; hash?: string };

export const hqTools: { title: string; tools: Tool[] }[] = [
  {
    title: "Деньги",
    tools: [
      { id: "money", title: "+500 звяков в кассу", run: hq.money },
      { id: "broke", title: "Обнулить кассу", run: hq.broke },
      { id: "bill", title: "Прислать счета", run: hq.bill },
      { id: "overdue", title: "Просрочить счета", run: hq.overdue },
      { id: "unpaid", title: "Зарплата не выдана 3 дня", run: hq.unpaid },
    ],
  },
  {
    title: "Работа",
    tools: [
      { id: "hearts", title: "Всем найденным гномам 3 сердечка", run: hq.hearts },
      { id: "boss", title: "Банкир найден", run: hq.findBoss },
      { id: "desks", title: "Открыть все столы", run: hq.desks },
      { id: "finish", title: "Закончить все расшифровки", run: hq.finish },
      { id: "archive", title: "Все улики с доски в архив", run: hq.archive },
      { id: "meetings", title: "Совещания заново", run: hq.meetings },
    ],
  },
  {
    title: "Время и сюжет",
    tools: [
      { id: "lanterns", title: "Фонари: серия 2, остался один", run: almost },
      { id: "town", title: "Дело горожан: наступило завтра", run: townTomorrow },
      { id: "chapter4", title: "Считать главу 4 пройденной", run: hq.chapter4 },
    ],
  },
  {
    title: "Чат: сорока с подсказкой",
    tools: [
      { id: "magpie-1", title: "2 дня без успеха: о чём", run: () => setMagpie(1), hash: CHAT },
      { id: "magpie-2", title: "3 дня: кто, сорока на его окне", run: () => setMagpie(2), hash: CHAT },
      { id: "magpie-3", title: "4 дня: как, сорока на вкладке", run: () => setMagpie(3), hash: CHAT },
      { id: "magpie-4", title: "5 дней: точный ответ", run: () => setMagpie(4), hash: CHAT },
      { id: "magpie-0", title: "Сорока улетела", run: () => setMagpie(0), hash: CHAT },
    ],
  },
  {
    title: "Показать заново",
    tools: [
      { id: "school", title: "Обучение штаба", run: resetHQSchool },
      { id: "chat-school", title: "Обучение чата", run: resetSchool, hash: CHAT },
      { id: "luck", title: "Зелье удачи", run: resetLuck, hash: CHAT },
    ],
  },
];

const runTool = async ({ run, hash = "/quest" }: Tool) => {
  await saveMoment("undo");
  run();
  window.location.hash = hash;
  refreshScreen();
};

/* ---------- everything together ---------- */

/** For the gnomes: all of them at once. */
export const ALL_GNOMES = "all";

export function authorCatalog(): Action[] {
  const crowd = [{ id: ALL_GNOMES, title: "Все гномы", district: "" }, ...gnomeFriends];
  return [
    ...moments.map(
      (moment, i): Action => ({
        id: `main:${moment.id}`,
        title: moment.title,
        where: moment.chapter,
        group: "main",
        tone: "main",
        run: () => jumpTo(i),
      }),
    ),
    ...sideQuests().flatMap((quest) =>
      quest.stages.map(
        ({ title }, i): Action => ({
          id: `side:${quest.id}:${i}`,
          title,
          where: quest.title,
          group: "side",
          tone: quest.time.until ? "limited" : "side",
          words: quest.words,
          run: () => quest.set(i),
        }),
      ),
    ),
    ...crowd.flatMap(({ id, title, district }) =>
      gnomeStages.map(
        (stage, i): Action => ({
          id: `gnome:${id}:${i}`,
          title: stage.title,
          where: title,
          group: "gnomes",
          tone: "side",
          words: `гном ${district}`,
          run: () => setGnomes(id === ALL_GNOMES ? gnomeFriends.map((gnome) => gnome.id) : [id], i),
        }),
      ),
    ),
    ...hqTools.flatMap(({ title: where, tools }) =>
      tools.map(
        (tool): Action => ({
          id: `hq:${tool.id}`,
          title: tool.title,
          where: `Штаб: ${where.toLowerCase()}`,
          group: "hq",
          tone: "side",
          run: () => runTool(tool),
        }),
      ),
    ),
    ...bureauSteps.map(
      ({ title }, i): Action => ({
        id: `bureau:${i}`,
        title,
        where: "Бюро Скуки",
        group: "bureau",
        tone: "side",
        run: () => setBureau(i),
      }),
    ),
    { id: "bureau-school", title: "Знакомство с Бюро с начала", where: "Бюро Скуки: обучение", group: "bureau", tone: "side", run: () => openBureauSchool() },
    ...bureauLessons.map(
      ({ id, title }): Action => ({
        id: `bureau-school:${id}`,
        title: `Урок «${title}»`,
        where: "Бюро Скуки: обучение",
        group: "bureau",
        tone: "side",
        words: "обучение пан Нед",
        run: () => openBureauSchool(id),
      }),
    ),
    ...bureauDays.map(
      ({ day, title }, i): Action => ({
        id: `bureau-day:${day}`,
        title,
        where: "Бюро Скуки по календарю",
        group: "bureau",
        tone: "side",
        run: () => travelBureau(i),
      }),
    ),
    ...authorAnimations.map(
      (animation): Action => ({
        id: `film:${animation.id}`,
        title: animation.title,
        where: animation.chapter,
        group: "films",
        tone: animation.side ? "side" : "main",
        words: `анимация ${animation.note ?? ""}`,
        animation,
      }),
    ),
    ...authorDates()
      .filter((date) => date.hash)
      .map(
        (date): Action => ({
          id: `date:${date.id}`,
          title: date.title,
          where: dayText(date.at),
          group: "dates",
          tone: kindOf(date),
          run: () => travelTo(date),
        }),
      ),
  ];
}

const plain = (text: string) => text.toLowerCase().replaceAll("ё", "е");

/** Without the last letter: «ядвига» finds «Ядвиги» too. */
const stem = (word: string) => (word.length > 4 ? word.slice(0, -1) : word);

/** Every word of the query has to be somewhere; what has them in the title goes first. */
export function searchCatalog(actions: Action[], query: string): Action[] {
  const words = plain(query).split(/\s+/).filter(Boolean).map(stem);
  if (!words.length) return [];
  const has = (text: string) => words.every((word) => plain(text).includes(word));
  const found = actions.filter(({ title, where, words: more = "" }) => has(`${title} ${where} ${more}`));
  return [...found.filter(({ title }) => has(title)), ...found.filter(({ title }) => !has(title))];
}

/* ---------- what was run lately ---------- */

const RECENT_KEY = "kotik.author.recent";
const RECENT_MAX = 5;

export function readRecent(): string[] {
  try {
    const ids: unknown = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function addRecent(id: string) {
  const ids = [id, ...readRecent().filter((one) => one !== id)].slice(0, RECENT_MAX);
  window.localStorage.setItem(RECENT_KEY, JSON.stringify(ids));
}
