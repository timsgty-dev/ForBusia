import { useEffect, useState } from "react";
import { questTram, tramFinds } from "../../config/questTram";
import { stopsText } from "../../lib/questTram";
import { sfxSelect, sfxTramBell } from "../../lib/sfx";

const t = questTram.ride;
const STOP_MS = 2600;

/** Houses beyond the window; the strip is drawn twice, so it can go round. */
const houses: [x: number, width: number, height: number, color: string][] = [
  [0, 52, 92, "#1d2b52"],
  [52, 40, 118, "#24335f"],
  [92, 58, 84, "#1a274a"],
  [150, 44, 128, "#2a3a69"],
  [194, 62, 98, "#1f2d55"],
  [256, 46, 112, "#263661"],
  [302, 58, 88, "#1c294d"],
];

function Street({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      {houses.map(([left, width, height, color], i) => (
        <g key={left}>
          <path
            d={`M${left} 170V${170 - height}l${width / 2} -${14 + (i % 3) * 8}l${width / 2} ${14 + (i % 3) * 8}V170z`}
            fill={color}
          />
          {Array.from({ length: 6 }, (_, k) => {
            const wx = left + 9 + (k % 2) * (width - 28);
            const wy = 170 - height + 12 + Math.floor(k / 2) * 24;
            const lit = (i * 5 + k * 3) % 4 !== 0;
            return <rect key={k} x={wx} y={wy} width="10" height="13" fill={lit ? "#ffcf78" : "#131d3a"} />;
          })}
        </g>
      ))}
      {/* a fir tree with lights and street lamps */}
      <path d="M118 170l18-44 18 44z" fill="#1f5c49" />
      <circle cx="136" cy="125" r="3" fill="#ffd98a" />
      <path d="M129 152h3M138 142h3M141 161h3M126 163h3" stroke="#ff7f7f" strokeWidth="3" />
      {[30, 226, 330].map((lamp) => (
        <g key={lamp}>
          <circle cx={lamp} cy="104" r="15" fill="#ffcf78" opacity=".2" />
          <path d={`M${lamp} 170v-62`} stroke="#0b1226" strokeWidth="3" />
          <circle cx={lamp} cy="104" r="4.500" fill="#ffe6ad" />
        </g>
      ))}
    </g>
  );
}

/** The window of the tram: the city goes by, and stands still at every stop. */
function TramWindow({ standing }: { standing: boolean }) {
  return (
    <svg className={`tr-window${standing ? " is-standing" : ""}`} viewBox="0 0 320 210" aria-hidden="true">
      <defs>
        <linearGradient id="tr-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d1630" />
          <stop offset="1" stopColor="#3b3f72" />
        </linearGradient>
        <clipPath id="tr-glass">
          <rect x="18" y="14" width="284" height="164" rx="16" />
        </clipPath>
      </defs>
      <rect width="320" height="210" fill="#b8433b" />
      <path d="M0 186h320v24H0z" fill="#f3ead6" />
      <rect x="10" y="6" width="300" height="180" rx="22" fill="#7c231f" />
      <g clipPath="url(#tr-glass)">
        <rect width="320" height="186" fill="url(#tr-sky)" />
        <g className="tr-street">
          <Street x={0} />
          <Street x={360} />
          <path d="M0 168h720v20H0z" fill="#dfe7f5" />
        </g>
        <g className="tr-snow" fill="#fff">
          {Array.from({ length: 26 }, (_, i) => (
            <circle key={i} cx={(i * 67) % 340} cy={((i * 43) % 190) - 10} r={1 + (i % 3) * 0.6} />
          ))}
        </g>
        <path d="M54 14L18 88V14zM96 14L18 150v-34L72 14z" fill="#fff" opacity=".08" />
      </g>
      {/* a handle that swings */}
      <g className="tr-handle">
        <path d="M262 0v34" stroke="#2b2f3a" strokeWidth="5" />
        <path d="M250 52l12-18 12 18z" fill="none" stroke="#f3d38a" strokeWidth="5" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

type Props = {
  stops: number;
  passed: number;
  onStop: () => void;
  onOut: () => void;
};

/** They count the stops themselves: no need to know where the phone is. */
export function TramRide({ stops, passed, onStop, onOut }: Props) {
  const [standing, setStanding] = useState(false);
  const left = stops - passed;

  useEffect(() => {
    if (!standing) return;
    const id = window.setTimeout(() => setStanding(false), STOP_MS);
    return () => window.clearTimeout(id);
  }, [standing, passed]);

  return (
    <div className="tr-ride">
      <TramWindow standing={standing || left <= 0} />
      <ol className="tr-line" aria-label={`${t.left}: ${stopsText(left)}`}>
        {Array.from({ length: stops }, (_, i) => (
          <li key={i} className={i < passed ? "is-passed" : undefined} />
        ))}
      </ol>
      {left > 0 ? (
        <>
          <p>
            {t.left}: <b>{stopsText(left)}</b>. {t.nextHint}
          </p>
          <button
            type="button"
            className="tr-button"
            // two taps at one stop would count it twice
            disabled={standing}
            onClick={() => {
              sfxTramBell();
              setStanding(true);
              onStop();
            }}
          >
            {t.next}
          </button>
          <button type="button" className="tr-link" onClick={onOut}>
            {t.terminus}
          </button>
        </>
      ) : (
        <button type="button" className="tr-button" onClick={onOut}>
          {t.out}
        </button>
      )}
    </div>
  );
}

/** Things to notice beyond the window. */
export function TramFinds({ found, onToggle }: { found: string[]; onToggle: (id: string) => void }) {
  return (
    <section className="tr-finds">
      <h2>
        {t.findsTitle}
        <span>
          {found.length} из {tramFinds.length}
        </span>
      </h2>
      <p>{found.length >= questTram.needed ? t.findsDone : t.findsHint}</p>
      <div>
        {tramFinds.map(({ id, emoji, text }) => (
          <button
            key={id}
            type="button"
            aria-pressed={found.includes(id)}
            onClick={() => {
              sfxSelect();
              onToggle(id);
            }}
          >
            <i aria-hidden="true">{emoji}</i>
            {text}
          </button>
        ))}
      </div>
    </section>
  );
}
