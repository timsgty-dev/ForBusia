import { useEffect, useMemo, useRef, useState } from "react";
import { useAmbience, utter, type Place } from "../../lib/siege/ambience";
import { drawInside, freshInside, INSIDE_W, onNut, stepInside, type InsidePhase } from "../../lib/siege/inside";
import { glass, heartbeat, lunge, rip, staticBurst, tick } from "../../lib/siege/sound";
import { sfxChime } from "../../lib/sfx";
import { Live, place, tallSize } from "./SiegeCanvas";

const places: Record<InsidePhase, Place> = { code: "white", talk: "void", offer: "void", run: "run", crack: "run", screens: "machine", load: "machine", done: "void", over: "void" };

/** From the white flash to "restarted". */
export function SiegeInside({ onDone }: { onDone: () => void }) {
  const size = useMemo(() => tallSize(INSIDE_W), []);
  const box = useRef<HTMLDivElement>(null);
  const state = useRef(freshInside());
  const last = useRef(0);
  const [phase, setPhase] = useState<InsidePhase>("code");
  useAmbience(places[phase]);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    state.current.actor.onTurn = utter;
    let finger: number | null = null;
    const down = (event: PointerEvent) => {
      const s = state.current;
      const at = place(event, element, size);
      if (s.phase !== "offer" || !onNut(size.h, at.x, at.y)) return;
      finger = event.pointerId;
      element.setPointerCapture(event.pointerId);
      s.held = true;
      heartbeat(0.3);
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== finger) return;
      finger = null;
      state.current.held = false;
    };
    element.addEventListener("pointerdown", down);
    element.addEventListener("pointerup", up);
    element.addEventListener("pointercancel", up);
    return () => {
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("pointerup", up);
      element.removeEventListener("pointercancel", up);
    };
  }, [size]);

  const draw = (ctx: CanvasRenderingContext2D, now: number) => {
    const dt = last.current ? Math.min(0.1, now - last.current) : 0;
    last.current = now;
    for (const event of stepInside(state.current, dt)) {
      if (event === "dark") staticBurst();
      if (event === "run") heartbeat(0.45);
      if (event === "smash") glass();
      if (event === "flip") staticBurst();
      if (event === "load") lunge(0.2);
      if (event === "done") sfxChime();
      if (event === "over") onDone();
    }
    const s = state.current;
    if (s.phase !== phase) setPhase(s.phase);
    if (s.phase === "load" && Math.floor(s.age) !== Math.floor(s.age - dt)) tick();
    if (s.phase === "offer" && s.held && Math.floor(s.clung * 1.6) !== Math.floor((s.clung - dt) * 1.6)) rip();
    drawInside(ctx, size.h, s);
  };

  return (
    <div className="sg-full" ref={box} onContextMenu={(event) => event.preventDefault()}>
      <Live film size={size} label="Орешек уходит внутрь приложения" draw={draw} />
    </div>
  );
}
