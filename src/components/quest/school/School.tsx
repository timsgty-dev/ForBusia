import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Lesson, Question, SchoolTexts } from "../../../config/questSchool";
import { useEscape } from "../../../hooks/useEscape";
import type { Portion, Progress } from "../../../lib/schoolProgress";
import { sfxOops, sfxSuccess, sfxTick } from "../../../lib/sfx";
import { OreshekSprite } from "../OreshekSprite";
import "../../../styles/quest-chat.css";
import "../../../styles/quest-school.css";

/** Somebody else who explains instead of Орешек. */
export type Host = { name: string; art: ReactNode };

/*
 * The frame of the lessons, the same in the chat and in the headquarters: the bar on top,
 * Орешек explaining, the quiz and the end. What she presses is the course's own Practice.
 */
export type Course = {
  lessons: Lesson[];
  quiz: Question[];
  /** Icon and a line: what needs no lesson. */
  memo: [string, string][];
  texts: SchoolTexts;
  color: string;
  progress: Progress;
  Practice: ComponentType<{ id: string; onDone: () => void }>;
  /** Who meets her at the end. */
  mascot: ReactNode;
  /** Asked at every step: he may leave in the middle of a lesson. Without it Орешек explains. */
  host?: () => Host;
  /** More classes for the page: a look of its own. */
  look?: string;
};

/** He explains, always in the same place, so she knows where to look. */
export function Guide({ head, text, alert, host, children }: { head: string; text: readonly string[]; alert?: string | null; host?: Host; children: ReactNode }) {
  return (
    <div className="sc-guide">
      <span className="sc-nut" aria-hidden="true">{host ? host.art : <OreshekSprite mood="talking" pokes={0} />}</span>
      <div className="sc-words" aria-live="polite">
        <small>{host ? `${host.name} · ` : ""}{head}</small>
        {text.map((line, i) => <p key={line} className={i === text.length - 1 ? "is-task" : undefined}>{line}</p>)}
        {alert ? <p className="sc-alert" key={alert}>{alert}</p> : null}
      </div>
      <div className="sc-go">{children}</div>
    </div>
  );
}

type Props = {
  course: Course;
  start: string;
  /** One lesson from the memo, or all of them from here on. */
  single?: boolean;
  onClose: () => void;
};

export function School({ course, start, single, onClose }: Props) {
  const { lessons, texts: T, Practice } = course;
  const [lesson, setLesson] = useState(start);
  const [finished, setFinished] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEscape(() => (finished ? onClose() : setLeaving(!leaving)));

  // the real screen waits below: neither the keyboard nor the reader should wander there
  useEffect(() => {
    const root = document.getElementById("root");
    const before = document.activeElement;
    root?.setAttribute("inert", "");
    box.current?.focus();
    return () => {
      root?.removeAttribute("inert");
      if (before instanceof HTMLElement) before.focus();
    };
  }, []);

  const complete = () => {
    course.progress.finish(lesson);
    sfxSuccess();
    if (single || lesson === "quiz") return setFinished(true);
    if (portion) {
      const following = portion.ids[portion.ids.indexOf(lesson) + 1];
      return following ? setLesson(following) : setFinished(true);
    }
    const i = lessons.findIndex((l) => l.id === lesson);
    setLesson(lessons[i + 1]?.id ?? "quiz");
  };

  // in portions the dots count only what is given now
  const portion = course.progress.portionOf(lesson);
  const all = portion?.ids ?? [...lessons.map((l) => l.id), "quiz"];
  return createPortal(
    <div ref={box} tabIndex={-1} className={`quest-page tg-chat qc sc-page${course.look ? ` ${course.look}` : ""}`} style={{ "--c": course.color } as CSSProperties} role="dialog" aria-modal="true" aria-label={T.label}>
      <div className="sc-top">
        <ol aria-label={`Урок ${all.indexOf(lesson) + 1} из ${all.length}`}>
          {all.map((id, i) => <li key={id} className={id === lesson && !finished ? "is-now" : i < all.indexOf(lesson) || finished ? "is-done" : undefined} />)}
        </ol>
        {finished ? null : <button type="button" aria-label={T.exit} onClick={() => setLeaving(true)}>✕</button>}
      </div>
      {finished ? (
        <Finish course={course} single={single} portion={portion} onClose={onClose} />
      ) : lesson === "quiz" ? (
        <Quiz course={course} onDone={complete} />
      ) : (
        <Practice key={lesson} id={lesson} onDone={complete} />
      )}
      {leaving ? (
        <div className="sc-leave" role="alertdialog" aria-label={T.exit}>
          <div>
            <p>{T.exitAsk}</p>
            <button type="button" className="qc-main" autoFocus onClick={() => setLeaving(false)}>{T.stay}</button>
            <button type="button" className="ct-more" onClick={onClose}>{T.leave}</button>
          </div>
        </div>
      ) : null}
    </div>,
    document.body,
  );
}

/** Five questions; a missed one comes back at the end, till all are clear. */
function Quiz({ course, onDone }: { course: Course; onDone: () => void }) {
  const { quiz, texts: T } = course;
  const [left, setLeft] = useState(() => quiz.map((_, i) => i));
  const [picked, setPicked] = useState<string | null>(null);
  const [first, setFirst] = useState(true);
  const q = quiz[left[0]];
  // the right one stands in a different place each time
  const place = (left[0] * 2 + 1) % 3;
  const options = [...q.wrong.slice(0, place), q.right, ...q.wrong.slice(place)];
  const right = picked === q.right;
  const go = () => {
    setPicked(null);
    setFirst(false);
    const rest = left.slice(1);
    if (!right) return setLeft([...rest, left[0]]);
    if (!rest.length) return onDone();
    setLeft(rest);
  };
  return (
    <>
      <Guide host={course.host?.()} head={`🎓 ${T.quizTitle}`} text={picked ? [right ? T.right : T.wrong, q.why] : first ? [T.quizIntro] : [`Осталось вопросов: ${left.length}`]}>
        {picked ? <button type="button" className="sc-next" onClick={go}>{right ? T.next : T.again}</button> : null}
        <button type="button" className="sc-skip" onClick={onDone}>{T.skip}</button>
      </Guide>
      <div className="sc-quiz">
        <h2>{q.ask}</h2>
        {options.map((o) => (
          <button
            key={o}
            type="button"
            disabled={picked !== null}
            className={picked === null ? undefined : o === q.right ? "is-right" : o === picked ? "is-wrong" : undefined}
            onClick={() => { setPicked(o); if (o === q.right) sfxTick(); else sfxOops(); }}
          >
            {o}
          </button>
        ))}
      </div>
    </>
  );
}

function Finish({ course, single, portion, onClose }: { course: Course; single?: boolean; portion: Portion | null; onClose: () => void }) {
  const T = course.texts;
  const whole = !portion || portion.ids.includes("quiz");
  return (
    <div className="sc-finish">
      {course.mascot}
      <h2>{single ? "Урок пройден" : whole ? T.doneTitle : T.portion}</h2>
      {single ? null : (portion?.after ?? T.done).map((line) => <p key={line}>{line}</p>)}
      <button type="button" className="qc-main" autoFocus onClick={onClose}>{T.finish}</button>
    </div>
  );
}

/** One line: the lessons are here, taken up where she has left them. */
export function SchoolStrip({ course, onStart }: { course: Course; onStart: () => void }) {
  const { progress, texts: T } = course;
  const [on, setOn] = useState(progress.offer);
  if (!on || !progress.offer()) return null;
  const next = progress.next();
  const at = course.lessons.find((l) => l.id === next)?.title ?? T.quizTitle;
  const begun = progress.read().done.length > 0;
  // a new portion, not a lesson left in the middle
  const fresh = begun && next !== null && progress.portionOf(next)?.ids[0] === next;
  return (
    <p className="qc-hint">
      <span>{fresh ? T.stripNew.replace("{title}", at) : begun ? T.stripMore.replace("{title}", at) : T.strip}</span>
      <button type="button" onClick={onStart}>{begun && !fresh ? T.go : T.show}</button>
      <button type="button" className="is-no" aria-label={T.no} onClick={() => { progress.refuse(); setOn(false); }}>✕</button>
    </p>
  );
}

export type HelpState = { memo?: boolean; lesson?: string; single?: boolean } | null;

/** The memo under «?»: every lesson in a line, and the way into it. */
export function Memo({ course, onChange, onTour }: { course: Course; onChange: (next: HelpState) => void; onTour?: () => void }) {
  const { lessons, memo, progress, texts: T } = course;
  const { done } = progress.read();
  const next = done.length || progress.paced() ? progress.next() : null;
  const line = (l: Lesson) => (
    <li key={l.id}>
      <i aria-hidden="true">{l.icon}</i>
      <div>
        <b>{l.title}{done.includes(l.id) ? <small> ✓</small> : null}</b>
        <p>{l.memo}</p>
        <button type="button" aria-label={`${T.try}: ${l.title}`} onClick={() => onChange({ lesson: l.id, single: true })}>{T.try}</button>
      </div>
    </li>
  );
  const later = lessons.filter((l) => progress.isLater(l.id));
  return (
    <div className="qc">
      <ul className="sc-memo">
        {lessons.filter((l) => !later.includes(l)).map(line)}
        {memo.map(([icon, text]) => <li key={text}><i aria-hidden="true">{icon}</i><div><p>{text}</p></div></li>)}
      </ul>
      {later.length ? (
        <details className="sc-later">
          <summary>{T.laterMemo}: {later.length}</summary>
          <ul className="sc-memo">{later.map(line)}</ul>
        </details>
      ) : null}
      {next || !progress.paced() ? (
        <button type="button" className="qc-main" onClick={() => onChange({ lesson: next ?? lessons[0].id })}>{next ? T.go : T.all}</button>
      ) : null}
      {onTour ? <button type="button" className="ct-more" onClick={onTour}>{T.tour}</button> : null}
    </div>
  );
}
