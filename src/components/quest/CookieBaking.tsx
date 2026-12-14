import { useEffect } from "react";
import { bakingSteps, questYadviga } from "../../config/questYadviga";
import { useTicker } from "../../hooks/useTicker";
import { sfxKitchenTimer, sfxSelect } from "../../lib/sfx";

const t = questYadviga.baking;
const MINUTE = 60_000;

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Counts down to a moment, so it stays right even after the phone has slept. */
function StepTimer({ ends, onMore }: { ends: number; onMore: () => void }) {
  const now = useTicker(500);
  const over = now >= ends;

  useEffect(() => {
    // long over: they come back later, there is nothing to ring about
    if (over && Date.now() - ends < 3000) sfxKitchenTimer();
  }, [over, ends]);

  useEffect(() => {
    if (over) return;
    // a dark screen would not ring
    let lock: WakeLockSentinel | undefined;
    let left = false;
    const hold = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock?.request("screen").then(
        (one) => {
          if (left) void one.release();
          else lock = one;
        },
        () => undefined,
      );
    };
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      left = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, [over]);

  return (
    <div className={`yk-timer${over ? " is-over" : ""}`}>
      <p role="timer">{over ? t.ready : clock(ends - now)}</p>
      <button type="button" onClick={onMore}>
        {t.more}
      </button>
      {over ? null : <small>{t.keepOpen}</small>}
    </div>
  );
}

type Props = {
  step: number;
  /** How to add the replacement they have chosen. */
  swapText: string;
  timerEnds?: number;
  onTimer: (ends: number) => void;
  onStep: (step: number) => void;
};

/** The recipe step by step, with a timer where there is something to wait for. */
export function CookieBaking({ step, swapText, timerEnds, onTimer, onStep }: Props) {
  const current = bakingSteps[step];
  return (
    <div className="yk-baking">
      <ol className="tr-line" aria-label={`Шаг ${step + 1} из ${bakingSteps.length}`}>
        {bakingSteps.map(({ title }, i) => (
          <li key={title} className={i < step ? "is-passed" : i === step ? "is-now" : undefined} />
        ))}
      </ol>
      <article key={step} className="yk-step">
        <h2>
          {step + 1}. {current.title}
        </h2>
        <p>{current.text.replace("{swap}", swapText)}</p>
        {current.minutes ? (
          timerEnds ? (
            <StepTimer
              ends={timerEnds}
              onMore={() => onTimer(Math.max(timerEnds, Date.now()) + 2 * MINUTE)}
            />
          ) : (
            <button
              type="button"
              className="yk-start-timer"
              onClick={() => {
                sfxSelect();
                onTimer(Date.now() + current.minutes! * MINUTE);
              }}
            >
              {t.timer}: {current.minutes} минут
            </button>
          )
        ) : null}
      </article>
      <button
        type="button"
        className="tr-button"
        onClick={() => {
          sfxSelect();
          onStep(step + 1);
        }}
      >
        {t.done}
      </button>
      {step > 0 ? (
        <button type="button" className="tr-link" onClick={() => onStep(step - 1)}>
          {t.back}
        </button>
      ) : null}
    </div>
  );
}
