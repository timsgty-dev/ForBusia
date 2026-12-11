import { memo } from "react";

/** Same "random" city on every render. */
const rand = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

type House = { d: string; windows: { x: number; y: number }[] };

/** A row of old-town houses with pointed, stepped and flat gables. */
function buildHouses(): House[] {
  const houses: House[] = [];
  let x = -10;
  for (let i = 0; x < 1210; i += 1) {
    const w = 46 + rand(i) * 34;
    const top = 150 + rand(i + 50) * 70;
    const peak = 22 + rand(i + 90) * 24;
    const mid = x + w / 2;
    const kind = Math.floor(rand(i + 30) * 3);
    const roof =
      kind === 0
        ? `L${mid} ${top - peak}L${x + w} ${top}`
        : kind === 1
          ? `h${w * 0.2}v${-peak * 0.5}h${w * 0.2}v${-peak * 0.5}h${w * 0.2}v${peak * 0.5}h${w * 0.2}v${peak * 0.5}h${w * 0.2}`
          : `l6 ${-peak * 0.6}h${w - 12}L${x + w} ${top}`;
    const windows: House["windows"] = [];
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        if (rand(i * 31 + row * 7 + col * 3) > 0.83) {
          windows.push({ x: x + w * (0.2 + col * 0.25), y: top + 12 + row * 22 });
        }
      }
    }
    houses.push({ d: `M${x} 320V${top}${roof}V320z`, windows });
    x += w;
  }
  return houses;
}

const houses = buildHouses();

export const NoirSkyline = memo(function NoirSkyline() {
  return (
    <svg
      className="noir-skyline"
      viewBox="0 0 1200 320"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      {/* far: cathedral, town hall and a tower block in the haze */}
      <g className="noir-far">
        <path d="M0 320V190h90v-20h60v26h120v-34l20-16 20 16v34h90v30h110V120l4-8 11-62 11 62 4 8v34h22v-34l4-8 11-62 11 62 4 8v130h120v-40h28v-60l6-10 5-40 5 40 6 10v60h30v30h130v-50h70v34h160v-18h170v160z" />
      </g>
      {houses.map((house) => (
        <g key={house.d}>
          <path className="noir-house" d={house.d} />
          {house.windows.map((w) => (
            <rect key={`${w.x}-${w.y}`} className="noir-window" x={w.x} y={w.y} width="6" height="10" />
          ))}
        </g>
      ))}
    </svg>
  );
});

/** Lamp post, its light, and the stranger — or the envelope left behind. */
export function NoirLamp({ gone, onOpen }: { gone: boolean; onOpen: () => void }) {
  return (
    <svg className="noir-lamp" viewBox="0 0 300 420" aria-hidden="true">
      <defs>
        <linearGradient id="noir-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffdf9a" stopOpacity=".75" />
          <stop offset=".5" stopColor="#ffc766" stopOpacity=".26" />
          <stop offset="1" stopColor="#ffb84d" stopOpacity=".1" />
        </linearGradient>
        <radialGradient id="noir-halo">
          <stop offset="0" stopColor="#fff3cf" />
          <stop offset=".18" stopColor="#ffd98a" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffb84d" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="noir-pool">
          <stop offset="0" stopColor="#ffd98a" stopOpacity=".6" />
          <stop offset="1" stopColor="#ffb84d" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g className="noir-light">
        <path d="M139 88h22L262 402H38z" fill="url(#noir-cone)" />
        <ellipse cx="150" cy="402" rx="135" ry="20" fill="url(#noir-pool)" />
      </g>

      {/* post with a curled arm; the lantern hangs over the middle */}
      <g fill="none" stroke="#04060b" strokeLinecap="round">
        <path d="M238 404V74" strokeWidth="7" />
        <path d="M238 78C238 34 152 30 150 62" strokeWidth="5" />
        <path d="M238 120c-24-2-30-26-12-30" strokeWidth="3" />
        <path d="M226 404h24M230 386h16" strokeWidth="9" />
      </g>
      <path d="M134 66h32l-5 24h-22z" className="noir-bulb" />
      <path d="M130 66l20-13 20 13zM138 90h24v4h-24zM149 66v24" fill="#04060b" stroke="#04060b" strokeWidth="1.500" />
      <circle className="noir-light" cx="150" cy="80" r="74" fill="url(#noir-halo)" />

      {gone ? (
        <g className="noir-envelope" onClick={onOpen}>
          <path className="noir-thread" d="M150 398c14 18-52 26-30 52s44 26 30 70" />
          <g transform="translate(150 384) rotate(-7)">
            <rect x="-37" y="-25" width="74" height="50" rx="2" fill="#f0dfb8" />
            <path d="M-37-25L0 6 37-25M-37 25L-9-2M37 25L9-2" fill="none" stroke="#a98b5a" strokeWidth="1.300" />
            <circle cy="4" r="10" fill="#b3161f" />
            <path d="M0 9.500C-9 3-5-3 0 1.200 5-3 9 3 0 9.500z" fill="#ffc9c4" />
          </g>
        </g>
      ) : (
        <g className="noir-stranger">
          <path className="noir-thread" d="M109 338c-12 22-2 40-18 60-14 18 34 26 30 52s40 34 29 70" />
          <g transform="translate(150 402) scale(.84 1.08)">
            <ellipse cy="1" rx="46" ry="6" fill="#000" opacity=".55" />
            <path d="M-17-50L-15 0H-3L-1-45H1L4 0H16L18-50z" fill="#030509" />
            <path
              d="M-12-144c-19 4-25 16-26 34l-5 46 10 4 2 30h62l2-30 10-4-5-46c-1-18-7-30-26-34z"
              fill="#070a12"
              stroke="#e0a552"
              strokeOpacity=".32"
              strokeWidth="1.200"
            />
            <path d="M0-120v88M-31-74h62" stroke="#1b2233" strokeWidth="2" />
            <ellipse cy="-154" rx="12" ry="14" fill="#020306" />
            <path d="M-13-150l-9 20 22 14 22-14-9-20-13 12z" fill="#0d121e" stroke="#e0a552" strokeOpacity=".5" />
            <path d="M-16-165c-2-18 6-23 16-18 10-5 18 0 16 18z" fill="#080b14" />
            <path d="M-16-168h32v4h-32z" fill="#7c1219" />
            <path d="M-27-162c14-5 40-5 54 0-14 7-40 7-54 0z" fill="#080b14" stroke="#ffcf84" strokeOpacity=".75" />
          </g>
        </g>
      )}
    </svg>
  );
}
