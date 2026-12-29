import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { coup, coupProof } from "../../config/questCoup";
import { gameDay } from "../../lib/questCoup";
import { makePressScene, type PressView } from "../../lib/coupPressScene";
import { sfxChime, sfxOops, sfxRustle, sfxTap, sfxThud, sfxWalk } from "../../lib/sfx";
import type { CoupState } from "../../storage/questCoup";
import "../../styles/quest-press.css";

const t = coup.proof;
const words = coupProof.map((note) => note.word);
/** How the letters lie in the tray. */
const TRAY = [3, 0, 5, 2, 4, 1];
/** The week of the deadline: 1 February 2027 is a Monday. */
const WEEK = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

type Props = { state: CoupState; save: (change: Partial<CoupState>) => void };

function Scene({ look, title, children }: { look: PressView["look"]; title: string; children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    const draw = makePressScene();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let from = 0;
    const tick = (now: number) => {
      from ||= now;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * scale);
      const height = Math.round(canvas.clientHeight * scale);
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      if (width && height) draw(c, still ? 2 : now / 1000, width, height, { look, since: still ? 9 : (now - from) / 1000 });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [look]);
  return (
    <div className="os">
      <canvas ref={canvasRef} aria-hidden="true" />
      <p className="os-title">{title}</p>
      <div className="os-panel">{children}</div>
    </div>
  );
}

/** 1. The folded proof: two flaps to open. */
function Door({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(0);
  if (!open) {
    return (
      <Scene look="door" title={t.door.title}>
        <p>{t.door.text}</p>
        <p className="os-hint">{t.door.note}</p>
        <button type="button" className="os-btn" onClick={() => { sfxRustle(); setOpen(1); }}>
          {t.door.take}
        </button>
      </Scene>
    );
  }
  return (
    <div className="fp-desk">
      <p className="fp-say">{open < 3 ? t.door.unfold : t.door.opened}</p>
      <button
        type="button"
        className={`fp-fold is-${open}`}
        aria-label={t.door.unfold}
        onClick={() => {
          if (open > 2) return;
          sfxRustle();
          if (open === 2) sfxThud(0.3);
          setOpen(open + 1);
        }}
      >
        <span className="fp-fold-head">
          <small>{t.paper.name}</small>
          {t.title}
          <em>{t.paper.date}</em>
        </span>
        <i /><i />
      </button>
      {open > 2 ? (
        <button type="button" className="os-btn" onClick={() => { sfxTap(); onDone(); }}>
          {t.door.go}
        </button>
      ) : null}
    </div>
  );
}

/** Steps behind the door: she holds her hand on the sheet till they pass. */
function Steps({ onDone }: { onDone: () => void }) {
  const [held, setHeld] = useState(false);
  const [late, setLate] = useState(false);
  // the wait is started by the hand itself: a redraw of the page must not begin it again
  const timer = useRef(0);
  const hold = () => {
    setHeld(true);
    timer.current ||= window.setTimeout(() => done.current(), 1500);
  };
  const release = () => {
    setHeld(false);
    window.clearTimeout(timer.current);
    timer.current = 0;
  };
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    sfxWalk(1.5);
    const grumble = window.setTimeout(() => setLate(true), 4000);
    return () => {
      window.clearTimeout(grumble);
      window.clearTimeout(timer.current);
      timer.current = 0;
    };
  }, []);
  return (
    <div className="fp-steps" role="dialog" aria-label={t.steps.title}>
      <h3>{t.steps.title}</h3>
      <div className="fp-door" aria-hidden="true"><b /><b /></div>
      <p>{held ? t.steps.held : late ? t.steps.late : t.steps.text}</p>
      <button
        type="button"
        className={held ? "fp-hand is-held" : "fp-hand"}
        onPointerDown={hold}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={release}
        onKeyDown={(event) => event.key === " " && hold()}
        onKeyUp={release}
        onContextMenu={(event) => event.preventDefault()}
      >
        ✋
      </button>
    </div>
  );
}

/** 2. The red pen: a finger drawn along the false line. */
function Pen({ state, save }: Props) {
  const [refused, setRefused] = useState<number>();
  const [tapped, setTapped] = useState(false);
  const [hidden, setHidden] = useState(false);
  const from = useRef<number | null>(null);
  const struck = state.struck;
  const all = struck.length === coupProof.length;
  const passed = useRef(struck.length > 3);
  const steps = struck.length === 3 && !passed.current && !hidden;

  const line = (i: number, lie: boolean) => {
    const note = coupProof[i];
    const done = lie && struck.includes(i);
    const act = () => {
      setTapped(false);
      if (!lie) {
        sfxOops();
        setRefused(i);
        return;
      }
      sfxRustle();
      setRefused(undefined);
      save({ struck: [...struck, i] });
    };
    const [head, tail] = note.lie.split(note.word);
    return (
      <button
        key={lie ? "lie" : "truth"}
        type="button"
        className={done ? "fp-line is-struck" : "fp-line"}
        disabled={struck.includes(i)}
        onPointerDown={(event: PointerEvent) => (from.current = event.clientX)}
        onPointerUp={(event: PointerEvent) => {
          if (from.current === null) return;
          const dragged = Math.abs(event.clientX - from.current) > 45;
          from.current = null;
          if (dragged) act();
          else setTapped(true);
        }}
        onPointerCancel={() => (from.current = null)}
        // the keyboard has no drag
        onClick={(event) => event.detail === 0 && act()}
      >
        <span>
          {done ? (
            <>
              {head}
              <em>{note.word}</em>
              {tail}
            </>
          ) : lie ? note.lie : note.truth}
        </span>
      </button>
    );
  };

  return (
    <div className="fp-desk">
      <p className="fp-say" role="status">{tapped ? t.pen.tapped : t.lead}</p>
      <article className="fp-paper">
        <header>
          <small>{t.paper.name}</small>
          <h2>{t.title}</h2>
          <p>{t.paper.date}</p>
        </header>
        <b className="fp-stamp" aria-hidden="true">{t.paper.stamp}</b>
        {coupProof.map((note, i) => (
          <section key={note.word}>
            <h3>{t.paper.heads[i]}</h3>
            {/* the true line is not always the first */}
            {i % 2 ? [line(i, true), line(i, false)] : [line(i, false), line(i, true)]}
            {refused === i ? <p className="fp-margin" role="status">{t.reporter}</p> : null}
          </section>
        ))}
        <p className="fp-count">{t.pen.count} {struck.length} из {coupProof.length}</p>
      </article>
      {all ? (
        <button type="button" className="os-btn" onClick={() => { sfxTap(); save({ proofStep: 2 }); }}>
          {t.pen.go}
        </button>
      ) : null}
      {steps ? <Steps onDone={() => { passed.current = true; setHidden(true); }} /> : null}
    </div>
  );
}

/** 3. The crooked letters fell out of the lines: their order is the message. */
function Letters({ onDone }: { onDone: () => void }) {
  const [set, setSet] = useState(0);
  const [wrong, setWrong] = useState<number>();
  const [misses, setMisses] = useState(0);
  const all = set === words.length;
  return (
    <div className="fp-desk">
      <p className="fp-say" role="status">{all ? t.letters.read : wrong !== undefined ? t.letters.wrong : t.letters.lead}</p>
      <div className="fp-stick">
        {words.slice(0, set).map((word) => (
          <span key={word} className="fp-type">{word}</span>
        ))}
        {all ? null : <i aria-hidden="true" />}
      </div>
      {all ? (
        <>
          <blockquote className="fp-message">{t.letters.message}</blockquote>
          <button type="button" className="os-btn" onClick={() => { sfxTap(); onDone(); }}>
            {t.letters.go}
          </button>
        </>
      ) : (
        <div className="fp-tray">
          {TRAY.map((i) => (
            <button
              key={words[i]}
              type="button"
              // after two misses the next letter shines
              className={`fp-type${wrong === i ? " is-wrong" : ""}${misses > 1 && i === set ? " is-next" : ""}`}
              disabled={i < set}
              onClick={() => {
                if (i !== set) {
                  sfxOops();
                  setWrong(i);
                  setMisses(misses + 1);
                  return;
                }
                sfxThud();
                if (i === words.length - 1) sfxChime(0.4);
                setWrong(undefined);
                setMisses(0);
                setSet(set + 1);
              }}
            >
              {words[i]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** 4. The deadline: which evening the council sits. */
function Deadline({ onDone }: { onDone: (day: number) => void }) {
  const [day, setDay] = useState<number>();
  // the paper is printed on Sunday: any evening before it will do
  const right = day !== undefined && day < 7;
  const today = gameDay();
  return (
    <Scene look="night" title={t.deadline.title}>
      <p>{t.end}</p>
      <div className="fp-week">
        {WEEK.map((name, i) => (
          <button
            key={name}
            type="button"
            className={`${day === i + 1 ? "is-on" : ""}${i === 6 ? " is-print" : ""}`}
            // a day already gone cannot be picked; Saturday stays, so that there is always one
            disabled={i < 2 || (i < 5 && today > `2027-02-0${i + 1}`)}
            onClick={() => {
              if (i < 6) sfxChime();
              else sfxOops();
              setDay(i + 1);
            }}
          >
            <small>{name}</small>
            {i + 1}
          </button>
        ))}
      </div>
      <p className="os-hint" role="status">
        {day === undefined ? t.deadline.ask : right ? t.deadline.right[day] : t.deadline.late}
      </p>
      {right ? (
        <button type="button" className="os-btn" onClick={() => { sfxTap(); onDone(day); }}>
          {t.deadline.go}
        </button>
      ) : null}
    </Scene>
  );
}

/** The fake newspaper, in four steps; the step is kept. */
export function FakePress({ state, save }: Props) {
  const step = state.proofStep ?? 0;
  if (step === 0) return <Door onDone={() => save({ proofStep: 1 })} />;
  if (step === 1) return <Pen state={state} save={save} />;
  if (step === 2) return <Letters onDone={() => save({ proofStep: 3 })} />;
  return <Deadline onDone={(councilDay) => save({ proofDone: true, councilDay })} />;
}
