import { useCallback, useEffect, useState, type FormEvent } from "react";
import { surveyQuestions } from "../config/survey";
import { hrefFor } from "../hooks/useRoute";
import {
  getLocalSurveyAnswers,
  getSupabase,
  isRemoteSurveyConfigured,
  loadAllSurveyAnswers,
  type SavedSurveyAnswer,
} from "../lib/surveyAnswers";

function displayAnswer(answer: SavedSurveyAnswer["answer"]): string {
  if (Array.isArray(answer)) return answer.join(", ");
  return String(answer);
}

export function SurveyAnswersScreen() {
  const [answers, setAnswers] = useState<SavedSurveyAnswer[]>([]);
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const refreshAnswers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setAnswers(await loadAllSurveyAnswers());
    } catch {
      setError("Не удалось загрузить ответы. Проверь вход и настройки доступа.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isRemoteSurveyConfigured) {
      if (import.meta.env.DEV) setAnswers(getLocalSurveyAnswers());
      return;
    }

    getSupabase()
      .then((supabase) => supabase?.auth.getSession())
      .then((session) => {
        if (!session?.data.session) return;
        setSignedIn(true);
        void refreshAnswers();
      })
      .catch(() => setError("Не удалось проверить вход. Проверь подключение и обнови страницу."));
  }, [refreshAnswers]);

  const signIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    const supabase = await getSupabase().catch(() => null);
    if (!supabase) {
      setLoading(false);
      setError("Не получилось подключиться. Проверь интернет и попробуй ещё раз.");
      return;
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (signInError) {
      setError("Не получилось войти. Проверь почту и пароль владельца анкеты.");
      return;
    }
    setPassword("");
    setSignedIn(true);
    await refreshAnswers();
  };

  const signOut = async () => {
    const supabase = await getSupabase();
    await supabase?.auth.signOut();
    setSignedIn(false);
    setAnswers([]);
  };

  const groups = answers.reduce<Record<string, SavedSurveyAnswer[]>>(
    (all, answer) => {
      (all[answer.respondent_id] ??= []).push(answer);
      return all;
    },
    {},
  );

  if (!import.meta.env.DEV && !isRemoteSurveyConfigured) {
    return (
      <section className="screen survey-answers-screen">
        <a className="back" href={hrefFor({ name: "busiDays" })}>Назад</a>
        <p className="card survey-empty">Просмотр ответов пока недоступен.</p>
      </section>
    );
  }

  return (
    <section className="screen survey-answers-screen" aria-labelledby="answers-title">
      <a className="back" href={hrefFor({ name: "busiDays" })}>Назад</a>
      <h1 id="answers-title" className="lead survey-answers-title">Ответы анкеты</h1>

      {isRemoteSurveyConfigured && !signedIn ? (
        <form className="card survey-login-card" onSubmit={signIn}>
          <h2>Ответы участников</h2>
          <p className="survey-hint">Войди, чтобы посмотреть сохранённые ответы.</p>
          <label className="survey-login-field">
            <span>Почта</span>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="survey-login-field">
            <span>Пароль</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error ? <p className="survey-error" role="alert">{error}</p> : null}
          <button className="survey-submit-btn" type="submit" disabled={loading}>
            {loading ? "Входим…" : "Войти и посмотреть ответы"}
          </button>
        </form>
      ) : (
        <>
          {!isRemoteSurveyConfigured ? (
            <p className="survey-local-notice" role="status">
              Локальный режим: здесь видны ответы, сохранённые в этом браузере.
              После подключения Supabase ответы участников с других устройств
              появятся здесь после входа автора.
            </p>
          ) : (
            <div className="survey-owner-actions">
              <button className="survey-refresh-btn" type="button" onClick={refreshAnswers} disabled={loading}>
                {loading ? "Обновляю…" : "Обновить ответы"}
              </button>
              <button className="survey-refresh-btn" type="button" onClick={signOut}>Выйти</button>
            </div>
          )}
          {error ? <p className="survey-error" role="alert">{error}</p> : null}
          {answers.length === 0 ? (
            <p className="card survey-empty">Пока нет сохранённых ответов.</p>
          ) : (
            <div className="survey-answer-groups">
              {Object.entries(groups).map(([respondentId, responses], index) => (
                <article className="card survey-respondent-card" key={respondentId}>
                  <h2>Ответы участника {index + 1}</h2>
                  <p className="survey-respondent-id">Код: {respondentId.slice(0, 8)}</p>
                  {responses
                    .slice()
                    .sort((a, b) => a.day - b.day)
                    .map((response) => {
                      const question = surveyQuestions.find((item) => item.day === response.day);
                      return (
                        <div className="survey-answer-row" key={`${response.respondent_id}-${response.day}`}>
                          <strong>День {response.day}. {question?.prompt ?? "Вопрос"}</strong>
                          <p>{displayAnswer(response.answer)}</p>
                        </div>
                      );
                    })}
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
