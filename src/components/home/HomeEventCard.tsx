import { useEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import { createPortal } from "react-dom";
import { chapterBannerTexts } from "../../config/chapterBanners";
import { eventKinds, eventsConfig } from "../../config/events";
import { hrefFor, navigate } from "../../hooks/useRoute";
import {
  dayNumber,
  daysUntil,
  formatMonthShort,
  formatUntil,
  toDateKey,
} from "../../lib/eventDates";
import { startMusicIfWanted } from "../../lib/musicPlayer";
import { sfxRip } from "../../lib/sfx";
import { playSnowmen } from "../../lib/snowmenSounds";
import { upcomingEvents } from "../../lib/upcomingEvents";
import { readEventsUnwrapped, writeEventsUnwrapped } from "../../storage/events";
import "../../styles/gift.css";
import { HomeCard } from "./HomeCard";
import { SnowmenRun } from "./SnowmenRun";

/** Matches the longest animation in gift.css. */
const TEAR_MS = 1000;

/** The snowmen cross a phone in this time; wide screens take a bit longer. */
const RUN_MS = 2300;
const RUN_MAX_MS = 3400;

type Stage = "wrapped" | "tearing" | "new" | "usual";

/**
 * Link to the events with the nearest one on it (loaded lazily).
 * Until it is tapped for the first time it is wrapped like a present; right
 * after unwrapping it carries a «Новое» label until the next visit.
 * Opening the events sends two snowmen over the snow first.
 */
export function HomeEventCard({ nowMs }: { nowMs: number }) {
  const [stage, setStage] = useState<Stage>(() =>
    readEventsUnwrapped() ? "usual" : "wrapped",
  );
  const [run, setRun] = useState<{ snow: Element; ms: number } | null>(null);
  const hushRef = useRef<(() => void) | null>(null);
  const giftRef = useRef<HTMLDivElement>(null);
  const covered = stage === "wrapped" || stage === "tearing";

  useEffect(() => {
    if (stage !== "tearing") return;
    const id = window.setTimeout(() => {
      setStage("new");
    }, TEAR_MS);
    return () => window.clearTimeout(id);
  }, [stage]);

  // the paper was the focused button; hand the focus over to the link
  useEffect(() => {
    if (stage === "new") {
      giftRef.current?.querySelector("a")?.focus({ preventScroll: true });
    }
  }, [stage]);

  const unwrap = () => {
    sfxRip();
    writeEventsUnwrapped();
    setStage("tearing");
  };

  useEffect(() => {
    if (!run) return;
    const id = window.setTimeout(() => navigate({ name: "events" }), run.ms);
    return () => {
      window.clearTimeout(id);
      hushRef.current?.();
    };
  }, [run]);

  const todayKey = toDateKey(nowMs);
  const next = upcomingEvents(nowMs)[0];

  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    // a second tap skips the show; new-tab clicks work as for any link
    if (run || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // only where there is a gramophone to switch it off
    if (next?.banner === "newYear") startMusicIfWanted();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const snow = giftRef.current?.closest(".hm-surface");
    if (!snow) return;
    event.preventDefault();
    // have the next screen ready by the time they are gone
    void import("../../screens/EventsScreen");
    const ms = Math.min(RUN_MAX_MS, Math.max(RUN_MS, window.innerWidth * 2.6));
    hushRef.current = playSnowmen(ms);
    setRun({ snow, ms });
  };

  // a chapter stays long after its day
  const days = next?.date ? daysUntil(next.date, todayKey) : null;
  const when =
    days === null
      ? eventsConfig.soon
      : days < 0
        ? chapterBannerTexts.opened
        : formatUntil(days);

  return (
    <div ref={giftRef} className={`gift is-${stage}`}>
      <div className="gift-inside" inert={covered}>
        <HomeCard
          href={hrefFor({ name: "events" })}
          tone="events"
          style={
            next
              ? ({
                  "--hm-tint": eventKinds[next.kind].tint,
                  "--hm-accent": eventKinds[next.kind].accent,
                } as CSSProperties)
              : undefined
          }
          badge={
            <span className="hm-cal">
              <span className="hm-cal-top">
                {next?.date ? formatMonthShort(next.date) : ""}
              </span>
              <span className="hm-cal-day">
                {next?.date
                  ? dayNumber(next.date)
                  : next
                    ? (next.plan?.[0]?.emoji ?? eventKinds[next.kind].emoji)
                    : "📅"}
              </span>
            </span>
          }
          title={eventsConfig.title}
          text={next ? `${when}: ${next.title}` : eventsConfig.emptyTitle}
          onClick={open}
        />
      </div>
      {stage === "tearing" || stage === "new" ? (
        <span className="gift-new">{eventsConfig.newLabel}</span>
      ) : null}
      {covered ? (
        <button
          type="button"
          className="gift-paper"
          aria-label={`${eventsConfig.title}: распаковать`}
          disabled={stage === "tearing"}
          onClick={unwrap}
        >
          <span className="gift-half is-left" />
          <span className="gift-half is-right" />
          <svg className="gift-bow" viewBox="0 0 90 62" aria-hidden="true">
            <path d="M42 30L22 60l10-3 6 5 10-28ZM48 30l20 30-10-3-6 5-10-28Z" fill="#d99a1f" />
            <path d="M44 28C34 6 12-2 5 8s6 26 39 22Z" fill="#ffc94d" />
            <path d="M46 28C56 6 78-2 85 8s-6 26-39 22Z" fill="#ffc94d" />
            <path d="M43 27C34 14 20 9 15 14s6 13 28 13ZM47 27c9-13 23-18 28-13s-6 13-28 13Z" fill="#e0a02a" />
            <rect x="36" y="18" width="18" height="18" rx="6" fill="#ffdb82" />
          </svg>
          <span className="gift-tag">{eventsConfig.title}</span>
        </button>
      ) : null}
      {run
        ? createPortal(<SnowmenRun durationMs={run.ms} />, run.snow)
        : null}
    </div>
  );
}
