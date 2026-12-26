import { useEffect, useRef, useState, type ReactNode } from "react";
import { OreshekSprite } from "../components/quest/OreshekSprite";
import { City, DrownSea, InkCat, Seal } from "../components/quest/SiegeCanvas";
import { preloadSiegeFilm, SiegeFilm } from "../components/quest/lazyFilms";
import { SiegeCipher } from "../components/quest/SiegeCipher";
import { SiegeGuard } from "../components/quest/SiegeGuard";
import { SiegeLock } from "../components/quest/SiegeLock";
import { SiegeMeet } from "../components/quest/SiegeMeet";
import { SiegeHaunt } from "../components/quest/SiegeHaunt";
import { SiegeInside } from "../components/quest/SiegeInside";
import { questCinema } from "../config/questCinema";
import { gnomeContacts } from "../config/questGnomes";
import { siege as t, siegeRules } from "../config/questSiege";
import { navigate } from "../hooks/useRoute";
import { useTicker } from "../hooks/useTicker";
import { prepareTrack } from "../lib/siege/ambience";
import { catOpensAt, goshaCipher, isSiegeOpen, sealOpensAt } from "../lib/questSiege";
import { silenceQuestMusic } from "../lib/questMusic";
import { sfxChime, sfxPsst, sfxRustle } from "../lib/sfx";
import { readGnome } from "../storage/questGnomes";
import { readSiege, siegeStages, writeSiege, type SiegeState } from "../storage/questSiege";
import "../styles/quest-siege.css";

const HOLD_MS = 3000;
const TAPS = 7;

/** The lit windows as the city draws them. */
const lights = (windows: SiegeState["windows"]) =>
  windows.map((w) => ({ emoji: t.guard.memories.find((m) => m.id === w.id)?.emoji ?? "✨", photo: w.photo }));

/** For the author only: what a stage would have left behind, to pass it with one tap. */
function skipped(state: SiegeState): Partial<SiegeState> {
  const stage = state.stage === "meet" ? "done" : (siegeStages[siegeStages.indexOf(state.stage) + 1] ?? "done");
  const windows = state.windows.length
    ? state.windows
    : t.guard.memories.slice(0, siegeRules.windowsNeeded).map((m) => ({ id: m.id, words: m.title }));
  return {
    stage,
    startedAt: state.startedAt ?? Date.now(),
    ...(state.stage === "night" ? { windows } : null),
    ...(state.stage === "call" ? { reply: 0 } : null),
  };
}

const clean = (text: string) => text.trim().toLowerCase().replace(/ё/g, "е");

function Go({ onClick, children, disabled }: { onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" className="sg-go" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

/** Lines that come one by one; the button after the last one goes on. */
function Speech({ lines, next, go, onDone }: { lines: string[]; next: string; go: string; onDone: () => void }) {
  const [at, setAt] = useState(0);
  const last = at === lines.length - 1;
  return (
    <>
      <p className="sg-say" key={at} role="status">
        {lines[at]}
      </p>
      <Go
        onClick={() => {
          sfxRustle();
          if (last) onDone();
          else setAt(at + 1);
        }}
      >
        {last ? go : next}
      </Go>
    </>
  );
}

/** Two fingers held together; with a mouse one is enough. */
function Together({ onDone }: { onDone: () => void }) {
  const fingers = useRef(new Set<number>());
  const [holding, setHolding] = useState(false);

  useEffect(() => {
    if (!holding) return;
    const id = window.setTimeout(onDone, HOLD_MS);
    return () => window.clearTimeout(id);
  }, [holding, onDone]);

  const lift = (id: number) => {
    fingers.current.delete(id);
    setHolding(false);
  };

  return (
    <button
      type="button"
      className={`sg-pad${holding ? " is-held" : ""}`}
      onPointerDown={(event) => {
        fingers.current.add(event.pointerId);
        if (event.pointerType === "mouse" || fingers.current.size >= 2) setHolding(true);
      }}
      onPointerUp={(event) => lift(event.pointerId)}
      onPointerLeave={(event) => lift(event.pointerId)}
      onPointerCancel={(event) => lift(event.pointerId)}
    >
      {t.together.pad}
    </button>
  );
}

/** One typed answer: the note in Gosha's cipher, then the password. */
function Ask({ label, right, wrong, onDone }: { label: string; right: (answer: string) => boolean; wrong: string; onDone: () => void }) {
  const [answer, setAnswer] = useState("");
  const [miss, setMiss] = useState(false);
  return (
    <form
      className="sg-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!answer.trim()) return;
        if (right(clean(answer))) onDone();
        else {
          sfxPsst();
          setMiss(true);
        }
      }}
    >
      <input value={answer} onChange={(event) => setAnswer(event.target.value)} aria-label={label} placeholder={label} autoComplete="off" />
      <button type="submit" className="sg-go">
        {t.check}
      </button>
      {miss ? <p className="sg-note">{wrong}</p> : null}
    </form>
  );
}

/** Chapter 4, part 2: «Пока горит хоть одно окно». */
export function QuestSiegeScreen() {
  const [open] = useState(isSiegeOpen);
  const [state, setState] = useState<SiegeState>(readSiege);
  const [answered, setAnswered] = useState(false);
  const [lit, setLit] = useState(false);
  const [taps, setTaps] = useState(0);
  const now = useTicker(1000);

  useEffect(() => {
    if (!open) navigate({ name: "questTasks" });
  }, [open]);
  useEffect(() => silenceQuestMusic(), []);
  // the hidden clock of the siege runs from the first time she sees it
  useEffect(() => {
    if (open && readSiege().stage === "launch" && readSiege().startedAt === undefined) writeSiege({ startedAt: Date.now() });
  }, [open]);
  const [done] = useState(() => () => setLit(true));
  const beforeFilm = open && state.stage === "launch" && !state.filmSeen;
  useEffect(() => {
    if (!beforeFilm) return;
    preloadSiegeFilm();
    // the music of the hack comes down behind the film, once the film has its own
    const later = window.setTimeout(prepareTrack, 15000);
    return () => window.clearTimeout(later);
  }, [beforeFilm]);

  if (!open) return null;

  const save = (change: Partial<SiegeState>) => {
    const saved = writeSiege(change);
    if (saved) setState(readSiege());
    return saved;
  };
  const { stage } = state;
  if (beforeFilm)
    return (
      <SiegeFilm
        onDone={() => {
          // a phone without room must not show the film again at once
          if (!save({ filmSeen: true })) setState({ ...state, filmSeen: true });
        }}
      />
    );
  const friends = gnomeContacts.filter((gnome) => readGnome(gnome.id).hearts >= 2);
  const cooled = now >= sealOpensAt(state);
  const password = questCinema.favorite;

  return (
    <section className={`sg-page is-${stage}`} aria-label="Проект «Эндокарп»">
      <div className="sg-body">
        {stage === "launch" ? (
          <InkCat
            opensAt={catOpensAt(state.startedAt)}
            said={state.pokes}
            onSaid={(pokes) => writeSiege({ pokes })}
            onThrough={() => save({ stage: "seal" })}
          />
        ) : null}

        {stage === "seal" ? <DrownSea onGone={() => save({ stage: "night" })} /> : null}

        {stage === "night" ? (
          <SiegeGuard
            windows={state.windows}
            onLight={(window_) => save({ windows: [...readSiege().windows, window_] })}
            onWhite={() => save({ stage: "inside" })}
          />
        ) : null}

        {stage === "inside" ? <SiegeInside onDone={() => save({ stage: "haunted" })} /> : null}

        {stage === "haunted" || stage === "doors" ? (
          <SiegeHaunt broken={stage === "doors"} onBreak={() => stage === "haunted" && save({ stage: "doors" })} onOpen={() => save({ stage: "cipher" })} />
        ) : null}

        {stage === "cipher" ? <SiegeCipher onDone={() => save({ stage: "lock" })} /> : null}

        {stage === "lock" ? <SiegeLock onDone={() => save({ stage: "meet" })} /> : null}

        {stage === "meet" ? (
          <SiegeMeet
            windows={state.windows}
            onDone={() => {
              // the app is hers again; in the headquarters he is still lying there
              if (save({ stage: "done" })) navigate({ name: "questIdeas" });
            }}
          />
        ) : null}

        {stage === "gnomes" ? (
          <>
            <h2>{t.gnomes.title}</h2>
            <City windows={lights(state.windows)} ink={1} warm={false} gnomes={friends.length} />
            <ul className="sg-lanterns">
              {friends.map((gnome) => (
                <li key={gnome.id}>🏮 {gnome.name}</li>
              ))}
            </ul>
            <p className="sg-say">{friends.length ? t.gnomes.some : t.gnomes.none}</p>
            <Go onClick={() => save({ stage: "call" })}>{t.gnomes.go}</Go>
          </>
        ) : null}

        {stage === "call" ? (
          <>
            <City windows={lights(state.windows)} ink={1.15} warm={false} gnomes={friends.length} />
            <div className={`sg-caller${answered || state.reply !== undefined ? "" : " is-ringing"}`} aria-hidden="true">
              ?
            </div>
            <h2>{t.call.who}</h2>
            {state.reply !== undefined ? (
              <>
                <p className="sg-say">{t.call.after}</p>
                <Go onClick={() => save({ stage: "together" })}>{t.call.go}</Go>
              </>
            ) : answered ? (
              <>
                <p className="sg-say">{t.call.line}</p>
                {t.call.replies.map((reply, i) => (
                  <button key={reply} type="button" className="sg-quiet" onClick={() => save({ reply: i })}>
                    {reply}
                  </button>
                ))}
              </>
            ) : (
              <Go onClick={() => setAnswered(true)}>{t.call.answer}</Go>
            )}
          </>
        ) : null}

        {stage === "together" ? (
          <>
            <City windows={lights(state.windows)} ink={lit ? 0.3 : 1.45} warm={lit} gnomes={friends.length}>
              <div className={`sg-nut${lit ? " is-warm" : " is-glitch"}`}>
                <OreshekSprite mood="idle" pokes={0} />
              </div>
            </City>
            {!lit ? (
              <>
                <p className="sg-say">{t.together.text}</p>
                <Together onDone={done} />
              </>
            ) : cooled ? (
              <>
                <p className="sg-say">{t.together.done}</p>
                <Go onClick={() => save({ stage: "farewell" })}>{t.together.go}</Go>
              </>
            ) : (
              <>
                <p className="sg-say">{t.together.wait}</p>
                {import.meta.env.DEV ? (
                  <button type="button" className="sg-quiet" onClick={() => save({ startedAt: 0 })}>
                    Пропустить ожидание (только у тебя)
                  </button>
                ) : null}
              </>
            )}
          </>
        ) : null}

        {stage === "farewell" ? (
          <>
            <div className="sg-nut">
              <OreshekSprite mood="talking" pokes={0} />
            </div>
            <Speech
              lines={t.farewell.lines}
              next={t.farewell.next}
              go={t.farewell.go}
              onDone={() => {
                if (save({ stage: "door" })) navigate({ name: "quest" });
              }}
            />
          </>
        ) : null}

        {stage === "door" ? (
          <>
            <Seal />
            <p className="sg-say">{t.door.text}</p>
            {taps > 2 ? <p className="sg-note">{t.door.wrong}</p> : null}
            <button
              type="button"
              className="sg-version"
              onClick={() => {
                sfxRustle();
                if (taps + 1 >= TAPS) save({ stage: "note" });
                else setTaps(taps + 1);
              }}
            >
              {t.version}
            </button>
          </>
        ) : null}

        {stage === "note" ? (
          <>
            <Seal opened={1} />
            <p className="sg-say">{t.note.text}</p>
            <p className="sg-cipher">{goshaCipher(t.note.word)}</p>
            {import.meta.env.DEV ? <p className="sg-note">Ответ (видно только у тебя): {t.note.word}</p> : null}
            <Ask
              key="note"
              label={t.note.label}
              wrong={t.note.wrong}
              right={(answer) => answer === clean(t.note.word)}
              onDone={() => save({ stage: "password" })}
            />
          </>
        ) : null}

        {stage === "password" ? (
          <>
            <Seal opened={2} />
            <p className="sg-say">{t.password.text}</p>
            <Ask
              key="password"
              label={t.password.label}
              wrong={t.password.wrong}
              // until the author has chosen the film, any answer opens the seal
              right={(answer) => password === "…" || answer === clean(password)}
              onDone={() => {
                sfxChime();
                save({ stage: "home" });
              }}
            />
          </>
        ) : null}

        {stage === "home" || stage === "done" ? (
          <>
            <City windows={lights(state.windows)} ink={0} warm gnomes={friends.length}>
              <div className="sg-nut is-warm">
                <OreshekSprite mood="talking" pokes={0} />
              </div>
            </City>
            <p className="sg-say">{t.home.line}</p>
            <p className="sg-note">{t.home.text}</p>
            <Go
              onClick={() => {
                if (save({ stage: "done" })) navigate({ name: "quest" });
              }}
            >
              {t.home.go}
            </Go>
          </>
        ) : null}

        {import.meta.env.DEV && stage !== "done" ? (
          <button
            type="button"
            className="sg-skip"
            aria-label="Пропустить этап (только у тебя)"
            onClick={() => {
              const change = skipped(state);
              // once the app is let go, only its own address keeps this screen
              if (change.stage === "door") navigate({ name: "questSiege" });
              save(change);
            }}
          >
            {["launch", "seal", "night", "inside", "haunted", "doors", "cipher", "lock", "meet"].includes(stage) ? "⏭" : "Пропустить этап (только у тебя)"}
          </button>
        ) : null}
      </div>
    </section>
  );
}
