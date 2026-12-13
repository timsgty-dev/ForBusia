import { useEffect, useRef } from "react";
import type { GnomeGame } from "../../config/questGnomes";

export type Of<K extends GnomeGame["kind"]> = Extract<GnomeGame, { kind: K }>;
export type Round<G> = { game: G; onEnd: (won: boolean) => void };

export function Dots({ done, total }: { done: number; total: number }) {
  return (
    <p className="gg-dots" aria-label={`${done} из ${total}`}>
      {Array.from({ length: total }, (_, i) => (i < done ? "●" : "○")).join(" ")}
    </p>
  );
}

/** Calls the step on every frame with the seconds passed since the last one. */
export function useFrame(step: (dt: number) => void) {
  const stepRef = useRef(step);
  useEffect(() => {
    stepRef.current = step;
  });
  useEffect(() => {
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      // a frozen tab must not jump ahead
      const dt = Math.min(0.04, Math.max(0, (now - last) / 1000));
      last = now;
      stepRef.current(dt);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
}
