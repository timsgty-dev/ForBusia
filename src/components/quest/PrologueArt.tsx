import { memo } from "react";

/*
 * Pictures of the prologue. Every scene is drawn on a 400×700 board; the
 * backgrounds run far past it, so the board can sit in the middle of any
 * screen without bars. Movement lives in quest-prologue.css.
 */

const BOARD = "0 0 400 700";

type SvgProps = { className: string; children: React.ReactNode };

export function Board({ className, children }: SvgProps) {
  return (
    <svg className={`pro-board ${className}`} viewBox={BOARD} aria-hidden="true">
      {children}
    </svg>
  );
}

/* ---------- the rink ---------- */

export function Snowman({ her }: { her?: boolean }) {
  const ink = "#1d2333";
  return (
    <g className="pro-snowman">
      <g className="pro-bob">
        <path d="M-24 3h48" stroke="#8d9ab0" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M-16 3v-6M16 3v-6" stroke="#8d9ab0" strokeWidth="2" />
        <g className="pro-spray" fill="#ffffff">
          <circle cx="-26" cy="1" r="2.2" />
          <circle cx="-30" cy="-1" r="1.6" style={{ animationDelay: "0.1s" }} />
          <circle cx="-22" cy="0" r="1.4" style={{ animationDelay: "0.2s" }} />
        </g>
        {/* the arm that holds the other one's hand */}
        <path d="M22-48l30-4" stroke="#6b4a2f" strokeWidth="3" strokeLinecap="round" />
        {/* the free arm swings and waves */}
        <g className="pro-wave">
          <path d="M-24-48l-22-20m10 9l-10 2" stroke="#6b4a2f" strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
        <circle cy="-33" r="33" fill="#f7fbff" stroke="#c6d4ea" strokeWidth="2" />
        <circle cy="-38" r="2.6" fill={ink} />
        <circle cy="-22" r="2.6" fill={ink} />
        <g className="pro-head">
          <circle cy="-88" r="23" fill="#f7fbff" stroke="#c6d4ea" strokeWidth="2" />
          {her ? null : (
            <g className="pro-scarf">
              <path d="M-20-69c8 5 32 5 40 0l2 9c-12 6-32 6-44 0z" fill="#3b6fd8" />
              <path d="M-14-64l-8 22 8 2 6-22z" fill="#2a54ad" />
            </g>
          )}
          <g className="pro-eyes">
            <circle cx="-7" cy="-92" r="2.6" fill={ink} />
            <circle cx="8" cy="-92" r="2.6" fill={ink} />
          </g>
          {/* eyes squeezed shut with laughter */}
          <path className="pro-eyes-laugh" d="M-11-91l4-3 4 3M4-91l4-3 4 3" stroke={ink} strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="-12" cy="-82" r="4" fill="#ffb3c4" opacity=".8" />
          <circle cx="15" cy="-82" r="4" fill="#ffb3c4" opacity=".8" />
          <path d="M2-87l15 4-15 4z" fill="#f08a2a" />
          <path className="pro-smile" d="M-6-77q7 6 14 0" stroke={ink} strokeWidth="2" strokeLinecap="round" fill="none" />
          <path className="pro-grin" d="M-7-78q8 10 16 0z" fill={ink} />
          {her ? (
            <g transform="translate(-12 -108) rotate(-18)">
              <g className="pro-bow">
                <path d="M0 0l-15-9v18zM0 0l15-9v18z" fill="#ff5f8f" stroke="#d63c6c" strokeWidth="1.5" />
                <circle r="4.5" fill="#d63c6c" />
              </g>
            </g>
          ) : (
            <g>
              <path d="M-22-98a22 21 0 0 1 44 0z" fill="#3b6fd8" />
              <path d="M-23-100h46v7h-46z" fill="#2a54ad" />
              <circle className="pro-pompom" cy="-121" r="7" fill="#e8eefc" />
            </g>
          )}
        </g>
      </g>
    </g>
  );
}

const spots = [40, 200, 360];

/** The arena behind the pair; the snow globe starts from the very same picture. */
export function RinkBack() {
  return (
    <>
      <rect x="-700" y="-500" width="1800" height="1700" fill="url(#pro-arena)" />
      {/* garlands over the stands */}
      <path d="M-400 150q100 40 200 0t200 0 200 0 200 0 200 0 200 0" fill="none" stroke="#2d2457" strokeWidth="1.500" />
      <path className="pro-garland" d="M-400 150q100 40 200 0t200 0 200 0 200 0 200 0 200 0" fill="none" stroke="#ffd36b" strokeWidth="5" strokeDasharray="0 24" strokeLinecap="round" />
      <path className="pro-garland pro-garland-b" d="M-400 150q100 40 200 0t200 0 200 0 200 0 200 0 200 0" fill="none" stroke="#ff6f91" strokeWidth="5" strokeDasharray="0 24" strokeDashoffset="12" strokeLinecap="round" />
      <ellipse cx="200" cy="640" rx="560" ry="250" fill="url(#pro-ice)" />
      {/* people at the boards, some with phone lights */}
      <g className="pro-crowd">
        {[[-300,402,0],[-248,402.88,1],[-216,404.96,2],[-164,393.84,3],[-132,395.92,4],[-80,396.8,5],[-48,386.88,6],[4,387.76,7],[36,389.84,8],[88,378.72,9],[120,380.8,10],[172,381.68,11],[204,372.24,12],[256,379.36,13],[288,385.28,14],[340,380.4,15],[372,386.32,16],[424,393.44,17],[456,387.36,18],[508,394.48,19],[540,400.4,20],[592,395.52,21],[624,401.44,22],[676,408.56,23],[708,402.48,24],[760,409.6,25]].map(([x, y, i]) => (
          <g key={i} className={i % 2 ? "pro-fan pro-fan-b" : "pro-fan"} transform={`translate(${x} ${y})`}>
            <path d="M-13 30c0-16 6-22 13-22s13 6 13 22z" fill={i % 3 ? "#2a2156" : "#33296a"} />
            <circle cy="0" r="9" fill={i % 3 ? "#2a2156" : "#33296a"} />
            {i % 4 === 1 ? <circle className="pro-phone" cx="12" cy="-6" r="2.5" fill="#fff6c8" /> : null}
            {i % 5 === 2 ? <path d="M-6-14l6-8 6 8" stroke="#ff7aa5" strokeWidth="3" fill="none" strokeLinecap="round" /> : null}
          </g>
        ))}
      </g>
      <path d="M-380 430Q200 360 780 430" stroke="#f4f7ff" strokeWidth="16" fill="none" />
      <path d="M-380 441Q200 371 780 441" stroke="#e0425e" strokeWidth="4" fill="none" />
      <path d="M-60 560q120 -30 250 10t240 -10" stroke="#ffffff" strokeOpacity=".7" strokeWidth="2" fill="none" />
      <path d="M0 610q150 -20 320 15" stroke="#ffffff" strokeOpacity=".6" strokeWidth="1.5" fill="none" />
    </>
  );
}

/** The trail, the pair and the snow in front of the arena. */
export function RinkFront() {
  return (
    <>
      {/* their trail on the ice */}
      <path className="pro-trail" d="M-10 600c60 10 140-40 210-30s120 20 100 0-90-30-120 0-40 30-10 30" fill="none" stroke="#ffffff" strokeOpacity=".75" strokeWidth="1.600" strokeLinecap="round" />
      <path className="pro-trail pro-trail-b" d="M-10 594c60 10 140-40 210-30s120 20 100 0-90-30-120 0-40 30-10 30" fill="none" stroke="#bcd6ff" strokeOpacity=".7" strokeWidth="1.200" strokeLinecap="round" />
      <g transform="translate(200 585)">
        <g className="pro-pair">
          {/* their reflection in the ice */}
          <g transform="translate(0 6) scale(1 -0.55)" opacity=".16">
            <g transform="translate(-42 0)">
              <Snowman her />
            </g>
            <g transform="translate(42 0) scale(-1 1)">
              <Snowman />
            </g>
          </g>
          <g transform="translate(-42 0)">
            <Snowman her />
          </g>
          <g transform="translate(42 0) scale(-1 1)">
            <Snowman />
          </g>
        </g>
      </g>
      <g className="pro-flakes" fill="#fff">
        {[30, 90, 150, 230, 300, 360, 60, 270, 190, 340].map((x, i) => (
          <circle key={i} cx={x} cy={(i * 97) % 420} r={1.5 + (i % 3)} opacity=".8" />
        ))}
      </g>
    </>
  );
}

export const RinkArt = memo(function RinkArt() {
  return (
    <Board className="pro-rink">
      <defs>
        <linearGradient id="pro-arena" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b1440" />
          <stop offset=".55" stopColor="#3a2a6e" />
          <stop offset="1" stopColor="#1d1840" />
        </linearGradient>
        <radialGradient id="pro-ice" cx=".5" cy=".3" r=".7">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".5" stopColor="#cfe6ff" />
          <stop offset="1" stopColor="#8fb2e6" />
        </radialGradient>
        <linearGradient id="pro-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff8dc" stopOpacity=".85" />
          <stop offset="1" stopColor="#fff2c0" stopOpacity=".12" />
        </linearGradient>
      </defs>
      <RinkBack />

      {spots.map((x, i) =>
        i === 1 ? null : (
          <g key={x} className={`pro-spot pro-spot-${i}`}>
            <g className="pro-sweep" style={{ transformOrigin: `${x}px -14px` }}>
              <path d={`M${x - 7} -20h14L${200 + 130} 620H${200 - 130}z`} fill="url(#pro-beam)" />
              <ellipse cx="200" cy="585" rx="150" ry="34" fill="#fffbe6" opacity=".4" />
            </g>
            <circle cx={x} cy="-14" r="16" fill="#fffbe6" />
          </g>
        ),
      )}
      <rect className="pro-rink-dim" x="-700" y="-500" width="1800" height="1700" fill="#05060d" />
      <g className="pro-spot pro-spot-1">
        <g className="pro-follow">
          <path d="M193 -20h14L320 620H80z" fill="url(#pro-beam)" />
          <ellipse cx="200" cy="585" rx="125" ry="28" fill="#fffbe6" opacity=".45" />
          {/* dust in the light */}
          <g className="pro-motes" fill="#fffbe6">
            {[[190, 120], [212, 200], [178, 280], [230, 340], [196, 410], [244, 470], [160, 460]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={i % 2 ? 1.6 : 1.1} style={{ animationDelay: `${-i * 0.7}s` }} />
            ))}
          </g>
        </g>
        <circle cx="200" cy="-14" r="16" fill="#fffbe6" />
      </g>

      <RinkFront />
      <rect className="pro-rink-black" x="-700" y="-500" width="1800" height="1700" fill="#020308" />
    </Board>
  );
});

/* ---------- the town hall clock ---------- */

export const TowerArt = memo(function TowerArt() {
  return (
    <Board className="pro-tower">
      <defs>
        <radialGradient id="pro-dial" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#f6e7bf" />
          <stop offset=".85" stopColor="#d9be84" />
          <stop offset="1" stopColor="#8a6a36" />
        </radialGradient>
        <radialGradient id="pro-dial-glow">
          <stop offset="0" stopColor="#ffdc96" stopOpacity=".45" />
          <stop offset="1" stopColor="#ffdc96" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-700" y="-500" width="1800" height="1700" fill="#060912" />
      <rect className="pro-lightning" x="-700" y="-500" width="1800" height="1700" fill="#8fa6d8" />
      <g className="pro-clouds" fill="#121a2e">
        <ellipse cx="60" cy="80" rx="180" ry="40" />
        <ellipse cx="340" cy="140" rx="200" ry="36" />
        <ellipse cx="-120" cy="200" rx="160" ry="30" />
      </g>
      <g className="pro-tower-body">
        {/* the gothic gable and the spire of the town hall */}
        <path
          d="M110 1100V420l30-40V300l-12-10 72-150 72 150-12 10v80l30 40v680z"
          fill="#0b1020"
          stroke="#1c2440"
          strokeWidth="2"
        />
        <path d="M200 140l-14-60 14-70 14 70z" fill="#0b1020" stroke="#1c2440" strokeWidth="2" />
        <path d="M200 10v-22M192-4h16" stroke="#3a4766" strokeWidth="3" />
        <g className="pro-vane">
          <path d="M200-12h18l-4 5 4 5h-18z" fill="#3a4766" />
        </g>
        <path d="M168 380h10v16h-10zM222 380h10v16h-10z" fill="#e9a94b" opacity=".75" />
        {[140, 180, 220, 260].map((x) => (
          <path key={x} d={`M${x} 470v70h22v-70a11 11 0 0 0-22 0z`} fill="#04060c" />
        ))}
        <path d="M140 640h120v24H140z" fill="#04060c" />
        <circle className="pro-dial-glow" cx="200" cy="300" r="90" fill="url(#pro-dial-glow)" />
        <g className="pro-birds" stroke="#0a0e1a" strokeWidth="2.400" fill="none" strokeLinecap="round">
          {[[150, 236], [176, 222], [250, 244]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <path className="pro-wing" d="M-7 0q3-5 7 0 4-5 7 0" style={{ animationDelay: `${i * 0.07}s` }} />
            </g>
          ))}
        </g>
        <circle cx="200" cy="300" r="46" fill="url(#pro-dial)" stroke="#3b2c16" strokeWidth="4" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M200 260v8" stroke="#3b2c16" strokeWidth={i % 3 ? 2 : 4} transform={`rotate(${i * 30} 200 300)`} />
        ))}
        <path d="M200 300V274" stroke="#1d150a" strokeWidth="5" strokeLinecap="round" />
        <path className="pro-minute" d="M200 302V262" stroke="#1d150a" strokeWidth="3" strokeLinecap="round" />
        <circle cx="200" cy="300" r="4" fill="#1d150a" />
      </g>
    </Board>
  );
});

/* ---------- the square, the lamp, the bench and him ---------- */

function Houses() {
  // narrow gabled houses of the Rynek, one after another
  const houses = [
    [-260, 60, 230], [-200, 70, 280], [-130, 64, 250], [-66, 70, 300], [4, 62, 240],
    [66, 74, 290], [140, 64, 260], [204, 72, 310], [276, 64, 250], [340, 70, 290],
    [410, 64, 240], [474, 72, 280], [546, 64, 260],
  ];
  return (
    <g>
      {houses.map(([x, w, h], i) => {
        const top = 520 - h;
        const gable = i % 3 === 0
          ? `M${x} ${top}l${w / 2} -40 ${w / 2} 40`
          : i % 3 === 1
            ? `M${x} ${top}h${w * 0.2}v-18h${w * 0.15}v-14h${w * 0.3}v14h${w * 0.15}v18h${w * 0.2}`
            : `M${x} ${top}q${w / 2} -50 ${w} 0`;
        return (
          <g key={x}>
            <path d={`${gable}V520H${x}z`} fill="#0b1122" stroke="#18213a" strokeWidth="1.500" />
            {[0, 1, 2].map((row) =>
              [0, 1].map((col) => {
                const lit = (i * 7 + row * 3 + col) % 9 === 0;
                return (
                  <rect
                    key={`${row}-${col}`}
                    x={x + w * 0.22 + col * w * 0.36}
                    y={top + 26 + row * 52}
                    width="11"
                    height="18"
                    fill={lit ? "#e9a94b" : "#070b16"}
                    opacity={lit ? 0.85 : 1}
                  />
                );
              }),
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Her bag; `x`, `y` is the middle of its bottom. */
export function Bag({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-15-34c0-22 30-22 30 0" stroke="#1c1a1f" strokeWidth="4" fill="none" />
      <path d="M-26-34h52l6 34h-64z" fill="#151418" stroke="#e0a552" strokeOpacity=".45" strokeWidth="1.500" />
      <path d="M-26-34h52l-3 14h-46z" fill="#0b0a0d" />
      <circle cy="-20" r="3" fill="#e5c07b" />
    </g>
  );
}

function Stranger() {
  return (
    <g className="pro-man">
      <ellipse cy="2" rx="60" ry="8" fill="#000" opacity=".5" />
      <g className="pro-waddle">
        {/* small boots under a very long coat */}
        <path className="pro-boot pro-boot-l" d="M-34 0h22v-12h-16c-6 0-6 12-6 12z" fill="#070708" />
        <path className="pro-boot pro-boot-r" d="M12 0h22s0-12-6-12h-16z" fill="#070708" />
        <path
          d="M-30-206c-18 6-26 20-30 44l-20 150h160l-20-150c-4-24-12-38-30-44z"
          fill="url(#pro-coat)"
          stroke="#e0a552"
          strokeOpacity=".35"
          strokeWidth="1.500"
        />
        <path d="M0-196v184" stroke="#000" strokeOpacity=".35" strokeWidth="2" />
        <path d="M-66-100h132" stroke="#000" strokeOpacity=".4" strokeWidth="6" />
        <path d="M-50-74h26v4h-26z" fill="#000" opacity=".35" />
        {/* empty-looking sleeves */}
        <path d="M-52-186c-16 20-22 70-22 120l16 2c2-46 6-86 16-110z" fill="url(#pro-coat)" stroke="#000" strokeOpacity=".3" />
        <path d="M52-186c16 20 22 70 22 120l-16 2c-2-46-6-86-16-110z" fill="url(#pro-coat)" stroke="#e0a552" strokeOpacity=".3" />
        {/* raised collar and the dark where a face should be */}
        <path d="M-30-206l-8-26 38 18 38-18-8 26z" fill="url(#pro-coat)" stroke="#e0a552" strokeOpacity=".4" />
        <ellipse cy="-226" rx="19" ry="20" fill="#020204" />
        <g className="pro-breath" fill="#c9d3ea">
          <ellipse cx="26" cy="-218" rx="7" ry="4" />
          <ellipse cx="36" cy="-222" rx="5" ry="3" />
        </g>
        <g className="pro-hat">
          <path d="M-20-240c-2-20 8-28 20-28s22 8 20 28z" fill="#0a0a0d" />
          <path d="M-20-244h40v5h-40z" fill="#5a1016" />
          <ellipse cy="-240" rx="38" ry="7" fill="#0a0a0d" stroke="#ffcf84" strokeOpacity=".55" />
        </g>
      </g>
    </g>
  );
}

export const SquareArt = memo(function SquareArt({ coat }: { coat: string }) {
  return (
    <Board className="pro-square">
      <defs>
        <linearGradient id="pro-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#04060d" />
          <stop offset="1" stopColor="#18203a" />
        </linearGradient>
        <linearGradient id="pro-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffdf9a" stopOpacity=".6" />
          <stop offset="1" stopColor="#ffb84d" stopOpacity=".08" />
        </linearGradient>
        <radialGradient id="pro-pool">
          <stop offset="0" stopColor="#ffd98a" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffb84d" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pro-halo">
          <stop offset="0" stopColor="#fff3cf" />
          <stop offset=".2" stopColor="#ffd98a" stopOpacity=".7" />
          <stop offset="1" stopColor="#ffb84d" stopOpacity="0" />
        </radialGradient>
        {/* a black coat; the lamp is to his left, so that side catches warm light */}
        <linearGradient id="pro-coat" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#4a3e34" />
          <stop offset=".4" stopColor={coat} />
          <stop offset="1" stopColor="#050506" />
        </linearGradient>
        <pattern id="pro-cobbles" width="28" height="12" patternUnits="userSpaceOnUse">
          <rect width="28" height="12" fill="#0e1424" />
          <path d="M0 11.500h28M14 0v6M0 6h28M4 6v6M24 6v6" stroke="#05070e" strokeWidth="1.500" />
        </pattern>
      </defs>
      <g className="pro-cam">
        <rect x="-700" y="-500" width="1800" height="1100" fill="url(#pro-sky)" />
        <Houses />
        {/* someone in a window across the square: the light goes off when he comes */}
        <g className="pro-watcher">
          <rect x="88" y="262" width="13" height="20" fill="#f2b65a" />
          <path d="M91 282c0-5 2-8 3.500-8s3.500 3 3.500 8z" fill="#3a2410" />
          <circle cx="94.500" cy="271" r="2.600" fill="#3a2410" />
        </g>
        <rect x="-700" y="520" width="1800" height="700" fill="url(#pro-cobbles)" />
        <rect x="-700" y="520" width="1800" height="700" fill="#141c34" opacity=".35" />

        <g className="pro-lamp-light">
          <path d="M248 262h28l110 300H138z" fill="url(#pro-cone)" />
          <ellipse cx="262" cy="568" rx="150" ry="26" fill="url(#pro-pool)" />
          {/* the light on the wet stones */}
          <path d="M250 580h24l-6 90h-12z" fill="#ffd98a" opacity=".18" />
        </g>
        <g stroke="#04060b" strokeLinecap="round" fill="none">
          <path d="M330 562V240" strokeWidth="7" />
          <path d="M330 244c0-40-70-44-68-12" strokeWidth="5" />
          <path d="M318 562h24" strokeWidth="9" />
        </g>
        <path d="M248 238h28l-5 24h-18z" className="pro-bulb" />
        <g className="pro-moths" fill="#fff1c8">
          <circle cx="262" cy="214" r="1.600" />
          <circle cx="292" cy="250" r="1.200" />
        </g>
        <path d="M244 238l18-13 18 13z" fill="#04060b" />
        <circle className="pro-lamp-light" cx="262" cy="252" r="70" fill="url(#pro-halo)" />

        {/* a puddle that holds the lamp */}
        <g className="pro-puddle">
          <ellipse cx="236" cy="612" rx="58" ry="9" fill="#0a0f1d" />
          <ellipse className="pro-puddle-light" cx="250" cy="612" rx="18" ry="3.500" fill="#ffd98a" opacity=".55" />
        </g>
        {/* a little bronze gnome at the lamp post, as everywhere in Wrocław */}
        <g transform="translate(352 562)">
          <path d="M-7 0v-10c0-5 14-5 14 0V0z" fill="#5d4426" />
          <circle cy="-14" r="5" fill="#7a5a33" />
          <path d="M-5-17l5-13 5 13z" fill="#5d4426" />
          <path d="M-4-12q4 6 8 0" fill="#8f6c3e" />
          <path d="M-9 0h18v3h-18z" fill="#2a2016" />
        </g>
        <g className="pro-splashes" fill="none" stroke="#ffe2a8" strokeWidth="1">
          {[[180, 560], [250, 578], [320, 566], [215, 590], [290, 596], [150, 582], [345, 588]].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx="7" ry="2" style={{ animationDelay: `${(i * 0.37) % 1.3}s` }} />
          ))}
        </g>
        {/* the bench and her bag on it */}
        <g stroke="#04060b" strokeWidth="5" strokeLinecap="round">
          <path d="M196 520v30M316 520v30" />
          <path d="M190 518h132M194 480h124M194 494h124" />
          <path d="M200 476v42M312 476v42" strokeWidth="4" />
        </g>
        <Bag x={286} y={517} />
        <path
          className="pro-thread"
          d="M300 500c30 10 20 40 60 50s40 50 120 40 140 20 200 10"
          fill="none"
          stroke="#d3202c"
          strokeWidth="2.400"
          strokeLinecap="round"
        />

        <g transform="translate(196 574) scale(.74)">
          <Stranger />
        </g>
        {/* the first shell, out of his pocket */}
        <g transform="translate(169 520)">
          <g className="pro-shell">
            {/* just something small and dark, a glint of light on it */}
            <circle cy="-3" r="3.200" fill="#1d1712" />
            <circle cx="-1" cy="-4.200" r=".9" fill="#ffd98a" opacity=".8" />
          </g>
        </g>
        <rect className="pro-square-dark" x="-700" y="-500" width="1800" height="1700" fill="#020308" />
      </g>
    </Board>
  );
});

/* ---------- the envelope, close ---------- */

/** The envelope with the red thread and a snowflake pressed into the wax. */
export function Envelope() {
  return (
    <g>
      <rect x="-62" y="-40" width="124" height="80" rx="3" fill="#f0dfb8" stroke="#a98b5a" strokeWidth="1.500" />
      <path d="M-62-40L0 8 62-40" fill="none" stroke="#a98b5a" strokeWidth="1.500" />
      <path d="M-62 40L-14 0M62 40L14 0" fill="none" stroke="#c9b083" strokeWidth="1.200" />
      <path d="M-62 14H62M-20-40V40" stroke="#d3202c" strokeWidth="2.400" />
      <circle cy="8" r="15" fill="#b3161f" stroke="#7c0d14" strokeWidth="2" />
      <ellipse className="pro-glint" cx="-6" cy="1" rx="4" ry="2" fill="#ffffff" opacity=".55" transform="rotate(-30 -6 1)" />
      {/* drops of rain on the paper */}
      <circle cx="-40" cy="-22" r="2.200" fill="#ffffff" opacity=".35" />
      <circle cx="44" cy="26" r="1.800" fill="#ffffff" opacity=".3" />
      <circle cx="30" cy="-28" r="1.400" fill="#ffffff" opacity=".3" />
      {/* a snowflake: six arms with a pair of twigs each */}
      <g transform="translate(-2.5 5.5)" stroke="#5c070d" strokeWidth="1.400" strokeLinecap="round" fill="none">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <path key={angle} d="M0 0V-9M-2.600-7.600L0-5l2.600-2.600" transform={`rotate(${angle})`} />
        ))}
      </g>
      {/* a thumb touched the edge while the wax was soft (a clue for later) */}
      <g transform="translate(8.500 15) rotate(-38)" stroke="#f0707a" strokeWidth=".600" strokeLinecap="round" fill="none" opacity=".8">
        <path d="M-.8 1.800V0a.8.9 0 0 1 1.600 0v2.400M-2 2.600V0a2 2.200 0 0 1 4 0v2.600M-3.200 2V0a3.200 3.500 0 0 1 6.400 0v2" />
      </g>
    </g>
  );
}

export const LetterArt = memo(function LetterArt({ coat }: { coat: string }) {
  return (
    <Board className="pro-letter">
      <defs>
        <radialGradient id="pro-warm" cx=".7" cy="0" r="1">
          <stop offset="0" stopColor="#4a3420" />
          <stop offset=".5" stopColor="#1a130d" />
          <stop offset="1" stopColor="#07060a" />
        </radialGradient>
        <linearGradient id="pro-sleeve" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#070608" />
          <stop offset=".6" stopColor={coat} />
          <stop offset="1" stopColor="#4a3e34" />
        </linearGradient>
        <linearGradient id="pro-leather" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c2a30" />
          <stop offset="1" stopColor="#09080a" />
        </linearGradient>
      </defs>
      <rect x="-700" y="-500" width="1800" height="1700" fill="url(#pro-warm)" />
      <g className="pro-cam">
        <path d="M-300 640h1000v30H-300zM-300 690h1000v30H-300z" fill="#120d0a" />
        <path d="M110 470c0-120 180-120 180 0" stroke="#1c1a1f" strokeWidth="12" fill="none" />
        <ellipse cx="200" cy="472" rx="110" ry="20" fill="#0c0507" />
        <g className="pro-hand">
          <path d="M520-140L560-60 268 360c-14 18-40 18-52 4z" fill="url(#pro-sleeve)" stroke="#e0a552" strokeOpacity=".45" strokeWidth="2" />
          <ellipse cx="242" cy="362" rx="27" ry="14" transform="rotate(-36 242 362)" fill="#020203" />
          <g className="pro-env">
            <g transform="translate(232 420) rotate(-8)">
              <g className="pro-swing">
                <Envelope />
              </g>
            </g>
          </g>
        </g>
        <g className="pro-bagfront">
          <path d="M86 474h228l30 200H56z" fill="url(#pro-leather)" stroke="#e0a552" strokeOpacity=".35" strokeWidth="2" />
          <path d="M86 474h228l-10 70H96z" fill="#141317" />
          <circle cx="200" cy="530" r="7" fill="#e5c07b" />
        </g>
      </g>
    </Board>
  );
});

/* ---------- inside the bag ---------- */

export const BagArt = memo(function BagArt() {
  return (
    <Board className="pro-bagin">
      <defs>
        <radialGradient id="pro-inside" cx=".5" cy=".35" r=".6">
          <stop offset="0" stopColor="#3a2216" />
          <stop offset=".6" stopColor="#140a0a" />
          <stop offset="1" stopColor="#040304" />
        </radialGradient>
      </defs>
      <rect x="-700" y="-500" width="1800" height="1700" fill="#030304" />
      <g className="pro-cam">
        <ellipse cx="200" cy="360" rx="190" ry="250" fill="url(#pro-inside)" />
        <ellipse cx="200" cy="360" rx="190" ry="250" fill="none" stroke="#141317" strokeWidth="26" />
        <g transform="translate(92 240) rotate(-24)">
          <rect x="-28" y="-50" width="56" height="100" rx="9" fill="#101014" stroke="#2c2c33" strokeWidth="2" />
          <rect className="pro-screen" x="-23" y="-44" width="46" height="88" rx="5" fill="#2a3b66" />
        </g>
        <g transform="translate(312 250) rotate(30)">
          <rect x="-8" y="-26" width="16" height="34" rx="2" fill="#1b1b1f" stroke="#c9a45a" strokeWidth="1.500" />
          <path d="M-6-26v-12l12-6v18z" fill="#b3122b" />
        </g>
        <g transform="translate(120 520)" stroke="#c9b27a" strokeWidth="3" fill="none">
          <circle r="14" />
          <path d="M10 8l26 14m-8-4l4-6m4 10l4-6M-6 12l-6 30m0-10h-6m4 6h-6" strokeLinecap="round" />
        </g>
        <g className="pro-env-glow">
          <ellipse cx="200" cy="380" rx="130" ry="90" fill="#ffd98a" opacity=".12" />
        </g>
        <g className="pro-env-in" transform="translate(200 380) rotate(6) scale(1.7)">
          <Envelope />
        </g>
        <path d="M240 420c40 30 20 90 70 120s30 80 90 120" fill="none" stroke="#d3202c" strokeWidth="3" strokeLinecap="round" />
      </g>
    </Board>
  );
});
