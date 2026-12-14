import { useEffect, useRef, useState } from "react";
import { MusicToggle } from "../components/quest/MusicToggle";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { QuestShot } from "../components/quest/QuestShot";
import { TicketMachine } from "../components/quest/TicketMachine";
import { TramFinds, TramRide } from "../components/quest/TramRide";
import { TramTicket } from "../components/quest/TramTicket";
import { appConfig } from "../config/app";
import { DRIVER_ID, questTram as t } from "../config/questTram";
import { hrefFor, navigate } from "../hooks/useRoute";
import { useTicker } from "../hooks/useTicker";
import { keepPhoto } from "../lib/paperPhotos";
import { drawLine, endRide, isTramMissed, lineOf, withNumber } from "../lib/questTram";
import { areAdsOpen } from "../lib/questPaper";
import { sfxChime, sfxPunch, sfxRustle } from "../lib/sfx";
import { shrinkPhoto } from "../lib/shrinkPhoto";
import { readTram, writeTram, type TramState } from "../storage/questTram";
import "../styles/quest-market.css";
import "../styles/quest-tram.css";

const PHOTO_SIDE = 900;
/** The punched ticket stays in sight before the ride begins. */
const PUNCH_MS = 1900;

const isChristmasEve = () =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: appConfig.timeZone,
    day: "2-digit",
    month: "2-digit",
  }).format(Date.now()) === "24/12";

/** The side task from the ad: a random tram, some stops, and a driver who has found something. */
export function QuestTramScreen() {
  const [open] = useState(areAdsOpen);
  const [tram, setTram] = useState<TramState>(readTram);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [punching, setPunching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // midnight of the last day may come with the screen open
  useTicker(15_000);

  useEffect(() => {
    if (!open) navigate({ name: "questTasks" });
  }, [open]);

  useEffect(() => {
    if (!punching) return;
    const id = window.setTimeout(() => setPunching(false), PUNCH_MS);
    return () => window.clearTimeout(id);
  }, [punching]);

  if (!open) return null;

  const save = (change: Partial<TramState>) => {
    const saved = writeTram(change);
    setError(saved ? null : t.storageError);
    if (saved) setTram(readTram());
    return saved;
  };

  const takePhoto = async (picked: File) => {
    setBusy(true);
    try {
      const photo = await keepPhoto(await shrinkPhoto(picked, PHOTO_SIDE));
      if (!tram.boardedAt) {
        if (save({ tram: photo, boardedAt: Date.now() })) {
          setPunching(true);
          sfxPunch();
        }
      } else if (endRide(photo)) {
        setError(null);
        setTram(readTram());
        sfxChime();
      } else {
        setError(t.storageError);
      }
    } catch {
      setError(t.photoError);
    } finally {
      setBusy(false);
    }
  };

  const toggleFind = (id: string) => {
    const { finds } = readTram();
    save({ finds: finds.includes(id) ? finds.filter((one) => one !== id) : [...finds, id] });
  };

  const missed = isTramMissed(tram);
  const line = tram.line ? lineOf(tram) : undefined;
  const riding = Boolean(tram.boardedAt) && !tram.endedAt && !punching;
  const enough = tram.finds.length >= t.needed;

  const shootButton = (text: string, disabled = false) => (
    <button
      type="button"
      className="tr-button"
      disabled={busy || disabled}
      onClick={() => inputRef.current?.click()}
    >
      {text}
    </button>
  );

  return (
    <section className="quest-page is-tram" aria-labelledby="tram-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "questTasks" })} aria-label="К задачам">
          ←
        </a>
        <h1 id="tram-title" className="tg-header-title">
          {t.title}
        </h1>
        <MusicToggle />
      </header>

      <div className="tr-body">
        {missed ? (
          <div className="tr-missed">
            <span aria-hidden="true">🚋</span>
            <p>{t.missed}</p>
            <a className="tr-button" href={hrefFor({ name: "questTasks" })}>
              {t.toTasks}
            </a>
          </div>
        ) : !tram.agreed || !line ? (
          <TicketMachine
            line={line}
            redrawn={tram.redrawn}
            onDraw={() => save({ ...drawLine(tram.line), redrawn: Boolean(tram.line) })}
            onAgree={() => {
              sfxRustle();
              save({ agreed: true });
            }}
          />
        ) : (
          <>
            {riding ? null : (
              <TramTicket
                line={line}
                stops={tram.stops}
                punched={Boolean(tram.boardedAt)}
                early={!tram.boardedAt && Boolean(line.shortEve) && isChristmasEve()}
              />
            )}

            {!tram.boardedAt ? (
              <div className="tr-actions">
                <p>{withNumber(t.board.text, tram)}</p>
                {shootButton(t.board.shoot)}
              </div>
            ) : null}

            {riding && !tram.out ? (
              <TramRide
                stops={tram.stops}
                passed={tram.passed}
                onStop={() => save({ passed: Math.min(readTram().passed + 1, tram.stops) })}
                onOut={() => save({ out: true })}
              />
            ) : null}

            {riding && tram.out ? (
              <div className="tr-actions">
                <p>{t.finish.text}</p>
                {shootButton(t.finish.shoot, !enough)}
                {enough ? null : <p className="tr-note">{t.finish.needFinds}</p>}
              </div>
            ) : null}

            {riding ? <TramFinds found={tram.finds} onToggle={toggleFind} /> : null}

            {tram.endedAt ? (
              <div className="tr-actions">
                <div className="tr-shots">
                  <QuestShot photo={tram.tram} label={t.done.start} />
                  <QuestShot photo={tram.place} label={t.done.end} />
                </div>
                {tram.pinned ? (
                  <a className="tr-button" href={hrefFor({ name: "quest" })}>
                    {t.done.toBoard}
                  </a>
                ) : (
                  <>
                    <p>{t.done.text}</p>
                    <a className="tr-button" href={hrefFor({ name: "questChat", id: DRIVER_ID })}>
                      {t.done.toDriver}
                    </a>
                  </>
                )}
              </div>
            ) : null}
          </>
        )}
        {error ? (
          <p className="tr-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      <QuestBottomBar active="questTasks" />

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
