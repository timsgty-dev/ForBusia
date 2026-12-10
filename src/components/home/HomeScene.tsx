import { memo, useState } from "react";
import { SittingCat } from "../SittingCat";
import { SleepyWindows } from "./SleepyWindows";

/** One 480-wide stretch of the old town; repeated to fill any screen width. */
const CITY_W = 480;
const CITY_H = 190;

/** x, width, eaves y, colour, gable */
const houses: [number, number, number, string, "step" | "bell" | "peak"][] = [
  [0, 46, 104, "#cf7a5f", "step"],
  [46, 40, 88, "#e2ab62", "bell"],
  [86, 48, 110, "#7aa9a2", "peak"],
  [134, 42, 94, "#d48c97", "step"],
  [176, 50, 106, "#8a9ad2", "bell"],
  [226, 40, 90, "#e6bd7c", "peak"],
  [266, 48, 112, "#c96f62", "step"],
  [314, 42, 96, "#86b08f", "bell"],
  [356, 46, 108, "#dd9a6a", "peak"],
  [402, 38, 92, "#a992c4", "step"],
  [440, 40, 106, "#d9b06a", "bell"],
];

function gable([x, w, y, , kind]: (typeof houses)[number]): string {
  const start = `M${x} ${y}`;
  if (kind === "step") {
    const s = w / 8;
    return `${start}h${s}v-9h${s}v-9h${s}v-8h${s * 2}v8h${s}v9h${s}v9h${s}`;
  }
  if (kind === "bell") {
    return `${start}q${w * 0.2} -2 ${w * 0.22} -13q${w * 0.06} -11 ${w * 0.28} -13q${w * 0.22} 2 ${w * 0.28} 13q${w * 0.02} 11 ${w * 0.22} 13`;
  }
  return `${start}l${w / 2} -27l${w / 2} 27`;
}

const windows = houses.flatMap(([x, w, y], house) =>
  [0, 1, 2, 3].flatMap((row) =>
    [0.17, 0.43, 0.69].map((t, col) => ({
      x: x + w * t,
      y: y + 9 + row * 19,
      lit: (house * 5 + row * 3 + col * 2) % 7 < 4,
    })),
  ),
);

const stars = Array.from({ length: 34 }, (_, i) => ({
  left: (i * 61.8) % 100,
  top: (i * 37.3) % 62,
  size: 1.5 + (i % 3),
  delay: (i % 7) * 0.5,
}));

/** Sky with stars and falling snow. */
export const HomeSky = memo(function HomeSky() {
  return (
    <div className="hm-backdrop" aria-hidden="true">
      <div className="hm-stars">
        {stars.map((star, i) => (
          <i
            key={i}
            style={{
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: star.size,
              height: star.size,
              animationDelay: `${star.delay}s`,
            }}
          />
        ))}
      </div>
      <div className="hm-snow" />
    </div>
  );
});

/** Sun or moon and the old town; stands right on the snowy ground. */
export const HomeTown = memo(function HomeTown({
  lightsOn,
}: {
  lightsOn: boolean;
}) {
  return (
    <div className="hm-town" aria-hidden="true">
      <div className="hm-disc" />
      <svg className="hm-city" width="100%" height={CITY_H}>
        <defs>
          <pattern id="hm-far" width={CITY_W} height={CITY_H + 10} patternUnits="userSpaceOnUse">
            {/* cathedral on Ostrów Tumski and the town hall tower */}
            <path d="M34 190V62l10-46 10 46v36h18V62l10-46 10 46v128ZM130 190V56h5V44h4V32l7-26 7 26v12h4v12h5v134ZM372 190V92l8-30 8 30v98Z" />
          </pattern>
          <pattern id="hm-houses" width={CITY_W} height={CITY_H + 10} patternUnits="userSpaceOnUse">
            {houses.map((house) => (
              <g key={house[0]}>
                <path d={`${gable(house)}V190H${house[0]}Z`} fill={house[3]} />
                <path d={gable(house)} fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
              </g>
            ))}
          </pattern>
          <pattern id="hm-windows" width={CITY_W} height={CITY_H + 10} patternUnits="userSpaceOnUse">
            {windows.map((item, i) => (
              <rect key={i} className={item.lit ? "is-lit" : undefined} x={item.x} y={item.y} width="6.5" height="10" rx="1.5" />
            ))}
          </pattern>
        </defs>
        <rect className="hm-far" width="100%" height={CITY_H} fill="url(#hm-far)" />
        <rect className="hm-houses" width="100%" height={CITY_H} fill="url(#hm-houses)" />
        <rect width="100%" height={CITY_H} fill="url(#hm-windows)" />
        <SleepyWindows windows={windows} stretch={CITY_W} lightsOn={lightsOn} />
      </svg>
    </div>
  );
});

/** The cat can be petted: hearts fly up. */
export function ChimneyCat() {
  const [purrs, setPurrs] = useState<number[]>([]);

  const pet = () => {
    const id = Date.now() + Math.random();
    setPurrs((list) => [...list, id]);
    window.setTimeout(
      () => setPurrs((list) => list.filter((item) => item !== id)),
      1700,
    );
  };

  return (
    <div className="hm-cat">
      <svg viewBox="0 0 200 250" aria-hidden="true">
        <path d="M48 172h104v90H48Z" fill="#b5573f" />
        <path d="M48 190h104M48 208h104M48 226h104M48 244h104M74 172v18M126 172v18M100 190v18M60 208v18M140 208v18M100 226v18" stroke="#8f3f2e" strokeWidth="2.5" />
        <path d="M132 172h20v90h-20Z" fill="#5c2320" opacity="0.22" />
        <rect x="40" y="162" width="120" height="13" rx="3" fill="#8f3f2e" />
        <path d="M37 165c-3-9 8-13 20-12 10-6 24-4 32-1 12-5 26-3 36 0 14-4 40-1 38 12 0 7-10 8-13 3-4 9-14 8-17 1-8 5-20 4-26 0-9 5-22 5-30 0-5 8-14 7-16 0-8 5-22 4-24-3Z" fill="#fff" />
        <g transform="translate(-52 -208) scale(1.55)">
          <SittingCat />
        </g>
      </svg>
      <button type="button" aria-label="Погладить кота" onClick={pet} />
      {purrs.map((id) => (
        <span key={id} className="hm-purr" aria-hidden="true">
          мур 💙
        </span>
      ))}
    </div>
  );
}
