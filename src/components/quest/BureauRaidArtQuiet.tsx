import type { ReactNode } from "react";
import { at, Ban, Dog, House, INK, Man, Note, ORANGE, PAPER, Place, RED, Shadow, tone, TREES, type Free } from "./BureauRaidArt";

/**
 * The districts of the department of silence: grey, everything is wrapped and shushed; free,
 * everything sounds. The two files import each other, so nothing here is used before a picture is drawn.
 */

type Spot = readonly [x: number, y: number, s: number];

/** A kid or a grown-up in a woolly hat, singing. */
const Glad = ({ x, y, s = 1, coat, hat, scarf }: { x: number; y: number; s?: number; coat: string; hat: string; scarf: string }) => (
  <>
    <Shadow free x={x} y={y + 2} r={14 * s} />
    <Man free x={x} y={y} s={s} hat="pom" coat={coat} hatFill={hat} scarf={scarf} mood="sing" left={[-16, -42]} right={[17, -34]} />
  </>
);

/** The one on duty: a finger to his lips. */
const Hush = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <>
    <Shadow free={false} x={x} y={y + 2} r={14 * s} />
    <Man free={false} x={x} y={y} s={s} mood="strict" left={[-12, -12]} right={[2, -33]} />
  </>
);

const Notes = ({ spots }: { spots: readonly Spot[] }) => (
  <>
    {spots.map(([x, y, s], i) => (
      <Note key={x} x={x} y={y} s={s} fill={i % 2 ? "#2f6f8c" : RED} />
    ))}
  </>
);

/** Nadodrze: the hammers of the workshops are wrapped in cotton wool. */
function Nadodrze({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} sun={[180, 26]}>
      <House free={free} x={6} y={116} w={96} h={82} cols={4} rows={4} lit={[2, 5, 11]} />
      <House free={free} x={256} y={116} w={98} h={74} cols={4} rows={3} fill={c.near} lit={[1, 6, 9]} />
      {/* the anvil */}
      <path d="M150 128h52l-10 8h-8v8h8v6h-34v-6h8v-8q-12 0-16-8z" fill={c.dark} />
      {/* the hammer: in cotton wool, or ringing */}
      <g transform={free ? "rotate(-24 176 112)" : "rotate(-6 176 112)"}>
        <path d="M172 118l44-34" stroke={free ? "#a5613a" : c.roof} strokeWidth="6" strokeLinecap="round" />
        {free ? <path d="M158 112l22-18 12 14-22 18z" fill="#5b4440" /> : <path d="M160 108q-6-12 8-14 4-12 16-4 14-2 10 12 8 12-8 16-6 12-16 4-14 4-10-14z" fill={PAPER} stroke={c.trim} strokeWidth="1.5" />}
      </g>
      {free ? (
        <>
          <path d="M148 120l-12-8M160 108l-4-13M200 122l13-5" stroke="#fff1c9" strokeWidth="3" strokeLinecap="round" />
          <Shadow free x={232} y={147} r={20} />
          <Man free x={232} y={146} s={1.25} mood="glad" scarf={ORANGE} left={[-16, -34]} right={[13, -16]} />
          <Glad x={104} y={144} s={1} coat={RED} hat="#3f7d6e" scarf={PAPER} />
          <Notes spots={[[132, 82, 1.3], [228, 66, 1.1], [86, 90, 1]]} />
        </>
      ) : (
        <>
          <Hush x={246} y={146} s={1.25} />
          <circle cx="112" cy="140" r="7" fill={ORANGE} />
          <path d="M112 140q-10 6-22 4" stroke={ORANGE} strokeWidth="1.6" fill="none" />
        </>
      )}
    </Place>
  );
}

/** Ołbin: the doors of the yard may not bang; somebody stands at each. */
function Olbin({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} sun={[186, 22]}>
      <path d="M0 40h360v86H0z" fill={c.wall2} />
      <path d="M0 36h360v6H0z" fill={c.roof} />
      {[36, 148, 260].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 126V72q32-24 64 0v54z`} fill={c.trim} />
          <path d={`M${x + 8} 126V76q24-16 48 0v50z`} fill={free ? "#ffe08a" : c.dark} />
          {free ? (
            // flung wide open
            <path d={`M${x + 8} 76l-16 8v48l16-6z`} fill={["#9c4434", "#3f7d6e", "#2f6f8c"][i]} />
          ) : (
            <>
              <path d={`M${x + 8} 126V76q24-16 48 0v50z`} fill={c.roof} />
              <path d={`M${x + 4} 96h56v10h-56z`} fill={c.shade} />
              <circle cx={x + 48} cy="112" r="3" fill={i === 1 ? ORANGE : c.trim} />
            </>
          )}
        </g>
      ))}
      {free ? (
        <>
          <Glad x={120} y={144} s={1.05} coat="#8a5a9a" hat={ORANGE} scarf={PAPER} />
          <Glad x={234} y={146} s={0.95} coat="#2f6f8c" hat={RED} scarf="#f0b63c" />
          <path d="M22 66l-12-5M20 88l-13 2M338 70l12-6M340 92l13 1" stroke="#fff1c9" strokeWidth="3" strokeLinecap="round" />
          <Notes spots={[[124, 58, 1.2], [232, 62, 1]]} />
        </>
      ) : (
        <>
          <Hush x={122} y={146} s={1.15} />
          <Hush x={234} y={146} s={1.15} />
          <Ban x={336} y={62} r={13} free={false}>
            <path d="M-4-6h8v12h-8zM2 0h0" stroke={INK} strokeWidth="2" fill="none" />
          </Ban>
        </>
      )}
    </Place>
  );
}

/** A small car; the origin is on the road under its middle. */
const Car = ({ x, y, fill, free }: Free & { x: number; y: number; fill: string }) => (
  <g transform={at(x, y)}>
    <path d="M-30-6v-12h12l8-12h24l10 12h10v12z" fill={fill} />
    <path d="M-8-27h8v9h-13zM4-27h9l7 9H4z" fill={tone(free).glass} />
    <circle cx="-17" cy="-5" r="6" fill={INK} />
    <circle cx="19" cy="-5" r="6" fill={INK} />
  </g>
);

/** Grunwald: nobody may hoot, so the cars are pushed by hand. */
function Grunwald({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} sun={[50, 30]}>
      <House free={free} x={130} y={112} w={100} h={72} cols={5} rows={3} lit={[0, 3, 7, 9, 13]} />
      <path d="M0 126h360v24H0z" fill={c.shade} />
      <path d="M0 140h360" stroke={c.snow} strokeWidth="2" strokeDasharray="14 10" />
      <Car free={free} x={66} y={144} fill={free ? RED : c.dark} />
      <Car free={free} x={186} y={144} fill={free ? "#2f6f8c" : c.roof} />
      <Car free={free} x={306} y={144} fill={free ? "#f0b63c" : c.dark} />
      {free ? (
        <>
          <g stroke={INK} strokeWidth="2" strokeLinecap="round" fill="none">
            <path d="M103 122l9-5M104 130h11M223 122l9-5M224 130h11M262 122l-9-5M261 130h-11" />
          </g>
          <Notes spots={[[96, 84, 1.3], [250, 74, 1.4], [320, 92, 1]]} />
          <Glad x={126} y={122} s={0.9} coat="#3f7d6e" hat={ORANGE} scarf={PAPER} />
          <Glad x={250} y={122} s={0.9} coat={RED} hat="#8a5a9a" scarf="#f0b63c" />
        </>
      ) : (
        <>
          <Shadow free={false} x={26} y={146} r={14} />
          <Man free={false} x={26} y={144} mood="sad" left={[6, -26]} right={[16, -22]} />
          <Hush x={248} y={122} s={0.95} />
          <Ban x={116} y={92} r={13} pole={124} free={false}>
            <path d="M-6-2h4l6-4v12l-6-4h-4z" fill={INK} />
          </Ban>
          <circle cx="205" cy="119" r="3" fill={ORANGE} />
        </>
      )}
    </Place>
  );
}

/** Kleczków: the trains go on tiptoe. */
function Kleczkow({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} far={TREES} sun={[300, 28]}>
      <path d="M0 140h360" stroke={c.dark} strokeWidth="4" />
      <path d="M8 144h344" stroke={c.roof} strokeWidth="6" strokeDasharray="6 12" />
      <g transform={free ? "translate(0 0)" : "translate(0 -4)"}>
        {/* carriages and the engine */}
        {[30, 112].map((x) => (
          <g key={x}>
            <path d={`M${x} 130V94q0-6 6-6h64q6 0 6 6v36z`} fill={free ? "#3f7d6e" : c.near} />
            <path d={`M${x + 8} 96h16v14h-16zM${x + 30} 96h16v14h-16zM${x + 52} 96h16v14h-16z`} fill={c.glass} />
          </g>
        ))}
        <path d="M196 130V92h40V74h34v56z" fill={free ? RED : c.dark} />
        <path d="M242 82h20v16h-20z" fill={c.glass} />
        <path d="M204 92V76h-4v-6h20v6h-4v16z" fill={free ? "#5b4440" : c.roof} />
        {[46, 90, 128, 172, 214, 252].map((x) => (
          <g key={x}>
            <circle cx={x} cy="132" r="7" fill={INK} />
            {free ? null : <path d={`M${x - 9} 138q9-6 18 0z`} fill={PAPER} />}
          </g>
        ))}
      </g>
      {free ? (
        <>
          <g fill={PAPER}>
            <circle cx="210" cy="56" r="9" />
            <circle cx="192" cy="40" r="13" />
            <circle cx="168" cy="24" r="16" />
          </g>
          <path d="M276 82l16-8M278 96h18M276 110l16 8" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <Glad x={318} y={146} s={1.1} coat="#2f6f8c" hat={ORANGE} scarf={PAPER} />
          <Notes spots={[[306, 58, 1.4], [70, 62, 1.1]]} />
        </>
      ) : (
        <>
          <Hush x={318} y={146} s={1.2} />
          <path d="M22 80q-8 4 0 8M300 76q8 4 0 8" stroke={c.dark} strokeWidth="1.6" fill="none" />
          <circle cx="252" cy="68" r="4" fill={ORANGE} />
        </>
      )}
    </Place>
  );
}

/** A giraffe, the origin at its feet; in grey it wears a scarf round the muzzle. */
const Giraffe = ({ x, free }: Free & { x: number }) => (
  <g transform={at(x, 144)}>
    <path d="M-22 0v-34M-10 0v-34M8 0v-34M20 0v-34" stroke={free ? "#c98a35" : "#7b8088"} strokeWidth="5" />
    <path d="M-28-52h44l8-60h14l-6 76h-58z" fill={free ? "#f0b63c" : "#9a9fa8"} />
    <path d="M22-116q-2-12 12-12l18 8-2 10-22 2z" fill={free ? "#f0b63c" : "#9a9fa8"} />
    <path d="M28-126v-9M36-127v-9" stroke={free ? "#8d5a38" : "#565b64"} strokeWidth="3" />
    <circle cx="33" cy="-119" r="2" fill={INK} />
    <path d="M-16-46h8v8h-8zM2-48h9v9H2zM14-70h7v10h-7zM18-96h6v10h-6z" fill={free ? "#a5613a" : "#6d7178"} />
    {free ? <path d="M50-112q6 6 12 0" stroke={INK} strokeWidth="2" fill="none" /> : <path d="M38-118l16 2v10l-18 1z" fill={ORANGE} />}
  </g>
);

/** Biskupin: in the zoo every muzzle is wrapped in a scarf. */
function Biskupin({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} far={TREES} sun={[180, 26]}>
      <Giraffe free={free} x={84} />
      {/* a duck and two penguins */}
      {[200, 232].map((x) => (
        <g key={x} transform={at(x, 144)}>
          <path d="M-12-6q-4-34 12-36t12 36z" fill={free ? "#2c3550" : c.dark} />
          <ellipse cy="-14" rx="7" ry="11" fill={PAPER} />
          <circle cx="-3" cy="-33" r="1.8" fill={PAPER} />
          <circle cx="3" cy="-33" r="1.8" fill={PAPER} />
          {free ? <path d="M-5-27h10l-5 9z" fill={ORANGE} /> : <path d="M-9-30h18v7h-18z" fill={c.trim} />}
          <path d="M-9-4h7M2-4h7" stroke={ORANGE} strokeWidth="3" />
        </g>
      ))}
      {free ? (
        <>
          <Glad x={292} y={144} s={1.15} coat={RED} hat="#3f7d6e" scarf={PAPER} />
          <Notes spots={[[156, 46, 1.3], [216, 70, 1.1], [254, 82, 1]]} />
        </>
      ) : (
        <>
          <Hush x={298} y={144} s={1.25} />
          <path d="M14 144V70M40 144V70M172 144V70M262 144V70M346 144V70" stroke={c.dark} strokeWidth="3" />
          <path d="M14 80h332" stroke={c.dark} strokeWidth="2" />
        </>
      )}
    </Place>
  );
}

/** Zalesie: the whistles of the coaches are sealed with wax. */
function Zalesie({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} far={TREES} sun={[60, 28]}>
      {/* the goal */}
      <path d="M36 132V72h96v60" stroke={free ? PAPER : c.trim} strokeWidth="5" fill="none" />
      <path d="M40 84h88M40 98h88M40 112h88M58 74v56M84 74v56M110 74v56" stroke={c.shade} strokeWidth="1.4" />
      {free ? (
        <>
          <circle cx="112" cy="94" r="9" fill={PAPER} stroke={INK} strokeWidth="1.6" />
          <Shadow free x={230} y={147} r={22} />
          <Man free x={230} y={146} s={1.4} mood="sing" scarf={ORANGE} left={[-16, -38]} right={[6, -33]}>
            <path d="M2-36h14v7H6q-4-1-4-4z" fill="#c9a24a" />
          </Man>
          <path d="M266 84l14-6M268 96h16M266 108l14 6" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <Glad x={170} y={144} s={0.95} coat="#2f6f8c" hat={ORANGE} scarf={PAPER} />
          <Glad x={310} y={142} s={0.95} coat="#8a5a9a" hat="#3f7d6e" scarf="#f0b63c" />
          <Notes spots={[[196, 54, 1.2], [318, 66, 1]]} />
        </>
      ) : (
        <>
          <circle cx="84" cy="136" r="8" fill={c.wall} stroke={c.dark} strokeWidth="1.6" />
          <Shadow free={false} x={230} y={147} r={22} />
          <Man free={false} x={230} y={146} s={1.4} mood="sad" left={[-12, -12]} right={[9, -26]}>
            <path d="M6-30h13v7H9z" fill={c.trim} />
            <circle cx="18" cy="-26" r="4" fill={RED} />
          </Man>
          <Hush x={312} y={142} s={1.05} />
          <path d="M170 140V96" stroke={c.dark} strokeWidth="3" />
          <path d="M152 78h36v22h-36z" fill={PAPER} />
          <path d="M158 86h24M158 92h16" stroke={c.dark} strokeWidth="2" />
        </>
      )}
    </Place>
  );
}

/** A bee; in grey it has a plaster on its mouth. */
const Bee = ({ x, y, free }: Free & { x: number; y: number }) => (
  <g transform={at(x, y)}>
    <ellipse cx="-3" cy="-7" rx="5" ry="7" fill={PAPER} opacity=".85" />
    <ellipse cx="5" cy="-7" rx="4" ry="6" fill={PAPER} opacity=".85" />
    <ellipse rx="10" ry="7" fill={free ? "#f0b63c" : "#a3a8b0"} />
    <path d="M-3-6v12M3-6v12" stroke={INK} strokeWidth="2.4" />
    <circle cx="8" cy="-2" r="1.4" fill={INK} />
    {free ? null : <path d="M6 1h8v4H6z" fill={PAPER} stroke={INK} strokeWidth=".6" />}
  </g>
);

/** Strachocin: the bees must buzz to themselves. */
function Strachocin({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} far={TREES} sun={[180, 24]}>
      {[34, 90, 146].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 140v-34h40v34z`} fill={free ? ["#e8a25f", "#3f7d6e", "#cf7f4e"][i] : c.wall} />
          <path d={`M${x - 5} 106l25-16 25 16z`} fill={c.roof} />
          <path d={`M${x + 12} 122h16v4h-16z`} fill={INK} />
        </g>
      ))}
      {free ? (
        <>
          <path d="M64 92q26-52 64-24t68-4 64 10" stroke={PAPER} strokeWidth="1.6" strokeDasharray="4 5" fill="none" />
          {([[70, 72], [128, 56], [180, 74], [236, 52]] as const).map(([x, y]) => (
            <Bee key={x} free x={x} y={y} />
          ))}
          <Glad x={274} y={144} s={1.2} coat="#2f6f8c" hat={ORANGE} scarf={PAPER} />
          <Notes spots={[[316, 62, 1.3], [98, 44, 1]]} />
        </>
      ) : (
        <>
          {[54, 110, 166].map((x) => (
            <Bee key={x} free={false} x={x} y={84} />
          ))}
          <Hush x={268} y={144} s={1.3} />
          <circle cx="212" cy="138" r="6" fill={ORANGE} />
        </>
      )}
    </Place>
  );
}

/** Psie Pole: the dogs bark from a paper. */
function PsiePole({ free }: Free) {
  const c = tone(free);
  const paper = (x: number): ReactNode => (
    <g>
      <path d={`M${x} 100h22v28h-22z`} fill={PAPER} stroke={c.dark} strokeWidth="1.2" />
      <path d={`M${x + 4} 107h14M${x + 4} 113h14M${x + 4} 119h9`} stroke={c.dark} strokeWidth="1.6" />
    </g>
  );
  return (
    <Place free={free} sun={[300, 28]}>
      <House free={free} x={8} y={114} w={80} h={62} cols={4} rows={3} lit={[0, 6, 11]} />
      {free ? (
        <>
          <Dog x={104} y={142} s={1.5} fill="#a5613a" ear="#5b3a28" howl collar={RED} />
          <Dog x={176} y={140} s={1.2} fill="#f3ede0" ear="#c9a27a" run collar="#2f6f8c" />
          <Dog x={300} y={142} s={1.5} flip fill="#5b4440" ear={INK} howl collar={ORANGE} />
          <Glad x={236} y={144} s={1} coat="#3f7d6e" hat={ORANGE} scarf={PAPER} />
          <Notes spots={[[130, 70, 1.4], [266, 66, 1.2], [202, 96, 1]]} />
        </>
      ) : (
        <>
          <Dog x={108} y={142} s={1.5} fill="#7b8088" ear={c.dark} />
          {paper(132)}
          <Dog x={300} y={142} s={1.5} flip fill="#9a9fa8" ear={c.dark} collar={ORANGE} />
          {paper(254)}
          <Hush x={200} y={144} s={1.2} />
          <Ban x={340} y={66} r={13} pole={120} free={false}>
            <path d="M-6 4v-6l4-5h6l3 4v3l-5 1-2 3z" fill={INK} />
          </Ban>
        </>
      )}
    </Place>
  );
}

export const quietScenes: Record<string, (props: Free) => ReactNode> = {
  "friend-nadodrze": Nadodrze,
  olbin: Olbin,
  "friend-grunwald": Grunwald,
  kleczkow: Kleczkow,
  "friend-biskupin": Biskupin,
  "friend-zalesie": Zalesie,
  strachocin: Strachocin,
  "psie-pole": PsiePole,
};
