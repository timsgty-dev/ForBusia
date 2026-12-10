import { Suspense } from "react";
import type { ReactNode } from "react";
import { HomeCard } from "../components/home/HomeCard";
import { ChimneyCat, HomeSky, HomeTown } from "../components/home/HomeScene";
import { appConfig } from "../config/app";
import { busiSection } from "../config/busi";
import { hrefFor } from "../hooks/useRoute";
import { dayPart } from "../lib/dayPart";
import "../styles/home.css";

type Props = {
  isOpen: boolean;
  countdown: string;
  nowMs: number;
  /** Set only in dev; without it the open "Начать" button stays locked. */
  onStart?: () => void;
  /** Card with the nearest event. */
  eventCard?: ReactNode;
};

export function HomeScreen({
  isOpen,
  countdown,
  nowMs,
  onStart,
  eventCard,
}: Props) {
  const part = dayPart(nowMs, appConfig.timeZone);
  return (
    <section
      className={`hm is-${part}`}
      aria-labelledby="home-lead"
    >
      <HomeSky />

      <header className="hm-head">
        <p>{appConfig.homeEyebrow}</p>
        <h1 id="home-lead">{appConfig.homeLead}</h1>
      </header>

      <ChimneyCat />

      <div className="hm-ground">
        <HomeTown lightsOn={part !== "day"} />
        <div className="hm-surface">
        <svg className="hm-drift" viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 31V15C40 4 78 6 120 14s82 9 128 1 98-14 152 2v14Z" />
        </svg>
        <nav className="hm-nav" aria-label="Разделы">
          {isOpen ? (
            <button
              type="button"
              className="hm-start"
              disabled={!onStart}
              onClick={onStart}
            >
              <span>
                <strong>{appConfig.startLabel}</strong>
                {onStart ? null : <small>{appConfig.startHint}</small>}
              </span>
              <span className="hm-start-emoji" aria-hidden="true">
                {onStart ? "✨" : "🔒"}
              </span>
            </button>
          ) : (
            <p className="hm-countdown">
              {countdown === "00:00:00" ? "Ещё закрыто" : "Откроется через"}
              <strong>{countdown === "00:00:00" ? "—" : countdown}</strong>
            </p>
          )}
          <div className="hm-cards">
            {eventCard ? (
              <Suspense
                fallback={<div className="hm-card" aria-hidden="true" />}
              >
                {eventCard}
              </Suspense>
            ) : null}
            {busiSection.enabled ? (
              <HomeCard
                href={hrefFor({ name: "busiDays" })}
                emoji="🎁"
                title={busiSection.upgradeLabel}
                text={busiSection.daysTitle}
              />
            ) : null}
          </div>
        </nav>
        </div>
      </div>
    </section>
  );
}
