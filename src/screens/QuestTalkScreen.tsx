import { useEffect, useRef, useState } from "react";
import { Go } from "../components/quest/CafeSteps";
import { MusicToggle } from "../components/quest/MusicToggle";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { Bet, Envelope, NutSays, Report, Table, Theatre } from "../components/quest/TalkSteps";
import { questTalk as t } from "../config/questTalk";
import { hrefFor, navigate } from "../hooks/useRoute";
import { isTalkOpen, tableClues, talkStage } from "../lib/questTalk";
import { sfxLampOn, sfxLampOut } from "../lib/sfx";
import { readSiege } from "../storage/questSiege";
import { readTalk, writeTalk, type TalkState } from "../storage/questTalk";
import "../styles/quest-helper.css";
import "../styles/quest-ideas.css";
import "../styles/quest-market.css";
import "../styles/quest-tram.css";
import "../styles/quest-talk.css";

/** After his last words the lamp burns a little longer, then goes out by itself. */
const LAMP_MS = 3200;
const DARK_MS = 3000;

/** The side task after the stakeout: a night, a lamp, the clues and four versions of his silence. */
export function QuestTalkScreen() {
  const [open] = useState(isTalkOpen);
  const [talk, setTalk] = useState<TalkState>(readTalk);
  const [clues] = useState(tableClues);
  const [error, setError] = useState<string | null>(null);
  /** The report has just been closed: good night. */
  const [night, setNight] = useState<"words" | "dark" | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const stage = talkStage(talk);

  useEffect(() => {
    if (!open) navigate({ name: "questTasks" });
  }, [open]);

  useEffect(() => {
    bodyRef.current?.scrollTo(0, 0);
  }, [stage]);

  useEffect(() => {
    if (!night) return;
    // his last words stand below the report
    if (night === "words") bodyRef.current?.scrollTo(0, bodyRef.current.scrollHeight);
    else sfxLampOut();
    const id = window.setTimeout(
      () => (night === "words" ? setNight("dark") : navigate({ name: "questTasks" })),
      night === "words" ? LAMP_MS : DARK_MS,
    );
    return () => window.clearTimeout(id);
  }, [night]);

  if (!open) return null;

  const save = (change: Partial<TalkState>) => {
    const saved = writeTalk(change);
    setError(saved ? null : t.storageError);
    if (saved) setTalk(readTalk());
    return saved;
  };

  return (
    <section className={`quest-page is-tram is-talk is-${stage}`} aria-labelledby="talk-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "questTasks" })} aria-label="К задачам">
          ←
        </a>
        <h1 id="talk-title" className="tg-header-title">
          {t.title}
        </h1>
        <MusicToggle />
      </header>

      <div className="tr-body tk-body" ref={bodyRef}>
        {stage === "hello" ? (
          <div className="tk-hello">
            <span className="tk-lamp" aria-hidden="true" />
            <NutSays text={t.hello.text} />
            <Go
              onClick={() => {
                sfxLampOn();
                save({ begun: true });
              }}
            >
              {t.hello.go}
            </Go>
          </div>
        ) : null}

        {stage === "table" ? (
          <Table
            clues={clues}
            talk={talk}
            onRead={(id, reading) => save({ readings: { ...readTalk().readings, [id]: reading } })}
            onDone={() => save({ laid: true })}
          />
        ) : null}

        {stage === "theatre" ? (
          <Theatre
            seen={talk.seen}
            onSeen={(id) => save({ seen: [...new Set([...readTalk().seen, id])] })}
            onDone={() => save({ shown: true })}
          />
        ) : null}

        {stage === "bet" ? (
          <Bet bet={talk.bet} onSeal={(bet) => save({ bet })} onDone={() => save({ sealed: true })} />
        ) : null}

        {stage === "report" ? (
          <>
            <Report talk={talk} />
            {talk.bet && readSiege().woke ? (
              <Envelope bet={talk.bet} opened={talk.opened} onOpen={() => save({ opened: true })} />
            ) : null}
            {night ? (
              <NutSays text={t.report.good} />
            ) : talk.closed ? (
              <a className="tr-button" href={hrefFor({ name: "questTasks" })}>
                {t.report.toTasks}
              </a>
            ) : (
              <Go
                onClick={() => {
                  if (save({ closed: true })) setNight("words");
                }}
              >
                {t.report.close}
              </Go>
            )}
          </>
        ) : null}

        {error ? (
          <p className="tr-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      <QuestBottomBar active="questTasks" />
      {night === "dark" ? <div className="tk-dark" aria-hidden="true" /> : null}
    </section>
  );
}
