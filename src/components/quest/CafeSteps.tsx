import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { questCafe as t } from "../../config/questCafe";
import { useWakeLock } from "../../hooks/useWakeLock";
import { sfxBubble, sfxChime, sfxRustle, sfxSelect, sfxSparkle, sfxTap } from "../../lib/sfx";
import type { CafeState, Player } from "../../storage/questCafe";

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <div className={`cf-card ${className}`}>
      {title ? <h2>{title}</h2> : null}
      {children}
    </div>
  );
}

type GoProps = { children: ReactNode; onClick: () => void; quiet?: boolean; disabled?: boolean };

export function Go({ children, onClick, quiet, disabled }: GoProps) {
  return (
    <button type="button" className={`tr-button${quiet ? " is-quiet" : ""}`} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

/** Seconds left of a countdown that begins when it starts running. */
export function useCountdown(seconds: number, running = true): number {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (!running) return;
    const ends = Date.now() + seconds * 1000;
    const tick = () => setLeft(Math.max(0, Math.ceil((ends - Date.now()) / 1000)));
    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [seconds, running]);
  return left;
}

/* ---------- the napkin: the dried coffee is wiped off with a finger ---------- */

const SIZE = { w: 320, h: 250 };
/** This much wiped off is enough, the rest goes by itself. */
const ENOUGH = 0.5;

/** Dried coffee: overlapping stains, each darker at its edge. x, y, radius. */
const STAINS = [
  [80, 70, 92], [190, 60, 100], [268, 98, 80], [70, 168, 92], [172, 172, 104], [266, 186, 86], [130, 112, 92],
];

function pourCoffee(c: CanvasRenderingContext2D) {
  for (const [x, y, r] of STAINS) {
    const g = c.createRadialGradient(x, y, r * 0.2, x, y, r);
    g.addColorStop(0, "rgba(104, 62, 30, 0.96)");
    g.addColorStop(0.86, "rgba(122, 74, 36, 0.95)");
    g.addColorStop(0.95, "rgba(74, 40, 16, 0.96)");
    g.addColorStop(1, "rgba(110, 66, 32, 0)");
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
}

/** How many of the sampled points are still under the coffee. */
function coffeeLeft(canvas: HTMLCanvasElement): number {
  const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
  let n = 0;
  for (let i = 3; i < data.length; i += 64) if (data[i] > 90) n += 1;
  return n;
}

function pointOn(event: PointerEvent<HTMLCanvasElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * SIZE.w,
    y: ((event.clientY - box.top) / box.height) * SIZE.h,
  };
}

export function NapkinWipe({ onGo }: { onGo: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fullRef = useRef(1);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const [clean, setClean] = useState(false);
  const n = t.napkin;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const c = canvas.getContext("2d", { willReadFrequently: true })!;
    c.clearRect(0, 0, SIZE.w, SIZE.h);
    pourCoffee(c);
    fullRef.current = coffeeLeft(canvas) || 1;
  }, []);

  const finish = () => {
    if (clean) return;
    sfxSparkle();
    setClean(true);
  };

  const wipe = (event: PointerEvent<HTMLCanvasElement>) => {
    const from = lastRef.current;
    if (clean || !from) return;
    const to = pointOn(event);
    const c = event.currentTarget.getContext("2d")!;
    c.globalCompositeOperation = "destination-out";
    c.lineWidth = 44;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(from.x, from.y);
    // a single touch wipes a dot
    c.lineTo(to.x + 0.1, to.y);
    c.stroke();
    lastRef.current = to;
  };

  const start = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    lastRef.current = pointOn(event);
    sfxRustle();
    wipe(event);
  };

  const stop = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!lastRef.current) return;
    lastRef.current = null;
    if (1 - coffeeLeft(event.currentTarget) / fullRef.current > ENOUGH) finish();
  };

  return (
    <Card title={n.title}>
      <p role="status">{clean ? n.found : n.text}</p>
      <div className={`cf-napkin${clean ? " is-clean" : ""}`}>
        {/* a screen reader must not give it away before it is wiped */}
        <div aria-hidden={!clean}>
          <b>
            {n.cafeStart}
            {n.cafeRest}
          </b>
          {t.place ? <small>{t.place.title}</small> : null}
          <i>{n.line}</i>
        </div>
        <canvas
          ref={canvasRef}
          width={SIZE.w}
          height={SIZE.h}
          aria-hidden="true"
          onPointerDown={start}
          onPointerMove={wipe}
          onPointerUp={stop}
          onPointerCancel={stop}
        />
      </div>
      {clean ? (
        <>
          <p className="cf-note">{t.place ? t.cityTask.replace("{where}", t.place.where) : t.anyPlace}</p>
          <Go onClick={onGo}>{n.go}</Go>
        </>
      ) : (
        <button type="button" className="cf-link" onClick={finish}>
          {n.skip}
        </button>
      )}
    </Card>
  );
}

/* ---------- the roles ---------- */

const roleOf = (id: string) => t.roles.list.find((role) => role.id === id) ?? t.roles.list[0];

/** Two different roles at random. */
export function dealRoles(): Record<Player, string> {
  const ids = t.roles.list.map(({ id }) => id);
  const her = ids.splice(Math.floor(Math.random() * ids.length), 1)[0];
  return { her, tim: ids[Math.floor(Math.random() * ids.length)] };
}

export function RoleCards({ roles, onDone }: { roles: Record<Player, string>; onDone: () => void }) {
  const [player, setPlayer] = useState<Player>("her");
  const [open, setOpen] = useState(false);
  const r = t.roles;
  const role = roleOf(roles[player]);
  return (
    <Card title={player === "her" ? r.hers : r.his}>
      <p>{player === "her" ? r.hersText : r.hisText}</p>
      {open ? (
        <div className="cf-role is-open" role="status">
          <strong>{role.title}</strong>
          <span>{role.text}</span>
        </div>
      ) : (
        <button
          type="button"
          className="cf-role"
          onClick={() => {
            sfxRustle();
            setOpen(true);
          }}
        >
          {r.flip}
        </button>
      )}
      <Go
        disabled={!open}
        onClick={() => {
          sfxSelect();
          setOpen(false);
          if (player === "her") setPlayer("tim");
          else onDone();
        }}
      >
        {r.hide}
      </Go>
    </Card>
  );
}

/** Each names the role of the other; only then both are shown. */
export function RoleGuess({
  roles,
  onDone,
}: {
  roles: Record<Player, string>;
  onDone: (guesses: Record<Player, string>) => void;
}) {
  const [her, setHer] = useState<string | null>(null);
  const [tim, setTim] = useState<string | null>(null);
  const g = t.guess;

  if (her !== null && tim !== null) {
    const line = (player: Player, caught: boolean) => (
      <p className="cf-reveal">
        {g.was.replace("{who}", t.players[player]).replace("{role}", roleOf(roles[player]).title)}
        <b className={caught ? "is-caught" : undefined}>
          {caught ? (player === "her" ? g.rightHer : g.right) : g.wrong}
        </b>
      </p>
    );
    return (
      <Card title={g.title}>
        {line("her", tim === roles.her)}
        {line("tim", her === roles.tim)}
        <Go onClick={() => onDone({ her, tim })}>{g.go}</Go>
      </Card>
    );
  }
  return (
    <Card title={g.title}>
      <p>{her === null ? g.hers : g.his}</p>
      <div className="cf-options">
        {t.roles.list.map(({ id, title }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              if (her === null) {
                sfxBubble();
                setHer(id);
              } else {
                sfxChime();
                setTim(id);
              }
            }}
          >
            {title}
          </button>
        ))}
      </div>
    </Card>
  );
}

/* ---------- the minute of silence ---------- */

export function Silence({ onEnd }: { onEnd: () => void }) {
  const [on, setOn] = useState(false);
  const s = t.silence;
  if (on) return <SilentMinute onEnd={onEnd} />;
  return (
    <Card title={s.title}>
      <p>{s.text}</p>
      <Go onClick={() => setOn(true)}>{s.start}</Go>
    </Card>
  );
}

/** A black screen with one small light; not a sound, not even at the end. */
function SilentMinute({ onEnd }: { onEnd: () => void }) {
  const left = useCountdown(t.silence.seconds);
  useWakeLock(true);
  return (
    <div className="cf-dark" role="dialog" aria-modal="true" aria-label={t.silence.title}>
      {left ? (
        <i aria-hidden="true" />
      ) : (
        <>
          <p role="status">{t.silence.end}</p>
          <Go quiet onClick={onEnd}>
            {t.silence.go}
          </Go>
        </>
      )}
    </div>
  );
}

/* ---------- the journal ---------- */

const SHOWN = 5;

const clock = (at: number) =>
  new Date(at).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" });

/** The notes of one kind of visitor go in turn. */
function noteOf(journal: CafeState["journal"], index: number): string {
  const { id } = journal[index];
  const notes = t.watch.visitors.find((visitor) => visitor.id === id)?.notes ?? [""];
  const before = journal.slice(0, index).filter((entry) => entry.id === id).length;
  return notes[before % notes.length];
}

export function Journal({ journal, onAdd }: { journal: CafeState["journal"]; onAdd: (id: string) => void }) {
  const w = t.watch;
  const lines = journal.map(({ at }, i) => ({ at, text: noteOf(journal, i), key: i }));
  return (
    <section className="cf-journal" aria-label={w.journal}>
      <h3>{w.journal}</h3>
      <p className="cf-note">{w.journalHint}</p>
      <div className="cf-chips">
        {w.visitors.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              sfxTap();
              onAdd(id);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <ol>
        {lines
          .slice(-SHOWN)
          .reverse()
          .map(({ at, text, key }) => (
            <li key={key}>
              <time>{clock(at)}</time> {text}
            </li>
          ))}
      </ol>
    </section>
  );
}
