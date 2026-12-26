import { useState } from "react";
import { siege } from "../../config/questSiege";
import { isSiegeOpen } from "../../lib/questSiege";
import { sfxTap } from "../../lib/sfx";
import { readSiege } from "../../storage/questSiege";
import { paneFaces } from "./SiegeWake";

/** The lantern from the pool of ink: it stands in the headquarters and will not open yet. */
export function SiegeShelf() {
  const [said, setSaid] = useState(false);
  if (!isSiegeOpen() || !readSiege().woke) return null;
  return (
    <>
      <button
        type="button"
        className="sg-shelf"
        aria-label="Фонарь с пятью стёклами"
        onClick={() => {
          sfxTap();
          setSaid(!said);
        }}
      >
        <svg viewBox="0 0 70 62" aria-hidden="true">
          <path d="M26 12a9 9 0 0 1 18 0" fill="none" stroke="#c9933f" strokeWidth="3" />
          <path d="M4 20 12 12h46l8 8ZM6 50h58l-6 9H12Z" fill="#7a5424" />
          {paneFaces().slice(0, 5).map((face, i) => (
            <g key={i}>
              <rect x={7 + i * 11.2} y="20" width="11.2" height="30" fill="#ffce72" stroke="#8a5f28" strokeWidth="1.5" />
              <text x={12.6 + i * 11.2} y="38" textAnchor="middle" fontSize="7.5">
                {face}
              </text>
            </g>
          ))}
        </svg>
        <i />
      </button>
      {said ? (
        <p className="sg-shelf-say" role="status" onClick={() => setSaid(false)}>
          {siege.wake.shelf}
        </p>
      ) : null}
    </>
  );
}
