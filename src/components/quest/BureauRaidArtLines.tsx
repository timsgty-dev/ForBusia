import type { ReactNode } from "react";
import { at, Ban, House, INK, Man, Note, ORANGE, PAPER, Place, RED, Shadow, tone, TREES, type Free, type Point } from "./BureauRaidArt";

/**
 * The districts of the department of straight lines: grey, everything is ruled; free, everything
 * winds again. The two files import each other, so nothing here is used before a picture is drawn.
 */

/** A kid or a grown-up in a woolly hat, arms up. */
const Glad = ({ x, y, s = 1, coat, hat, scarf }: { x: number; y: number; s?: number; coat: string; hat: string; scarf: string }) => (
  <>
    <Shadow free x={x} y={y + 2} r={14 * s} />
    <Man free x={x} y={y} s={s} hat="pom" coat={coat} hatFill={hat} scarf={scarf} mood="sing" left={[-16, -42]} right={[17, -34]} />
  </>
);

/** Muchobór Mały: the yard in squares, the neighbours stand like draughts and wait for a move. */
function MuchoborMaly({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} sun={[170, 28]}>
      <House free={free} x={6} y={114} w={88} h={84} cols={4} rows={4} lit={[1, 6, 11, 12]} />
      <House free={free} x={266} y={114} w={90} h={70} cols={4} rows={3} fill={c.near} lit={[0, 5, 10]} />
      {free ? (
        <>
          {/* hopscotch, drawn anyhow */}
          <g fill="none" stroke={PAPER} strokeWidth="2.6" strokeLinejoin="round">
            <path d="M108 140l22-3 3-13-21 1zM133 124l24-6 6 12-23 5zM163 130l20 8 10-11-19-7zM193 127l19-13 12 9-16 14zM224 123q4-20 26-12t2 22-28-10z" />
          </g>
          <g transform="rotate(-10 146 128)">
            <Glad x={146} y={122} s={1.05} coat={RED} hat="#3f7d6e" scarf={PAPER} />
          </g>
          <g transform="rotate(12 238 134)">
            <Glad x={238} y={130} s={0.92} coat="#2f6f8c" hat={ORANGE} scarf="#f0b63c" />
          </g>
          <Shadow free x={70} y={143} r={20} />
          <Man free x={70} y={142} s={1.3} mood="glad" scarf={ORANGE} left={[-13, -14]} right={[20, -36]} />
          <path d="M96 95l8-7" stroke={PAPER} strokeWidth="4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <g stroke={c.dark} strokeWidth="1.4" fill="none">
            <path d="M48 116h264M32 130h296M16 146h328" />
            <path d="M96 114l-28 36M140 114l-16 36M184 114v36M228 114l16 36M272 114l28 36" />
          </g>
          {([[112, 129, 0.82], [206, 129, 0.82], [254, 144, 1], [72, 144, 1]] as const).map(([x, y, s], i) => (
            <g key={x}>
              <Shadow free={false} x={x} y={y + 1} r={14 * s} />
              <Man free={false} x={x} y={y} s={s} mood={i % 2 ? "sad" : "bored"} hat={i === 1 ? "pom" : "bowler"} left={[-10, -12]} right={[10, -12]} />
            </g>
          ))}
          {/* the only orange: a ball that rolled across the lines */}
          <circle cx="160" cy="139" r="6.5" fill={ORANGE} />
          <path d="M154.5 137q5.500 4 11-1" stroke={PAPER} strokeWidth="1.400" fill="none" />
          <Ban x={318} y={96} r={13} pole={142} free={false}>
            <path d="M-6 6V-3h9M0-7l4 4-4 4" stroke={INK} strokeWidth="2.400" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Ban>
        </>
      )}
    </Place>
  );
}

/** A tree: clipped into a cube, or round with apples; the origin is at the root. */
function Tree({ x, y, s = 1, free }: Free & { x: number; y: number; s?: number }) {
  const c = tone(free);
  return (
    <g transform={at(x, y, s)}>
      <path d="M-3.500 0v-30h7V0z" fill={free ? "#7c4a30" : c.dark} />
      {free ? (
        <>
          <path d="M-24-42q-8-20 12-24 4-16 22-10 20-2 16 18 8 18-14 22-10 10-22 2-16 2-14-8z" fill="#3f7d6e" />
          {([[-14, -52], [4, -62], [13, -44], [-4, -38]] as Point[]).map(([ax, ay]) => (
            <circle key={ax} cx={ax} cy={ay} r="4.200" fill={RED} />
          ))}
        </>
      ) : (
        <>
          <path d="M-20-66h40v40h-40z" fill={c.roof} />
          <path d="M-20-66h40v5h-40z" fill={c.snow} />
        </>
      )}
    </g>
  );
}

/** Muchobór Wielki: the gardener clips the orchard into cubes. */
function MuchoborWielki({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} far={TREES} sun={[186, 24]}>
      <path d="M0 112h360" stroke={c.wall2} strokeWidth="3" />
      <Tree free={free} x={44} y={124} s={1.05} />
      <Tree free={free} x={116} y={118} s={0.85} />
      <Tree free={free} x={246} y={118} s={0.85} />
      <Tree free={free} x={318} y={126} s={1.1} />
      {free ? (
        <>
          <Shadow free x={182} y={143} r={22} />
          <Man free x={182} y={142} s={1.35} mood="glad" scarf={ORANGE} left={[-12, -16]} right={[16, -34]}>
            <circle cx="17" cy="-37" r="4.600" fill={RED} />
          </Man>
          <Glad x={98} y={140} s={1} coat="#8a5a9a" hat={ORANGE} scarf={PAPER} />
          {/* a basket, full of round ones */}
          <path d="M256 126h32l-5 16h-22z" fill="#a5613a" />
          {[262, 272, 282].map((x) => (
            <circle key={x} cx={x} cy="124" r="5.500" fill={x === 272 ? "#f0b63c" : RED} />
          ))}
        </>
      ) : (
        <>
          {/* the one apple that refused to be square */}
          <circle cx="132" cy="138" r="6" fill={ORANGE} />
          <path d="M132 132q1-4 4-5" stroke={INK} strokeWidth="1.600" fill="none" />
          <Shadow free={false} x={190} y={143} r={22} />
          <Man free={false} x={190} y={142} s={1.4} mood="sad" left={[-6, -22]} right={[20, -30]}>
            {/* shears as long as his arm */}
            <path d="M18-30l22-18M18-30l26-6" stroke="#e4e6e9" strokeWidth="3" strokeLinecap="round" />
            <path d="M18-30l-12 4M18-30l-9 11" stroke={INK} strokeWidth="2.600" strokeLinecap="round" />
          </Man>
          {([[82, 130], [268, 136]] as Point[]).map(([x, y]) => (
            <path key={x} d={`M${x} ${y}h11v11h-11z`} fill={c.roof} />
          ))}
        </>
      )}
    </Place>
  );
}

/** Oporów: the river pulled straight along a rope. */
function Oporow({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} far={TREES} sun={[60, 30]}>
      {free ? (
        <>
          <path d="M150 112q-30 14 20 18t-60 20h110q90-14 10-22t-44-16z" fill={c.water} />
          <path d="M170 120q10 4 22 5M168 138q16 2 30-1" stroke="#dff1ee" strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* the bridge is open */}
          <path d="M112 132q68-52 140 0" stroke="#9c4434" strokeWidth="9" fill="none" />
          <path d="M126 122v-13M150 111v-13M180 106v-13M212 111v-13M238 122v-13M112 119q68-52 140 0" stroke="#7c4a30" strokeWidth="2.600" fill="none" />
          <g transform={at(182, 106, 0.8)}>
            <Man free x={0} y={0} hat="pom" coat={RED} hatFill="#3f7d6e" scarf={PAPER} mood="sing" left={[-16, -40]} right={[16, -40]} />
          </g>
          {/* a paper boat takes every bend */}
          <path d="M150 142h24l-6 7h-12zM156 141l6-12 6 12z" fill={PAPER} />
          <Glad x={60} y={142} s={1.15} coat="#2f6f8c" hat={ORANGE} scarf="#f0b63c" />
          <Shadow free x={306} y={143} r={18} />
          <Man free x={306} y={142} s={1.2} flip mood="glad" scarf={ORANGE} right={[22, -30]}>
            <path d="M20-30L52-66M52-66q2 26-4 40" stroke={INK} strokeWidth="1.400" fill="none" />
          </Man>
        </>
      ) : (
        <>
          {/* banks by the ruler, the waves in ranks */}
          <path d="M0 104h360v40H0z" fill={c.water} />
          <path d="M0 104h360M0 144h360" stroke={c.snow} strokeWidth="4" />
          {[112, 124, 136].map((y) => (
            <path key={y} d={Array.from({ length: 12 }, (_, i) => `M${8 + i * 30} ${y}q5-4 10 0t10 0`).join("")} stroke="#e4e9ee" strokeWidth="1.800" fill="none" strokeLinecap="round" />
          ))}
          {/* the rope on its pegs, with little flags */}
          <path d="M14 98h332" stroke={ORANGE} strokeWidth="2.400" />
          {[14, 130, 346].map((x) => (
            <path key={x} d={`M${x} 108v-16`} stroke={INK} strokeWidth="3.400" />
          ))}
          {[52, 92, 168, 310].map((x) => (
            <path key={x} d={`M${x} 98h10l-5 9z`} fill={ORANGE} />
          ))}
          {/* a fish made to swim in line */}
          {[150, 182, 214].map((x) => (
            <path key={x} d={`M${x} 130q8-9 18 0-10 9-18 0zM${x} 130l-7-6v12z`} fill={c.trim} />
          ))}
          {/* the bridge, shut with a chain */}
          <path d="M232 146V112q34-28 68 0v34h-10v-26q-24-18-48 0v26z" fill={c.roof} />
          <path d="M232 112q34-28 68 0" stroke={c.snow} strokeWidth="3" fill="none" />
          <path d="M232 106q34 18 68 0" stroke={INK} strokeWidth="2.400" strokeDasharray="4 3" fill="none" />
          <path d="M259 112h14v12h-14z" fill={INK} />
          <path d="M261.500 112v-4q4.500-5 9 0v4" stroke={INK} strokeWidth="2" fill="none" />
          <Shadow free={false} x={76} y={148} r={22} />
          <Man free={false} x={76} y={147} s={1.35} left={[-14, -20]} right={[20, -30]}>
            <path d="M20-30l24 2" stroke={ORANGE} strokeWidth="2.400" />
          </Man>
          <Ban x={322} y={82} r={12} pole={118} free={false}>
            <path d="M-7 0q3.500-6 7 0t7 0" stroke={INK} strokeWidth="2.200" fill="none" />
          </Ban>
        </>
      )}
    </Place>
  );
}

/** A spruce; the origin is at the root. */
const Spruce = ({ x, y, s = 1, free }: Free & { x: number; y: number; s?: number }) => (
  <g transform={at(x, y, s)}>
    <path d="M-3 0v-10h6V0z" fill={free ? "#7c4a30" : tone(free).dark} />
    <path d="M-20-8L0-34l20 26zM-16-24L0-48l16 24zM-11-39L0-60l11 21z" fill={free ? "#3f7d6e" : "#777c85"} />
  </g>
);

/** Grabiszyn: one straight path in the park, and it ends at a fence. */
function Grabiszyn({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} far={TREES} sun={[180, 26]}>
      {free ? (
        <>
          <path d="M150 150q-60-18 4-26t-30-14h22q70 6 16 16t24 24z" fill={c.shade} />
          <path d="M190 128q50-2 40-16h18q20 22-50 26z" fill={c.shade} />
        </>
      ) : (
        <path d="M150 150l16-38h28l16 38z" fill={c.shade} />
      )}
      {([[32, 130, 1], [76, 118, 0.8], [112, 126, 0.95], [260, 122, 0.9], [298, 134, 1.1], [342, 118, 0.85]] as const).map(([x, y, s]) => (
        <Spruce key={x} free={free} x={x} y={y} s={s} />
      ))}
      {free ? (
        <>
          {/* peeking out from behind a spruce */}
          <g transform="rotate(14 134 128)">
            <Man free x={134} y={128} s={0.95} hat="pom" coat="#8a5a9a" hatFill={ORANGE} scarf="#f0b63c" mood="sing" left={[-12, -14]} right={[17, -40]} />
          </g>
          <Spruce free x={112} y={126} s={0.95} />
          <Glad x={222} y={130} s={1} coat={RED} hat="#2f6f8c" scarf={PAPER} />
          <Shadow free x={70} y={145} r={18} />
          <Man free x={70} y={144} s={1.2} mood="glad" scarf={ORANGE} left={[-18, -20]} right={[18, -20]}>
            {/* the map, upside down and nobody cares */}
            <path d="M-19-27h38v16h-38z" fill={PAPER} stroke={INK} />
            <path d="M-12-23q8 10 14 0t10 6" stroke={RED} fill="none" />
          </Man>
        </>
      ) : (
        <>
          {/* the fence at the very end */}
          <path d="M138 90v26M152 90v26M166 90v26M180 90v26M194 90v26M208 90v26M222 90v26" stroke={c.dark} strokeWidth="4" />
          <path d="M134 98h92M134 110h92" stroke={c.dark} strokeWidth="3" />
          {([[214, 130, 0.9], [160, 147, 1.15]] as const).map(([x, y, s], i) => (
            <g key={y}>
              <Shadow free={false} x={x} y={y + 1} r={13 * s} />
              <Man free={false} x={x} y={y} s={s} mood={i ? "sad" : "bored"} hat={i ? "bowler" : "pom"} left={[-10, -12]} right={[10, -12]} />
            </g>
          ))}
          <path d="M250 134l10 4-4 9-10-4z" fill={ORANGE} />
          <Ban x={88} y={98} r={12} pole={142} free={false}>
            <path d="M-5 6q-1-9 5-12M1-7l1 4-4 1" stroke={INK} strokeWidth="2.200" fill="none" strokeLinecap="round" />
          </Ban>
        </>
      )}
    </Place>
  );
}

/** A flower pot; bolted, its flower stands at attention. */
function Pot({ x, y, s = 1, free, turn = 0, bloom = ORANGE }: Free & { x: number; y: number; s?: number; turn?: number; bloom?: string }) {
  const c = tone(free);
  return (
    <g transform={`${at(x, y, s)} rotate(${turn})`}>
      <path d={free ? "M0-14q-6-10 1-20" : "M0-14v-20"} stroke={free ? "#3f7d6e" : c.dark} strokeWidth="2.400" fill="none" />
      <circle cx={free ? 1 : 0} cy="-36" r="6.500" fill={free ? bloom : "#d7dade"} />
      <circle cx={free ? 1 : 0} cy="-36" r="2.200" fill={free ? "#f0b63c" : c.dark} />
      <path d="M-11-14h22l-4 14h-14z" fill={free ? "#a5492f" : c.wall2} />
      <path d="M-13-16h26v4h-26z" fill={free ? "#c9675a" : c.roof} />
      {free ? null : (
        <>
          <path d="M-20-1h40v4h-40z" fill={c.roof} />
          <path d="M-18-6h6v5h-6zM12-6h6v5h-6zM-17-8h4v2h-4zM13-8h4v2h-4z" fill={INK} />
        </>
      )}
    </g>
  );
}

/** Gajowice: every pot on one line, bolted to the ground. */
function Gajowice({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} sun={[196, 24]}>
      <House free={free} x={22} y={112} w={100} h={80} cols={5} rows={3} lit={[1, 4, 7, 13]} />
      <House free={free} x={238} y={112} w={104} h={94} cols={5} rows={4} fill={c.wall2} lit={[2, 8, 11, 19]} />
      {free ? (
        <>
          <Pot free x={30} y={142} turn={-12} bloom={RED} />
          <Pot free x={120} y={130} s={0.8} turn={10} bloom="#8a5a9a" />
          <Pot free x={334} y={140} s={1.15} turn={14} />
          <Pot free x={300} y={120} s={0.7} turn={-16} bloom={RED} />
          {/* one more on the balcony */}
          <Pot free x={286} y={52} s={0.55} bloom={PAPER} />
          <Shadow free x={178} y={143} r={24} />
          {/* he carries a pot over his head, with the flower and all */}
          <Man free x={178} y={142} s={1.4} mood="glad" scarf={RED} left={[-13, -52]} right={[13, -52]} />
          <Pot free x={178} y={68} s={1.1} turn={8} bloom="#2f6f8c" />
          <Glad x={84} y={142} s={1.05} coat="#3f7d6e" hat={ORANGE} scarf={PAPER} />
          <Glad x={252} y={140} s={0.95} coat="#5b4a6e" hat={RED} scarf="#f0b63c" />
        </>
      ) : (
        <>
          <path d="M14 141h282" stroke={RED} strokeWidth="1.400" />
          {[40, 92, 144, 196, 248].map((x) => (
            <Pot key={x} free={false} x={x} y={137} />
          ))}
          <circle cx="144" cy="101" r="6.500" fill={ORANGE} />
          <circle cx="144" cy="101" r="2.200" fill={INK} />
          <Shadow free={false} x={310} y={143} r={20} />
          <Man free={false} x={310} y={142} s={1.3} flip right={[18, -28]}>
            {/* a spanner of the service */}
            <path d="M18-28l14-10M31-42q8-2 8 6l-6 1z" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
          </Man>
        </>
      )}
    </Place>
  );
}

/** Krzyki: the man on the crossing allows right angles only, and explains why. */
function Krzyki({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} sun={[120, 26]}>
      <House free={free} x={4} y={112} w={84} h={72} cols={4} rows={3} fill={c.near} lit={[1, 6, 8]} />
      <House free={free} x={268} y={112} w={88} h={86} cols={4} rows={4} lit={[3, 5, 10]} />
      <path d="M0 122h360v26H0z" fill={free ? "#b79a8c" : c.near} />
      <g stroke={PAPER} strokeWidth="5" strokeDasharray="12 9">
        <path d={free ? "M120 122l60 26M240 122l-60 26" : "M150 122v26M210 122v26"} />
      </g>
      {free ? (
        <>
          <g transform="rotate(8 140 140)">
            <Glad x={140} y={138} s={1.1} coat={RED} hat="#3f7d6e" scarf={PAPER} />
          </g>
          <g transform="rotate(-10 214 144)">
            <Glad x={214} y={142} s={1.2} coat="#2f6f8c" hat={ORANGE} scarf="#f0b63c" />
          </g>
          <Glad x={66} y={142} s={0.95} coat="#8a5a9a" hat={RED} scarf={PAPER} />
          {/* the box he stood on is a bench now */}
          <path d="M288 122h34v20h-34z" fill="#a5613a" />
          <Man free x={305} y={124} s={1} mood="glad" scarf={ORANGE} left={[-12, -14]} right={[16, -40]} />
          <Note x={250} y={66} fill={RED} s={1.3} />
          <Note x={112} y={58} fill="#2f6f8c" s={1.2} />
        </>
      ) : (
        <>
          <path d="M162 126h36v18h-36z" fill={c.dark} />
          <Shadow free={false} x={180} y={146} r={26} />
          <Man free={false} x={180} y={127} s={1.35} left={[-24, -27]} right={[14, -48]}>
            <path d="M14-48v-9" stroke={ORANGE} strokeWidth="4" strokeLinecap="round" />
          </Man>
          {[34, 64, 94, 124].map((x, i) => (
            <g key={x}>
              <Shadow free={false} x={x} y={143} r={12} />
              <Man free={false} x={x} y={142} s={0.92} mood={i % 2 ? "bored" : "sad"} hat={i === 2 ? "pom" : "bowler"} left={[-10, -12]} right={[10, -12]} />
            </g>
          ))}
          <Ban x={248} y={88} r={13} pole={146} free={false}>
            <path d="M-6 6L6-6M0-6h6v6" stroke={INK} strokeWidth="2.400" fill="none" />
          </Ban>
        </>
      )}
    </Place>
  );
}

/** A weathercock on a stick; the origin is at its foot. */
const Cock = ({ x, y, fill, flip }: { x: number; y: number; fill: string; flip?: boolean }) => (
  <g transform={at(x, y, 1, flip)}>
    <path d="M0 0v-14" stroke={INK} strokeWidth="1.800" />
    <path d="M-10-18l5-6 4 5q6-2 6-9l5 4-3 3q2 9-8 9z" fill={fill} />
  </g>
);

/** Borek: everything above one line has been taken away. */
function Borek({ free }: Free) {
  const c = tone(free);
  const balloon = (x: number, y: number, fill: string, to: number): ReactNode => (
    <g key={x}>
      <path d={`M${x} ${y + 12}q-8 14 0 ${to - y - 12}`} stroke={INK} strokeWidth="1.100" fill="none" />
      <ellipse cx={x} cy={y} rx="9" ry="11.500" fill={fill} />
    </g>
  );
  return (
    <Place free={free} sun={[30, 24]}>
      <House free={free} x={52} y={116} w={66} h={free ? 80 : 58} cols={3} rows={free ? 3 : 2} lit={[1, 3]} />
      <House free={free} x={146} y={116} w={66} h={58} cols={3} rows={2} fill={c.near} lit={[0, 5]} />
      <House free={free} x={240} y={116} w={66} h={free ? 96 : 58} cols={3} rows={free ? 4 : 2} fill={c.wall2} lit={[2, 7]} />
      {free ? (
        <>
          <Cock x={70} y={29} fill={RED} />
          <Cock x={196} y={51} fill="#2f6f8c" flip />
          <Cock x={292} y={13} fill={ORANGE} />
          {balloon(134, 34, "#f0b63c", 110)}
          {balloon(222, 24, RED, 96)}
          {balloon(336, 44, "#3f7d6e", 108)}
          <Glad x={134} y={141} s={1.1} coat="#2f6f8c" hat={RED} scarf="#f0b63c" />
          <Glad x={222} y={141} s={0.9} coat="#8a5a9a" hat={ORANGE} scarf={PAPER} />
          <Shadow free x={326} y={143} r={20} />
          <Man free x={326} y={142} s={1.2} flip mood="glad" scarf={ORANGE} left={[-13, -13]} right={[10, -48]} />
        </>
      ) : (
        <>
          <path d="M0 44h360" stroke={PAPER} strokeWidth="3" strokeDasharray="12 8" />
          {/* the one balloon that stayed under the line */}
          {balloon(134, 60, ORANGE, 126)}
          {/* what was taken off the roofs */}
          <path d="M250 142h56v-9h-56zM262 133h16v-12h-16zM284 133h14v-9h-14z" fill={c.roof} />
          <Cock x={270} y={121} fill={c.trim} />
          <Shadow free={false} x={92} y={143} r={22} />
          <Man free={false} x={92} y={142} s={1.4} left={[-11, -11]} right={[14, -46]}>
            <path d="M14-46l4-10" stroke={PAPER} strokeWidth="4" strokeLinecap="round" />
          </Man>
          <Ban x={336} y={80} r={13} pole={142} free={false}>
            <path d="M0 7V-6M-4-2l4-5 4 5" stroke={INK} strokeWidth="2.400" fill="none" strokeLinecap="round" />
          </Ban>
        </>
      )}
    </Place>
  );
}

/** A goat looking right; the origin is between its hooves. */
function Goat({ x, y, s = 1, flip, fill, turn = 0 }: { x: number; y: number; s?: number; flip?: boolean; fill: string; turn?: number }) {
  return (
    <g transform={`${at(x, y, s, flip)} rotate(${turn})`} strokeLinecap="round">
      <path d="M-12-12v12M-6-10V0M7-10V0M12-12v12" stroke={fill} strokeWidth="3.200" />
      <path d="M-16-22q-4-2-4-7" stroke={fill} strokeWidth="3" fill="none" />
      <ellipse cy="-16" rx="17" ry="9" fill={fill} />
      <path d="M10-20l4-13 9 1 6 9-8 4-4-3z" fill={fill} />
      <path d="M17-32q-2-9-9-10M20-32q2-8-3-12" stroke="#8d8577" strokeWidth="2.200" fill="none" />
      <path d="M24-19l-1 7-3-6z" fill={fill} />
      <path d="M21-27h0" stroke={INK} strokeWidth="2.400" />
    </g>
  );
}

/** Ołtaszyn: the meadow is ruled like a copybook, the goats graze by the lines. */
function Oltaszyn({ free }: Free) {
  const c = tone(free);
  return (
    <Place free={free} far={TREES} sun={[300, 30]}>
      {free ? (
        <>
          {([[40, 128], [96, 142], [172, 124], [238, 146], [330, 130]] as Point[]).map(([x, y], i) => (
            <g key={x}>
              <path d={`M${x} ${y}v-9`} stroke="#3f7d6e" strokeWidth="2" />
              <circle cx={x} cy={y - 11} r="4" fill={i % 2 ? RED : "#f0b63c"} />
            </g>
          ))}
          <Goat x={66} y={134} fill="#fffaf0" turn={-10} />
          <Goat x={150} y={146} s={1.15} flip fill="#c98a4e" />
          <Goat x={262} y={128} s={0.9} fill="#5b4440" turn={-16} />
          <Glad x={208} y={141} s={1.05} coat={RED} hat="#3f7d6e" scarf={PAPER} />
          <Shadow free x={312} y={145} r={20} />
          <Man free x={312} y={144} s={1.2} flip mood="glad" scarf={ORANGE} left={[-13, -13]} right={[18, -34]} />
          <Note x={250} y={60} fill={RED} s={1.3} />
          <Note x={272} y={46} fill="#2f6f8c" s={1.1} />
        </>
      ) : (
        <>
          <path d="M0 120h360M0 133h360M0 146h360" stroke={c.wall2} strokeWidth="1.400" />
          <path d="M34 114v36" stroke={RED} strokeWidth="1.400" />
          {[78, 134, 190, 246].map((x, i) => (
            <Goat key={x} x={x} y={133} s={0.9} fill={i === 2 ? ORANGE : i % 2 ? "#6d7178" : "#9aa0a8"} />
          ))}
          <Shadow free={false} x={312} y={146} r={22} />
          <Man free={false} x={312} y={145} s={1.35} mood="sad" left={[-9, -34]} right={[11, -14]}>
            <path d="M-6-42q-2.600 3.800 0 4.600 2.600-.8 0-4.600z" fill="#e8f1f7" />
            <path d="M-13-36h9v9h-9z" fill={PAPER} />
          </Man>
          <Ban x={24} y={80} r={13} pole={140} free={false}>
            <path d="M-6 3q3-9 6-4t6-4" stroke={INK} strokeWidth="2.200" fill="none" strokeLinecap="round" />
          </Ban>
        </>
      )}
    </Place>
  );
}

export const lineScenes: Record<string, (props: Free) => ReactNode> = {
  "muchobor-maly": MuchoborMaly,
  "muchobor-wielki": MuchoborWielki,
  oporow: Oporow,
  grabiszyn: Grabiszyn,
  "friend-gajowice": Gajowice,
  "friend-krzyki": Krzyki,
  "friend-borek": Borek,
  oltaszyn: Oltaszyn,
};
