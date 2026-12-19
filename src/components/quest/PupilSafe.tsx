/** Steel of the three safes, from the biggest to the one in the middle. */
const STEEL = [
  { light: "#7f93b3", mid: "#50627f", dark: "#2b3850", trim: "#c9d6ea" },
  { light: "#6f9a8d", mid: "#426a60", dark: "#21403a", trim: "#c5e6da" },
  { light: "#b99a63", mid: "#86693a", dark: "#4b381c", trim: "#f7e2b0" },
];

export type Corner = "tl" | "tr" | "br" | "bl";
const AT: [Corner, number, number][] = [
  ["tl", 38, 38],
  ["tr", 262, 38],
  ["br", 262, 262],
  ["bl", 38, 262],
];

type DoorProps = {
  index: number;
  kind: "taps" | "hold" | "corners";
  /** The corner lamps she has lit. */
  lit?: Corner[];
};

/** The door of a safe, 300 × 300. Something on it always tells where the secret is. */
export function SafeDoor({ index, kind, lit = [] }: DoorProps) {
  const c = STEEL[index % STEEL.length];
  const id = `safe-${index}`;
  return (
    <svg viewBox="0 0 300 300" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c.light} />
          <stop offset="0.5" stopColor={c.mid} />
          <stop offset="1" stopColor={c.dark} />
        </linearGradient>
        <radialGradient id={`${id}-hub`} cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#f3f6fb" />
          <stop offset="0.55" stopColor="#a5afc0" />
          <stop offset="1" stopColor="#5b667a" />
        </radialGradient>
      </defs>
      <rect width="300" height="300" rx="22" fill={c.dark} />
      <rect x="4" y="4" width="292" height="292" rx="19" fill={`url(#${id}-steel)`} />
      <path d="M22 6H278Q294 6 294 22" stroke="#fff" strokeWidth="3" opacity="0.35" fill="none" strokeLinecap="round" />
      <rect x="66" y="22" width="172" height="204" rx="16" fill="#000" opacity="0.14" />
      <rect x="64" y="20" width="172" height="204" rx="16" fill="none" stroke={c.trim} strokeWidth="2" opacity="0.45" />

      {AT.map(([corner, x, y], i) => {
        if (kind === "corners") {
          const on = lit.includes(corner);
          return (
            <g key={corner}>
              <circle cx={x} cy={y} r="15" fill="#1a1510" opacity="0.65" />
              <circle cx={x} cy={y} r="11" fill={on ? "#8ff0b4" : "#6a5a3c"} className={on ? "pl-lamp is-on" : "pl-lamp"} />
              <circle cx={x - 3} cy={y - 3} r="3" fill="#fff" opacity={on ? 0.9 : 0.35} />
            </g>
          );
        }
        // the screw that is missing
        if (kind === "hold" && corner === "tr") {
          return (
            <g key={corner}>
              <circle cx={x} cy={y} r="12" fill="#12231f" />
              <circle cx={x} cy={y + 1.5} r="8.5" fill="#000" />
              <path d={`M${x - 10} ${y + 7}a12 12 0 0 0 20 0`} stroke={c.trim} strokeWidth="2" opacity="0.6" fill="none" />
            </g>
          );
        }
        return (
          <g key={corner}>
            <circle cx={x} cy={y + 2.5} r="12" fill="#000" opacity="0.3" />
            <circle cx={x} cy={y} r="11" fill="#c3cad6" />
            <circle cx={x} cy={y} r="8.5" fill="#98a2b3" />
            <path d={`M${x - 6} ${y}h12`} stroke="#3d4555" strokeWidth="3" transform={`rotate(${i * 37 + 20} ${x} ${y})`} />
          </g>
        );
      })}

      <circle cx="150" cy="38" r="5" className="pl-led" />
      {kind === "corners" ? (
        <path
          d="M98 70a76 76 0 0 1 104 0m0 0l0 -15m0 15l-15 1"
          stroke={c.trim}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity="0.8"
        />
      ) : null}

      <circle cx="150" cy="139" r="64" fill="#000" opacity="0.22" />
      <g className="pl-wheel">
        <circle cx="150" cy="134" r="54" fill="none" stroke="#454f61" strokeWidth="14" />
        <circle cx="150" cy="134" r="54" fill="none" stroke="#b4bece" strokeWidth="9" />
        <circle cx="150" cy="134" r="57" fill="none" stroke="#eef2f8" strokeWidth="2" opacity="0.6" />
        {[0, 72, 144, 216, 288].map((a) => (
          <g key={a} transform={`rotate(${a} 150 134)`}>
            <path d="M150 134V82" stroke="#5c677b" strokeWidth="11" />
            <path d="M149 134V82" stroke="#c6cfdd" strokeWidth="6" />
            <circle cx="150" cy="74" r="8.5" fill={`url(#${id}-hub)`} />
          </g>
        ))}
        <circle cx="150" cy="134" r="20" fill={`url(#${id}-hub)`} />
        <circle cx="150" cy="134" r="8" fill="#6b768a" />
      </g>

      {/* the plate with the version: on the first safe it is polished by many fingers */}
      <rect x="84" y="241" width="132" height="36" rx="6" fill="#000" opacity="0.28" />
      <rect x="84" y="238" width="132" height="36" rx="6" fill={kind === "taps" ? "#e3c98b" : "#94a0b3"} />
      <rect x="87" y="241" width="126" height="30" rx="4" fill="none" stroke="#000" strokeWidth="1" opacity="0.25" />
      {kind === "taps" ? <ellipse cx="150" cy="255" rx="42" ry="12" fill="#fff6da" opacity="0.65" /> : null}
    </svg>
  );
}

/** In the last safe: the door that is not there, without a handle. */
export function NoHandleDoor() {
  return (
    <svg viewBox="0 0 300 300" aria-hidden="true">
      <defs>
        <linearGradient id="nh-light" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffbe6" />
          <stop offset="1" stopColor="#ffcf6b" />
        </linearGradient>
        <radialGradient id="nh-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffdf8c" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffdf8c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="150" cy="150" r="150" fill="url(#nh-glow)" className="pl-glow" />
      <path d="M80 264L36 300H264L220 264Z" fill="#ffdf8c" opacity="0.55" />
      <path d="M80 264V108a70 70 0 0 1 140 0V264Z" fill="url(#nh-light)" />
      <path d="M94 264V110a56 56 0 0 1 112 0V264Z" fill="#a9552f" />
      <path d="M108 250V186H144V250ZM156 250V186H192V250ZM108 172V112a42 42 0 0 1 36 -42V172ZM156 172V70a42 42 0 0 1 36 42V172Z" fill="#8a4224" />
      <path d="M108 250V186H144M156 250V186H192M108 172V112a42 42 0 0 1 36 -42M156 172V70" stroke="#6b3119" strokeWidth="3" fill="none" />
    </svg>
  );
}
