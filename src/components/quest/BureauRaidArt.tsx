import type { ReactNode } from "react";
import { lineScenes } from "./BureauRaidArtLines";
import { quietScenes } from "./BureauRaidArtQuiet";
import { foodScenes } from "./BureauRaidArtFood";

/**
 * «Бюро Скуки»: the little picture over every district page. The same place twice: grey, with the
 * officials' nonsense and one orange thing they failed to grey out, and free, in warm colours.
 * Everything stands on the ground: the origin of every figure is the point between its feet.
 */

export type Free = { free: boolean };
export type Point = [number, number];

export const INK = "#2c2f34";
export const PAPER = "#f7f6f1";
export const ORANGE = "#e98a2b";
export const RED = "#b3202c";

const GREY = {
  sky: "#b9bdc4", far: "#a3a8b0", near: "#8f949d", snow: "#dfe1e4", shade: "#c6cad0", wall: "#9a9fa8", wall2: "#858a93",
  roof: "#6d7178", dark: "#4b4f56", glass: "#6d727b", trim: "#c9ccd1", skin: "#dbc8ba", coat: "#5a5f69", water: "#8e98a5",
};
const WARM: typeof GREY = {
  sky: "#fbdcae", far: "#efb98f", near: "#dd9a77", snow: "#fdf5e8", shade: "#efdcc4", wall: "#e8a25f", wall2: "#cf7f4e",
  roof: "#9c4434", dark: "#5b4440", glass: "#ffe08a", trim: "#fff3d9", skin: "#f0c5a0", coat: "#4f6b8c", water: "#6fa9b8",
};
export const tone = (free: boolean) => (free ? WARM : GREY);

export const at = (x: number, y: number, s = 1, flip = false) => `translate(${x} ${y}) scale(${flip ? -s : s} ${s})`;

/* ---------- the place ---------- */

const CITY = "M0 112V74h24V60h26v-8l8-12 8 12v22h28V56h34v18h22V62h30v12h26V50h10l7-16 7 16h10v24h30V60h34v14h20V54h28v14h18v44z";
export const TREES = "M0 112V88q14-12 28-3 16-14 34 0 18-10 36 2 20-12 40-1 22-12 42 1 18-11 38-1 20-12 42 0 18-10 36 1 20-11 40-1 12-7 24 0v26z";

/** Sky, the far line and the snow; the ground starts at y = 112. */
export function Place({ free, far = CITY, sun = [52, 34], children }: Free & { far?: string; sun?: Point; children: ReactNode }) {
  const c = tone(free);
  return (
    <>
      <path d="M0 0h360v150H0z" fill={c.sky} />
      {free ? (
        <circle cx={sun[0]} cy={sun[1]} r="15" fill="#fff1c9" />
      ) : (
        <path d="M22 20h0M74 44h0M112 14h0M150 34h0M206 12h0M244 40h0M292 18h0M338 46h0M14 70h0M180 58h0M322 84h0M98 82h0" stroke="#eef0f2" strokeWidth="3" strokeLinecap="round" />
      )}
      <path d={far} fill={c.far} />
      <path d="M0 114q90-7 180-2t180-2v40H0z" fill={c.snow} />
      {children}
    </>
  );
}

export const Shadow = ({ x, y, r, free }: Free & { x: number; y: number; r: number }) => <ellipse cx={x} cy={y} rx={r} ry={Math.min(5, r / 5)} fill={tone(free).shade} />;

type HouseProps = Free & { x: number; y: number; w: number; h: number; cols: number; rows: number; fill?: string; lit?: number[] };

/** A block of flats; y is the ground, lit are the windows with somebody at home. */
export function House({ free, x, y, w, h, cols, rows, fill, lit = [] }: HouseProps) {
  const c = tone(free);
  const dx = w / cols;
  const dy = (h - 10) / rows;
  return (
    <g>
      <path d={`M${x} ${y}v${-h}h${w}v${h}z`} fill={fill ?? c.wall} />
      <path d={`M${x - 3} ${y - h - 5}h${w + 6}v6h${-w - 6}z`} fill={c.roof} />
      <path d={`M${x - 1} ${y - h - 8}h${w + 2}l2 3h${-w - 6}z`} fill={c.snow} />
      {Array.from({ length: cols * rows }, (_, i) => {
        const wx = x + dx * (i % cols) + dx / 2 - 5;
        const wy = y - h + 9 + dy * Math.floor(i / cols);
        return (
          <g key={i}>
            <path d={`M${wx} ${wy}h10v11h-10z`} fill={free && !lit.includes(i) ? "#a95f43" : c.glass} />
            <path d={`M${wx - 1} ${wy + 11}h12v2.4h-12z`} fill={c.trim} />
          </g>
        );
      })}
    </g>
  );
}

/** The Bureau's round ban, no words; in a free district its blank side is out, with a smile in chalk. */
export function Ban({ x, y, free, r = 12, pole, children }: Free & { x: number; y: number; r?: number; pole?: number; children?: ReactNode }) {
  return (
    <g>
      {pole ? <path d={`M${x} ${y}V${pole}`} stroke={tone(free).dark} strokeWidth="3.4" /> : null}
      <circle cx={x} cy={y} r={r} fill={free ? "#e9dcc6" : PAPER} stroke={free ? "#b99f80" : RED} strokeWidth={free ? 2 : 3.6} />
      {free ? (
        <path d={`M${x - 4} ${y - 3}h0M${x + 4} ${y - 3}h0M${x - 5.5} ${y + 2.5}q5.5 5.5 11 0`} stroke="#9c4434" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      ) : (
        <>
          <g transform={`translate(${x} ${y})`}>{children}</g>
          <path d={`M${x - r * 0.68} ${y - r * 0.68}l${r * 1.36} ${r * 1.36}`} stroke={RED} strokeWidth="3" />
        </>
      )}
    </g>
  );
}

export const Note = ({ x, y, fill, s = 1 }: { x: number; y: number; fill: string; s?: number }) => (
  <g transform={at(x, y, s)} fill={fill}>
    <ellipse cx="-3" cy="5" rx="3.6" ry="2.8" transform="rotate(-18 -3 5)" />
    <path d="M-.8 5V-8q7 1 7 7-2-4-5-4v10z" />
  </g>
);

/* ---------- people and dogs ---------- */

type Mood = "strict" | "sad" | "bored" | "glad" | "sing";
type Hat = "bowler" | "pom";

/** A head; the origin is under the chin. */
export function Head({ free, mood, hat = "bowler", hatFill }: Free & { mood: Mood; hat?: Hat; hatFill?: string }) {
  const c = tone(free);
  const happy = mood === "glad" || mood === "sing";
  return (
    <g strokeLinecap="round" fill="none">
      <circle cx="-8.4" cy="-8" r="2.2" fill={c.skin} />
      <circle cx="8.4" cy="-8" r="2.2" fill={c.skin} />
      <ellipse cy="-8" rx="8.6" ry="9" fill={c.skin} />
      {happy ? (
        <path d="M-5.4-8.6q1.9-2.6 3.8 0M1.6-8.6q1.9-2.6 3.8 0" stroke={INK} strokeWidth="1.3" />
      ) : (
        <>
          <path d="M-3.4-8.4h0M3.4-8.4h0" stroke={INK} strokeWidth="2.3" />
          <path
            d={mood === "sad" ? "M-5.8-10.6l3.6-1.8M5.8-10.6l-3.6-1.8" : mood === "bored" ? "M-5.8-9.8h4.6M1.2-9.8h4.6" : "M-5.8-12l4 1.6M5.8-12l-4 1.6"}
            stroke={INK}
            strokeWidth="1.3"
          />
        </>
      )}
      <ellipse cy="-5.8" rx="1.9" ry="1.6" fill={free ? "#dd9b74" : "#bfa594"} />
      {hat === "bowler" ? <path d="M0-4.2q-3-1-6 1 4 1.6 6 .2 2 1.4 6-.2-3-2-6-1z" fill={c.dark} /> : null}
      {mood === "sing" ? <ellipse cy="-1.4" rx="2.2" ry="2" fill="#7c2d2a" /> : null}
      {mood === "glad" ? <path d="M-2.8-2q2.8 2.6 5.6 0" stroke="#8a4a3c" strokeWidth="1.3" /> : null}
      {mood === "sad" ? <path d="M-2-.9q2-1.6 4 0" stroke="#8a7064" strokeWidth="1.2" /> : null}
      {hat === "bowler" ? (
        <>
          <path d="M-8.6-13.4C-9.4-27 9.4-27 8.6-13.4z" fill={INK} />
          <path d="M-8.7-15.6h17.4v2.4H-8.7z" fill={hatFill ?? c.roof} />
          <path d="M-13-14.4q2 2 13 2t13-2q-1 4-13 4t-13-4z" fill={INK} />
        </>
      ) : (
        <>
          <path d="M-9-11C-9.6-24 9.6-24 9-11z" fill={hatFill ?? RED} />
          <path d="M-9.6-13.4q9.6-2.4 19.2 0v3.4q-9.6-2.2-19.2 0z" fill={PAPER} />
          <circle cy="-22" r="3.4" fill={PAPER} />
        </>
      )}
    </g>
  );
}

type ManProps = Free & { x: number; y: number; s?: number; flip?: boolean; mood?: Mood; hat?: Hat; coat?: string; hatFill?: string; scarf?: string; tie?: string; left?: Point; right?: Point; children?: ReactNode };

/** A small official in a bowler hat, or anybody in a woolly one. left and right are the hands. */
export function Man({ free, x, y, s = 1, flip, mood = "strict", hat, coat, hatFill, scarf, tie, left = [-13, -13], right = [13, -13], children }: ManProps) {
  const c = tone(free);
  const cloth = coat ?? c.coat;
  const arm = ([hx, hy]: Point, side: number) => (
    <g key={side}>
      <path d={`M${side * 7.5}-27Q${side * 14 + (hx - side * 12) * 0.3} ${(hy - 25) / 2} ${hx} ${hy}`} stroke={cloth} strokeWidth="5.4" strokeLinecap="round" fill="none" />
      <circle cx={hx} cy={hy} r="2.9" fill={c.skin} />
    </g>
  );
  return (
    <g transform={at(x, y, s, flip)}>
      <path d="M-6.4-10h5.4v9h-5.4zM1-10h5.4v9H1z" fill={c.dark} />
      <path d="M-9.6 0q0-4 5-4h3.8v4zM9.6 0q0-4-5-4H.8v4z" fill={INK} />
      <path d="M-8.4-30q8.4-3.6 16.8 0L11.6-7.4q-11.6 3-23.2 0z" fill={cloth} />
      {scarf ? null : (
        <>
          <path d="M-4-31.4L0-22l4-9.4z" fill={PAPER} />
          <path d="M0-29.6l-1.8 2.2L0-21l1.8-6.4z" fill={tie ?? INK} />
          <path d="M0-17h0M0-12h0" stroke={c.trim} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      <g transform="translate(0 -31)">
        <Head free={free} mood={mood} hat={hat} hatFill={hatFill} />
      </g>
      {scarf ? <path d="M-8-32.6q8 3.6 16 0l.6 4.4q-3 1.6-5.6 2l1 9.6h-5l-.6-9q-4-.4-7-2.6z" fill={scarf} /> : null}
      {children}
      {arm(left, -1)}
      {arm(right, 1)}
    </g>
  );
}

/** A dog looking right: sitting and waiting, or running. */
export function Dog({ x, y, s = 1, flip, fill, ear, run, howl, collar = INK }: { x: number; y: number; s?: number; flip?: boolean; fill: string; ear: string; run?: boolean; howl?: boolean; collar?: string }) {
  const head = (
    <g>
      <path d="M-6-3Q-7-13 2-13q6 0 7 5l8 1.4q2.4 3.6-1 5.6l-8 .6Q4 3-1 2z" fill={fill} />
      <circle cx="16.6" cy="-6" r="1.9" fill={INK} />
      <circle cx="6" cy="-7.4" r="1.4" fill={INK} />
      <path d="M-1-12q-8 0-8 10 1 5 4.6 3Q0-3 1.6-10z" fill={ear} />
    </g>
  );
  return (
    <g transform={at(x, y, s, flip)} strokeLinecap="round" strokeLinejoin="round">
      {run ? (
        <>
          <path d="M-13-14l-8 7-5-1M-10-12l-3 9-5 1M12-13l9 6 4-2M9-12l6 9 5 0" stroke={fill} strokeWidth="4.6" fill="none" />
          <path d="M-15-19q-8-3-9-11" stroke={fill} strokeWidth="4" fill="none" />
          <path d="M-16-15q0-8 9-7.6L8-24q9 1 8 8-3 6-11 5l-14 1q-7 0-7-5z" fill={fill} />
          <g transform="translate(15 -25)">{head}</g>
        </>
      ) : (
        <>
          <path d="M-13-3q-9 1-10-7" stroke={fill} strokeWidth="4" fill="none" />
          <path d="M-14 0Q-18-15-4-21L0-30h9q4 14 2 30z" fill={fill} />
          <path d="M-13 0q-1-10 6-10t6 10zM4 0v-12" fill={ear} stroke={ear} strokeWidth="1" opacity=".55" />
          <path d="M3-1.6h9" stroke={fill} strokeWidth="4" />
          <path d="M-1-27q6 3 11 0" stroke={collar} strokeWidth="3" fill="none" />
          <g transform={howl ? "translate(4 -31) rotate(-52)" : "translate(3 -31)"}>{head}</g>
        </>
      )}
    </g>
  );
}

/* ---------- ten districts ---------- */

/** Szczepin: a listener with an ear trumpet at the corner of a tenement. */
function Szczepin({ free }: Free) {
  const c = tone(free);
  /* the ear trumpet, its wide end to the windows */
  const trumpet = (
    <>
      <path d="M9-39Q20-42 28-54l12 13q-14-1-30 5z" fill="#777c85" />
      <ellipse cx="34" cy="-47.5" rx="3.6" ry="9" transform="rotate(-43 34 -47.5)" fill={INK} />
    </>
  );
  const windows: Point[] = [[214, 24], [214, 62], [262, 24], [262, 62], [310, 24], [310, 62]];
  return (
    <Place free={free} sun={[112, 28]}>
      <House free={free} x={-14} y={116} w={70} h={78} cols={3} rows={3} fill={c.near} lit={[1, 5]} />
      <path d="M184 118V14l12-8h164v112z" fill={c.wall} />
      <path d="M184 118V14l12-8v112z" fill={c.wall2} />
      <path d="M180 8h180v7H180z" fill={c.roof} />
      <path d="M180 4q90-5 180 0v5H180z" fill={c.snow} />
      <path d="M196 98h164v20H196z" fill={c.wall2} />
      {windows.map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x} ${y}h26v28h-26z`} fill={free && (i === 1 || i === 4) ? "#a95f43" : c.glass} stroke={c.trim} strokeWidth="2.4" />
          {free && i === 3 ? null : <path d={`M${x + 13} ${y}v28M${x} ${y + 10}h26`} stroke={c.trim} strokeWidth="1.6" />}
          <path d={`M${x - 3} ${y + 28}h32v4h-32z`} fill={c.trim} />
        </g>
      ))}
      {free ? (
        <>
          {/* somebody rehearses, past the notes but loudly */}
          <g transform="translate(272 90) scale(.95)">
            <path d="M-10 0q0-9 10-9t10 9z" fill="#3f7d6e" />
            <g transform="translate(0 -7)">
              <Head free mood="sing" hat="pom" />
            </g>
          </g>
          <path d="M262 90h26v4h-26z" fill={c.trim} />
          <Note x={298} y={56} fill={RED} s={1.1} />
          <Note x={246} y={54} fill="#2f6f8c" s={1.3} />
          <Note x={172} y={40} fill={RED} s={1.5} />
          <Note x={118} y={52} fill="#2f6f8c" s={1.2} />
        </>
      ) : (
        /* the only cat that would not turn grey keeps silent */
        <g fill={ORANGE}>
          <path d="M268 90q-3-14 6-15l-1-8 4 3h4l4-3 0 9q2 10-3 14z" />
          <path d="M281 88q9 2 8 8" stroke={ORANGE} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M276 74h0M281 74h0" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}
      {free ? null : (
        <Man free={false} x={49} y={129} s={0.8} flip right={[17, -40]}>
          {trumpet}
        </Man>
      )}
      <Shadow free={free} x={142} y={139} r={26} />
      {free ? (
        <Man free x={140} y={138} s={1.45} mood="glad" scarf={RED} left={[-10, -50]} right={[17, -34]}>
          <path d="M1-33.5l24-7 8-8 4 17-10-5-25.5 5z" fill="#f0b63c" stroke="#a8701f" strokeLinejoin="round" />
        </Man>
      ) : (
        <Man free={false} x={140} y={138} s={1.45} right={[17, -40]}>
          {trumpet}
        </Man>
      )}
      <Ban x={80} y={86} pole={132} free={free} r={13}>
        <Note x={0} y={0} fill={INK} />
      </Ban>
    </Place>
  );
}

/** Popowice: signposts that disagree, a timetable upside down, a dug-up yard. */
function Popowice({ free }: Free) {
  const c = tone(free);
  const arrow = (x: number, y: number, turn: number, fill: string, w = 40) => (
    <path key={y} d={`M-6-6h${w}l8 6-8 6H-6z`} transform={`translate(${x} ${y}) rotate(${turn})`} fill={fill} stroke={free ? "#7c4a30" : INK} strokeWidth="1.5" strokeLinejoin="round" />
  );
  return (
    <Place free={free} sun={[146, 34]}>
      <House free={free} x={8} y={114} w={94} h={76} cols={5} rows={4} lit={[1, 7, 8, 14]} />
      <House free={free} x={262} y={114} w={90} h={92} cols={4} rows={5} fill={c.near} lit={[2, 5, 11, 12]} />
      {free ? (
        <>
          <path d="M88 138C112 136 116 104 132 104S152 136 176 138z" fill="#fffdf6" />
          <path d="M132 104C116 104 118 122 108 138H88C112 136 116 104 132 104z" fill={c.shade} />
          <path d="M-8 138C28 136 34 86 54 86S80 136 112 138z" fill="#fffdf6" />
          <path d="M54 86C34 86 36 118 20 138H-8C28 136 34 86 54 86z" fill={c.shade} />
          <Man free x={54} y={87} s={0.84} hat="pom" coat="#3f7d6e" hatFill={ORANGE} scarf={PAPER} mood="sing" left={[-14, -42]} right={[19, -26]} />
          <Man free x={132} y={105} s={0.84} hat="pom" coat={RED} hatFill="#2f6f8c" scarf="#f0b63c" mood="glad" left={[-19, -27]} right={[14, -44]} />
          <path d="M72 142h38q7 0 7-7M80 142v-6M100 142v-6M74 135h32" stroke="#7c4a30" strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          {/* the pits, the heaps and the only bright bucket */}
          <path d="M6 132q14-24 30-22 16 2 26 22z" fill="#777069" />
          <path d="M20 118q8-8 16-8 8 1 14 9-8-3-14-1-8-3-16 0z" fill={c.snow} />
          <ellipse cx="96" cy="133" rx="34" ry="9" fill={c.dark} />
          <path d="M62 133q0-9 34-9t34 9q-8-5-34-5t-34 5z" fill="#777069" />
          <path d="M44 116l10-34M50 80l9 3" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M132 126h14l-2.5 13h-9z" fill={ORANGE} />
          <path d="M132 126q7-11 14 0" stroke={INK} strokeWidth="1.5" fill="none" />
        </>
      )}
      <Shadow free={free} x={196} y={139} r={16} />
      <path d="M196 139V22" stroke={free ? "#7c4a30" : c.dark} strokeWidth="6" strokeLinecap="round" />
      {free
        ? [arrow(196, 36, 0, "#f0b63c"), arrow(196, 54, 0, "#7fb3a4", 34), arrow(196, 72, 0, "#e58a6a", 38)]
        : [arrow(196, 32, -24, PAPER), arrow(196, 45, 176, c.trim, 42), arrow(196, 62, 12, "#aeb3bb", 38), arrow(196, 76, 200, PAPER, 36), arrow(196, 94, 74, c.trim, 22)]}
      {/* the stop and its timetable */}
      <Shadow free={free} x={300} y={139} r={32} />
      <path d="M276 139V54M324 139V54" stroke={c.dark} strokeWidth="4" />
      <path d="M264 48h72v7h-72z" fill={c.roof} />
      <path d="M264 44q36-4 72 0v5h-72z" fill={c.snow} />
      <g transform={free ? undefined : "rotate(180 300 89)"}>
        <path d="M282 66h36v46h-36z" fill={PAPER} stroke={INK} strokeWidth="1.5" />
        <path d="M282 66h36v15h-36z" fill={free ? "#2f6f8c" : c.dark} />
        <path d="M291 69h18v8h-18zM293 78.5h3M304 78.5h3M300 69v-1.5" stroke={PAPER} strokeWidth="1.8" fill="none" />
        <path d="M287 88h8M299 88h14M287 95h8M299 95h10M287 102h8M299 102h14" stroke="#7d828a" strokeWidth="2.4" />
      </g>
    </Place>
  );
}

/** Gądów: a net between the blocks, and a sad official at every iron post. */
function Gadow({ free }: Free) {
  const c = tone(free);
  const cols = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const sag = (i: number) => 0.44 * i * (10 - i);
  return (
    <Place free={free} sun={[146, 20]}>
      <House free={free} x={-10} y={116} w={92} h={102} cols={4} rows={5} lit={[2, 5, 11, 16]} />
      <House free={free} x={278} y={116} w={92} h={102} cols={4} rows={5} fill={c.wall2} lit={[1, 4, 10, 15]} />
      <Shadow free={free} x={106} y={135} r={18} />
      <Shadow free={free} x={254} y={135} r={18} />
      {free ? (
        <>
          <path d="M106 30q74 34 148 0" stroke={c.dark} strokeWidth="1.8" fill="none" />
          {[RED, "#f0b63c", "#3f7d6e", "#2f6f8c", RED, "#f0b63c", "#3f7d6e"].map((fill, i) => {
            const t = (i + 1) / 8;
            return <path key={i} d={`M${101 + 148 * t} ${30 + 68 * t * (1 - t)}h10l-5 12z`} fill={fill} />;
          })}
        </>
      ) : (
        <g stroke={INK} strokeWidth="1.3" fill="none">
          {[0, 1, 2, 3, 4].map((row) => (
            <path key={row} d={`M106 ${22 + row * 11}Q180 ${44 + row * 11} 254 ${22 + row * 11}`} strokeWidth={row % 4 ? 1.3 : 2.4} />
          ))}
          {cols.map((i) => (
            <path key={i} d={`M${106 + i * 14.8} ${22 + sag(i)}v44`} />
          ))}
        </g>
      )}
      {[106, 254].map((x) => (
        <g key={x} fill={c.dark}>
          <path d={`M${x - 4} 134V20h8v114z`} />
          <path d={`M${x - 11} 136l4-10h14l4 10zM${x - 7} 20h14v-4h-14z`} />
          <circle cx={x} cy="12" r="5" />
        </g>
      ))}
      {free ? (
        <>
          {/* form No. 9 flies */}
          <path d="M70 96q46 6 66-22t52-34" stroke="#fffaf0" strokeWidth="2.4" strokeDasharray="6 6" fill="none" strokeLinecap="round" />
          <g transform="translate(192 34) rotate(-14)">
            <path d="M0 0L52-14 22 12z" fill={PAPER} />
            <path d="M0 0l52-14L14 4z" fill="#fffef9" stroke="#c9b89c" />
            <path d="M14 4L52-14 22 12l-5-4z" fill="#d9ccb4" />
            <path d="M12-1l22-6M16 1l14-4" stroke={RED} strokeWidth="1.4" />
          </g>
          <Shadow free x={160} y={141} r={18} />
          <Shadow free x={204} y={142} r={12} />
          <Man free x={160} y={140} s={1.15} mood="glad" scarf={ORANGE} left={[-12, -14]} right={[15, -50]} />
          <Man free x={204} y={141} s={0.82} hat="pom" coat={RED} hatFill="#3f7d6e" scarf={PAPER} mood="sing" left={[-13, -48]} right={[13, -48]} />
        </>
      ) : (
        <>
          {/* a balloon that did not get through */}
          <path d="M176 74q-3 12 2 26" stroke={INK} strokeWidth="1.2" fill="none" />
          <ellipse cx="176" cy="60" rx="10" ry="12" fill={ORANGE} />
          <path d="M173 75h6l-3-4z" fill={ORANGE} />
          <path d="M165.2 33v44M180 33v44" stroke={INK} strokeWidth="1.3" />
          {[132, 228].map((x, i) => (
            <g key={x}>
              <Shadow free={false} x={x} y={140} r={18} />
              <Man free={false} x={x + (i ? -3 : 3)} y={139} s={1.12} flip={i === 1} mood="sad" left={[-22, -24]} right={[8, -15]}>
                <path d="M5.5-36.5q-2.6 3.8 0 4.6 2.6-.8 0-4.6z" fill="#e8f1f7" />
              </Man>
            </g>
          ))}
        </>
      )}
    </Place>
  );
}

/** Pilczyce: the stadium and a row of officials waiting to be told something. */
function Pilczyce({ free }: Free) {
  const c = tone(free);
  const row = [44, 98, 152, 206, 260, 314];
  const scarves = [RED, "#3f7d6e", ORANGE, "#2f6f8c", RED, "#8a5a9a"];
  const panels = ["#e58a6a", "#f0b63c", "#7fb3a4", "#e98a2b", "#6fa9b8"];
  return (
    <Place free={free}>
      <path d="M44 112Q26 74 52 48q128-24 256 0 26 26 8 64z" fill={c.wall} />
      {Array.from({ length: 16 }, (_, i) => {
        const x = 50 + i * 16.4;
        return <path key={i} d={`M${x} 112l-2-60 11-2 1 62z`} fill={free ? panels[i % 5] : i % 2 ? c.near : c.trim} opacity={free ? 0.72 : 0.7} />;
      })}
      <ellipse cx="180" cy="48" rx="130" ry="16" fill={c.roof} />
      <ellipse cx="180" cy="49" rx="96" ry="8" fill={free ? "#fff1c0" : c.dark} />
      <path d="M52 43q128-24 256 0-128-14-256 0z" fill={c.snow} />
      {[92, 268].map((x) => (
        <g key={x}>
          <path d={`M${x} 40V14`} stroke={c.dark} strokeWidth="3" />
          <path d={`M${x - 12} 6h24v10h-24z`} fill={c.dark} />
          <path d={`M${x - 7} 11h0M${x} 11h0M${x + 7} 11h0`} stroke={free ? "#fff1c0" : c.trim} strokeWidth="4.5" strokeLinecap="round" />
        </g>
      ))}
      {row.map((x, i) => {
        const up = free && i % 2 === 0;
        return (
          <g key={x}>
            <Shadow free={free} x={x} y={141} r={19} />
            {free ? (
              <Man free x={x} y={up ? 137 : 140} s={1.22} mood={i === 3 ? "glad" : "sing"} coat={i % 2 ? "#6b5a78" : undefined} scarf={scarves[i]} left={up ? [-15, -48] : [-20, -31]} right={up ? [15, -48] : [20, -31]} />
            ) : (
              <Man free={false} x={x} y={140} s={1.22} mood={i % 3 === 1 ? "bored" : "strict"} tie={i === 4 ? ORANGE : undefined} left={[-11, -11]} right={[11, -11]} />
            )}
          </g>
        );
      })}
      {free ? (
        <>
          <Note x={126} y={74} fill={RED} s={1.3} />
          <Note x={236} y={70} fill={INK} s={1.3} />
          <Note x={342} y={62} fill={RED} s={1.4} />
          <Note x={18} y={72} fill={INK} s={1.2} />
        </>
      ) : null}
    </Place>
  );
}

/** Maślice: the dogs sit at the gate; the man on duty is afraid of them. */
function Maslice({ free }: Free) {
  const c = tone(free);
  const bars = (x: number, w: number, n: number) => (
    <g stroke={c.dark} strokeWidth="3" fill="none">
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={`M${x + (w / (n - 1)) * i} 124V${60 - Math.sin((i / (n - 1)) * Math.PI) * 6}`} />
      ))}
      <path d={`M${x} 72h${w}M${x} 114h${w}`} strokeWidth="4" />
    </g>
  );
  const pillar = (x: number) => (
    <g key={x}>
      <path d={`M${x - 13} 128V56h26v72z`} fill={c.wall2} />
      <path d={`M${x - 13} 74h26M${x - 13} 92h26M${x - 13} 110h26M${x} 56v18M${x - 5} 74v18M${x + 5} 92v18M${x - 3} 110v18`} stroke={c.wall} strokeWidth="1.5" />
      <path d={`M${x - 17} 50h34v7h-34z`} fill={c.roof} />
      <path d={`M${x - 16} 47q16-4 32 0v4h-32z`} fill={c.snow} />
    </g>
  );
  return (
    <Place free={free} far={TREES}>
      <path d="M0 122V90h100v32zM260 122V90h100v32z" fill={c.wall} />
      <path d="M0 86h100v6H0zM260 86h100v6H260z" fill={c.roof} />
      <path d="M0 83q50-4 100 0v4H0zM260 83q50-4 100 0v4H260z" fill={c.snow} />
      {free ? (
        <>
          <path d="M126 122h108l30 28H96z" fill={c.shade} />
          {bars(118, 20, 3)}
          {bars(222, 20, 3)}
        </>
      ) : (
        <>
          {bars(118, 60, 6)}
          {bars(182, 60, 6)}
          <path d="M172 92h16v13h-16z" fill={INK} />
          <path d="M175 92v-5q5-6 10 0v5" stroke={INK} strokeWidth="2.6" fill="none" />
        </>
      )}
      {/* he would rather stay up there */}
      {free ? null : <Man free={false} x={253} y={48} s={0.86} mood="sad" left={[-9, -12]} right={[9, -12]} />}
      {pillar(105)}
      {pillar(255)}
      <Ban x={30} y={106} r={13} free={free}>
        <g transform="translate(-1 8) scale(.42)">
          <Dog x={0} y={0} fill={INK} ear={INK} />
        </g>
      </Ban>
      {free ? (
        <>
          <Shadow free x={94} y={143} r={28} />
          <Shadow free x={176} y={138} r={24} />
          <Shadow free x={286} y={142} r={30} />
          <Dog x={92} y={140} s={1.25} run fill="#a5613a" ear="#7c4128" collar={RED} />
          <Dog x={176} y={135} s={0.95} run fill="#fff8ea" ear="#5b4440" />
          <Dog x={284} y={138} s={1.35} run fill="#5b4440" ear="#3b2b2a" />
          <circle cx="332" cy="82" r="7" fill={ORANGE} />
          <path d="M326 80q6 4 12-1" stroke={PAPER} strokeWidth="1.5" fill="none" />
          <path d="M300 74q12-12 24-3" stroke="#fffaf0" strokeWidth="2" strokeDasharray="4 5" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          {[[86, 24], [146, 20], [204, 24], [300, 28]].map(([x, r]) => (
            <Shadow key={x} free={false} x={x} y={142} r={r} />
          ))}
          <Dog x={86} y={141} s={1.3} fill="#6d7178" ear="#4b4f56" />
          <Dog x={146} y={142} s={0.85} fill="#eceef0" ear="#8f949d" />
          <Dog x={206} y={142} s={1.15} flip howl fill="#b4b8bf" ear="#6d7178" />
          <Dog x={302} y={141} s={1.4} flip fill="#54585f" ear="#33363c" />
          <circle cx="172" cy="137" r="6.5" fill={ORANGE} />
          <path d="M166.5 135q5.5 4 11-1" stroke={PAPER} strokeWidth="1.4" fill="none" />
        </>
      )}
    </Place>
  );
}

/** Pracze: every boat on one thick rope, and one official holding it since New Year. */
function Pracze({ free }: Free) {
  const c = tone(free);
  const boat = (x: number, y: number, s: number, fill: string, inside?: ReactNode) => (
    <g key={x} transform={at(x, y, s)}>
      {inside}
      <path d="M-34-12Q0-6 32-14 28 4 16 6h-34Q-30 4-34-12z" fill={fill} />
      <path d="M-34-12Q0-6 32-14l-1.4 5Q0-1-32.6-7z" fill={free ? PAPER : c.trim} />
      <path d="M-30 7q8-3 15 0t15 0 15 0 14 0" stroke={free ? "#d9eef0" : "#c4cbd3"} strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  );
  const sail = (fill: string, stripe: string) => (
    <>
      <path d="M0-8v-54" stroke="#7c4a30" strokeWidth="3" />
      <path d="M3-60q26 18 24 44H3z" fill={fill} />
      <path d="M3-42h17q4 7 6 13H3z" fill={stripe} />
      <path d="M-3-54v38h-20q2-22 20-38z" fill={PAPER} />
    </>
  );
  return (
    <Place free={free} far={TREES} sun={[196, 40]}>
      <path d="M0 98q180-6 360 0v52H0z" fill={c.water} />
      <path d="M0 98q180-6 360 0v3q-180-7-360 1z" fill={c.snow} />
      <path d="M150 110h30M212 120h22M120 142h36M306 110h34M264 144h40" stroke={free ? "#a9d3da" : "#b3bbc5"} strokeWidth="2" strokeLinecap="round" />
      {free ? (
        <>
          {boat(306, 112, 0.66, "#3f7d6e", sail("#f0b63c", RED))}
          {boat(232, 122, 0.95, RED, sail("#7fb3a4", PAPER))}
          {boat(156, 137, 1.05, "#2f6f8c", (
            <>
              <Man free x={-2} y={2} s={0.92} hat="pom" coat={ORANGE} scarf={PAPER} mood="sing" left={[-15, -44]} right={[16, -20]} />
              <path d="M12-30L34 6" stroke="#7c4a30" strokeWidth="3" strokeLinecap="round" />
            </>
          ))}
        </>
      ) : (
        <>
          {boat(170, 134, 1, "#5a5f69")}
          {boat(253, 125, 0.88, "#6d7178")}
          {boat(326, 117, 0.76, "#4b4f56", <path d="M-14-10v-36l24 8-24 8" fill={ORANGE} stroke={INK} strokeWidth="2" strokeLinejoin="round" />)}
          {/* one rope for everybody */}
          {["#ece5d6", "#8d8577"].map((color, i) => (
            <path key={color} d="M92 97Q108 124 140 123M198 121q12 12 27-6M279 113q12 11 24-4" stroke={color} strokeWidth="5.4" strokeLinecap={i ? "butt" : "round"} strokeDasharray={i ? "1.5 4.5" : undefined} fill="none" />
          ))}
        </>
      )}
      {/* the jetty */}
      <path d="M22 130v20M62 130v20M100 130v20" stroke={INK} strokeWidth="6" />
      <path d="M0 122h112v11H0z" fill={free ? "#a5613a" : "#7a7672"} />
      <path d="M0 119h112v5H0z" fill={c.snow} />
      {free ? (
        <>
          <Man free x={42} y={121} s={1.4} mood="glad" scarf={RED} left={[-13, -14]} right={[17, -48]} />
          <ellipse cx="86" cy="116" rx="15" ry="5" fill="none" stroke="#d9b071" strokeWidth="5" />
          <ellipse cx="86" cy="111" rx="12" ry="4" fill="none" stroke="#c4955a" strokeWidth="4" />
        </>
      ) : (
        <g transform="rotate(-7 50 121)">
          <Man free={false} x={50} y={121} s={1.45} mood="bored" left={[19, -17]} right={[28, -18]} />
        </g>
      )}
    </Place>
  );
}

/** Leśnica: the castle whose doors were painted over yesterday, and an inspector with a toothache. */
function Lesnica({ free }: Free) {
  const c = tone(free);
  const glass = [RED, "#f0b63c", "#2f6f8c", "#3f7d6e", "#8a5a9a", ORANGE];
  const spots: Point[] = [[78, 50], [106, 50], [230, 50], [258, 50], [78, 84], [106, 84], [230, 84], [258, 84]];
  const wall = free ? "#f6dfb4" : "#b0b4bc";
  return (
    <Place free={free} far={TREES} sun={[28, 32]}>
      <path d="M62 122V42h220v80z" fill={wall} />
      <path d="M54 43l18-25h200l18 25z" fill={c.roof} />
      <path d="M72 18h200l3 4H69z" fill={c.snow} />
      <path d="M138 122V24h68v98z" fill={free ? "#fff0cf" : "#bfc3ca"} />
      <path d="M132 26q8-3 12-14 28-20 56 0 4 11 12 14z" fill={c.roof} />
      <path d="M144 12q28-20 56 0-28-13-56 0z" fill={c.snow} />
      <path d="M62 116h76v7H62zM206 116h76v7h-76z" fill={c.shade} />
      {spots.map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x} ${y + 22}V${y + 6}q8-11 16 0v16z`} fill={free ? glass[i % 6] : c.glass} stroke={c.trim} strokeWidth="2.4" />
          <path d={`M${x + 8} ${y + 1}v21M${x} ${y + 11}h16`} stroke={free ? PAPER : c.trim} strokeWidth="1.4" />
        </g>
      ))}
      {/* the round window: the only one they could not reach */}
      <circle cx="172" cy="42" r="10" fill={ORANGE} stroke={c.trim} strokeWidth="3" />
      <path d="M172 32v20M162 42h20" stroke={c.trim} strokeWidth="1.6" />
      {free ? (
        <>
          <path d="M152 122V84q20-26 40 0v38z" fill="#ffe08a" stroke="#9c4434" strokeWidth="3" />
          <path d="M152 122V84l-14 6v36zM192 122V84l14 6v36z" fill="#9c4434" />
          <path d="M152 122h40l16 28h-72z" fill="#ffeeb8" />
          <Shadow free x={226} y={141} r={20} />
          <Man free x={226} y={140} s={1.3} mood="glad" scarf="#3f7d6e" left={[-19, -30]} right={[13, -13]} />
        </>
      ) : (
        <>
          {/* there was a door here */}
          <path d="M150 122V82q22-28 44 0v40z" fill={c.roof} />
          <path d="M172 69v53" stroke={c.dark} strokeWidth="2" />
          <path d="M155 82h36M150 95h47M152 108h41" stroke="#e4e6e9" strokeWidth="11.5" strokeLinecap="round" />
          <path d="M158 110v10M170 110v6M184 110v13" stroke="#e4e6e9" strokeWidth="4" strokeLinecap="round" />
          <Shadow free={false} x={232} y={141} r={30} />
          <path d="M248 125h20l-2.5 16h-15z" fill={c.dark} />
          <ellipse cx="258" cy="125" rx="10" ry="3" fill="#f2f3f4" stroke={INK} strokeWidth="1.5" />
          <path d="M251 126.5v6M255 127.5v3" stroke="#f2f3f4" strokeWidth="3" strokeLinecap="round" />
          <Man free={false} x={222} y={140} s={1.4} mood="sad" left={[-17, -27]} right={[10, -35]}>
            {/* a scarf round the sore cheek */}
            <path d="M-8-44q-3 13 8 14t8.4-14l3 1q0 9-3 13-4 5-9 4.6-10-.6-10-18z" fill={PAPER} />
            <ellipse cx="7.5" cy="-34.5" rx="4" ry="4.6" fill={PAPER} />
            <path d="M-17-27l-9-7" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M-24-37l-6 6-6-6 6-6z" fill="#f2f3f4" stroke={INK} strokeWidth="1.2" />
          </Man>
        </>
      )}
      <path d="M24 122V70M326 122V70" stroke={c.dark} strokeWidth="4" />
      <path d="M24 60q-15 12-13 30 13 9 26 0 2-18-13-30zM326 60q-15 12-13 30 13 9 26 0 2-18-13-30z" fill={free ? "#3f7d6e" : "#777c85"} />
      <path d="M24 60q-10 8-12 18 11-7 24 0-3-11-12-18zM326 60q-10 8-12 18 11-7 24 0-3-11-12-18z" fill={c.snow} />
    </Place>
  );
}

/** Nowy Dwór: the tram at the terminus, full of bored passengers. */
function NowyDwor({ free }: Free) {
  const c = tone(free);
  const body = free ? "#2f6f8c" : "#7b8089";
  return (
    <Place free={free}>
      <path d="M0 125h326" stroke={c.dark} strokeWidth="3" />
      <path d="M0 122h326" stroke={c.shade} strokeWidth="3" />
      {/* the end of the line */}
      <path d="M320 128v-24h7v24z" fill={c.dark} />
      <path d="M313 100h21v9h-21z" fill={free ? RED : INK} />
      <path d="M321 100h6l-4 9h-6z" fill={PAPER} />
      <path d="M120 22l22-14 22 14M112 8h60" stroke={c.dark} strokeWidth="2.6" fill="none" />
      <path d="M0 7h360" stroke={c.dark} strokeWidth="1.3" />
      <path d="M14 116V38q0-14 16-14h252q18 0 22 18l6 40v34z" fill={body} />
      <path d="M22 24q4-5 12-5h238q10 0 14 5z" fill={c.snow} />
      <path d="M14 88h296v12H14z" fill={free ? "#f0b63c" : c.trim} />
      <path d="M14 108h296v10H14z" fill={INK} />
      {[58, 96, 220, 258].map((x) => (
        <g key={x}>
          <circle cx={x} cy="117" r="8.5" fill={INK} />
          <circle cx={x} cy="117" r="3.5" fill={c.wall} />
        </g>
      ))}
      <path d="M273 38h10q8 0 11 8l6 30h-27z" fill={free ? "#fff1c0" : "#a9b0b9"} />
      <circle cx="301" cy="94" r="4" fill={free ? "#fff1c0" : c.dark} />
      {[26, 72, 118, 164, 210].map((x, i) => {
        const door = i === 2;
        return (
          <g key={x}>
            <path d={`M${x} 38h38v${door ? 68 : 38}h-38z`} fill={free ? "#fff1c0" : "#a9b0b9"} />
            {free && door ? null : (
              <g transform={at(x + 19, 73, 1.12)}>
                <path d="M-11 3q0-6 11-6t11 6z" fill={free ? [RED, "#3f7d6e", RED, "#8a5a9a", ORANGE][i] : ["#5a5f69", "#6d7178", "#5a5f69", "#4b4f56", "#6d7178"][i]} />
                <g transform={`rotate(${free ? 0 : [-8, 0, 7, 0, 10][i]})`}>
                  <Head free={free} mood={free ? "glad" : i === 3 ? "sad" : "bored"} hat={i === 1 || i === 4 ? "pom" : "bowler"} hatFill={free ? undefined : "#8f949d"} />
                </g>
              </g>
            )}
            {door ? <path d={`M${x} 77h38M${x + 19} ${free ? 0 : 77}`} stroke={free ? "none" : body} strokeWidth="3" /> : null}
            <path d={`M${x} 38h38v${door ? 68 : 38}h-38z`} fill="none" stroke={c.dark} strokeWidth="2.4" />
          </g>
        );
      })}
      {free ? (
        <>
          <Shadow free x={100} y={143} r={34} />
          <Shadow free x={208} y={143} r={34} />
          <g transform="rotate(-7 84 142)">
            <Man free x={84} y={142} s={1.16} hat="pom" coat={RED} hatFill="#3f7d6e" scarf={PAPER} mood="glad" left={[-16, -44]} right={[20, -30]} />
          </g>
          <g transform="rotate(8 122 142)">
            <Man free x={124} y={142} s={1.16} mood="sing" scarf={ORANGE} coat="#5b4a6e" left={[-16, -32]} right={[17, -44]} />
          </g>
          <g transform="rotate(9 196 142)">
            <Man free x={196} y={142} s={1.08} mood="glad" scarf="#f0b63c" coat="#3f7d6e" left={[-16, -46]} right={[19, -32]} />
          </g>
          <g transform="rotate(-8 234 142)">
            <Man free x={234} y={142} s={1.08} hat="pom" coat="#e58a6a" hatFill={RED} scarf="#2f6f8c" mood="sing" left={[-17, -30]} right={[16, -46]} />
          </g>
          <Note x={328} y={74} fill={RED} s={1.4} />
          <Note x={344} y={46} fill="#2f6f8c" s={1.3} />
        </>
      ) : (
        <>
          {/* a mandarin on the way home */}
          <circle cx="104" cy="71" r="4.6" fill={ORANGE} />
          <path d="M104 66.5l3-2" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
          {/* a clock without hands: there is no exact time */}
          <Shadow free={false} x={345} y={143} r={12} />
          <path d="M345 143V60" stroke={c.dark} strokeWidth="4.5" />
          <circle cx="343" cy="48" r="13" fill={PAPER} stroke={INK} strokeWidth="3.2" />
          <path d="M343 38.5v3M343 54.5v3M333.5 48h3M349.5 48h3" stroke={INK} strokeWidth="2" />
          <circle cx="343" cy="48" r="1.8" fill={INK} />
        </>
      )}
    </Place>
  );
}

/** Żerniki: the kites are locked on the warehouse roof, the door is sealed, the ladder is leaving. */
function Zerniki({ free }: Free) {
  const c = tone(free);
  const kite = (x: number, y: number, s: number, turn: number, a: string, b: string, tail = true) => (
    <g key={x} transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      {tail ? <path d="M0 24q8 8 0 15t2 15" stroke={INK} strokeWidth="1.5" fill="none" /> : null}
      {tail ? <path d="M-3 35l10 6v-6l-10 6zM-4 49l10 6v-6l-10 6z" fill={a} /> : null}
      <path d="M0-20L15 0 0 24-15 0z" fill={a} />
      <path d="M0-20L15 0H0zM0 24L-15 0H0z" fill={b} />
      <path d="M0-20L15 0 0 24-15 0z" fill="none" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
    </g>
  );
  return (
    <Place free={free} far="M0 112V78h26V64h34v18h30V58h36v24h234v30z">
      <path d="M136 122V62h204v60z" fill={c.wall} />
      <path d="M136 76h204M136 90h204M136 104h204" stroke={c.wall2} strokeWidth="1.6" />
      <path d="M128 54h220v10H128z" fill={c.roof} />
      <path d="M128 51q110-5 220 0v4H128z" fill={c.snow} />
      {[156, 294].map((x) => (
        <path key={x} d={`M${x} 78h28v18h-28zM${x + 14} 78v18`} fill={c.glass} stroke={c.trim} strokeWidth="2.4" />
      ))}
      {free ? (
        <>
          <path d="M206 122V74h64v48z" fill="#5b4440" />
          <path d="M206 122V74l-20 6v48zM270 122V74l20 6v48z" fill="#3f7d6e" />
          {/* higher than every ban */}
          <path d="M112 104Q128 60 226 34" stroke={INK} strokeWidth="1.3" fill="none" />
          <g transform="translate(240 26) rotate(58) scale(1.15)">
            <path d="M0 24q9 8 0 16t3 16" stroke={INK} strokeWidth="1.5" fill="none" />
            <path d="M-3 35l10 6v-6l-10 6zM-2 49l10 6v-6l-10 6z" fill={RED} />
            <path d="M0-20L15 0 0 24-15 0z" fill={ORANGE} />
            <path d="M0-20L15 0H0zM0 24L-15 0H0z" fill={RED} />
          </g>
          {kite(316, 26, 0.62, 28, "#3f7d6e", "#f0b63c")}
          {kite(146, 24, 0.5, -20, "#2f6f8c", "#7fb3a4")}
          <Shadow free x={98} y={141} r={22} />
          <Man free x={96} y={140} s={1.4} hat="pom" coat="#2f6f8c" hatFill={RED} scarf="#f0b63c" mood="glad" left={[-15, -18]} right={[12, -26]} />
          <Shadow free x={318} y={141} r={18} />
          <Man free x={318} y={140} s={1.2} flip mood="glad" scarf={RED} left={[-13, -13]} right={[14, -48]} />
        </>
      ) : (
        <>
          {/* the cage on the roof */}
          {kite(203, 30, 0.88, -10, "#dfe1e4", "#aeb3bb", false)}
          {kite(240, 30, 0.88, 5, ORANGE, "#f0a93a", false)}
          {kite(277, 30, 0.88, 12, "#8f949d", "#c9ccd1", false)}
          <path d="M181 7h118M184 47h112M184 52V7M221.5 52V7M258.5 52V7M296 52V7" stroke={INK} strokeWidth="2.2" fill="none" />
          <path d="M215.5 42h13v10h-13z" fill={INK} />
          <path d="M218.5 42v-4q3.5-4 7 0v4" stroke={INK} strokeWidth="2" fill="none" />
          {/* the sealed door */}
          <path d="M206 122V74h64v48z" fill={c.dark} />
          <path d="M238 74v48" stroke={INK} strokeWidth="2" />
          <path d="M202 78l72 36M274 78l-72 36" stroke={PAPER} strokeWidth="7" />
          <circle cx="238" cy="96" r="9" fill={RED} />
          <circle cx="238" cy="96" r="5.5" fill="none" stroke="#e9b9b9" strokeWidth="1.5" />
          {/* the ladder leaves on his shoulder */}
          <Shadow free={false} x={76} y={141} r={24} />
          <Man free={false} x={76} y={140} s={1.4} flip left={[-12, -14]} right={[11, -22]} />
          <g transform="rotate(-5 76 104)">
            <path d="M14 100h126M14 111h126" stroke={INK} strokeWidth="3" strokeLinecap="round" />
            <path d="M24 100v11M42 100v11M60 100v11M78 100v11M96 100v11M114 100v11M132 100v11" stroke={INK} strokeWidth="2.6" />
          </g>
          <circle cx="60.6" cy="109" r="4" fill={c.skin} />
        </>
      )}
    </Place>
  );
}

/** Jerzmanowo: they stand by the airfield with drooping flags and wait for an order to wave. */
function Jerzmanowo({ free }: Free) {
  const c = tone(free);
  const plane = (
    <>
      <path d="M-70-2l-12-26h13l17 20z" fill={free ? RED : "#5a5f69"} />
      <path d="M-74-6Q-40-15 34-14q26 1 34 12-8 10-34 11h-60Q-60 6-74-6z" fill={free ? PAPER : "#e4e6e9"} />
      <path d="M-68-1Q-20 6 67-1q-9 9-33 10h-60Q-56 7-68-1z" fill={free ? ORANGE : "#a3a8b0"} />
      <path d="M44-11q10 1 15 6H45z" fill={free ? "#2f6f8c" : INK} />
      <path d="M-38-6h0M-26-6.5h0M-14-7h0M-2-7h0M10-7h0M22-7h0M34-7h0" stroke={free ? "#2f6f8c" : c.dark} strokeWidth="4.6" strokeLinecap="round" />
      <path d="M8 2L-30 24h-13L-16 2z" fill={free ? RED : "#6d7178"} />
      <path d="M-76-5h-15l-5-6h18z" fill={free ? RED : "#6d7178"} />
    </>
  );
  /** out is -1 for the left hand. */
  const flag = (x: number, y: number, out: number) => (
    <g transform={`translate(${x} ${y}) scale(${out} 1) rotate(20)`}>
      <path d="M0 5v-29" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      {free ? (
        <path d="M0-24q8-4 17 0v13q-9-4-17 0z" fill={RED} />
      ) : (
        <path d="M0-24q5 0 5 5l4 14-4-1-1 5-4-8z" fill="#eceef0" stroke={INK} strokeLinejoin="round" />
      )}
    </g>
  );
  return (
    <Place free={free} far="M0 112V96q60-7 120-2 80-6 140 0 60-5 100 1v17z">
      {/* the tower */}
      <g transform="translate(14 0)">
        <path d="M300 114l4-52h18l4 52z" fill={c.wall} />
        <path d="M291 44h44l-6 20h-32z" fill={free ? "#6fa9b8" : c.glass} />
        <path d="M288 38h50v7h-50z" fill={c.roof} />
        <path d="M288 35q25-4 50 0v4h-50z" fill={c.snow} />
        <path d="M313 35V20M302 44l3 20M324 44l-3 20" stroke={c.dark} strokeWidth="2" />
      </g>
      {/* the runway */}
      <path d="M0 116q180-6 360-2v12q-180-4-360 3z" fill={free ? "#b79a8c" : c.near} />
      <path d="M10 122q170-6 340-3" stroke={PAPER} strokeWidth="2.6" strokeDasharray="16 12" fill="none" />
      {/* the windsock */}
      <path d="M276 122V62" stroke={c.dark} strokeWidth="3" />
      {free ? <path d="M276 62l26 4v6l-26 5z" fill={ORANGE} /> : <path d="M276 62q9 1 9 9l1 20h-6l-4-16z" fill={ORANGE} />}
      {free ? <path d="M284 63.5v12M293 65v8.5" stroke={PAPER} strokeWidth="3" /> : <path d="M277 75h8.5M279 84h7" stroke={PAPER} strokeWidth="3" />}
      {free ? (
        <>
          <path d="M8 66q40 0 74-14M22 78q42-2 76-16" stroke="#fffaf0" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeDasharray="14 8" />
          <g transform="translate(172 32) rotate(-13)">{plane}</g>
          {[44, 130, 216].map((x, i) => (
            <g key={x}>
              <Shadow free x={x} y={142} r={18} />
              <Man free x={x} y={141} s={i === 1 ? 1.08 : 1} mood={i === 1 ? "sing" : "glad"} scarf={[ORANGE, "#f0b63c", "#3f7d6e"][i]} left={[-17, -42]} right={[17, -42]}>
                {flag(-17, -42, -1)}
                {flag(17, -42, 1)}
              </Man>
            </g>
          ))}
        </>
      ) : (
        <>
          <g>
            <path d="M132 104v14M186 104v14" stroke={INK} strokeWidth="3" />
            <circle cx="132" cy="119" r="4.5" fill={INK} />
            <circle cx="186" cy="119" r="4.5" fill={INK} />
            <g transform="translate(163 97) scale(.88)">{plane}</g>
          </g>
          <Shadow free={false} x={46} y={142} r={24} />
          <Man free={false} x={46} y={141} s={1.45} mood="bored" left={[-17, -15]} right={[17, -15]}>
            {flag(-17, -15, -1)}
            {flag(17, -15, 1)}
          </Man>
          <Shadow free={false} x={246} y={143} r={17} />
          <Man free={false} x={246} y={142} s={1.1} mood="bored" left={[-17, -15]} right={[17, -15]}>
            {flag(-17, -15, -1)}
            {flag(17, -15, 1)}
          </Man>
        </>
      )}
    </Place>
  );
}

/* ---------- the practice department: a pond with ducks and Тапкино ---------- */

/** A duck looking right; the origin is where it touches the water or the snow. */
function Duck({ x, y, s = 1, flip, fill, wing, sad, hat }: { x: number; y: number; s?: number; flip?: boolean; fill: string; wing: string; sad?: boolean; hat?: "bowler" | "pom" }) {
  return (
    <g transform={at(x, y, s, flip)}>
      <path d="M-17-13q-7-3-9-9 0 12 6 18Q-10 3 3 1 16 0 16-10q0-5-2-8 3-3 3-8 0-8-8-8T1-25q0 5 3 8-2 5-8 5-7 1-13-1z" fill={fill} />
      <path d="M-13-10q8-3 15 0 0 7-7 7T-13-10z" fill={wing} />
      <path d={sad ? "M16-27l9 4-9 1.6z" : "M16-29l10 1.6-4 1.8 3.4 1.8-9.400 1.200z"} fill={ORANGE} />
      <path d="M10.500-27h0" stroke={INK} strokeWidth="2.600" strokeLinecap="round" />
      {sad ? <path d="M7.500-31l4.500 1.400" stroke={INK} strokeWidth="1.200" strokeLinecap="round" /> : null}
      {hat === "bowler" ? <path d="M3-33C2.500-44 15.500-44 15-33zM-1-34q10 4 20 0-1 3-10 3t-10-3z" fill={INK} /> : null}
      {hat === "pom" ? (
        <>
          <path d="M2-31C1.500-43 16-43 15.500-31q-7-2-13.500 0z" fill={RED} />
          <path d="M1.500-33q7.500-2 15 0v3q-7.500-2-15 0z" fill={PAPER} />
          <circle cx="8.800" cy="-41" r="2.800" fill={PAPER} />
        </>
      ) : null}
    </g>
  );
}

function SchoolPond({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} far={TREES} sun={[306, 32]}>
      <ellipse cx="206" cy="131" rx="112" ry="17" fill={c.shade} />
      <ellipse cx="206" cy="130" rx="106" ry="14" fill={c.water} />
      <path d="M128 128h26M172 138h30M256 135h28M222 122h18" stroke={free ? "#dff1ee" : "#c4cbd3"} strokeWidth="2" strokeLinecap="round" />
      {/* reeds */}
      <path d="M318 134q-1-26 3-42M326 136q0-22 6-34M311 136q-2-18-5-28" stroke={free ? "#7d8a4c" : c.dark} strokeWidth="2.400" fill="none" strokeLinecap="round" />
      <path d="M321 94v-11M332 104v-10M306 110v-9" stroke={free ? "#7c4a2a" : c.roof} strokeWidth="5" strokeLinecap="round" />
      {free ? (
        <>
          <Duck x={160} y={128} fill="#fffaf0" wing="#f0dcc0" hat="pom" />
          <Duck x={212} y={134} s={1.150} fill="#c98a4e" wing="#a96b38" hat="bowler" />
          <Duck x={268} y={128} s={0.900} flip fill="#fffaf0" wing="#f0dcc0" />
          <path d="M96 108q14-8 26 4M100 116q12-4 22 4" stroke="#b9783c" strokeWidth="2.600" strokeDasharray="0 6" strokeLinecap="round" fill="none" />
          <Shadow free x={64} y={143} r={20} />
          <Man free x={64} y={142} s={1.250} mood="glad" hat="pom" scarf={ORANGE} coat="#3f7d6e" right={[21, -27]}>
            <path d="M-20-20h12l-1.500 13h-9z" fill="#d9a05c" />
          </Man>
          <Ban x={30} y={92} free pole={144} />
        </>
      ) : (
        <>
          <Duck x={158} y={128} fill="#d7dade" wing="#b4b8bf" sad />
          <Duck x={206} y={133} s={1.100} fill="#c6cad0" wing="#a3a8b0" sad />
          <Duck x={256} y={128} fill="#d7dade" wing="#b4b8bf" sad />
          <Ban x={32} y={84} r={16} free={false} pole={144}>
            <Duck x={-1} y={9} s={0.480} fill={GREY.dark} wing={GREY.roof} />
          </Ban>
          <Shadow free={false} x={82} y={143} r={20} />
          <Man free={false} x={82} y={142} s={1.250} left={[-10, -18]} right={[10, -18]}>
            <path d="M-9-24h18v13H-9z" fill={PAPER} stroke={GREY.dark} />
            <path d="M-6-20.500h12M-6-17.500h12M-6-14.500h7" stroke="#8b8f96" />
          </Man>
        </>
      )}
    </Place>
  );
}

/** A slipper with its toe to the right, standing on its sole. */
const Slipper = ({ x, y, s = 1, flip, fill, turn = 0 }: { x: number; y: number; s?: number; flip?: boolean; fill: string; turn?: number }) => (
  <g transform={`${at(x, y, s, flip)} rotate(${turn})`}>
    <path d="M-11 0q-2-4 1-5h10l3-4q9 0 9 7 0 2-2 2z" fill={fill} />
    <path d="M-10-5h10l3-4q-9-1-11 4z" fill={INK} opacity=".35" />
    <path d="M-11.500 0h23v1.800h-23z" fill={INK} opacity=".6" />
    <circle cx="7" cy="-8.500" r="2.500" fill={PAPER} />
  </g>
);

function SchoolSlippers({ free }: Free) {
  const c = tone(free);
  const bright = ["#b3202c", "#3f7d6e", "#f0b63c", "#4f6b8c", ORANGE, "#8f4a78"];
  return (
    <Place free={free} sun={[186, 30]}>
      <House free={free} x={14} y={122} w={78} h={82} cols={3} rows={3} lit={[1, 3, 8]} />
      <House free={free} x={262} y={122} w={84} h={70} cols={3} rows={2} fill={c.wall2} lit={[0, 4]} />
      {free ? (
        <>
          {/* the slippers hang across the yard */}
          <path d="M92 52Q178 96 262 62" stroke={c.dark} strokeWidth="1.600" fill="none" />
          {bright.map((fill, i) => {
            const k = (i + 0.700) / 6.300;
            const y = (1 - k) ** 2 * 52 + 2 * k * (1 - k) * 96 + k * k * 62;
            return <Slipper key={fill} x={92 + 170 * k} y={y + 12} turn={i % 2 ? 24 : -18} fill={fill} />;
          })}
          <Shadow free x={128} y={142} r={18} />
          <Man free x={128} y={139} s={1.150} mood="sing" hat="pom" scarf="#f0b63c" left={[-18, -36]} right={[17, -34]} />
          <Shadow free x={226} y={144} r={18} />
          <Man free x={226} y={141} s={1.200} mood="glad" scarf={ORANGE} left={[-18, -34]} right={[18, -38]} />
          <path d="M108 136l-6-5M104 143h-8M248 138l6-6M251 144h8" stroke="#c98a4e" strokeWidth="2.400" strokeLinecap="round" />
        </>
      ) : (
        <>
          {/* the boots are locked behind a counter, the slippers are given out by the pair */}
          <path d="M112 76h72v68h-72z" fill={c.dark} />
          <path d="M116 80h64v18h-64zM116 102h64v18h-64zM116 124h64v18h-64z" fill={c.wall2} />
          {[96, 118, 140].flatMap((y, row) => [130, 151, 170].map((x, i) => <Slipper key={`${x} ${y}`} x={x} y={y} s={0.780} fill={row === 1 && i === 1 ? ORANGE : c.trim} />))}
          <Shadow free={false} x={218} y={143} r={20} />
          <Man free={false} x={218} y={142} s={1.300} left={[-17, -20]} right={[10, -16]}>
            <Slipper x={-19} y={-21} s={0.800} flip fill={c.trim} />
          </Man>
          <Ban x={248} y={64} r={14} free={false} pole={138}>
            <path d="M-7-5v7q0 3 3 3H8q0-5-6-5V-5z" fill={GREY.dark} />
          </Ban>
          <path d="M262 142l3-11h7v7q8 0 8 4zM286 142l3-11h7v7q8 0 8 4zM310 142l3-11h7v7q8 0 8 4z" fill={c.roof} />
        </>
      )}
    </Place>
  );
}

const SCENES: Record<string, (props: Free) => ReactNode> = {
  "school-pond": SchoolPond,
  "school-tapkino": SchoolSlippers,
  "friend-szczepin": Szczepin,
  "friend-popowice": Popowice,
  gadow: Gadow,
  "friend-pilczyce": Pilczyce,
  maslice: Maslice,
  pracze: Pracze,
  lesnica: Lesnica,
  "nowy-dwor": NowyDwor,
  zerniki: Zerniki,
  jerzmanowo: Jerzmanowo,
};

/** The picture of a district, grey or free; nothing for a district without one. */
export function RaidArt({ id, free }: { id: string; free: boolean }) {
  const Scene = SCENES[id] ?? lineScenes[id] ?? quietScenes[id] ?? foodScenes[id];
  if (!Scene) return null;
  return (
    <svg className="bu-art" viewBox="0 0 360 150" aria-hidden="true">
      <Scene free={free} />
    </svg>
  );
}
