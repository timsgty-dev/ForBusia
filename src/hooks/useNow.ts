import { useEffect, useState } from "react";

const wholeSecond = (ms: number) => Math.floor(ms / 1000) * 1000;

/**
 * Current time in whole seconds. It is looked at more often, so that a second is
 * never late, but the app is drawn again only when the second changes.
 */
export function useNow(getNowMs: () => number, intervalMs = 250): number {
  const [nowMs, setNowMs] = useState(() => wholeSecond(getNowMs()));

  useEffect(() => {
    const tick = () => setNowMs(wholeSecond(getNowMs()));
    tick();
    const id = window.setInterval(tick, intervalMs);

    const onWake = () => {
      if (document.visibilityState === "visible") tick();
    };

    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("focus", onWake);
    window.addEventListener("pageshow", onWake);

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("focus", onWake);
      window.removeEventListener("pageshow", onWake);
    };
  }, [getNowMs, intervalMs]);

  return nowMs;
}
