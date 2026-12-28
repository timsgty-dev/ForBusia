import { useEffect, useRef, useState, type ReactNode } from "react";
import { helperConfig as t } from "../../config/questHelper";
import { navigate } from "../../hooks/useRoute";
import { chapterCall } from "../../lib/questCafe";
import { hiddenAt } from "../../lib/questCoup";
import { formatLeft, type PointStatus } from "../../lib/questStatus";
import { OreshekSprite } from "./OreshekSprite";
import "../../styles/quest-helper.css";

export type Answer = { text: string; onClick: () => void };

type MessageProps = {
  children: ReactNode;
  answers?: Answer[];
  onClose: () => void;
};

const SWIPE_PX = 60;

/** Pop-up message: goes away by the cross or by a swipe to either side. */
export function Message({ children, answers = [], onClose }: MessageProps) {
  const startX = useRef<number | null>(null);
  const [shift, setShift] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(onClose, 200);
    return () => window.clearTimeout(timer);
  }, [leaving, onClose]);

  const release = () => {
    if (startX.current === null) return;
    startX.current = null;
    if (Math.abs(shift) > SWIPE_PX) {
      setShift(Math.sign(shift) * 320);
      setLeaving(true);
    } else {
      setShift(0);
    }
  };

  return (
    <div
      className={`nut-message${leaving ? " is-leaving" : ""}`}
      style={shift ? { transform: `translateX(${shift}px)` } : undefined}
      onPointerDown={(event) => {
        startX.current = event.clientX;
      }}
      onPointerMove={(event) => {
        if (startX.current !== null) setShift(event.clientX - startX.current);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
    >
      <span className="nut-name">{t.name}</span>
      <div aria-live="polite">{children}</div>
      {answers.length ? (
        <div className="nut-answers">
          {answers.map(({ text, onClick }) => (
            <button key={text} type="button" onClick={onClick}>
              {text}
            </button>
          ))}
        </div>
      ) : null}
      <button type="button" className="nut-close" aria-label={t.close} onClick={onClose}>
        ✕
      </button>
    </div>
  );
}

type FrameProps = {
  className: string;
  message: ReactNode;
  badge?: string;
  offended?: boolean;
  onPoke: () => void;
};

export function Frame({ className, message, badge, offended = false, onPoke }: FrameProps) {
  const [pokes, setPokes] = useState(0);
  return (
    <div
      className={`nut ${className}${message ? " is-talking" : ""}`}
      onClick={(event) => event.stopPropagation()}
    >
      {message}
      <button type="button" className="nut-figure" aria-label={t.name}
        onClick={() => {
          setPokes(pokes + 1);
          onPoke();
        }}
      >
        <OreshekSprite
          mood={offended ? "offended" : message ? "talking" : "idle"}
          roam={className === "is-walking"}
          pokes={pokes}
        />
        {badge && !message ? <span className="nut-badge">{badge}</span> : null}
      </button>
    </div>
  );
}

/* ---------- in a task card: three hints ---------- */

type Step = "hint" | "asking" | "more" | "offended" | "madeUp";

type HintsProps = {
  /** A nudge, almost the answer, the answer. */
  hints: readonly [string, string, string];
  /** Called for him by a button: talks at once, and leaves when closed. */
  onLeave?: () => void;
  /** Where the task is done: he offers to take her there. */
  go?: { href: string };
};

export function OreshekHints({ hints, onLeave, go: way }: HintsProps) {
  const [open, setOpen] = useState(Boolean(onLeave));
  const [step, setStep] = useState<Step>("hint");
  const close = () => (onLeave ? onLeave() : setOpen(false));
  const go = (text: string, next: Step): Answer => ({ text, onClick: () => setStep(next) });

  const steps: Record<Step, { mood: string; hint?: string; answers: Answer[] }> = {
    hint: { mood: t.greeting, hint: hints[0], answers: [go(t.more, "asking")] },
    asking: { mood: t.askKindWord, answers: t.kindWords.map((text) => go(text, "more")) },
    more: { mood: t.pleased, hint: hints[1], answers: [go(t.tellAll, "offended")] },
    offended: { mood: t.offended, hint: hints[2], answers: [go(t.makeUp, "madeUp")] },
    madeUp: { mood: t.madeUp, hint: hints[2], answers: [] },
  };
  const { mood, hint, answers: talk } = steps[step];
  const answers = way ? [...talk, { text: t.take, onClick: () => (window.location.hash = way.href) }] : talk;

  return (
    <Frame
      className="is-sheet"
      offended={step === "offended"}
      badge="?"
      onPoke={() => setOpen(!open)}
      message={
        open ? (
          <Message key={step} answers={answers} onClose={close}>
            <p className="nut-mood">{mood}</p>
            {hint ? <p className="nut-hint">{hint}</p> : null}
          </Message>
        ) : null
      }
    />
  );
}

/* ---------- on the map and above the task list: advice and chatter ---------- */

function advise(statuses: PointStatus[]): { text: string; pointId?: string } {
  if (statuses.length === 0) return { text: t.adviceEmpty };
  const active = statuses.filter((s) => s.kind !== "locked" && s.kind !== "archive");
  const first = active[0];
  if (first) {
    const urgent = first.kind === "urgent" && first.msLeft !== null;
    return {
      text: (urgent ? t.adviceUrgent : t.advice)
        .replace("{title}", first.point.title)
        .replace("{left}", formatLeft(first.msLeft ?? 0)),
      pointId: first.point.id,
    };
  }
  return { text: statuses.some((s) => s.kind === "locked") ? t.adviceWait : t.adviceDone };
}

/** He greets by himself once per app opening, later only when poked. */
let greeted = false;
const GREET_AFTER_MS = 1400;
const GREET_FOR_MS = 9000;

type GuideProps = {
  /** Visible tasks, most important first. */
  statuses: PointStatus[];
  /** Map only: opens the advised task. */
  onShow?: (pointId: string) => void;
};

export function OreshekGuide({ statuses, onShow }: GuideProps) {
  const [line, setLine] = useState<number | null>(null);
  const onMap = onShow !== undefined;

  useEffect(() => {
    // while a hidden sign waits on the map, he keeps quiet: his words would lie over it
    if (!onMap || greeted || hiddenAt("map")) return;
    const show = window.setTimeout(() => {
      greeted = true;
      setLine(0);
    }, GREET_AFTER_MS);
    const hide = window.setTimeout(
      () => setLine((current) => (current === 0 ? null : current)),
      GREET_AFTER_MS + GREET_FOR_MS,
    );
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [onMap]);

  // an open chapter comes before every mark on the map, the urgent ones too
  const chapter = chapterCall();
  const advice = chapter ? { text: chapter.text } : advise(statuses);
  const next = () => setLine(((line ?? -1) + 1) % (t.chatter.length + 1));
  const answers: Answer[] = [{ text: t.next, onClick: next }];
  const pointId = advice.pointId;
  if (line === 0 && chapter) {
    answers.unshift({ text: chapter.answer, onClick: () => navigate(chapter.route) });
  } else if (line === 0 && onShow && pointId) {
    answers.unshift({ text: t.show, onClick: () => onShow(pointId) });
  }

  return (
    <Frame
      className={onMap ? "is-map" : "is-walking"}
      onPoke={() => setLine(line === null ? 0 : null)}
      message={
        line !== null ? (
          <Message key={line} answers={answers} onClose={() => setLine(null)}>
            <p>{line === 0 ? advice.text : t.chatter[line - 1]}</p>
          </Message>
        ) : null
      }
    />
  );
}

/* ---------- under a dossier: walks and comments ---------- */

export function OreshekWalker({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Frame
      className="is-walking"
      onPoke={() => setOpen(!open)}
      message={
        open ? (
          <Message onClose={() => setOpen(false)}>
            <p>{text}</p>
          </Message>
        ) : null
      }
    />
  );
}
