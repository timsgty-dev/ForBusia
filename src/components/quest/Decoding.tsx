import { useEffect, useState } from "react";
import { decoding as t, tracePlaces } from "../../config/questMarket";
import { sfxRustle, sfxSting, sfxTick } from "../../lib/sfx";
import type { MarketState } from "../../storage/questMarket";
import { TracePhoto } from "./TraceArt";

type Props = { photos: MarketState["photos"]; onFinish: () => void; onClose: () => void };

const STEP_MS = 1300;

/** The lab: each photo is developed until a trace of the stranger shows up. */
export function Decoding({ photos, onFinish, onClose }: Props) {
  const [index, setIndex] = useState(-1);
  const [step, setStep] = useState(0);
  const place = index < 0 ? null : tracePlaces[index];
  const found = step >= t.steps.length;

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
            onClick={index + 1 < tracePlaces.length ? next : onFinish}
          >
            {index + 1 < tracePlaces.length ? t.next : t.finish}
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
