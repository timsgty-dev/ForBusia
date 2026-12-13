import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { eventsConfig } from "../../config/events";
import type { ShownEvent } from "../../config/events";
import { daysUntil, formatLongDate, formatUntil } from "../../lib/eventDates";
import { sfxSkate, sfxSparkle } from "../../lib/sfx";
import "../../styles/events-gift.css";
import "../../styles/events-rink.css";

type Props = { event: ShownEvent; todayKey: string };

/** The ice-rink banner: as light as the gift one, a skate draws a heart. */
export function RinkBanner({ event, todayKey }: Props) {
  const when = event.date
    ? `${formatUntil(daysUntil(event.date, todayKey))} · ${formatLongDate(event.date)}`
    : eventsConfig.soon;
  const details = [event.time, event.place].filter(Boolean).join(" · ");

  return (
    <article className="gf-banner is-rink">
      <span className="gf-label">{eventsConfig.nextLabel}</span>
      <Rink />
      <h2 className="gf-title">{event.title}</h2>
      <p className="gf-when">{when}</p>
      {details ? <p className="gf-when">{details}</p> : null}
      {event.note ? <p className="gf-note">{event.note}</p> : null}
    </article>
  );
}

/** Lies flat on the ice; the skate starts and ends at its lower tip. */
const heart =
  "C120 174 84 158 94 141C103 126 146 126 160 145C174 126 217 126 226 141C236 158 200 174 160 191";
/** In from the right, around the heart, and back to its place. */
const track = `M286 160C262 186 205 200 160 191${heart}C195 202 236 196 260 176`;

/** The garland: x, y, colour. */
const bulbs: [number, number, string][] = [
  [22, 27, "#ffd166"], [53, 37, "#ff8fa3"], [86, 43, "#8fd3ff"], [122, 46, "#ffd166"],
  [160, 47, "#ff8fa3"], [198, 46, "#8fd3ff"], [234, 43, "#ffd166"], [267, 37, "#ff8fa3"],
  [298, 27, "#8fd3ff"],
];

/** Fir trees behind the rink: x, height. */
const firs = [[26, 54], [58, 40], [92, 48], [228, 46], [264, 56], [296, 42]];

/** Snow: left %, size px, seconds of the fall, delay. */
const flakes = [
  [6, 5, 7, 0], [19, 4, 9, 3.2], [33, 6, 8, 5.1], [48, 4, 10, 1.4],
  [61, 5, 7.5, 4.3], [74, 4, 9.5, 0.8], [86, 6, 8.5, 2.6], [95, 4, 7, 5.8],
];

function Rink() {
  // a tap draws the heart again
  const [take, setTake] = useState(0);
  const played = useRef(-1);
  useEffect(() => {
    if (played.current === take) return;
    played.current = take;
    // timed to events-rink.css
    sfxSkate(2.8);
    sfxSparkle(3.3);
  }, [take]);

  return (
    <button
      type="button"
      className="rk-stage"
      aria-label="Нарисовать сердце на льду ещё раз"
      onClick={() => setTake((n) => n + 1)}
    >
      <svg viewBox="0 0 320 220" aria-hidden="true">
        <defs>
          <linearGradient id="rk-ice" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f7fcff" />
            <stop offset="1" stopColor="#c4e3f8" />
          </linearGradient>
        </defs>

        {firs.map(([x, h]) => (
          <g key={x} transform={`translate(${x} 122)`}>
            <path d={`M0 ${-h}L${h * 0.34} 0H${-h * 0.34}z`} fill="#8dbfb4" />
            <path d={`M0 ${-h}L${h * 0.13} ${-h * 0.62}q${-h * 0.13} ${h * 0.1} ${-h * 0.26} 0z`} fill="#fff" />
          </g>
        ))}

        <path d="M8 20C80 56 240 56 312 20" fill="none" stroke="#7796ae" strokeWidth="1.600" />
        {bulbs.map(([x, y, fill], i) => (
          <circle key={x} className="rk-bulb" cx={x} cy={y} r="5" fill={fill} style={{ animationDelay: `${i * 0.3}s` }} />
        ))}

        {/* the board of the rink and the ice */}
        <ellipse cx="160" cy="165" rx="154" ry="50" fill="#8fb9d8" />
        <ellipse cx="160" cy="158" rx="154" ry="50" fill="#fff" />
        <ellipse cx="160" cy="160" rx="144" ry="44" fill="url(#rk-ice)" />
        <path d="M58 146q22 -9 46 -8M222 186q20 -4 34 -12M44 168q8 8 22 12" className="rk-scratch" />

        <g key={take}>
          <path d={`M160 191${heart}z`} className="rk-heart" />
          <path d={track} pathLength="1" className="rk-track" />
          <g transform="translate(58 178)">
            <Skate boot="#34598a" edge="#24426b" fur="#dcecf8" lace="#fff" />
          </g>
          <g className="rk-skater" style={{ "--rk-track": `path("${track}")` } as CSSProperties}>
            <Skate flip boot="#ffffff" edge="#a9c4da" fur="#ffc2d1" lace="#ef6f8f" />
          </g>
        </g>
      </svg>
      {flakes.map(([left, size, fall, delay]) => (
        <i
          key={left}
          className="rk-flake"
          style={{ left: `${left}%`, width: size, height: size, animationDuration: `${fall}s`, animationDelay: `${-delay}s` }}
          aria-hidden="true"
        />
      ))}
    </button>
  );
}

type SkateProps = { boot: string; edge: string; fur: string; lace: string; flip?: boolean };

/** One skate, toe to the right; the blade stands at 0, 0. */
function Skate({ boot, edge, fur, lace, flip = false }: SkateProps) {
  return (
    <g transform={flip ? "scale(-0.85 0.85)" : "scale(0.85)"}>
      <ellipse cx="1" cy="2" rx="34" ry="5" fill="#5f8fb5" opacity=".25" />
      <path d="M-19 -18v14M16 -18v14" stroke="#8297a9" strokeWidth="5" />
      <path d="M-31 -2H28Q38 -2 39 -11" fill="none" stroke="#6f8598" strokeWidth="4" strokeLinecap="round" />
      <path
        d="M-27 -20V-64H3V-47C6 -38 33 -41 34 -20z"
        fill={boot}
        stroke={edge}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M-29 -18H36" stroke={edge} strokeWidth="5" strokeLinecap="round" />
      <path d="M-7 -55L4 -52M-7 -47L5 -44M-4 -39L10 -38" stroke={lace} strokeWidth="2.600" strokeLinecap="round" />
      <path d="M-9 -60q-12 -9 -11 1t11 -1q12 -9 11 1t-11 -1" fill={lace} transform="translate(8 27)" />
      <rect x="-32" y="-74" width="40" height="14" rx="7" fill={fur} />
    </g>
  );
}
