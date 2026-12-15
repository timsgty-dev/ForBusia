import { memo, useRef, useState, type PointerEvent } from "react";
import { questYadviga, traces, type TraceId } from "../../config/questYadviga";
import { sfxSelect } from "../../lib/sfx";

const t = questYadviga.kitchen;
const WIDTH = 360;
const HEIGHT = 420;

/** Where the traces are: the middle of each and its radius. */
const spots: Record<TraceId, { x: number; y: number; r: number }> = {
  jar: { x: 150, y: 96, r: 30 },
  plate: { x: 92, y: 272, r: 42 },
  window: { x: 274, y: 126, r: 58 },
};

function Jar({ x, color, label, empty }: { x: number; color: string; label: string; empty?: boolean }) {
  return (
    <g transform={`translate(${x} 76)`}>
      <rect x="-15" width="30" height="42" rx="5" fill="#eef4f2" opacity={empty ? 0.5 : 0.9} />
      {empty ? null : <path d="M-15 12h30v25a5 5 0 0 1-5 5h-20a5 5 0 0 1-5-5z" fill={color} />}
      <rect x="-17" y="-7" width="34" height="9" rx="3" fill="#b4533c" />
      <rect x="-13" y="17" width="26" height="12" fill="#fbf3dd" />
      <text y="26" textAnchor="middle" fontSize={label.length > 6 ? 6 : 7} fontWeight="800" fill="#3a2a20" {...(label.length > 6 ? { textLength: 24, lengthAdjust: "spacingAndGlyphs" } : {})}>
        {label}
      </text>
    </g>
  );
}

/** Yadviga's kitchen. It never changes, so the moving light does not draw it again. */
const KitchenArt = memo(function KitchenArt() {
  return (
    <>
      <rect width={WIDTH} height={HEIGHT} fill="#e9c98f" />
      <path d="M0 0h360v14H0z" fill="#c99a5b" />
      {/* tiles above the counter */}
      <rect y="196" width="360" height="96" fill="#7fb0a5" />
      <path
        d="M0 228h360M0 260h360M30 196v96M62 196v96M94 196v96M126 196v96M158 196v96M190 196v96M222 196v96M254 196v96M286 196v96M318 196v96M350 196v96"
        stroke="#5f9187"
        strokeWidth="1.500"
      />

      {/* the window, one sash ajar */}
      <rect x="212" y="40" width="126" height="146" rx="4" fill="#fff8e8" />
      <rect x="220" y="48" width="110" height="128" fill="#1d2d5a" />
      <circle cx="300" cy="76" r="13" fill="#fff0bf" />
      <path d="M220 150l22-18 20 12 26-22 42 26v28H220z" fill="#31437a" />
      <g fill="#fff">
        {[
          [232, 64],
          [250, 90],
          [268, 62],
          [284, 108],
          [318, 100],
          [240, 118],
          [310, 128],
          [262, 132],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="2" />
        ))}
      </g>
      <path d="M272 48h6v128h-6z" fill="#fff8e8" />
      <path d="M220 48l26 10v112l-26 6z" fill="#b9d3e8" opacity=".55" />
      <path d="M220 48l26 10v112l-26 6" fill="none" stroke="#fff8e8" strokeWidth="5" />
      {/* snow has blown in and covered the sill */}
      <path d="M204 186h142v10H204z" fill="#a9713f" />
      <path d="M208 187c10-12 24-9 34-6 12-8 26-4 34-1 14-6 34-3 60 7z" fill="#fff" />
      {/* curtains */}
      <path d="M206 34h138v12H206z" fill="#b8433b" />
      <path d="M206 44c4 40 20 60 4 104h-10c4-40 0-70 0-104zM344 44c-4 50-14 70-4 112h10V44z" fill="#d65f52" />

      {/* the shelf */}
      <path d="M14 118h176v9H14z" fill="#8a5632" />
      <path d="M32 127v16l14-16zM172 127v16l-14-16z" fill="#6d4226" />
      <Jar x={38} color="#f7f1e2" label="Мука" />
      <Jar x={76} color="#ffffff" label="Сахар" />
      <Jar x={114} color="#7b4a2a" label="Чай" />
      <Jar x={150} color="#fff" label="не трогать!" empty />
      {/* fir twigs and a garland */}
      <path d="M12 34c40 26 120 26 180 0" fill="none" stroke="#2f6b4d" strokeWidth="5" />
      {[34, 66, 102, 138, 170].map((x, i) => (
        <circle key={x} cx={x} cy={45 + (2 - Math.abs(2 - i)) * 4} r="5" fill={i % 2 ? "#ffd36b" : "#d8423c"} />
      ))}
      {/* ladles */}
      <path d="M20 160h150" stroke="#5f4632" strokeWidth="4" />
      <g stroke="#6f7c86" strokeWidth="4" fill="#8b98a3">
        <path d="M44 160v30M74 160v26M134 160v30" />
        <circle cx="44" cy="196" r="8" />
        <path d="M66 186h16v14H66z" />
        <ellipse cx="134" cy="196" rx="7" ry="10" />
      </g>

      {/* the counter */}
      <path d="M0 290h360v16H0z" fill="#f4e3c4" />
      <path d="M0 306h360v114H0z" fill="#3f6f68" />
      <path d="M12 318h92v90H12zM116 318h92v90h-92z" fill="#4c8078" />
      <circle cx="94" cy="360" r="4" fill="#ffd36b" />
      <circle cx="126" cy="360" r="4" fill="#ffd36b" />
      {/* the plate, nothing is missing from it */}
      <ellipse cx="92" cy="286" rx="50" ry="8" fill="#fff" />
      <ellipse cx="92" cy="283" rx="38" ry="5" fill="#d4e2ea" />
      <g fill="#d99a4e" stroke="#b87934" strokeWidth="1.500">
        {[
          [66, 278],
          [92, 278],
          [118, 278],
          [79, 266],
          [105, 266],
          [92, 254],
        ].map(([x, y]) => (
          <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="14" ry="7" />
        ))}
      </g>
      {/* the stove with the soup */}
      <path d="M222 292h118v128H222z" fill="#f7efe0" />
      <path d="M236 330h90v62h-90z" fill="#2c3540" />
      <path d="M240 320h82" stroke="#8b98a3" strokeWidth="5" />
      <g fill="#b8433b">
        <circle cx="240" cy="304" r="5" />
        <circle cx="262" cy="304" r="5" />
        <circle cx="300" cy="304" r="5" />
        <circle cx="322" cy="304" r="5" />
      </g>
      <path d="M246 250h70v32a10 10 0 0 1-10 10h-50a10 10 0 0 1-10-10z" fill="#c8473f" />
      <path d="M240 244h82v8h-82zM276 236h10v8h-10z" fill="#8f2a27" />
      <path d="M236 262h10M316 262h10" stroke="#8f2a27" strokeWidth="6" />
      <circle cx="264" cy="272" r="4" fill="#fff" />
      <circle cx="281" cy="278" r="4" fill="#fff" />
      <circle cx="298" cy="271" r="4" fill="#fff" />
    </>
  );
});

type Props = { found: TraceId[]; onFind: (id: TraceId) => void; onNext: () => void };

/** A dark kitchen and a flashlight: the traces are seen only in its light. */
export function NightKitchen({ found, onFind, onNext }: Props) {
  const [light, setLight] = useState({ x: 190, y: 355 });
  const [last, setLast] = useState<TraceId | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const all = found.length === traces.length;
  const lastTrace = traces.find(({ id }) => id === last);

  const follow = (event: PointerEvent) => {
    const box = svgRef.current!.getBoundingClientRect();
    setLight({
      x: ((event.clientX - box.left) / box.width) * WIDTH,
      y: ((event.clientY - box.top) / box.height) * HEIGHT,
    });
  };
  const find = (id: TraceId) => {
    sfxSelect();
    setLight(spots[id]);
    setLast(id);
    if (!found.includes(id)) onFind(id);
  };

  return (
    <div className="yk-kitchen">
      <svg
        ref={svgRef}
        className={all ? "is-lit" : undefined}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="group"
        aria-label="Кухня Ядвиги"
        onPointerDown={follow}
        onPointerMove={follow}
      >
        <defs>
          <radialGradient id="yk-beam">
            <stop offset="0.45" stopColor="#000" />
            <stop offset="1" stopColor="#fff" />
          </radialGradient>
          <radialGradient id="yk-warm">
            <stop offset="0" stopColor="#ffe9a8" stopOpacity=".35" />
            <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
          </radialGradient>
          <mask id="yk-dark" maskUnits="userSpaceOnUse" x="-4" y="-4" width={WIDTH + 8} height={HEIGHT + 8}>
            <rect x="-4" y="-4" width={WIDTH + 8} height={HEIGHT + 8} fill="#fff" />
            <circle cx={light.x} cy={light.y} r="78" fill="url(#yk-beam)" />
          </mask>
        </defs>
        <KitchenArt />
        <g className="yk-night">
          <rect x="-4" y="-4" width={WIDTH + 8} height={HEIGHT + 8} fill="#070b18" opacity=".95" mask="url(#yk-dark)" />
          <circle cx={light.x} cy={light.y} r="78" fill="url(#yk-warm)" />
        </g>
        {traces.map(({ id, title }) => {
          const { x, y, r } = spots[id];
          const seen = found.includes(id);
          return (
            <g
              key={id}
              className={`yk-spot${seen ? " is-found" : ""}`}
              role="button"
              tabIndex={0}
              aria-label={seen ? `${title}: найдено` : title}
              onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible")) setLight({ x, y });
              }}
              onClick={() => find(id)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                find(id);
              }}
            >
              <circle cx={x} cy={y} r={r} />
            </g>
          );
        })}
      </svg>

      <p className="yk-count">
        {t.left}: <b>{found.length} из {traces.length}</b>
      </p>
      <p className="yk-say" aria-live="polite">
        {lastTrace ? (
          <>
            <strong>{lastTrace.title}.</strong> {lastTrace.text}
            {all ? (
              <>
                <br />
                {t.all}
              </>
            ) : null}
          </>
        ) : all ? (
          t.all
        ) : (
          t.intro
        )}
      </p>
      {all ? (
        <button type="button" className="tr-button" onClick={onNext}>
          {t.next}
        </button>
      ) : null}
    </div>
  );
}
