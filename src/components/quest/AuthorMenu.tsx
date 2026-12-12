import { useEffect, useState } from "react";
import {
  currentMoment,
  jumpTo,
  moments,
  readSave,
  resetQuest,
  restoreSave,
  saveMoment,
  type Save,
} from "../../lib/questMoments";
import "../../styles/quest-author.css";

const STATUS_PAGE = "/docs/quest/status.html";

const timeOf = (save: Save) =>
  new Date(save.at).toLocaleString("ru", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

/**
 * For the author only: jumps to any moment of the quest, saves and the reset.
 * App loads it on the local dev server; the site build does not contain it.
 */
export function AuthorMenu({ inPrologue }: { inPrologue: boolean }) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        className="author-tab"
        aria-label="Меню автора (только для тебя)"
        onClick={() => setOpen(true)}
      >
        ☰
      </button>
    );
  }
  return <Panel inPrologue={inPrologue} onClose={() => setOpen(false)} />;
}

function Panel({ inPrologue, onClose }: { inPrologue: boolean; onClose: () => void }) {
  const [current] = useState(() => (inPrologue ? 0 : Math.max(currentMoment(), 1)));
  const [own, setOwn] = useState<Save>();
  const [undo, setUndo] = useState<Save>();
  const [error, setError] = useState(false);

  const attempt = (action: Promise<unknown>) => {
    action.catch(() => setError(true));
  };

  useEffect(() => {
    Promise.all([readSave("own"), readSave("undo")]).then(
      ([savedOwn, savedUndo]) => {
        setOwn(savedOwn);
        setUndo(savedUndo);
      },
      () => setError(true),
    );
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const next = current + 1;

  return (
    <div className="author-menu" role="dialog" aria-label="Меню автора">
      <header>
        <h2>Меню автора</h2>
        <button type="button" autoFocus aria-label="Закрыть" onClick={onClose}>
          ✕
        </button>
      </header>

      {next < moments.length ? (
        <button type="button" className="is-main" onClick={() => attempt(jumpTo(next))}>
          Пропустить и дальше →
        </button>
      ) : null}

      <h3>Перейти к моменту</h3>
      <ol>
        {moments.map((moment, i) => (
          <li key={moment.id}>
            <button
              type="button"
              aria-current={i === current ? "step" : undefined}
              onClick={() => attempt(jumpTo(i))}
            >
              {moment.title}
            </button>
          </li>
        ))}
      </ol>

      <h3>Сохранения</h3>
      <button type="button" onClick={() => attempt(saveMoment("own").then(setOwn))}>
        Запомнить этот момент
      </button>
      {own ? (
        <button type="button" onClick={() => attempt(restoreSave("own"))}>
          Вернуться к нему
          <small>
            {own.title}, {timeOf(own)}
          </small>
        </button>
      ) : null}
      {undo ? (
        <button type="button" onClick={() => attempt(restoreSave("undo"))}>
          Отменить последний переход
          <small>
            {undo.title}, {timeOf(undo)}
          </small>
        </button>
      ) : null}

      <h3>Ещё</h3>
      <a href={STATUS_PAGE} target="_blank" rel="noreferrer">
        Где мы сейчас ↗
      </a>
      <button type="button" onClick={() => attempt(resetQuest())}>
        Начать всё сначала
      </button>
      {error ? <p role="alert">Не получилось. Обнови страницу и попробуй ещё раз.</p> : null}
    </div>
  );
}
