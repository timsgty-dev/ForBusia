import { useState } from "react";
import "../../styles/quest-reset.css";

const PREFIX = "kotik.quest.";

function resetQuest() {
  Object.keys(window.localStorage)
    .filter((key) => key.startsWith(PREFIX))
    .forEach((key) => window.localStorage.removeItem(key));
  window.location.hash = "/";
  // a reload also clears what the screens remember in memory
  window.location.reload();
}

/**
 * For the author only: takes the quest back to the very beginning.
 * App loads it on the local dev server; the site build does not contain it.
 */
export function QuestReset() {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button
        type="button"
        className="quest-reset-tab"
        aria-label="Сбросить квест (только для тебя)"
        onClick={() => setAsking(true)}
      >
        ↺
      </button>
    );
  }
  return (
    <div className="quest-reset" role="dialog" aria-label="Сброс квеста">
      <p>Начать квест с начала? Снимок, чат и задания сотрутся.</p>
      <button type="button" className="is-danger" onClick={resetQuest}>
        Сбросить
      </button>
      <button type="button" autoFocus onClick={() => setAsking(false)}>
        Отмена
      </button>
    </div>
  );
}
