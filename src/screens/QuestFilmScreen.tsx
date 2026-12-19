import { useEffect, useRef, useState } from "react";
import { EvidenceFace } from "../components/quest/Evidence";
import { Opening, Rules, Sealed, Show } from "../components/quest/FilmSteps";
import { preloadScenaristFilmCode, ScenaristFilm } from "../components/quest/lazyFilms";
import { MusicToggle } from "../components/quest/MusicToggle";
import { NoteIcon } from "../components/quest/NoteIcon";
import { PhotoInput } from "../components/quest/PhotoInput";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { QuestShot } from "../components/quest/QuestShot";
import { ScriptBook } from "../components/quest/ScriptBook";
import { napkinEvidence } from "../config/questCinema";
import { questFilm as t } from "../config/questFilm";
import { hrefFor, navigate } from "../hooks/useRoute";
import { keepPhoto } from "../lib/paperPhotos";
import { canReadDigits, filmStage, isFilmOpen } from "../lib/questFilm";
import { preloadScenaristFilm } from "../lib/scenaristFilm/sounds";
import { sfxChime, sfxRustle, sfxSelect } from "../lib/sfx";
import { shrinkPhoto } from "../lib/shrinkPhoto";
import { readFilm, writeFilm, type FilmState } from "../storage/questFilm";
import "../styles/quest-market.css";
import "../styles/quest-tram.css";
import "../styles/quest-cinema.css";
import "../styles/quest-film.css";

const PHOTO_SIDE = 900;

const napkin = { ...napkinEvidence, id: "napkin", look: "napkin" as const };

/** What the photo should show: a screen, a blanket and four feet. */
const FeetArt = () => (
  <svg viewBox="0 0 240 150" aria-hidden="true">
    <rect x="52" y="8" width="136" height="76" rx="5" fill="#0d1124" stroke="#4b5078" strokeWidth="4" />
    <path d="M64 20h112v52H64z" fill="#b9c8ff" opacity=".75" />
    <g fill="#f4ead5" stroke="#c9b58c" strokeWidth="2">
      <path d="M70 112c-3-18 3-26 10-26s12 8 8 26zM96 112c-2-18 3-26 10-26s11 8 8 26zM126 112c-2-18 2-26 9-26s12 8 9 26zM152 112c-3-18 2-26 9-26s12 8 8 26z" />
    </g>
    <path d="M30 150c4-36 44-46 90-46s86 10 90 46z" fill="#a43a3f" />
    <path d="M60 150c6-24 14-34 26-41M102 105c-4 14-6 28-6 45M138 105c4 14 6 28 6 45M180 150c-6-24-14-34-26-41M40 128c50-12 110-12 160 0" fill="none" stroke="#e9b36a" strokeWidth="3" />
  </svg>
);

/** The side task after chapter 3: his favourite film at home, his predictions and his script. */
export function QuestFilmScreen() {
  const [open] = useState(isFilmOpen);
  const [film, setFilm] = useState<FilmState>(readFilm);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [watching, setWatching] = useState(false);
  // the script may open on its last page, see ScriptBook
  const [atEnd, setAtEnd] = useState(() => canReadDigits(readFilm()));
  const inputRef = useRef<HTMLInputElement>(null);
  const stage = filmStage(film);
  // not during their film: the phone must rest then
  const nearScene = open && (stage === "open" || stage === "photo" || stage === "after");

  useEffect(() => {
    if (!open) navigate({ name: "questTasks" });
  }, [open]);

  // the scene must begin together with its music
  useEffect(() => {
    if (!nearScene) return;
    preloadScenaristFilm();
    preloadScenaristFilmCode();
  }, [nearScene]);

  if (!open) return null;

  const save = (change: Partial<FilmState>) => {
    const saved = writeFilm(change);
    setError(saved ? null : t.storageError);
    if (saved) setFilm(readFilm());
    return saved;
  };

  const takePhoto = async (picked: File) => {
    setBusy(true);
    try {
      const photo = await keepPhoto(await shrinkPhoto(picked, PHOTO_SIDE));
      if (save({ photo })) sfxChime();
    } catch {
      setError(t.photoError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`quest-page is-tram is-film is-${stage}`} aria-labelledby="film-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "questTasks" })} aria-label="К задачам">
          ←
        </a>
        <h1 id="film-title" className="tg-header-title">
          {t.title}
        </h1>
        {stage === "show" ? null : <MusicToggle />}
      </header>

      <div className="tr-body ff-body">
        {stage === "invite" ? (
          <div className="tr-actions ff-invite">
            <div className="cn-napkin">
              <EvidenceFace item={napkin} />
            </div>
            <h2>{t.invite.title}</h2>
            <p>{t.invite.text}</p>
            <button
              type="button"
              className="tr-button"
              onClick={() => {
                sfxSelect();
                save({ invited: true });
              }}
            >
              {t.invite.go}
            </button>
          </div>
        ) : null}

        {stage === "rules" ? <Rules onDone={() => save({ ready: true })} /> : null}
        {stage === "sealed" ? <Sealed onStart={() => save({ startedAt: Date.now() })} /> : null}
        {stage === "show" ? <Show startedAt={film.startedAt!} onDone={() => save({ endedAt: Date.now() })} /> : null}
        {stage === "open" ? (
          <Opening
            film={film}
            onMark={(id, hit) => save({ marks: { ...readFilm().marks, [id]: hit } })}
            onDone={() => save({ judged: true })}
          />
        ) : null}

        {stage === "photo" ? (
          <div className="tr-actions ff-photo">
            <FeetArt />
            <h2>{t.photo.title}</h2>
            <p>{t.photo.text}</p>
            <button type="button" className="tr-button" disabled={busy} onClick={() => inputRef.current?.click()}>
              {t.photo.shoot}
            </button>
          </div>
        ) : null}

        {stage === "after" ? (
          <div className="cn-hall">
            <span className="cn-screen" aria-hidden="true">
              <span className="cn-roll">
                <b>КОНЕЦ</b>
                <i>…</i>
              </span>
            </span>
            <div className="tr-actions">
              <QuestShot photo={film.photo} label={t.after.shot} />
              <p>{t.after.text}</p>
              <button
                type="button"
                className="tr-button cn-stay"
                onClick={() => {
                  sfxRustle();
                  setWatching(true);
                }}
              >
                <NoteIcon /> {t.after.stay}
              </button>
            </div>
          </div>
        ) : null}

        {stage === "script" ? (
          <>
            <ScriptBook
              film={film}
              onRub={() => save({ rubbed: true })}
              onRead={() => save({ read: true })}
              onEnd={() => setAtEnd(true)}
            />
            <div className="tr-actions ff-end">
              {film.pinned ? (
                <a className="tr-button" href={hrefFor({ name: "quest" })}>
                  {t.book.toBoard}
                </a>
              ) : (
                <button
                  type="button"
                  className="tr-button"
                  disabled={!atEnd}
                  onClick={() => {
                    if (save({ pinned: true })) {
                      sfxChime();
                      navigate({ name: "quest" });
                    }
                  }}
                >
                  {atEnd ? t.book.pin : t.book.toEnd}
                </button>
              )}
              <button type="button" className="tr-link" onClick={() => setWatching(true)}>
                <NoteIcon /> {t.book.again}
              </button>
            </div>
          </>
        ) : null}

        {error ? (
          <p className="tr-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      {stage === "show" ? null : <QuestBottomBar active="questTasks" />}

      {watching ? (
        <ScenaristFilm
          onFinish={() => {
            setWatching(false);
            save({ sceneSeen: true });
          }}
          onClose={() => setWatching(false)}
        />
      ) : null}

      <PhotoInput inputRef={inputRef} onPick={takePhoto} camera />
    </section>
  );
}
