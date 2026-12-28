import { useState } from "react";
import { Notebook, type NoteTask } from "../components/quest/Notebook";
import { OreshekGuide } from "../components/quest/Oreshek";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { QuestPinIcon } from "../components/quest/QuestPin";
import { questCase } from "../config/questCase";
import { chapterTitle, questChapters } from "../config/questChapters";
import { questCafe } from "../config/questCafe";
import { coup, coupOrders, coupRules } from "../config/questCoup";
import { dueOrder, isCoupOpen, isCoupTime, isNextDue } from "../lib/questCoup";
import { readCoup } from "../storage/questCoup";
import { questCinema, withMovies } from "../config/questCinema";
import { seatsText, starsText } from "../components/quest/CinemaSteps";
import { questBureau } from "../config/questBureau";
import { districtName } from "../components/quest/BureauRaid";
import { activeRaids, hasProblem } from "../lib/bureauRaids";
import { questTalk } from "../config/questTalk";
import { questFilm } from "../config/questFilm";
import { questPoints } from "../config/quest";
import { gnomeFriends, gnomeTexts } from "../config/questGnomes";
import { boss } from "../config/questHQ";
import { readHQ } from "../storage/questHQ";
import { marketPlaces, questMarket } from "../config/questMarket";
import { markerMeta, type MarkerKind } from "../config/questMarkers";
import { wantsErrand } from "../lib/gnomeTrust";
import { dailyList, takePay } from "../lib/questDaily";
import { readNit } from "../lib/questNit";
import { notebookHints } from "../lib/questNotebookHints";
import { questPaper, rubrics } from "../config/questPaper";
import { DRIVER_ID, questTram } from "../config/questTram";
import { bakingSteps, questYadviga, YADVIGA_ID } from "../config/questYadviga";
import { hrefFor } from "../hooks/useRoute";
import { useTicker } from "../hooks/useTicker";
import { isCafeOpen } from "../lib/questCafe";
import { isCinemaOpen } from "../lib/questCinema";
import { canReadDigits, filmStage, isFilmOpen } from "../lib/questFilm";
import { currentDepartment, departmentStatus, isBureauOpen, isMarketFree, nedWaits } from "../lib/questBureau";
import { isBetWaiting, isTalkOpen, talkStage, talkTimeLeft } from "../lib/questTalk";
import { isMarketOpen } from "../lib/questMarket";
import { areAdsOpen, isPaperOpen, isPaperReady, isRubricReady, rubricGaps } from "../lib/questPaper";
import { isTramMissed, tramTimeLeft, withNumber } from "../lib/questTram";
import { isBaked } from "../lib/questYadviga";
import { byPriority, formatLeft, pinEmoji, pointStatus, questProgress } from "../lib/questStatus";
import { readCase } from "../storage/questCase";
import { readCafe } from "../storage/questCafe";
import { readCinema } from "../storage/questCinema";
import { readFilm } from "../storage/questFilm";
import { readGnome } from "../storage/questGnomes";
import { readMarket } from "../storage/questMarket";
import { readPaper } from "../storage/questPaper";
import { readBureau } from "../storage/questBureau";
import { readTalk } from "../storage/questTalk";
import { readTram } from "../storage/questTram";
import { readYadviga } from "../storage/questYadviga";
import { openPupils, pupilSkills } from "../lib/questPupils";
import { readPupil } from "../storage/questPupils";
import { readQuestDone, writeQuestDone } from "../storage/quest";

type CaseTask = {
  /** Its own importance, when not the one of the section. */
  kind?: MarkerKind;
  secret?: boolean;
  id: string;
  emoji: string;
  title: string;
  text: string;
  done: boolean;
  locked?: boolean;
  /** Done, but she can still come back to it. */
  again?: boolean;
  /** How much time is left: the task is red, whatever its section. */
  msLeft?: number | null;
  go: { text: string; href: string };
};

const toMarket = { text: "На Рынок", href: hrefFor({ name: "questMarket" }) };
const toPaper = { text: "К газете", href: hrefFor({ name: "questPaper" }) };

/** Chapter 1, in the order she meets the tasks. */
function marketTasks(): CaseTask[] {
  const market = readMarket();
  const [gnome, ...views] = marketPlaces.map((place) => ({
    id: place.id,
    emoji: place.emoji,
    title: place.title,
    text: market.photos[place.id] || (place.id === "gnome" ? market.told : market.decoded)
      ? "Снимок есть."
      : place.id === "gnome"
        ? "Найди гнома Репортёра и сфотографируй его."
        : place.task,
    // after a restored copy without pictures the photos may be missing
    done:
      Boolean(market.photos[place.id]) || (place.id === "gnome" ? market.told : market.decoded),
    go: toMarket,
  }));
  return [
    gnome,
    {
      id: "ask",
      emoji: "💡",
      title: questMarket.interrogate,
      text: market.told
        ? "Ничего не сказал, но выдал друзей."
        : gnome.done
          ? "Свидетель готов. Почти."
          : "Сначала найди свидетеля.",
      done: market.told,
      locked: !gnome.done,
      go: toMarket,
    },
    ...views,
    {
      id: "decode",
      emoji: "🔎",
      title: questMarket.decode,
      text: market.decoded
        ? "Улика висит на доске."
        : market.compared
          ? "Следы найдены. Осталось сопоставить информацию."
          : views.every((view) => view.done)
            ? "Три снимка есть. Пора посмотреть поближе."
            : "Нужны все три снимка.",
      done: market.decoded,
      locked: views.some((view) => !view.done),
      go: toMarket,
    },
  ];
}

/** Chapter 2: the letter, then the rubrics, then what comes back. */
function paperTasks(): CaseTask[] {
  const paper = readPaper();
  if (!paper.started) {
    return [
      {
        id: "letter",
        emoji: "✉️",
        title: questPaper.title,
        text: "Пришло письмо из редакции.",
        done: false,
        go: toPaper,
      },
    ];
  }
  return [
    ...rubrics.map((rubric) => {
      const done = paper.sent || isRubricReady(rubric, paper);
      return {
        id: `rubric-${rubric.id}`,
        emoji: rubric.emoji,
        title: rubric.title,
        text: done
          ? "Рубрика готова."
          : paper.items[rubric.id]
            ? `${questPaper.missing} ${rubricGaps(rubric, paper).join(", ")}.`
            : rubric.ask,
        done,
        go: toPaper,
      };
    }),
    {
      id: "send",
      emoji: "📰",
      title:
        paper.sent && !(paper.received && paper.filmSeen) ? "Газета в редакции" : questPaper.send,
      text: paper.sent && !paper.filmSeen
        ? "В редакции горит свет. Загляни."
        : paper.received
        ? "Газета вернулась. Вся в красных пометках."
        : paper.sent
          ? "Придёт утром. Пока можно перечитать."
          : isPaperReady(paper)
            ? "Все рубрики готовы."
            : "Нужны все рубрики.",
      done: paper.received && paper.filmSeen,
      locked: !paper.sent && !isPaperReady(paper),
      go:
        paper.sent && !paper.filmSeen
          ? { ...toPaper, text: "Заглянуть" }
          : paper.sent && !paper.received
            ? { ...toPaper, text: "Перечитать" }
            : toPaper,
    },
    ...(paper.received && paper.filmSeen
      ? [
          {
            id: "pin",
            emoji: "📌",
            title: questPaper.pin,
            text: paper.pinned ? "Улика висит на доске." : "Это улика.",
            done: paper.pinned,
            again: true,
            go: toPaper,
          },
        ]
      : []),
  ];
}

const toCinema = { text: questCinema.task.go, href: hrefFor({ name: "questCinema" }) };

/** Chapter 3: the tickets, the scene after the credits, the napkin. */
function cinemaTasks(): CaseTask[] {
  const cinema = readCinema();
  const t = questCinema.task;
  const shot = Boolean(cinema.tickets);
  const snack = questCinema.snack.options.find(({ id }) => id === cinema.snack);
  return [
    {
      id: "cinema-seats",
      emoji: "💺",
      title: t.seats,
      text: cinema.seats ? seatsText(t.seatsDone, cinema.seats) : t.seatsText,
      done: Boolean(cinema.seats),
      go: toCinema,
    },
    {
      id: "cinema-snack",
      emoji: "🍿",
      title: t.snack,
      text: snack ? snack.title : t.snackText,
      done: Boolean(snack),
      locked: !cinema.seats,
      go: toCinema,
    },
    {
      id: "cinema-movie",
      emoji: "🎬",
      title: t.movie,
      text: shot ? t.movieDone : withMovies(t.movieText),
      done: shot,
      locked: !snack,
      go: toCinema,
    },
    {
      id: "cinema-review",
      emoji: "⭐",
      title: t.review,
      text: cinema.reviewed ? t.reviewDone.replace("{stars}", starsText(cinema.stars)) : t.reviewText,
      done: Boolean(cinema.reviewed),
      locked: !shot,
      go: toCinema,
    },
    {
      id: "cinema-scene",
      emoji: "🎞️",
      title: t.scene,
      text: cinema.filmSeen ? t.sceneDone : t.sceneText,
      done: cinema.filmSeen,
      locked: !cinema.reviewed,
      again: true,
      go: toCinema,
    },
    {
      id: "cinema-study",
      emoji: "🔎",
      title: t.study,
      text: cinema.studied ? t.studyDone : t.studyText,
      done: Boolean(cinema.studied),
      locked: !cinema.filmSeen,
      go: toCinema,
    },
    {
      id: "cinema-pin",
      emoji: "☕",
      title: t.pin,
      text: cinema.pinned ? t.pinDone : t.pinText,
      done: cinema.pinned,
      locked: !cinema.studied,
      again: true,
      go: toCinema,
    },
  ];
}

/** The ad of the trams. After the last day the task is gone, like the tram. */
function tramTasks(): CaseTask[] {
  const tram = readTram();
  if (!areAdsOpen() || isTramMissed(tram)) return [];
  const t = questTram.task;
  const text = tram.pinned
    ? t.done
    : tram.given
      ? t.pin
      : tram.endedAt
        ? t.chat
        : tram.out
          ? t.finish
          : tram.boardedAt
            ? t.riding
            : tram.agreed
              ? t.drawn
              : t.fresh;
  return [
    {
      id: "ad-tram",
      emoji: "🚋",
      title: t.title,
      text: withNumber(text, tram),
      done: tram.pinned,
      again: true,
      msLeft: tramTimeLeft(tram),
      go:
        tram.endedAt && !tram.pinned
          ? { text: t.toChat, href: hrefFor({ name: "questChat", id: DRIVER_ID }) }
          : { text: t.toTicket, href: hrefFor({ name: "questTram" }) },
    },
  ];
}

/** Yadviga's ad: no last day, so it waits among the side tasks. */
function yadvigaTasks(): CaseTask[] {
  if (!areAdsOpen()) return [];
  const state = readYadviga();
  const t = questYadviga.task;
  const text = state.pinned
    ? t.done
    : state.given
      ? t.pin
      : state.bakedAt
        ? t.chat
        : isBaked(state)
          ? t.photo
          : state.baking
            ? t.baking
                .replace("{step}", String(state.step + 1))
                .replace("{total}", String(bakingSteps.length))
            : state.looked
              ? t.recipe
              : t.fresh;
  return [
    {
      id: "ad-yadviga",
      emoji: "🍪",
      title: t.title,
      text,
      done: state.pinned,
      again: true,
      go:
        state.bakedAt && !state.pinned
          ? { text: t.toChat, href: hrefFor({ name: "questChat", id: YADVIGA_ID }) }
          : { text: t.go, href: hrefFor({ name: "questYadviga" }) },
    },
  ];
}

/** Chapter 4, part 1: no trail, the stakeout, the gnomes, the empty frame. */
function coupTasks(): CaseTask[] {
  const { met, caught, proofDone, stormed, pinned } = readCoup();
  const t = coup.task;
  const go = { text: t.go, href: hrefFor({ name: "questCoup" }) };
  const all = caught.length === coupOrders.length;
  return [
    { id: "coup-riot", emoji: "🕯️", title: t.riot, text: met ? t.riotDone : t.riotText, done: met, go },
    { id: "coup-orders", emoji: "📜", title: t.orders, text: all ? t.ordersDone : !met ? t.ordersText : !dueOrder() ? t.ordersWait : dueOrder()!.found ? t.ordersText : t.ordersSearch, done: all, locked: !met, go },
    { id: "coup-proof", emoji: "📰", title: t.proof, text: proofDone ? t.proofDone : t.proofText, done: proofDone, locked: !all || !isNextDue(coupRules.proofAt), go },
    { id: "coup-council", emoji: "🗺️", title: t.council, text: stormed ? t.councilDone : t.councilText, done: stormed, locked: !proofDone || !isCoupTime(coupRules.councilAt), go },
    { id: "coup-pin", emoji: "📌", title: t.pin, text: pinned ? t.pinDone : t.pinText, done: pinned, locked: !stormed, go },
  ];
}

function cafeTasks(): CaseTask[] {
  const { wiped, closed, filmSeen, pinned } = readCafe();
  const t = questCafe.task;
  const go = { text: t.go, href: hrefFor({ name: "questCafe" }) };
  return [
    { id: "cafe-napkin", emoji: "🕳️", title: t.napkin, text: wiped ? t.napkinDone : t.napkinText, done: wiped, go },
    { id: "cafe-watch", emoji: "☕", title: t.watch, text: closed ? t.watchDone : t.watchText, done: closed, locked: !wiped, go },
    { id: "cafe-film", emoji: "🎬", title: t.film, text: filmSeen ? t.filmDone : t.filmText, done: filmSeen, locked: !closed, go },
    { id: "cafe-pin", emoji: "📌", title: t.pin, text: pinned ? t.pinDone : t.pinText, done: pinned, locked: !filmSeen, go },
  ];
}

/** His favourite film, at home: comes with the napkin of chapter 3, no last day. */
function filmTasks(): CaseTask[] {
  if (!isFilmOpen()) return [];
  const film = readFilm();
  const t = questFilm.task;
  const texts = {
    invite: t.fresh,
    rules: t.fresh,
    sealed: t.waiting,
    show: t.playing,
    open: t.open,
    photo: t.photo,
    after: t.after,
    script: t.pin,
  };
  return [
    {
      id: "film",
      kind: "duo",
      emoji: "📽️",
      title: t.title,
      text: film.pinned ? (canReadDigits(film) ? t.cipher : t.done) : texts[filmStage(film)],
      done: film.pinned,
      again: true,
      go: { text: t.go, href: hrefFor({ name: "questFilm" }) },
    },
  ];
}

/** The night after the stakeout; red: after the last day it is too late to guess. */
function talkTasks(): CaseTask[] {
  if (!isTalkOpen()) return [];
  const talk = readTalk();
  const t = questTalk.task;
  const texts = { hello: t.fresh, table: t.table, theatre: t.theatre, bet: t.bet, report: t.report };
  return [
    {
      id: "talk",
      emoji: "🕯️",
      title: questTalk.title,
      text: isBetWaiting(talk) ? questTalk.bet.waiting : talk.closed ? t.done : texts[talkStage(talk)],
      done: talk.closed && !isBetWaiting(talk),
      again: true,
      msLeft: isBetWaiting(talk) ? null : talkTimeLeft(talk),
      go: { text: t.go, href: hrefFor({ name: "questTalk" }) },
    },
  ];
}

/** The Bureau: the paper on the Market, then the offices one by one. No last day. */
function bureauTasks(): CaseTask[] {
  if (!isBureauOpen()) return [];
  const state = readBureau();
  const t = questBureau.task;
  const free = isMarketFree(state);
  const office = free ? currentDepartment(state) : undefined;
  const problem = activeRaids(state).find(hasProblem);
  const game = nedWaits(state);
  const to = (text: string, id?: string) => ({ text, href: hrefFor({ name: "questBureau", id }) });
  const [text, go] = !free
    ? [t.first, to(t.firstGo)]
    : problem
      ? [t.raid.replace("{name}", districtName(problem.district)), to(t.raidGo, problem.district)]
      : game
        ? [t.ned, to(t.nedGo, "ned")]
        : [office ? `${office.title}, ${office.where}. ${departmentStatus(office, state)}` : t.rest, to(t.go, office?.id)];
  return [
    {
      id: "bureau",
      emoji: "🎩",
      title: free ? questBureau.title : questBureau.firstTitle,
      text,
      done: free && !office && !game,
      again: true,
      go,
    },
  ];
}

/** The pupils of the lyceum: no last day, side tasks. */
function pupilTasks(): CaseTask[] {
  return openPupils().map((pupil) => {
    const state = readPupil(pupil.id);
    const t = pupil.task;
    const text = state.played ? t.done : state.found ? t.game : t.fresh;
    return {
      id: pupil.id,
      kind: "character",
      emoji: pupil.emoji,
      title: t.title,
      text,
      done: state.played,
      again: true,
      go: state.played || (state.found && state.step === undefined)
        ? { text: t.toChat, href: hrefFor({ name: "questChat", id: pupil.id }) }
        : state.found
          ? { text: t.toGame, href: hrefFor({ name: "questPupil", id: pupil.id }) }
          : { text: t.toChats, href: hrefFor({ name: "questChats" }) },
    };
  });
}

/** What can be done besides the chapters: the ads of the newspaper, then the gnomes. */
function sideTasks(): CaseTask[] {
  const found = readQuestDone();
  const gnomes = readMarket().told
    ? gnomeFriends.map((friend) => {
        const met = found.includes(friend.id);
        // Найденный гном ждёт поручения: задача висит, пока фото не отправлено.
        const done = met && Boolean(readGnome(friend.id).errand);
        return {
          id: friend.id,
          kind: "gnome" as const,
          emoji: friend.emoji,
          title: friend.title,
          text: done
            ? "Поручение выполнено."
            : met
              ? wantsErrand(readGnome(friend.id))
                ? "Найден. Поговори с ним в чате, у него есть просьба."
                : "Найден. Подружись с ним в чате."
              : `${friend.district}, остановка ${friend.stop}. Гном ${friend.polish}.`,
          done,
          again: true,
          go: met
            ? { text: "В чат", href: hrefFor({ name: "questChat", id: friend.id }) }
            : { text: "На карту", href: hrefFor({ name: "questMap", id: friend.id }) },
        };
      })
    : [];
  const chief: CaseTask[] = readHQ().bossQuest || found.includes(boss.id)
    ? [
        {
          id: boss.id,
          emoji: boss.emoji,
          title: "Начальник штаба",
          secret: true,
          text: found.includes(boss.id) ? "Найден. Найми его в штабе." : `Гном ${boss.polish}, ${boss.where}.`,
          done: found.includes(boss.id),
          again: true,
          go: found.includes(boss.id)
            ? { text: "В штаб", href: hrefFor({ name: "questIdeas" }) }
            : { text: "На карту", href: hrefFor({ name: "questMap", id: boss.id }) },
        },
      ]
    : [];
  return [...tramTasks(), ...talkTasks(), ...filmTasks(), ...bureauTasks(), ...pupilTasks(), ...yadvigaTasks(), ...chief, ...gnomes];
}

/** The colours of importance are the same as on the map: see config/questMarkers. */
const marked = (tasks: CaseTask[], kind: MarkerKind): NoteTask[] =>
  tasks.map((task) => ({
    ...task,
    mark: kind === "side" ? (task.kind ?? kind) : kind,
    hints: notebookHints(task.id),
    msLeft: kind === "urgent" ? task.msLeft : null,
  }));

/** The notebook: the main task, what else is open, the chapters behind and the finds. */
function PrologueTasks() {
  // a chapter opens by the clock, also on an open screen
  useTicker(15_000);
  const [, setPaid] = useState(0);
  const { photos, step } = readCase();
  const shots = questCase.shots.map((shot): CaseTask => ({
    id: shot.id,
    emoji: "📷",
    title: shot.title,
    text: photos[shot.id] || step === "done" ? "Снимок лежит в деле." : shot.task,
    done: Boolean(photos[shot.id]) || step === "done",
    go: { text: "К доске", href: hrefFor({ name: "quest" }) },
  }));
  const chapters = [
    { title: chapterTitle(0), tasks: shots },
    ...(isMarketOpen() ? [{ title: chapterTitle(1), tasks: marketTasks() }] : []),
    ...(isPaperOpen() ? [{ title: chapterTitle(2), tasks: paperTasks() }] : []),
    ...(isCinemaOpen() ? [{ title: chapterTitle(3), tasks: cinemaTasks() }] : []),
    ...(isCafeOpen() ? [{ title: chapterTitle(4), tasks: cafeTasks() }] : []),
    ...(isCoupOpen() ? [{ title: chapterTitle(5), tasks: coupTasks() }] : []),
  ];
  const main = chapters.flatMap((chapter) => chapter.tasks);
  const current = main.find((task) => !task.done && !task.locked);
  const chapter =
    chapters.find(({ tasks }) => current && tasks.includes(current)) ?? chapters[chapters.length - 1];
  // read once an opening: the marks «новое» stay while she looks
  const [nit] = useState(() => readNit(chapters.indexOf(chapter)));
  const next = main.filter((task) => !task.done && task !== current);
  const side = sideTasks();
  const left = side.filter((task) => !task.done);
  const isGnome = (task: CaseTask) => gnomeFriends.some((friend) => friend.id === task.id);

  const skills = pupilSkills().map(({ pupil, open, has }) => ({
    id: pupil.id,
    emoji: pupil.skill.emoji,
    title: has ? pupil.skill.title : "Пока не умеешь",
    text: has ? pupil.skill.text : open ? `Научит ${pupil.name}, лицей № 14` : "Скоро",
    has,
  }));

  return (
    <section className="quest-page is-tasks" aria-labelledby="tasks-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "home" })} aria-label="На главный экран">
          ←
        </a>
        <h1 id="tasks-title" className="tg-header-title">
          Блокнот дела
        </h1>
        {/* keeps the title in the middle */}
        <span className="tg-header-count" aria-hidden="true" />
      </header>

      <Notebook
        current={current && marked([current], "main")[0]}
        nit={nit}
        chapter={{
          index: chapters.indexOf(chapter),
          title: chapter.title,
          steps: marked(chapter.tasks, "main"),
        }}
        groups={[
          { title: "Горит", note: "Успей, пока не догорела свеча.", tasks: marked(left.filter((task) => task.msLeft), "urgent") },
          { title: "Секретное", note: "Это видят не все.", tasks: marked(left.filter((task) => task.secret), "secret") },
          { title: "Дальше по делу", note: "Двигает историю вперёд.", tasks: marked(next, "main") },
          { title: gnomeTexts.tasksTitle, note: "Не обязательно, но приятно.", tasks: marked(left.filter((task) => !task.msLeft && !task.secret && !isGnome(task)), "side") },
        ]}
        gnomeTasks={marked(left.filter(isGnome), "gnome")}
        factionTasks={marked(side, "side").map((task) => (gnomeFriends.some((g) => g.id === task.id) ? { ...task, mark: "gnome" } : task))}
        daily={dailyList()}
        onPay={(id) => {
          takePay(id);
          setPaid((n) => n + 1);
        }}
        contents={questChapters.map(({ label, name }, i) => ({
          label,
          // a chapter is named only once it is open
          name: chapters[i] ? name : undefined,
          tasks: chapters[i] ? marked(chapters[i].tasks, "archive") : [],
        }))}
        sideDone={marked(side.filter((task) => task.done), "archive")}
        finds={[{ title: "Навыки", items: skills }]}
      />
      <QuestBottomBar active="questTasks" />
    </section>
  );
}

export function QuestTasksScreen() {
  return questCase.showSamples ? <MapTasks /> : <PrologueTasks />;
}

/** All quest tasks, most important first; done marks are shared with the map. */
function MapTasks() {
  const [done, setDone] = useState<string[]>(readQuestDone);
  const nowMs = useTicker(15_000);

  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    writeQuestDone(next);
  };

  const items = questPoints
    .map((point) => pointStatus(point, done, nowMs))
    .filter((status) => !status.hidden)
    .sort(byPriority);
  const progress = questProgress(items);

  return (
    <section className="quest-page" aria-labelledby="tasks-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "home" })} aria-label="На главный экран">
          ←
        </a>
        <h1 id="tasks-title" className="tg-header-title">
          Список задач
        </h1>
        <span className="tg-header-count">
          {progress.done} / {progress.total}
        </span>
      </header>

      <ul className="quest-task-list">
        {items.map((status) => {
          const { point, kind } = status;
          const locked = kind === "locked";
          return (
            <li key={point.id} className={`is-${kind}`}>
              <QuestPinIcon kind={kind} emoji={pinEmoji(point)} size={38} />
              <span className="quest-task-text">
                <strong>{point.title}</strong>
                <small style={{ color: kind === "archive" ? undefined : markerMeta[kind].color }}>
                  {markerMeta[kind].label}
                  {status.msLeft !== null
                    ? locked
                      ? ` · откроется через ${formatLeft(status.msLeft)}`
                      : ` · осталось ${formatLeft(status.msLeft)}`
                    : ""}
                  {status.expired ? " · срок вышел" : ""}
                </small>
                <span>{locked ? "Задание пока закрыто." : point.task}</span>
              </span>
              {!locked && !status.expired ? (
                <button
                  type="button"
                  className="quest-task-check"
                  aria-pressed={status.done}
                  aria-label={
                    status.done
                      ? `${point.title}: выполнено`
                      : `${point.title}: отметить выполненным`
                  }
                  onClick={() => toggle(point.id)}
                >
                  {status.done ? "✓" : ""}
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>

      <OreshekGuide statuses={items} />
      <QuestBottomBar active="questTasks" />
    </section>
  );
}
