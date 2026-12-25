import { useId, type ReactNode } from "react";

/** Hand-drawn scenes of «Бюро Скуки»: the Market, an office of a department and the cabinet of its head. */

const INK = "#2c2f34";
const PAPER = "#f7f6f1";
const GLOW = "#ffd27a";
const ORANGE = "#f0a93a";

const range = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i);

/* ───────── Параграф ───────── */

type Face = "strain" | "smile" | "dull";

/** The head in its bowler; 0,0 is the middle of the face. */
function ParagraphHead({ face }: { face: Face }) {
  const warm = face === "smile";
  return (
    <g>
      <ellipse cx="-11" cy="1" rx="2.4" ry="3.4" fill="#d9b091" />
      <ellipse cx="11" cy="1" rx="2.4" ry="3.4" fill="#d9b091" />
      <path d="M-11-5C-11 7-7 13 0 13S11 7 11-5z" fill="#ecc9ab" />
      {warm && (
        <g fill="#e08f73" opacity=".6">
          <circle cx="-7" cy="5" r="2.4" />
          <circle cx="7" cy="5" r="2.4" />
        </g>
      )}
      <g fill="none" stroke={INK} strokeLinecap="round" strokeWidth="1.5">
        {face === "smile" && <path d="M-6.5 1q2-2.4 4 0M2.5 1q2-2.4 4 0" />}
        {face === "dull" && <path d="M-7 0h4.4M2.6 0H7" />}
      </g>
      {face !== "smile" && (
        <g fill={INK}>
          <circle cx={face === "strain" ? -3 : -4.6} cy={face === "strain" ? 0 : 1} r="1.5" />
          <circle cx={face === "strain" ? 6 : 4.8} cy={face === "strain" ? 0 : 1} r="1.5" />
        </g>
      )}
      <path d="M0 1q3.4 4 .2 5" fill="none" stroke="#c99a78" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M0 7C-2 5.6-6 6-7 9.4c3 .6 5.4 .4 7-.8 1.6 1.2 4 1.4 7 .8C6 6 2 5.6 0 7z" fill="#5b4a40" />
      {warm && <path d="M-2.6 10.4q2.6 1.8 5.2 0" fill="none" stroke="#a0523f" strokeWidth="1.3" strokeLinecap="round" />}
      {/* the bowler */}
      <path d="M-11.5-6C-13-24 13-24 11.5-6z" fill="#3d4148" />
      <path d="M-8-9C-8-16-5-18-2-18.5" fill="none" stroke="#6d7178" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M-11.8-9.5q11.8 3 23.6 0l-.2 4q-11.6 2.5-23.2 0z" fill="#23262b" />
      <path d="M-17.5-7.5Q-15-3.5 0-3.5T17.5-7.5Q17-4 13-2.3Q0 .6-13-2.3Q-17-4-17.5-7.5z" fill="#3d4148" />
    </g>
  );
}

/* ───────── The Market ───────── */

type Gable = "step" | "curve" | "peak" | "scroll";
const houses: { x: number; w: number; top: number; gable: Gable; grey: string; warm: string }[] = [
  { x: 86, w: 44, top: 58, gable: "step", grey: "#8b9098", warm: "#e2b25a" },
  { x: 130, w: 38, top: 50, gable: "curve", grey: "#9a9fa6", warm: "#c9675a" },
  { x: 168, w: 46, top: 62, gable: "scroll", grey: "#858a92", warm: "#7f9f8c" },
  { x: 214, w: 38, top: 46, gable: "peak", grey: "#959aa2", warm: "#e58f4f" },
  { x: 252, w: 48, top: 60, gable: "curve", grey: "#888d95", warm: "#e8cb8c" },
  { x: 300, w: 60, top: 52, gable: "step", grey: "#9297a0", warm: "#a8667a" },
];

/** The outline of a gable on top of a wall w wide, from its left corner. */
function gablePath(kind: Gable, w: number): string {
  const c = w / 2;
  if (kind === "step") {
    const s = w / 7;
    return `M0 0V-7H${s}V-15H${2 * s}V-23H${3 * s}V-30H${4 * s}V-23H${5 * s}V-15H${6 * s}V-7H${w}V0z`;
  }
  if (kind === "curve") return `M0 0C2-10 ${c - 14}-6 ${c - 11}-18C${c - 10}-31 ${c + 10}-31 ${c + 11}-18C${c + 14}-6 ${w - 2}-10 ${w} 0z`;
  if (kind === "scroll") return `M0 0V-5Q7-4 8-12H12Q13-21 ${c - 8}-22L${c}-31L${c + 8}-22Q${w - 13}-21 ${w - 12}-12H${w - 8}Q${w - 7}-4 ${w}-5V0z`;
  return `M0 0L${c}-34L${w} 0z`;
}

function House({ x, w, top, gable, fill, free, n }: { x: number; w: number; top: number; gable: Gable; fill: string; free: boolean; n: number }) {
  const cols = w > 50 ? 4 : 3;
  const gap = w / cols;
  const dark = free ? "#6b4a45" : "#5f646d";
  return (
    <g transform={`translate(${x} ${top})`}>
      <path d={gablePath(gable, w)} fill={free ? "#fffaf0" : "#eceef0"} transform="translate(0 -3)" />
      <path d={gablePath(gable, w)} fill={fill} />
      <path d={`M0 0H${w}V${150 - top}H0z`} fill={fill} />
      <path d={`M${w - 5} 0h5V${150 - top}h-5z`} opacity=".1" />
      <path d={`M0-1.5H${w}V1.5H0z`} fill={free ? "#fff3dc" : "#c9ccd1"} />
      <circle cx={w / 2} cy="-13" r="3.6" fill={free ? GLOW : dark} />
      {range(3).map((row) =>
        range(cols).map((col) => {
          const lit = free && (row * 2 + col + n) % 3 !== 0;
          const y = 8 + row * 20;
          if (y + 14 > 124 - top) return null;
          return (
            <g key={`${row}${col}`} transform={`translate(${gap * (col + 0.5) - 3.6} ${y})`}>
              <path d="M-1.2-1.2h9.6v14.4h-9.6z" fill={free ? "#fff3dc" : "#b4b8be"} />
              <path d="M0 0h7.2v12H0z" fill={lit ? GLOW : dark} />
              <path d="M3.6 0v12M0 5h7.2" stroke={free ? "#fff3dc" : "#b4b8be"} strokeWidth=".9" />
            </g>
          );
        }),
      )}
      {/* the ground floor: a shop and a door */}
      <path d={`M0 ${124 - top}H${w}v3H0z`} fill={free ? "#fff3dc" : "#c9ccd1"} />
      <path d={`M5 ${150 - top}v-15q0-5 5-5h${w - 32}q5 0 5 5v15z`} fill={free ? "#ffc65c" : "#565b64"} />
      <path d={`M${5 + (w - 22) / 2} ${130 - top}v20`} stroke={fill} strokeWidth="1.6" />
      <path d={`M${w - 13} ${150 - top}v-15q0-4.5 4.5-4.5t4.5 4.5v15z`} fill={free ? "#7e3522" : "#4b4f56"} />
    </g>
  );
}

/** The old Town Hall: the great gable with pinnacles and the clock. */
function TownHall({ free }: { free: boolean }) {
  const wall = free ? "#c4724f" : "#7d828b";
  const trim = free ? "#f4d9ae" : "#aeb3ba";
  return (
    <g>
      <path d="M-8 150V70L38 10l46 60v80z" fill={wall} />
      <path d="M-8 70L38 10l46 60" fill="none" stroke={free ? "#fffaf0" : "#eceef0"} strokeWidth="3.5" />
      <g fill={trim}>
        <path d="M36 13l2-10 2 10v5h-4zM20 34l2-16 2 16v5h-4zM52 34l2-16 2 16v5h-4zM4 55l2-16 2 16v5H4zM68 55l2-16 2 16v5h-4z" />
        <path d="M-8 74h92v3H-8z" />
      </g>
      <path d="M28 70V46M48 70V46M16 70V54M60 70V54" stroke={trim} strokeWidth="1.8" />
      <circle cx="38" cy="54" r="10" fill={trim} />
      <circle cx="38" cy="54" r="7.6" fill={free ? "#fff3d2" : "#d4d7db"} />
      <path d="M38 54v-5.5M38 54l3.6 2" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      {[4, 30, 56].map((x) => (
        <g key={x}>
          <path d={`M${x - 1.5} 112V94q0-9 9.5-12 9.5 3 9.5 12v18z`} fill={trim} />
          <path d={`M${x + 1} 110V95q0-7 7-9.5 7 2.5 7 9.5v15z`} fill={free ? GLOW : "#565b64"} />
          <path d={`M${x + 8} 86v24M${x + 1} 98h14`} stroke={trim} strokeWidth="1.3" />
        </g>
      ))}
      <path d="M22 150v-18q0-12 16-14 16 2 16 14v18z" fill={trim} />
      <path d="M26 150v-17q0-9 12-11 12 2 12 11v17z" fill={free ? "#7e3522" : "#4b4f56"} />
      <path d="M38 122v28" stroke={trim} />
    </g>
  );
}

/** Two sagging strings from the lamp to the houses. */
const garland: [number, number][] = [
  ...range(9).map((i): [number, number] => [86 + i * 16.6, 44 + 30 * Math.sin((Math.PI * (i + 0.4)) / 9) - i * 0.6]),
  ...range(8).map((i): [number, number] => [252 + i * 15, 40 + 26 * Math.sin((Math.PI * (i + 0.8)) / 9)]),
];
const bulbs = ["#ffd27a", "#f0a93a", "#e4574f", "#6fb3a2"];

/** «На Рынке запрещено радоваться стоя»: before the ban is lifted and after. */
export function MarketScene({ free }: { free: boolean }) {
  const id = useId();
  return (
    <svg className="bu-art" viewBox="0 0 360 200" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}l`}>
          <stop offset="0" stopColor="#fff0bd" stopOpacity=".95" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="360" height="200" fill={free ? "#f8dfb1" : "#b9bdc4"} />
      <path d={free ? "M0 0h360v22q-90 18-180 4T0 30z" : "M0 0h360v26q-80 16-170 2T0 34z"} fill={free ? "#f3c587" : "#adb1b9"} />
      <TownHall free={free} />
      {houses.map((house, n) => (
        <House key={house.x} {...house} n={n} free={free} fill={free ? house.warm : house.grey} />
      ))}
      {/* the square, the kerb and the road */}
      <path d="M0 150h360v18H0z" fill={free ? "#fbeedb" : "#dfe1e4"} />
      <path d="M0 150h360v3H0z" opacity=".12" />
      <path d="M0 166h360v8H0z" fill={free ? "#c9a889" : "#8d929a"} />
      <path d="M30 166v8M82 166v8M134 166v8M186 166v8M238 166v8M290 166v8M342 166v8" stroke={free ? "#a58467" : "#6d7178"} />
      <path d="M0 174h360v26H0z" fill={free ? "#efd9bd" : "#cbced3"} />
      <path d="M0 174h360v3H0z" opacity=".14" />
      <path d="M14 188h40M96 194h58M262 189h52M318 196h30" stroke={free ? "#fbeedb" : "#dfe1e4"} strokeWidth="3" strokeLinecap="round" />

      {/* the lamp */}
      {free && <circle cx="236" cy="34" r="46" fill={`url(#${id}l)`} />}
      <ellipse cx="238" cy="165" rx="17" ry="3" opacity=".2" />
      <path d="M226 165q0-5 5-6l2-12h6l2 12q5 1 5 6z" fill="#4b4f56" />
      <path d="M236 150V46" stroke="#4b4f56" strokeWidth="5" />
      <path d="M229 60h14M230 146h12" stroke="#4b4f56" strokeWidth="4" strokeLinecap="round" />
      <path d="M229 46h14l5-22h-24z" fill={free ? "#ffe39a" : "#d9dadb"} stroke="#4b4f56" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M236 24v22" stroke="#4b4f56" strokeWidth="1.5" />
      <path d="M221 24q5-9 15-11 10 2 15 11z" fill="#4b4f56" />
      <path d="M223 20q5-7 13-8.5 8 1.5 13 8.5-13-4-26 0z" fill={free ? "#fffaf0" : "#eceef0"} />
      {/* the garland */}
      <g fill="none" stroke={free ? "#6b4a45" : "#4b4f56"} strokeWidth="1.3">
        <path d={`M66 47L${garland.slice(0, 9).map((p) => p.join(" ")).join("L")}L236 28`} />
        <path d={`M236 28L${garland.slice(9).map((p) => p.join(" ")).join("L")}L362 42`} />
      </g>
      {garland.map(([x, y], i) => (
        <g key={i}>
          {free && <circle cx={x} cy={y + 4} r="8" fill={bulbs[i % 4]} opacity=".3" />}
          <path d={`M${x - 1.3} ${y - 1}h2.6v3h-2.6z`} fill="#4b4f56" />
          <circle cx={x} cy={y + 4.5} r="3" fill={free ? bulbs[i % 4] : "#7b8088"} stroke={free ? "none" : "#5d626b"} strokeWidth=".8" />
        </g>
      ))}

      {free ? <MarketSitting /> : <MarketHanging />}
      {!free && (
        <g fill="#fff" opacity=".85">
          {[[22, 24], [70, 118], [112, 28], [152, 104], [176, 20], [206, 66], [268, 104], [290, 24], [326, 112], [346, 70], [118, 180], [330, 182], [30, 176]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="1.7" />
          ))}
        </g>
      )}
    </svg>
  );
}

/** On tiptoe, a paper to the lamp post. */
function MarketHanging() {
  return (
    <g>
      <path d="M221 68l31-2 1 32-31 2z" fill={PAPER} stroke="#8b8f96" />
      <path d="M226 75l12-1" stroke="#b3202c" strokeWidth="2.6" />
      <path d="M226 81l21-1.3M226 86l21-1.3M226 91l13-.8" stroke="#8b8f96" strokeWidth="1.6" />
      <ellipse cx="186" cy="165" rx="24" ry="3.2" opacity=".22" />
      {/* the case waits on the snow */}
      <path d="M150 144v-4q0-2 2-2h8q2 0 2 2v4" fill="none" stroke={INK} strokeWidth="2" />
      <path d="M143 144h26v20h-26z" fill="#5a4a40" />
      <path d="M143 144h26v7h-26z" fill="#46392f" />
      <path d="M154 149h4v4h-4z" fill="#c9ccd1" />
      <g transform="translate(186 165)">
        {/* the far arm */}
        <path d="M8-58Q20-66 36-93" fill="none" stroke="#50555e" strokeWidth="8" strokeLinecap="round" />
        <circle cx="38" cy="-95" r="4.2" fill="#d9b091" />
        {/* legs, up on the toes */}
        <path d="M-9-34h9L-1-7h-7zM2-34h9l0 27H4z" fill="#3f444c" />
        <path d="M-9-10l8 1q2 5 7 6.5 1 2.5-1 2.5H-1Q-7-3-9-10zM3-10l8 1q2 5 7 6.5 1 2.5-1 2.5h-6Q5-3 3-10z" fill="#23262b" />
        {/* the coat, pulled up after the arms */}
        <path d="M-9-62Q-15-58-16-46L-18-26Q-2-21 16-26L16-50Q15-60 9-63z" fill="#6d7178" />
        <path d="M-16-46L-18-26Q-13-24.5-8-24L-8-52z" fill="#5d626b" />
        <path d="M5-60l1 37" stroke="#50555e" strokeWidth="1.3" />
        <g fill="#c9ccd1">
          <circle cx="9" cy="-50" r="1.5" />
          <circle cx="9.5" cy="-41" r="1.5" />
          <circle cx="10" cy="-32" r="1.5" />
        </g>
        <path d="M-7-64h15l1 5q-8 3-17 0z" fill="#eceae4" />
        <g transform="translate(3 -75) rotate(-13)">
          <ParagraphHead face="strain" />
        </g>
        {/* the near arm goes past the shoulder */}
        <path d="M-6-55Q10-50 20-56T35-70" fill="none" stroke="#7b8088" strokeWidth="8.5" strokeLinecap="round" />
        <circle cx="37.5" cy="-72" r="4.4" fill="#ecc9ab" />
      </g>
    </g>
  );
}

/** Legs of somebody on the low kerb: the knees are high, the feet are on the road. */
const Knees = ({ color, shade, shoes }: { color: string; shade: string; shoes: string }) => (
  <g>
    <path d="M-14-9q0-7 6.5-7T-1.5-9L-5 19h-8z" fill={color} />
    <path d="M14-9q0-7-6.5-7T1.5-9L5 19h8z" fill={color} />
    <path d="M-1.5-9L-5 19h-3l2-26zM1.5-9L5 19h3L6-7z" fill={shade} />
    <path d="M-13 17h8.5v5H-18q0-4 5-5zM13 17H4.5v5H18q0-4-5-5z" fill={shoes} />
  </g>
);

/** Joy sitting down is not forbidden. */
function MarketSitting() {
  return (
    <g>
      {[118, 196, 286].map((x) => (
        <g key={x} opacity=".17">
          <ellipse cx={x} cy="190" rx="27" ry="3.6" />
          <path d={`M${x - 24} 168h48l3 6h-54z`} />
        </g>
      ))}
      {/* a woman with a mug */}
      <g transform="translate(118 168)">
        <path d="M-22 1C-22-6-16-8-15-14-15-26-11-34-5-36H5C11-34 15-26 15-14 16-8 22-6 22 1z" fill="#4f7f78" />
        <circle cx="0" cy="-46" r="9.5" fill="#ecc9ab" />
        <path d="M-10-44C-13-60 13-60 10-44 8-50 4-53-2-52-6-51-9-48-10-44zM-10-46q-3 8 0 13l4-3zM10-46q3 8 0 13l-4-3z" fill="#7a4a2c" />
        <path d="M-9-37q9 5 18 0l1 5q-10 5-20 0z" fill="#e4574f" />
        <path d="M-5-46q1.5-1.8 3 0M2-46q1.5-1.8 3 0M-3-41.5q3 2.6 6 0" fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round" />
        <Knees color="#3c5563" shade="#314753" shoes="#5a3a2c" />
        <path d="M-12-28q-7 10 6 14M12-28q7 10-6 14" fill="none" stroke="#3f6b65" strokeWidth="7" strokeLinecap="round" />
        <path d="M-4.5-21h9v10h-9z" fill={PAPER} />
        <circle cx="-5.5" cy="-14" r="3.3" fill="#ecc9ab" />
        <circle cx="5.5" cy="-14" r="3.3" fill="#ecc9ab" />
        <path d="M-2-24q2-2.5 0-5M2-24q2-2.5 0-5" fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
      </g>
      {/* a fiddler */}
      <g transform="translate(286 168)">
        <path d="M-22 1C-22-6-16-8-15-14-15-28-12-35-6-37H6C12-35 15-28 15-14 16-8 22-6 22 1z" fill="#8c3f46" />
        <circle cx="1" cy="-47" r="9.5" fill="#d9a983" />
        <path d="M-9-48C-10-62 12-62 11-48 5-53-2-53-9-48z" fill="#3a2a22" />
        <path d="M-4-46q1.5 1.5 3 0M3-46q1.5 1.5 3 0M-1-42q2.5 2 5 0" fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round" />
        <Knees color="#4a3f55" shade="#3c3346" shoes="#2b2430" />
        <g transform="rotate(14 8 -33)">
          <path d="M2-34c-1-6 7-7 9-4 2-3 10-2 9 4 1 6-7 7-9 4-2 3-10 2-9-4z" fill="#b5622a" />
          <path d="M19-35.3h17v2.6H19z" fill="#4a2a18" />
        </g>
        <path d="M13-29q10 9 17 2" fill="none" stroke="#743239" strokeWidth="6.5" strokeLinecap="round" />
        <circle cx="32" cy="-28" r="3.4" fill="#d9a983" />
        <path d="M-12-29q-10 10 6 9" fill="none" stroke="#743239" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M-6-17L20-48" stroke="#5a3a2c" strokeWidth="1.5" />
        <circle cx="-3" cy="-20" r="3.4" fill="#d9a983" />
      </g>
      {/* Параграф between them */}
      <g transform="translate(196 168)">
        <path d="M-25 1C-25-6-18-9-17-15-18-28-14-36-7-39H7C14-36 18-28 17-15 18-9 25-6 25 1z" fill="#6d7178" />
        <path d="M-7-40H7L0-27z" fill="#eceae4" />
        <path d="M-2-37h4l1 9-3 5-3-5z" fill="#4b4f56" />
        <circle cx="0" cy="-19" r="1.7" fill="#e98a2b" />
        <g transform="translate(0 -50)">
          <ParagraphHead face="smile" />
        </g>
        <Knees color="#3f444c" shade="#343840" shoes="#23262b" />
        <path d="M-14-31q-9 9-2 14" fill="none" stroke="#5d626b" strokeWidth="8.5" strokeLinecap="round" />
        <circle cx="-11" cy="-15" r="4.2" fill="#ecc9ab" />
        {/* the paper, torn off */}
        <path d="M18-41l20-5 5 20-4 1-2 4-4-1-3 4-4-2-4 2z" fill={PAPER} stroke="#b08a63" />
        <path d="M22-37l9-2" stroke="#b3202c" strokeWidth="2.2" />
        <path d="M23-32l14-3.5M24-27l12-3" stroke="#b08a63" strokeWidth="1.4" />
        <path d="M14-31q9 2 9 9" fill="none" stroke="#5d626b" strokeWidth="8.5" strokeLinecap="round" />
        <circle cx="23" cy="-20" r="4.2" fill="#ecc9ab" />
      </g>
      {/* a scrap left on the post, one pigeon has come back */}
      <path d="M229 72l13-1 1 5-3 3-3-2-4 3-4-2z" fill={PAPER} />
      <path d="M52 187c2-7 10-9 14-7l3-5q4-2 5 2l3 1-3 1q0 8-8 9z" fill="#7f8894" />
      <path d="M64 188v4M68 187v5" stroke="#e98a2b" strokeWidth="1.5" />
      <circle cx="72" cy="177" r=".9" fill={INK} />
    </g>
  );
}

/* ───────── The office ───────── */

export type OfficeMood = "sleep" | "lines" | "quiet" | "food" | "grey";

/** The sign of a department on the pediment; 0,0 is its middle, the medallion is 13 in radius. */
function Emblem({ mood }: { mood: OfficeMood }) {
  if (mood === "sleep")
    return (
      <g fill="none" stroke={INK} strokeLinecap="round">
        <path d="M-8.5 .5Q0 8 8.5 .5" strokeWidth="2" />
        <path d="M-6 3.5l-2 3M0 5v3.8M6 3.5l2 3" strokeWidth="1.7" />
        <path d="M1.5-9.5A4.6 4.6 0 1 0 5-3.2 4.6 4.6 0 0 1 1.5-9.5z" fill={INK} stroke="none" />
      </g>
    );
  if (mood === "lines")
    return (
      <g transform="rotate(-30)">
        <path d="M-11-3.8h22v7.6h-22z" fill={INK} />
        <path d="M-8-3.8v4M-4.8-3.8v2.6M-1.6-3.8v4M1.6-3.8v2.6M4.8-3.8v4M8-3.8v2.6" stroke={PAPER} strokeWidth="1.2" />
      </g>
    );
  if (mood === "quiet")
    return (
      <g>
        <ellipse cx="-2.6" cy="5" rx="3.6" ry="2.7" fill={INK} transform="rotate(-20 -2.6 5)" />
        <path d="M.6 5V-7.5q1 3.5 5 5" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M-8-8L8 8" stroke="#b3202c" strokeWidth="2.6" strokeLinecap="round" />
      </g>
    );
  if (mood === "food")
    return (
      <g fill="none" stroke={INK} strokeLinecap="round">
        <circle r="6" strokeWidth="1.5" fill="#fff" />
        <path d="M-2.7-2.7l5.4 5.4M2.7-2.7l-5.4 5.4" stroke="#b3202c" strokeWidth="2.2" />
        <path d="M-9.5-1V6M9.5-6.5V6" strokeWidth="1.7" />
        <path d="M-11-6v3.5q0 1.5 1.5 1.5T-8-2.5V-6M-9.5-6v4" strokeWidth=".9" />
      </g>
    );
  return (
    <g transform="rotate(9)">
      <path d="M-6-9H6V9H-6z" fill="#fff" stroke={INK} strokeWidth="1.3" />
      <path d="M-4.5-7.5h9V3.5h-9z" fill="#8d929a" />
    </g>
  );
}

const WW = 28;
const WH = 32;

/** What lives behind each lit window, 28×32 from its corner. */
const life = [
  // a cat on the sill
  <path key="cat" d="M8 32c-1-8 2-12 5-13l-1-7 3.5 2.5h3L22 12l-1 8c3 3 3 8 2 12zM23 30q5-1 3-7" fill="#5a3320" stroke="#5a3320" />,
  // a lamp with a shade
  <g key="lamp">
    <circle cx="14" cy="14" r="10" fill="#fff3c4" opacity=".7" />
    <path d="M9 8h10l4 10H5z" fill="#c7502f" />
    <path d="M14 18v11M9 30h10" stroke="#5a3320" strokeWidth="2.4" />
  </g>,
  // somebody waves
  <g key="wave" fill="#5a3320">
    <circle cx="12" cy="14" r="5" />
    <path d="M3 32c0-9 4-12 9-12s9 3 9 12z" />
    <path d="M18 23q5-4 4-12" fill="none" stroke="#5a3320" strokeWidth="3.4" strokeLinecap="round" />
  </g>,
  // a plant
  <g key="plant">
    <path d="M14 24C6 22 5 14 6 11c5 1 8 6 8 13zM14 24c8-2 9-10 8-13-5 1-8 6-8 13zM14 24C10 16 12 8 14 5c2 3 4 11 0 19z" fill="#4d6b3c" />
    <path d="M8.5 23h11L18 32h-8z" fill="#a5492f" />
  </g>,
  // a fiddle under the chin
  <g key="fiddle" fill="#5a3320">
    <circle cx="11" cy="13" r="5" />
    <path d="M2 32c0-9 4-13 9-13s8 4 8 13z" />
    <path d="M13 19l11-4" stroke="#8d2f1e" strokeWidth="4" strokeLinecap="round" />
    <path d="M14 27l8-18" stroke="#5a3320" strokeWidth="1.3" />
  </g>,
  // two at one window
  <g key="two" fill="#5a3320">
    <circle cx="9" cy="16" r="4.6" />
    <path d="M1 32c0-8 3-11 8-11s7 3 7 11z" />
    <circle cx="19.5" cy="20" r="3.9" />
    <path d="M13 32c0-6 2-8 6.5-8s6.5 2 6.5 8z" />
  </g>,
  // a kettle with steam
  <g key="kettle">
    <path d="M7 31c-1-7 2-11 7-11s8 4 7 11zM20 26l5-4" fill="#5a3320" stroke="#5a3320" strokeWidth="2" />
    <path d="M9 21q5-6 10 0" fill="none" stroke="#5a3320" strokeWidth="1.6" />
    <path d="M12 13q3-3 0-6M17 13q3-3 0-6" fill="none" stroke="#fff3c4" strokeWidth="1.8" strokeLinecap="round" />
  </g>,
  // a paper star
  <g key="star">
    <path d="M14 0v7" stroke="#5a3320" />
    <path d="M14 6l2.8 6.2 6.7.6-5 4.5 1.5 6.6-6-3.5-6 3.5 1.5-6.6-5-4.5 6.7-.6z" fill="#c7502f" />
  </g>,
  // books and a mug
  <g key="books">
    <path d="M4 17h4v15H4z" fill="#8c3f46" />
    <path d="M8.5 14h4v18h-4z" fill="#4d6b3c" />
    <path d="M13.5 32l3-15 4 .8-3 14.2z" fill="#5a3320" />
    <path d="M20 26h5v6h-5z" fill={PAPER} />
  </g>,
  // a dance
  <g key="dance" fill="#5a3320">
    <circle cx="14" cy="9" r="4.2" />
    <path d="M14 13c4 0 4 5 3.5 9l5 10H5.5l5-10C10 18 10 13 14 13z" />
    <path d="M11 16L4 9M17 16l7-7" stroke="#5a3320" strokeWidth="2.6" strokeLinecap="round" />
  </g>,
];

function OfficeWindow({ x, y, on, n, warm }: { x: number; y: number; on: boolean; n: number; warm: boolean }) {
  const shutter = warm ? "#a5492f" : on ? "#6d7178" : "#7b8088";
  const slats = (from: number, w: number) => <path d={range(6).map((i) => `M${from + 2} ${4.5 + i * 4.6}h${w - 4}`).join("")} stroke="#4b4f56" strokeWidth="1.4" opacity=".55" />;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M-3-3h${WW + 6}v${WH + 4}h-${WW + 6}z`} fill={warm ? "#fff0d4" : on ? "#f3dcb4" : "#c4c8cd"} />
      <path d={`M0 0h${WW}v${WH}H0z`} fill={on ? ORANGE : "#3a3e45"} />
      {on ? (
        <>
          <path d={`M0 0h${WW}v13H0z`} fill={GLOW} opacity=".75" />
          {life[n % life.length]}
          <path d={`M-10-1h7v${WH + 2}h-7zM${WW + 3}-1h7v${WH + 2}h-7z`} fill={shutter} />
          <path d={`M-8.5 3h4M-8.5 8h4M-8.5 13h4M-8.5 18h4M-8.5 23h4M-8.5 28h4M${WW + 4.5} 3h4M${WW + 4.5} 8h4M${WW + 4.5} 13h4M${WW + 4.5} 18h4M${WW + 4.5} 23h4M${WW + 4.5} 28h4`} stroke={INK} strokeWidth="1.2" opacity=".35" />
        </>
      ) : (
        <>
          <path d={`M.8.8h12.6v${WH - 1.6}H.8zM14.6.8h12.6v${WH - 1.6}H14.6z`} fill={shutter} />
          {slats(0.8, 12.6)}
          {slats(14.6, 12.6)}
          <path d="M11 16.5h6" stroke={INK} strokeWidth="2.2" />
        </>
      )}
      <path d={`M-5 ${WH + 1}h${WW + 10}v3.5H-5z`} fill={warm ? "#d9b48a" : "#9ba0a7"} />
      <path d={`M-5 ${WH + 1}q3-3.5 8-2.5t10-.5 9 .5 11 2.5z`} fill={on ? "#ffe9c0" : "#f4f5f6"} />
    </g>
  );
}

/** The office of a department: windows light up one by one, with the districts. */
export function OfficeScene({ lit, total, mood }: { lit: number; total: number; mood: OfficeMood }) {
  const id = useId();
  const warm = total > 0 && lit >= total;
  const cols = Math.ceil(total / 2);
  const step = 276 / Math.max(1, cols);
  const wall = warm ? "#e6b27a" : "#969ba4";
  const wallDark = warm ? "#cf9560" : "#80858e";
  const trim = warm ? "#fbe3bf" : "#bcc0c6";
  return (
    <svg className="bu-art" viewBox="0 0 360 190" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd27a" stopOpacity=".9" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="360" height="190" fill={warm ? "#7c6a86" : "#b9bdc4"} />
      {warm && <path d="M0 74q180-16 360 0v84H0z" fill="#c98476" />}
      <path d="M0 154V92h12V70h12v22h8V60l8-12 8 12v94zM360 154V84h-10V66h-12v18h-6V96h-22v58z" fill={warm ? "#8f6478" : "#abb0b8"} />
      <path d="M0 152h360v38H0z" fill={warm ? "#f6e2cd" : "#dfe1e4"} />
      {/* bare trees */}
      {[16, 344].map((x) => (
        <g key={x} transform={`translate(${x} 160)`} fill="none" stroke={warm ? "#5e4450" : "#5d626b"} strokeLinecap="round">
          <path d="M0 0V-46" strokeWidth="4" />
          <path d="M0-26l-10-16M0-34l9-17M0-44l-5-18M0-46l5-13M-6-36l-7-3M6-45l7-4" strokeWidth="2" />
        </g>
      ))}

      {/* the pediment */}
      <path d="M112 44L180 6l68 38z" fill={trim} />
      <path d="M126 41L180 11l54 30z" fill={wallDark} />
      <path d="M110 43L180 3.5 250 43l-3 1.5L180 8l-67 36.5z" fill="#f4f5f6" />
      <circle cx="180" cy="28.5" r="14" fill={wallDark} stroke={trim} strokeWidth="2.5" />
      <circle cx="180" cy="28" r="13" fill={warm ? "#fff0d4" : "#e4e6e8"} />
      <g transform="translate(180 28)">
        <Emblem mood={mood} />
      </g>

      {/* the block */}
      <path d="M36 48h288v112H36z" fill={wall} />
      <path d="M36 48h288v5H36z" opacity=".16" />
      <path d="M30 42h300v7H30z" fill={trim} />
      <path d="M30 42q8-4 22-3t26-.5 34 .5v3zM248 42v-3q20-1.5 34-.5t26 0 22 3.5z" fill="#f4f5f6" />
      <path d="M36 134h288v26H36z" fill={wallDark} />
      <path d="M36 143h288M36 152h288" stroke={wall} strokeWidth="1.2" opacity=".7" />
      <path d="M33 131h294v4H33z" fill={trim} />
      {range(cols + 1).map((i) => (
        <path key={i} d={`M${40 + i * step} 53v78`} stroke={trim} strokeWidth="4" opacity=".6" />
      ))}
      {range(total).map((i) => (
        <OfficeWindow key={i} n={i} on={i < lit} warm={warm} x={42 + step * ((i % cols) + 0.5) - WW / 2} y={i < cols ? 57 : 95} />
      ))}

      {/* the door */}
      <path d="M152 164v-30h56v30z" fill={trim} />
      <path d="M147 131h66v5h-66z" fill={warm ? "#fff0d4" : "#c9ccd1"} />
      <path d="M147 131q12-3 33-2t33 2z" fill="#f4f5f6" />
      <path d="M163 164v-25h34v25z" fill={warm ? GLOW : "#3f444c"} />
      {warm ? (
        <>
          <path d="M163 139v25l-9 4v-32zM197 139v25l9 4v-32z" fill="#7e3522" />
          <path d="M175 164c0-9 1-12 5-12s5 3 5 12z" fill="#5a3320" />
          <circle cx="180" cy="148.5" r="3.4" fill="#5a3320" />
        </>
      ) : (
        <>
          <path d="M165.5 141.5h12v9h-12zM165.5 153h12v9h-12zM182.5 141.5h12v9h-12zM182.5 153h12v9h-12z" fill="#555a63" />
          <path d="M180 139v25" stroke={INK} strokeWidth="1.6" />
          <circle cx="177.3" cy="152" r="1.5" fill="#c9ccd1" />
          <circle cx="182.7" cy="152" r="1.5" fill="#c9ccd1" />
        </>
      )}
      {/* snow by the wall, steps */}
      <path d="M22 164q8-7 26-5t44-2 60 4v5H22zM338 164q-8-7-26-5t-44-2-60 4v5h130z" fill={warm ? "#fdf1e2" : "#eceef0"} />
      <path d="M146 164h68v5h-68z" fill={warm ? "#e9c79f" : "#aeb3ba"} />
      <path d="M139 169h82v5h-82z" fill={warm ? "#d9b48a" : "#9ba0a7"} />
      <path d="M132 174h96v6h-96z" fill={warm ? "#c79f76" : "#878c94"} />
      <path d="M146 164h8l-4 5h-4zM139 169h9l-5 5h-4zM132 174h10l-5 5h-5zM214 164h-8l4 5h4zM221 169h-9l5 5h4zM228 174h-10l5 5h5z" fill="#f4f5f6" />
      {warm && <path d="M163 164h34l22 26h-78z" fill={`url(#${id}d)`} />}
      <g fill="#fff" opacity=".85">
        {[[20, 26], [58, 14], [92, 30], [270, 16], [306, 28], [342, 12], [350, 50], [8, 64], [70, 178], [300, 182], [24, 180]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="1.5" />
        ))}
      </g>
      {/* two strict lamps */}
      {[116, 244].map((x) => (
        <g key={x}>
          {warm && <circle cx={x} cy="142" r="13" fill={GLOW} opacity=".4" />}
          <path d={`M${x} 176v-28M${x - 5} 177h10`} stroke="#4b4f56" strokeWidth="3" />
          <circle cx={x} cy="142" r="6" fill={warm ? "#ffe39a" : "#d9dadb"} stroke="#4b4f56" strokeWidth="2" />
          <path d={`M${x - 5} 138q5-5 10 0-5-1.5-10 0z`} fill="#fff" />
        </g>
      ))}
    </svg>
  );
}

/* ───────── The cabinet ───────── */

/** The head of the department; 0,0 is the floor between her feet. Her eyes are always blacked out. */
function Lady({ free }: { free: boolean }) {
  const cloak = free ? "#777b84" : "#565b64";
  const fold = free ? "#62666f" : "#454a52";
  const light = free ? "#8d919a" : "#6d727b";
  return (
    <g>
      <ellipse cx="2" cy="0" rx="36" ry="4" opacity=".25" />
      <path d="M-9-3q-7 0-8 4h12zM9-3q7 0 8 4H5z" fill={INK} />
      {/* the collar behind the head */}
      <path d="M-15-102l-3-21q10 3 18 14 8-11 18-14l-3 21z" fill={fold} />
      <path d="M-4.5-118h9v14h-9z" fill="#d3ab8c" />
      {free ? (
        <>
          {/* the dress */}
          <path d="M-9-107Q0-101 9-107l3 40 9 65Q0 3-21-2l9-65z" fill="#8f2440" />
          <path d="M-9-107Q0-101 9-107l1 10Q0-92-10-97z" fill="#a93350" />
          <path d="M-4-66l-6 64M4-66l6 64" stroke="#741a32" strokeWidth="1.5" />
          <path d="M-11-70q11 4 22 0l.5 5q-11.5 4-23 0z" fill={ORANGE} />
          <g fill="#ffe39a">
            {[[-4, -88], [5, -82], [-3, -54], [7, -46], [-9, -34], [1, -30], [11, -20], [-13, -14], [-3, -12], [6, -8]].map(([x, y], i) => {
              const r = i % 2 ? 2.4 : 3.4;
              return <path key={i} d={`M${x} ${y - r}L${x + r * 0.28} ${y - r * 0.28}L${x + r} ${y}L${x + r * 0.28} ${y + r * 0.28}L${x} ${y + r}L${x - r * 0.28} ${y + r * 0.28}L${x - r} ${y}L${x - r * 0.28} ${y - r * 0.28}z`} />;
            })}
          </g>
          {/* the cloak, open */}
          <path d="M-7-108Q-19-105-20-92C-22-60-28-26-34-3q9 4 17 2 3-52 9-66 0-22-1-39z" fill={cloak} />
          <path d="M7-108Q19-105 20-92C22-60 28-26 34-3q-9 4-17 2-3-52-9-66 0-22 1-39z" fill={cloak} />
          <path d="M-16-70q-5 38-9 68M16-70q5 38 9 68" fill="none" stroke={fold} strokeWidth="2" />
          <path d="M-8-106l0 39q-6 14-9 66M8-106l0 39q6 14 9 66" fill="none" stroke={light} strokeWidth="2" />
        </>
      ) : (
        <>
          <path d="M-7-108Q-19-105-20-92C-22-60-25-26-30-3Q0 4 30-3C25-26 22-60 20-92Q19-105 7-108Q0-102-7-108z" fill={cloak} />
          <path d="M-14-66q-3 36-7 65M13-66q4 36 8 65M-6-50q-1 28-3 51" fill="none" stroke={fold} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M1-104q2 52 4 105" fill="none" stroke={light} strokeWidth="1.8" />
        </>
      )}
      <path d="M-9-108l9 8 9-8 4 6-10 9h-6l-10-9z" fill={light} />
      <circle cx="0" cy="-97" r="2.8" fill={free ? ORANGE : "#c4c8cd"} stroke={fold} />
      {/* the head, tall hair */}
      <path d="M-10-126C-13-142-8-148-3-149-7-161 9-163 6-149 11-147 13-140 10-126z" fill="#c9cdd3" />
      <path d="M-9.5-128C-9.5-116-5-110.5 0-110.5S9.5-116 9.5-128C8-135 3-137-1-136-5-136-9-133-9.5-128z" fill="#efd0b5" />
      <path d="M-10-126c-1-10 3-14 9-14 7 0 11 4 11 14-2-5-5-8-10-8.5-5 1-8 4-10 8.5z" fill="#dde0e4" />
      <path d="M-3.5-149q4.5 3 9.5 0" fill="none" stroke="#9ba0a7" strokeWidth="1.8" />
      <path d="M-5-143q-2 3-2 7M5-144q3 3 3 8M-1-158q3-1 4 2" fill="none" stroke="#a9aeb6" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="-9.8" cy="-117.5" r="1.5" fill={free ? ORANGE : "#e4e6e8"} />
      <circle cx="9.8" cy="-117.5" r="1.5" fill={free ? ORANGE : "#e4e6e8"} />
      {free ? (
        <path d="M-3.5-116.5q3.5 3.4 7 0-3.5-1.3-7 0z" fill="#b3202c" stroke="#8d1822" strokeWidth=".8" strokeLinejoin="round" />
      ) : (
        <>
          <ellipse cx="-1" cy="-116" rx="3.6" ry="4.6" fill="#5a1d24" stroke="#a84048" strokeWidth="1.2" />
          <path d="M-3.3-113.5q2.3-2 4.6 0-.8 1.8-2.3 1.8t-2.3-1.8z" fill="#d9757a" />
        </>
      )}
      <path d="M-14-130.5h28v8h-28z" fill="#0d0e10" />

      {free ? (
        <>
          {/* one hand waves, the other keeps the cloak */}
          <path d="M-18-97Q-31-86-33-78T-34-98" fill="none" stroke={fold} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          <g fill="none" stroke="#efd0b5" strokeLinecap="round">
            <path d="M-34.2-101v-3.5" strokeWidth="7" />
            <path d="M-36.8-105l-1.6-6.5M-35-106l-.4-8M-33-106l1-7.5M-31.4-105l2.2-5.5" strokeWidth="2" />
            <path d="M-31.5-101.5l3.6-3.3" strokeWidth="2.2" />
          </g>
          <path d="M18-97Q27-82 24-70L13-64" fill="none" stroke={fold} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="10.5" cy="-63" r="4" fill="#efd0b5" />
        </>
      ) : (
        <>
          {/* a hand to the yawn */}
          <path d="M17-96Q29-84 27-79T11-105" fill="none" stroke={fold} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M17-96Q29-84 27-79T11-105" fill="none" stroke={light} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
          <g transform="translate(13 -103) rotate(-44)">
            <path d="M-4 1v-13q0-3.5 4-3.5t4.2 3.5V1q-4 2-8.2 0z" fill="#efd0b5" stroke="#c99a78" strokeWidth=".8" />
            <path d="M-1.4-14.8v6M1.4-14.9v6" stroke="#c99a78" strokeWidth=".8" strokeLinecap="round" />
            <path d="M3.5-3q3-2 3.2-6" fill="none" stroke="#efd0b5" strokeWidth="2.6" strokeLinecap="round" />
          </g>
          {/* a watch in the other */}
          <path d="M-18-97Q-28-80-26-72L-33-66" fill="none" stroke={fold} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M-18-97Q-28-80-26-72L-33-66" fill="none" stroke={light} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="-36" cy="-63" r="4" fill="#efd0b5" />
          <path d="M-36-60v9" stroke="#d9dadb" strokeWidth="1.5" />
          <circle cx="-36" cy="-45" r="6.5" fill="#d9dadb" stroke={INK} strokeWidth="1.6" />
          <path d="M-36-49v4l-2.6 1.6" fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round" />
        </>
      )}
    </g>
  );
}

/** He stands with his papers; 0,0 is the floor between his feet. */
function ParagraphWithPapers({ glad }: { glad: boolean }) {
  return (
    <g>
      <ellipse cx="1" cy="0" rx="22" ry="3.2" opacity=".25" />
      <path d="M-10-28h9V-3h-8zM1-28h9L9-3H1z" fill="#3f444c" />
      <path d="M-9-5h8v5h-13q0-4 5-5zM1-5h8q5 1 5 5H1z" fill="#23262b" />
      <path d="M-8-58Q-16-54-16-44L-17-20Q0-15 17-20L16-44Q16-54 8-58z" fill="#7b8088" />
      <path d="M-7-59H7L0-47z" fill="#eceae4" />
      <path d="M-2-56h4l1 8-3 5-3-5z" fill="#4b4f56" />
      <g transform="translate(0 -69)">
        <ParagraphHead face={glad ? "smile" : "dull"} />
      </g>
      {/* the stack in both arms */}
      <g stroke="#8b8f96" strokeWidth=".9">
        <path d="M-15-29h30v5h-30z" fill={PAPER} />
        <path d="M-13-34h29v5h-29z" fill="#e4e6e8" />
        <path d="M-16-39h30v5h-30z" fill={PAPER} />
        <path d="M-13-44h28v5h-28z" fill={glad ? ORANGE : "#dcdee1"} />
      </g>
      <path d="M-14-49q-9 14-4 24l9 2M14-49q9 14 4 24l-9 2" fill="none" stroke="#666b74" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="-7" cy="-22.5" r="3.8" fill="#ecc9ab" />
      <circle cx="7" cy="-22.5" r="3.8" fill="#ecc9ab" />
    </g>
  );
}

function Ban({ x, y, w, h, down, n, warm }: { x: number; y: number; w: number; h: number; down: boolean; n: number; warm: boolean }) {
  if (!down)
    return (
      <g transform={`translate(${x} ${y})`}>
        <path d={`M2 3h${w}v${h}H2z`} opacity=".2" />
        <path d={`M0 0h${w}v${h}H0z`} fill="#3f444c" />
        <path d={`M3 3h${w - 6}v${h - 6}H3z`} fill={PAPER} />
        <path d={`M8 9h${w - 22}`} stroke="#b3202c" strokeWidth="2.6" />
        <path d={`M8 15h${w - 16}M8 20h${w - 16}M8 25h${w - 26}`} stroke="#8b8f96" strokeWidth="1.6" />
        <circle cx={w - 9} cy={h - 9} r="3.6" fill="none" stroke="#b3202c" strokeWidth="1.4" />
      </g>
    );
  const angle = n % 2 ? -15 : 17;
  const nail = n % 2 ? w - 5 : 5;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0 0h${w}v${h}H0z`} fill="#fff" opacity={warm ? 0.22 : 0.13} />
      <g transform={`rotate(${angle} ${nail} 2)`}>
        <path d={`M0 0h${w}v${h - 7}l-6 4-5-6-6 5-5-5-6 6-6-5-4 3z`} fill="#c8691a" transform="translate(1.5 2.5)" opacity=".5" />
        <path d={`M0 0h${w}v${h - 7}l-6 4-5-6-6 5-5-5-6 6-6-5-4 3z`} fill={ORANGE} />
        <path d={`M7 7h${w - 20}`} stroke="#fff3d2" strokeWidth="2.6" />
        <path d={`M7 13h${w - 14}M7 18h${w - 18}`} stroke="#b8651c" strokeWidth="1.6" />
      </g>
      <circle cx={nail} cy="2.5" r="2" fill={INK} />
    </g>
  );
}

/** The cabinet: bans fall off the wall one by one, then she signs and leaves. */
export function CabinetScene({ lifted, total, signed, head }: { lifted: number; total: number; signed: boolean; /** Another head instead of the real one, in the units of the whole picture. */ head?: ReactNode }) {
  const id = useId();
  const cols = Math.max(1, Math.ceil(total / 2));
  const cell = 96 / cols;
  const w = Math.min(40, cell - 7);
  const wall = signed ? "#d8a269" : "#8a8f98";
  const panel = signed ? "#b97b4c" : "#6f747d";
  return (
    <svg className="bu-art" viewBox="0 0 360 200" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}l`}>
          <stop offset="0" stopColor="#ffe39a" stopOpacity={signed ? 0.85 : 0.5} />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}w`}>
          <path d="M128 106V34q0-20 28-20t28 20v72z" />
        </clipPath>
      </defs>
      <rect width="360" height="200" fill={wall} />
      <path d="M0 112h360v42H0z" fill={panel} />
      <path d="M0 110h360v4H0z" fill={signed ? "#eec795" : "#a3a8b0"} />
      <path d="M0 150h360v5H0z" fill={signed ? "#8d5a38" : "#565b64"} />
      <path d="M0 155h360v45H0z" fill={signed ? "#9c6a45" : "#5d626b"} />
      <path d="M0 168h360M0 184h360" stroke={signed ? "#865838" : "#535861"} strokeWidth="1.5" />

      {/* the tall window and the city at night */}
      <path d="M122 110V34q0-26 34-26t34 26v76z" fill={signed ? "#fbe3bf" : "#bcc0c6"} />
      <g clipPath={`url(#${id}w)`}>
        <path d="M120 8h72v104h-72z" fill={signed ? "#2f3a5c" : "#323842"} />
        <circle cx="172" cy="32" r="7" fill={signed ? "#ffe9b3" : "#8d929a"} />
        <path d="M120 106V66h12V54h10v14h8V46l6-10 6 10v26h8V58h12v10h10v38z" fill={signed ? "#46507a" : "#434a55"} />
        <path d="M120 108V82h14V74h12v12h10v-8h14v10h8v-14h14v34z" fill={signed ? "#232b47" : "#23272e"} />
        <g fill={signed ? GLOW : "#5d646f"}>
          {[[130, 60], [136, 60], [154, 52], [154, 60], [174, 64], [124, 88], [130, 88], [138, 80], [138, 88], [150, 92], [160, 84], [166, 84], [160, 92], [180, 80], [180, 88], [172, 94], [130, 98], [144, 98], [154, 100], [178, 100]].map(([x, y]) => (
            <path key={`${x} ${y}`} d={`M${x} ${y}h3v4h-3z`} />
          ))}
        </g>
      </g>
      <path d="M156 14v92M128 44h56M128 76h56" stroke={signed ? "#fbe3bf" : "#bcc0c6"} strokeWidth="2.5" />
      <path d="M116 6h80v5h-80z" fill={signed ? "#8d5a38" : "#4b4f56"} />
      <path d="M118 11h18q0 46-14 64-2 22 2 38h-8zM194 11h-18q0 46 14 64 2 22-2 38h8z" fill={signed ? "#a5492f" : "#5d626b"} />
      <path d="M124 11q0 40-5 64M188 11q0 40 5 64" fill="none" stroke={signed ? "#7e3522" : "#4b4f56"} strokeWidth="1.6" />
      <path d="M119 106h74v5h-74z" fill={signed ? "#fbe3bf" : "#c9ccd1"} />

      {/* the door */}
      <path d="M268 155V38h70v117z" fill={signed ? "#8d5a38" : "#565b64"} />
      <path d="M274 155V44h58v111z" fill={signed ? "#ffdf94" : "#747983"} />
      {signed ? (
        <>
          <path d="M274 155l58 0 14 45h-90z" fill="#ffdf94" opacity=".45" />
          <path d="M332 44l20-8v132l-20-13z" fill="#7e3522" />
          <path d="M336 54l12-4v42l-12 1zM336 102l12 1v48l-12-7z" fill="#93452c" />
          <circle cx="349" cy="99" r="2" fill={GLOW} />
        </>
      ) : (
        <>
          <path d="M281 52h19v40h-19zM306 52h19v40h-19zM281 102h19v44h-19zM306 102h19v44h-19z" fill="#666b74" />
          <circle cx="279" cy="98" r="2.4" fill="#c9ccd1" />
        </>
      )}

      {/* the bans */}
      {range(total).map((i) => (
        <Ban key={i} n={i} down={i < lifted} warm={signed} w={w} h={36} x={10 + (i % cols) * (cell + 1)} y={i < cols ? 10 : 58} />
      ))}

      {/* people */}
      {signed ? (
        <>
          <g transform="translate(226 186)">
            <ParagraphWithPapers glad />
          </g>
          {head ?? (
            <g transform="translate(300 178)">
              <Lady free />
            </g>
          )}
        </>
      ) : (
        <>
          {head ?? (
            <g transform="translate(236 182)">
              <Lady free={false} />
            </g>
          )}
          <g transform="translate(314 188)">
            <ParagraphWithPapers glad={false} />
          </g>
        </>
      )}

      {/* the desk */}
      <ellipse cx="96" cy="188" rx="98" ry="5" opacity=".28" />
      <path d="M10 136h170v52H10z" fill={signed ? "#7b4a2e" : "#4b4f56"} />
      <path d="M16 142h44v18H16zM16 164h44v20H16zM130 142h44v18h-44zM130 164h44v20h-44zM68 142h54v42H68z" fill={signed ? "#91593a" : "#5a5f68"} />
      <path d="M34 151h8M34 174h8M148 151h8M148 174h8" stroke={signed ? GLOW : "#bcc0c6"} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M14 124h162l12 9H2z" fill={signed ? "#b97b4c" : "#7b8088"} />
      <path d="M2 133h186v5H2z" fill={signed ? "#633a23" : "#3f444c"} />
      {/* on it: the lamp, the stamp, papers */}
      <circle cx="104" cy="112" r="44" fill={`url(#${id}l)`} />
      <path d="M92 128q12-5 24 0v2H92zM102.5 126v-18h3v18z" fill={INK} />
      <path d="M86 108q3-13 18-13t18 13z" fill={signed ? "#e98a2b" : "#5f7268"} />
      <path d="M88 108h32l-1 2.5H89z" fill="#fff0bd" />
      <path d="M20 121h28v4H20zM22 117h27v4H22zM19 125h29v4H19z" fill={PAPER} stroke="#8b8f96" strokeWidth=".8" />
      <path d="M150 129v-4h14v4zM154.5 125v-6h5v6z" fill="#5a3a2c" />
      <circle cx="157" cy="117" r="3.6" fill="#7b4a2e" />
      {signed && (
        <g>
          <path d="M56 125h26l5 6H52z" fill={PAPER} stroke="#b08a63" strokeWidth=".8" />
          <path d="M57 129.5q2-3 4 0t4-.6M71 129.5q2-3 4 0t5-.6" fill="none" stroke="#b3202c" strokeWidth="1.2" />
        </g>
      )}
      {/* torn corners on the floor */}
      {range(lifted).map((i) => (
        <path key={i} d="M0 0l7-3 4 4-2 3 1 2-8 0z" fill={ORANGE} transform={`translate(${[190, 24, 206, 88][i % 4] + Math.floor(i / 4) * 14} ${[190, 191, 194, 192][i % 4]})`} />
      ))}
    </svg>
  );
}
