import { appConfig } from "../config/app";
import { wallStringToUtcMs } from "../time/warsaw";
import { chapterTitle } from "../config/questChapters";
import { questCase } from "../config/questCase";
import { clockShift, markAuthorJump, realNow, setClockShift } from "./authorClock";
import type { AuthorDate } from "./authorDates";
import { gnomeContacts, gnomeFriends } from "../config/questGnomes";
import { interrogation, marketPlaces, type MarketPlaceId } from "../config/questMarket";
import { rubrics, sampleHeadline, sampleTexts } from "../config/questPaper";
import { readQuestDone, writeQuestDone } from "../storage/quest";
import { readCase, writeCase } from "../storage/questCase";
import { clearChat, readChat, writeChat } from "../storage/questChat";
import { readGnome, resetGnome, writeGnome, type GnomeProgress } from "../storage/questGnomes";
import { readMarket, writeMarket, type MarketState } from "../storage/questMarket";
import { readPaper, writePaper, type PaperState } from "../storage/questPaper";
import { readTram, resetTram, type TramState } from "../storage/questTram";
import { driver, DRIVER_ID, questTram, tramFinds } from "../config/questTram";
import { bakingSteps, traces, yadviga, YADVIGA_ID } from "../config/questYadviga";
import { readYadviga, resetYadviga, type YadvigaState } from "../storage/questYadviga";
import { greetFrom, type AdTalk } from "./adTalk";
import { drawLine, greet, isTramMissed } from "./questTram";
import { departments, questBureau } from "../config/questBureau";
import { readBureau, resetBureau, writeBureau, type BureauState } from "../storage/questBureau";
import { gnomeTraits } from "../config/questRaids";
import { markWelcomeSeen, resetWelcome } from "./bureauWelcome";
import { clearTrip } from "../storage/bureauTrip";
import { departmentStage, isMarketFree, freeOf } from "./questBureau";
import { readHQ, writeHQ } from "../storage/questHQ";
import { clueReadings, versions } from "../config/questTalk";
import { readTalk, resetTalk, writeTalk, type TalkState } from "../storage/questTalk";
import { talkStage, type TalkStage } from "./questTalk";
import { predictions } from "../config/questFilm";
import { readFilm, resetFilm, type FilmState } from "../storage/questFilm";
import { filmStage, type FilmStage } from "./questFilm";
import { isBaked } from "./questYadviga";
import { isMarketDone } from "./questMarket";
import { isMysteryOpen } from "./upcomingEvents";
import { isPaperOpen, isPaperReady, isRubricReady, keepPaperDate, openPaperEarly } from "./questPaper";
import { isCinemaOpen, keepCinemaDate, openCinemaEarly } from "./questCinema";
import { readCinema, writeCinema } from "../storage/questCinema";
import { cafeEvents } from "../config/questCafe";
import { readCafe, writeCafe } from "../storage/questCafe";
import { isCafeOpen, keepCafeDate, openCafeEarly } from "./questCafe";
import { coupOrders, coupProof } from "../config/questCoup";
import { isCoupOpen, keepCoupDate, openCoupEarly } from "./questCoup";
import { readCoup, writeCoup, type CoupState } from "../storage/questCoup";
import { siege, siegeRules } from "../config/questSiege";
import { isSiegeOpen, keepSiegeDate, openSiegeEarly } from "./questSiege";
import { readSiege, writeSiege, siegeStages, type SiegeStage } from "../storage/questSiege";
import { pupils, type Pupil } from "../config/questPupils";
import { readPupil, resetPupil, type PupilState } from "../storage/questPupils";
import { introMessages, keepPupilDates, openPupilsEarly } from "./questPupils";

/**
 * Для меню автора: моменты квеста, в которые можно попасть сразу, и сохранения.
 * moments — только основной квест. Новая глава — новая строка в конце: до неё всё
 * считается пройденным. Гномы (gnomeStages) отдельно: после главы 1 переходы по
 * основному квесту их не трогают, а этапы гномов не трогают основной квест.
 * Главы 2, 3 и 4 отсюда открываются и раньше своей даты. У главы 1 дата opensAt действует и тут.
 */
const PREFIX = "kotik.quest.";
/** A setting of the player, not progress. */
const KEPT = "kotik.quest.music.off.v1";
/** Gnomes found, their trust and the chats. */
const SIDE_KEYS = ["kotik.quest.done.v1", "kotik.quest.gnomes.v1", "kotik.quest.chat.v1", "kotik.quest.tram.v1", "kotik.quest.yadviga.v1", "kotik.quest.pupils.v1", "kotik.quest.film.v1", "kotik.quest.talk.v1", "kotik.quest.hq.v1", "kotik.quest.dialog.v1", "kotik.quest.magpie.v1", "kotik.quest.lands.v1", "kotik.quest.bureau.v1", "kotik.quest.bureau-welcome.v1"];

export type Moment = {
  id: string;
  /** The heading in the menu: moments of one chapter go together. */
  chapter: string;
  title: string;
  hash: string;
  /** Adds what is done by this moment to everything done before it. */
  apply: (photo: PhotoFor) => unknown;
  /** This moment has been reached. */
  reached: () => boolean;
};

/** Her own photo when there is one, otherwise a drawn stand-in. */
type PhotoFor = (key: string, label: string) => string;

const change = (part: Partial<MarketState>) => writeMarket({ ...readMarket(), ...part });

const shootPlaces = (photo: PhotoFor, ids: MarketPlaceId[]) => {
  const photos = { ...readMarket().photos };
  for (const place of marketPlaces) {
    if (ids.includes(place.id)) photos[place.id] = photo(place.id, place.title);
  }
  change({ photos });
};

const changePaper = (part: Partial<PaperState>) => writePaper({ ...readPaper(), ...part });

/** After this moment the gnomes can be met, and the jumps leave them as they are. */
const CHAPTER_1_DONE = "market-done";

/** Chapter 5: the coup. Every moment adds its step to the ones before it. */
function coupMoment(id: string, title: string, hash: string, progress: () => Partial<CoupState>, reached: () => boolean): Moment {
  return {
    id: id ? `coup-${id}` : "coup",
    chapter: chapterTitle(5),
    title,
    hash,
    apply: () => {
      openCoupEarly();
      // the chapter begins where the siege is over
      writeSiege({ stage: "done", woke: true, ended: true });
      writeCoup(progress());
      // she toured the headquarters long ago: the tour must not lie over the hidden mark
      writeHQ({ ...readHQ(), toured: true });
    },
    reached,
  };
}

/** Chapter 4, part 2: a stage of the siege; the earlier ones have left their windows. */
/** A jump into the hack is a new run of it: the ticket is not decoded yet and the bet is still sealed. */
function readyForEnd() {
  const hq = readHQ();
  delete hq.reports.endocarp;
  hq.jobs = hq.jobs.filter((job) => job.clue !== "endocarp");
  hq.kept = hq.kept?.filter((id) => id !== "endocarp");
  writeHQ(hq);
  // her own bet stays; without one the end of the chapter would have no envelope to show
  const talk = readTalk();
  if (!talk.sealed || !talk.bet) {
    for (const step of talkSteps) resetTalk({ ...readTalk(), ...step.progress() });
  }
  writeTalk({ opened: false });
}

function siegeMoment(stage: SiegeStage, title: string): Moment {
  return {
    id: `siege-${stage}`,
    chapter: chapterTitle(4),
    title,
    hash: siegeStages.indexOf(stage) >= siegeStages.indexOf("door") ? "/quest/pechat" : "/quest",
    apply: () => {
      openSiegeEarly();
      // the stages after the night need its windows
      const windows = siegeStages.indexOf(stage) > siegeStages.indexOf("night") ? siege.guard.memories.slice(0, siegeRules.windowsNeeded).map((m) => ({ id: m.id, words: m.title })) : [];
      readyForEnd();
      writeSiege({ stage, filmSeen: true, windows, startedAt: Date.now(), reply: siegeStages.indexOf(stage) > siegeStages.indexOf("call") ? 0 : undefined });
    },
    reached: () => isSiegeOpen() && siegeStages.indexOf(readSiege().stage) >= siegeStages.indexOf(stage),
  };
}

export const moments: Moment[] = [
  {
    id: "prologue",
    chapter: chapterTitle(0),
    title: "Начало",
    hash: "/quest/intro",
    apply: () => {
      writeCase({ opened: true, step: "board", photos: {} });
    },
    reached: () => true,
  },
  {
    id: "tutorial",
    chapter: chapterTitle(0),
    title: "Обучение с Орешком",
    hash: "/quest",
    apply: () => {},
    reached: () => readCase().step !== "board",
  },
  {
    id: "rynek",
    chapter: chapterTitle(1),
    title: "Начало",
    hash: "/quest/rynek",
    apply: (photo) => {
      const photos = Object.fromEntries(
        questCase.shots.map((shot) => [shot.id, photo(shot.id, shot.title)]),
      );
      writeCase({ opened: true, step: "done", photos });
    },
    reached: () => readCase().step === "done",
  },
  {
    id: "interrogation",
    chapter: chapterTitle(1),
    title: "Допрос гнома",
    hash: "/quest/rynek",
    apply: (photo) => shootPlaces(photo, ["gnome"]),
    reached: () => Boolean(readMarket().photos.gnome),
  },
  {
    id: "decoding",
    chapter: chapterTitle(1),
    title: "Расшифровка снимков",
    hash: "/quest/rynek",
    apply: (photo) => {
      shootPlaces(photo, marketPlaces.map((place) => place.id));
      change({
        scene: "roof",
        asked: interrogation.talk
          .filter((line) => line.scene !== "bridge")
          .slice(0, interrogation.askBeforeEnd)
          .map((line) => line.id),
        told: true,
      });
    },
    reached: () => {
      const market = readMarket();
      return market.told && marketPlaces.every((place) => market.photos[place.id]);
    },
  },
  {
    id: CHAPTER_1_DONE,
    chapter: chapterTitle(1),
    title: "Глава пройдена, гномы на карте",
    hash: "/quest",
    apply: () => {
      change({ compared: true, decoded: true });
    },
    reached: () => isMarketDone(readMarket()),
  },
  {
    id: "paper",
    chapter: chapterTitle(2),
    title: "Письмо из редакции",
    hash: "/quest/paper",
    apply: openPaperEarly,
    reached: isPaperOpen,
  },
  {
    id: "paper-ready",
    chapter: chapterTitle(2),
    title: "Газета собрана",
    hash: "/quest/paper",
    apply: (photo) =>
      changePaper({
        started: true,
        items: Object.fromEntries(
          rubrics.map((rubric) => [
            rubric.id,
            {
              text: sampleTexts[rubric.id] ?? "Пробный текст.",
              headline: rubric.headline ? sampleHeadline : undefined,
              photo: rubric.photo ? photo(`paper-${rubric.id}`, rubric.title) : undefined,
            },
          ]),
        ),
      }),
    reached: () => isPaperReady(readPaper()),
  },
  {
    id: "paper-back",
    chapter: chapterTitle(2),
    title: "Газета с правками",
    hash: "/quest/paper",
    apply: () => changePaper({ sent: true, filmSeen: true, received: true }),
    reached: () => readPaper().received,
  },
  {
    id: "paper-done",
    chapter: chapterTitle(2),
    title: "Глава пройдена",
    hash: "/quest",
    apply: () => changePaper({ pinned: true }),
    reached: () => readPaper().pinned,
  },
  {
    id: "cinema",
    chapter: chapterTitle(3),
    title: "Афиша, выбор мест",
    hash: "/quest/kino",
    apply: openCinemaEarly,
    reached: isCinemaOpen,
  },
  {
    id: "cinema-seats",
    chapter: chapterTitle(3),
    title: "Места и попкорн выбраны",
    hash: "/quest/kino",
    apply: () => writeCinema({ seats: readCinema().seats ?? { row: 5, a: 6, b: 7 }, snack: readCinema().snack ?? "hugs" }),
    reached: () => Boolean(readCinema().snack),
  },
  {
    id: "cinema-tickets",
    chapter: chapterTitle(3),
    title: "Билеты сфотографированы",
    hash: "/quest/kino",
    apply: (photo) => writeCinema({ tickets: photo("cinema-tickets", "Билеты в кино"), shotAt: Date.now() }),
    reached: () => Boolean(readCinema().tickets),
  },
  {
    id: "cinema-review",
    chapter: chapterTitle(3),
    title: "Рецензия сдана",
    hash: "/quest/kino",
    apply: () => {
      const cinema = readCinema();
      writeCinema({
        stars: cinema.stars ?? 4,
        verdicts: cinema.verdicts ?? ["Хочу продолжение", "Тим уснул"],
        best: cinema.best ?? "Пробная лучшая сцена",
        reviewed: true,
      });
    },
    reached: () => Boolean(readCinema().reviewed),
  },
  {
    id: "cinema-film",
    chapter: chapterTitle(3),
    title: "Сцена после титров",
    hash: "/quest/kino",
    apply: () => writeCinema({ filmSeen: true }),
    reached: () => readCinema().filmSeen,
  },
  {
    id: "cinema-study",
    chapter: chapterTitle(3),
    title: "Салфетка рассмотрена",
    hash: "/quest/kino",
    apply: () => writeCinema({ cupMoved: true, found: ["ring", "name", "ink", "stars"], studied: true }),
    reached: () => Boolean(readCinema().studied),
  },
  {
    id: "cinema-done",
    chapter: chapterTitle(3),
    title: "Глава пройдена",
    hash: "/quest",
    apply: () => writeCinema({ pinned: true }),
    reached: () => readCinema().pinned,
  },
  {
    id: "cafe",
    chapter: chapterTitle(4),
    title: "Новых следов нет",
    hash: "/quest/kofe",
    apply: openCafeEarly,
    reached: isCafeOpen,
  },
  {
    id: "cafe-roles",
    chapter: chapterTitle(4),
    title: "Салфетка стёрта, засада",
    hash: "/quest/kofe",
    apply: () => writeCafe({ quietSeen: true, wiped: true }),
    reached: () => readCafe().wiped,
  },
  {
    id: "cafe-watch",
    chapter: chapterTitle(4),
    title: "Наблюдение",
    hash: "/quest/kofe",
    apply: (photo) =>
      writeCafe({
        startedAt: Date.now() - 5 * 60_000,
        roles: { her: "critic", tim: "agent" },
        rolesSeen: true,
        chair: photo("cafe-chair", "Третий стул"),
        nextAt: Date.now(),
      }),
    reached: () => Boolean(readCafe().chair),
  },
  {
    id: "cafe-silence",
    chapter: chapterTitle(4),
    title: "Минута тишины",
    hash: "/quest/kofe",
    apply: (photo) =>
      writeCafe({
        startedAt: Date.now() - 35 * 60_000,
        events: cafeEvents.length,
        score: { her: 6, tim: 5 },
        journal: ["hat", "cake", "tim"].map((id, i) => ({ id, at: Date.now() - (30 - i * 9) * 60_000 })),
        faces: photo("cafe-faces", "Фоторобот"),
      }),
    reached: () => readCafe().events >= cafeEvents.length,
  },
  {
    id: "cafe-home",
    chapter: chapterTitle(4),
    title: "Засада закрыта, анимация",
    hash: "/quest/kofe",
    apply: () => writeCafe({ endedAt: Date.now(), guesses: { her: "agent", tim: "poet" }, guessed: true, closed: true }),
    reached: () => readCafe().closed,
  },
  {
    id: "cafe-frame",
    chapter: chapterTitle(4),
    title: "Пустая рамка",
    hash: "/quest/kofe",
    apply: () => writeCafe({ filmSeen: true }),
    reached: () => readCafe().filmSeen,
  },
  {
    id: "cafe-done",
    chapter: chapterTitle(4),
    title: "Первая часть пройдена",
    hash: "/quest",
    apply: () => writeCafe({ pinned: true }),
    reached: () => readCafe().pinned,
  },
  {
    ...siegeMoment("launch", "Взлом: с самого начала, с фильма"),
    id: "siege-film",
    apply: (photo) => {
      siegeMoment("launch", "").apply(photo);
      writeSiege({ filmSeen: false });
    },
  },
  siegeMoment("launch", "Взлом: кот в чернилах (первые два дня)"),
  {
    ...siegeMoment("launch", "Взлом: кот, два дня прошли"),
    id: "siege-launch-late",
    apply: (photo) => {
      siegeMoment("launch", "").apply(photo);
      writeSiege({ startedAt: Date.now() - 3 * 86_400_000 });
    },
  },
  siegeMoment("seal", "Взлом: Орешек тонет"),
  siegeMoment("night", "Взлом: руки, щит и память"),
  {
    ...siegeMoment("night", "Взлом: пять окон, их отрывают, гномы"),
    id: "siege-night-tear",
    apply: (photo) => {
      siegeMoment("night", "").apply(photo);
      writeSiege({ windows: siege.guard.memories.slice(0, siegeRules.windowsNeeded).map((m) => ({ id: m.id, words: m.title })) });
    },
  },
  siegeMoment("inside", "Взлом: белый экран, уход внутрь, загрузка"),
  siegeMoment("haunted", "Взлом: мёртвый главный экран"),
  siegeMoment("doors", "Взлом: двери Даника"),
  siegeMoment("cipher", "Взлом: разговор с котом (шифр)"),
  siegeMoment("lock", "Взлом: замок Кароля"),
  siegeMoment("meet", "Взлом: встреча и пять окон"),
  {
    ...siegeMoment("done", "Взлом: штаб, Орешек в чернилах и новая улика"),
    id: "siege-wake",
    hash: "/quest/ideas",
    apply: (photo) => {
      siegeMoment("done", "").apply(photo);
      writeCafe({ pinned: true });
      writeSiege({ woke: false, ended: false });
    },
    reached: () => Boolean(readSiege().woke),
  },
  siegeMoment("gnomes", "Взлом: гномы с фонарями"),
  siegeMoment("call", "Взлом: звонок"),
  siegeMoment("together", "Взлом: два пальца"),
  siegeMoment("farewell", "Взлом: Орешек уходит"),
  siegeMoment("door", "Взлом: уголок пуст, 7 нажатий"),
  siegeMoment("note", "Взлом: шифр Гоши"),
  siegeMoment("password", "Взлом: пароль"),
  siegeMoment("home", "Взлом: Орешек вернулся"),
  coupMoment("", "1. Фильм «Бунт»", "/quest/perevorot", () => ({}), () => isCoupOpen()),
  coupMoment("candle", "2. Разговор с Папой", "/quest/perevorot", () => ({ riotSeen: true }), () => readCoup().riotSeen),
  ...coupOrders.flatMap((order, i) => {
    const before = coupOrders.slice(0, i).map((o) => o.id);
    const where = { chats: "Чат", hq: "Штаб", map: "Карта", gnomes: "Блокнот → Фракции → Гномы" }[order.place];
    const page = { chats: "/quest/chat", hq: "/quest/ideas", map: "/quest/map", gnomes: "/quest/tasks" }[order.place];
    return [
      coupMoment(
        `find-${order.id}`,
        `${i * 2 + 3}. Приказ ${i + 1}: найти знак (${where})`,
        page,
        () => ({ talk: "yes", ally: true, met: true, caught: before, found: before, caughtOn: undefined }),
        () => readCoup().met && readCoup().caught.length >= i,
      ),
      coupMoment(
        `play-${order.id}`,
        `${i * 2 + 4}. Приказ ${i + 1}: «${order.title}»`,
        "/quest/perevorot",
        () => ({ found: [...before, order.id] }),
        () => readCoup().found.includes(order.id),
      ),
    ];
  }),
  ...["1. оттиск под дверью", "2. красная ручка", "3. кривые буквы", "4. срок и совет"].map((title, step) =>
    coupMoment(
      `proof-${step}`,
      `${step + 11}. Газета ${title}`,
      "/quest/perevorot",
      () => ({
        talk: "yes", ally: true, met: true, caught: coupOrders.map((o) => o.id), caughtOn: undefined,
        proofStep: step, proofDone: false, struck: step > 1 ? coupProof.map((_, i) => i) : [],
      }),
      () => readCoup().caught.length === coupOrders.length && (readCoup().proofStep ?? 0) >= step,
    ),
  ),
  ...[
    { title: "15. Совет: ждём вечер", councilStep: -1 },
    { title: "16. Совет: карта на столе", councilStep: 0 },
    { title: "17. Совет: отложи телефон", councilStep: 1 },
    { title: "18. Совет: кто где стоял", councilStep: 2 },
    { title: "19. Листок от босса", councilStep: 2, placed: true },
    { title: "20. Кольцо: кнопка «Сейчас!»", councilStep: 2, placed: true, routeRead: true },
  ].map(({ title, councilStep, placed = false, routeRead = false }, i) =>
    coupMoment(
      `council-${i}`,
      title,
      "/quest/perevorot",
      () => ({
        talk: "yes", ally: true, met: true, caught: coupOrders.map((o) => o.id), caughtOn: undefined,
        struck: coupProof.map((_, n) => n), proofStep: 3, proofDone: true, councilDay: 6, councilStep, placed, routeRead,
        stand: placed ? ["friend-szczepin", "friend-nadodrze", "friend-grunwald", "friend-swidnickie", "friend-borek"] : undefined,
      }),
      () => readCoup().proofDone && (readCoup().councilStep ?? 0) >= councilStep && (!placed || readCoup().placed) && (!routeRead || readCoup().routeRead),
    ),
  ),
  coupMoment(
    "end",
    "21. Конец: пальто на вешалку",
    "/quest/perevorot",
    () => ({
      talk: "yes", ally: true, met: true, caught: coupOrders.map((o) => o.id), caughtOn: undefined,
      struck: coupProof.map((_, n) => n), proofStep: 3, proofDone: true, councilDay: 6, councilStep: 2, placed: true, routeRead: true, stormed: true, pinned: false,
    }),
    () => readCoup().stormed,
  ),
];

export const momentName = ({ chapter, title }: Moment) => `${chapter}: ${title}`;

/** The last moment reached without a gap. */
export function currentMoment(): number {
  const gap = moments.findIndex((moment) => !moment.reached());
  return (gap === -1 ? moments.length : gap) - 1;
}

/* ---------- the side quest: the gnomes ---------- */

export type GnomeStage = {
  title: string;
  hearts: number;
  /** Where to look at it: the map, or his chat. */
  opens: "map" | "chat";
  progress: (id: string, title: string, photo: PhotoFor) => Partial<GnomeProgress>;
};

/** In order: each adds to what the ones before it have done. */
export const gnomeStages: GnomeStage[] = [
  { title: "Не найден, метка на карте", hearts: 0, opens: "map", progress: () => ({}) },
  {
    title: "Сразу мини-игра",
    hearts: 0,
    opens: "map",
    progress: (id, title, photo) => ({ photo: photo(id, title), answered: true }),
  },
  { title: "Найден, открыт чат", hearts: 1, opens: "chat", progress: () => ({ hearts: 1, points: 0 }) },
  {
    title: "Ждёт поручения",
    hearts: 2,
    opens: "chat",
    progress: () => ({ warm: true, hearts: 1, points: 60 }),
  },
  {
    title: "Следующий день, пишет сам",
    hearts: 2,
    opens: "chat",
    progress: (id, _title, photo) => ({
      errand: photo(`${id}-errand`, "Поручение"),
      errandAt: Date.now() - 86_400_000,
      warm: true,
      hearts: 2,
      points: 30,
    }),
  },
  {
    title: "Друг, подарил вещь",
    hearts: 5,
    opens: "chat",
    progress: () => ({ checkIn: "read", friend: true, gift: true, hearts: 5, points: 0 }),
  },
];

/** How far she has got with this gnome: an index in gnomeStages. */
export function gnomeStage(id: string): number {
  const gnome = readGnome(id);
  if (!readQuestDone().includes(id)) return gnome.photo && gnome.answered ? 1 : 0;
  if (gnome.friend) return 5;
  if (gnome.errand) return 4;
  return gnome.warm ? 3 : 2;
}

/** Puts these gnomes at the stage; the other gnomes and the main quest stay. */
async function moveGnomes(ids: string[], index: number) {
  await saveMoment("undo");
  openQuestDay();
  const photo = photoSource();
  if (!isMarketDone(readMarket())) finishChapter1(photo);
  const done = readQuestDone().filter((id) => !ids.includes(id));
  for (const { id, title } of gnomeFriends.filter((gnome) => ids.includes(gnome.id))) {
    const progress: Partial<GnomeProgress> = {};
    gnomeStages
      .slice(0, index + 1)
      .forEach((stage) => Object.assign(progress, stage.progress(id, title, photo)));
    resetGnome(id, progress);
    // the old talk would not fit the new stage
    clearChat(id);
    if (index >= 2) done.push(id);
  }
  writeQuestDone(done);
  const chat = ids.length === 1 ? `/quest/chat/${ids[0]}` : "/quest/chat";
  reopen(gnomeStages[index].opens === "map" ? "/quest/map" : chat);
}

/* ---------- the side quest: the tram ---------- */

export type TramStage = {
  title: string;
  hash: string;
  /** Adds to what the stages before it have done. */
  progress: (photo: PhotoFor) => Partial<TramState>;
};

const tramHash = "/quest/tram";
const driverHash = `/quest/chat/${DRIVER_ID}`;

export const tramStages: TramStage[] = [
  { title: "Автомат, билета ещё нет", hash: tramHash, progress: () => ({}) },
  {
    title: "Билет есть, ждём трамвай",
    hash: tramHash,
    progress: () => ({ ...drawLine(), agreed: true }),
  },
  {
    title: "Едем",
    hash: tramHash,
    progress: (photo) => ({ tram: photo("tram-start", "Трамвай"), boardedAt: Date.now() }),
  },
  {
    title: "Вышли, осталось одно фото",
    hash: tramHash,
    progress: () => ({
      out: true,
      finds: tramFinds.slice(0, questTram.needed).map(({ id }) => id),
    }),
  },
  {
    title: "Приехали, пишет водитель",
    hash: driverHash,
    progress: (photo) => ({ place: photo("tram-end", "Приехали"), endedAt: Date.now() }),
  },
  { title: "Водитель отдал билет", hash: driverHash, progress: () => ({ read: true, given: true }) },
  { title: "Билет висит на доске", hash: "/quest", progress: () => ({ pinned: true }) },
];

/** How far she has got: an index in tramStages, or null when the tram has gone. */
export function tramStage(): number | null {
  const tram = readTram();
  if (isTramMissed(tram)) return null;
  if (tram.pinned) return 6;
  if (tram.given) return 5;
  if (tram.endedAt) return 4;
  if (tram.out) return 3;
  if (tram.boardedAt) return 2;
  return tram.agreed ? 1 : 0;
}

/** Without the finished newspaper there are no ads. */
function openAds(photo: PhotoFor) {
  openQuestDay();
  if (!isMarketDone(readMarket())) finishChapter1(photo);
  openPaperEarly();
  const paper = readPaper();
  if (!paper.received || !paper.filmSeen) {
    changePaper({ started: true, items: filledItems(paper, photo), sent: true, filmSeen: true, received: true });
  }
}

/** The chat must remember the talk that the clue was given for. */
function seedTalk(id: string, { talk }: AdTalk, start: number) {
  writeChat(id, [
    ...readChat(id),
    ...talk.flatMap(({ ask, reply }, i) => {
      const at = start + 1000 + i * 10;
      return [
        { id: `m-${at}`, from: "me" as const, text: ask, at, seen: true },
        ...reply.map((text, k) => ({
          id: `t-${at + k + 1}`,
          from: "them" as const,
          text,
          at: at + k + 1,
        })),
      ];
    }),
  ]);
}

async function moveTram(index: number) {
  await saveMoment("undo");
  const photo = photoSource();
  openAds(photo);
  const tram: Partial<TramState> = {};
  for (const stage of tramStages.slice(0, index + 1)) Object.assign(tram, stage.progress(photo));
  resetTram(tram);
  clearChat(DRIVER_ID);
  if (tram.endedAt) greet(tram.endedAt);
  if (tram.given) seedTalk(DRIVER_ID, driver, tram.endedAt!);
  reopen(tramStages[index].hash);
}

/* ---------- the side quest: Yadviga ---------- */

export type YadvigaStage = {
  title: string;
  hash: string;
  /** Adds to what the stages before it have done. */
  progress: (photo: PhotoFor) => Partial<YadvigaState>;
};

const kitchenHash = "/quest/yadviga";
const yadvigaChat = `/quest/chat/${YADVIGA_ID}`;

export const yadvigaStages: YadvigaStage[] = [
  { title: "Тёмная кухня", hash: kitchenHash, progress: () => ({}) },
  {
    title: "Рецепт, выбор замены",
    hash: kitchenHash,
    progress: () => ({ found: traces.map(({ id }) => id), looked: true }),
  },
  { title: "Печём, первый шаг", hash: kitchenHash, progress: () => ({ swap: "chocolate", baking: true }) },
  { title: "Испекли, нужно фото", hash: kitchenHash, progress: () => ({ step: bakingSteps.length }) },
  {
    title: "Оценка Ядвиги",
    hash: kitchenHash,
    progress: (photo) => ({ photo: photo("cookies", "Печенье"), bakedAt: Date.now() }),
  },
  { title: "Ядвига отдала записку", hash: yadvigaChat, progress: () => ({ read: true, given: true }) },
  { title: "Записка висит на доске", hash: "/quest", progress: () => ({ pinned: true }) },
];

/** How far she has got: an index in yadvigaStages. */
export function yadvigaStage(): number {
  const state = readYadviga();
  if (state.pinned) return 6;
  if (state.given) return 5;
  if (state.bakedAt) return 4;
  if (isBaked(state)) return 3;
  if (state.baking) return 2;
  return state.looked ? 1 : 0;
}

async function moveYadviga(index: number) {
  await saveMoment("undo");
  const photo = photoSource();
  openAds(photo);
  const state: Partial<YadvigaState> = {};
  for (const stage of yadvigaStages.slice(0, index + 1)) Object.assign(state, stage.progress(photo));
  resetYadviga(state);
  clearChat(YADVIGA_ID);
  if (state.bakedAt) greetFrom(YADVIGA_ID, yadviga.hello, state.bakedAt);
  if (state.given) seedTalk(YADVIGA_ID, yadviga, state.bakedAt!);
  reopen(yadvigaStages[index].hash);
}

/* ---------- the side quest: his favourite film ---------- */

export type FilmStep = {
  title: string;
  stage: FilmStage | "pinned";
  /** Adds to what the steps before it have done. */
  progress: (photo: PhotoFor) => Partial<FilmState>;
};

const HOUR = 3_600_000;

export const filmSteps: FilmStep[] = [
  { title: "Приглашение на киновечер", stage: "invite", progress: () => ({}) },
  { title: "Условия редактора", stage: "rules", progress: () => ({ invited: true }) },
  { title: "Прогнозы под сургучом", stage: "sealed", progress: () => ({ ready: true }) },
  { title: "Сеанс идёт, тёмный экран", stage: "show", progress: () => ({ startedAt: Date.now() - 2 * HOUR }) },
  { title: "Досмотрели, вскрываем прогнозы", stage: "open", progress: () => ({ endedAt: Date.now() }) },
  {
    title: "Прогнозы сбылись, нужен кадр",
    stage: "photo",
    progress: () => ({ marks: Object.fromEntries(predictions.map(({ id }) => [id, true])), judged: true }),
  },
  { title: "Перед сценой «Сценарист»", stage: "after", progress: (photo) => ({ photo: photo("film-evening", "Киновечер") }) },
  { title: "Сценарий в руках", stage: "script", progress: () => ({ sceneSeen: true }) },
  { title: "Сценарий висит на доске", stage: "pinned", progress: () => ({ rubbed: true, pinned: true }) },
];

/** How far she has got: an index in filmSteps. */
export function filmStep(): number {
  const film = readFilm();
  const stage = film.pinned ? "pinned" : filmStage(film);
  return filmSteps.findIndex((step) => step.stage === stage);
}

async function moveFilm(index: number) {
  await saveMoment("undo");
  const photo = photoSource();
  openAds(photo);
  if (!readPaper().pinned) changePaper({ pinned: true });
  // the film comes after chapter 3
  moments.filter(({ chapter }) => chapter === chapterTitle(3)).forEach((moment) => moment.apply(photo));
  const film: Partial<FilmState> = {};
  for (const step of filmSteps.slice(0, index + 1)) Object.assign(film, step.progress(photo));
  resetFilm(film);
  reopen(filmSteps[index].stage === "pinned" ? "/quest" : "/quest/film");
}

/* ---------- the side quest: the talk with Орешек ---------- */

export type TalkStep = {
  title: string;
  stage: TalkStage | "closed";
  /** Adds to what the steps before it have done. */
  progress: () => Partial<TalkState>;
};

export const talkSteps: TalkStep[] = [
  { title: "Орешек не спит", stage: "hello", progress: () => ({}) },
  { title: "Улики на столе", stage: "table", progress: () => ({ begun: true }) },
  {
    title: "Театр теней, четыре версии",
    stage: "theatre",
    progress: () => ({ readings: Object.fromEntries(Object.keys(clueReadings).map((id) => [id, 0])), laid: true }),
  },
  { title: "Пари", stage: "bet", progress: () => ({ seen: versions.map(({ id }) => id), shown: true }) },
  { title: "Отчёт, гаснет лампа", stage: "report", progress: () => ({ bet: "busy", sealed: true }) },
  { title: "Отчёт лежит в деле", stage: "closed", progress: () => ({ closed: true }) },
];

/** How far she has got: an index in talkSteps. */
export function talkStep(): number {
  const talk = readTalk();
  const stage = talk.closed ? "closed" : talkStage(talk);
  return talkSteps.findIndex((step) => step.stage === stage);
}

async function moveTalk(index: number) {
  await saveMoment("undo");
  const photo = photoSource();
  openAds(photo);
  if (!readPaper().pinned) changePaper({ pinned: true });
  // the talk comes after the stakeout; what is done already stays
  if (!readCafe().pinned) {
    const before = [chapterTitle(3), chapterTitle(4)];
    moments.filter(({ chapter }) => before.includes(chapter)).forEach((moment) => moment.apply(photo));
  }
  openCinemaEarly();
  openCafeEarly();
  const talk: Partial<TalkState> = {};
  for (const step of talkSteps.slice(0, index + 1)) Object.assign(talk, step.progress());
  resetTalk(talk);
  reopen(talkSteps[index].stage === "closed" ? "/quest/tasks" : "/quest/talk");
}

/* ---------- the side quest: the Bureau ---------- */

const [friday, monday, wednesday, thursday, tuesday] = departments;
const marketBan = questBureau.start.decree.id;
const fridayDistricts = (friday.districts ?? []).slice(0, friday.need);
const fridayBans = [...friday.decrees, friday.boss!.decree].map(({ id }) => id);
const sixFree = { lifted: [marketBan], won: fridayDistricts };
const allLifted = { ...sixFree, lifted: [marketBan, ...fridayBans] };
const fridayHash = "/quest/buro/friday";
/** The second department begins when the first is over and its game is played. */
const fridayDone = { ...allLifted, signed: [friday.id], ned: [friday.id] };
const mondayDistricts = (monday.districts ?? []).slice(0, monday.need);
const mondayBans = [...monday.decrees, monday.boss!.decree].map(({ id }) => id);
const mondayFree = { ...fridayDone, won: [...fridayDistricts, ...mondayDistricts] };
const mondayLifted = { ...mondayFree, lifted: [...fridayDone.lifted, ...mondayBans] };
const mondaySigned = { ...mondayLifted, signed: [friday.id, monday.id] };
const mondayHash = "/quest/buro/monday";
const mondayDone = { ...mondaySigned, ned: [friday.id, monday.id] };
const wednesdayDistricts = (wednesday.districts ?? []).slice(0, wednesday.need);
const wednesdayBans = [...wednesday.decrees, wednesday.boss!.decree].map(({ id }) => id);
const wednesdayFree = { ...mondayDone, won: [...mondayDone.won, ...wednesdayDistricts] };
const wednesdayLifted = { ...wednesdayFree, lifted: [...mondayDone.lifted, ...wednesdayBans] };
const wednesdaySigned = { ...wednesdayLifted, signed: [friday.id, monday.id, wednesday.id] };
const wednesdayHash = "/quest/buro/wednesday";
const wednesdayDone = { ...wednesdaySigned, ned: [friday.id, monday.id, wednesday.id] };
const thursdayDistricts = (thursday.districts ?? []).slice(0, thursday.need);
const thursdayBans = [...thursday.decrees, thursday.boss!.decree].map(({ id }) => id);
const thursdayFree = { ...wednesdayDone, won: [...wednesdayDone.won, ...thursdayDistricts] };
const thursdayLifted = { ...thursdayFree, lifted: [...wednesdayDone.lifted, ...thursdayBans] };
const thursdaySigned = { ...thursdayLifted, signed: [...wednesdayDone.signed, thursday.id] };
const thursdayHash = "/quest/buro/thursday";
const thursdayDone = { ...thursdaySigned, ned: [...wednesdayDone.ned, thursday.id] };
const tuesdaySigned = { ...thursdayDone, signed: [...thursdayDone.signed, tuesday.id], films: ["storm", "freedom"] };

export const bureauSteps: { title: string; hash: string; state: Partial<BureauState> }[] = [
  { title: "Всё закрыто, город серый", hash: "/quest/map", state: {} },
  { title: "Рынок свободен, вот районы отдела", hash: fridayHash, state: { lifted: [marketBan] } },
  {
    title: "Гном в Щепине, прошёл первый час",
    hash: "/quest/buro/friend-szczepin",
    state: { lifted: [marketBan], raids: [{ district: "friend-szczepin", gnome: "friend-tarnogaj", start: 55, events: [0, 1], picks: [], nextAt: 0 }] },
  },
  { title: "Пять районов свободны, нужен шестой", hash: fridayHash, state: { ...sixFree, won: fridayDistricts.slice(0, -1) } },
  { title: "Шесть районов свободны, кабинет открыт", hash: fridayHash, state: sixFree },
  { title: "Все запреты сняты, пора подписывать", hash: fridayHash, state: allLifted },
  { title: "Отдел закрыт, пан Нед ждёт с домино", hash: "/quest/buro/ned", state: { ...allLifted, signed: [friday.id] } },
  { title: "Партия сыграна", hash: "/quest/map", state: fridayDone },
  { title: "Понедельник: районы ещё серые", hash: mondayHash, state: fridayDone },
  { title: "Понедельник: шесть районов свободны, кабинет открыт", hash: mondayHash, state: mondayFree },
  { title: "Понедельник: запреты сняты, пора подписывать", hash: mondayHash, state: mondayLifted },
  { title: "Понедельник закрыт, пан Нед ждёт с домино", hash: "/quest/buro/ned", state: mondaySigned },
  { title: "Понедельник: партия сыграна", hash: "/quest/map", state: mondayDone },
  { title: "Среда: районы ещё серые", hash: wednesdayHash, state: mondayDone },
  { title: "Среда: шесть районов свободны, кабинет открыт", hash: wednesdayHash, state: wednesdayFree },
  { title: "Среда: запреты сняты, пора подписывать", hash: wednesdayHash, state: wednesdayLifted },
  { title: "Среда закрыта, пан Нед ждёт с домино", hash: "/quest/buro/ned", state: wednesdaySigned },
  { title: "Среда: партия сыграна", hash: "/quest/map", state: wednesdayDone },
  { title: "Четверг: районы ещё серые", hash: thursdayHash, state: wednesdayDone },
  { title: "Четверг: шесть районов свободны, кабинет открыт", hash: thursdayHash, state: thursdayFree },
  { title: "Четверг: запреты сняты, пора подписывать", hash: thursdayHash, state: thursdayLifted },
  { title: "Четверг закрыт, пан Нед ждёт с домино", hash: "/quest/buro/ned", state: thursdaySigned },
  { title: "Четверг: партия сыграна", hash: "/quest/map", state: thursdayDone },
  { title: "Вторник: кабинет не заперт", hash: "/quest/buro/tuesday", state: thursdayDone },
  { title: "Вторник закрыт, пан Нед ждёт с домино", hash: "/quest/buro/ned", state: tuesdaySigned },
  { title: "Вторник: партия сыграна", hash: "/quest/map", state: { ...tuesdaySigned, ned: [...thursdayDone.ned, tuesday.id] } },
];

/** How far she has got: an index in bureauSteps, -1 before the Bureau. */
export function bureauStep(): number {
  const state = readBureau();
  if (!state.started) return -1;
  if (!isMarketFree(state)) return 0;
  const stage = departmentStage(friday, state);
  if (stage === "gone") {
    if (!state.ned.includes(friday.id)) return 6;
    const next = departmentStage(monday, state);
    if (next === "gone") {
      if (!state.ned.includes(monday.id)) return 11;
      const third = departmentStage(wednesday, state);
      if (third === "gone") {
        if (!state.ned.includes(wednesday.id)) return 16;
        const fourth = departmentStage(thursday, state);
        if (fourth === "gone") {
          if (!state.ned.includes(thursday.id)) return 21;
          if (departmentStage(tuesday, state) !== "gone") return 23;
          return state.ned.includes(tuesday.id) ? 25 : 24;
        }
        if (fourth !== "work") return thursdayBans.every((id) => state.lifted.includes(id)) ? 20 : 19;
        return freeOf(thursday) ? 18 : 17;
      }
      if (third !== "work") return wednesdayBans.every((id) => state.lifted.includes(id)) ? 15 : 14;
      return freeOf(wednesday) ? 13 : 12;
    }
    if (next !== "work") return mondayBans.every((id) => state.lifted.includes(id)) ? 10 : 9;
    return freeOf(monday) ? 8 : 7;
  }
  if (stage !== "work") return fridayBans.every((id) => state.lifted.includes(id)) ? 5 : 4;
  if (state.won.length >= friday.need! - 1) return 3;
  return state.raids.some(({ won }) => won === undefined) ? 2 : 1;
}

async function moveBureau(index: number) {
  await saveMoment("undo");
  // another day has its own progress: the Bureau is shown in today
  if (clockShift()) await loadProgress("today");
  setClockShift(0);
  if (!isMarketDone(readMarket())) finishChapter1(photoSource());
  const { state, hash } = bureauSteps[index];
  markWelcomeSeen();
  // how the author has fixed the raids stays
  resetBureau({ early: true, started: true, rig: readBureau().rig, ...state });
  clearTrip();
  reopen(hash);
}

/** The author changes one thing: the Bureau has to be there. */
export async function prepareBureau(lifted = [marketBan]) {
  await saveMoment("undo");
  if (!isMarketDone(readMarket())) finishChapter1(photoSource());
  markWelcomeSeen();
  if (readBureau().started) {
    writeBureau({ early: true });
    return;
  }
  resetBureau({ early: true, started: true, lifted });
}

/** So many gnomes are found, with so many hearts; what was done with them stays. */
export function dressGnomes(count: number, hearts?: number) {
  const photo = photoSource();
  const ids = Object.keys(gnomeTraits);
  const found = readQuestDone();
  // those she has met go first
  const crew = [...ids].sort((a, b) => Number(found.includes(b)) - Number(found.includes(a))).slice(0, count);
  for (const id of crew) {
    const gnome = readGnome(id);
    const title = gnomeFriends.find((friend) => friend.id === id)!.title;
    writeGnome(id, { photo: gnome.photo ?? photo(id, title), answered: true, hearts: hearts ?? Math.max(1, gnome.hearts) });
  }
  writeQuestDone([...found.filter((id) => !ids.includes(id)), ...crew]);
}

/** The Bureau as on her phone on that day. */
export const bureauDays: { day: string; title: string; note: string; state: Partial<BureauState> }[] = [
  { day: "2027-01-01", title: "1 января: всё закрыто", note: "Первый день, с самого начала", state: {} },
  { day: "2027-01-07", title: "7 января: Пятницы ещё нет", note: "Шесть районов свободны, но сегодня четверг", state: { ...sixFree, started: true } },
  { day: "2027-01-08", title: "8 января: Пятница принимает", note: "Можно войти в кабинет, читать запреты и подписывать", state: { ...sixFree, started: true } },
  { day: "2027-01-09", title: "9 января: опоздала на день", note: "Ждать следующей пятницы", state: { ...sixFree, started: true } },
  { day: "2027-01-18", title: "18 января: Понедельник принимает", note: "Пятница закрыта, шесть новых районов свободны", state: { ...mondayFree, started: true } },
  { day: "2027-01-27", title: "27 января: Среда принимает", note: "Два отдела закрыты, шесть новых районов свободны", state: { ...wednesdayFree, started: true } },
  { day: "2027-02-04", title: "4 февраля: Четверг принимает", note: "Три отдела закрыты, шесть новых районов свободны", state: { ...thursdayFree, started: true } },
  { day: "2027-02-09", title: "9 февраля: Вторник не заперт", note: "Четыре отдела закрыты, в пятом никого", state: { ...thursdayDone, started: true } },
];

/* ---------- the side quests: the pupils of the lyceum ---------- */

export type PupilStage = {
  title: string;
  hash: (pupil: Pupil) => string;
  /** Adds to what the stages before it have done. */
  progress: (pupil: Pupil) => Partial<PupilState>;
};

const pupilChat = (pupil: Pupil) => `/quest/chat/${pupil.id}`;
/** A friendly talk: every question without an offence or a clue from the board. */
const friendlyTalk = (pupil: Pupil) => pupil.questions.filter((q) => !q.offends && !q.board);

export const pupilStages: PupilStage[] = [
  { title: "Лицей на карте, кода ещё нет", hash: () => "/quest/tasks", progress: () => ({}) },
  { title: "Код введён: он пишет в чат", hash: pupilChat, progress: () => ({ found: true }) },
  { title: "Урок", hash: (p) => `/quest/pupil/${p.id}`, progress: () => ({ step: 0 }) },
  { title: "Урок пройден: навык и вопросы", hash: pupilChat, progress: () => ({ played: true, metAt: Date.now() }) },
  {
    title: "Поговорили по-дружески",
    hash: pupilChat,
    progress: (p) => {
      const asked = friendlyTalk(p).map((q) => q.id);
      const hearts = Math.min(5, 1 + friendlyTalk(p).filter((q) => q.hearts === 1).length);
      return { asked, hearts };
    },
  },
];

/** How far she has got with him: an index in pupilStages. */
export function pupilStage(id: string): number {
  const state = readPupil(id);
  if (state.asked.length) return 4;
  if (state.played) return 3;
  if (state.step !== undefined) return 2;
  return state.found ? 1 : 0;
}

/** The chat must remember the talk before this stage. */
function seedPupilTalk(pupil: Pupil, asked: string[], start: number) {
  writeChat(pupil.id, [
    ...readChat(pupil.id),
    ...asked.flatMap((id, i) => {
      const q = pupil.questions.find((x) => x.id === id)!;
      const at = start + 1000 + i * 10;
      return [
        { id: `m-${at}`, from: "me" as const, text: q.ask, at, seen: true },
        ...q.reply.map((text, k) => ({ id: `t-${at + k + 1}`, from: "them" as const, text, at: at + k + 1 })),
      ];
    }),
  ]);
}

async function movePupil(id: string, index: number) {
  await saveMoment("undo");
  const photo = photoSource();
  openAds(photo);
  if (!readPaper().pinned) changePaper({ pinned: true });
  openPupilsEarly();
  const pupil = pupils.find((p) => p.id === id)!;
  const state: Partial<PupilState> = {};
  for (const stage of pupilStages.slice(0, index + 1)) Object.assign(state, stage.progress(pupil));
  resetPupil(id, state);
  clearChat(id);
  if (state.step !== undefined) {
    const at = (state.metAt ?? Date.now()) - 60_000;
    const yes = { id: "m-start", from: "me" as const, text: pupil.game.start, at: at + 10, seen: true };
    writeChat(id, [...introMessages(pupil, at), yes]);
  }
  if (state.played) {
    const at = state.metAt!;
    const hello = pupil.hello.map((text, i) => ({ id: `seed-${i}`, from: "them" as const, text, at: at + i }));
    writeChat(id, [...readChat(id), ...hello]);
    if (state.asked?.length) seedPupilTalk(pupil, state.asked, at);
  }
  reopen(pupilStages[index].hash(pupil));
}

function drawPhoto(label: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 320;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#4a5a7d";
  c.fillRect(0, 0, 320, 320);
  c.fillStyle = "#f4ead5";
  c.font = "700 26px sans-serif";
  c.textAlign = "center";
  c.fillText(label, 160, 160, 290);
  c.font = "18px sans-serif";
  c.fillText("пробный снимок", 160, 192);
  return canvas.toDataURL("image/jpeg", 0.7);
}

function ownPhotos(): Record<string, string | undefined> {
  const photos: Record<string, string | undefined> = {
    ...readCase().photos,
    ...readMarket().photos,
  };
  for (const [id, item] of Object.entries(readPaper().items)) photos[`paper-${id}`] = item?.photo;
  photos["cinema-tickets"] = readCinema().tickets;
  photos["cafe-chair"] = readCafe().chair;
  photos["cafe-faces"] = readCafe().faces;
  photos["film-evening"] = readFilm().photo;
  for (const { id } of gnomeContacts) {
    photos[id] = readGnome(id).photo;
    photos[`${id}-errand`] = readGnome(id).errand;
  }
  return photos;
}

/** Taken before anything is cleared, so her own photos survive it. */
function photoSource(): PhotoFor {
  const own = ownPhotos();
  return (key, label) => own[key] ?? drawPhoto(label);
}

/** For the animations in the author's menu: her photos or stand-ins, nothing is saved. */
export function sampleMarket(): MarketState {
  const photo = photoSource();
  const photos = Object.fromEntries(marketPlaces.map(({ id, title }) => [id, photo(id, title)]));
  return { photos, scene: null, asked: [], told: false, compared: false, decoded: false };
}

export function samplePaper(): PaperState {
  const paper = readPaper();
  return { ...paper, items: filledItems(paper, photoSource()) };
}

const progressKeys = () =>
  Object.keys(window.localStorage).filter((key) => key.startsWith(PREFIX) && key !== KEPT);

function clearProgress(except: string[] = []) {
  progressKeys()
    .filter((key) => !except.includes(key))
    .forEach((key) => window.localStorage.removeItem(key));
}

/** On a day before the quest its screens are shut. */
function openQuestDay() {
  if (clockShift() && !isMysteryOpen(Date.now())) setClockShift(0);
}

const chapter1End = () => moments.findIndex((moment) => moment.id === CHAPTER_1_DONE);

const finishChapter1 = (photo: PhotoFor) =>
  moments.slice(0, chapter1End() + 1).forEach((moment) => moment.apply(photo));

/** A reload also clears what the screens remember in memory. */
function reopen(hash: string) {
  markAuthorJump();
  window.location.hash = hash;
  window.location.reload();
}

let leaving = false;

/** Two quick taps must not start two jumps: the second would save a half-made one. */
async function once(run: () => Promise<unknown>) {
  if (leaving) return;
  leaving = true;
  try {
    await run();
  } catch (error) {
    leaving = false;
    throw error;
  }
}

export const jumpTo = (index: number) => once(() => jump(index));
export const setGnomes = (ids: string[], stage: number) => once(() => moveGnomes(ids, stage));
export const setTram = (stage: number) => once(() => moveTram(stage));
export const setYadviga = (stage: number) => once(() => moveYadviga(stage));
export const setFilm = (stage: number) => once(() => moveFilm(stage));
export const setTalk = (stage: number) => once(() => moveTalk(stage));
export const setBureau = (stage: number) => once(() => moveBureau(stage));
export const travelBureau = (index: number) => {
  const { day, title, state } = bureauDays[index];
  const date: AuthorDate = {
    id: `bureau-${day}`,
    at: wallStringToUtcMs(`${day}T12:00:00`, appConfig.timeZone),
    title,
    hash: "/quest/map",
    needs: "chapter1",
  };
  return once(() =>
    travel(date, () => {
      markWelcomeSeen();
      resetBureau(state);
      clearTrip();
    }),
  );
};
export const openBureau = (hash: string) =>
  once(async () => {
    await prepareBureau();
    reopen(hash);
  });
/** The meeting with the Bureau from its beginning, or one lesson of it. A Bureau not begun yet begins at the Market. */
export const openBureauSchool = (lesson?: string) =>
  once(async () => {
    await prepareBureau([]);
    if (!lesson) resetWelcome();
    reopen(lesson ? `/quest/buro-start/${lesson}` : "/quest/buro-start");
  });
/** After changes made without a reload. */
export const refreshScreen = () => reopen(window.location.hash.slice(1));
export const setPupil = (id: string, stage: number) => once(() => movePupil(id, stage));
export const resetQuest = () => once(reset);
export const travelTo = (date: AuthorDate) => once(() => travel(date));
export const returnToToday = () => once(comeBack);
export const restoreSave = (slot: SaveSlot) => once(() => restore(slot));

/** In the main quest everything before the moment becomes done, everything after it undone. */
async function jump(index: number) {
  await saveMoment("undo");
  openQuestDay();
  const photo = photoSource();
  // before the end of chapter 1 nobody has met the gnomes yet
  clearProgress(index >= chapter1End() ? SIDE_KEYS : []);
  moments.slice(0, index + 1).forEach((moment) => moment.apply(photo));
  reopen(moments[index].hash);
}

async function reset() {
  await saveMoment("undo");
  clearProgress();
  reopen("/");
}

/* ---------- other days ---------- */

/** The rubrics of the newspaper; those that are not ready get sample texts and photos. */
function filledItems(paper: PaperState, photo: PhotoFor): PaperState["items"] {
  const items = { ...paper.items };
  for (const rubric of rubrics) {
    if (isRubricReady(rubric, paper)) continue;
    const item = items[rubric.id];
    items[rubric.id] = {
      ...item,
      text: item?.text?.trim() ? item.text : (sampleTexts[rubric.id] ?? "Пробный текст."),
      headline: item?.headline?.trim() ? item.headline : rubric.headline && sampleHeadline,
      photo: item?.photo ?? (rubric.photo ? photo(`paper-${rubric.id}`, rubric.title) : undefined),
    };
  }
  return items;
}

/** Fills in what she would have done by that day; what is done already stays. */
function catchUp(needs: AuthorDate["needs"]) {
  if (!needs) return;
  const photo = photoSource();
  if (!isMarketDone(readMarket())) finishChapter1(photo);
  const paper = readPaper();
  if (needs === "chapter2" || needs === "chapter3") {
    if (!paper.pinned) {
      openPaperEarly();
      changePaper({ started: true, items: filledItems(paper, photo), sent: true, filmSeen: true, received: true, pinned: true });
    }
    if (needs === "chapter3" && !readCinema().pinned) {
      moments.filter(({ chapter }) => chapter === chapterTitle(3)).forEach((moment) => moment.apply(photo));
    }
    return;
  }
  if (needs !== "paperSent" || paper.sent || paper.received) return;
  const items = filledItems(paper, photo);
  // long ago enough to be back by any morning
  changePaper({ started: true, items, sent: true, filmSeen: true, sentAt: realNow() - 2 * 86_400_000 });
}

/**
 * The app wakes up on that day, with the quest as she will have it then. Going on
 * from day to day keeps what was done on the way. The progress of the real today
 * waits in its own save.
 */
async function travel(date: AuthorDate, prepare?: () => void) {
  const isAway = clockShift() !== 0;
  const goesOn =
    isAway && date.at >= Date.now() && (!date.needs || isMarketDone(readMarket()));
  await saveMoment("undo");
  if (!isAway) await saveMoment("today");
  if (!goesOn) {
    if (isAway) await loadProgress("today");
    if (!date.needs) clearProgress();
    // the texts of the newspaper stay, but it has not been sent yet
    else changePaper({ started: false, sent: false, received: false, pinned: false, filmSeen: false });
  }
  keepPaperDate();
  keepCinemaDate();
  keepCafeDate();
  keepSiegeDate();
  keepCoupDate();
  keepPupilDates();
  catchUp(date.needs);
  setClockShift(date.at - realNow());
  prepare?.();
  reopen(date.hash ?? "/");
}

async function comeBack() {
  await saveMoment("undo");
  const save = await loadProgress("today");
  setClockShift(0);
  reopen(save?.hash ?? "/");
}

/* ---------- saves: in IndexedDB, the photos would not fit twice in localStorage ---------- */

/** «own» is saved by the button, «undo» before every jump, «today» before leaving today. */
export type SaveSlot = "own" | "undo" | "today";
export type Save = {
  at: number;
  /** The clock of the app at that moment. */
  shift?: number;
  hash: string;
  title: string;
  data: Record<string, string>;
};

function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const opening = window.indexedDB.open("kotik-author", 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore("saves");
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      const tx = db.transaction("saves", mode);
      const request = run(tx.objectStore("saves"));
      tx.oncomplete = () => {
        db.close();
        resolve(request.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}

export async function saveMoment(slot: SaveSlot): Promise<Save> {
  const save: Save = {
    at: realNow(),
    shift: clockShift(),
    hash: window.location.hash.slice(1) || "/",
    title: momentName(moments[currentMoment()]),
    data: Object.fromEntries(
      progressKeys().map((key) => [key, window.localStorage.getItem(key) ?? ""]),
    ),
  };
  await withStore("readwrite", (store) => store.put(save, slot));
  return save;
}

export function readSave(slot: SaveSlot): Promise<Save | undefined> {
  return withStore<Save | undefined>("readonly", (store) => store.get(slot));
}

function putProgress(save: Save) {
  clearProgress();
  Object.entries(save.data).forEach(([key, value]) => window.localStorage.setItem(key, value));
}

async function loadProgress(slot: SaveSlot): Promise<Save | undefined> {
  const save = await readSave(slot);
  if (save) putProgress(save);
  return save;
}

async function restore(slot: SaveSlot) {
  const save = await readSave(slot);
  if (!save) throw new Error("Nothing is saved");
  // undoing twice brings back what was before the first undo
  await saveMoment("undo");
  // from today to another day: the way back must lead to today
  if (!clockShift() && save.shift) await saveMoment("today");
  putProgress(save);
  setClockShift(save.shift ?? 0);
  reopen(save.hash);
}
