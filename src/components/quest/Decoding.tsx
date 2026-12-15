import { useEffect, useState } from "react";
import { decoding as t, tracePlaces } from "../../config/questMarket";
import { preloadFlashFilm } from "../../lib/flashFilm/sounds";
import { preloadFlashFilmCode } from "./lazyFilms";
import { sfxRustle, sfxSting, sfxTick } from "../../lib/sfx";
import type { MarketState } from "../../storage/questMarket";
import { NoteIcon } from "./NoteIcon";
import { TracePhoto } from "./TraceArt";

type Props = {
  photos: MarketState["photos"];
  /** All the traces are found: the film starts. */
  onCompare: () => void;
  onClose: () => void;
};

const STEP_MS = 1300;

/** The lab: each photo is developed until a trace of the stranger shows up. */
export function Decoding({ photos, onCompare, onClose }: Props) {
  const [index, setIndex] = useState(-1);
  const [step, setStep] = useState(0);
  const place = index < 0 ? null : tracePlaces[index];
  const found = step >= t.steps.length;
  const isLast = index + 1 === tracePlaces.length;

  useEffect(() => {
    preloadFlashFilm();
    preloadFlashFilmCode();
  }, []);

  useEffect(() => {
    if (index < 0 || found) return;
    const timer = window.setTimeout(() => {
      if (step + 1 >= t.steps.length) sfxSting();
      else sfxTick();
      setStep(step + 1);
    }, STEP_MS);
    return () => window.clearTimeout(timer);
  }, [index, step, found]);

  const next = () => {
    sfxRustle();
    setIndex(index + 1);
    setStep(0);
  };

  return (
    <div className="lab" role="dialog" aria-modal="true" aria-labelledby="lab-title">
      <button type="button" className="in-close" aria-label="Закрыть" onClick={onClose}>
        ✕
      </button>
      <h2 id="lab-title">{t.title}</h2>
      {place ? (
        <>
          <p className="lab-count">
            {index + 1} / {tracePlaces.length} · {place.title}
          </p>
          <div key={place.id} className={`lab-tray${found ? " is-found" : ""}`}>
            <TracePhoto photo={photos[place.id]} kind={place.trace!.kind} found={found} />
            <span className="lab-scan" aria-hidden="true" />
            <span className="lab-stamp" aria-hidden={!found}>
              {t.found}
            </span>
          </div>
          <p className="lab-status" aria-live="polite">
            {found ? place.trace!.found : t.steps[step]}
          </p>
          <button
            type="button"
            className="market-button"
            disabled={!found}
            onClick={isLast ? onCompare : next}
          >
            {isLast ? (
              <span className="has-note">
                {t.compare} <NoteIcon />
              </span>
            ) : (
              t.next
            )}
          </button>
        </>
      ) : (
        <>
          <div className="lab-line">
            {tracePlaces.map((p) => (
              <img key={p.id} src={photos[p.id]} alt={p.title} />
            ))}
          </div>
          <p className="lab-status">{t.intro}</p>
          <button type="button" className="market-button" onClick={next}>
            {t.start}
          </button>
        </>
      )}
    </div>
  );
}
