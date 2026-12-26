import { Suspense } from "react";
import type { ReactNode } from "react";
import { HomeCard } from "../components/home/HomeCard";
import { OreshekVisit } from "../components/home/OreshekVisit";
import { ChimneyCat, HomeSky, HomeTown } from "../components/home/HomeScene";
import { appConfig } from "../config/app";
import { busiSection } from "../config/busi";
import { siege } from "../config/questSiege";
import { questPaper } from "../config/questPaper";
import { surveyQuestions } from "../config/survey";
import { hrefFor } from "../hooks/useRoute";
import { dayPart } from "../lib/dayPart";
import { sfxTap } from "../lib/sfx";
import { readPaper } from "../storage/questPaper";
import { answeredSurveyDays } from "../storage/surveyLocal";
import "../styles/home.css";

const surveyTotal = surveyQuestions.length;

/** Ring that fills as survey days are answered, the count in the middle. */
function ProgressRing({ done, total }: { done: number; total: number }) {
  const r = 19;
  const length = 2 * Math.PI * r;
  return (
    <svg className="hm-ring" viewBox="0 0 48 48">
      <circle cx="24" cy="24" r={r} className="hm-ring-track" />
      <circle
        cx="24"
        cy="24"
        r={r}
        className="hm-ring-fill"
        strokeDasharray={length}
        strokeDashoffset={length * (1 - done / total)}
      />
      <text x="24" y="29" textAnchor="middle" className="hm-ring-count">
        {done}
      </text>
    </svg>
  );
}

type Props = {
  isOpen: boolean;
  countdown: string;
  nowMs: number;
  /** Set once the quest is open; without it the "Начать" button stays locked. */
  onStart?: () => void;
  /** Card with the nearest event. */
  eventCard?: ReactNode;
  /** For the author's menu: this scene with Орешек plays now. */
  visit?: "run" | "prank";
  /** After the hack: night for good, strange words and no Орешек. */
  dead?: boolean;
};

export function HomeScreen({
  isOpen,
  countdown,
  nowMs,
  onStart,
  eventCard,
  visit,
  dead,
}: Props) {
  const part = dead ? "night" : dayPart(nowMs, appConfig.timeZone);
  // once every answer is saved on this phone the survey card has done its
  // job; it stays on other devices, so the author still reaches the answers
  const answeredDays = answeredSurveyDays();
  const answered = answeredDays.size;
  // once the newspaper has arrived it takes the place of the survey card
  const hasPaper = readPaper().received;
  return (
    <section
      className={`hm is-${part}`}
      aria-labelledby="home-lead"
    >
      <HomeSky />

      <header className="hm-head">
        <p>{dead ? siege.haunt.eyebrow : appConfig.homeEyebrow}</p>
        <h1 id="home-lead">{dead ? siege.haunt.lead : appConfig.homeLead}</h1>
      </header>

      <ChimneyCat />

      <div className="hm-ground">
        <HomeTown lightsOn={part !== "day"} />
        <div className="hm-surface">
        <svg className="hm-drift" viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 31V15C40 4 78 6 120 14s82 9 128 1 98-14 152 2v14Z" />
        </svg>
        {dead ? null : <OreshekVisit answered={answeredDays} locked={!onStart} replay={visit} />}
        <nav className="hm-nav" aria-label="Разделы">
          {isOpen ? (
            <button
              type="button"
              className="hm-start"
              disabled={!onStart}
              onClick={onStart}
            >
              <span>
                <strong>{dead ? siege.haunt.start : appConfig.startLabel}</strong>
                {onStart ? null : <small>{appConfig.startHint}</small>}
              </span>
              <span className="hm-start-emoji" aria-hidden="true">
                {dead ? "⛔" : onStart ? "✨" : "🔒"}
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
            {dead ? null : hasPaper ? (
              <HomeCard
                href={hrefFor({ name: "questPaper" })}
                tone="upgrade"
                onClick={sfxTap}
                badge={<span aria-hidden="true">📰</span>}
                title={questPaper.homeTitle}
                text={questPaper.name}
              />
            ) : busiSection.enabled && answered < surveyTotal ? (
              <HomeCard
                href={hrefFor({ name: "busiDays" })}
                tone="upgrade"
                onClick={sfxTap}
                badge={<ProgressRing done={answered} total={surveyTotal} />}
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
