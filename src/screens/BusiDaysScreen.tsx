import { useEffect, useState } from "react";
import { busiSection } from "../config/busi";
import { hrefFor } from "../hooks/useRoute";
import { isClockMoved } from "../lib/authorClock";
import { getBusiDays } from "../time/busiDays";
import { appConfig } from "../config/app";
import { surveyQuestions } from "../config/survey";
import {
  getLocalSurveyAnswers,
  getSupabase,
  isRemoteSurveyConfigured,
  loadAllSurveyAnswers,
} from "../lib/surveyAnswers";

type Props = {
  nowMs: number;
};

export function BusiDaysScreen({ nowMs }: Props) {
  const unlockedDays = getBusiDays(nowMs, appConfig.timeZone);
  const answers = getLocalSurveyAnswers();
  const [remoteAnsweredDays, setRemoteAnsweredDays] = useState<number[] | null>(
    null,
  );
  const localPreview = import.meta.env.DEV && !isClockMoved();

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const supabase = await getSupabase();
        const session = await supabase?.auth.getSession();
        if (!session?.data.session) return;

        const savedAnswers = await loadAllSurveyAnswers();
        if (active) {
          setRemoteAnsweredDays([
            ...new Set(savedAnswers.map((answer) => answer.day)),
          ]);
        }
      } catch {
        // Keep the local respondent status visible if remote loading fails.
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="screen busi-days-screen" aria-labelledby="busi-days-title">
      <a className="back" href={hrefFor({ name: "home" })}>
        Назад
      </a>
      <h1 id="busi-days-title" className="lead busi-days-title">
        {busiSection.daysTitle}
      </h1>
      <p className="survey-intro">
        Анкета «Узнаём друг друга лучше». Отвечай честно — по одному вопросу в день.
      </p>
      <p className="survey-scale-note">В шкале 1 — совсем нет, 5 — очень да.</p>
      <div className="busi-days-list">
        {surveyQuestions.map((question) => {
          const unlocked =
            localPreview || unlockedDays[question.day - 1]?.unlocked === true;
          const answered = answers.some(
            (answer) =>
              answer.day === question.day &&
              (isRemoteSurveyConfigured
                ? answer.synced === true
                : localPreview),
          ) || remoteAnsweredDays?.includes(question.day) === true;

          return unlocked ? (
            <a
              key={question.day}
              className={`busi-day-button is-unlocked${answered ? " is-answered" : ""}`}
              href={hrefFor({ name: "survey", day: question.day })}
              aria-label={`День ${question.day}${answered ? ", ответ сохранён" : ""}`}
            >
              <span>День {question.day}</span>
              <span className="survey-day-indicator" aria-hidden="true">
                {answered ? "✓" : "›"}
              </span>
            </a>
          ) : (
            <button
              key={question.day}
              className="busi-day-button"
              type="button"
              disabled
              aria-label="Скоро"
            >
              День {question.day} · скоро
            </button>
          );
        })}
      </div>
      {localPreview || isRemoteSurveyConfigured ? (
        <a className="survey-answers-link" href={hrefFor({ name: "answers" })}>
          Посмотреть ответы
        </a>
      ) : null}
    </section>
  );
}
