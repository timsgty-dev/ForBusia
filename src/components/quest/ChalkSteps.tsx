import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { coup } from "../../config/questCoup";
import { chalk as t } from "../../config/questChalk";
import { gnomeFriends } from "../../config/questGnomes";
import { sfxChime, sfxOops, sfxRustle, sfxTap, sfxThud, sfxTick, sfxTouchWood, sfxWhistle } from "../../lib/sfx";
import { Go } from "./CafeSteps";
import { StepDots, useStage } from "./StepDots";
import "../../styles/quest-chalk.css";

type Stage = "trail" | "march" | "board" | "pick";
type Spot = [x: number, y: number, turn: number];

/** The trail that waddles: toes out, one foot and the other. */
const trail: Spot[] = [
  [40, 318, 20], [82, 290, 65], [96, 244, -25], [144, 226, 70], [152, 180, -30], [204, 166, 60], [210, 118, -20], [254, 96, 40], [244, 44, -15],
];
/** Other feet have been here too: slippers, then a magpie. */
const slippers: Spot[] = [[196, 318, -70], [152, 300, -85], [106, 336, -60], [42, 212, 10], [50, 160, -5]];
const magpie: Spot[] = [[262, 260, 20], [240, 222, -35], [126, 112, -80], [80, 92, -60], [150, 58, -95]];

const onKey = (act: () => void) => (e: KeyboardEvent) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    act();
  }
};

/** A point of the drawing under the finger. */
function pointIn(e: PointerEvent<SVGSVGElement>): [number, number] {
  const m = e.currentTarget.getScreenCTM()!.inverse();
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
  return [p.x, p.y];
}

/** A boot with studs. */
const Boot = () => (
  <g fill="#f3eddc">
    <ellipse cy="-5" rx="9" ry="12" />
    <ellipse cy="13" rx="6.5" ry="6" />
    {[[-4, -10], [4, -10], [-4, -1], [4, -1], [0, 13]].map(([x, y]) => (
      <circle key={`${x}${y}`} cx={x} cy={y} r="1.8" fill="#2b2118" />
    ))}
  </g>
);

function Trail({ onDone }: { onDone: () => void }) {
  const [light, setLight] = useState<[number, number]>([60, 300]);
  const [found, setFound] = useState(0);
  const [said, setSaid] = useState(t.trailStart);
  const done = found === trail.length;

  const step = (i: number) => {
    if (i < found) return;
    if (i > found) {
      setSaid(t.trailSkip);
      return;
    }
    sfxThud();
    setFound(i + 1);
    setSaid(i + 1 === trail.length ? t.trailDone : t.trailGood);
  };
  const print = ([x, y, turn]: Spot, key: string, act: () => void, label: string, shape: React.ReactNode, lit = false) => (
    <g
      key={key}
      transform={`translate(${x} ${y})`}
      className={`cs-print${lit ? " is-lit" : ""}`}
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={act}
      onKeyDown={onKey(act)}
      onFocus={() => setLight([x, y])}
    >
      <circle r="20" fill="transparent" />
      <g transform={`rotate(${turn})`}>{shape}</g>
    </g>
  );
  const wrong = (n: number) => () => {
    sfxOops();
    setSaid(t.trailWrong[n]);
  };
  return (
    <>
      <svg
        className="cs-floor"
        viewBox="0 0 300 360"
        onPointerDown={(e) => setLight(pointIn(e))}
        onPointerMove={(e) => setLight(pointIn(e))}
      >
        <defs>
          <radialGradient id="cs-lamp">
            <stop offset="0.45" stopColor="#000" />
            <stop offset="1" stopColor="#fff" />
          </radialGradient>
          <mask id="cs-dark" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="360">
            <rect width="300" height="360" fill="#fff" />
            {done ? null : <circle cx={light[0]} cy={light[1]} r="66" fill="url(#cs-lamp)" />}
          </mask>
        </defs>
        <rect width="300" height="360" fill="#6d4a2c" />
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M0 ${i * 40 + 22}H300M${(i * 97) % 280 + 10} ${i * 40 + 22}v40`} stroke="#4f3420" strokeWidth="2" />
        ))}
        <rect width="300" height="22" fill="#cdbfa3" />
        {slippers.map((s, i) =>
          print(s, `s${i}`, wrong(0), "след", <ellipse rx="8" ry="16" fill="#e8e0cc" />),
        )}
        {magpie.map((s, i) =>
          print(s, `m${i}`, wrong(1), "след", <path d="M0 14V-2M0-2L-10-14M0-2V-18M0-2L10-14" stroke="#e8e0cc" strokeWidth="3" fill="none" strokeLinecap="round" />),
        )}
        {trail.map((s, i) => print(s, `t${i}`, () => step(i), `след ${i + 1}`, <Boot />))}
        <rect width="300" height="360" fill="#080504" opacity={done ? 0.35 : 0.94} mask="url(#cs-dark)" pointerEvents="none" />
        {trail.slice(0, found).map(([x, y, turn], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`} pointerEvents="none">
            <Boot />
          </g>
        ))}
      </svg>
      <p className="cs-says" role="status">{said}</p>
      {done ? <Go onClick={onDone}>{t.toMarch}</Go> : <p className="cf-note">{t.trailHint}</p>}
    </>
  );
}

const BEAT = 800;
const SLACK = 320;

/** The new gait, walked by herself: two feet and a steady click. */
function March({ onDone }: { onDone: () => void }) {
  const [part, setPart] = useState(0);
  const [at, setAt] = useState(0);
  const [foot, setFoot] = useState("");
  const [card, setCard] = useState(false);
  const start = useRef(0);
  // after three cards the beat forgives more
  const fails = useRef(0);
  const slack = () => (fails.current >= 3 ? SLACK + 130 : SLACK);
  const done = part === t.march.length;
  const steps = done ? "" : t.march[part].steps;

  const fail = () => {
    fails.current += 1;
    sfxWhistle();
    setAt(0);
    setFoot("");
    setCard(true);
  };
  // the next click of the beat, and the card if she has not stepped by it
  useEffect(() => {
    if (!at) return;
    const due = start.current + at * BEAT - performance.now();
    const tick = window.setTimeout(() => sfxTick(), due);
    const late = window.setTimeout(fail, due + slack());
    return () => {
      window.clearTimeout(tick);
      window.clearTimeout(late);
    };
  }, [at, part]);

  const press = (side: "L" | "R") => {
    const now = performance.now();
    if (!at) start.current = now;
    if (side !== steps[at] || Math.abs(now - start.current - at * BEAT) > slack()) return fail();
    sfxTouchWood();
    setFoot(side);
    setCard(false);
    if (at + 1 < steps.length) return setAt(at + 1);
    sfxChime();
    setAt(0);
    setPart(part + 1);
  };

  return (
    <>
      <div className="cs-wall">
        <h3>{t.marchTitle}</h3>
        <ol>
          {t.march.map((m, i) => (
            <li key={m.line} className={i < part ? "" : "is-hidden"}>{i < part ? m.line : "▒▒▒▒▒▒▒▒▒▒▒▒"}</li>
          ))}
        </ol>
      </div>
      <svg className={`cs-walker${foot ? ` is-${foot}` : ""}`} viewBox="-40 -60 80 90" aria-hidden="true">
        <ellipse cy="26" rx="26" ry="4" fill="#000" opacity=".4" />
        <path d="M-9 8v16M9 8v16" stroke="#2b2118" strokeWidth="8" strokeLinecap="round" />
        <g>
          <path d="M-20 12Q-18 -18 0 -18T20 12Z" fill="#43b883" />
          <circle cy="-24" r="13" fill="#f0c9a0" />
          <path d="M-13 -20Q0 6 13 -20Z" fill="#eee" />
          <path d="M-15 -30L0 -58L15 -30Z" fill="#c9405f" />
        </g>
      </svg>
      {done ? (
        <Go onClick={onDone}>{t.toBoard}</Go>
      ) : (
        <>
          <div className="cs-row" aria-label={steps}>
            {[...steps].map((s, i) => (
              <i key={i} className={i < at ? "is-done" : i === at ? "is-now" : ""}>{s === "L" ? "Л" : "П"}</i>
            ))}
          </div>
          <p className={card ? "cf-red" : "cf-note"} role="status">{card ? t.marchCard : t.marchHint}</p>
          <div className="cs-feet">
            <button type="button" onClick={() => press("L")}>👢 {t.left}</button>
            <button type="button" onClick={() => press("R")}>{t.right} 👢</button>
          </div>
        </>
      )}
    </>
  );
}

/** Three erased arrows: who runs where. Each one is its dots in order. */
const arrows: [number, number][][] = [
  [[60, 190], [62, 162], [70, 136], [86, 115], [108, 102], [132, 96]],
  [[166, 96], [190, 100], [212, 112], [229, 130], [238, 154], [240, 180]],
  [[218, 206], [193, 209], [168, 205], [145, 192], [132, 170], [146, 146]],
];
const dots = arrows.flat();
const line = (points: [number, number][]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");

function Board({ onDone }: { onDone: () => void }) {
  const [drawn, setDrawn] = useState(0);
  const [down, setDown] = useState(false);
  const done = drawn === dots.length;
  const reach = (e: PointerEvent<SVGSVGElement>) => {
    const [x, y] = pointIn(e);
    const next = dots[drawn];
    if (next && Math.hypot(x - next[0], y - next[1]) < 22) {
      if (drawn % 6 === 5) sfxRustle();
      setDrawn(drawn + 1);
    }
  };
  return (
    <>
      <svg
        className="cs-board"
        viewBox="0 0 300 260"
        tabIndex={0}
        role="img"
        aria-label={t.boardHint}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDown(true);
          reach(e);
        }}
        onPointerMove={(e) => down && reach(e)}
        onPointerUp={() => setDown(false)}
        onPointerCancel={() => setDown(false)}
        onKeyDown={onKey(() => setDrawn(Math.min(dots.length, drawn + 1)))}
      >
        <rect width="300" height="260" rx="10" fill="#1f3a2e" />
        <g fill="none" stroke="#e8f0e4" strokeWidth="2" opacity=".5">
          <rect x="14" y="14" width="272" height="232" />
          <path d="M14 130H286" />
          <circle cx="150" cy="130" r="34" />
          <path d="M90 14v36h120V14M90 246v-36h120v36" />
        </g>
        {[[60, 214], [150, 76], [240, 204], [164, 130], [96, 162]].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <circle r="11" fill="none" stroke="#e8f0e4" strokeWidth="3" />
            <path d="M-8 -9L0 -22L8 -9Z" fill="#e8f0e4" />
          </g>
        ))}
        {arrows.map((points, a) => {
          const n = Math.max(0, Math.min(6, drawn - a * 6));
          return (
            <g key={a} fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
              <path d={line(points)} strokeWidth="2" strokeDasharray="3 7" opacity=".45" />
              <path d={line(points.slice(0, n))} strokeWidth="5" />
              {n === 6 ? <circle cx={points[5][0]} cy={points[5][1]} r="7" fill="#ffd35a" stroke="none" /> : null}
            </g>
          );
        })}
        {done ? null : <circle className="cs-next" cx={dots[drawn][0]} cy={dots[drawn][1]} r="8" fill="#ffd35a" />}
      </svg>
      {done ? (
        <>
          <p className="cs-says" role="status">{t.boardNote}</p>
          <Go onClick={onDone}>{t.toPick}</Go>
        </>
      ) : (
        <p className="cf-note">{t.boardHint}</p>
      )}
    </>
  );
}

export function ChalkSteps({ answer, habit, onCaught }: { answer: string; habit: (id: string) => string; onCaught: () => void }) {
  const [stage, setStage] = useStage<Stage>("steps", ["trail", "march", "board", "pick"]);
  const [reply, setReply] = useState<{ who: string; text: string }>();
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!live) return;
    const timer = window.setTimeout(onCaught, 2600);
    return () => window.clearTimeout(timer);
  }, [live, onCaught]);

  const go = (next: Stage) => () => {
    sfxRustle();
    setStage(next);
  };
  const name = (id: string) => {
    if (id !== answer) {
      sfxTap();
      setReply({ who: gnomeFriends.find((g) => g.id === id)!.title, text: t.wrong[id] });
      return;
    }
    sfxWhistle([1568, 1568, 2093]);
    setLive(true);
  };

  if (live) {
    return (
      <div className="cs">
        <div className="cs-card" aria-hidden="true" />
        <p className="cs-says" role="status">{t.card}</p>
      </div>
    );
  }
  return (
    <div className="cs">
      <StepDots at={["trail", "march", "board", "pick"].indexOf(stage)} />
      {stage === "trail" ? <Trail onDone={go("march")} /> : null}
      {stage === "march" ? <March onDone={go("board")} /> : null}
      {stage === "board" ? <Board onDone={go("pick")} /> : null}
      {stage === "pick" ? (
        <>
          <h3>{t.pick}</h3>
          {reply ? <p className="cs-says" role="status"><b>{reply.who}:</b> {reply.text}</p> : null}
          <div className="cp-deck">
            {gnomeFriends.map((g) => (
              <button key={g.id} type="button" onClick={() => name(g.id)}>
                <b>{g.emoji} {g.title}</b>
                <small>{habit(g.id) || coup.orders.unknown}</small>
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
