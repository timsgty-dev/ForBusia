import { memo } from "react";
import { Board, RinkBack, RinkFront } from "./PrologueArt";

/*
 * The snow globe of the prologue (storyboard: docs/quest/prologue.js, `globe`).
 * A souvenir from Wrocław. It opens on the last frame of the dark rink (the
 * same RinkBack and RinkFront), so the camera backs away without a cut.
 * Same 400×700 board. The glass is a circle at (200, 330), r 130; it ends
 * exactly on the dial of TowerArt. Movement lives in quest-globe.css.
 */

/** Snow spread evenly over the glass (a sunflower pattern), in three depths. */
const flakes = Array.from({ length: 48 }, (_, i) => {
  const r = 122 * Math.sqrt((i + 0.5) / 48);
  const a = i * 2.39996;
  return { x: 200 + r * Math.cos(a), y: 330 + r * Math.sin(a), depth: i % 3, size: 1.4 + (i % 3) * 0.8 + (i % 4) * 0.2 };
});

/** Rain inside the glass; the pattern repeats every 75 units down. */
const streaks = Array.from({ length: 84 }, (_, i) => {
  const row = Math.floor(i / 14);
  const k = i % 14;
  return { x: 80 + ((k * 53) % 320) - row * 13.6, y: 100 + row * 75 + ((k * 31) % 75), depth: k % 2 };
});

/** [x, width, height, wall, gable]: the houses of the Rynek, made of tin. */
const houses: [number, number, number, string, number][] = [
  [84, 22, 34, "#e8a33d", 0],
  [106, 20, 44, "#d9574a", 1],
  [126, 22, 38, "#4f9d8c", 2],
  [148, 20, 48, "#f0c05a", 0],
  [232, 20, 46, "#5b86d6", 1],
  [252, 22, 40, "#e58fa0", 2],
  [274, 20, 47, "#e8a33d", 0],
  [294, 24, 34, "#6aa86f", 1],
];

function ToyTown() {
  const base = 304;
  return (
    <g>
      {houses.map(([x, w, h, wall, gable]) => {
        const top = base - h;
        const roof = gable === 0
          ? `M${x} ${top}l${w / 2} -13 ${w / 2} 13z`
          : gable === 1
            ? `M${x} ${top}h${w * 0.2}v-6h${w * 0.2}v-6h${w * 0.2}v6h${w * 0.2}v6h${w * 0.2}z`
            : `M${x} ${top}q${w / 2} -18 ${w} 0z`;
        return (
          <g key={x}>
            <path d={`M${x} ${top}h${w}V${base}H${x}z`} fill={wall} />
            <path d={roof} fill={wall} stroke="#fff" strokeWidth="2.400" strokeLinejoin="round" />
            {[0, 1].map((row) =>
              [0.22, 0.62].map((col) => (
                <rect key={`${row}-${col}`} x={x + w * col} y={top + 6 + row * 13} width="4" height="7" rx=".6" fill="#fff3b8" />
              )),
            )}
          </g>
        );
      })}
      {/* the town hall with its clock: the next scene is already here */}
      <path d="M170 304v-38l12-9h36l12 9v38z" fill="#b5523f" />
      <path d="M170 266l12-11h36l12 11" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinejoin="round" />
      <path d="M190 257v-26h20v26z" fill="#c9654e" />
      <path d="M187 231l13-25 13 25z" fill="#3f7f74" stroke="#fff" strokeWidth="1.800" strokeLinejoin="round" />
      <circle cx="200" cy="243" r="7" fill="#fff0c4" stroke="#6b3a20" strokeWidth="1.500" />
      <path d="M200 243v-5M200 243l3 2" stroke="#3b2010" strokeWidth="1.200" strokeLinecap="round" />
      {[177, 187, 208, 218].map((x) => (
        <path key={x} d={`M${x} 286v-9a3 3 0 0 1 6 0v9z`} fill="#fff3b8" />
      ))}
    </g>
  );
}

function Fir({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-3 0h6v-10h-6z" fill="#6b4a2f" />
      {[[-8, 20, 24], [-24, 16, 22], [-40, 11, 20]].map(([dy, w, h]) => (
        <g key={dy}>
          <path d={`M${-w} ${dy}L0 ${dy - h} ${w} ${dy}q${-w / 2} 5 ${-w} 0t${-w} 0z`} fill="#2f7d5b" />
          <path d={`M${-w * 0.45} ${dy - h * 0.55}L0 ${dy - h} ${w * 0.45} ${dy - h * 0.55}q${-w * 0.22} 5 ${-w * 0.45} 0t${-w * 0.45} 0z`} fill="#fff" />
        </g>
      ))}
    </g>
  );
}

function Room() {
  const rim = "#5f7fc4";
  return (
    <g className="pro-globe-room">
      <rect x="-700" y="-500" width="1800" height="1700" fill="#0b1230" />
      <ellipse cx="200" cy="330" rx="420" ry="360" fill="url(#pro-globe-lamp)" />
      {/* the window: cold light and slow drops */}
      <g>
        <rect x="22" y="36" width="118" height="168" fill="url(#pro-globe-window)" stroke="#04060d" strokeWidth="7" />
        <path d="M81 36v168M22 112h118" stroke="#04060d" strokeWidth="5" />
        <g className="pro-globe-pane" stroke="#cfe0ff" strokeWidth="1.6" strokeLinecap="round" opacity=".7">
          {[[36, 52], [58, 78], [72, 60], [98, 50], [112, 88], [128, 64]].map(([x, y], i) => (
            <path key={x} d={`M${x} ${y}v7`} style={{ animationDelay: `${-i * 1.3}s` }} />
          ))}
        </g>
        <path d="M10 210h142" stroke="#0d1430" strokeWidth="9" />
      </g>
      {/* the shelf */}
      <rect x="-700" y="512" width="1800" height="22" fill="#4a2f2c" />
      <path d="M-700 512H1100" stroke="#a87a5c" strokeWidth="2" />
      <rect x="-700" y="534" width="1800" height="700" fill="#0c0a14" />
      <ellipse cx="200" cy="514" rx="120" ry="5" fill="#000" opacity=".6" />
      {/* a gnome, a newspaper, a cup of coffee and a cinema ticket: the chapters to come */}
      <g fill="#0a0f20" stroke={rim} strokeWidth="1.2" strokeLinejoin="round">
        <g transform="translate(20 512)">
          <path d="M-14 0v-16c0-11 28-11 28 0V0z" />
          <circle cy="-26" r="9" />
          <path d="M-10-30L2-58l8 28z" />
          <path d="M-8-24q8 18 16 0" />
        </g>
        <g transform="translate(61 512) scale(.86)">
          <path d="M-24-15h48v15h-48z" />
          <ellipse cx="24" cy="-7.500" rx="4" ry="7.500" />
          <path d="M-18-10h30M-18-5h24" opacity=".6" />
        </g>
        <g transform="translate(331 512)">
          <path d="M-15-25h30l-4 25h-22zM15-21c12-1 10 14-2 14" />
          <path className="pro-globe-steam" d="M-6-31c-5-8 5-10 0-19M5-31c-5-8 5-10 0-19" fill="none" strokeLinecap="round" />
        </g>
        <g transform="translate(380 512) rotate(-14)">
          <path d="M-11 0v-42h22V0z" />
          <path d="M-11-13h22" strokeDasharray="2 2.500" />
          <path d="M-5-31l10 5-10 5z" fill={rim} stroke="none" />
        </g>
      </g>
      <rect className="pro-globe-shadow" x="290" y="440" width="900" height="72" fill="url(#pro-globe-shade)" />
    </g>
  );
}

/** The dial of the tower clock, drawn as large as the glass. */
function Dial() {
  return (
    <g className="pro-globe-dial">
      <g transform="translate(200 330) scale(2.826) translate(-200 -300)">
        <circle cx="200" cy="300" r="90" fill="url(#pro-globe-halo)" />
        <circle cx="200" cy="300" r="46" fill="url(#pro-globe-face)" stroke="#3b2c16" strokeWidth="4" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M200 260v8" stroke="#3b2c16" strokeWidth={i % 3 ? 2 : 4} transform={`rotate(${i * 30} 200 300)`} />
        ))}
        <path d="M200 300V274" stroke="#1d150a" strokeWidth="5" strokeLinecap="round" />
        <path d="M200 302V262" stroke="#1d150a" strokeWidth="3" strokeLinecap="round" transform="rotate(-6 200 300)" />
        <circle cx="200" cy="300" r="4" fill="#1d150a" />
      </g>
    </g>
  );
}

export const GlobeArt = memo(function GlobeArt({ coat }: { coat: string }) {
  return (
    <Board className="pro-globe">
      <defs>
        <clipPath id="pro-globe-clip">
          <circle cx="200" cy="330" r="129" />
        </clipPath>
        <radialGradient id="pro-globe-lamp">
          <stop offset="0" stopColor="#35509a" stopOpacity=".75" />
          <stop offset="1" stopColor="#0a1024" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pro-globe-window" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c2b5c" />
          <stop offset="1" stopColor="#5574b8" />
        </linearGradient>
        <radialGradient id="pro-globe-glass">
          <stop offset=".8" stopColor="#eaf4ff" stopOpacity="0" />
          <stop offset=".95" stopColor="#dcebff" stopOpacity=".3" />
          <stop offset="1" stopColor="#ffffff" stopOpacity=".8" />
        </radialGradient>
        <radialGradient id="pro-globe-inner" cx=".5" cy=".9" r=".9">
          <stop offset="0" stopColor="#fff6dc" stopOpacity=".12" />
          <stop offset="1" stopColor="#9cc4ff" stopOpacity=".05" />
        </radialGradient>
        <linearGradient id="pro-globe-lacquer" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7d121c" />
          <stop offset=".28" stopColor="#e2414c" />
          <stop offset=".6" stopColor="#bd2430" />
          <stop offset="1" stopColor="#5e0c14" />
        </linearGradient>
        <linearGradient id="pro-globe-gold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8f6420" />
          <stop offset=".28" stopColor="#ffe6a0" />
          <stop offset=".6" stopColor="#dba845" />
          <stop offset="1" stopColor="#7a5216" />
        </linearGradient>
        <linearGradient id="pro-globe-cloth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#39466e" />
          <stop offset=".25" stopColor={coat} />
          <stop offset="1" stopColor="#050506" />
        </linearGradient>
        <linearGradient id="pro-globe-shade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset=".15" stopColor="#000" stopOpacity=".7" />
        </linearGradient>
        <radialGradient id="pro-globe-face">
          <stop offset="0" stopColor="#f6e7bf" />
          <stop offset=".85" stopColor="#d9be84" />
          <stop offset="1" stopColor="#8a6a36" />
        </radialGradient>
        <radialGradient id="pro-globe-halo">
          <stop offset="0" stopColor="#ffdc96" stopOpacity=".45" />
          <stop offset="1" stopColor="#ffdc96" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* the same night as behind the tower, for an unseen cut */}
      <rect x="-700" y="-500" width="1800" height="1700" fill="#060912" />

      <g className="pro-globe-cam">
        <Room />
        <g className="pro-globe-lift">
          <g className="pro-globe-tilt">
            <g className="pro-globe-ball">
              <g clipPath="url(#pro-globe-clip)">
                <rect x="60" y="190" width="280" height="280" fill="#101a3c" />
                <g className="pro-globe-inside">
                  <g className="pro-globe-world">
                    <RinkBack />
                    <rect className="pro-globe-dim" x="-700" y="-500" width="1800" height="1700" fill="#05060d" />
                  </g>
                  {/* the town stands on the far edge of the ice and moves with it */}
                  <g className="pro-globe-world">
                    <g className="pro-globe-toys">
                      <g transform="translate(200 530) scale(1.81818) translate(-200 -378)">
                        <ToyTown />
                      </g>
                      <rect x="-700" y="392" width="1800" height="800" fill="#3f78c4" opacity=".3" />
                    </g>
                  </g>
                  <g className="pro-globe-world">
                    <g className="pro-globe-pair">
                      <RinkFront />
                    </g>
                  </g>
                  <g className="pro-globe-toys">
                    <Fir x={113} y={418} size={1.15} />
                    <Fir x={289} y={416} size={1.05} />
                    <Fir x={271} y={424} size={0.6} />
                    {/* a deep soft snowdrift along the glass */}
                    <path d="M50 402c34 20 60 8 88 17 30 10 46 3 72 5s40-12 66-9 44-10 74-17v80H50z" fill="#f4f9ff" />
                    <path d="M50 416c40 16 70 8 100 16s60 2 90-2 60 0 110-16v60H50z" fill="#cfe0f7" />
                    <rect x="60" y="190" width="280" height="280" fill="url(#pro-globe-inner)" />
                  </g>
                  <rect className="pro-globe-dusk" x="60" y="190" width="280" height="280" fill="#020308" />
                </g>
                {[0, 1, 2].map((depth) => (
                  <g key={depth} className={`pro-globe-snow pro-globe-snow-${depth}`} fill="#fff">
                    {flakes.filter((f) => f.depth === depth).map((f, i) => (
                      <circle key={i} cx={f.x} cy={f.y} r={f.size} opacity={0.6 + depth * 0.18} />
                    ))}
                  </g>
                ))}
                <g className="pro-globe-rain" stroke="#c4d2f5" strokeLinecap="round">
                  {[0, 1].map((depth) => (
                    <g key={depth} className={`pro-globe-streaks pro-globe-streaks-${depth}`} strokeWidth={1.2 + depth * 0.8} opacity={0.55 + depth * 0.3}>
                      {streaks.filter((s) => s.depth === depth).map((s, i) => (
                        <path key={i} d={`M${s.x} ${s.y}l-4 22`} />
                      ))}
                    </g>
                  ))}
                </g>
              </g>
              <g className="pro-globe-shell">
                <circle cx="200" cy="330" r="130" fill="url(#pro-globe-glass)" stroke="#d5e3ff" strokeOpacity=".7" strokeWidth="1.5" />
                {/* the window of the room, bent by the glass */}
                <g fill="#fff" opacity=".62">
                  <path d="M104 286c6-22 16-39 30-52l12 12c-11 11-19 25-24 42z" />
                  <path d="M138 230c11-9 23-15 37-19l5 17c-11 3-21 8-30 14z" />
                </g>
                <path d="M303 372c-6 16-15 30-27 41" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="7" strokeLinecap="round" />
                <circle cx="309" cy="352" r="3.500" fill="#fff" opacity=".55" />
              </g>
              <Dial />
            </g>
            {/* a turned red stand with a gold ring and the name of the city */}
            <g className="pro-globe-base">
              <path d="M118 440q82 22 164 0c2 24 10 42 24 60v10H94v-10c14-18 22-36 24-60z" fill="url(#pro-globe-lacquer)" />
              <path d="M113 427q87 24 174 0c3 5 3 10 0 15-58 20-116 20-174 0-3-5-3-10 0-15z" fill="url(#pro-globe-gold)" stroke="#7a5216" strokeWidth="1" />
              <rect x="88" y="502" width="224" height="11" rx="5" fill="url(#pro-globe-gold)" stroke="#7a5216" strokeWidth="1" />
              {[[125, 483], [275, 483]].map(([x, y]) => (
                <g key={x} transform={`translate(${x} ${y})`} stroke="#fff" strokeWidth="1.600" strokeLinecap="round" opacity=".9">
                  {[0, 60, 120].map((angle) => (
                    <path key={angle} d="M0-9V9M-2.500-7L0-4.500 2.500-7M-2.500 7L0 4.500 2.500 7" transform={`rotate(${angle})`} fill="none" />
                  ))}
                </g>
              ))}
              <rect x="146" y="467" width="108" height="27" rx="5" fill="url(#pro-globe-gold)" stroke="#7a5216" strokeWidth="1.200" />
              <text x="200" y="486" textAnchor="middle" fill="#5a1016" fontFamily="'Yeseva One', Georgia, serif" fontSize="16" letterSpacing="1.500">Wrocław</text>
            </g>
          </g>
          {/* the sleeve; there is no hand to be seen */}
          <g className="pro-globe-sleeve">
            <path d="M1100 372C820 356 520 402 282 444c-22 6-20 64 2 68 220 34 520 92 816 108z" fill="url(#pro-globe-cloth)" stroke="#7f9be0" strokeOpacity=".55" strokeWidth="2" />
            <path d="M352 432c12 26 14 62 6 92M470 416c22 34 8 60 30 130M640 394c-20 50 24 90 8 178" fill="none" stroke="#000" strokeOpacity=".5" strokeWidth="4" />
            {/* buttons on the cuff */}
            <g fill="#1c1c22" stroke="#7f9be0" strokeOpacity=".7">
              <circle cx="318" cy="504" r="4.500" />
              <circle cx="338" cy="508" r="4.500" />
            </g>
            <ellipse cx="281" cy="478" rx="13" ry="34" transform="rotate(-3 281 478)" fill="#020203" stroke="#7f9be0" strokeOpacity=".4" />
          </g>
        </g>
      </g>
    </Board>
  );
});
