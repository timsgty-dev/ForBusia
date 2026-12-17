import { useEffect, useRef } from "react";
import type { Evidence } from "../../config/questIdeas";
import { questCase } from "../../config/questCase";
import { EvidenceFace } from "./Evidence";
import { OreshekWalker } from "./Oreshek";

type Props = {
  item: Evidence;
  /** Everything that hangs on the board around the stranger. */
  evidence: Evidence[];
  /** Where the tapped card is, relative to the screen center (px). */
  from: { x: number; y: number };
  onOpen: (item: Evidence) => void;
  onClose: () => void;
};

/** A manila folder that flies off the board and opens its cover. */
export function Dossier({ item, evidence, from, onOpen, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const isStranger = item.look === "unknown";
  /** The stranger's card is the case itself; every other card is one piece of evidence in it. */
  const label = isStranger
    ? questCase.fileLabel
    : `Улика № ${String(evidence.indexOf(item) + 1).padStart(2, "0")}`;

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
        aria-labelledby="dossier-title"
        style={{ "--dx": `${from.x}px`, "--dy": `${from.y}px` } as React.CSSProperties}
        onClick={(event) => event.stopPropagation()}
      >
        <span className={`dossier-tab${item.side ? " is-side" : ""}`}>{label}</span>
        <div className="dossier-folder">
          <div className="dossier-paper">
            <div className="dossier-top">
              <div className={"dossier-photo"}>
                <span className="dossier-clip" aria-hidden="true" />
                <EvidenceFace item={item} />
              </div>
              <div className="dossier-head">
                <h2 id="dossier-title">{item.title}</h2>
                <dl>
                  {item.facts.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            <p className="dossier-text">{item.text}</p>

            {isStranger ? (
              <ul className="dossier-traits">
                {evidence.map((clue) => (
                  <li key={clue.id} className={clue.side ? "is-side" : undefined}>
                    <button type="button" onClick={() => onOpen(clue)}>
                      {clue.trait}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dossier-trait">
                <span>О незнакомце:</span> {item.trait}
              </p>
            )}

            <p className="dossier-note">{item.note}</p>
            <span className="dossier-stamp">{item.stamp}</span>
          </div>

          <div className="dossier-cover" aria-hidden="true">
            <span>{label}</span>
            <b>Секретно</b>
          </div>
        </div>
        <button
          ref={closeRef}
          type="button"
          className="dossier-close"
          aria-label="Закрыть досье"
          onClick={onClose}
        >
          ✕
        </button>
      </div>
      <OreshekWalker text={item.nut} />
    </div>
  );
}
