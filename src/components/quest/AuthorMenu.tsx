import { Fragment, Suspense, lazy, useCallback, useEffect, useState } from "react";
import { useEscape } from "../../hooks/useEscape";
import { appConfig } from "../../config/app";
import { gnomeFriends } from "../../config/questGnomes";
import { pupils } from "../../config/questPupils";
import { navigate } from "../../hooks/useRoute";
import { authorAnimations, type AuthorAnimation } from "../../lib/authorAnimations";
import { isClockMoved } from "../../lib/authorClock";
import {
  authorDates,
  storyDates,
  undatedSideQuests,
  type AuthorDate,
} from "../../lib/authorDates";
import {
  currentMoment,
  gnomeStage,
  gnomeStages,
  jumpTo,
  momentName,
  moments,
  readSave,
  resetQuest,
  restoreSave,
  returnToToday,
  saveMoment,
  setGnomes,
  setTram,
  filmStep,
  filmSteps,
  setFilm,
  setYadviga,
  setPupil,
  pupilStage,
  pupilStages,
  yadvigaStage,
  yadvigaStages,
  tramStage,
  tramStages,
  travelTo,
  type Save,
} from "../../lib/questMoments";
import { readGnome } from "../../storage/questGnomes";
import "../../styles/quest-author.css";

// apart: it brings the styles of the quest with it
const AnimationShow = lazy(() =>
  import("./AnimationShow").then((m) => ({ default: m.AnimationShow })),
);

const STATUS_PAGE = "/docs/quest/status.html";
/** The tab stays chosen through the reloads of every jump. */
const TAB_KEY = "kotik.author.tab";
const GNOME_KEY = "kotik.author.gnome";

const tabs = [
  { id: "main", title: "Основной квест" },
  { id: "side", title: "Доп. квесты" },
  { id: "films", title: "Анимации" },
  { id: "dates", title: "Даты" },
  { id: "saves", title: "Сохранения" },
] as const;
type TabId = (typeof tabs)[number]["id"];

const format = (at: number, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("ru", { timeZone: appConfig.timeZone, ...options }).format(at);

const timeOf = (save: Save) =>
  format(save.at, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const hourOf = (at: number) => format(at, { hour: "2-digit", minute: "2-digit" });

/** The dates that can be visited, and the last of them that has come. */
function visited(dates: AuthorDate[]) {
  const open = dates.filter((date) => date.hash);
  const now = Date.now();
  const index = isClockMoved() ? open.filter((date) => date.at <= now).length - 1 : -1;
  return { open, index };
}

/** What plays in full only the first time: put aside for the show, then returned. */
const FIRST_TIME_KEYS = ["kotik.events.unwrapped.v1", "kotik.events.yarn.v1"];
let firstTimes: [string, string | null][] = [];

function hideFirstTimes() {
  firstTimes = FIRST_TIME_KEYS.map((key) => [key, window.localStorage.getItem(key)]);
  FIRST_TIME_KEYS.forEach((key) => window.localStorage.removeItem(key));
}

function returnFirstTimes() {
  for (const [key, value] of firstTimes) {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  }
}

/**
 * For the author only: the animations, other days, any moment of the quest, saves and the reset.
 * App loads it on the local dev server; the site build does not contain it.
 */
export function AuthorMenu({ inPrologue }: { inPrologue: boolean }) {
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState<{ index: number; run: number } | null>(null);
  const [lastPlayed, setLastPlayed] = useState<string>();

  const play = (animation: AuthorAnimation) => {
    // the prologue under the show would go on with its sounds
    if (inPrologue) navigate({ name: "home" });
    if (!playing) hideFirstTimes();
    setLastPlayed(animation.id);
    setPlaying((now) => ({ index: authorAnimations.indexOf(animation), run: (now?.run ?? 0) + 1 }));
  };
  const stop = useCallback(() => {
    returnFirstTimes();
    setPlaying(null);
  }, []);

  if (playing) {
    return (
      <Suspense fallback={null}>
        <AnimationShow
          key={playing.run}
          animation={authorAnimations[playing.index]}
          before={authorAnimations[playing.index - 1]}
          after={authorAnimations[playing.index + 1]}
          onPlay={play}
          onClose={stop}
        />
      </Suspense>
    );
  }
  if (open) {
    return (
      <Panel
        inPrologue={inPrologue}
        lastPlayed={lastPlayed}
        onPlay={play}
        onClose={() => setOpen(false)}
      />
    );
  }
  return (
    <>
      <button
        type="button"
        className="author-tab"
        aria-label="Меню автора (только для тебя)"
        onClick={() => setOpen(true)}
      >
        ☰
      </button>
      {isClockMoved() ? <DayBar onOpen={() => setOpen(true)} /> : null}
    </>
  );
}

/** While the app lives on another day: which one, its neighbours and the way back. */
function DayBar({ onOpen }: { onOpen: () => void }) {
  const [dates] = useState(authorDates);
  const { open, index } = visited(dates);
  const before = open[index - 1];
  const after = open[index + 1];
  return (
    <nav className="author-day" aria-label="День, в котором сейчас приложение">
      <button
        type="button"
        className="is-arrow"
        aria-label={before ? `Назад: ${before.title}` : "Назад, в сегодня"}
        onClick={() => void (before ? travelTo(before) : returnToToday())}
      >
        ‹
      </button>
      <button type="button" className="is-day" onClick={onOpen}>
        <b>{format(Date.now(), { day: "numeric", month: "short" }).replace(".", "")}</b>
        {hourOf(Date.now())}
      </button>
      <button
        type="button"
        className="is-arrow"
        aria-label={after ? `Дальше: ${after.title}` : "Дальше дат нет"}
        disabled={!after}
        onClick={() => void (after && travelTo(after))}
      >
        ›
      </button>
      <button type="button" onClick={() => void returnToToday()}>
        Сегодня
      </button>
    </nav>
  );
}

type PanelProps = FilmsProps & { inPrologue: boolean; onClose: () => void };

function Panel({ inPrologue, lastPlayed, onPlay, onClose }: PanelProps) {
  const [tab, setTab] = useState<TabId>(
    () => tabs.find((one) => one.id === window.sessionStorage.getItem(TAB_KEY))?.id ?? "main",
  );
  const [error, setError] = useState(false);

  const attempt = (action: Promise<unknown>) => {
    action.catch(() => setError(true));
  };
  const choose = (id: TabId) => {
    window.sessionStorage.setItem(TAB_KEY, id);
    setTab(id);
  };

  useEscape(onClose);

  return (
    <div className="author-menu" role="dialog" aria-label="Меню автора">
      <div className="author-top">
        <header>
          <h2>Меню автора</h2>
          <button type="button" autoFocus aria-label="Закрыть" onClick={onClose}>
            ✕
          </button>
        </header>
        <div className="author-tabs">
          {tabs.map(({ id, title }) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => choose(id)}>
              {title}
            </button>
          ))}
        </div>
        {error ? <p role="alert">Не получилось. Обнови страницу и попробуй ещё раз.</p> : null}
      </div>

      {tab === "dates" ? <Dates attempt={attempt} /> : null}
      {tab === "main" ? <MainQuest inPrologue={inPrologue} attempt={attempt} /> : null}
      {tab === "side" ? <SideQuests attempt={attempt} /> : null}
      {tab === "films" ? <Films lastPlayed={lastPlayed} onPlay={onPlay} /> : null}
      {tab === "saves" ? <Saves attempt={attempt} /> : null}
    </div>
  );
}

type FilmsProps = { lastPlayed?: string; onPlay: (animation: AuthorAnimation) => void };

/** Long groups that get in the way: folded until opened. */
const FOLDED = new Set(["До квеста", "Пролог: с этой сцены"]);

/** The animations by chapter, in order. */
const groups = authorAnimations.reduce<{ chapter: string; side: boolean; items: AuthorAnimation[] }[]>((all, animation) => {
  const last = all[all.length - 1];
  if (last?.chapter === animation.chapter) last.items.push(animation);
  else all.push({ chapter: animation.chapter, side: Boolean(animation.side), items: [animation] });
  return all;
}, []);

/** Every animation, in the order she sees them. */
function Films({ lastPlayed, onPlay }: FilmsProps) {
  useEffect(() => {
    document.querySelector(".author-menu [aria-current]")?.scrollIntoView({ block: "center" });
  }, []);

  return (
    <>
      <p className="author-hint">
        Прогресс не меняется. Во время показа слева есть кнопки: назад, ещё раз, дальше и меню.
      </p>
      {groups.map(({ chapter, side, items }) => {
        const list = items.map((animation) => (
          <button
            key={animation.id}
            type="button"
            className={side ? "author-animation is-side" : "author-animation"}
            aria-current={animation.id === lastPlayed ? "true" : undefined}
            onClick={() => onPlay(animation)}
          >
            <i aria-hidden="true">▸</i>
            <span>
              {animation.title}
              {animation.note ? <small>{animation.note}</small> : null}
            </span>
          </button>
        ));
        if (!FOLDED.has(chapter)) {
          return (
            <Fragment key={chapter}>
              <h3 className={side ? "is-side" : undefined}>{chapter}</h3>
              {list}
            </Fragment>
          );
        }
        // closed by default; open when the one just played is inside
        return (
          <details key={chapter} className="author-fold" open={items.some(({ id }) => id === lastPlayed)}>
            <summary>
              <h3>{chapter}</h3>
              <small>{items.length}</small>
            </summary>
            {list}
          </details>
        );
      })}
    </>
  );
}

type TabProps = { attempt: (action: Promise<unknown>) => void };

function DateText({ date }: { date: AuthorDate }) {
  return (
    <>
      <span className="author-when">
        <b>{format(date.at, { day: "numeric" })}</b>
        {format(date.at, { weekday: "short" })}
      </span>
      <span className="author-what">
        {date.title}
        <small>
          {date.wholeDay ? null : `${hourOf(date.at)}. `}
          {date.note}
          {date.draft ? " Дата предварительная." : null}
        </small>
      </span>
    </>
  );
}

function Dates({ attempt }: TabProps) {
  const [dates] = useState(authorDates);
  const { open, index } = visited(dates);
  const current = open[index];
  const month = (date: AuthorDate) => format(date.at, { month: "long", year: "numeric" });

  useEffect(() => {
    document.querySelector(".author-dates [aria-current]")?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <div className="author-dates">
      <button
        type="button"
        aria-current={isClockMoved() ? undefined : "date"}
        disabled={!isClockMoved()}
        onClick={() => attempt(returnToToday())}
      >
        Сегодня
        <small>
          {isClockMoved() ? "Вернуться. Прогресс станет таким, каким был." : "Ты здесь. Нажми на дату, чтобы попасть в тот день."}
        </small>
      </button>
      {dates.map((date, i) => (
        <Fragment key={date.id}>
          {i === 0 || month(dates[i - 1]) !== month(date) ? <h3>{month(date)}</h3> : null}
          {date.hash ? (
            <button
              type="button"
              className="author-date"
              aria-current={date === current ? "date" : undefined}
              onClick={() => attempt(travelTo(date))}
            >
              <DateText date={date} />
            </button>
          ) : (
            <div className="author-date is-plan">
              <DateText date={date} />
            </div>
          )}
        </Fragment>
      ))}
      <p className="author-hint">Пунктиром — то, что есть только в сюжете: открывать там пока нечего.</p>
    </div>
  );
}

function MainQuest({ inPrologue, attempt }: TabProps & { inPrologue: boolean }) {
  const [current] = useState(() => (inPrologue ? 0 : Math.max(currentMoment(), 1)));
  const before = moments[current - 1];
  const after = moments[current + 1];

  useEffect(() => {
    document.querySelector(".author-menu [aria-current]")?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <>
      <div className="author-steps">
        <button
          type="button"
          disabled={!before}
          aria-label={before ? `Назад: ${momentName(before)}` : "Назад некуда"}
          onClick={() => attempt(jumpTo(current - 1))}
        >
          ‹
        </button>
        <button
          type="button"
          className="is-main"
          disabled={!after}
          onClick={() => attempt(jumpTo(current + 1))}
        >
          {after ? "Пропустить и дальше ›" : "Всё готовое пройдено"}
          {after ? <small>{momentName(after)}</small> : null}
        </button>
      </div>
      {moments.map((moment, i) => (
        <Fragment key={moment.id}>
          {moment.chapter !== moments[i - 1]?.chapter ? <h3>{moment.chapter}</h3> : null}
          <button
            type="button"
            className={`author-moment${i < current ? " is-done" : ""}`}
            aria-current={i === current ? "step" : undefined}
            onClick={() => attempt(jumpTo(i))}
          >
            <i aria-hidden="true">{i < current ? "✓" : i === current ? "●" : "○"}</i>
            <span>
              {moment.title}
              {i === current ? <small>Ты здесь. Нажми, чтобы начать этот момент заново.</small> : null}
            </span>
          </button>
        </Fragment>
      ))}
      <p className="author-hint">
        Гномов эти переходы не трогают. Только если вернуться в главу 1 или раньше, гномы начнутся
        сначала.
      </p>
      <h3>Пока только в сюжете</h3>
      <Plans side={false} />
    </>
  );
}

/** What the plot has and the app does not. */
function Plans({ side }: { side: boolean }) {
  return (
    <>
      {storyDates()
        .filter((date) => Boolean(date.side) === side)
        .map((date) => (
          <div key={date.id} className="author-date is-plan">
            <span>
              {date.title}
              <small>
                {format(date.at, { day: "numeric", month: "long" })}
                {date.draft ? ", дата предварительная" : null}
              </small>
            </span>
          </div>
        ))}
      {side
        ? undatedSideQuests.map(({ title, note }) => (
            <div key={title} className="author-date is-plan">
              <span>
                {title}
                <small>{note}</small>
              </span>
            </div>
          ))
        : null}
    </>
  );
}

const ALL = "all";
const heartsText = (count: number) => "♥".repeat(count) + "♡".repeat(5 - count);

/** Pick one gnome or all of them, then the stage. The main quest stays where it is. */
function SideQuests({ attempt }: TabProps) {
  const [gnomes] = useState(() =>
    gnomeFriends.map((gnome) => {
      const stage = gnomeStage(gnome.id);
      return { ...gnome, stage, hearts: stage >= 2 ? readGnome(gnome.id).hearts : null };
    }),
  );
  const [tramAt] = useState(tramStage);
  const [yadvigaAt] = useState(yadvigaStage);
  const [filmAt] = useState(filmStep);
  const [pupilsAt] = useState(() => pupils.map((p) => pupilStage(p.id)));
  const [picked, setPicked] = useState(() => window.sessionStorage.getItem(GNOME_KEY) ?? ALL);
  const one = gnomes.find((gnome) => gnome.id === picked);
  const chosen = one ? [one] : gnomes;
  const same = chosen.every((gnome) => gnome.stage === chosen[0].stage);

  const pick = (id: string) => {
    window.sessionStorage.setItem(GNOME_KEY, id);
    setPicked(id);
  };

  return (
    <>
      <h3>Случайный маршрут</h3>
      {tramAt === null ? <p className="author-hint">Рейс ушёл: сейчас уже после 31 декабря.</p> : null}
      {tramStages.map((stage, i) => (
        <button
          key={stage.title}
          type="button"
          className="author-stage"
          aria-current={tramAt === i ? "step" : undefined}
          onClick={() => attempt(setTram(i))}
        >
          {stage.title}
        </button>
      ))}
      <p className="author-hint">
        Глава 1 и газета засчитаются, если ещё не пройдены. Как рейс уходит, видно на вкладке
        «Даты»: 1 января.
      </p>

      <h3>Секретный ингредиент</h3>
      {yadvigaStages.map((stage, i) => (
        <button
          key={stage.title}
          type="button"
          className="author-stage"
          aria-current={yadvigaAt === i ? "step" : undefined}
          onClick={() => attempt(setYadviga(i))}
        >
          {stage.title}
        </button>
      ))}

      <h3>Его любимый фильм</h3>
      {filmSteps.map((step, i) => (
        <button
          key={step.title}
          type="button"
          className="author-stage"
          aria-current={filmAt === i ? "step" : undefined}
          onClick={() => attempt(setFilm(i))}
        >
          {step.title}
        </button>
      ))}
      <p className="author-hint">
        Глава 3 засчитается, если ещё не пройдена. Цифры на пустой странице можно прочитать после
        урока Гоши.
      </p>

      {pupils.map((pupil, k) => (
        <Fragment key={pupil.id}>
          <h3>{pupil.task.title}</h3>
          {pupilStages.map((stage, i) => (
            <button
              key={stage.title}
              type="button"
              className="author-stage"
              aria-current={pupilsAt[k] === i ? "step" : undefined}
              onClick={() => attempt(setPupil(pupil.id, i))}
            >
              {stage.title}
            </button>
          ))}
          <p className="author-hint">
            Код на карточке: {pupil.code}. Глава 2 засчитается, если ещё не пройдена; лицей откроется
            раньше даты.
          </p>
        </Fragment>
      ))}

      <h3>Гномы</h3>
      <p className="author-hint">
        Найдено {gnomes.filter((gnome) => gnome.stage >= 2).length} из {gnomes.length}, друзей{" "}
        {gnomes.filter((gnome) => gnome.stage === 5).length}. Выбери гнома, потом этап.
      </p>
      <div className="author-gnomes">
        <button type="button" className="is-all" aria-pressed={!one} onClick={() => pick(ALL)}>
          Все сразу
        </button>
        {gnomes.map((gnome) => (
          <button
            key={gnome.id}
            type="button"
            aria-pressed={gnome === one}
            onClick={() => pick(gnome.id)}
          >
            <i aria-hidden="true">{gnome.emoji}</i>
            {gnome.title}
            <small>
              {gnome.hearts === null
                ? "не найден"
                : gnome.hearts <= 0
                  ? "блокировка"
                  : heartsText(gnome.hearts)}
            </small>
          </button>
        ))}
      </div>

      <h3>{one ? `${one.title}, ${one.district}` : `Все гномы: ${gnomes.length}`}</h3>
      {gnomeStages.map((stage, i) => (
        <button
          key={stage.title}
          type="button"
          className="author-stage"
          aria-current={same && chosen[0].stage === i ? "step" : undefined}
          onClick={() => attempt(setGnomes(chosen.map((gnome) => gnome.id), i))}
        >
          {stage.title}
          {stage.hearts ? (
            <span role="img" aria-label={`Сердечек: ${stage.hearts}`}>
              {heartsText(stage.hearts)}
            </span>
          ) : null}
        </button>
      ))}
      <p className="author-hint">
        Основной квест останется на месте. Если глава 1 ещё не пройдена, она засчитается: без неё
        гномов нет на карте.
      </p>

      <h3>Пока только в сюжете</h3>
      <Plans side />
    </>
  );
}

function Saves({ attempt }: TabProps) {
  const [own, setOwn] = useState<Save>();
  const [undo, setUndo] = useState<Save>();

  useEffect(() => {
    void Promise.all([readSave("own"), readSave("undo")]).then(
      ([savedOwn, savedUndo]) => {
        setOwn(savedOwn);
        setUndo(savedUndo);
      },
      () => {},
    );
  }, []);

  return (
    <>
      <button type="button" onClick={() => attempt(saveMoment("own").then(setOwn))}>
        Запомнить этот момент
      </button>
      {own ? (
        <button type="button" onClick={() => attempt(restoreSave("own"))}>
          Вернуться к нему
          <small>
            {own.title}, {timeOf(own)}
          </small>
        </button>
      ) : null}
      {undo ? (
        <button type="button" onClick={() => attempt(restoreSave("undo"))}>
          Отменить последний переход
          <small>
            {undo.title}, {timeOf(undo)}
          </small>
        </button>
      ) : null}

      <h3>Ещё</h3>
      <a href={STATUS_PAGE} target="_blank" rel="noreferrer">
        Где мы сейчас ↗
      </a>
      <button type="button" onClick={() => attempt(resetQuest())}>
        Начать всё сначала
        <small>И основной квест, и гномов. Это можно отменить.</small>
      </button>
    </>
  );
}
