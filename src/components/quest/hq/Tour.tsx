import { useLayoutEffect, useState } from "react";
import type { TourStep } from "../../../config/questSchool";
import { useEscape } from "../../../hooks/useEscape";
import { sfxTick } from "../../../lib/sfx";
import { OreshekSprite } from "../OreshekSprite";

type Box = { x: number; y: number; w: number; h: number };

type Props = {
  steps: TourStep[];
  /** The words on the last button and on the way out. */
  finish: string;
  skip?: string;
  onDone: () => void;
  /** Left before the end; without it, the same as done. */
  onSkip?: () => void;
};

/** Орешек walks her round a screen: one thing lit at a time. */
export function Tour({ steps: all, finish, skip = "Пропустить", onDone, onSkip = onDone }: Props) {
  // what is not on the screen now is not talked about; it can be looked up only after the first drawing
  const [steps, setSteps] = useState(() => all.filter((s) => !s.optional));
  useLayoutEffect(() => setSteps(all.filter((s) => !s.optional || document.querySelector(s.target!))), [all]);
  const [at, setAt] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const step = steps[at];
  const last = at === steps.length - 1;
  useEscape(onSkip);
  const go = () => {
    sfxTick();
    if (last) onDone();
    else setAt(at + 1);
  };

  useLayoutEffect(() => {
    const measure = () => {
      const el = step.target ? document.querySelector(step.target) : null;
      el?.scrollIntoView({ block: "center" });
      const rect = el?.getBoundingClientRect();
      setBox(rect ? { x: rect.left - 6, y: rect.top - 6, w: rect.width + 12, h: rect.height + 12 } : null);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [step]);

  // he stands where the lit thing is not
  const onTop = box !== null && box.y + box.h / 2 > window.innerHeight * 0.55;

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label="Обучение">
      {box ? (
        // she taps what is lit: that is an answer, too
        <div className="tour-light" onClick={go} style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />
      ) : (
        <div className="tour-dark" />
      )}
      <div key={at} className={`tour-card${onTop ? " is-top" : box ? "" : " is-middle"}`}>
        <span className="tour-nut" aria-hidden="true">
          <OreshekSprite mood="talking" pokes={0} />
        </span>
        <small>
          {at + 1} из {steps.length}
        </small>
        <h3>{step.title}</h3>
        {step.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        {step.legend ? (
          <ul className="tour-legend">
            {step.legend.map(([sign, meaning]) => <li key={sign}><i aria-hidden="true">{sign}</i>{meaning}</li>)}
          </ul>
        ) : null}
        <div>
          {at ? (
            <button type="button" className="tour-back" onClick={() => setAt(at - 1)}>
              Назад
            </button>
          ) : (
            <button type="button" className="tour-back" onClick={onSkip}>
              {skip}
            </button>
          )}
          <button
            type="button"
            className="tour-next"
            onClick={go}
          >
            {last ? finish : "Дальше"}
          </button>
        </div>
      </div>
    </div>
  );
}
