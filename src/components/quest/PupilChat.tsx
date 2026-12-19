import { useState } from "react";
import { resumeLesson, type Pupil } from "../../config/questPupils";
import { notebook } from "../../lib/questPupils";
import type { PupilState } from "../../storage/questPupils";
import "../../styles/quest-pupils.css";

/** Before the lesson there is only one thing to answer him: let us begin. */
export function PupilLessonStart({ pupil, state, busy, onStart }: { pupil: Pupil; state: PupilState; busy: boolean; onStart: () => void }) {
  return (
    <div className="pp-start">
      <button type="button" className="pp-go" disabled={busy} onClick={onStart}>
        {state.step === undefined ? pupil.game.start : resumeLesson}
      </button>
    </div>
  );
}

/** Her notebook of questions: new ones on top, the asked ones crossed out below. */
export function PupilNotebook({
  pupil,
  state,
  busy,
  onAsk,
}: {
  pupil: Pupil;
  state: PupilState;
  busy: boolean;
  onAsk: (text: string) => void;
}) {
  const [open, setOpen] = useState(true);
  const lines = notebook(pupil, state);
  const fresh = lines.filter((line) => !line.asked).length;
  return (
    <div className="pp-notebook">
      <button
        type="button"
        className="pp-notebook-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <i aria-hidden="true">📒</i>
        <span>Блокнот</span>
        {fresh ? <em>{fresh}</em> : null}
        <i aria-hidden="true">{open ? "▾" : "▸"}</i>
      </button>
      {open ? (
        <ul className="pp-page" aria-label="Вопросы из блокнота">
          {lines.map((line) => (
            <li key={line.id}>
              <button
                type="button"
                className={[
                  line.asked ? "is-asked" : "is-new",
                  line.fromBoard ? "from-board" : "",
                ].join(" ")}
                disabled={busy || line.asked}
                onClick={() => onAsk(line.ask)}
              >
                {line.ask}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
