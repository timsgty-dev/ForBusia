/** The pictures of the chapter banners. All movement is in styles/events-chapter.css. */

/** Lines of type on the fresh sheet: x, y, width. The first two get struck out. */
const type: [number, number, number][] = [
  [84, 124, 78], [84, 134, 70], [84, 144, 76], [84, 154, 58],
  [84, 170, 152], [84, 179, 146], [84, 188, 150], [84, 197, 96],
];

/** Chapter 2: the press lets out a sheet, and a red pen is not happy with it. */
export function PressScene() {
  return (
    <svg viewBox="0 0 320 236">
      <defs>
        <linearGradient id="cb-drum" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#23262b" />
          <stop offset=".35" stopColor="#8d949d" />
          <stop offset=".6" stopColor="#555b63" />
          <stop offset="1" stopColor="#17191c" />
        </linearGradient>
        <linearGradient id="cb-iron" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3f5a52" />
          <stop offset="1" stopColor="#22352f" />
        </linearGradient>
        <radialGradient id="cb-lamp" cx=".5" cy="0" r=".9">
          <stop offset="0" stopColor="#ffdf9a" stopOpacity=".5" />
          <stop offset="1" stopColor="#ffdf9a" stopOpacity="0" />
        </radialGradient>
        <clipPath id="cb-slot">
          <path d="M0 78H320V236H0z" />
        </clipPath>
      </defs>

      <path d="M0 0H320V236H0z" fill="#2c241d" />
      <path d="M0 206H320V236H0z" fill="#6b4527" />
      <path d="M0 206H320v4H0z" fill="#8f6136" />
      <path d="M0 0H320V206H0z" fill="url(#cb-lamp)" />

      <g clipPath="url(#cb-slot)">
        <g className="cb-sheet">
          <path d="M76 86H252V222H76z" fill="#000" opacity=".35" />
          <path d="M72 40H248V218l-11 -4l-11 4l-11 -4l-11 4l-11 -4l-11 4l-11 -4l-11 4l-11 -4l-11 4l-11 -4l-11 4l-11 -4l-11 4l-11 -4l-11 4z" fill="#efe6d0" />
          <path d="M84 92H236v15H84z" fill="#221d17" />
          <path d="M92 97H228v5H92z" fill="#efe6d0" opacity=".85" />
          <path d="M84 113H236" stroke="#221d17" strokeWidth="1.500" />
          {type.map(([x, y, width]) => (
            <rect key={y} x={x} y={y} width={width} height="4" rx="1" fill="#221d17" opacity=".62" />
          ))}
          <path d="M178 121H236v40H178z" fill="#c9bb9a" stroke="#221d17" strokeWidth="1.200" />
          <text x="207" y="151" textAnchor="middle" className="cb-print">?</text>

          <path className="cb-red is-1" pathLength="1" d="M82 127C104 121 134 131 166 124" />
          <path className="cb-red is-2" pathLength="1" d="M82 146C108 152 130 139 164 147" />
          <path className="cb-red is-3" pathLength="1" d="M206 114C254 110 256 170 208 170C162 170 162 112 214 116" />
        </g>
      </g>

      {/* the machine stands in front of the paper it lets out */}
      <path d="M22 0H54V206H22zM266 0H298V206H266z" fill="url(#cb-iron)" />
      <path d="M14 200H62v12H14zM258 200H306v12H258z" fill="#1a2925" />
      <path d="M40 12H280V40H40z" fill="url(#cb-iron)" />
      <path d="M50 40H270V58H50z" fill="url(#cb-drum)" />
      <path d="M50 58H270V80H50z" fill="url(#cb-drum)" />
      <path className="cb-roll" d="M52 49H268" />
      <path className="cb-roll is-back" d="M52 69H268" />
      <path d="M50 80H270v4H50z" fill="#0c0e0f" opacity=".7" />
      <circle className="cb-signal" cx="160" cy="26" r="5" />
      {[38, 282].map((x) => (
        <g key={x} transform={`translate(${x} 62)`}>
          <g className={x < 160 ? "cb-gear" : "cb-gear is-back"}>
            <circle r="22" fill="none" stroke="#b08a45" strokeWidth="8" strokeDasharray="7 4.520" />
            <circle r="18" fill="#c79d52" />
            <path d="M0 -15V15M-15 0H15" stroke="#7a5a24" strokeWidth="5" />
            <circle r="5" fill="#3c2c12" />
          </g>
        </g>
      ))}

      <g className="cb-pen">
        <path d="M3 4L62 34" stroke="#000" strokeWidth="9" strokeLinecap="round" opacity=".28" transform="translate(4 9)" />
        <g transform="rotate(-32)">
          <path d="M0 0L11 -5V5z" fill="#e9c98f" />
          <path d="M0 0L4 -1.800V1.800z" fill="#c8102e" />
          <path d="M11 -5H66V5H11z" fill="#c8102e" />
          <path d="M11 -5H66v3H11z" fill="#ff6b73" />
          <path d="M66 -5h7V5h-7z" fill="#d9a62e" />
          <path d="M73 -4.500q8 0 8 4.500t-8 4.500z" fill="#f3b6a8" />
        </g>
      </g>
    </svg>
  );
}

/** Two rows of empty seats in front of the screen. */
const seats = [
  { y: 214, size: 34, from: 2, count: 10, fill: "#3a0d18" },
  { y: 230, size: 42, from: -12, count: 9, fill: "#240710" },
];

/** Chapter 3: a film leader counts down; one frame in it is not what it seems. */
export function ReelScene({ number }: { number: number | null }) {
  return (
    <svg viewBox="0 0 320 236">
      <defs>
        <radialGradient id="cb-screen" cx=".5" cy=".5" r=".72">
          <stop offset="0" stopColor="#f3ead2" />
          <stop offset="1" stopColor="#b9a884" />
        </radialGradient>
        <linearGradient id="cb-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6ecd0" stopOpacity=".34" />
          <stop offset="1" stopColor="#f6ecd0" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="cb-curtain">
          <stop offset="0" stopColor="#5d0c1d" />
          <stop offset=".5" stopColor="#a31c35" />
          <stop offset="1" stopColor="#5d0c1d" />
        </linearGradient>
        <clipPath id="cb-frame">
          <rect x="34" y="14" width="252" height="168" rx="4" />
        </clipPath>
      </defs>

      <path d="M0 0H320V236H0z" fill="#12060b" />
      <path className="cb-flicker" d="M34 182H286L320 236H0z" fill="url(#cb-beam)" />

      <g clipPath="url(#cb-frame)">
        <g className="cb-shake">
          <path d="M30 10H290V186H30z" fill="url(#cb-screen)" />
          <path d="M160 10V186M30 98H290" stroke="#2b221a" strokeWidth="1.500" />
          <circle className="cb-sweep" cx="160" cy="98" r="39" pathLength="1" />
          <circle cx="160" cy="98" r="78" fill="none" stroke="#2b221a" strokeWidth="2.500" />
          <circle cx="160" cy="98" r="68" fill="none" stroke="#2b221a" strokeWidth="1.500" />
          {number === null ? (
            <path d="M140 64L194 98L140 132z" fill="#1c1511" />
          ) : (
            <text x="160" y="131" textAnchor="middle" className="cb-count">{number}</text>
          )}
          <path className="cb-scratch" d="M96 10V186M231 10V186" />
          <path className="cb-scratch is-late" d="M128 10V186M262 10V186" />
          <path className="cb-dust" d="M70 44q6 -5 9 2M246 148q-4 7 4 8M208 30h2M86 150l3 3M262 70q5 2 3 7" />
        </g>
        {/* the hidden frame: she will wonder whether she saw it */}
        <g className="cb-hidden">
          <path d="M30 10H290V186H30z" fill="#0c0a0c" />
          <path d="M92 10H228V186H92z" fill="#b5a883" opacity=".5" />
          <path d="M104 186C106 148 126 136 146 131L148 118H172L174 131C194 136 214 148 216 186z" fill="#060506" />
          <ellipse cx="160" cy="98" rx="20" ry="25" fill="#060506" />
          <path d="M118 84Q160 74 202 84Q204 90 198 90Q160 82 122 90Q116 90 118 84z" fill="#060506" />
          <path d="M134 82L139 50Q160 42 181 50L186 82z" fill="#060506" />
        </g>
        <g className="cb-holes" fill="#12060b">
          {Array.from({ length: 11 }, (_, i) => (
            <path key={i} d={`M39 ${i * 18 - 4}h8v10h-8zM273 ${i * 18 - 4}h8v10h-8z`} />
          ))}
        </g>
      </g>

      <g className="cb-curtain">
        {[0, 11, 22].map((x) => <path key={x} d={`M${x} 0h12V192q-6 5 -12 0z`} fill="url(#cb-curtain)" />)}
      </g>
      <g className="cb-curtain is-right">
        {[286, 297, 308].map((x) => <path key={x} d={`M${x} 0h12V192q-6 5 -12 0z`} fill="url(#cb-curtain)" />)}
      </g>
      <path d="M0 0H320V10Q300 20 280 10T240 10T200 10T160 10T120 10T80 10T40 10T0 10z" fill="#7d1428" />

      {seats.map(({ y, size, from, count, fill }) => (
        <g key={y} fill={fill} stroke="#7d2236" strokeOpacity=".55">
          {Array.from({ length: count }, (_, i) => (
            <path key={i} d={`M${from + i * size} 240V${y - 4}q0 -12 12 -12h${size - 28}q12 0 12 12V240z`} />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** Snow outside: x, size, seconds, delay. */
const snow = [
  [62, 1.6, 6, 0], [84, 2.2, 7.5, 2.1], [104, 1.4, 5.5, 4], [127, 2, 8, 1.2], [146, 1.5, 6.5, 3.3],
  [171, 2.3, 7, 5], [192, 1.5, 6, 0.8], [214, 2, 8.5, 2.7], [236, 1.6, 5.8, 4.4], [257, 2.1, 7.2, 1.7],
];

/** Houses over the street: x, width, height, colour. */
const houses: [number, number, number, string][] = [
  [44, 46, 74, "#2c3560"], [90, 38, 88, "#353d6b"], [128, 52, 66, "#293157"],
  [180, 42, 84, "#333a68"], [222, 56, 72, "#2b345f"],
];

/** Chapter 4: one warm cup, an empty chair, and somebody behind the window. */
export function CupScene() {
  return (
    <svg viewBox="0 0 320 236">
      <defs>
        <linearGradient id="cb-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141a3c" />
          <stop offset="1" stopColor="#4a4a78" />
        </linearGradient>
        <radialGradient id="cb-street">
          <stop offset="0" stopColor="#ffd88a" stopOpacity=".85" />
          <stop offset="1" stopColor="#ffd88a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cb-table" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8683a" />
          <stop offset="1" stopColor="#5f3319" />
        </linearGradient>
        <linearGradient id="cb-cup">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset=".6" stopColor="#f0dfc4" />
          <stop offset="1" stopColor="#b99a75" />
        </linearGradient>
        <radialGradient id="cb-warm" cx=".5" cy="0" r="1">
          <stop offset="0" stopColor="#ffc873" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffc873" stopOpacity="0" />
        </radialGradient>
        <filter id="cb-soft" x="-40%" y="-20%" width="180%" height="140%">
          <feGaussianBlur stdDeviation="1.500" />
        </filter>
        <clipPath id="cb-window">
          <rect x="44" y="20" width="234" height="132" />
        </clipPath>
      </defs>

      <path d="M0 0H320V236H0z" fill="#3a2018" />
      <path d="M0 0H320V14H0z" fill="#2a1510" />

      <g clipPath="url(#cb-window)">
        <path d="M44 20H278V152H44z" fill="url(#cb-sky)" />
        {houses.map(([x, width, height, fill]) => (
          <g key={x}>
            <path d={`M${x} 140V${140 - height}L${x + width / 2} ${122 - height}L${x + width} ${140 - height}V140z`} fill={fill} />
            <path d={`M${x + 9} ${152 - height}h8v11h-8zM${x + width - 17} ${172 - height}h8v11h-8z`} fill="#ffcf7a" opacity=".8" />
          </g>
        ))}
        <path d="M44 138H278V152H44z" fill="#b9bedb" />
        <circle cx="196" cy="62" r="44" fill="url(#cb-street)" />
        <path d="M196 64V142" stroke="#11142a" strokeWidth="3" />
        <path d="M189 64H203L200 52H192z" fill="#ffe6ab" stroke="#11142a" strokeWidth="2" />

        {/* he passes by, stands under the lamp, and goes on */}
        <g className="cb-passer">
          <g className="cb-steps">
            <path d="M-25 160C-27 122 -19 106 -9 101H9C19 106 27 122 25 160z" fill="#0b0c19" />
            <path d="M-10 96Q0 105 10 96V105Q0 112 -10 105z" fill="#0b0c19" />
            <ellipse cy="86" rx="11" ry="14" fill="#0b0c19" />
            <path d="M-22 79Q0 72 22 79Q22 83 18 83Q0 78 -18 83Q-22 83 -22 79z" fill="#0b0c19" />
            <path d="M-13 78L-10 60Q0 56 10 60L13 78z" fill="#0b0c19" />
          </g>
        </g>

        {snow.map(([x, size, fall, delay]) => (
          <circle
            key={x}
            className="cb-snow"
            cx={x}
            cy="16"
            r={size}
            style={{ animationDuration: `${fall}s`, animationDelay: `${-delay}s` }}
          />
        ))}
      </g>
      <path d="M44 20H278V152H44zM161 20V152M44 60H278" fill="none" stroke="#6f4226" strokeWidth="6" />
      <path d="M34 150H288v9H34z" fill="#8a5632" />

      {/* the chair opposite is empty */}
      <path d="M216 196V116q0 -12 12 -12h34q12 0 12 12V196" fill="none" stroke="#1f0f0a" strokeWidth="8" />
      <path d="M232 110V176M245 110V176M258 110V176" stroke="#1f0f0a" strokeWidth="5" />
      <path d="M214 170H276V184H214z" fill="#1f0f0a" />

      <path d="M0 180H320V236H0z" fill="url(#cb-table)" />
      <path d="M0 180H320v3H0z" fill="#d0905a" />
      <path d="M14 200q60 -6 120 0M180 212q60 -7 130 0M20 224q70 5 150 0" fill="none" stroke="#4a2611" strokeWidth="1.500" opacity=".5" />

      <ellipse cx="114" cy="212" rx="56" ry="9" fill="#2c1408" opacity=".5" />
      <ellipse cx="110" cy="206" rx="50" ry="10" fill="#d9c3a0" />
      <ellipse cx="110" cy="204" rx="46" ry="8" fill="#fff6e6" />
      <path d="M139 172q22 -3 20 12t-27 14" fill="none" stroke="#dcc5a2" strokeWidth="7" />
      <path d="M76 164H144Q144 203 122 206H98Q76 203 76 164z" fill="url(#cb-cup)" />
      <ellipse cx="110" cy="164" rx="34" ry="8" fill="#fffaf0" />
      <ellipse cx="110" cy="165" rx="29" ry="6" fill="#4a2413" />
      <ellipse cx="103" cy="164" rx="12" ry="2.200" fill="#8a5230" />

      <g filter="url(#cb-soft)" className="cb-steam">
        <path className="cb-wisp" d="M98 158q-10 -14 0 -28t0 -30" />
        <path className="cb-wisp is-late" d="M122 158q10 -14 0 -28t2 -30" />
        <path className="cb-ask" pathLength="1" d="M110 140V122C110 106 133 106 133 86C133 70 119 62 108 63C95 64 87 73 87 84" />
        <circle className="cb-dot" cx="110" cy="152" r="4" />
      </g>

      <g className="cb-pendant">
        <path d="M110 -40V10" stroke="#120906" strokeWidth="2" />
        <path d="M30 190L92 24H128L190 190z" fill="url(#cb-warm)" />
        <path d="M88 26Q90 6 110 6T132 26z" fill="#b5482c" />
        <ellipse cx="110" cy="26" rx="22" ry="3.500" fill="#ffe2a4" />
      </g>
    </svg>
  );
}

/** Bricks of the wall: row by row, every second one shifted. */
const bricks = Array.from({ length: 10 }, (_, row) => Array.from({ length: 7 }, (_, i) => [i * 52 - (row % 2) * 26, row * 21] as const)).flat();

/** Chapter 5: night, an old wall, and somebody throws paint on it. A hat shows in the blot. */
export function PaintScene() {
  return (
    <svg viewBox="0 0 320 236">
      <defs>
        <radialGradient id="cb-lantern" cx=".5" cy=".3" r=".75">
          <stop offset="0" stopColor="#ffd58a" stopOpacity=".4" />
          <stop offset="1" stopColor="#07060a" stopOpacity=".8" />
        </radialGradient>
      </defs>
      <path d="M0 0H320V236H0z" fill="#3a1d18" />
      {bricks.map(([x, y], i) => <rect key={i} x={x + 1} y={y + 1} width="50" height="19" rx="2" fill={["#7a3b2c", "#6b3226", "#84442f"][i % 3]} />)}
      <path d="M0 0H320V236H0z" fill="url(#cb-lantern)" />
      <path d="M0 208H320V236H0z" fill="#1b1a22" />
      <path d="M0 208Q40 202 80 208T160 207T240 209T320 206V214H0z" fill="#dfe8f6" />

      <g className="cb-blot">
        <path d="M160 46C188 38 196 66 224 62C250 62 238 92 252 108C270 130 236 138 232 158C228 182 200 160 180 178C158 196 146 164 120 172C92 178 100 148 82 136C60 118 92 104 86 84C82 58 114 74 126 58C136 44 146 50 160 46Z" fill="#e9a62c" />
        {[[66, 70, 7], [262, 74, 5], [250, 176, 8], [82, 180, 5], [274, 122, 4], [150, 28, 6]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#e9a62c" />)}
      </g>
      {[[118, 168, 26], [182, 172, 34], [232, 146, 20]].map(([x, y, long], i) => (
        <path key={x} className="cb-drip" style={{ animationDelay: `${i * 0.25}s` }} d={`M${x} ${y}v${long}`} pathLength="1" />
      ))}
      <path className="cb-hat" pathLength="1" d="M104 132Q160 118 218 130Q190 138 160 137Q128 138 104 132M126 129Q122 82 142 76Q152 84 161 83Q172 80 182 76Q200 84 196 128M126 115Q160 124 196 114" />
      {[36, 78, 140, 196, 250, 292].map((x, i) => <circle key={x} className="cb-snow" cx={x} cy="-4" r={1.4 + (i % 3) * 0.4} style={{ animationDelay: `${-i * 1.3}s` }} />)}
    </svg>
  );
}

