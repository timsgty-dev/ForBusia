import { writeLuck } from "../../storage/questLuck";
import { Suspense, lazy, useCallback, useEffect, useState, type ReactNode } from "react";
import { useEscape } from "../../hooks/useEscape";
import { AuthorFriendship } from "./AuthorFriendship";
import { appConfig } from "../../config/app";
import { gnomeFriends } from "../../config/questGnomes";
import { pupils } from "../../config/questPupils";
import { questTram } from "../../config/questTram";
import { navigate } from "../../hooks/useRoute";
import { authorAnimations, type AuthorAnimation } from "../../lib/authorAnimations";
import { isClockMoved, realNow } from "../../lib/authorClock";
import {
  authorDates,
  kindOf,
  sideTimes,
  storyDates,
  type AuthorDate,
  type DateKind,
  type SideTime,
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
  setTalk,
  setYadviga,
  setPupil,
  pupilStage,
  pupilStages,
  yadvigaStage,
  yadvigaStages,
  talkStep,
  talkSteps,
  tramStage,
  tramStages,
  travelTo,
  type Save,
} from "../../lib/questMoments";
import { resetSchool } from "../../lib/chatSchool";
import { resetHQSchool } from "../../lib/hqSchool";
import { author as hq } from "../../lib/questHQ";
import { almost } from "../../lib/questLanterns";
import { townTomorrow } from "../../lib/questTown";
import { readGnome } from "../../storage/questGnomes";
import "../../styles/quest-author.css";

// apart: it brings the styles of the quest with it
const AnimationShow = lazy(() =>
  import("./AnimationShow").then((m) => ({ default: m.AnimationShow })),
);

const STATUS_PAGE = "/docs/quest/status.html";
const MAP_PAGE = "/docs/quest/story.html";
/** The tab stays chosen through the reloads of every jump. */
const TAB_KEY = "kotik.author.tab";
const GNOME_KEY = "kotik.author.gnome";

const tabs = [
  { id: "main", title: "Квест" },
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

const dayText = (at: number) => format(at, { day: "numeric", month: "long" });

const heartsText = (count: number) => "♥".repeat(count) + "♡".repeat(5 - count);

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
    // every tab opens from its top
    document.querySelector(".author-menu")?.scrollTo(0, 0);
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

      <div className="author-body">
        {tab === "dates" ? <Dates attempt={attempt} /> : null}
        {tab === "main" ? <MainQuest inPrologue={inPrologue} attempt={attempt} /> : null}
        {tab === "side" ? <SideQuests attempt={attempt} /> : null}
        {tab === "films" ? <Films lastPlayed={lastPlayed} onPlay={onPlay} /> : null}
        {tab === "saves" ? <Saves attempt={attempt} /> : null}
      </div>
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
        const list = (
          <div className="author-card">
            {items.map((animation) => (
              <button
                key={animation.id}
                type="button"
                className={side ? "author-animation is-side" : "author-animation"}
                aria-current={animation.id === lastPlayed ? "true" : undefined}
                onClick={() => onPlay(animation)}
              >
                <i aria-hidden="true">▶</i>
                <span>
                  {animation.title}
                  {animation.note ? <small>{animation.note}</small> : null}
                </span>
              </button>
            ))}
          </div>
        );
        if (!FOLDED.has(chapter)) {
          return (
            <section key={chapter}>
              <h3 className={side ? "is-side" : undefined}>{chapter}</h3>
              {list}
            </section>
          );
        }
        // closed by default; open when the one just played is inside
        return (
          <details key={chapter} className="author-fold" open={items.some(({ id }) => id === lastPlayed)}>
            <summary>
              <b>{chapter}</b>
              <span className="author-since">{items.length}</span>
            </summary>
            {list}
          </details>
        );
      })}
    </>
  );
}

type TabProps = { attempt: (action: Promise<unknown>) => void };

/** 2027-01-04, by the clock of Wrocław. */
const dayKey = (at: number) =>
  new Intl.DateTimeFormat("sv", { timeZone: appConfig.timeZone }).format(at);

function leftText(from: string, to: string) {
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
  if (days <= 0) return "сегодня";
  if (days === 1) return "завтра";
  const form = new Intl.PluralRules("ru").select(days);
  return `через ${days} ${form === "one" ? "день" : form === "few" ? "дня" : "дней"}`;
}

/** A day with several things in it takes the colour of the first of these. */
const kinds: { kind: DateKind; name: string }[] = [
  { kind: "limited", name: "есть срок" },
  { kind: "main", name: "главное" },
  { kind: "side", name: "дополнительное" },
  { kind: "other", name: "вне квеста" },
];
const kindsOf = (dates: AuthorDate[]) =>
  kinds.filter(({ kind }) => dates.some((date) => kindOf(date) === kind));

type MonthProps = {
  /** 2027-01 */
  month: string;
  dates: AuthorDate[];
  day: string | null;
  onDay: (day: string | null) => void;
};

/** One month as on the wall: a coloured day leaves only its own events in the list. */
function MonthGrid({ month, dates, day, onDay }: MonthProps) {
  const [year, number] = month.split("-").map(Number);
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  // Monday comes first
  const skip = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7;
  const now = dayKey(Date.now());

  return (
    <div className="author-month">
      {["пн", "вт", "ср", "чт", "пт", "сб", "вс"].map((name) => (
        <small key={name} aria-hidden="true">
          {name}
        </small>
      ))}
      {Array.from({ length }, (_, i) => {
        const key = `${month}-${String(i + 1).padStart(2, "0")}`;
        const here = dates.filter((date) => dayKey(date.at) === key);
        const style = i === 0 ? { gridColumnStart: skip + 1 } : undefined;
        const current = key === now ? "date" : undefined;
        if (!here.length) {
          return (
            <span key={key} style={style} aria-current={current}>
              {i + 1}
            </span>
          );
        }
        return (
          <button
            key={key}
            type="button"
            style={style}
            className={`is-${kindsOf(here)[0].kind}${here.every((date) => !date.hash) ? " is-plan" : ""}`}
            aria-current={current}
            aria-pressed={day === key}
            aria-label={`${dayText(here[0].at)}: ${here.map(({ title }) => title).join(", ")}`}
            onClick={() => onDay(day === key ? null : key)}
          >
            {i + 1}
          </button>
        );
      })}
    </div>
  );
}

function Dates({ attempt }: TabProps) {
  const [dates] = useState(authorDates);
  const { open, index } = visited(dates);
  const current = open[index];
  const moved = isClockMoved();
  const months = [...new Set(dates.map((date) => dayKey(date.at).slice(0, 7)))];
  const [month, setMonth] = useState(() => {
    const now = dayKey(Date.now()).slice(0, 7);
    return months.includes(now) ? now : months[0];
  });
  const [day, setDay] = useState<string | null>(null);
  const inMonth = dates.filter((date) => dayKey(date.at).startsWith(month));
  const shown = day ? inMonth.filter((date) => dayKey(date.at) === day) : inMonth;
  const today = dayKey(realNow());

  return (
    <>
      <div className={`author-now${moved ? " is-moved" : ""}`}>
        <b>{format(Date.now(), { day: "numeric", month: "long", weekday: "long" })}</b>
        <p>
          {moved
            ? `Приложение живёт в этом дне, ${hourOf(Date.now())}.`
            : "Это сегодня. Нажми на событие в списке, чтобы попасть в его день."}
        </p>
        {moved ? (
          <button type="button" onClick={() => attempt(returnToToday())}>
            Вернуться в сегодня
            <small>Прогресс станет таким, каким был.</small>
          </button>
        ) : null}
      </div>

      {month ? (
        <>
          <div className="author-months">
            {months.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={key === month}
                onClick={() => {
                  setMonth(key);
                  setDay(null);
                }}
              >
                {format(Date.parse(`${key}-15`), { month: "long" })}
              </button>
            ))}
          </div>
          <MonthGrid month={month} dates={inMonth} day={day} onDay={setDay} />
          <p className="author-legend">
            {kindsOf(inMonth).map(({ kind, name }) => (
              <span key={kind} className={`is-${kind}`}>
                {name}
              </span>
            ))}
          </p>
        </>
      ) : null}
      {day ? (
        <button type="button" className="author-whole" onClick={() => setDay(null)}>
          Показать весь месяц
        </button>
      ) : null}

      <div className="author-days">
        {shown.map((date, i) => {
          const key = dayKey(date.at);
          const again = i > 0 && dayKey(shown[i - 1].at) === key;
          const body = (
            <>
              {again ? (
                <span />
              ) : (
                <span className="author-when">
                  <b>{format(date.at, { day: "numeric" })}</b>
                  {format(date.at, { weekday: "short" })}
                </span>
              )}
              <span>
                {date.title}
                <small className="author-left">
                  {leftText(today, key)}
                  {date.wholeDay ? null : `, ${hourOf(date.at)}`}
                  {date.draft ? ", дата предварительная" : null}
                </small>
                {date.note ? <small>{date.note}</small> : null}
              </span>
            </>
          );
          const look = `author-date is-${kindOf(date)}${again ? " is-same-day" : ""}`;
          return date.hash ? (
            <button
              key={date.id}
              type="button"
              className={look}
              aria-current={date === current ? "date" : undefined}
              onClick={() => attempt(travelTo(date))}
            >
              {body}
              <i aria-hidden="true">›</i>
            </button>
          ) : (
            <div key={date.id} className={`${look} is-plan`}>
              {body}
            </div>
          );
        })}
      </div>
      {shown.some((date) => !date.hash) ? (
        <p className="author-hint">Пунктиром — то, что есть только в сюжете: открывать там пока нечего.</p>
      ) : null}
    </>
  );
}

type StagesProps = {
  stages: { title: string; hearts?: number }[];
  /** Where she is now: an index, outside of the list when it is not here. */
  current: number | null;
  onPick: (index: number) => void;
};

/** The stages of one quest, one after another on a thread. */
function Stages({ stages, current, onPick }: StagesProps) {
  return (
    <div className="author-stages">
      {stages.map(({ title, hearts }, i) => (
        <button
          key={title}
          type="button"
          className={current !== null && i < current ? "is-done" : undefined}
          aria-current={i === current ? "step" : undefined}
          onClick={() => onPick(i)}
        >
          <span>
            {title}
            {i === current ? <small>Ты здесь. Нажми, чтобы начать этот момент заново.</small> : null}
          </span>
          {hearts ? (
            <em role="img" aria-label={`Сердечек: ${hearts}`}>
              {heartsText(hearts)}
            </em>
          ) : null}
        </button>
      ))}
    </div>
  );
}

const chapters = [...new Set(moments.map(({ chapter }) => chapter))];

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
          className="author-go"
          disabled={!after}
          onClick={() => attempt(jumpTo(current + 1))}
        >
          {after ? "Пропустить и дальше ›" : "Всё готовое пройдено"}
          {after ? <small>{momentName(after)}</small> : null}
        </button>
      </div>
      {chapters.map((chapter) => {
        const start = moments.findIndex((moment) => moment.chapter === chapter);
        return (
          <section key={chapter}>
            <h3>{chapter}</h3>
            <div className="author-card">
              <Stages
                stages={moments.filter((moment) => moment.chapter === chapter)}
                current={current - start}
                onPick={(i) => attempt(jumpTo(start + i))}
              />
            </div>
          </section>
        );
      })}
      <p className="author-hint">
        Гномов эти переходы не трогают. Только если вернуться в главу 1 или раньше, гномы начнутся
        сначала.
      </p>
      <section>
        <h3>Пока только в сюжете</h3>
        <div className="author-card author-plans">
          {storyDates().map((date) => (
            <p key={date.id}>
              {date.title}
              <small>
                {dayText(date.at)}
                {date.draft ? ", дата предварительная" : null}
              </small>
            </p>
          ))}
        </div>
      </section>
    </>
  );
}

/** One side quest: its name and when it opens; the rest only when unfolded. */
function Quest({ title, time, children }: { title: string; time: SideTime; children: ReactNode }) {
  return (
    <details className={`author-fold${time.until ? " is-limited" : ""}`} name="author-side">
      <summary>
        <b>{title}</b>
        <span className="author-since">
          {time.from ? `с ${dayText(time.from)}` : time.after}
          {/* the last day she still has, not the midnight after it */}
          {time.until ? <strong>до {dayText(time.until - 1)}</strong> : null}
        </span>
      </summary>
      <p className="author-hint">{time.note}</p>
      {children}
    </details>
  );
}

/** Every side quest, folded, in the order they open. The main quest stays where it is. */
const resetLuck = () => writeLuck({ taken: false, drunkWith: "", usedOn: "" });

/** The headquarters: shortcuts for checking it without waiting. */
function HQTools({ attempt }: TabProps) {
  const run = (action: () => unknown) =>
    attempt(
      saveMoment("undo").then(() => {
        action();
        window.location.hash = action === resetSchool || action === resetLuck ? "/quest/chat" : "/quest";
        window.location.reload();
      }),
    );
  return (
    <section>
      <h3 className="is-side">Штаб</h3>
      <div className="author-card">
        {(
          [
            ["+500 звяков в кассу", hq.money],
            ["Всем найденным гномам 3 сердечка", hq.hearts],
            ["Зелье удачи заново", resetLuck],
            ["Обучение штаба заново", resetHQSchool],
            ["Обучение чата заново", resetSchool],
            ["Открыть все столы", hq.desks],
            ["Фонари: серия 2, остался один", almost],
            ["Дело горожан: наступило завтра", townTomorrow],
            ["Прислать счета", hq.bill],
            ["Просрочить счета", hq.overdue],
            ["Обнулить кассу", hq.broke],
            ["Считать главу 4 пройденной", hq.chapter4],
            ["Банкир найден", hq.findBoss],
            ["Закончить все расшифровки", hq.finish],
            ["Все улики с доски в архив", hq.archive],
            ["Зарплата не выдана 3 дня", hq.unpaid],
            ["Совещания заново", hq.meetings],
          ] as const
        ).map(([title, action]) => (
          <button key={title} type="button" className="author-animation is-side" onClick={() => run(action)}>
            <span>{title}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function SideQuests({ attempt }: TabProps) {
  const [times] = useState(sideTimes);
  const [tramAt] = useState(tramStage);
  const [yadvigaAt] = useState(yadvigaStage);
  const [filmAt] = useState(filmStep);
  const [talkAt] = useState(talkStep);
  const [pupilsAt] = useState(() => pupils.map((p) => pupilStage(p.id)));

  return (
    <>
      <HQTools attempt={attempt} />

      <Quest title="Гномы" time={times.gnomes}>
        <Gnomes attempt={attempt} />
      </Quest>

      <Quest title={questTram.title} time={times.tram}>
        {tramAt === null ? <p className="author-hint">Рейс ушёл: сейчас уже после 31 декабря.</p> : null}
        <Stages stages={tramStages} current={tramAt} onPick={(i) => attempt(setTram(i))} />
        <p className="author-hint">
          Глава 1 и газета засчитаются, если ещё не пройдены. Как рейс уходит, видно на вкладке
          «Даты»: 1 января.
        </p>
      </Quest>

      <Quest title="Секретный ингредиент" time={times.yadviga}>
        <Stages stages={yadvigaStages} current={yadvigaAt} onPick={(i) => attempt(setYadviga(i))} />
      </Quest>

      <Quest title="Его любимый фильм" time={times.film}>
        <Stages stages={filmSteps} current={filmAt} onPick={(i) => attempt(setFilm(i))} />
        <p className="author-hint">
          Глава 3 засчитается, если ещё не пройдена. Цифры на пустой странице можно прочитать после
          урока Гоши.
        </p>
      </Quest>

      <Quest title="Разговор с Орешком" time={times.talk}>
        <Stages stages={talkSteps} current={talkAt} onPick={(i) => attempt(setTalk(i))} />
        <p className="author-hint">Главы 3 и 4 засчитаются, если ещё не пройдены.</p>
      </Quest>

      {pupils.map((pupil, k) => (
        <Quest key={pupil.id} title={pupil.task.title} time={times.pupil(pupil)}>
          <Stages stages={pupilStages} current={pupilsAt[k]} onPick={(i) => attempt(setPupil(pupil.id, i))} />
          <p className="author-hint">
            Код на карточке: {pupil.code}. Глава 2 засчитается, если ещё не пройдена; лицей откроется
            раньше даты.
          </p>
        </Quest>
      ))}
    </>
  );
}

const ALL = "all";

/** Pick one gnome or all of them, then the stage. */
function Gnomes({ attempt }: TabProps) {
  const [gnomes] = useState(() =>
    gnomeFriends.map((gnome) => {
      const stage = gnomeStage(gnome.id);
      return { ...gnome, stage, hearts: stage >= 2 ? readGnome(gnome.id).hearts : null };
    }),
  );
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

      <AuthorFriendship />

      <h3>{one ? `${one.title}, ${one.district}` : `Все гномы: ${gnomes.length}`}</h3>
      <Stages
        stages={gnomeStages}
        current={same ? chosen[0].stage : null}
        onPick={(i) => attempt(setGnomes(chosen.map((gnome) => gnome.id), i))}
      />
      <p className="author-hint">
        Основной квест останется на месте. Если глава 1 ещё не пройдена, она засчитается: без неё
        гномов нет на карте.
      </p>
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
      <button type="button" className="author-go" onClick={() => attempt(saveMoment("own").then(setOwn))}>
        Запомнить этот момент
      </button>
      {own || undo ? (
        <div className="author-card">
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
        </div>
      ) : null}

      <section>
        <h3>Ещё</h3>
        <div className="author-card">
          <a href={MAP_PAGE} target="_blank" rel="noreferrer">
            Карта истории ↗
          </a>
          <a href={STATUS_PAGE} target="_blank" rel="noreferrer">
            Где мы сейчас ↗
          </a>
          <button type="button" onClick={() => attempt(resetQuest())}>
            Начать всё сначала
            <small>И основной квест, и гномов. Это можно отменить.</small>
          </button>
        </div>
      </section>
    </>
  );
}
