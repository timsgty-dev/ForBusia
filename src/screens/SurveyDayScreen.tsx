import { useEffect, useMemo, useState } from "react";
import {
  surveyQuestions,
  type SurveyAnswer,
  type SurveyQuestion,
} from "../config/survey";
import { SurveyFinale } from "../components/SurveyFinale";
import { plannedEvents } from "../config/events";
import { oreshekVisits } from "../config/oreshekVisits";
import { hrefFor, navigate } from "../hooks/useRoute";
import { sfxSelect, sfxSuccess } from "../lib/sfx";
import {
  getLocalSurveyAnswers,
  isRemoteSurveyConfigured,
  preloadSupabase,
  saveSurveyAnswer,
} from "../lib/surveyAnswers";

/** The answer that opens the surprise in «События». */
const surpriseDay = plannedEvents.find((event) => event.surprise)?.surprise
  ?.surveyDay;

type Props = {
  day: number;
};

function answerForQuestion(question: SurveyQuestion): SurveyAnswer | null {
  const saved = getLocalSurveyAnswers().find(
    (answer) =>
      answer.day === question.day &&
      (!isRemoteSurveyConfigured || answer.synced === true),
  );
  return saved?.answer ?? null;
}

export function SurveyDayScreen({ day }: Props) {
  const question = surveyQuestions.find((item) => item.day === day);
  const previouslySaved = useMemo(
    () => (question ? answerForQuestion(question) : null),
    [question],
  );
  const [answer, setAnswer] = useState<SurveyAnswer | null>(previouslySaved);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(previouslySaved !== null);
  const [error, setError] = useState("");
  const [finale, setFinale] = useState(false);

  useEffect(preloadSupabase, []);

  if (!question) {
    return (
      <section className="screen survey-screen">
        <a className="back" href={hrefFor({ name: "busiDays" })}>Назад</a>
        <p className="card survey-message">Такого вопроса пока нет.</p>
      </section>
    );
  }

  if (!import.meta.env.DEV && !isRemoteSurveyConfigured) {
    return (
      <section className="screen survey-screen">
        <a className="back" href={hrefFor({ name: "busiDays" })}>Назад</a>
        <p className="card survey-message">
          Анкета пока недоступна. Попробуй зайти немного позже.
        </p>
      </section>
    );
  }

  const isMulti = question.kind === "multi";
  const pickedOptions = Array.isArray(answer) ? answer : [];
  const textValue = typeof answer === "string" ? answer : "";
  const canSubmit = (() => {
    if (answer === null) return false;
    if (question.kind === "text") return textValue.trim().length > 0;
    if (question.kind === "multi") {
      return (
        pickedOptions.length >= (question.minChoices ?? 1) &&
        pickedOptions.length <= (question.maxChoices ?? 3)
      );
    }
    return true;
  })();

  const toggleOption = (option: string) => {
    sfxSelect();
    if (!isMulti) {
      setAnswer(option);
      return;
    }
    const current = Array.isArray(answer) ? answer : [];
    if (current.includes(option)) {
      setAnswer(current.filter((item) => item !== option));
    } else if (current.length < (question.maxChoices ?? 3)) {
      setAnswer([...current, option]);
    }
  };

  const submitAnswer = async () => {
    if (!canSubmit || answer === null || saved) return;
    setSaving(true);
    setError("");
    try {
      await saveSurveyAnswer(day, `survey-day-${day}`, answer);
      setSaved(true);
      // the last answer gets its own show with sounds of its own
      if (day === surpriseDay) setFinale(true);
      else sfxSuccess();
      // Орешек waits for her on the home snow after these answers
      if (day === oreshekVisits.runDay || day === oreshekVisits.prankDay) {
        window.setTimeout(() => navigate({ name: "home" }), 1400);
      }
    } catch {
      setError(
        "Не удалось сохранить ответ. Проверь подключение и попробуй ещё раз.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="screen survey-screen" aria-labelledby="survey-question-title">
      <a className="back" href={hrefFor({ name: "busiDays" })}>Назад</a>
      <div className="survey-question-card">
        <div className="survey-question-topline">
          <span className="survey-day-chip">День {question.day}</span>
          <span className="survey-question-count">Вопрос {question.day} из {surveyQuestions.length}</span>
        </div>
        <h1 id="survey-question-title" className="survey-question-title">
          {question.prompt}
        </h1>
        {question.kind === "choice" || question.kind === "multi" ? (
          <div className="survey-options" role={isMulti ? "group" : "radiogroup"}>
            {question.options?.map((option) => {
              const selected = isMulti
                ? pickedOptions.includes(option)
                : answer === option;
              return (
                <button
                  key={option}
                  className={`survey-option${selected ? " is-selected" : ""}`}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleOption(option)}
                  disabled={saved}
                >
                  <span className="survey-option-mark" aria-hidden="true">
                    {selected ? "✓" : isMulti ? "＋" : "○"}
                  </span>
                  <span>{option}</span>
                </button>
              );
            })}
            {isMulti ? (
              <p className="survey-hint">
                Выбери {question.minChoices === question.maxChoices
                  ? `ровно ${question.maxChoices}`
                  : `${question.minChoices}–${question.maxChoices}`}.
                Сейчас выбрано: {pickedOptions.length}.
              </p>
            ) : null}
          </div>
        ) : null}
        {question.kind === "scale" ? (
          <div className="survey-scale" role="radiogroup" aria-label="Оценка от 1 до 5">
            <div className="survey-scale-options">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  className={`survey-scale-option${answer === value ? " is-selected" : ""}`}
                  type="button"
                  aria-pressed={answer === value}
                  onClick={() => {
                    sfxSelect();
                    setAnswer(value);
                  }}
                  disabled={saved}
                >
                  {value}
                </button>
              ))}
            </div>
            {question.scaleLabels ? (
              <div className="survey-scale-detail-labels">
                {question.scaleLabels.map((label, index) => (
                  <span key={label}>{index + 1}. {label}</span>
                ))}
              </div>
            ) : (
              <div className="survey-scale-labels">
                <span>{question.scaleLeft ?? "Совсем нет"}</span>
                <span>{question.scaleRight ?? "Очень да"}</span>
              </div>
            )}
          </div>
        ) : null}
        {question.kind === "text" ? (
          <label className="survey-text-label">
            <span className="survey-hint">Твой ответ</span>
            <textarea
              className="survey-textarea"
              value={textValue}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder={question.placeholder}
              maxLength={500}
              rows={4}
              disabled={saved}
            />
          </label>
        ) : null}
        <p className="survey-privacy-note">
          {isRemoteSurveyConfigured
            ? "Ответ увидит автор анкеты. После сохранения изменить его будет нельзя."
            : "Локальный preview: ответ останется в этом браузере. После сохранения изменить его будет нельзя."}{" "}
          Не указывай пароли, адрес и другие секретные данные.
        </p>
        {error ? <p className="survey-error" role="alert">{error}</p> : null}
        {saved ? (
          <p className="survey-saved" role="status">Ответ сохранён 💙</p>
        ) : (
          <button
            className="survey-submit-btn"
            type="button"
            onClick={submitAnswer}
            disabled={!canSubmit || saving}
          >
            {saving ? "Сохраняю…" : "Сохранить ответ"}
          </button>
        )}
      </div>
      {finale ? (
        <SurveyFinale
          days={day}
          onDone={() => navigate({ name: "events" })}
        />
      ) : null}
    </section>
  );
}
