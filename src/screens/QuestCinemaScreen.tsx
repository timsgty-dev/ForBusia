import { useEffect, useRef, useState, type CSSProperties } from "react";
import { NapkinStudy, ReviewForm, SeatPicker, SnackPick, type Seats } from "../components/quest/CinemaSteps";
import { EvidenceFace } from "../components/quest/Evidence";
import { CinemaFilm, preloadCinemaFilmCode } from "../components/quest/lazyFilms";
import { MusicToggle } from "../components/quest/MusicToggle";
import { NoteIcon } from "../components/quest/NoteIcon";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { QuestShot } from "../components/quest/QuestShot";
import { napkinEvidence, questCinema as t } from "../config/questCinema";
import { hrefFor, navigate } from "../hooks/useRoute";
import { preloadCinemaFilm } from "../lib/cinemaFilm/sounds";
import { keepPhoto } from "../lib/paperPhotos";
import { isCinemaOpen } from "../lib/questCinema";
import { sfxChime, sfxRip, sfxRustle } from "../lib/sfx";
import { shrinkPhoto } from "../lib/shrinkPhoto";
import { readCinema, writeCinema, type CinemaState } from "../storage/questCinema";
import "../styles/quest-market.css";
import "../styles/quest-tram.css";
import "../styles/quest-cinema.css";

const PHOTO_SIDE = 900;
/** Bulbs around the poster, on each long and short side. */
const BULBS = { long: 9, short: 6 };
/** The stub flies off before the hall goes dark. */
const TEAR_MS = 1600;

const napkin = { ...napkinEvidence, id: "napkin", look: "napkin" as const };

/** The lit frame of the poster: bulbs that run round. */
function Bulbs() {
  const all = 2 * (BULBS.long + BULBS.short);
  return (
    <span className="cn-bulbs" aria-hidden="true">
      {Array.from({ length: all }, (_, i) => {
        const side = i < BULBS.long ? 0 : i < BULBS.long + BULBS.short ? 1 : i < 2 * BULBS.long + BULBS.short ? 2 : 3;
        const index = [0, BULBS.long, BULBS.long + BULBS.short, 2 * BULBS.long + BULBS.short][side];
        const count = side % 2 ? BULBS.short : BULBS.long;
        const p = ((i - index + 0.5) / count) * 100;
        const place =
          side === 0 ? { left: `${p}%`, top: "0" }
          : side === 1 ? { left: "100%", top: `${p}%` }
          : side === 2 ? { left: `${100 - p}%`, top: "100%" }
          : { left: "0", top: `${100 - p}%` };
        return <i key={i} style={{ ...place, "--i": i } as CSSProperties} />;
      })}
    </span>
  );
}

/** Two tickets for seats side by side; the stub is torn off at the control. */
function Tickets({ torn, seats }: { torn: boolean; seats: Seats }) {
  return (
    <div className={`cn-tickets${torn ? " is-torn" : ""}`} aria-hidden="true">
      {[0, 1].map((seat) => (
        <span key={seat} className="cn-ticket">
          <span className="cn-ticket-main">
            <small>KINO · Sala 3</small>
            <b>{t.movie}</b>
            <small>Rząd {seats.row} · Miejsce {seat ? seats.b : seats.a}</small>
          </span>
          <span className="cn-ticket-stub">
            <small>{t.stub.torn}</small>
            <b>{seat ? seats.b : seats.a}</b>
          </span>
        </span>
      ))}
    </div>
  );
}

/** Chapter 3: the film from his correction, and the scene after the credits. */
export function QuestCinemaScreen() {
  const [open] = useState(isCinemaOpen);
  const [cinema, setCinema] = useState<CinemaState>(readCinema);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tearing, setTearing] = useState(false);
  const [watching, setWatching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) navigate({ name: "questTasks" });
  }, [open]);

  // the film must begin together with its music
  useEffect(() => {
    if (!open) return;
    preloadCinemaFilm();
    preloadCinemaFilmCode();
  }, [open]);

  useEffect(() => {
    if (!tearing) return;
    const id = window.setTimeout(() => setTearing(false), TEAR_MS);
    return () => window.clearTimeout(id);
  }, [tearing]);

  if (!open) return null;

  const save = (change: Partial<CinemaState>) => {
    const saved = writeCinema(change);
    setError(saved ? null : t.storageError);
    if (saved) setCinema(readCinema());
    return saved;
  };

  const takePhoto = async (picked: File) => {
    setBusy(true);
    try {
      const photo = await keepPhoto(await shrinkPhoto(picked, PHOTO_SIDE));
      if (save({ tickets: photo, shotAt: Date.now() })) {
        setTearing(true);
        sfxRip();
      }
    } catch {
      setError(t.photoError);
    } finally {
      setBusy(false);
    }
  };

  const stage = !cinema.seats
    ? "seats"
    : !cinema.snack
      ? "snack"
      : !cinema.tickets
        ? "poster"
        : tearing
          ? "tear"
          : !cinema.reviewed
            ? "review"
            : !cinema.filmSeen
              ? "dark"
              : !cinema.studied
                ? "study"
                : "napkin";
  const poster = (
    <div className="cn-poster">
      <Bulbs />
      <p className="cn-tonight">{t.poster.tonight}</p>
      <p className="cn-movie">{t.movie}</p>
      <p className="cn-red">{t.poster.note}</p>
    </div>
  );

  return (
    <section className={`quest-page is-tram is-cinema is-${stage}`} aria-labelledby="cinema-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "questTasks" })} aria-label="К задачам">
          ←
        </a>
        <h1 id="cinema-title" className="tg-header-title">
          {t.title}
        </h1>
        <MusicToggle />
      </header>

      <div className="tr-body cn-body">
        {stage === "seats" ? (
          <>
            {poster}
            <SeatPicker onPick={(seats) => save({ seats })} />
          </>
        ) : null}

        {stage === "snack" && cinema.seats ? (
          <>
            <Tickets torn={false} seats={cinema.seats} />
            <SnackPick onPick={(snack) => save({ snack })} />
          </>
        ) : null}

        {(stage === "poster" || stage === "tear") && cinema.seats ? (
          <>
            {poster}
            <Tickets torn={stage === "tear"} seats={cinema.seats} />
            {stage === "poster" ? (
              <div className="tr-actions">
                <p>{t.poster.text}</p>
                <button
                  type="button"
                  className="tr-button"
                  disabled={busy}
                  onClick={() => inputRef.current?.click()}
                >
                  {t.poster.shoot}
                </button>
                <p className="tr-note">{t.poster.hint}</p>
              </div>
            ) : null}
          </>
        ) : null}

        {stage === "review" ? (
          <ReviewForm onSend={(review) => save({ ...review, reviewed: true })} />
        ) : null}

        {stage === "study" ? (
          <NapkinStudy
            found={cinema.found ?? []}
            cupMoved={Boolean(cinema.cupMoved)}
            stars={cinema.stars ?? 0}
            onCup={() => save({ cupMoved: true })}
            onDone={() => save({ studied: true })}
            onFind={(id) => {
              const found = readCinema().found ?? [];
              if (!found.includes(id)) save({ found: [...found, id] });
            }}
          />
        ) : null}

        {stage === "dark" ? (
          <div className="cn-hall">
            <span className="cn-screen" aria-hidden="true">
              <span className="cn-roll">
                <b>КОНЕЦ</b>
                <i>…</i>
              </span>
            </span>
            <span className="cn-seats" aria-hidden="true" />
            <div className="tr-actions">
              <QuestShot photo={cinema.tickets} label={t.napkin.tickets} />
              <p>{t.stub.text}</p>
              <button
                type="button"
                className="tr-button cn-stay"
                onClick={() => {
                  sfxRustle();
                  setWatching(true);
                }}
              >
                <NoteIcon /> {t.stub.stay}
              </button>
            </div>
          </div>
        ) : null}

        {stage === "napkin" ? (
          <div className="tr-actions cn-end">
            <div className="cn-napkin">
              <EvidenceFace item={napkin} />
            </div>
            <p>{t.napkin.text}</p>
            {cinema.pinned ? (
              <a className="tr-button" href={hrefFor({ name: "quest" })}>
                {t.napkin.toBoard}
              </a>
            ) : (
              <button
                type="button"
                className="tr-button"
                onClick={() => {
                  if (save({ pinned: true })) {
                    sfxChime();
                    navigate({ name: "quest" });
                  }
                }}
              >
                {t.napkin.pin}
              </button>
            )}
            <button type="button" className="tr-link" onClick={() => setWatching(true)}>
              <NoteIcon /> {t.stub.again}
            </button>
            <QuestShot photo={cinema.tickets} label={t.napkin.tickets} />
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
        <CinemaFilm
          onFinish={() => {
            setWatching(false);
            save({ filmSeen: true });
          }}
          onClose={() => setWatching(false)}
        />
      ) : null}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(event) => {
          const picked = event.target.files?.[0];
          event.target.value = "";
          if (picked) void takePhoto(picked);
        }}
      />
    </section>
  );
}
