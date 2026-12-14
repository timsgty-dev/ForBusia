import { useCallback, useEffect, useState } from "react";
import { MusicToggle } from "../components/quest/MusicToggle";
import { Newspaper, type Target } from "../components/quest/Newspaper";
import { NoteIcon } from "../components/quest/NoteIcon";
import { PaperEditing } from "../components/quest/PaperEditing";
import { PaperSafe } from "../components/quest/PaperSafe";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { PageSheet, SendSheet, StorySheet } from "../components/quest/StorySheet";
import { questPaper as t, rubrics, safe } from "../config/questPaper";
import { cameFrom, hrefFor, navigate } from "../hooks/useRoute";
import { useTicker } from "../hooks/useTicker";
import { isPaperOpen, isPaperReady, isRubricReady, paperPages, rubricGaps } from "../lib/questPaper";
import { sfxRustle, sfxWhoosh } from "../lib/sfx";
import { preloadStrangerTheme } from "../lib/strangerTheme";
import { editorSounds } from "../lib/editorFilm/sounds";
import {
  readPaper,
  writePaper,
  type PaperItem,
  type PaperState,
  type Story,
} from "../storage/questPaper";
import "../styles/quest-market.css";
import "../styles/quest-paper.css";

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const isFilled = (story: Story) =>
  Boolean(story.text?.trim() || story.headline?.trim() || story.photo);

/** Chapter 2: they make a newspaper about their year, the editor corrects it. */
export function QuestPaperScreen() {
  const [open] = useState(isPaperOpen);
  // the card on the home screen leads here too
  const [back] = useState(() => hrefFor({ name: cameFrom("home") ? "home" : "questTasks" }));
  const [paper, setPaper] = useState<PaperState>(readPaper);
  const [target, setTarget] = useState<Target | null>(null);
  const [page, setPage] = useState(0);
  const [sure, setSure] = useState(false);
  const [inOffice, setInOffice] = useState(false);
  const [atSafe, setAtSafe] = useState(false);
  const closeSafe = useCallback(() => setAtSafe(false), []);

  // the app left open overnight: the newspaper still arrives
  const nowMs = useTicker(60_000);
  useEffect(() => setPaper(readPaper()), [nowMs]);

  useEffect(() => {
    if (!open) navigate({ name: "questTasks" });
  }, [open]);

  // the film must begin together with its music
  useEffect(() => {
    if (!open) return;
    preloadStrangerTheme().catch(() => {});
    editorSounds.prepare().catch(() => {});
  }, [open]);

  const save = useCallback((change: Partial<PaperState>) => {
    const next = { ...readPaper(), ...change };
    const saved = writePaper(next);
    if (saved) setPaper(next);
    return saved;
  }, []);

  const saveItem = useCallback(
    (change: PaperItem) => {
      if (target?.kind === "rubric") {
        const { items } = readPaper();
        return save({ items: { ...items, [target.id]: { ...items[target.id], ...change } } });
      }
      if (target?.kind !== "story") return false;
      const stories = readPaper().stories.map((one) =>
        one.id === target.id ? { ...one, ...change } : one,
      );
      return save({ stories });
    },
    [target, save],
  );

  /** An event that was opened and left blank does not stay on the page. */
  const closeSheet = useCallback(() => {
    const { stories } = readPaper();
    if (!stories.every(isFilled)) save({ stories: stories.filter(isFilled) });
    setTarget(null);
  }, [save]);

  const edit = (next: Target) => {
    if (next.kind !== "newStory") {
      setTarget(next);
      return;
    }
    const id = newId();
    if (save({ stories: [...readPaper().stories, { id, page: next.page }] })) {
      setTarget({ kind: "story", id });
    }
  };

  /** Swaps with the neighbour on the same page. */
  const moveStory = (id: string, dir: -1 | 1) => {
    const stories = [...readPaper().stories];
    const from = stories.findIndex((one) => one.id === id);
    if (from < 0) return;
    let to = from + dir;
    while (stories[to] && stories[to].page !== stories[from].page) to += dir;
    if (!stories[to]) return;
    [stories[from], stories[to]] = [stories[to], stories[from]];
    sfxRustle();
    save({ stories });
  };

  const removeStory = (id: string) => {
    save({ stories: readPaper().stories.filter((one) => one.id !== id) });
    setTarget(null);
  };

  const namePage = (title: string, id?: string) => {
    const { pages } = readPaper();
    const own = id ?? newId();
    const next = id
      ? pages.map((one) => (one.id === id ? { ...one, title } : one))
      : [...pages, { id: own, title }];
    if (!save({ pages: next })) return;
    setPage(paperPages(readPaper(), true).findIndex((one) => one.id === own));
    setTarget(null);
  };

  const removePage = (id: string) => {
    const { pages, stories } = readPaper();
    save({
      pages: pages.filter((one) => one.id !== id),
      stories: stories.filter((one) => one.page !== id),
    });
    setPage((now) => Math.max(0, now - 1));
    setTarget(null);
  };

  const send = () => {
    setSure(false);
    const { stories, filmSeen } = readPaper();
    sfxWhoosh();
    if (save({ stories: stories.filter(isFilled), sent: true, sentAt: Date.now() })) {
      setPage(0);
      setInOffice(!filmSeen);
    }
  };

  const next = rubrics.find((one) => !isRubricReady(one, paper));
  const isBegun = Object.values(paper.items).some(
    (item) => item?.text?.trim() || item?.headline?.trim() || item?.photo,
  );
  const fillNext = () => {
    if (!next) return;
    setPage(paperPages(paper, true).findIndex((one) => one.rubrics.includes(next.id)));
    edit({ kind: "rubric", id: next.id });
  };

  if (!open) return null;

  const rubric =
    target?.kind === "rubric" ? rubrics.find((one) => one.id === target.id) : undefined;
  const story =
    target?.kind === "story" ? paper.stories.find((one) => one.id === target.id) : undefined;
  const ownPageId = target?.kind === "page" ? target.id : undefined;

  return (
    <section className="quest-page" aria-labelledby="paper-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={back} aria-label="Назад">
          ←
        </a>
        <h1 id="paper-title" className="tg-header-title">
          {t.title}
        </h1>
        <button
          type="button"
          className="tg-icon-btn tg-music"
          aria-label={safe.open}
          onClick={() => setAtSafe(true)}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="16" rx="2" />
            <circle cx="12" cy="11" r="3.500" />
            <path d="M12 5.500v2M12 14.500v2M6.500 11h2M15.500 11h2M6 19v2M18 19v2" />
          </svg>
        </button>
        <MusicToggle />
      </header>

      <div className={`np-view${paper.started ? " is-book" : ""}`}>
        {paper.started ? (
          <Newspaper
            paper={paper}
            index={page}
            onIndex={setPage}
            corrected={paper.received && paper.filmSeen}
            onEdit={paper.sent ? undefined : edit}
          />
        ) : (
          <div className="np-letter">
            <strong>{t.letter.from}</strong>
            {t.letter.text.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <b>{t.letter.sign}</b>
          </div>
        )}
      </div>

      <div className="market-panel">
        {!paper.started ? (
          <button
            type="button"
            className="market-button"
            onClick={() => {
              sfxRustle();
              save({ started: true });
            }}
          >
            {t.letter.start}
          </button>
        ) : paper.pinned ? (
          <a className="market-button" href={hrefFor({ name: "quest" })}>
            {t.toBoard}
          </a>
        ) : paper.sent && !paper.filmSeen ? (
          <>
            <p>{paper.received ? t.peekReceived : t.peek}</p>
            <button type="button" className="market-button" onClick={() => setInOffice(true)}>
              <span className="has-note">
                {t.peekAnswer} <NoteIcon />
              </span>
            </button>
          </>
        ) : paper.received ? (
          <>
            <p>{t.received}</p>
            <button
              type="button"
              className="market-button"
              onClick={() => {
                sfxRustle();
                if (save({ pinned: true })) navigate({ name: "quest" });
              }}
            >
              {t.pin}
            </button>
          </>
        ) : paper.sent ? (
          <p>{t.inOffice}</p>
        ) : isPaperReady(paper) ? (
          <>
            <p>{t.ready}</p>
            <button type="button" className="market-button" onClick={() => setSure(true)}>
              <span className="has-note">
                {t.send} {paper.filmSeen ? null : <NoteIcon />}
              </span>
            </button>
          </>
        ) : isBegun && next ? (
          <>
            <p>
              {t.readyCount} {rubrics.filter((one) => isRubricReady(one, paper)).length} из{" "}
              {rubrics.length}. {next.title}. {t.missing} {rubricGaps(next, paper).join(", ")}
            </p>
            <button type="button" className="market-button is-quiet" onClick={fillNext}>
              {t.fillNext}
            </button>
          </>
        ) : (
          <p>{t.hint}</p>
        )}
      </div>

      <QuestBottomBar active="questTasks" />

      {rubric ? (
        <StorySheet
          key={rubric.id}
          title={rubric.title}
          ask={rubric.ask}
          item={paper.items[rubric.id] ?? {}}
          textPlaceholder={rubric.placeholder}
          headlinePlaceholder={rubric.headline ?? t.headlineOptional}
          withPhoto={rubric.photo}
          onSave={saveItem}
          onClose={closeSheet}
        />
      ) : null}
      {story ? (
        <StorySheet
          key={story.id}
          title={t.storyTitle}
          ask={t.storyAsk}
          item={story}
          headlinePlaceholder={t.headlineOptional}
          withDate
          withPhoto
          onSave={saveItem}
          onClose={closeSheet}
          onMove={(dir) => moveStory(story.id, dir)}
          onRemove={() => removeStory(story.id)}
        />
      ) : null}
      {target?.kind === "page" ? (
        <PageSheet
          name={paper.pages.find((one) => one.id === ownPageId)?.title}
          onDone={(name) => namePage(name, ownPageId)}
          onClose={() => setTarget(null)}
          onRemove={ownPageId ? () => removePage(ownPageId) : undefined}
        />
      ) : null}
      {sure ? <SendSheet onSend={send} onClose={() => setSure(false)} /> : null}
      {atSafe ? (
        <PaperSafe
          hasPaper={paper.started}
          onClose={closeSafe}
          onRestored={() => {
            setPaper(readPaper());
            setPage(0);
            setSure(false);
            setAtSafe(false);
          }}
        />
      ) : null}
      {inOffice ? (
        <PaperEditing
          paper={paper}
          onClose={() => setInOffice(false)}
          onFinish={() => {
            // left earlier, it starts again: only its last button counts
            save({ filmSeen: true });
            setInOffice(false);
          }}
        />
      ) : null}
    </section>
  );
}
