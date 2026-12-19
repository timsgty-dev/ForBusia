import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { CipherGame, DoorsGame, PasswordGame, PasswordProfile } from "../../config/questPupils";
import {
  sfxBubble,
  sfxCount,
  sfxLocked,
  sfxRustle,
  sfxSelect,
  sfxSparkle,
  sfxSuccess,
  sfxTap,
  sfxThud,
  sfxTick,
} from "../../lib/sfx";
import { ChatAvatar } from "./ChatAvatar";
import { PupilPhoto } from "./PupilPhotos";
import { NoHandleDoor, SafeDoor, type Corner } from "./PupilSafe";

export type Face = { name: string; photo: null; emoji: string; color: string };

/** His lines one after another, as he types them. A tap shows the rest at once. */
export function Talk({ face, lines, children }: { face: Face; lines: string[]; children: ReactNode }) {
  const [shown, setShown] = useState(0);
  const end = useRef<HTMLDivElement>(null);
  const over = shown >= lines.length;

  useEffect(() => {
    if (over) return;
    // time to read the line before this one
    const pause = shown ? 650 + Math.min(1500, lines[shown - 1].length * 20) : 500;
    const timer = window.setTimeout(() => {
      setShown(shown + 1);
      sfxBubble();
    }, pause);
    return () => window.clearTimeout(timer);
  }, [shown, over, lines]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [shown]);

  return (
    <div className="pp-talk" onClick={() => setShown(lines.length)}>
      <div className="pp-talk-lines" aria-live="polite">
        {lines.slice(0, shown).map((text) => (
          <div key={text} className="pp-say">
            <ChatAvatar contact={face} size={34} />
            <p>{text}</p>
          </div>
        ))}
      </div>
      {over ? (
        children
      ) : (
        <div className="pp-say" aria-hidden="true">
          <ChatAvatar contact={face} size={34} />
          <p className="pp-dots">
            <i />
            <i />
            <i />
          </p>
        </div>
      )}
      <div ref={end} />
    </div>
  );
}

/** He stands at the top of the lesson; a new line takes the place of the last one. */
function Speaker({ face, text }: { face: Face; text: string }) {
  return (
    <div className="pp-say is-speaker" aria-live="polite">
      <ChatAvatar contact={face} size={44} />
      <p key={text}>{text}</p>
    </div>
  );
}

function Next({ onClick }: { onClick: () => void }) {
  return (
    <div className="pl-foot">
      <button type="button" className="pp-go" onClick={onClick}>
        Дальше
      </button>
    </div>
  );
}

/** One step of a lesson. onWin saves it at once, onNext goes on when she is ready. */
type StepProps<G> = { game: G; face: Face; step: number; onWin: () => void; onNext: () => void };

/* ---------- Даник: the doors that are not there ---------- */

const CORNERS: Corner[] = ["tl", "tr", "br", "bl"];
const CORNER_NAMES: Record<Corner, string> = {
  tl: "Левый верхний угол",
  tr: "Правый верхний угол",
  br: "Правый нижний угол",
  bl: "Левый нижний угол",
};
const TAPS = 7;
const HOLD_MS = 1300;

export function DoorsStep({ game: g, face, step, onWin, onNext }: StepProps<DoorsGame>) {
  const L = g.levels[step];
  const inner = g.levels[step + 1];
  const [open, setOpen] = useState(false);
  const [taps, setTaps] = useState(0);
  const [path, setPath] = useState<Corner[]>([]);
  const [misses, setMisses] = useState(0);
  const [holding, setHolding] = useState(false);
  const holdTimer = useRef<number | null>(null);
  const hinted = !open && misses >= g.missesToHint;

  const stopTimer = () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
  };
  useEffect(() => stopTimer, []);

  const win = () => {
    holdTimer.current = null;
    setOpen(true);
    setHolding(false);
    sfxThud(0.1);
    sfxThud(0.45);
    sfxSparkle(0.8);
    onWin();
  };
  const miss = () => {
    if (open) return;
    setMisses((n) => n + 1);
    sfxLocked();
  };

  const tapVersion = () => {
    if (L.kind !== "taps") return miss();
    const n = taps + 1;
    setTaps(n);
    sfxCount(n - 1);
    if (n >= TAPS) win();
  };

  const tapCorner = (corner: Corner) => {
    // a press that was too short is counted by endHold
    if (L.kind === "hold" && corner === "tr") return;
    if (L.kind !== "corners") return miss();
    if (corner !== CORNERS[path.length]) {
      setPath([]);
      return miss();
    }
    const done = [...path, corner];
    setPath(done);
    sfxCount(done.length * 2);
    if (done.length === CORNERS.length) win();
  };

  const startHold = (corner: Corner) => {
    if (holdTimer.current || L.kind !== "hold" || corner !== "tr") return;
    setHolding(true);
    sfxTick(true);
    holdTimer.current = window.setTimeout(win, HOLD_MS);
  };
  const endHold = () => {
    if (!holdTimer.current) return;
    stopTimer();
    setHolding(false);
    miss();
  };

  const left = TAPS - taps;
  const look = [
    "pl-safe",
    `is-${L.kind}`,
    step ? "from-inside" : "",
    open ? "is-open" : "",
    holding ? "is-holding" : "",
    hinted ? "is-hinted" : "",
  ];
  return (
    <>
      <Speaker face={face} text={open ? L.win : hinted ? L.hint : L.ask} />
      <div className="pl-stage">
        <div className={look.join(" ")}>
          <div className="pl-inside">{inner ? <SafeDoor index={step + 1} kind={inner.kind} /> : <NoHandleDoor />}</div>
          <div className="pl-door" onClick={miss}>
            {/* a new key on every miss: the door shakes again */}
            <div key={misses} className={misses && !open ? "is-shaken" : undefined}>
              <SafeDoor index={step} kind={L.kind} lit={path} />
              <span className="pl-safe-version">{g.version}</span>
            </div>
          </div>
          {open ? null : (
            <>
              {CORNERS.map((corner) => (
                <button
                  key={corner}
                  type="button"
                  className={`pl-corner is-${corner}`}
                  aria-label={CORNER_NAMES[corner]}
                  onClick={() => tapCorner(corner)}
                  onPointerDown={() => startHold(corner)}
                  onPointerUp={endHold}
                  onPointerLeave={endHold}
                  onPointerCancel={endHold}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") startHold(corner);
                  }}
                  onKeyUp={endHold}
                  onBlur={endHold}
                  onContextMenu={(event) => event.preventDefault()}
                />
              ))}
              <button type="button" className="pl-plate" aria-label={g.version} onClick={tapVersion} />
            </>
          )}
          {L.kind === "taps" && taps >= 3 && !open ? (
            <span className="pl-safe-toast" role="status">
              Ещё {left} {left === 1 ? "нажатие" : "нажатия"}…
            </span>
          ) : null}
        </div>
      </div>
      {/* its place is kept, so that the safe does not jump when it opens */}
      <div className="pl-foot-place">{open ? <Next onClick={onNext} /> : null}</div>
    </>
  );
}

/* ---------- Гоша: his cipher ---------- */

type Cell = { letter: string; row: number; place: number };
type Filled = { value: string; state: "new" | "right" | "wrong" } | null;

/** The letters of the phrase with their places on the keyboard, word by word. */
function cipherWords(rows: string[], text: string): Cell[][] {
  return text.split(" ").map((word) =>
    [...word].map((letter) => {
      const row = rows.findIndex((r) => r.includes(letter));
      return { letter, row: row + 1, place: rows[row].indexOf(letter) + 1 };
    }),
  );
}

const codeOf = (cell: Cell) => `${cell.row}·${cell.place}`;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function CipherStep({ game: g, face, step, onWin, onNext }: StepProps<CipherGame>) {
  const S = g.steps[step];
  const words = cipherWords(g.rows, S.text);
  const cells = words.flat();
  const writing = S.kind === "write";
  const timed = S.kind === "timed";

  const [filled, setFilled] = useState<Filled[]>(() => cells.map(() => null));
  /** The row she has picked for the letter she is writing in cipher, 0 — none yet. */
  const [row, setRow] = useState(0);
  const [misses, setMisses] = useState(0);
  const [won, setWon] = useState(false);
  const [touched, setTouched] = useState(false);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [left, setLeft] = useState(S.seconds ?? 0);
  const [again, setAgain] = useState(false);

  const wrong = filled.some((f) => f?.state === "wrong");
  const waiting = timed && endAt === null;
  const timeUp = timed && !waiting && left <= 0 && !won;
  const idle = won || timeUp || waiting || wrong;
  const cursor = filled.findIndex((f) => !f);
  // no numbers on the keys in the exam, until the time has run out once
  const numbered = !timed || timeUp || again;

  useEffect(() => {
    if (endAt === null || won) return;
    const timer = window.setInterval(() => setLeft(Math.max(0, Math.ceil((endAt - Date.now()) / 1000))), 250);
    return () => window.clearInterval(timer);
  }, [endAt, won]);

  // the wrong ones stay red for a moment, then he wipes them off
  useEffect(() => {
    if (!wrong) return;
    const timer = window.setTimeout(
      () => setFilled((all) => all.map((f) => (f?.state === "wrong" ? null : f))),
      900,
    );
    return () => window.clearTimeout(timer);
  }, [wrong]);

  const put = (value: string) => {
    if (idle || cursor < 0) return;
    setTouched(true);
    const now = filled.map((f, i): Filled => (i === cursor ? { value, state: "new" } : f));
    if (now.some((f) => !f)) {
      sfxTap();
      setFilled(now);
      return;
    }
    const judged = now.map((f, i): Filled => {
      const good = f?.value === (writing ? codeOf(cells[i]) : cells[i].letter);
      return { value: f?.value ?? "", state: good ? "right" : "wrong" };
    });
    setFilled(judged);
    if (judged.every((f) => f?.state === "right")) {
      setWon(true);
      sfxSuccess();
      onWin();
    } else {
      setMisses((n) => n + 1);
      sfxLocked();
    }
  };
  const erase = () => {
    if (idle) return;
    if (row) return setRow(0);
    const last = filled.map((f) => f?.state === "new").lastIndexOf(true);
    if (last < 0) return;
    sfxTap();
    setFilled(filled.map((f, i) => (i === last ? null : f)));
  };
  const pick = (n: number) => {
    if (!row) {
      sfxTap();
      return setRow(n);
    }
    put(`${row}·${n}`);
    setRow(0);
  };
  const start = () => {
    const seconds = S.seconds ?? 0;
    if (timeUp) setAgain(true);
    setFilled(cells.map(() => null));
    setMisses(0);
    setLeft(seconds);
    setEndAt(Date.now() + seconds * 1000);
    sfxSelect();
  };

  // a computer has a keyboard of its own
  const onKey = useRef<(event: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    onKey.current = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || writing) return;
      if (event.key === "Backspace") return erase();
      const letter = event.key.toLocaleUpperCase("ru").replace("Ё", "Е");
      if (letter.length === 1 && g.rows.some((r) => r.includes(letter))) put(letter);
    };
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey.current(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  const litRow = writing ? row : S.kind === "read" && cursor >= 0 ? cells[cursor].row : 0;
  const line = won ? S.win : timeUp ? g.timeUp : misses ? g.miss[(misses - 1) % g.miss.length] : again ? g.timeUp : S.ask;
  const starts = words.map((_, w) => words.slice(0, w).flat().length);

  return (
    <>
      <Speaker face={face} text={line} />
      <div className={`pl-sheet${waiting ? " is-covered" : ""}`}>
        {timed ? (
          <p className={`pl-timer${left <= 15 && !won ? " is-low" : ""}`} role="timer">
            {clock(left)}
          </p>
        ) : null}
        <div className={`pl-words${words.length === 1 ? " is-big" : ""}`} aria-hidden={waiting}>
          {words.map((word, w) => (
            <div key={w} className="pl-word">
              {word.map((cell, k) => {
                const i = starts[w] + k;
                const f = filled[i];
                const now = i === cursor && !idle;
                const typed = f?.value ?? (now && row ? `${row}·` : "");
                return (
                  <span key={i} className={`pl-cell${now ? " is-now" : ""}${f ? ` is-${f.state}` : ""}`}>
                    <em>{writing ? typed : codeOf(cell)}</em>
                    <b>{writing ? cell.letter : typed}</b>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
        {waiting || timeUp ? (
          <button type="button" className="pp-go" onClick={start}>
            {waiting ? g.go : "Ещё раз"}
          </button>
        ) : null}
      </div>

      <div className="pl-keys">
        {g.rows.map((letters, r) => (
          <div key={letters} className={litRow === r + 1 ? "is-lit" : undefined}>
            <b>{r + 1}</b>
            {[...letters].map((letter, i) => {
              const number = numbered ? <i>{i + 1}</i> : null;
              if (writing) {
                return (
                  <span key={letter}>
                    {letter}
                    {number}
                  </span>
                );
              }
              return (
                <button
                  key={letter}
                  type="button"
                  className={step === 0 && !touched && letter === "Т" ? "is-demo" : undefined}
                  aria-label={letter}
                  disabled={idle}
                  onClick={() => put(letter)}
                >
                  {letter}
                  {number}
                </button>
              );
            })}
          </div>
        ))}
        {writing ? null : (
          <button type="button" className="pl-erase" aria-label="Стереть" disabled={idle} onClick={erase}>
            ⌫
          </button>
        )}
      </div>

      {writing && !won ? (
        <div className="pl-pad">
          <span>{row ? `Ряд ${row}. Теперь место в ряду` : "Номер ряда"}</span>
          <div>
            {Array.from({ length: row ? g.rows[row - 1].length : g.rows.length }, (_, i) => (
              <button key={i} type="button" disabled={idle} onClick={() => pick(i + 1)}>
                {i + 1}
              </button>
            ))}
            <button type="button" className="is-erase" aria-label="Стереть" disabled={idle} onClick={erase}>
              ⌫
            </button>
          </div>
        </div>
      ) : null}
      {won ? <Next onClick={onNext} /> : null}
    </>
  );
}

/* ---------- Кароль: a password is a person ---------- */

const plainPassword = (text: string) => text.toLocaleLowerCase("pl").replace(/\s+/g, "");
const ZOOM = 2.4;

/** The photo in full: a tap brings it closer, then a finger moves it. */
function PhotoViewer({ post, onClose }: { post: PasswordProfile["posts"][number]; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const [near, setNear] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const dialog = box.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const spot = (event: { clientX: number; clientY: number; currentTarget: Element }) => {
    const r = event.currentTarget.getBoundingClientRect();
    const percent = (v: number) => Math.min(100, Math.max(0, v * 100));
    return { x: percent((event.clientX - r.left) / r.width), y: percent((event.clientY - r.top) / r.height) };
  };
  return (
    <dialog
      ref={box}
      className="pl-viewer"
      aria-label={post.text}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) box.current?.close();
      }}
    >
      <button
        type="button"
        className={`pl-viewer-photo${near ? " is-near" : ""}`}
        aria-label={near ? "Отдалить фото" : "Приблизить фото"}
        onClick={(event) => {
          sfxTap();
          // pressed from the keyboard, it has no place to aim at
          setNear(near ? null : event.detail ? spot(event) : { x: 50, y: 50 });
        }}
        onPointerMove={(event) => {
          if (near) setNear(spot(event));
        }}
      >
        <span style={near ? { transform: `scale(${ZOOM})`, transformOrigin: `${near.x}% ${near.y}%` } : undefined}>
          {post.photo ? <PupilPhoto id={post.photo} /> : null}
        </span>
      </button>
      <p>{post.text}</p>
      <small>{near ? "Веди пальцем по фото. Нажми, чтобы отдалить." : "Нажми на место, которое хочешь рассмотреть."}</small>
      <button type="button" className="pp-go" onClick={() => box.current?.close()}>
        Закрыть
      </button>
    </dialog>
  );
}

export function PasswordStep({ game: g, face, step, onWin, onNext }: StepProps<PasswordGame>) {
  const P = g.profiles[step];
  const answer = P.parts.map((part) => part.text).join("");
  const [typed, setTyped] = useState("");
  const [tries, setTries] = useState(g.tries);
  const [over, setOver] = useState<"guessed" | "shown" | null>(null);
  const [line, setLine] = useState(P.ask);
  /** The parts of the password he has given a hint about. */
  const [hinted, setHinted] = useState<number[]>([]);
  const [photo, setPhoto] = useState<number | null>(null);
  /** The posts with a clue, ringed with his red pen. */
  const ringed = P.parts.filter((_, i) => over || hinted.includes(i)).map((part) => part.post);

  const finish = (how: "guessed" | "shown") => {
    setOver(how);
    setLine(P.reveal);
    if (how === "guessed") sfxSuccess();
    else sfxRustle();
    onWin();
  };
  const check = (event: FormEvent) => {
    event.preventDefault();
    const value = plainPassword(typed);
    if (over || !value) return;
    if (value === answer) return finish("guessed");
    sfxLocked();
    if (/[а-яё]/.test(value)) return setLine(g.latin);
    const missing = P.parts.map((_, i) => i).filter((i) => !value.includes(P.parts[i].text));
    if (!missing.length && value.length === answer.length) return setLine(g.order);
    const n = tries - 1;
    setTries(n);
    if (n <= 0) return finish("shown");
    const about = missing.find((i) => !hinted.includes(i)) ?? missing[0];
    if (about === undefined) return setLine(g.miss);
    setHinted([...hinted, about]);
    const { hint } = P.parts[about];
    setLine(missing.length < P.parts.length ? `${g.half} ${hint}` : hint);
  };

  return (
    <>
      <Speaker face={face} text={line} />
      <div className="pl-profile">
        <header>
          <span aria-hidden="true">{P.emoji}</span>
          <span>
            <strong>{P.name}</strong>
            <small>{P.about}</small>
          </span>
        </header>
        <ul>
          {P.posts.map((post, i) => (
            <li key={post.text} className={ringed.includes(i) ? "is-ringed" : undefined}>
              {post.photo ? (
                <button type="button" onClick={() => setPhoto(i)}>
                  <PupilPhoto id={post.photo} />
                  <span>{post.text}</span>
                </button>
              ) : (
                <p>{post.text}</p>
              )}
            </li>
          ))}
        </ul>
        <form className="pl-answer" onSubmit={check}>
          <input
            value={over ? answer : typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder="Пароль"
            aria-label="Пароль"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            enterKeyHint="go"
            spellCheck={false}
            disabled={Boolean(over)}
          />
          <button type="submit" disabled={Boolean(over) || !typed.trim()}>
            Войти
          </button>
        </form>
        <p className={`pl-tries${over === "guessed" ? " is-in" : ""}`} role="status">
          {over === "guessed"
            ? "Вход выполнен ✓"
            : over === "shown"
              ? "Попытки кончились. Пароль был такой"
              : `Осталось попыток: ${tries}`}
        </p>
      </div>
      {over ? <Next onClick={onNext} /> : null}
      {photo !== null ? <PhotoViewer post={P.posts[photo]} onClose={() => setPhoto(null)} /> : null}
    </>
  );
}
