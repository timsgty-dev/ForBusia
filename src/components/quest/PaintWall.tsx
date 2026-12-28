import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { coup } from "../../config/questCoup";
import { gnomeFriends } from "../../config/questGnomes";
import { paint as t } from "../../config/questPaint";
import { sfxChime, sfxFlop, sfxOops, sfxRustle, sfxTap } from "../../lib/sfx";
import { Go } from "./CafeSteps";
import { StepDots, useStage } from "./StepDots";
import "../../styles/quest-paint.css";

type Stage = "scrape" | "mix" | "blots" | "pick";

const BLOT = "M-22-3C-24-13-13-12-10-19C-4-23 0-15 7-19C14-21 14-12 21-11C26-7 20-2 23 4C24 12 15 11 12 17C7 22 2 16-4 19C-12 22-13 13-20 11C-25 8-21 2-22-3Z";

const Wall = () => (
  <g>
    <rect width="300" height="260" fill="#8a4638" />
    {Array.from({ length: 12 }, (_, i) => (
      <path key={i} d={`M0 ${i * 22}H300${Array.from({ length: 7 }, (_, n) => `M${n * 48 + (i % 2) * 24} ${i * 22}v22`).join("")}`} stroke="#b88a74" strokeWidth="1.5" opacity=".5" />
    ))}
  </g>
);

/** The two layers over the signature: the coat, then the old gnome. */
const coat = (
  <g>
    <path transform="translate(150 130) scale(5)" d={BLOT} fill="#b3131f" />
    <path d="M150 62q-22 0-22 24l-20 12-14 118h112l-14-118-20-12q0-24-22-24Z" fill="#120c0c" />
    <path d="M112 74h76l-10-6-6-22h-44l-6 22Z" fill="#120c0c" />
  </g>
);
const oldGnome = (
  <g>
    <rect x="62" y="40" width="176" height="180" rx="80" fill="#e8dfcd" />
    <path d="M150 52L112 116h76Z" fill="#d8222c" />
    <circle cx="150" cy="130" r="30" fill="#f0c9a0" />
    <path d="M118 138q32 68 64 0q-32 20-64 0Z" fill="#fff" />
    <path d="M136 124q5-6 10 0M154 124q5-6 10 0M138 144q12 12 24 0" stroke="#3a2a1d" strokeWidth="3" fill="none" strokeLinecap="round" />
  </g>
);

const CELLS = Array.from({ length: 30 }, (_, i) => [75 + (i % 5) * 37, 55 + Math.floor(i / 5) * 33] as const);

function Scrape({ onDone }: { onDone: () => void }) {
  const [layer, setLayer] = useState(0);
  const [holes, setHoles] = useState<[number, number][]>([]);
  const down = useRef(false);
  const done = layer === 2;

  const scratch = (points: (readonly [number, number])[]) => {
    const next = [...holes, ...points.map(([x, y]) => [x, y] as [number, number])];
    const touched = CELLS.filter(([cx, cy]) => next.some(([x, y]) => Math.hypot(x - cx, y - cy) < 26)).length;
    if (touched < CELLS.length * 0.8) return setHoles(next);
    sfxChime();
    setHoles([]);
    setLayer(layer + 1);
  };
  const at = (e: PointerEvent<SVGSVGElement>) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()!.inverse());
    const last = holes[holes.length - 1];
    if (done || (last && Math.hypot(last[0] - p.x, last[1] - p.y) < 10)) return;
    if (holes.length % 5 === 0) sfxRustle();
    scratch([[p.x, p.y]]);
  };

  return (
    <>
      <svg
        className="pw-wall"
        viewBox="0 0 300 260"
        tabIndex={0}
        role="img"
        aria-label={t.scrapeHint[0]}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          down.current = true;
          at(e);
        }}
        onPointerMove={(e) => down.current && at(e)}
        onPointerUp={() => (down.current = false)}
        onPointerCancel={() => (down.current = false)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || done) return;
          e.preventDefault();
          scratch(CELLS.slice(holes.length, holes.length + 10));
        }}
      >
        <Wall />
        {layer > 0 ? <text x="150" y="146" textAnchor="middle" className="pw-sign">{t.sign}</text> : null}
        <mask id="pw-holes" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="260">
          <rect width="300" height="260" fill="#fff" />
          {holes.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="24" fill="#000" />
          ))}
        </mask>
        {layer === 0 ? oldGnome : null}
        {done ? null : <g mask="url(#pw-holes)">{layer === 0 ? coat : oldGnome}</g>}
        {done ? (
          <g opacity=".35">{oldGnome}</g>
        ) : null}
        {done ? <text x="150" y="146" textAnchor="middle" className="pw-sign">{t.sign}</text> : null}
      </svg>
      {done ? (
        <>
          <p className="pw-says" role="status">{t.old} Ниже подпись: «{t.sign}».</p>
          <Go onClick={onDone}>{t.toMix}</Go>
        </>
      ) : (
        <p className="cf-note" role="status">{t.scrapeHint[layer]}</p>
      )}
    </>
  );
}

const share = (parts: readonly number[]) => {
  const all = parts.reduce((a, b) => a + b, 0) || 1;
  return parts.map((n) => n / all);
};
const colour = (parts: readonly number[]) => {
  const s = share(parts);
  return `rgb(${[0, 1, 2].map((c) => Math.round(t.tubes.reduce((sum, tube, i) => sum + tube.rgb[c] * s[i], 0))).join(",")})`;
};

function Mix({ onDone }: { onDone: () => void }) {
  const [drops, setDrops] = useState([0, 0, 0]);
  const total = drops[0] + drops[1] + drops[2];
  const s = share(drops);
  const want = share(t.target);
  const match = total > 0 && s.every((v, i) => Math.abs(v - want[i]) < 0.06);
  const mud = !match && total >= 14;
  const lack = want.map((v, i) => v - s[i]);
  const said = match ? t.match : mud ? t.mud : total ? t.near[lack.indexOf(Math.max(...lack))] : t.empty;
  const drop = (i: number) => {
    sfxFlop();
    const next = drops.map((n, k) => (k === i ? n + 1 : n));
    setDrops(next);
    if (share(next).every((v, k) => Math.abs(v - want[k]) < 0.06)) sfxChime(0.2);
  };
  return (
    <>
      <div className="pw-swatches">
        {[[t.wall, colour(t.target)], [t.mine, total ? colour(drops) : "#e8dfcd"]].map(([name, fill]) => (
          <figure key={name}>
            <svg viewBox="-28 -26 56 52" aria-hidden="true"><path d={BLOT} fill={fill} /></svg>
            <figcaption>{name}</figcaption>
          </figure>
        ))}
      </div>
      {match ? <p className="pw-says">«{t.line}»</p> : null}
      <p className={mud ? "cf-red" : "cf-note"} role="status">{total ? said : t.mixHint}</p>
      {match ? (
        <Go onClick={onDone}>{t.toBlots}</Go>
      ) : (
        <>
          <div className="pw-tubes">
            {t.tubes.map((tube, i) => (
              <button key={tube.id} type="button" disabled={mud} onClick={() => drop(i)}>
                <i style={{ background: `rgb(${tube.rgb.join(",")})` }} />
                {tube.name}
                <b>{drops[i]}</b>
              </button>
            ))}
          </div>
          <button type="button" className="cf-link" onClick={() => { sfxTap(); setDrops([0, 0, 0]); }}>{t.wash}</button>
        </>
      )}
    </>
  );
}

const WIPE = 14;
const LIFE = 2600;
type Blot = { id: number; x: number; y: number; born: number };

/** The blots fly at the line; three that dry on it and it is all over again. */
function Blots({ onDone }: { onDone: () => void }) {
  const [on, setOn] = useState(false);
  const [lost, setLost] = useState(false);
  const [blots, setBlots] = useState<Blot[]>([]);
  const [wiped, setWiped] = useState(0);
  const [dried, setDried] = useState<Blot[]>([]);
  const next = useRef(0);
  // every lost round the blots dry more slowly
  const losses = useRef(0);
  const done = wiped >= WIPE;

  useEffect(() => {
    if (!on || done) return;
    const timer = window.setInterval(() => {
      const id = next.current++;
      sfxFlop();
      setBlots((list) => [...list, { id, x: 45 + ((id * 97) % 210), y: 90 + ((id * 53) % 90), born: Date.now() }]);
    }, 850);
    const dry = window.setInterval(() => {
      setBlots((list) => {
        const old = list.filter((b) => Date.now() - b.born > LIFE + losses.current * 700);
        if (!old.length) return list;
        setDried((d) => [...d, ...old.filter((b) => !d.some((x) => x.id === b.id))]);
        return list.filter((b) => !old.includes(b));
      });
    }, 150);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(dry);
    };
  }, [on, done]);

  useEffect(() => {
    if (dried.length < 3) return;
    sfxOops();
    losses.current += 1;
    setOn(false);
    setLost(true);
    setBlots([]);
  }, [dried]);

  const wipe = (id: number) => {
    sfxTap();
    setBlots((list) => list.filter((b) => b.id !== id));
    setWiped((n) => n + 1);
  };
  const begin = () => {
    setLost(false);
    setDried([]);
    setWiped(0);
    setOn(true);
  };
  const splat = (b: Blot, extra: ReactNode, props: object = {}) => (
    <g key={b.id} transform={`translate(${b.x} ${b.y})`} {...props}>
      {extra}
    </g>
  );

  return (
    <>
      <h3>«{t.threat}»</h3>
      <svg className="pw-wall" viewBox="0 0 300 260">
        <Wall />
        <text x="150" y="128" textAnchor="middle" className="pw-line">Новый босс</text>
        <text x="150" y="162" textAnchor="middle" className="pw-line">смотрит на тебя</text>
        {dried.map((b) => splat(b, <path d={BLOT} fill="#2a1a3a" transform="scale(1.4)" />))}
        {blots.map((b) =>
          splat(b, (
            <>
              <circle r="30" fill="transparent" />
              <path className="pw-blot" d={BLOT} fill="#3b2466" />
            </>
          ), {
            role: "button",
            tabIndex: 0,
            "aria-label": "клякса",
            onPointerDown: () => wipe(b.id),
            onPointerEnter: (e: PointerEvent) => e.buttons && wipe(b.id),
            onKeyDown: (e: KeyboardEvent) => e.key === "Enter" && wipe(b.id),
          }),
        )}
        {done ? (
          <g transform="translate(236 210) rotate(20)" fill="none" strokeWidth="3">
            {["#d8222c", "#f6c41c", "#2a78d0", "#43b883", "#8a4fb0"].map((c, i) => (
              <ellipse key={c} rx={4 + i * 4} ry={6 + i * 5} stroke={c} />
            ))}
          </g>
        ) : null}
      </svg>
      {done ? (
        <>
          <p className="pw-says" role="status">{t.blotDone}</p>
          <Go onClick={onDone}>{t.toPick}</Go>
        </>
      ) : (
        <>
          <p className={lost ? "cf-red" : "cf-note"} role="status">{lost ? t.blotLost : `${t.blotHint} ${wiped}/${WIPE}`}</p>
          {on ? null : <Go onClick={begin}>{t.start}</Go>}
        </>
      )}
    </>
  );
}

export function PaintWall({ answer, habit, onCaught }: { answer: string; habit: (id: string) => string; onCaught: () => void }) {
  const [stage, setStage] = useStage<Stage>("paint", ["scrape", "mix", "blots", "pick"]);
  const [reply, setReply] = useState<{ who: string; text: string; n: number }>();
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
    sfxFlop();
    if (id !== answer) {
      setReply({ who: gnomeFriends.find((g) => g.id === id)!.title, text: t.wrong[id], n: (reply?.n ?? 0) + 1 });
      return;
    }
    sfxChime(0.2);
    setLive(true);
  };

  if (live) {
    return (
      <div className="pw">
        <svg className="pw-splash" viewBox="-28 -26 56 52" aria-hidden="true"><path d={BLOT} fill="#b3131f" /></svg>
        <p className="pw-says" role="status">{t.splashed}</p>
      </div>
    );
  }
  return (
    <div className="pw">
      <StepDots at={["scrape", "mix", "blots", "pick"].indexOf(stage)} />
      {stage === "scrape" ? <Scrape onDone={go("mix")} /> : null}
      {stage === "mix" ? <Mix onDone={go("blots")} /> : null}
      {stage === "blots" ? <Blots onDone={go("pick")} /> : null}
      {stage === "pick" ? (
        <>
          <h3>{t.pick}</h3>
          {reply ? (
            <p key={reply.n} className="pw-says is-hit" role="status"><b>{reply.who}:</b> {reply.text}</p>
          ) : null}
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
