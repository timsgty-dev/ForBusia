import { useState } from "react";
import { MainTaskBanner } from "../components/quest/MainTaskBanner";
import { OreshekGuide } from "../components/quest/Oreshek";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { QuestPinIcon } from "../components/quest/QuestPin";
import { questCase } from "../config/questCase";
import { questPoints } from "../config/quest";
import { gnomeFriends, gnomeTexts } from "../config/questGnomes";
import { marketPlaces, questMarket } from "../config/questMarket";
import { markerMeta } from "../config/questMarkers";
import { ads, adSoon, questPaper, rubrics } from "../config/questPaper";
import { hrefFor } from "../hooks/useRoute";
import { useTicker } from "../hooks/useTicker";
import { isMarketOpen } from "../lib/questMarket";
import { isPaperOpen, isPaperReady, isRubricReady } from "../lib/questPaper";
import { byPriority, formatLeft, pinEmoji, pointStatus, questProgress } from "../lib/questStatus";
import { readCase } from "../storage/questCase";
import { readMarket } from "../storage/questMarket";
import { readPaper } from "../storage/questPaper";
import { readQuestDone, writeQuestDone } from "../storage/quest";
import "../styles/quest-tasks.css";

type CaseTask = {
  id: string;
  emoji: string;
  title: string;
  text: string;
  done: boolean;
  locked?: boolean;
  /** Done, but she can still come back to it. */
  again?: boolean;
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
    text: market.photos[place.id]
      ? "Снимок есть."
      : place.id === "gnome"
        ? "Найди гнома Репортёра и сфотографируй его."
        : place.task,
    done: Boolean(market.photos[place.id]),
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
      text: market.decoded ? "Улика висит на доске." : "Нужны все три снимка.",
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
      const done = isRubricReady(rubric, paper);
      return {
        id: `rubric-${rubric.id}`,
        emoji: rubric.emoji,
        title: rubric.title,
        text: done ? "Рубрика готова." : rubric.ask,
        done,
        go: toPaper,
      };
    }),
    {
      id: "send",
      emoji: "📰",
      title: paper.sent && !paper.received ? "Газета в редакции" : questPaper.send,
      text: paper.received
        ? "Газета вернулась. Вся в красных пометках."
        : paper.sent
          ? "Придёт утром. Можно подсмотреть, как её правят."
          : isPaperReady(paper)
            ? "Все рубрики готовы."
            : "Нужны все рубрики.",
      done: paper.received,
      locked: !isPaperReady(paper),
      go: paper.sent && !paper.received ? { ...toPaper, text: "Заглянуть" } : toPaper,
    },
    ...(paper.received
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

/** What can be done besides the chapters: the gnomes, then the ads of the newspaper. */
function sideTasks(): CaseTask[] {
  const found = readQuestDone();
  const gnomes = readMarket().told
    ? gnomeFriends.map((friend) => {
        const done = found.includes(friend.id);
        return {
          id: friend.id,
          emoji: friend.emoji,
          title: friend.title,
          text: done
            ? "Найден. Чат открыт."
            : `${friend.district}, остановка ${friend.stop}. Гном ${friend.polish}.`,
          done,
          again: true,
          go: done
            ? { text: "В чат", href: hrefFor({ name: "questChat", id: friend.id }) }
            : { text: "На карту", href: hrefFor({ name: "questMap" }) },
        };
      })
    : [];
  const fromPaper =
    isPaperOpen() && readPaper().received
      ? ads.map((ad) => ({
          id: `ad-${ad.id}`,
          emoji: ad.emoji,
          title: ad.task,
          text: adSoon,
          done: false,
          locked: true,
          go: toPaper,
        }))
      : [];
  return [...gnomes, ...fromPaper];
}

function TaskRows({ tasks, side }: { tasks: CaseTask[]; side?: boolean }) {
  return (
    <ul className={`task-rows${side ? " is-side" : ""}`}>
      {tasks.map((task) => {
        const opens = task.done ? task.again : !task.locked;
        const row = (
          <>
            <i aria-hidden="true">{task.done ? "✓" : task.locked ? "🔒" : task.emoji}</i>
            <span>
              <strong>{task.title}</strong>
              {task.text}
            </span>
            {opens ? <b aria-hidden="true">›</b> : null}
          </>
        );
        return (
          <li key={task.id} className={task.done ? "is-done" : task.locked ? "is-locked" : undefined}>
            {opens ? (
              <a className="task-row" href={task.go.href}>
                {row}
              </a>
            ) : (
              <div className="task-row">{row}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** The main task stays on top; below it what comes next, the side tasks and what is done. */
function PrologueTasks() {
  // a chapter opens by the clock, also on an open screen
  useTicker(15_000);
  const { photos } = readCase();
  const shots = questCase.shots.map((shot): CaseTask => ({
    id: shot.id,
    emoji: "📷",
    title: shot.title,
    text: photos[shot.id] ? "Снимок лежит в деле." : shot.task,
    done: Boolean(photos[shot.id]),
    go: { text: "К доске", href: hrefFor({ name: "quest" }) },
  }));
  const chapters = [
    { title: "Пролог", tasks: shots },
    ...(isMarketOpen() ? [{ title: "Глава 1", tasks: marketTasks() }] : []),
    ...(isPaperOpen() ? [{ title: "Глава 2", tasks: paperTasks() }] : []),
  ];
  const main = chapters.flatMap((chapter) => chapter.tasks);
  const current = main.find((task) => !task.done && !task.locked);
  const chapter =
    chapters.find(({ tasks }) => current && tasks.includes(current)) ?? chapters[chapters.length - 1];
  const next = main.filter((task) => !task.done && task !== current);
  const side = sideTasks();
  const sideLeft = side.filter((task) => !task.done);
  const sideDone = side.filter((task) => task.done);
  const done = [...main.filter((task) => task.done).reverse(), ...sideDone];

  return (
    <section className="quest-page is-tasks" aria-labelledby="tasks-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "home" })} aria-label="На главный экран">
          ←
        </a>
        <h1 id="tasks-title" className="tg-header-title">
          Список задач
        </h1>
        {/* keeps the title in the middle */}
        <span className="tg-header-count" aria-hidden="true" />
      </header>

      <MainTaskBanner
        title={current?.title ?? questCase.tasksNext.title}
        text={current?.text ?? questCase.tasksNext.text}
        go={current?.go}
        chapter={chapter.title}
        done={chapter.tasks.filter((task) => task.done).length}
        total={chapter.tasks.length}
      />

      <div className="task-scroll">
        {next.length ? (
          <>
            <h2>Дальше</h2>
            <TaskRows tasks={next} />
          </>
        ) : null}
        {sideLeft.length ? (
          <>
            <h2>
              {gnomeTexts.tasksTitle}
              <span>
                {sideDone.length} из {side.length}
              </span>
            </h2>
            <TaskRows tasks={sideLeft} side />
          </>
        ) : null}
        {done.length ? (
          <details open={!next.length && !sideLeft.length}>
            <summary>
              Выполнено<span>{done.length}</span>
            </summary>
            <TaskRows tasks={done} />
          </details>
        ) : null}
      </div>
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
