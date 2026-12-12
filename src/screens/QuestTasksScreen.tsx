import { useState } from "react";
import { OreshekGuide } from "../components/quest/Oreshek";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { QuestPinIcon } from "../components/quest/QuestPin";
import { questCase } from "../config/questCase";
import { questPoints } from "../config/quest";
import { gnomeFriends, gnomeTexts } from "../config/questGnomes";
import { marketPlaces, questMarket } from "../config/questMarket";
import { markerMeta } from "../config/questMarkers";
import { hrefFor } from "../hooks/useRoute";
import { useTicker } from "../hooks/useTicker";
import { isMarketDone, isMarketOpen } from "../lib/questMarket";
import { byPriority, formatLeft, pinEmoji, pointStatus, questProgress } from "../lib/questStatus";
import { readCase } from "../storage/questCase";
import { readMarket } from "../storage/questMarket";
import { readQuestDone, writeQuestDone } from "../storage/quest";

type CaseTask = {
  id: string;
  emoji: string;
  title: string;
  text: string;
  done: boolean;
  locked?: boolean;
};

/** Chapter 1, in the order she meets the tasks. */
function marketTasks(): CaseTask[] {
  const market = readMarket();
  const [gnome, ...views] = marketPlaces.map((place) => ({
    id: place.id,
    emoji: place.emoji,
    title: place.title,
    text: market.photos[place.id] ? "Снимок есть." : place.task,
    done: Boolean(market.photos[place.id]),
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
    },
    ...views,
    {
      id: "decode",
      emoji: "🔎",
      title: questMarket.decode,
      text: market.decoded ? "Улики висят на доске." : "Нужны все три снимка.",
      done: market.decoded,
      locked: views.some((view) => !view.done),
    },
  ];
}

/** The prologue and chapter 1: a photo for the case, then the next trail is locked. */
function PrologueTasks() {
  const { photos } = readCase();
  const { shots, tasksNext } = questCase;
  const open = isMarketOpen();
  const tasks = open ? marketTasks() : [];
  const market = readMarket();
  const friendsFound = readQuestDone();
  const taken =
    shots.filter((shot) => photos[shot.id]).length + tasks.filter((task) => task.done).length;
  return (
    <section className="quest-page" aria-labelledby="tasks-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "quest" })} aria-label="К доске">
          ←
        </a>
        <h1 id="tasks-title" className="tg-header-title">
          Список задач
        </h1>
        <span className="tg-header-count">
          {taken} / {shots.length + tasks.length}
        </span>
      </header>
      <ul className="quest-task-list">
        {shots.map((shot) => {
          const kind = photos[shot.id] ? "archive" : "main";
          return (
            <li key={shot.id} className={`is-${kind}`}>
              <QuestPinIcon kind={kind} emoji="📷" size={38} />
              <span className="quest-task-text">
                <strong>{shot.title}</strong>
                <span>{photos[shot.id] ? "Снимок лежит в деле." : shot.task}</span>
              </span>
              {photos[shot.id] ? null : (
                <a className="quest-task-go" href={hrefFor({ name: "quest" })}>
                  К доске
                </a>
              )}
            </li>
          );
        })}
        {tasks.map((task) => {
          const kind = task.done ? "archive" : task.locked ? "locked" : "main";
          return (
            <li key={task.id} className={`is-${kind}`}>
              <QuestPinIcon kind={kind} emoji={task.emoji} size={38} />
              <span className="quest-task-text">
                <strong>{task.title}</strong>
                <span>{task.text}</span>
              </span>
              {kind === "main" ? (
                <a className="quest-task-go" href={hrefFor({ name: "questMarket" })}>
                  На Рынок
                </a>
              ) : null}
            </li>
          );
        })}
        {market.told
          ? gnomeFriends.map((friend) => {
              const found = friendsFound.includes(friend.id);
              const kind = found ? "archive" : "side";
              return (
                <li key={friend.id} className={`is-${kind}`}>
                  <QuestPinIcon kind={kind} emoji={friend.emoji} size={38} />
                  <span className="quest-task-text">
                    <strong>{friend.title}</strong>
                    <small style={{ color: found ? undefined : markerMeta.side.color }}>
                      {gnomeTexts.tasksTitle} · {friend.district}
                    </small>
                    <span>
                      {found ? "Найден. Чат открыт." : `Гном ${friend.polish}, остановка ${friend.stop}.`}
                    </span>
                  </span>
                  {found ? null : (
                    <a className="quest-task-go" href={hrefFor({ name: "questMap" })}>
                      На карту
                    </a>
                  )}
                </li>
              );
            })
          : null}
        {!open || isMarketDone(market) ? (
          <li className="is-locked">
            <QuestPinIcon kind="locked" emoji="🔒" size={38} />
            <span className="quest-task-text">
              <strong>{tasksNext.title}</strong>
              <span>{tasksNext.text}</span>
            </span>
          </li>
        ) : null}
      </ul>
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
        <a className="tg-icon-btn" href={hrefFor({ name: "quest" })} aria-label="К доске">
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
