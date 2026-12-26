import { useEffect, useRef, useState } from "react";
import { CafeEvent } from "../components/quest/CafeEvents";
import { Card, dealRoles, Go, Journal, NapkinWipe, RoleCards, RoleGuess, Silence } from "../components/quest/CafeSteps";
import { EvidenceFace } from "../components/quest/Evidence";
import { GnomesFilm, preloadGnomesFilmCode } from "../components/quest/lazyFilms";
import { MusicToggle } from "../components/quest/MusicToggle";
import { NoteIcon } from "../components/quest/NoteIcon";
import { PhotoInput } from "../components/quest/PhotoInput";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { QuestShot } from "../components/quest/QuestShot";
import { cafeEvents, emptyEvidence, questCafe as t } from "../config/questCafe";
import { hrefFor, navigate } from "../hooks/useRoute";
import { useTicker } from "../hooks/useTicker";
import { preloadGnomesFilm } from "../lib/gnomesFilm/sounds";
import { keepPhoto } from "../lib/paperPhotos";
import { isCafeOpen } from "../lib/questCafe";
import { silenceQuestMusic } from "../lib/questMusic";
import { sfxChime, sfxPsst, sfxRustle } from "../lib/sfx";
import { shrinkPhoto } from "../lib/shrinkPhoto";
import { readCafe, writeCafe, type CafeState, type Score } from "../storage/questCafe";
import { readMarket } from "../storage/questMarket";
import "../styles/quest-market.css";
import "../styles/quest-tram.css";
import "../styles/quest-cafe.css";

const PHOTO_SIDE = 900;
const empty = { ...emptyEvidence, id: "empty", look: "empty" as const };
const NOTHING_WON: Score = { her: 0, tim: 0 };

/** When the next event comes: the quiet before it is a part of the evening. */
const nextAfter = (events: number) => Date.now() + (t.watch.waits[events] ?? 0) * 60_000;

function stageOf(cafe: CafeState) {
  if (!cafe.quietSeen) return "quiet";
  if (!cafe.wiped) return "napkin";
  if (!cafe.roles) return "table";
  if (!cafe.rolesSeen) return "roles";
  if (!cafe.chair) return "chair";
  if (cafe.events < cafeEvents.length) return "watch";
  if (!cafe.endedAt) return "silence";
  if (!cafe.guessed) return "guess";
  if (!cafe.closed) return "report";
  if (!cafe.filmSeen) return "home";
  return "frame";
}

/** Chapter 4, part 1: nothing happens, and that is the point. */
export function QuestCafeScreen() {
  const [open] = useState(isCafeOpen);
  const [cafe, setCafe] = useState<CafeState>(readCafe);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** An event is on the screen; between them the phone only lies on the table. */
  const [inEvent, setInEvent] = useState(false);
  const [watching, setWatching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const now = useTicker(1000);

  useEffect(() => {
    if (!open) navigate({ name: "questTasks" });
  }, [open]);

  // he is silent, and so is the music
  useEffect(() => silenceQuestMusic(), []);

  const stage = stageOf(cafe);
  const signal = stage === "watch" && !inEvent && now >= (cafe.nextAt ?? 0);
  useEffect(() => {
    if (signal) sfxPsst();
  }, [signal]);

  // every step begins at its top
  useEffect(() => {
    bodyRef.current?.scrollTo(0, 0);
  }, [stage, inEvent]);

  // the film must begin together with its music
  const filmAhead = open && stage === "home";
  useEffect(() => {
    if (!filmAhead) return;
    preloadGnomesFilm();
    preloadGnomesFilmCode();
  }, [filmAhead]);

  if (!open) return null;

  const save = (change: Partial<CafeState>) => {
    const saved = writeCafe(change);
    setError(saved ? null : t.storageError);
    if (saved) setCafe(readCafe());
    return saved;
  };

  const eventDone = (won = NOTHING_WON, faces?: string) => {
    const { events, score } = readCafe();
    const saved = save({
      ...(faces ? { faces } : null),
      events: events + 1,
      nextAt: nextAfter(events + 1),
      score: { her: score.her + won.her, tim: score.tim + won.tim },
    });
    if (saved) setInEvent(false);
  };

  /** The third chair first, later their two drawings. */
  const takePhoto = async (picked: File) => {
    setBusy(true);
    try {
      const photo = await keepPhoto(await shrinkPhoto(picked, PHOTO_SIDE));
      if (readCafe().chair) eventDone(undefined, photo);
      else if (save({ chair: photo, nextAt: nextAfter(0) })) sfxChime();
    } catch {
      setError(t.photoError);
    } finally {
      setBusy(false);
    }
  };
  const shoot = () => inputRef.current?.click();

  const report = () => {
    const minutes = Math.max(1, Math.round(((cafe.endedAt ?? 0) - (cafe.startedAt ?? 0)) / 60_000));
    return [
      [t.report.minutes, `${minutes} мин`],
      [t.report.visitors, String(cafe.journal.length)],
      [t.report.score, `${cafe.score.her} : ${cafe.score.tim}`],
      [t.report.suspects, "0"],
      [t.report.chairs, "1"],
    ];
  };

  return (
    <section className={`quest-page is-tram is-cafe is-${stage}`} aria-labelledby="cafe-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "questTasks" })} aria-label="К задачам">
          ←
        </a>
        <h1 id="cafe-title" className="tg-header-title">
          {t.title}
        </h1>
        <MusicToggle />
      </header>

      <div className="tr-body cf-body" ref={bodyRef}>
        {stage === "quiet" ? (
          <div className="cf-quiet">
            <h2>{t.quiet.title}</h2>
            {t.quiet.lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <p className="cf-quiet-end">{t.quiet.text}</p>
            <Go quiet onClick={() => save({ quietSeen: true })}>
              {t.quiet.go}
            </Go>
          </div>
        ) : null}

        {stage === "napkin" ? <NapkinWipe onGo={() => save({ wiped: true })} /> : null}

        {stage === "table" ? (
          <Card title={t.roles.title}>
            <p>{t.roles.text}</p>
            <p className="cf-note">{t.place ? t.place.where : t.anyPlace}</p>
            <Go
              onClick={() => {
                sfxRustle();
                save({ startedAt: Date.now(), roles: dealRoles() });
              }}
            >
              {t.roles.start}
            </Go>
          </Card>
        ) : null}

        {stage === "roles" && cafe.roles ? (
          <RoleCards roles={cafe.roles} onDone={() => save({ rolesSeen: true })} />
        ) : null}

        {stage === "chair" ? (
          <Card title={t.chair.title}>
            <p>{t.chair.text}</p>
            <Go disabled={busy} onClick={shoot}>
              {t.chair.shoot}
            </Go>
            <p className="cf-note">{t.chair.hint}</p>
          </Card>
        ) : null}

        {stage === "watch" && !inEvent ? (
          <>
            <div className={`cf-radio${signal ? " is-ready" : ""}`}>
              <i aria-hidden="true" />
              <h2 role="status">{signal ? t.watch.ready : t.watch.title}</h2>
              {signal ? (
                <Go onClick={() => setInEvent(true)}>{t.watch.open}</Go>
              ) : (
                <>
                  <p>{t.watch.idle}</p>
                  <button type="button" className="cf-link" onClick={() => setInEvent(true)}>
                    {t.watch.skipWait}
                  </button>
                </>
              )}
            </div>
            <Journal
              journal={cafe.journal}
              onAdd={(id) => save({ journal: [...readCafe().journal, { id, at: Date.now() }] })}
            />
          </>
        ) : null}

        {stage === "watch" && inEvent ? (
          <>
            <CafeEvent
              key={cafe.events}
              id={cafeEvents[cafe.events]}
              onDone={eventDone}
              onShoot={shoot}
              busy={busy}
            />
            <button type="button" className="cf-link" disabled={busy} onClick={() => eventDone()}>
              {t.watch.skip}
            </button>
          </>
        ) : null}

        {stage === "silence" ? <Silence onEnd={() => save({ endedAt: Date.now() })} /> : null}

        {stage === "guess" && cafe.roles ? (
          <RoleGuess roles={cafe.roles} onDone={(guesses) => save({ guesses, guessed: true })} />
        ) : null}

        {stage === "report" ? (
          <Card title={t.report.title} className="is-paper">
            <dl>
              {report().map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className="cf-shots">
              <QuestShot photo={cafe.chair} label={t.report.chair} />
              {cafe.faces ? <QuestShot photo={cafe.faces} label={t.report.faces} /> : null}
            </div>
            <p className="cf-red">{t.report.end}</p>
            <Go
              onClick={() => {
                sfxRustle();
                save({ closed: true });
              }}
            >
              {t.report.close}
            </Go>
          </Card>
        ) : null}

        {stage === "home" ? (
          <Card title={t.home.title}>
            <QuestShot photo={cafe.chair} label={t.report.chair} />
            <p>{t.home.text}</p>
            <button type="button" className="tr-button cf-film" onClick={() => setWatching(true)}>
              <NoteIcon /> {t.home.go}
            </button>
            <p className="cf-note">{t.home.hint}</p>
          </Card>
        ) : null}

        {stage === "frame" ? (
          <div className="tr-actions cf-end">
            <h2>{t.frame.title}</h2>
            <div className="cf-frame">
              <EvidenceFace item={empty} />
            </div>
            <p>{t.frame.text}</p>
            {cafe.pinned ? (
              <a className="tr-button" href={hrefFor({ name: "quest" })}>
                {t.frame.toBoard}
              </a>
            ) : (
              <Go
                onClick={() => {
                  if (save({ pinned: true })) navigate({ name: "quest" });
                }}
              >
                {t.frame.pin}
              </Go>
            )}
          </div>
        ) : null}

        {error ? (
          <p className="tr-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      <QuestBottomBar active="questTasks" />
      {watching ? (
        <GnomesFilm
          chair={cafe.chair}
          square={Object.values(readMarket().photos)}
          onFinish={() => {
            setWatching(false);
            save({ filmSeen: true });
          }}
          onClose={() => setWatching(false)}
        />
      ) : null}
      <PhotoInput inputRef={inputRef} onPick={takePhoto} camera />
    </section>
  );
}
