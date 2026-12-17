import { useEffect, useRef, useState, type FormEvent } from "react";
import type { CipherGame, DoorsGame, PasswordGame } from "../../config/questPupils";
import { sfxRustle } from "../../lib/sfx";
import { ChatAvatar } from "./ChatAvatar";

export type Face = { name: string; photo: null; emoji: string; color: string };

export function Say({ face, text }: { face: Face; text: string }) {
  return (
    <div className="pp-say">
      <ChatAvatar contact={face} size={34} />
      <p>{text}</p>
    </div>
  );
}

type LessonProps<G> = { game: G; face: Face; onDone: () => void };

/** A step is won: his line, then a button on to the next one. */
function Won({ face, text, onNext, last }: { face: Face; text: string; onNext: () => void; last: boolean }) {
  return (
    <>
      <Say face={face} text={text} />
      {last ? null : (
        <button type="button" className="pp-go" onClick={onNext}>
          Дальше
        </button>
      )}
    </>
  );
}

/* ---------- Даник: the doors that are not there ---------- */

type Corner = "tl" | "tr" | "br" | "bl";
const CORNERS: Corner[] = ["tl", "tr", "br", "bl"];
const CORNER_NAMES: Record<Corner, string> = {
  tl: "Левый верхний угол",
  tr: "Правый верхний угол",
  br: "Правый нижний угол",
  bl: "Левый нижний угол",
};
const TAPS = 7;
const HOLD_MS = 1300;

export function DoorsLesson({ game: g, face, onDone }: LessonProps<DoorsGame>) {
  const [level, setLevel] = useState(0);
  const [open, setOpen] = useState(false);
  const [taps, setTaps] = useState(0);
  const [path, setPath] = useState<Corner[]>([]);
  const [misses, setMisses] = useState(0);
  const [holding, setHolding] = useState(false);
  const holdTimer = useRef<number | null>(null);
  const L = g.levels[level];
  const last = level === g.levels.length - 1;

  useEffect(() => () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
  }, []);

  const win = () => {
    setOpen(true);
    setHolding(false);
    sfxRustle();
    if (last) onDone();
  };
  const miss = () => {
    if (!open) setMisses((n) => n + 1);
  };
  const next = () => {
    setLevel((n) => n + 1);
    setOpen(false);
    setTaps(0);
    setPath([]);
    setMisses(0);
  };

  const tapVersion = () => {
    if (open) return;
    if (L.kind !== "taps") return miss();
    const n = taps + 1;
    setTaps(n);
    if (n >= TAPS) win();
  };

  const tapCorner = (corner: Corner) => {
    if (open) return;
    if (L.kind !== "corners") {
      // the corner held too briefly is counted by endHold
      if (!(L.kind === "hold" && corner === "tr")) miss();
      return;
    }
    const want = CORNERS[path.length];
    if (corner !== want) {
      setPath([]);
      miss();
      return;
    }
    const done = [...path, corner];
    setPath(done);
    if (done.length === CORNERS.length) win();
  };

  const startHold = (corner: Corner) => {
    if (open || L.kind !== "hold" || corner !== "tr") return;
    setHolding(true);
    holdTimer.current = window.setTimeout(win, HOLD_MS);
  };
  const endHold = () => {
    if (!holding) return;
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHolding(false);
    miss();
  };

  const left = TAPS - taps;
  return (
    <>
      <Say key={`ask-${level}`} face={face} text={L.ask} />
      <div
        className={`pl-safe${open ? " is-open" : ""}`}
        onClick={(event) => {
          if (event.target === event.currentTarget) miss();
        }}
      >
        <span className="pl-safe-lock" aria-hidden="true" onClick={miss}>
          {open ? "🔓" : "🔒"}
        </span>
        <strong onClick={miss}>{open ? "Открыто" : "Доступ закрыт"}</strong>
        <small className="pl-safe-level">
          Сейф {level + 1} из {g.levels.length}
        </small>
        {L.kind === "taps" && taps >= 3 && !open ? (
          <span className="pl-safe-toast" role="status">
            Ещё {left} {left === 1 ? "нажатие" : left < 5 ? "нажатия" : "нажатий"}…
          </span>
        ) : null}
        {CORNERS.map((corner) => (
          <button
            key={corner}
            type="button"
            className={`pl-corner is-${corner}${path.includes(corner) ? " is-lit" : ""}${holding && corner === "tr" ? " is-holding" : ""}`}
            aria-label={CORNER_NAMES[corner]}
            onClick={() => tapCorner(corner)}
            onPointerDown={() => startHold(corner)}
            onPointerUp={endHold}
            onPointerLeave={endHold}
            onContextMenu={(event) => event.preventDefault()}
          />
        ))}
        <button type="button" className="pl-safe-version" onClick={tapVersion}>
          {g.version}
        </button>
      </div>
      {!open && misses >= g.missesToHint ? <Say face={face} text={L.hint} /> : null}
      {open ? <Won face={face} text={L.win} onNext={next} last={last} /> : null}
    </>
  );
}

/* ---------- Гоша: his cipher ---------- */

const plainWord = (text: string) => text.toLocaleUpperCase("ru").replace(/Ё/g, "Е").replace(/\s+/g, "");

/** Each letter as row·place on the phone keyboard; a word gap as a slash. */
export function encode(rows: string[], text: string): string[] {
  return [...text].map((letter) => {
    if (letter === " ") return "/";
    const row = rows.findIndex((r) => r.includes(letter));
    return `${row + 1}·${rows[row].indexOf(letter) + 1}`;
  });
}

/** Her codes back to letters: the first digit is the row, the rest the place. */
function decode(rows: string[], typed: string): string {
  return typed
    .split(/[\s,/]+/)
    .map((token) => token.replace(/\D/g, ""))
    .filter(Boolean)
    .map((digits) => rows[Number(digits[0]) - 1]?.[Number(digits.slice(1)) - 1] ?? "?")
    .join("");
}

export function CipherLesson({ game: g, face, onDone }: LessonProps<CipherGame>) {
  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState("");
  const [won, setWon] = useState(false);
  const [missed, setMissed] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const S = g.steps[step];
  const last = step === g.steps.length - 1;
  const [left, setLeft] = useState(S.seconds ?? 0);
  const timeUp = S.kind === "timed" && left <= 0 && !won;

  useEffect(() => {
    if (S.kind !== "timed" || won || left <= 0) return;
    const timer = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [S.kind, won, left]);

  const check = (event: FormEvent) => {
    event.preventDefault();
    if (won || timeUp || !typed.trim()) return;
    const right = S.kind === "write" ? decode(g.rows, typed) === plainWord(S.text) : plainWord(typed) === plainWord(S.text);
    if (right) {
      setWon(true);
      setMissed(null);
      sfxRustle();
      if (last) onDone();
      return;
    }
    setMissed(g.miss[misses % g.miss.length]);
    setMisses((n) => n + 1);
  };
  const next = () => {
    const n = step + 1;
    setStep(n);
    setTyped("");
    setWon(false);
    setMissed(null);
    setLeft(g.steps[n].seconds ?? 0);
  };
  const again = () => {
    setTyped("");
    setMissed(null);
    setLeft(S.seconds ?? 0);
  };

  return (
    <>
      <Say key={`ask-${step}`} face={face} text={S.ask} />
      <div className="pl-keys" aria-label="Шпаргалка: клавиатура телефона">
        {g.rows.map((row, r) => (
          <div key={row}>
            <b>{r + 1}</b>
            {[...row].map((letter, i) => (
              <span key={letter}>
                {letter}
                <i>{i + 1}</i>
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="pl-cipher">
        {S.kind === "write" ? (
          <p className="pl-word">{S.text}</p>
        ) : (
          <p className="pl-codes">
            {encode(g.rows, S.text).map((code, i) => (
              <span key={i} className={code === "/" ? "is-gap" : undefined}>
                {code}
              </span>
            ))}
          </p>
        )}
        {S.kind === "timed" ? (
          <p className={`pl-timer${left <= 15 ? " is-low" : ""}`} role="timer">
            {Math.floor(Math.max(left, 0) / 60)}:{String(Math.max(left, 0) % 60).padStart(2, "0")}
          </p>
        ) : null}
        <form className="pl-answer" onSubmit={check}>
          <input
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder={S.kind === "write" ? "Например: 3·6 2·7" : "Что тут написано?"}
            aria-label={S.kind === "write" ? "Шифр" : "Ответ"}
            autoComplete="off"
            autoCapitalize={S.kind === "write" ? "off" : "characters"}
            spellCheck={false}
            disabled={won || timeUp}
          />
          <button type="submit" disabled={won || timeUp}>
            Проверить
          </button>
        </form>
      </div>
      {missed && !won ? <Say key={`${missed}-${misses}`} face={face} text={missed} /> : null}
      {timeUp ? (
        <>
          <Say face={face} text={g.timeUp} />
          <button type="button" className="pp-go" onClick={again}>
            Ещё раз
          </button>
        </>
      ) : null}
      {won ? <Won face={face} text={S.win} onNext={next} last={last} /> : null}
    </>
  );
}

/* ---------- Кароль: a password is a person ---------- */

const plainPassword = (text: string) => text.toLocaleLowerCase("pl").replace(/\s+/g, "");

export function PasswordLesson({ game: g, face, onDone }: LessonProps<PasswordGame>) {
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [tries, setTries] = useState(g.tries);
  const [over, setOver] = useState<"guessed" | "shown" | null>(null);
  const [missed, setMissed] = useState<string | null>(null);
  const P = g.profiles[index];
  const last = index === g.profiles.length - 1;

  const finish = (how: "guessed" | "shown") => {
    setOver(how);
    setMissed(null);
    if (how === "guessed") sfxRustle();
    if (last) onDone();
  };
  const check = (event: FormEvent) => {
    event.preventDefault();
    if (over || !typed.trim()) return;
    if (plainPassword(typed) === P.answer) return finish("guessed");
    const n = tries - 1;
    setTries(n);
    if (n <= 0) return finish("shown");
    setMissed(g.miss[(g.tries - n - 1) % g.miss.length]);
  };
  const next = () => {
    setIndex((n) => n + 1);
    setTyped("");
    setTries(g.tries);
    setOver(null);
    setMissed(null);
  };

  return (
    <>
      <div className="pl-profile">
        <header>
          <span aria-hidden="true">{P.emoji}</span>
          <span>
            <strong>{P.name}</strong>
            <small>{P.about}</small>
          </span>
          <em>
            {index + 1} / {g.profiles.length}
          </em>
        </header>
        <ul>
          {P.posts.map((post) => (
            <li key={post}>{post}</li>
          ))}
        </ul>
        <form className="pl-answer" onSubmit={check}>
          <input
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder="Его пароль"
            aria-label="Пароль"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            disabled={Boolean(over)}
          />
          <button type="submit" disabled={Boolean(over)}>
            Войти
          </button>
        </form>
        <p className="pl-tries">
          {over === "guessed" ? "Вход выполнен ✓" : over === "shown" ? "Попытки кончились" : `Попыток: ${tries}`}
        </p>
      </div>
      {missed && !over ? <Say key={`${missed}-${tries}`} face={face} text={missed} /> : null}
      {over ? <Won face={face} text={P.reveal} onNext={next} last={last} /> : null}
    </>
  );
}
