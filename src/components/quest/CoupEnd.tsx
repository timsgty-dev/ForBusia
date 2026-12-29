import { useEffect, useRef, useState } from "react";
import { coup } from "../../config/questCoup";
import { hrefFor } from "../../hooks/useRoute";
import { makeEndScene, places, things, type EndView, type Point, type Thing } from "../../lib/coupEndScene";
import { writeFirst } from "../../lib/gnomeTrust";
import { sfxChime, sfxRustle, sfxSparkle, sfxTap, sfxThud } from "../../lib/sfx";
import { readQuestDone } from "../../storage/quest";
import { readChat } from "../../storage/questChat";
import { readGnome } from "../../storage/questGnomes";
import "../../styles/quest-coup.css";

const t = coup.end;

/** The four who ran write first, once each. */
function returnGnomes() {
  for (const [id, lines] of Object.entries(t.sorry)) {
    if (!readQuestDone().includes(id) || readGnome(id).hearts <= 0) continue;
    if (!readChat(id).some((message) => message.text === lines[0])) writeFirst(id, lines);
  }
}

/** After the three things come his lines, then the feast with the stamp. */
const FEAST = things.length + coup.end.nut.length;

type Props = { ally: boolean; pinned: boolean; onPin: () => void; onClose?: () => void };

/** The end of the chapter: she hangs up the coat, the hat and the button, then Орешек speaks. */
export function CoupEnd({ ally, pinned, onPin, onClose }: Props) {
  const [step, setStep] = useState(pinned ? FEAST : 0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const view = useRef<Omit<EndView, "since">>({ step, from: null, holding: false, ally });
  const began = useRef(pinned ? -60_000 : performance.now());
  const press = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!onClose) returnGnomes();
  }, [onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    const draw = makeEndScene();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const tick = (now: number) => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * scale);
      const height = Math.round(canvas.clientHeight * scale);
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      if (width && height) draw(c, still ? 1 : now / 1000, width, height, { ...view.current, since: still ? 60 : (now - began.current) / 1000 });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const go = (next: number, from: Point | null = null) => {
    view.current = { step: next, from, holding: false, ally };
    began.current = performance.now();
    setStep(next);
    if (next === 1 || next === 2) sfxThud();
    else if (next === FEAST) {
      sfxThud();
      sfxSparkle(0.9);
    } else if (next === 3 || next === 5) sfxChime();
    else if (next === 4) sfxRustle();
    else sfxTap();
  };

  /** A point of the screen in the units of the scene (see Stage.frame). */
  const spot = (event: React.PointerEvent): Point => {
    const box = event.currentTarget.getBoundingClientRect();
    const k = Math.min(box.width / 360, box.height / 640);
    return { x: (event.clientX - box.left - (box.width - 360 * k) / 2) / k, y: (event.clientY - box.top - box.height / 2) / k + 320 };
  };
  const thing: Thing | undefined = things[step];
  const near = (a: Point, b: Point, far: number) => Math.hypot(a.x - b.x, a.y - b.y) < far;

  const down = (event: React.PointerEvent) => {
    if (!thing) return;
    const at = spot(event);
    if (!near(at, places[thing].wait, thing === "coat" ? 95 : 62)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    press.current = { x: event.clientX, y: event.clientY };
    view.current = { ...view.current, holding: true, from: thing === "coat" ? { x: at.x, y: at.y - 60 } : at };
    sfxRustle();
  };
  const move = (event: React.PointerEvent) => {
    if (!press.current) return;
    view.current = { ...view.current, from: spot(event) };
  };
  const up = (event: React.PointerEvent) => {
    const start = press.current;
    press.current = null;
    if (!start || !thing) return;
    const at = spot(event);
    // a tap without a pull: it goes by itself
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 8) return go(step + 1);
    if (near(at, places[thing].home, 75)) return go(step + 1, at);
    view.current = { ...view.current, holding: false, from: null };
  };

  return (
    <div className="pt ce" role="group" aria-label={t.heading}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          press.current = null;
          view.current = { ...view.current, holding: false, from: null };
        }}
      />
      {onClose ? (
        <button type="button" className="pt-back" onClick={onClose} aria-label="Закрыть">✕</button>
      ) : (
        <a className="pt-back" href={hrefFor({ name: "questTasks" })} aria-label="К задачам">←</a>
      )}
      {step === FEAST ? <p className="ce-stamp">{t.stamp}</p> : null}
      <div className="pt-panel" aria-live="polite">
        {thing ? (
          <>
            <p className="pt-says" key={thing}>{t.hang[thing].say}</p>
            <button type="button" className="pt-reply is-go" onClick={() => go(step + 1)}>{t.hang[thing].act}</button>
          </>
        ) : step < FEAST ? (
          <>
            
            <p className="pt-says" key={step}><b>Орешек</b>{t.nut[step - 3]}</p>
            <button type="button" className="pt-reply is-go" onClick={() => go(step + 1)}>{t.next[step - 3]}</button>
          </>
        ) : pinned ? (
          <>
            <p className="pt-says">{t.pinned}</p>
            <a className="pt-reply is-go" href={hrefFor({ name: "questIdeas" })}>{t.toBoard}</a>
          </>
        ) : (
          <button type="button" className="pt-reply is-yes" onClick={() => { sfxChime(); onPin(); }}>{t.pin}</button>
        )}
      </div>
    </div>
  );
}

/** For the author menu: the whole scene, nothing is saved. */
export function CoupEndShow({ onDone }: { onDone: () => void }) {
  return <CoupEnd ally pinned={false} onPin={onDone} onClose={onDone} />;
}
