import { SittingCat } from "../SittingCat";
import { Gramophone } from "./Gramophone";

/**
 * Cosy room for the New Year banner: tree, mulled wine, wish board and a cat
 * looking at snowy Wrocław. Drawn in a 340×400 box.
 */

const TREE_X = 244;

/** top y, bottom y, half width, scallops along the bottom */
const tiers: [number, number, number, number][] = [
  [44, 112, 36, 3],
  [78, 168, 54, 4],
  [120, 226, 70, 5],
  [168, 284, 83, 6],
  [222, 340, 93, 7],
];

function scallops([, bottom, half, count]: (typeof tiers)[number]): string {
  const step = (half * 2) / count;
  let path = "";
  for (let i = 0; i < count; i += 1) {
    const x = TREE_X + half - step * (i + 1);
    // the middle of a tier hangs lower than its sides
    const sag = (edge: number) => 8 * (1 - Math.abs(edge - TREE_X) / half);
    path += ` Q${x + step / 2} ${bottom + 13 + sag(x + step / 2)} ${x} ${bottom + sag(x)}`;
  }
  return path;
}

function tierPath(tier: (typeof tiers)[number]): string {
  const [top, bottom, half] = tier;
  const mid = top + (bottom - top) * 0.62;
  return (
    `M${TREE_X} ${top} Q${TREE_X + half * 0.36} ${mid} ${TREE_X + half} ${bottom}` +
    scallops(tier) +
    ` Q${TREE_X - half * 0.36} ${mid} ${TREE_X} ${top}Z`
  );
}

const ballColors = ["#ee3f46", "#ffc94d", "#f4f0ff", "#ff8fb1", "#6fc3ee"];
const rowSizes = [2, 3, 5, 6, 7];

const rowBalls = tiers.flatMap(([, bottom, half], row) =>
  Array.from({ length: rowSizes[row] }, (_, i) => {
    const t = (i / (rowSizes[row] - 1)) * 2 - 1;
    return {
      x: TREE_X + t * half * 0.72,
      y: bottom - 9 + 9 * (1 - Math.abs(t)) - (i % 2) * 5,
      color: ballColors[(i * 2 + row) % ballColors.length],
    };
  }),
);

/** Same balls, shuffled so they appear all over the tree. */
export const balls = rowBalls.map((_, i) => rowBalls[(i * 10 + 4) % rowBalls.length]);

const treeLights = tiers.flatMap(([top, bottom, half], row) =>
  [-0.45, 0.05, 0.5].map((t, i) => ({
    x: TREE_X + t * half * 0.8,
    y: top + (bottom - top) * (0.74 + t * 0.12),
    delay: ((row * 3 + i) * 0.37) % 2.4,
  })),
);

/** x, width, eaves y, colour — Rynek tenement houses in the window */
const houses: [number, number, number, string][] = [
  [30, 22, 204, "#c9735c"],
  [52, 19, 196, "#dfa45a"],
  [71, 22, 207, "#6f9f9b"],
  [93, 19, 198, "#c97f8d"],
  [112, 24, 203, "#7f8fc9"],
];

const flakes = Array.from({ length: 16 }, (_, i) => ({
  x: 32 + ((i * 37) % 104),
  r: 0.9 + (i % 3) * 0.45,
  delay: -((i * 1.7) % 9),
  duration: 7 + (i % 4),
}));

type Props = { hung: number; complete: boolean; playing: boolean };

export function NewYearScene({ hung, complete, playing }: Props) {
  return (
    <svg className="ny-svg" viewBox="0 0 340 400" aria-hidden="true">
      <defs>
        <linearGradient id="ny-dusk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f3b78" />
          <stop offset="0.55" stopColor="#6573b8" />
          <stop offset="1" stopColor="#f2b3a0" />
        </linearGradient>
        <linearGradient id="ny-tier" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f4a3c" />
          <stop offset="1" stopColor="#2f8f63" />
        </linearGradient>
        <radialGradient id="ny-glow">
          <stop offset="0" stopColor="#ffd88a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd88a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ny-lamp">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset="0.35" stopColor="#ffd66e" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffd66e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ny-wine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b3193f" />
          <stop offset="1" stopColor="#6d0d2b" />
        </linearGradient>
        <clipPath id="ny-pane">
          <path d="M30 236V128a53 40 0 0 1 106 0v108Z" />
        </clipPath>
      </defs>

      {/* floor */}
      <rect x="-5" y="326" width="350" height="80" fill="#a8623d" />
      <path d="M-5 350h350M-5 377h350M60 326v24M210 326v24M120 350v27M290 350v27M50 377v27M190 377v27" stroke="#8c4d2f" strokeWidth="1.5" />
      <rect x="-5" y="317" width="350" height="10" fill="#f3e3d0" />
      <ellipse cx="205" cy="372" rx="150" ry="22" fill="#f4e6d4" />
      <ellipse cx="205" cy="372" rx="137" ry="17.5" fill="none" stroke="#c23b4a" strokeWidth="3" strokeDasharray="7 6" />

      <ellipse cx={TREE_X} cy="200" rx="150" ry="185" fill="url(#ny-glow)" />

      {/* window */}
      <g>
        <path d="M22 244V128a61 48 0 0 1 122 0v116Z" fill="#fbf1e2" />
        <g clipPath="url(#ny-pane)">
          <rect x="30" y="86" width="106" height="152" fill="url(#ny-dusk)" />
          {/* cathedral on Ostrów Tumski */}
          <path d="M50 215V160l5-24 5 24v12h8v-12l5-24 5 24v55Z" fill="#46549a" />
          {houses.map(([x, w, y, color]) => (
            <g key={x}>
              <path
                d={`M${x} 240V${y}h3v-7h3v-6h3l${w / 2 - 9} -8 ${w / 2 - 9} 8h3v6h3v7h3V240Z`}
                fill={color}
              />
              <path
                d={`M${x} ${y}h3v-7h3v-6h3l${w / 2 - 9} -8 ${w / 2 - 9} 8h3v6h3v7h3`}
                fill="none"
                stroke="#fff"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {[0, 1, 2].flatMap((row) =>
                [0.22, 0.58].map((t, col) => (
                  <rect
                    key={`${row}${col}`}
                    x={x + w * t}
                    y={y + 4 + row * 10}
                    width="4"
                    height="6"
                    rx="1"
                    fill={(row + col + x) % 3 === 0 ? "#3c477f" : "#ffe29a"}
                  />
                )),
              )}
            </g>
          ))}
          <path d="M28 240v-9q26 -7 54 -1t56 -2v12Z" fill="#eef5ff" />
          {flakes.map((flake, i) => (
            <circle
              key={i}
              className="ny-flake"
              cx={flake.x}
              cy="82"
              r={flake.r}
              fill="#fff"
              style={{
                animationDelay: `${flake.delay}s`,
                animationDuration: `${flake.duration}s`,
              }}
            />
          ))}
        </g>
        <path d="M83 88v148M30 150h106" stroke="#fbf1e2" strokeWidth="4" />
        <rect x="12" y="236" width="142" height="10" rx="3" fill="#fff8ec" />
        <rect x="16" y="246" width="134" height="4" fill="#5e1626" opacity="0.35" />
      </g>

      {/* cat on the windowsill, wrapped in lights */}
      <g>
        <SittingCat />
        <path d="M60 236q18 2 26-15t32-13" fill="none" stroke="#234b3d" strokeWidth="1.6" />
        {[[66, 236, "#ffd45e"], [79, 230, "#ff6b6b"], [88, 218, "#7fd3ff"], [101, 209, "#ffd45e"], [116, 208, "#ff8fb1"]].map(
          ([x, y, color], i) => (
            <circle key={i} className="ny-twinkle" cx={x} cy={y} r="3.1" fill={String(color)} style={{ animationDelay: `${i * 0.4}s` }} />
          ),
        )}
      </g>

      <Gramophone playing={playing} />

      {/* wish board leaning on the wall */}
      <g transform="rotate(-3 70 310)">
        <rect x="14" y="262" width="112" height="88" rx="4" fill="#5e1626" opacity="0.3" transform="translate(4 4)" />
        <rect x="14" y="262" width="112" height="88" rx="4" fill="#f9ecd9" />
        <rect x="19" y="267" width="102" height="78" rx="2" fill="#d9a066" />
        <path d="M34 284L66 300L98 280M66 300L52 328M66 300L100 326" fill="none" stroke="#c23b4a" strokeWidth="1.2" />
        {/* sea */}
        <g transform="rotate(-6 36 286)">
          <rect x="23" y="271" width="27" height="28" fill="#fff" />
          <rect x="25.5" y="273.5" width="22" height="18" fill="#8ed3f0" />
          <path d="M25.5 285q5.5-4 11 0t11 0v6.5h-22Z" fill="#2f86bd" />
          <circle cx="42" cy="278" r="2.8" fill="#ffd45e" />
        </g>
        {/* heart */}
        <path d="M67 310c-19-11-12-24-3.5-22 2 .5 3 2 3.5 4 .5-2 1.5-3.5 3.5-4 8.5-2 15.5 11-3.5 22Z" fill="#e23b4e" />
        {/* plane to the mountains */}
        <g transform="rotate(5 102 284)">
          <rect x="88" y="270" width="28" height="27" fill="#fff" />
          <rect x="90.5" y="272.5" width="23" height="17.5" fill="#cfe0ff" />
          <path d="M90.5 290l7.5-11 5 6 4-5 6.5 10Z" fill="#6c7fb8" />
          <path d="M95.5 282.5l2.5-3.5 2.5 3.5Z" fill="#fff" />
        </g>
        {/* house */}
        <g transform="rotate(4 46 326)">
          <rect x="31" y="312" width="30" height="27" fill="#fff" />
          <path d="M36 335v-11l10-8 10 8v11Z" fill="#f0a45c" />
          <path d="M34 325l12-9.5 12 9.5" fill="none" stroke="#8c3a3f" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="43" y="327" width="6" height="8" fill="#8c3a3f" />
        </g>
        {/* star note */}
        <g transform="rotate(-5 99 328)">
          <rect x="86" y="313" width="27" height="26" fill="#ffe27a" />
          <path d="M99.5 317l2.7 5.5 6 .9-4.3 4.3 1 6-5.4-2.8-5.4 2.8 1-6-4.3-4.3 6-.9Z" fill="#c23b4a" />
        </g>
        {[[36, 271], [102, 271], [46, 313], [99, 314]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="2.4" fill="#2b7a5c" />
        ))}
      </g>

      {/* tree */}
      <rect x={TREE_X - 8} y="338" width="16" height="22" fill="#6e3f27" />
      <path d={`M${TREE_X - 21} 355h42l-5 19h-32Z`} fill="#c9334a" />
      <path d={`M${TREE_X - 21} 355h42l-1.5 5h-39Z`} fill="#ffc94d" />
      {[...tiers].reverse().map((tier) => (
        <g key={tier[0]}>
          <path d={tierPath(tier)} fill="url(#ny-tier)" />
          <path d={`M${TREE_X + tier[2]} ${tier[1]}${scallops(tier)}`} fill="none" stroke="#7cc79b" strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />
        </g>
      ))}
      {treeLights.map((light, i) => (
        <circle key={i} className="ny-twinkle" cx={light.x} cy={light.y} r="6.5" fill="url(#ny-lamp)" style={{ animationDelay: `${light.delay}s` }} />
      ))}
      {balls.slice(0, hung).map((ball, i) => (
        <g key={i} className="ny-ball" style={{ animationDelay: `${(i % 8) * 60}ms` }}>
          <rect x={ball.x - 1.5} y={ball.y - 8.5} width="3" height="3.5" rx="0.8" fill="#e9c46a" />
          <circle cx={ball.x} cy={ball.y} r="6.3" fill={ball.color} />
          <path d={`M${ball.x + 2} ${ball.y + 5.9}a6.3 6.3 0 0 0 4 -7.5a8 8 0 0 1 -9 6a6.3 6.3 0 0 0 5 1.5Z`} fill="#3a0d2b" opacity="0.16" />
          <circle cx={ball.x - 2.2} cy={ball.y - 2.2} r="1.6" fill="#fff" opacity="0.9" />
        </g>
      ))}
      <g className={`ny-star${complete ? " is-lit" : ""}`}>
        <circle className="ny-star-glow" cx={TREE_X} cy="38" r="42" fill="url(#ny-lamp)" />
        <path
          d={`M${TREE_X} 20l5.3 11.5 12.6 1.5-9.3 8.6 2.5 12.4L${TREE_X} 47.8l-11.1 6.2 2.5-12.4-9.3-8.6 12.6-1.5Z`}
          fill="#ffcf52"
          stroke="#fff0bf"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </g>

      {/* box of ornaments */}
      <g>
        <circle cx="292" cy="349" r="7" fill="#ffc94d" />
        <circle cx="306" cy="347" r="7.5" fill="#ee3f46" />
        <circle cx="319" cy="350" r="6.5" fill="#6fc3ee" />
        <path d="M281 351h48l-4 29h-40Z" fill="#c98d55" />
        <path d="M281 351h48l-1 6h-46Z" fill="#e2ad78" />
        <path d="M305 377c-9-5-6-12-1.7-11 1 .2 1.5 1 1.7 2 .2-1 .7-1.8 1.7-2 4.3-1 7.3 6-1.7 11Z" fill="#fff3e0" />
      </g>

      {/* mulled wine on a little table */}
      <g>
        <path d="M128 362l-5 32M186 362l5 32M157 364v32" stroke="#6b3a24" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="157" cy="360" rx="43" ry="9.5" fill="#8a4d2f" />
        <ellipse cx="157" cy="357" rx="43" ry="9.5" fill="#c07a4b" />
        {[134, 163].map((x, i) => (
          <g key={x}>
            {[5, 13].map((dx, j) => (
              <path
                key={dx}
                className="ny-steam"
                d={`M${x + dx} 316q-5-7 0-13t0-13`}
                fill="none"
                stroke="#fff"
                strokeWidth="2.4"
                strokeLinecap="round"
                style={{ animationDelay: `${i * 0.9 + j * 1.3}s` }}
              />
            ))}
            <path d={`M${x + 14} 324l5-13`} stroke="#7a4322" strokeWidth="3.2" strokeLinecap="round" />
            <path d={`M${x + 18} 330h3a6.5 6.5 0 0 1 0 14h-3`} fill="none" stroke="#f7e9ee" strokeWidth="3" />
            <path d={`M${x - 1} 321h20v30a5 5 0 0 1-5 5H${x + 4}a5 5 0 0 1-5-5Z`} fill="#f7e9ee" opacity="0.55" />
            <path d={`M${x + 1} 327h16v23a4 4 0 0 1-4 4H${x + 5}a4 4 0 0 1-4-4Z`} fill="url(#ny-wine)" />
            <circle cx={x + 2} cy="323" r="6.8" fill="#f28c28" />
            <circle cx={x + 2} cy="323" r="5.2" fill="#ffc46b" />
            <path d={`M${x + 2} 318v10M${x - 2.5} 320.5l9 5M${x - 2.5} 325.5l9-5`} stroke="#f28c28" strokeWidth="1" />
            <path d={`M${x + 4.5} 333v15`} stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
          </g>
        ))}
      </g>
    </svg>
  );
}
