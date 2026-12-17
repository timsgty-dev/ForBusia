import { useEffect, useRef, useState } from "react";
import { questCase, type ShotId } from "../../config/questCase";
import { keepsakes } from "../../lib/gnomeTrust";
import type { CaseState } from "../../storage/questCase";

type Props = {
  photos: CaseState["photos"];
  error: string | null;
  onRetake: (shot: ShotId) => void;
  onClose: () => void;
};

/** The open case folder with her own photo of the envelope. */
export function CaseFile({ photos, error, onRetake, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [things] = useState(keepsakes);
  const shots = questCase.shots.filter((shot) => photos[shot.id]);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="dossier-backdrop" onClick={onClose}>
      <div
        className="dossier"
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-title"
        style={{ "--dx": "-25vw", "--dy": "35vh" } as React.CSSProperties}
        onClick={(event) => event.stopPropagation()}
      >
        <span className="dossier-tab">{questCase.fileLabel}</span>
        <div className="dossier-folder">
          <div className="dossier-paper">
            <div className="dossier-head">
              <h2 id="case-title">{questCase.fileTitle}</h2>
            </div>
            {shots.length === 0 ? <p className="dossier-text">{questCase.fileEmpty}</p> : null}
            {error ? <p className="dossier-text" role="alert">{error}</p> : null}
            <ul className="case-shots">
              {shots.map((shot) => (
                <li key={shot.id}>
                  <img src={photos[shot.id]} alt={shot.title} />
                  <span>{shot.title}</span>
                  <button type="button" onClick={() => onRetake(shot.id)}>
                    {questCase.retake}
                  </button>
                </li>
              ))}
            </ul>
            {things.length ? (
              <>
                <h3 className="case-things-title">{questCase.thingsTitle}</h3>
                <ul className="case-things">
                  {things.map((thing) => (
                    <li key={thing.id}>
                      <span aria-hidden="true">{thing.emoji}</span>
                      <b>{thing.title}</b>
                      <small>{thing.promise}</small>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
          <div className="dossier-cover" aria-hidden="true">
            <span>{questCase.fileLabel}</span>
            <b>Секретно</b>
          </div>
        </div>
        <button
          ref={closeRef}
          type="button"
          className="dossier-close"
          aria-label="Закрыть дело"
          onClick={onClose}
        >
          ✕
        </button>
      </div>
    </div>
  );
}
