import type { ReactNode } from "react";
import { kindOf } from "../../../lib/questDialog";
import { Gnome } from "../hq/Gnome";
import "../../../styles/quest-hq.css";

export type Who = { id: string; color: string; emoji: string };

const SKIN = "#f0c29c";

/** What makes each of the people himself: behind the head, over it, and on the chest. */
const people: Record<string, { coat: string; back?: ReactNode; face: ReactNode; chest?: ReactNode }> = {
  tim: {
    coat: "#5d7fb0",
    face: <path d="M-13-46Q-15-61-2-62Q14-64 13-46Q11-53 5-55Q-4-51-10-54Q-12-50-13-46Z" fill="#4a3226" />,
    chest: (
      <g fill="#c9413f">
        <path d="M-13-33Q0-25 13-33L14-26Q0-18-14-26Z" />
        <path d="M5-25L13-26L12-6L6-6Z" />
        <path d="M6-10H12M6-14H12" stroke="#f3d9b0" strokeWidth="1.6" />
      </g>
    ),
  },
  yadviga: {
    coat: "#c9688b",
    back: (
      <g fill="#dcd8d6">
        <circle cy="-63" r="6.5" />
        <ellipse cy="-49" rx="14" ry="13" />
      </g>
    ),
    face: (
      <>
        <path d="M-12-48Q-10-60 0-59Q10-60 12-48Q6-55 0-55Q-6-55-12-48Z" fill="#dcd8d6" />
        <g fill="none" stroke="#6b4a3c" strokeWidth="1.2">
          <circle cx="-4.6" cy="-46" r="3.8" />
          <circle cx="4.6" cy="-46" r="3.8" />
        </g>
      </>
    ),
    chest: <path d="M-10-27L-7 0H7L10-27Q0-20-10-27Z" fill="#fff3e2" />,
  },
  driver: {
    coat: "#2f6b57",
    face: (
      <>
        <path d="M-14-52Q-15-64 0-65Q15-64 14-52Z" fill="#254a63" />
        <path d="M-14-53Q0-57 14-53L16-49Q0-53-16-49Z" fill="#132c3d" />
        <circle cy="-59" r="2.6" fill="#ffd36b" />
        <path d="M-7-39Q-3-43 0-40Q3-43 7-39Q3-36 0-38Q-3-36-7-39Z" fill="#6a4a34" />
      </>
    ),
    chest: (
      <>
        <path d="M-6-29L0-22L6-29L3-6L0-2L-3-6Z" fill="#f6ecd6" />
        <path d="M-2-23H2L3-9L0-5L-3-9Z" fill="#b3202f" />
      </>
    ),
  },
  "school-janitor": { coat: "#c9772f", face: <path d="M-14-50Q-14-65 0-65Q14-65 14-50L15-42L10-44L9-52H-9L-10-44L-15-42Z" fill="#5a4636" /> },
  "pupil-danik": {
    coat: "#2f9fae",
    face: (
      <g fill="#2f2420">
        {[-11, -6, 0, 6, 11].map((x) => <circle key={x} cx={x} cy={-57 + Math.abs(x) * 0.45} r="5.2" />)}
      </g>
    ),
  },
  "pupil-gosha": {
    coat: "#4a78c9",
    face: (
      <>
        <path d="M-13-46Q-14-62 0-62Q14-62 13-46L9-54L-10-54Z" fill="#d9a552" />
        <g fill="none" stroke="#24364f" strokeWidth="1.5">
          <rect x="-9" y="-50" width="8" height="6.5" rx="1.5" />
          <rect x="1" y="-50" width="8" height="6.5" rx="1.5" />
        </g>
      </>
    ),
  },
  "pupil-karol": {
    coat: "#a5763f",
    face: (
      <>
        <path d="M-13-50Q-13-66 0-66Q13-66 13-50Z" fill="#7a3f45" />
        <rect x="-14" y="-54" width="28" height="6" rx="3" fill="#95525a" />
      </>
    ),
  },
};

function Person({ who, talk }: { who: Who; talk?: boolean }) {
  const kind = kindOf(who.id);
  const look = people[who.id] ?? people[kind] ?? { coat: who.color, face: null };
  return (
    <g className={`hq-gnome${talk ? " is-talk" : ""}`}>
      <g className="hq-gnome-body">
        {look.back}
        <path d="M-25 0Q-26-25-8-29H8Q26-25 25 0Z" fill={look.coat} />
        <rect x="-5" y="-36" width="10" height="10" rx="4" fill="#dfa983" />
        <circle cx="-12" cy="-45" r="2.8" fill={SKIN} />
        <circle cx="12" cy="-45" r="2.8" fill={SKIN} />
        <ellipse cy="-46" rx="12" ry="13.5" fill={SKIN} />
        <g className="hq-eyes" fill="#2c2119">
          <circle cx="-4.6" cy="-46" r="1.7" />
          <circle cx="4.6" cy="-46" r="1.7" />
        </g>
        <path className="hq-mouth" d="M-3.5-37.5Q0-35 3.5-37.5" stroke="#8a4a3a" strokeWidth="1.6" fill="none" />
        {look.face}
        {look.chest ?? (
          <>
            <path d="M-11-30Q0-19 11-30L8-26Q0-17-8-26Z" fill="#000" opacity="0.22" />
            <text y="-6" textAnchor="middle" fontSize="12">{who.emoji}</text>
          </>
        )}
      </g>
    </g>
  );
}

/** Those she practises on: a dove and a crow. */
function Bird({ dark, talk }: { dark: boolean; talk?: boolean }) {
  const [body, wing, beak] = dark ? ["#2f2d3d", "#23212f", "#565264"] : ["#9aa9c4", "#74849f", "#e8a04f"];
  return (
    <g className={`hq-gnome${talk ? " is-talk" : ""}`}>
      <g className="hq-gnome-body">
        <path d="M-23 0Q-27-30-9-40H9Q27-30 23 0Z" fill={body} />
        {dark ? null : <path d="M-12-36Q0-26 12-36L14-28Q0-17-14-28Z" fill="#5f9a8c" />}
        <path d="M-23-2Q-29-22-15-31Q-9-14-14 0ZM23-2Q29-22 15-31Q9-14 14 0Z" fill={wing} />
        <circle cy="-48" r="14" fill={body} />
        {dark ? <path d="M-6-60Q-3-70 1-62Q6-69 6-59Z" fill={body} /> : null}
        <g className="hq-eyes">
          <circle cx="-6" cy="-51" r="4" fill="#fff" />
          <circle cx="6" cy="-51" r="4" fill="#fff" />
          <circle cx="-5.4" cy="-51" r="1.9" fill="#1d1a22" />
          <circle cx="5.4" cy="-51" r="1.9" fill="#1d1a22" />
        </g>
        <path d="M-5-46Q0-49 5-46L0-37Z" fill={beak} />
        <path className="hq-mouth" d="M-3-42Q0-40 3-42" stroke="#1d1a22" strokeWidth="1.2" fill="none" />
      </g>
    </g>
  );
}

/** Whoever she writes to, drawn to the waist: feet at (0, 0), about 70 units tall. */
export function FigureArt({ who, talk }: { who: Who; talk?: boolean }) {
  if (who.id === "school-dove" || who.id === "school-crow") return <Bird dark={who.id === "school-crow"} talk={talk} />;
  return kindOf(who.id) === "gnome" ? <Gnome color={who.color} emoji={who.emoji} mood={talk ? "talk" : undefined} /> : <Person who={who} talk={talk} />;
}

export function Figure({ who, talk }: { who: Who; talk?: boolean }) {
  return (
    <svg className="ch-figure" viewBox="-29 -74 58 74" aria-hidden="true">
      <FigureArt who={who} talk={talk} />
    </svg>
  );
}

/** Only the head, in a round frame. */
export function Head({ who, size = 40 }: { who: Who; size?: number }) {
  return (
    <svg className="ch-head" width={size} height={size} viewBox="-25 -73 50 50" aria-hidden="true">
      <FigureArt who={who} />
    </svg>
  );
}
