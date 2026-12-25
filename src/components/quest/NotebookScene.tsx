/**
 * The picture glued on the first page of the notebook: a small living scene of the chapter.
 * Index: 0 the envelope, 1 the Market, 2 the newspaper, 3 the cinema, 4 the café.
 * Nothing in them hints at who the culprit is.
 */

const flakes = Array.from({ length: 22 }, (_, i) => ({
  x: (i * 53) % 340,
  r: 1 + (i % 3) * 0.6,
  delay: -((i * 7) % 11) * 0.6,
  time: 5 + (i % 4),
}));

const Snow = () => (
  <g fill="#fff">
    {flakes.map(({ x, r, delay, time }, i) => (
      <circle key={i} className="ns-flake" cx={x} cy="-6" r={r} style={{ animationDelay: `${delay}s`, animationDuration: `${time}s` }} />
    ))}
  </g>
);

const Steam = ({ x, y }: { x: number; y: number }) => (
  <g className="ns-steam" fill="none" stroke="#fff6e0" strokeWidth="2.5" strokeLinecap="round">
    <path d={`M${x} ${y}c-6-8 6-10 0-20`} />
    <path d={`M${x + 9} ${y}c6-8-6-12 0-22`} />
  </g>
);

/** A table under a lamp: the floor of the indoor scenes. */
const Desk = () => (
  <>
    <rect width="340" height="150" fill="#2b1d33" />
    <path className="ns-lamp" d="M232 0L330 150H70L206 0Z" fill="#ffd98a" opacity="0.18" />
    <path d="M200 0h38l-6 18h-26z" fill="#e0a640" />
    <rect y="104" width="340" height="46" fill="#7a4a2c" />
    <path d="M0 104h340M0 122h340M90 104v18M250 122v28" stroke="#5d3520" strokeWidth="2" />
  </>
);

function Envelope() {
  return (
    <>
      <Desk />
      <ellipse cx="160" cy="131" rx="78" ry="9" fill="#000" opacity="0.35" />
      <g transform="rotate(-5 160 96)">
        <rect x="90" y="62" width="140" height="68" rx="4" fill="#f6ead0" />
        <path d="M90 64l70 44 70-44" fill="none" stroke="#c7ac7c" strokeWidth="2.5" />
        <circle cx="160" cy="108" r="14" fill="#b3262c" />
        <circle cx="160" cy="108" r="8" fill="none" stroke="#f08a80" strokeWidth="2" />
      </g>
      <g className="ns-glass">
        <circle cx="250" cy="84" r="19" fill="#bfe3ff" opacity="0.35" stroke="#e8c070" strokeWidth="5" />
        <path d="M263 98l20 24" stroke="#4a2a18" strokeWidth="9" strokeLinecap="round" />
      </g>
    </>
  );
}

function Market() {
  const window = (x: number, y: number, i: number) => (
    <rect key={`${x}-${y}`} className="ns-window" x={x} y={y} width="8" height="11" rx="2" fill="#ffd98a" style={{ animationDelay: `${-i * 0.7}s` }} />
  );
  return (
    <>
      <rect width="340" height="150" fill="#22305a" />
      <circle cx="288" cy="28" r="15" fill="#fff3c4" />
      <circle cx="281" cy="23" r="13" fill="#22305a" />
      {/* houses of the square */}
      <path d="M4 122V66l26-22 26 22v56z" fill="#c4614a" />
      <path d="M58 122V74h10V62h10V50h14v12h10v12h10v48z" fill="#d99a4e" />
      <path d="M232 122V70l24-24 24 24v52z" fill="#5f8f7a" />
      <path d="M282 122V80c0-30 52-30 52 0v42z" fill="#a85878" />
      {/* the town hall */}
      <path d="M132 122V68h76v54z" fill="#b9593f" />
      <path d="M132 68l38-30 38 30z" fill="#7c3f4e" />
      <path d="M158 62V24h24v38z" fill="#d67a52" />
      <path d="M155 24l15-20 15 20z" fill="#5f8f7a" />
      <circle cx="170" cy="40" r="9" fill="#fff6e0" />
      <path d="M170 40v-6" stroke="#2b2620" strokeWidth="2" strokeLinecap="round" />
      <path className="ns-hand" d="M170 40h6" stroke="#b3262c" strokeWidth="1.6" strokeLinecap="round" />
      {[[16, 76], [36, 76], [16, 98], [36, 98], [74, 82], [92, 82], [242, 80], [262, 80], [242, 102], [294, 86], [314, 86], [144, 80], [164, 80], [188, 80], [144, 102], [188, 102]].map(([x, y], i) => window(x, y, i))}
      <path d="M163 122v-14c0-9 14-9 14 0v14z" fill="#4a2618" />
      <rect y="122" width="340" height="28" fill="#e8ecf7" />
      <ellipse cx="112" cy="138" rx="17" ry="3.5" fill="#22305a" opacity="0.3" />
      <g className="ns-gnome">
        <path d="M100 138c0-20 24-20 24 0z" fill="#3f6fb5" />
        <circle cx="112" cy="118" r="8" fill="#f2c49a" />
        <path d="M104 121q8 20 16 0q-8 6-16 0z" fill="#fff" />
        <path d="M103 115q4-18 17-22q-3 12 1 22z" fill="#d3303a" />
        <circle cx="112" cy="119" r="2.4" fill="#e08a70" />
      </g>
      <Snow />
    </>
  );
}

function Newspaper() {
  return (
    <>
      <Desk />
      <ellipse cx="148" cy="135" rx="90" ry="8" fill="#000" opacity="0.35" />
      <g transform="rotate(-4 148 92)">
        <rect x="70" y="42" width="156" height="92" rx="3" fill="#f6ead0" />
        <text x="148" y="60" textAnchor="middle" fill="#2b2620" style={{ font: "400 15px 'Yeseva One', serif" }}>НАШ ГОД</text>
        <path d="M80 66h136" stroke="#2b2620" strokeWidth="2" />
        <rect x="80" y="74" width="54" height="40" fill="#8a9bc4" />
        <path d="M80 114l18-22 12 13 9-9 15 18z" fill="#4a5a7d" />
        <path d="M142 76h72M142 86h72M142 96h64M142 106h72M80 122h134" stroke="#9a8a6c" strokeWidth="3" />
        <path className="ns-ink" pathLength="1" d="M144 89q18 7 34 0t30 3M150 118q-10 9 8 10t44-7" fill="none" stroke="#d3303a" strokeWidth="2.6" strokeLinecap="round" />
      </g>
      <g className="ns-pen">
        <path d="M214 112l40-48" stroke="#c8242b" strokeWidth="9" strokeLinecap="round" />
        <path d="M214 112l-6 9" stroke="#2b2620" strokeWidth="3" strokeLinecap="round" />
      </g>
      <ellipse cx="290" cy="131" rx="28" ry="6" fill="#000" opacity="0.35" />
      <path d="M268 94h42v28c0 14-42 14-42 0z" fill="#5f8f7a" />
      <path d="M310 100c16 0 14 20-2 18" fill="none" stroke="#5f8f7a" strokeWidth="6" />
      <Steam x={284} y={86} />
    </>
  );
}

function Cinema() {
  const seat = (x: number, y: number) => <path key={`${x}-${y}`} d={`M${x} ${y + 30}v-18c0-14 34-14 34 0v18z`} fill="#8c2f3c" stroke="#5c1a26" strokeWidth="2" />;
  return (
    <>
      <rect width="340" height="150" fill="#171026" />
      <path className="ns-beam" d="M170 150L58 14h224z" fill="#bcd8ff" opacity="0.16" />
      <rect x="58" y="12" width="224" height="68" rx="4" fill="#e8f0ff" className="ns-screen" />
      <path d="M58 80l46-34 36 26 40-40 58 48z" fill="#8fa6d6" opacity="0.7" />
      <circle cx="232" cy="34" r="10" fill="#ffd98a" />
      <path d="M30 0q24 46 0 96H0V0zM310 0q-24 46 0 96h30V0z" fill="#a3303c" />
      {[30, 72, 114, 192, 234, 276].map((x) => seat(x, 86))}
      {/* two of us in the middle of the row */}
      {[10, 52, 94, 220, 262, 304].map((x) => seat(x, 122))}
      <g className="ns-head" fill="#0c0816" stroke="#9fc0ff" strokeWidth="2">
        <path d="M122 152c0-52 56-52 56 0z" />
        <circle cx="150" cy="97" r="17" />
      </g>
      <g className="ns-head is-second" fill="#0c0816" stroke="#9fc0ff" strokeWidth="2">
        <path d="M164 152c0-48 52-48 52 0z" />
        <circle cx="190" cy="104" r="15" />
      </g>
      <path d="M177 126h26l-4 24h-18z" fill="#e5484d" />
      <g fill="#ffe9a8">
        {[180, 186, 192, 198, 183, 195].map((x, i) => (
          <circle key={x} cx={x} cy={i < 4 ? 125 : 121} r="4.5" />
        ))}
      </g>
    </>
  );
}

function Cafe() {
  return (
    <>
      <rect width="340" height="150" fill="#5a3326" />
      <rect x="64" y="8" width="212" height="98" rx="6" fill="#22305a" />
      <g transform="translate(64 8) scale(0.62 0.66)">
        <Snow />
      </g>
      <path d="M170 8v98M64 56h212" stroke="#c98a4a" strokeWidth="6" />
      <rect x="64" y="8" width="212" height="98" rx="6" fill="none" stroke="#c98a4a" strokeWidth="8" />
      <path d="M22 150V62h34v46h-26v42z" fill="#2f1a14" />
      <path d="M318 150V62h-34v46h26v42z" fill="#2f1a14" />
      <ellipse cx="170" cy="146" rx="86" ry="6" fill="#000" opacity="0.35" />
      <path d="M160 116h20v30h-20z" fill="#3b2018" />
      <ellipse cx="170" cy="116" rx="100" ry="12" fill="#c98a4a" />
      {[128, 196].map((x) => (
        <g key={x}>
          <ellipse cx={x + 12} cy="116" rx="20" ry="4" fill="#fff6e0" />
          <path d={`M${x} 96h24v10c0 12-24 12-24 0z`} fill="#fff6e0" />
          <ellipse cx={x + 12} cy="96" rx="12" ry="3" fill="#6b3a22" />
          <Steam x={x + 8} y={88} />
        </g>
      ))}
    </>
  );
}

const scenes = [Envelope, Market, Newspaper, Cinema, Cafe];

export function NotebookScene({ chapter }: { chapter: number }) {
  const Scene = scenes[chapter] ?? Envelope;
  return (
    <svg className="nb-scene" viewBox="0 0 340 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <Scene />
    </svg>
  );
}
