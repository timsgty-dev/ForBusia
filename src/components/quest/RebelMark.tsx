import { useState } from "react";
import type { MarkPlace } from "../../config/questCoup";
import { navigate } from "../../hooks/useRoute";
import { hiddenAt } from "../../lib/questCoup";
import { sfxRustle } from "../../lib/sfx";
import { readCoup, writeCoup } from "../../storage/questCoup";
import "../../styles/quest-coup.css";

/** The sign of the rebels: a black hat on a splash of red paint. About 50 wide, the middle at 0,0. */
export function MarkArt() {
  return (
    <>
      <path fill="#b3131f" d="M-22-3C-24-13-13-12-10-19C-4-23 0-15 7-19C14-21 14-12 21-11C26-7 20-2 23 4C24 12 15 11 12 17C7 22 2 16-4 19C-12 22-13 13-20 11C-25 8-21 2-22-3Z" />
      <path stroke="#b3131f" strokeWidth="3" strokeLinecap="round" d="M-8 16V26M9 15V22" />
      <circle cx="24" cy="-17" r="2" fill="#b3131f" />
      <circle cx="-25" cy="15" r="1.4" fill="#b3131f" />
      <ellipse cy="5" rx="16" ry="4" fill="#0a0405" />
      <path fill="#0a0405" d="M-9 5C-11-8-8-12-4-11Q0-8 4-12C9-12 10-6 9 5Z" />
    </>
  );
}

type Props = {
  place: MarkPlace;
  /** Inside a drawing: its transform. Without it the mark is a button of the page. */
  at?: string;
};

/** The hidden order: it shows only at its place and only while it is being looked for. */
export function RebelMark({ place, at }: Props) {
  const [id] = useState(() => hiddenAt(place));
  if (!id) return null;
  const find = () => {
    sfxRustle();
    writeCoup({ found: [...readCoup().found, id] });
    navigate({ name: "questCoup" });
  };
  if (at) {
    return (
      // the class of a place: a tap on it is not a tap on the district under it
      <g className="rm-in ct-place" transform={at} role="button" tabIndex={0} aria-label="Пятно краски" onClick={find} onKeyDown={(event) => event.key === "Enter" && find()}>
        <circle r="30" fill="transparent" />
        <MarkArt />
      </g>
    );
  }
  return (
    <button type="button" className="rm" aria-label="Пятно краски" onClick={find}>
      <svg viewBox="-30 -26 60 56" aria-hidden="true">
        <MarkArt />
      </svg>
    </button>
  );
}
