import type { ReactNode } from "react";
import { at, Ban, Dog, House, INK, Man, ORANGE, PAPER, Place, RED, Shadow, tone, type Free } from "./BureauRaidArt";

/**
 * The districts of the department of the right food: grey, everybody gets porridge; free,
 * the food is back. The two files import each other, so nothing here is used before a picture is drawn.
 */

const CRUST = "#c9813f";

const Glad = ({ x, y, s = 1, coat, hat, scarf, left = [-16, -38], right = [16, -38], children }: { x: number; y: number; s?: number; coat: string; hat: string; scarf: string; left?: [number, number]; right?: [number, number]; children?: ReactNode }) => (
  <>
    <Shadow free x={x} y={y + 2} r={14 * s} />
    <Man free x={x} y={y} s={s} hat="pom" coat={coat} hatFill={hat} scarf={scarf} mood="glad" left={left} right={right}>
      {children}
    </Man>
  </>
);

/** The one on duty, with a hungry look. */
const Duty = ({ x, y, s = 1, mood = "strict", left = [-14, -16], right = [15, -20], flip }: { x: number; y: number; s?: number; mood?: "strict" | "sad" | "bored"; left?: [number, number]; right?: [number, number]; flip?: boolean }) => (
  <>
    <Shadow free={false} x={x} y={y + 2} r={14 * s} />
    <Man free={false} x={x} y={y} s={s} mood={mood} left={left} right={right} flip={flip} />
  </>
);

/** A grey bowl of porridge. */
const Porridge = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={at(x, y, s)}>
    <path d="M-11-8h22q-2 9-11 9t-11-9z" fill="#c9ccd1" stroke="#6d7178" strokeWidth="1.2" />
    <ellipse cy="-8" rx="11" ry="2.8" fill="#a3a8b0" />
  </g>
);

/** A doughnut without a hole, iced. */
const Bun = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={at(x, y, s)}>
    <ellipse rx="9" ry="7" fill={CRUST} />
    <path d="M-8.6-1.5q1-6 8.6-6t8.6 6q-3 3-5 0t-5 1-4-1-3.2 0z" fill="#f6dbe4" />
  </g>
);

const Steam = ({ x, y }: { x: number; y: number }) => <path d={`M${x} ${y}q-7-8 0-15t0-15M${x + 12} ${y - 2}q-6-7 0-13t0-13`} stroke="#fff6e6" strokeWidth="2.6" strokeLinecap="round" fill="none" />;

/** Tarnogaj: one porridge in every window; the smells are caught with a net. */
function Tarnogaj({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} sun={[180, 26]}>
      <House free={free} x={8} y={116} w={120} h={84} cols={4} rows={3} lit={[1, 6, 8]} />
      <House free={free} x={236} y={116} w={116} h={72} cols={4} rows={3} fill={c.near} lit={[2, 5, 9]} />
      {free ? (
        <>
          <Steam x={52} y={62} />
          <Steam x={272} y={66} />
          {/* the pan of onions */}
          <path d="M152 126h56l-6 14h-44z" fill="#4b4f56" />
          <path d="M208 129h24" stroke="#4b4f56" strokeWidth="5" strokeLinecap="round" />
          <path d="M160 126q4-9 11-1 5-10 12 0 7-9 14 1z" fill={ORANGE} />
          <Steam x={172} y={112} />
          <Glad x={128} y={146} s={1.2} coat={RED} hat="#3f7d6e" scarf={PAPER} />
          <Glad x={262} y={146} s={1} coat="#3f7d6e" hat={ORANGE} scarf={RED} />
        </>
      ) : (
        <>
          {[40, 68, 96].map((x) => (
            <Porridge key={x} x={x} y={88} s={0.8} />
          ))}
          <Duty x={180} y={146} s={1.3} right={[20, -40]} />
          <path d="M206 94l24-44" stroke={c.dark} strokeWidth="3" />
          <ellipse cx="236" cy="42" rx="14" ry="10" fill="none" stroke={c.dark} strokeWidth="2.5" />
          <path d="M224 46q4 24 14 22t12-24" fill="#dfe1e4" opacity=".7" />
          <circle cx="237" cy="55" r="3.5" fill={ORANGE} />
          <Ban x={320} y={78} r={12} pole={120} free={false}>
            <path d="M-6 3h12M-4-1q-3-3 0-6M3-1q-3-3 0-6" stroke={INK} strokeWidth="2" fill="none" />
          </Ban>
        </>
      )}
    </Place>
  );
}

/** Księże: the allotments are under tarpaulin, the carrot is too bright. */
function Ksieze({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} sun={[60, 28]}>
      <House free={free} x={260} y={114} w={82} h={48} cols={3} rows={2} lit={[1, 4]} />
      {free ? (
        <>
          <path d="M24 148l20-30h214l20 30z" fill="#6b4a33" />
          {[60, 98, 136, 174, 212, 244].map((x, i) => (
            <g key={x} transform={at(x, 132 + (i % 2) * 6)}>
              <path d="M0-4q-14-16-8-22 6 4 8 18 2-22 8-20 4 8-6 22 16-14 17-6-4 8-17 9z" fill="#4f8a4a" />
              <path d="M-7-3q7-5 14 0l-7 17z" fill={ORANGE} />
            </g>
          ))}
          <Glad x={300} y={146} s={1.2} coat="#2f5478" hat={RED} scarf={ORANGE} left={[-22, -46]}>
            <path d="M-22-46l-8 24" stroke={ORANGE} strokeWidth="7" strokeLinecap="round" />
          </Glad>
        </>
      ) : (
        <>
          <path d="M24 148l20-28q20-12 44-4 26-14 52-2 30-14 58 0 34-12 60 6l20 28z" fill={c.near} />
          <path d="M88 116l-6 32M140 114l2 34M198 114l8 34" stroke={c.dark} strokeWidth="1.5" opacity=".6" />
          {[40, 88, 150, 214, 268].map((x) => (
            <ellipse key={x} cx={x} cy="143" rx="10" ry="6" fill={c.roof} />
          ))}
          <path d="M254 140l13-4-6 8z" fill={ORANGE} />
          <Duty x={306} y={146} s={1.3} mood="bored" />
        </>
      )}
    </Place>
  );
}

/** A cow looking left; y is the ground. */
const Cow = ({ x, y, s = 1, fill, spot }: { x: number; y: number; s?: number; fill: string; spot: string }) => (
  <g transform={at(x, y, s)}>
    <path d="M-20-20v20M-8-18v18M14-18v18M26-20v20" stroke={spot} strokeWidth="5" strokeLinecap="round" />
    <path d="M-26-38q26-8 58 0 6 14 0 22-28 8-56 0z" fill={fill} />
    <path d="M-6-40q14 0 12 12t-16 6zM18-22q8-8 14-4v10z" fill={spot} />
    <path d="M-26-42q-18-4-20 14 0 8 9 8t13-8z" fill={fill} />
    <ellipse cx="-42" cy="-23" rx="7" ry="5" fill="#e3b9ad" />
    <path d="M-40-41l-4-8M-28-42l4-8" stroke={spot} strokeWidth="3" strokeLinecap="round" />
    <circle cx="-36" cy="-34" r="2" fill={INK} />
  </g>
);

/** Bieńkowice: cows eat by coupon, the milk comes by the timetable. */
function Bienkowice({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} sun={[190, 24]}>
      <path d="M14 116V76l34-22 34 22v40z" fill={c.wall2} />
      <path d="M10 78l38-26 38 26-4 5-34-22-34 22z" fill={c.roof} />
      <path d="M36 116V92h24v24z" fill={c.dark} />
      <Cow x={158} y={144} fill={free ? "#fff4df" : c.trim} spot={free ? "#8a4b2c" : c.roof} />
      <Cow x={272} y={140} s={0.85} fill={free ? "#e8a25f" : c.near} spot={free ? "#5b4440" : c.dark} />
      {free ? (
        <>
          {/* the jug, with a thick skin of foam */}
          <path d="M318 148v-26q0-5 4-7h16q4 2 4 7v26z" fill="#c9d3dc" />
          <path d="M320 115q-4-9 5-9 4-8 11-3 9-1 6 8 2 4-4 4z" fill="#fff" />
          <Glad x={220} y={146} s={1.1} coat="#3f7d6e" hat={RED} scarf={PAPER} />
        </>
      ) : (
        <>
          <Duty x={212} y={146} s={1.25} right={[18, -30]} />
          <path d="M232 100h16v12h-16z" fill={PAPER} stroke={RED} strokeWidth="1.4" />
          <path d="M235 104h10M235 108h7" stroke={INK} strokeWidth="1.3" />
          <circle cx="328" cy="78" r="17" fill={PAPER} stroke={c.dark} strokeWidth="3" />
          <path d="M328 78V67M328 78l8 4" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M328 95v25" stroke={c.dark} strokeWidth="3.4" />
          <circle cx="163" cy="100" r="3" fill={ORANGE} />
        </>
      )}
    </Place>
  );
}

/** Jagodno: every berry is counted. */
function Jagodno({ free }: Free) {
  const c = tone(free);
  const bush = (x: number, y: number) => (
    <g key={x} transform={at(x, y)}>
      <path d="M-30 0q-12-16 4-24-2-18 18-16 8-14 24-2 20-2 14 18 14 12 0 24z" fill={free ? "#4f8a4a" : c.roof} />
      {[-18, -6, 8, 18, -12, 4, 14].map((dx, i) => (
        <circle key={i} cx={dx} cy={-10 - ((i * 11) % 22)} r="3.4" fill={free ? (i % 3 ? RED : "#6b3f8f") : c.trim} />
      ))}
    </g>
  );
  return (
    <Place free={free} sun={[176, 22]}>
      <House free={free} x={146} y={114} w={66} h={56} cols={3} rows={2} lit={[0, 5]} />
      {bush(62, 140)}
      {bush(292, 140)}
      {free ? (
        <>
          <Glad x={146} y={147} s={1.15} coat={RED} hat="#3f7d6e" scarf={ORANGE} left={[-6, -34]} right={[6, -34]}>
            <circle cx="-3" cy="-36" r="3" fill={RED} />
            <circle cx="3" cy="-37" r="3" fill="#6b3f8f" />
          </Glad>
          <Dog x={224} y={146} s={0.9} fill="#c98a4b" ear="#8a552c" run />
        </>
      ) : (
        <>
          {[126, 232].map((x, i) => (
            <g key={x}>
              <path d={`M${x - 14} 134h28v5h-28zM${x - 11} 139v10M${x + 11} 139v10`} fill={c.dark} stroke={c.dark} strokeWidth="2.5" />
              <Duty x={x} y={132} mood="bored" left={[-9, -14]} right={[9, -14]} flip={i === 1} />
              <path d={`M${x - 9} 116h18v8h-18z`} fill={PAPER} stroke={c.roof} />
            </g>
          ))}
          <circle cx="180" cy="142" r="3.4" fill={ORANGE} />
        </>
      )}
    </Place>
  );
}

/** Huby: the bakery is locked from the inside. */
function Huby({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} sun={[316, 24]}>
      <path d="M70 120V42h184v78z" fill={c.wall} />
      <path d="M64 36h196v8H64z" fill={c.roof} />
      {/* the sign: a pretzel */}
      <path d="M162 66C152 76 134 70 138 58s20-10 24 2c4-12 28-14 24-2s-14 18-24 8M154 50l22 22M170 50l-22 22" stroke={free ? CRUST : c.near} strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M86 76h76v34H86z" fill={c.glass} />
      <path d="M188 120V74h40v46z" fill={c.dark} />
      {free ? (
        <>
          {[100, 124, 148].map((x) => (
            <Bun key={x} x={x} y={100} s={1.2} />
          ))}
          <path d="M228 74l16 8v44l-16-6z" fill={c.roof} />
          <Glad x={266} y={146} s={1.15} coat={RED} hat="#3f7d6e" scarf={PAPER} />
          <Glad x={298} y={147} s={1} coat="#2f5478" hat={ORANGE} scarf={RED} />
          <Glad x={328} y={146} s={1.1} coat="#3f7d6e" hat={RED} scarf={ORANGE} />
        </>
      ) : (
        <>
          <path d="M86 92h76M112 76v34M138 76v34" stroke={c.dark} strokeWidth="2.5" />
          <Duty x={124} y={112} s={0.95} left={[-6, -30]} right={[6, -30]} />
          <path d="M86 110h76v10H86z" fill={c.wall} />
          <circle cx="127" cy="84" r="2.4" fill={ORANGE} />
          <path d="M186 92l44 8M186 108l44-8" stroke={c.trim} strokeWidth="4" />
          <Ban x={306} y={96} r={13} pole={140} free={false}>
            <circle r="5" fill={INK} />
          </Ban>
        </>
      )}
    </Place>
  );
}

/** Gaj: the sandwiches are searched on every bench. */
function Gaj({ free }: Free) {
  const c = tone(free);
  const bench = (x: number) => <path d={`M${x - 46} 116h92v5h-92zM${x - 46} 128h92v6h-92zM${x - 38} 134v13M${x + 38} 134v13`} fill={free ? "#a5613a" : c.roof} stroke={free ? "#a5613a" : c.roof} strokeWidth="2.5" />;
  const sandwich = (x: number, y: number, s = 1) => (
    <g transform={at(x, y, s)}>
      <path d="M-14 0q0-12 14-12t14 12z" fill={CRUST} />
      <path d="M-15 0h30v5h-30z" fill="#d4576a" />
      <path d="M-15 5h30l-3 5h-24z" fill={CRUST} />
      <path d="M-16 0q4 5 8 0t8 0 8 0 8 0" stroke="#4f8a4a" strokeWidth="2.5" fill="none" />
    </g>
  );
  return (
    <Place free={free} sun={[180, 24]}>
      <House free={free} x={14} y={104} w={72} h={56} cols={3} rows={2} lit={[2, 3]} />
      <House free={free} x={272} y={104} w={74} h={48} cols={3} rows={2} fill={c.near} lit={[1, 5]} />
      {bench(180)}
      {free ? (
        <>
          <Glad x={156} y={140} s={1.1} coat={RED} hat="#3f7d6e" scarf={PAPER} left={[-14, -30]} right={[14, -30]} />
          {sandwich(156, 119, 1)}
          <Glad x={214} y={140} s={1} coat="#2f5478" hat={ORANGE} scarf={RED} />
          {sandwich(262, 110, 1.1)}
        </>
      ) : (
        <>
          <Duty x={142} y={146} s={1.3} mood="sad" right={[20, -28]} />
          {sandwich(180, 108, 1.1)}
          <path d="M168 118q12 9 26 0" stroke="#d4576a" strokeWidth="4" fill="none" />
          <Man free={false} x={222} y={140} s={1} mood="sad" hat="pom" left={[-12, -14]} right={[12, -14]} />
          <path d="M160 117h10" stroke={ORANGE} strokeWidth="5" strokeLinecap="round" />
        </>
      )}
    </Place>
  );
}

/** Wojszyce: every confectioner's is now «eating point number one». */
function Wojszyce({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} sun={[180, 20]}>
      {[14, 132, 250].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 118V48h96v70z`} fill={i === 1 ? c.wall2 : c.wall} />
          <path d={`M${x + 12} 78h44v30h-44z`} fill={c.glass} />
          <path d={`M${x + 66} 118V80h20v38z`} fill={c.dark} />
          {free ? (
            <>
              <path d={`M${x - 2} 56h100l-6 14q-6 8-13 0-6 8-13 0-7 8-13 0-7 8-13 0-6 8-13 0-7 8-13 0-6 8-10 0z`} fill={[RED, "#3f7d6e", "#6b3f8f"][i]} />
              <path transform={at(x + 48, 38, 0.6)} d="M0 8C-10 18-28 12-24 0S-4-10 0 2C4-10 28-12 24 0S10 18 0 8M-8-8l22 22M8-8l-22 22" stroke={CRUST} strokeWidth="6" strokeLinecap="round" fill="none" />
              <Bun x={x + 25} y={100} />
              <Bun x={x + 44} y={100} />
            </>
          ) : (
            <>
              <path d={`M${x + 10} 54h76v17h-76z`} fill={c.trim} />
              <path d={`M${x + 18} 62h32M${x + 56} 62h8`} stroke={c.dark} strokeWidth="3" />
              <path d={`M${x + 73} 57l4-3v17`} stroke={INK} strokeWidth="2.6" fill="none" />
              <Porridge x={x + 34} y={106} />
            </>
          )}
        </g>
      ))}
      {free ? (
        <Glad x={118} y={147} s={1.1} coat="#2f5478" hat={ORANGE} scarf={RED} />
      ) : (
        <>
          {[206, 228, 250].map((x) => (
            <Man key={x} free={false} x={x} y={147} mood="sad" hat="pom" left={[-10, -14]} right={[10, -14]} />
          ))}
          <Duty x={118} y={147} s={1.15} />
          <path d="M325 92h16" stroke={ORANGE} strokeWidth="3" />
        </>
      )}
    </Place>
  );
}

/** Świdnickie: the doughnuts stand in a police line, waiting to be checked for roundness. */
function Swidnickie({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} sun={[50, 26]}>
      <House free={free} x={92} y={112} w={110} h={72} cols={4} rows={3} lit={[0, 6, 11]} />
      <House free={free} x={214} y={112} w={92} h={60} cols={3} rows={2} fill={c.near} lit={[1, 3]} />
      {free ? (
        <>
          {[[30, 134, 1.5], [74, 142, 1.2], [118, 128, 1], [168, 140, 1.7], [222, 130, 1.1], [262, 143, 1.4]].map(([x, y, s]) => (
            <Bun key={x} x={x} y={y} s={s} />
          ))}
          <path d="M46 128q8-8 16-3M190 130q8-9 17-4" stroke="#fff" strokeWidth="2" fill="none" />
          <Glad x={322} y={146} s={1.2} coat={RED} hat="#3f7d6e" scarf={PAPER} />
        </>
      ) : (
        <>
          {[0, 1].map((row) =>
            Array.from({ length: 7 }, (_, i) => (
              <g key={`${row}-${i}`} transform={at(34 + i * 32 + row * 8, 123 + row * 16)}>
                <ellipse rx="10" ry="8" fill={row === 1 && i === 3 ? ORANGE : c.near} stroke={c.dark} strokeWidth="1.2" />
              </g>
            )),
          )}
          <Duty x={288} y={147} s={1.3} left={[-20, -36]} />
          <circle cx="262" cy="100" r="11" fill="none" stroke={c.dark} strokeWidth="3" />
          <Duty x={334} y={146} />
        </>
      )}
    </Place>
  );
}

export const foodScenes: Record<string, (props: Free) => ReactNode> = {
  "friend-tarnogaj": Tarnogaj,
  ksieze: Ksieze,
  bienkowice: Bienkowice,
  jagodno: Jagodno,
  huby: Huby,
  gaj: Gaj,
  wojszyce: Wojszyce,
  "friend-swidnickie": Swidnickie,
};
