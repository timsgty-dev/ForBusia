import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { useEscape } from "../../hooks/useEscape";
import { navigate } from "../../hooks/useRoute";
import { authorAnimations, authorFilms, type AuthorAnimation } from "../../lib/authorAnimations";
import { addRecent, authorCatalog, searchCatalog } from "../../lib/authorCatalog";
import { isClockMoved } from "../../lib/authorClock";
import { authorDates } from "../../lib/authorDates";
import { readSave, refreshScreen, restoreSave, returnToToday, travelTo, type Save } from "../../lib/questMoments";
import { AuthorBureau } from "./AuthorBureau";
import { AuthorDates, format, hourOf, visited } from "./author/AuthorDates";
import { AuthorFilms } from "./author/AuthorFilms";
import { AuthorMovies } from "./author/AuthorMovies";
import { AuthorNow } from "./author/AuthorNow";
import { AuthorQuest } from "./author/AuthorQuest";
import { AuthorSearch, firstFound } from "./author/AuthorSearch";
import { AuthorSide } from "./author/AuthorSide";
import { Icon, type Attempt } from "./author/parts";
import "../../styles/quest-author.css";

// apart: they bring the styles of the quest with them
const AuthorFactions = lazy(() =>
  import("./author/AuthorFactions").then((m) => ({ default: m.AuthorFactions })),
);
const AnimationShow = lazy(() =>
  import("./AnimationShow").then((m) => ({ default: m.AnimationShow })),
);

/** The page stays chosen through the reloads of every jump: «side», or «side/tram». */
const PLACE_KEY = "kotik.author.place";

/** Разделы меню. Основной и дополнительные квесты всегда в разных. */
const pages = [
  { id: "now", title: "Сейчас" },
  { id: "quest", title: "Квест" },
  { id: "side", title: "Доп." },
  { id: "bureau", title: "Бюро" },
  { id: "factions", title: "Фракции" },
  { id: "movies", title: "Фильмы" },
  { id: "films", title: "Анимации" },
  { id: "dates", title: "Даты" },
] as const;
type PageId = (typeof pages)[number]["id"];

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
  const [playing, setPlaying] = useState<{ animation: AuthorAnimation; inRow: boolean; run: number } | null>(null);
  const [lastPlayed, setLastPlayed] = useState<string>();

  const play = (animation: AuthorAnimation, inRow = false) => {
    // the prologue under the show would go on with its sounds
    if (inPrologue) navigate({ name: "home" });
    if (!playing) hideFirstTimes();
    setLastPlayed(animation.id);
    setPlaying((now) => ({ animation, inRow, run: (now?.run ?? 0) + 1 }));
  };
  const stop = useCallback(() => {
    returnFirstTimes();
    setPlaying(null);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // by the place of the key: the layout may be Russian
      if (event.code !== "KeyK" || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      setOpen(true);
      document.querySelector<HTMLInputElement>(".author-search input")?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (playing) {
    const { animation, inRow } = playing;
    const list = inRow ? authorFilms : authorAnimations;
    const index = list.indexOf(animation);
    return (
      <Suspense fallback={null}>
        <AnimationShow
          key={playing.run}
          animation={animation}
          before={list[index - 1]}
          after={list[index + 1]}
          inRow={inRow}
          onPlay={(one) => play(one, inRow)}
          onClose={stop}
        />
      </Suspense>
    );
  }
  if (open) {
    return <Panel inPrologue={inPrologue} lastPlayed={lastPlayed} onPlay={play} onClose={() => setOpen(false)} />;
  }
  return (
    <>
      <button
        type="button"
        className="author-tab"
        aria-label="Меню автора (только для тебя)"
        title="Меню автора, Ctrl+K"
        onClick={() => setOpen(true)}
      >
        <Icon name="now" />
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

type PanelProps = {
  inPrologue: boolean;
  lastPlayed?: string;
  onPlay: (animation: AuthorAnimation, inRow?: boolean) => void;
  onClose: () => void;
};

function readPlace(): { page: PageId; detail?: string } {
  const [id, detail] = (window.sessionStorage.getItem(PLACE_KEY) ?? "").split("/");
  return { page: pages.find((page) => page.id === id)?.id ?? "now", detail };
}

/** On a phone the keyboard would cover the menu. */
const hasKeyboard = () => window.matchMedia("(hover: hover) and (min-width: 561px)").matches;

function Panel({ inPrologue, lastPlayed, onPlay, onClose }: PanelProps) {
  const [{ page, detail }, setPlace] = useState(readPlace);
  const [catalog] = useState(authorCatalog);
  const [query, setQuery] = useState("");
  const [error, setError] = useState(false);
  const [undo, setUndo] = useState<Save>();
  const [dirty, setDirty] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const found = searchCatalog(catalog, query);

  const loadUndo = () => void readSave("undo").then(setUndo, () => {});
  useEffect(loadUndo, []);
  // after a jump the place she is in must be in sight
  useEffect(() => {
    body.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  }, []);

  const attempt: Attempt = (action) => {
    setError(false);
    action.then(loadUndo, () => setError(true));
  };
  const launch = (id: string) => {
    const action = catalog.find((one) => one.id === id);
    if (!action) return setError(true);
    addRecent(id);
    if (action.animation) onPlay(action.animation);
    else if (action.run) attempt(action.run());
  };
  const go = (to: PageId, part?: string) => {
    window.sessionStorage.setItem(PLACE_KEY, part ? `${to}/${part}` : to);
    setQuery("");
    setPlace({ page: to, detail: part });
    // every page opens from its top
    body.current?.scrollTo(0, 0);
  };
  const close = () => (dirty ? refreshScreen() : onClose());
  // one step back at a time
  useEscape(() => {
    if (query) setQuery("");
    else if (detail) go(page);
    else close();
  });

  return (
    <div className="author-menu" role="dialog" aria-label="Меню автора">
      <nav className="author-rail" aria-label="Разделы меню автора">
        {pages.map(({ id, title }) => (
          <button key={id} type="button" aria-current={!query && page === id ? "page" : undefined} onClick={() => go(id)}>
            <Icon name={id} />
            {title}
          </button>
        ))}
      </nav>

      <div className="author-main">
        <header>
          <label className="author-search">
            <Icon name="search" />
            <input
              type="search"
              value={query}
              autoFocus={hasKeyboard()}
              placeholder="Найти сцену, гнома, дату"
              aria-label="Найти в меню автора"
              onChange={(event) => {
                setQuery(event.target.value);
                body.current?.scrollTo(0, 0);
              }}
              onKeyDown={(event) => {
                const first = event.key === "Enter" ? firstFound(found) : undefined;
                if (first) launch(first.id);
              }}
            />
          </label>
          <button
            type="button"
            disabled={!undo}
            aria-label="Отменить последний переход"
            title={undo ? `Отменить: вернуться в «${undo.title}»` : "Отменять пока нечего"}
            onClick={() => attempt(restoreSave("undo"))}
          >
            <Icon name="undo" />
          </button>
          <button type="button" aria-label="Закрыть" onClick={close}>
            <Icon name="close" />
          </button>
        </header>

        <div className="author-body" ref={body}>
          {error ? <p role="alert">Не получилось. Обнови страницу и попробуй ещё раз.</p> : null}
          {isClockMoved() ? (
            <div className="author-moved">
              <span>
                Приложение живёт в другом дне
                <b>
                  {format(Date.now(), { day: "numeric", month: "long", weekday: "long" })}, {hourOf(Date.now())}
                </b>
              </span>
              <button type="button" onClick={() => attempt(returnToToday())}>
                В сегодня
              </button>
            </div>
          ) : null}
          {query.trim() ? (
            <AuthorSearch key={query} found={found} launch={launch} />
          ) : page === "now" ? (
            <AuthorNow inPrologue={inPrologue} catalog={catalog} undo={undo} attempt={attempt} launch={launch} />
          ) : page === "quest" ? (
            <AuthorQuest inPrologue={inPrologue} launch={launch} />
          ) : page === "side" ? (
            <AuthorSide key={detail} detail={detail} onOpen={(part) => go("side", part)} launch={launch} />
          ) : page === "bureau" ? (
            <AuthorBureau attempt={attempt} launch={launch} onDirty={() => setDirty(true)} />
          ) : page === "factions" ? (
            <Suspense fallback={null}>
              <AuthorFactions />
            </Suspense>
          ) : page === "movies" ? (
            <AuthorMovies lastPlayed={lastPlayed} onPlay={(film) => onPlay(film, true)} />
          ) : page === "films" ? (
            <AuthorFilms lastPlayed={lastPlayed} launch={launch} />
          ) : (
            <AuthorDates launch={launch} />
          )}
        </div>
      </div>
    </div>
  );
}
