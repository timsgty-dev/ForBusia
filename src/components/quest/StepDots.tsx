import { useState } from "react";

/** How far inside an order she is: four stamps in a row. */
export function StepDots({ at }: { at: number }) {
  return (
    <div className="cp-dots" role="img" aria-label={`Шаг ${at + 1} из 4`}>
      {[0, 1, 2, 3].map((i) => (
        <i key={i} className={i < at ? "is-done" : i === at ? "is-now" : ""} />
      ))}
    </div>
  );
}

/** The step of a game is kept: leaving the screen does not start the order over. */
export function useStage<T extends string>(game: string, stages: readonly T[]) {
  const key = `kotik.quest.coup.step.${game}.v1`;
  const [stage, setStage] = useState<T>(() => {
    const kept = window.localStorage.getItem(key) as T;
    return stages.includes(kept) ? kept : stages[0];
  });
  const go = (next: T) => {
    try {
      window.localStorage.setItem(key, next);
    } catch {
      /* the step is only a convenience */
    }
    setStage(next);
  };
  return [stage, go] as const;
}
