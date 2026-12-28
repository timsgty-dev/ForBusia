import { useEffect, useRef, useState, type PointerEvent } from "react";
import { coup } from "../../config/questCoup";
import { gnomeFriends } from "../../config/questGnomes";
import { leaflet as t } from "../../config/questLeaflet";
import { sfxChime, sfxOops, sfxRip, sfxRustle, sfxTap, sfxWhoosh } from "../../lib/sfx";
import { Go } from "./CafeSteps";
import { StepDots, useStage } from "./StepDots";
import "../../styles/quest-leaflet.css";

type Stage = "torn" | "map" | "candle" | "pick";

function pointIn(e: PointerEvent<SVGSVGElement>): [number, number] {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()!.inverse());
  return [p.x, p.y];
}

const River = () => (
  <path d="M0 84C50 70 74 112 118 104S178 118 206 146S262 190 300 184" fill="none" stroke="#7ca8c4" strokeWidth="13" />
);

/** The leaflet as it was printed, 300 by 300. */
const art = (
  <g>
    <rect width="300" height="300" fill="#efe2c0" />
    <River />
    <path d="M20 250L280 40M40 30L250 280M0 168H300M96 0V300" stroke="#c9b48a" strokeWidth="3" fill="none" />
    <text x="150" y="32" textAnchor="middle" className="lf-head">КАРТА НОВОЙ ВЛАСТИ</text>
    <circle cx="152" cy="158" r="84" fill="#d8222c" opacity=".88" />
    <text x="152" y="164" textAnchor="middle" className="lf-big">ПОПОВИЦЕ</text>
    <g className="lf-small">
      <text x="14" y="62">Осов.</text>
      <text x="246" y="84">Псе-Поле</text>
      <text x="12" y="222">Грабишин</text>
      <text x="232" y="240">Бискупин</text>
    </g>
    <path d="M46 248l8 20-8-5-8 5Z" fill="#3a2a1d" />
    <text x="150" y="284" textAnchor="middle" className="lf-head">СБОР ПО ПЕРВОМУ СИГНАЛУ</text>
  </g>
);

function Torn({ onDone }: { onDone: () => void }) {
  const [order, setOrder] = useState([4, 7, 2, 8, 0, 3, 6, 5, 1]);
  const [picked, setPicked] = useState<number>();
  const done = order.every((piece, i) => piece === i);
  const tap = (i: number) => {
    if (picked === undefined) {
      sfxTap();
      setPicked(i);
      return;
    }
    const next = [...order];
    [next[i], next[picked]] = [next[picked], next[i]];
    setOrder(next);
    setPicked(undefined);
    if (next.every((piece, k) => piece === k)) sfxChime();
    else sfxRip();
  };
  return (
    <>
      <div className={`lf-torn${done ? " is-done" : ""}`}>
        {order.map((piece, i) => (
          <button key={piece} type="button" disabled={done} aria-label={`клочок ${piece + 1}`} aria-pressed={picked === i} onClick={() => tap(i)}>
            <svg viewBox={`${(piece % 3) * 100} ${Math.floor(piece / 3) * 100} 100 100`} aria-hidden="true">{art}</svg>
          </button>
        ))}
      </div>
      {done ? (
        <>
          <p className="lf-says" role="status">{t.tornDone}</p>
          <Go onClick={onDone}>{t.toMap}</Go>
        </>
      ) : (
        <p className="cf-note">{t.tornHint}</p>
      )}
    </>
  );
}

const HOME: [number, number] = [78, 96];
const OLD: [number, number] = [160, 140];

/** The puffed up district goes back to its size and its place. */
function TrueMap({ onDone }: { onDone: () => void }) {
  const [size, setSize] = useState(100);
  const [at, setAt] = useState<[number, number]>([160, 140]);
  const down = useRef(false);
  const small = size <= 24;
  const done = small && Math.hypot(at[0] - HOME[0], at[1] - HOME[1]) < 20;
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!down.current || done) return;
    const [x, y] = pointIn(e);
    const next: [number, number] = [Math.max(0, Math.min(300, x)), Math.max(0, Math.min(260, y))];
    if (small && Math.hypot(next[0] - HOME[0], next[1] - HOME[1]) < 20) {
      sfxChime();
      setAt(HOME);
    } else setAt(next);
  };
  return (
    <>
      <svg
        className="lf-map"
        viewBox="0 0 300 260"
        tabIndex={0}
        role="img"
        aria-label={t.mapHint}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          down.current = true;
          move(e);
        }}
        onPointerMove={move}
        onPointerUp={() => (down.current = false)}
        onPointerCancel={() => (down.current = false)}
        onKeyDown={(e) => {
          const by = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
          if (!by || done) return;
          e.preventDefault();
          const next: [number, number] = [at[0] + by[0], at[1] + by[1]];
          setAt(small && Math.hypot(next[0] - HOME[0], next[1] - HOME[1]) < 20 ? HOME : next);
        }}
      >
        <rect width="300" height="260" fill="#efe2c0" />
        <River />
        <circle cx={OLD[0]} cy={OLD[1]} r="22" fill="#d9bd94" stroke="#8b6a3a" />
        <text x={OLD[0]} y={OLD[1] + 38} textAnchor="middle" className="lf-name">Старый город</text>
        <text x="246" y="168" className="lf-name">Одра</text>
        <circle cx={at[0]} cy={at[1]} r={size} fill="#d8222c" opacity={done ? 1 : 0.75} />
        <text x={at[0]} y={at[1] + (done ? -size - 6 : 6)} textAnchor="middle" className={done ? "lf-name" : "lf-big"}>Поповице</text>
      </svg>
      {done ? (
        <>
          <p className="lf-says" role="status">{t.mapDone}</p>
          <Go onClick={onDone}>{t.toCandle}</Go>
        </>
      ) : (
        <>
          <label className="lf-size">
            {t.sizeLabel}
            <input type="range" min="14" max="100" value={size} onChange={(e) => setSize(Number(e.target.value))} />
          </label>
          <p className="cf-note">{t.mapHint}</p>
          <p className="cf-note" role="status">{small ? t.wrongSpot : t.tooBig}</p>
        </>
      )}
    </>
  );
}

const SHOWN = 60;
const BURNS = 130;

/** Invisible ink: warmed long enough it shows, too long and the sheet burns. */
function Candle({ onDone }: { onDone: () => void }) {
  const [heat, setHeat] = useState([0, 0, 0]);
  const [flame, setFlame] = useState<[number, number]>();
  const [burnt, setBurnt] = useState(false);
  const done = heat.every((h) => h >= SHOWN);
  const line = flame ? Math.max(0, Math.min(2, Math.floor((flame[1] - 30) / 60))) : -1;

  useEffect(() => {
    if (line < 0 || done) return;
    const timer = window.setInterval(() => setHeat((list) => list.map((h, i) => (i === line ? h + 5 : h))), 100);
    return () => window.clearInterval(timer);
  }, [line, done]);

  useEffect(() => {
    if (done) {
      sfxChime();
      setFlame(undefined);
    } else if (heat.some((h) => h >= BURNS)) {
      sfxOops();
      setBurnt(true);
      setFlame(undefined);
      setHeat([0, 0, 0]);
    }
  }, [heat, done]);

  return (
    <>
      <svg
        className="lf-map"
        viewBox="0 0 300 220"
        tabIndex={0}
        role="img"
        aria-label={t.candleHint}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setBurnt(false);
          if (!done) setFlame(pointIn(e));
        }}
        onPointerMove={(e) => flame && setFlame(pointIn(e))}
        onPointerUp={() => setFlame(undefined)}
        onPointerCancel={() => setFlame(undefined)}
        onKeyDown={(e) => {
          const next = heat.findIndex((h) => h < SHOWN);
          if (e.key !== "Enter" || next < 0) return;
          e.preventDefault();
          setHeat(heat.map((h, i) => (i === next ? SHOWN : h)));
        }}
      >
        <rect width="300" height="220" rx="4" fill="#e9d9b0" />
        {t.secret.map((text, i) => (
          <g key={text}>
            <ellipse cx="150" cy={62 + i * 60} rx="140" ry="28" fill="#7a4a1c" opacity={Math.min(0.75, heat[i] / 180)} />
            <text x="150" y={70 + i * 60} textAnchor="middle" className="lf-ink" opacity={Math.min(1, heat[i] / SHOWN)}>{text}</text>
          </g>
        ))}
        {flame ? (
          <g transform={`translate(${flame[0]} ${flame[1]})`} pointerEvents="none">
            <circle r="44" fill="#ffb43a" opacity=".28" />
            <path className="lf-flame" d="M0-22C14-4 12 14 0 16S-14-4 0-22Z" fill="#ff9a1f" />
            <path className="lf-flame" d="M0-6C7 3 6 12 0 13S-7 3 0-6Z" fill="#fff3b0" />
          </g>
        ) : null}
      </svg>
      {done ? (
        <>
          <p className="lf-says" role="status">{t.candleDone}</p>
          <Go onClick={onDone}>{t.toPick}</Go>
        </>
      ) : (
        <p className={burnt ? "cf-red" : "cf-note"} role="status">{burnt ? t.burnt : t.candleHint}</p>
      )}
    </>
  );
}

export function LeafletHunt({ answer, habit, onCaught }: { answer: string; habit: (id: string) => string; onCaught: () => void }) {
  const [stage, setStage] = useStage<Stage>("leaflet", ["torn", "map", "candle", "pick"]);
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
    sfxWhoosh();
    setLive(true);
  };

  if (live) {
    return (
      <div className="lf">
        <svg className="lf-plane" viewBox="0 0 100 60" aria-hidden="true">
          <path d="M2 28L98 4L62 56L46 38Z" fill="#efe2c0" />
          <path d="M46 38L98 4L40 30Z" fill="#cdbb90" />
        </svg>
        <p className="lf-says" role="status">{t.plane}</p>
      </div>
    );
  }
  return (
    <div className="lf">
      <StepDots at={["torn", "map", "candle", "pick"].indexOf(stage)} />
      {stage === "torn" ? <Torn onDone={go("map")} /> : null}
      {stage === "map" ? <TrueMap onDone={go("candle")} /> : null}
      {stage === "candle" ? <Candle onDone={go("pick")} /> : null}
      {stage === "pick" ? (
        <>
          <h3>{t.pick}</h3>
          {reply ? <p className="lf-says" role="status"><b>{reply.who}:</b> {reply.text}</p> : null}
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
