import { useState } from "react";
import { OreshekGuide } from "../components/quest/Oreshek";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { QuestPinIcon } from "../components/quest/QuestPin";
import { questPoints } from "../config/quest";
import { markerMeta } from "../config/questMarkers";
import { hrefFor } from "../hooks/useRoute";
import { useTicker } from "../hooks/useTicker";
import { byPriority, formatLeft, pinEmoji, pointStatus, questProgress } from "../lib/questStatus";
import { readQuestDone, writeQuestDone } from "../storage/quest";

/** All quest tasks, most important first; done marks are shared with the map. */
export function QuestTasksScreen() {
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
        <a className="tg-icon-btn" href={hrefFor({ name: "quest" })} aria-label="К карте">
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
