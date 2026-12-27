import { useMemo, useRef, useState, type PointerEvent } from "react";
import { siege, siegeRules } from "../../config/questSiege";
import { readSiege } from "../../storage/questSiege";
import { sfxChime, sfxPsst, sfxRustle, sfxTap } from "../../lib/sfx";
import { disc, glow, rnd, type Ctx } from "../../lib/siege/guardScene";
import { motes } from "../../lib/siege/fx";
import { flare, gurgle, staticBurst } from "../../lib/siege/sound";
import { drawOreshek, restPose, type Pose } from "./oreshekArt";
import { EvidenceFace } from "./Evidence";
import { Live, place, tallSize } from "./SiegeCanvas";
import { SPRITE_H, SPRITE_W } from "./oreshekArt";

const W = 360;
const BIG = 132;

type Phase = "down" | "boot" | "talk" | "spit" | "frame" | "tidy" | "wipe" | "lantern";

const PANE = 44;
/** Points of one pane her finger has to pass, and how many of them are enough. */
const COLS = 4;
const ROWS = 7;
const ENOUGH = 17;

/** The faces of the five memories she lit, one for each pane. */
export function paneFaces() {
  const lit = readSiege().windows.map((w) => siege.guard.memories.find((m) => m.id === w.id)?.emoji ?? "✨");
  return lit.length ? lit : siege.guard.memories.slice(0, siegeRules.windowsNeeded).map((m) => m.emoji);
}

/** The lantern with five panes and no door; `clean` says which panes she has wiped. */
function lantern(ctx: Ctx, x: number, y: number, t: number, clean: boolean[], faces: string[]) {
  const half = (PANE * 5) / 2;
  const count = clean.filter(Boolean).length;
  glow(ctx, x, y, 90 + count * 28, `rgba(255, 200, 110, ${0.12 + count * 0.09})`);
  ctx.strokeStyle = "#c9933f";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y - 86, 22, Math.PI, 0);
  ctx.stroke();
  for (const [dy, wide] of [[-66, 22], [58, 14]] as const) {
    ctx.fillStyle = "#7a5424";
    ctx.beginPath();
    ctx.moveTo(x - half - wide, y + dy + 8);
    ctx.lineTo(x - half + 6, y + dy - 8);
    ctx.lineTo(x + half - 6, y + dy - 8);
    ctx.lineTo(x + half + wide, y + dy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < 5; i += 1) {
    const left = x - half + i * PANE;
    const flicker = clean[i] ? 0.85 + Math.sin(t * 3 + i * 1.7) * 0.15 : 0;
    ctx.fillStyle = clean[i] ? `rgba(255, 196, 92, ${0.55 * flicker})` : "#24173a";
    ctx.fillRect(left, y - 58, PANE, 108);
    ctx.strokeStyle = "#e3b566";
    ctx.lineWidth = 3;
    ctx.strokeRect(left, y - 58, PANE, 108);
    if (clean[i]) {
      ctx.font = "25px system-ui, sans-serif";
      ctx.fillStyle = "#000";
      ctx.fillText(faces[i] ?? "✨", left + PANE / 2, y - 4);
    }
  }
  // the small fire that lives inside
  const beat = 1 + Math.sin(t * 2.2) * 0.2;
  glow(ctx, x, y + 30, 26 * beat, "rgba(255, 230, 160, 0.8)");
  disc(ctx, x, y + 30, 5 * beat, "#fff3cc");
}

/** He, with the ink that is still on him: painted only where his own pixels are. */
function inked(sprite: HTMLCanvasElement, pose: Pose, dirt: number) {
  const paint = sprite.getContext("2d");
  if (!paint) return;
  paint.globalCompositeOperation = "source-over";
  drawOreshek(paint, pose);
  paint.globalCompositeOperation = "source-atop";
  paint.fillStyle = "#08050f";
  for (let i = 0; i < 16; i += 1) {
    const x = rnd(i + 1) * SPRITE_W;
    const y = rnd(i + 21) * SPRITE_H;
    const r = SPRITE_W * (0.05 + rnd(i + 41) * 0.1) * dirt;
    paint.beginPath();
    paint.arc(x, y, r, 0, Math.PI * 2);
    paint.fill();
    paint.fillRect(x - r * 0.3, y, r * 0.6, r * 3);
  }
  paint.globalCompositeOperation = "source-over";
}

/** In the headquarters: he lies in a pool of ink, comes round, and remembers nothing past the wave. */
export function SiegeWake({ onDone }: { onDone: () => void }) {
  const w = siege.wake;
  const size = useMemo(() => tallSize(W), []);
  const sprite = useMemo(() => Object.assign(document.createElement("canvas"), { width: SPRITE_W, height: SPRITE_H }), []);
  const [phase, setPhase] = useState<Phase>("down");
  const [at, setAt] = useState(0);
  const live = useRef({ since: 0, up: 0, dirt: 1, cough: 0 });
  const faces = useMemo(paneFaces, []);
  const box = useRef<HTMLDivElement>(null);
  /** The ink over the lantern, and which points of each pane she has wiped. */
  const wiping = useRef<{ ink: HTMLCanvasElement | null; seen: Set<number>[]; clean: boolean[]; last: { x: number; y: number } | null }>({
    ink: null,
    seen: [0, 1, 2, 3, 4].map(() => new Set<number>()),
    clean: [false, false, false, false, false],
    last: null,
  });
  const lanternY = size.h * 0.6;

  const dig = () => {
    const ink = Object.assign(document.createElement("canvas"), { width: W, height: size.h });
    const paint = ink.getContext("2d");
    if (paint) {
      paint.fillStyle = "#07040d";
      paint.beginPath();
      for (let i = 0; i <= 48; i += 1) {
        const a = (i / 48) * Math.PI * 2;
        const r = 1 + rnd(i % 48) * 0.22;
        paint[i ? "lineTo" : "moveTo"](W / 2 + Math.cos(a) * 142 * r, lanternY - 8 + Math.sin(a) * 112 * r);
      }
      paint.fill();
    }
    wiping.current.ink = ink;
    staticBurst();
    go("wipe");
  };

  const wipe = (event: PointerEvent) => {
    const s = wiping.current;
    if (phase !== "wipe" || !box.current || !s.ink || !event.buttons) {
      s.last = null;
      return;
    }
    const to = place(event, box.current, size);
    const from = s.last ?? to;
    s.last = to;
    const paint = s.ink.getContext("2d");
    if (paint) {
      paint.globalCompositeOperation = "destination-out";
      paint.lineCap = "round";
      paint.lineWidth = 46;
      paint.beginPath();
      paint.moveTo(from.x, from.y);
      paint.lineTo(to.x + 0.1, to.y);
      paint.stroke();
    }
    const steps = 1 + Math.floor(Math.hypot(to.x - from.x, to.y - from.y) / 10);
    for (let k = 0; k <= steps; k += 1) {
      const x = from.x + ((to.x - from.x) * k) / steps;
      const y = from.y + ((to.y - from.y) * k) / steps;
      for (let pane = 0; pane < 5; pane += 1) {
        for (let i = 0; i < COLS * ROWS; i += 1) {
          const px = W / 2 - PANE * 2.5 + pane * PANE + ((i % COLS) + 0.5) * (PANE / COLS);
          const py = lanternY - 58 + (Math.floor(i / COLS) + 0.5) * (108 / ROWS);
          if (Math.hypot(px - x, py - y) < 23) s.seen[pane].add(i);
        }
        if (!s.clean[pane] && s.seen[pane].size >= ENOUGH) {
          s.clean[pane] = true;
          sfxChime();
          if (s.clean.every(Boolean)) {
            flare();
            go("lantern");
          }
        }
      }
    }
  };

  const go = (next: Phase) => {
    live.current.since = performance.now();
    setPhase(next);
  };

  const cough = () => {
    live.current.cough = performance.now();
    gurgle();
  };

  const wake = () => {
    if (phase !== "down") return;
    staticBurst();
    go("boot");
    window.setTimeout(cough, 1300);
    window.setTimeout(cough, 2200);
    window.setTimeout(() => go("talk"), 3600);
  };

  const reply = () => {
    sfxTap();
    if (at + 1 < w.talk.length) setAt(at + 1);
    else {
      cough();
      go("spit");
      window.setTimeout(sfxPsst, 700);
    }
  };

  const draw = (ctx: Ctx, now: number) => {
    const s = live.current;
    const h = size.h;
    const x = W / 2;
    const floor = h * 0.62;
    const passed = (performance.now() - s.since) / 1000;
    const coughing = Math.max(0, 1 - (performance.now() - s.cough) / 500);
    // he gets up after the second cough, and the ink slowly runs off him
    const rising = phase === "down" ? 0 : phase === "boot" ? Math.min(1, Math.max(0, passed - 2) / 1.2) : 1;
    s.up += (rising - s.up) * 0.08;
    s.dirt = Math.max(0.35, s.dirt - (phase === "talk" ? 0.0009 : phase === "down" ? 0 : 0.0004));

    ctx.clearRect(0, 0, W, h);
    const dark = ctx.createRadialGradient(x, floor - 30, 40, x, floor - 30, h * 0.7);
    dark.addColorStop(0, "rgba(8, 4, 16, 0.15)");
    dark.addColorStop(1, "rgba(4, 2, 8, 0.78)");
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, W, h);
    glow(ctx, x, floor - 20, 130, `rgba(255, 196, 110, ${0.1 + s.up * 0.2})`);

    // the pool he lies in
    ctx.save();
    ctx.translate(x, floor + 34);
    ctx.scale(1, 0.28);
    ctx.fillStyle = "#06030c";
    ctx.beginPath();
    for (let i = 0; i <= 40; i += 1) {
      const a = (i / 40) * Math.PI * 2;
      const r = 118 + rnd(i % 40) * 34 + Math.sin(now * 1.3 + i) * 3;
      if (i) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.fill();
    ctx.strokeStyle = "rgba(150, 120, 255, 0.5)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    const found = phase === "wipe" || phase === "lantern";
    const blink = now % 3.4 < 0.14;
    const lying = s.up < 0.5;
    const pose: Pose = lying
      ? { ...restPose, eyes: "closed", mouth: "none", stretch: Math.sin(now * 1.4) * 0.8 }
      : coughing > 0
        ? { ...restPose, eyes: "closed", mouth: "open", stretch: -3 * coughing, armL: 0.6, armR: 0.6 }
        : { ...restPose, eyes: blink ? "closed" : phase === "talk" && at > 1 ? "half" : "open", mouth: phase === "spit" ? "open" : "pout", lookY: phase === "spit" ? 1 : 0 };
    inked(sprite, pose, s.dirt);
    const tall = (BIG * SPRITE_H) / SPRITE_W;
    ctx.save();
    // once something shines in the pool he steps aside and watches
    ctx.translate(x + Math.sin(performance.now() * 0.08) * 7 * coughing - (found ? 96 : 0), floor - 18 + (1 - s.up) * 34 - (found ? 150 : 0));
    ctx.rotate(-(1 - s.up) * 1.45);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, -BIG / 2, -tall / 2, BIG, tall);
    ctx.imageSmoothingEnabled = true;
    ctx.restore();

    // what he coughs out
    if (coughing > 0) {
      for (let i = 0; i < 22; i += 1) {
        const q = 1 - coughing;
        const a = -Math.PI * (0.15 + rnd(i + 5) * 0.7);
        disc(ctx, x + Math.cos(a) * q * (60 + rnd(i) * 120), floor - 30 + Math.sin(a) * q * 110 + q * q * 90, 2 + rnd(i + 9) * 4, "#0a0614");
      }
    }
    if (phase === "boot" && s.up < 0.9) {
      ctx.fillStyle = "rgba(255, 233, 189, 0.3)";
      ctx.fillRect(x - 60, floor + 72, 120, 6);
      ctx.fillStyle = "#ffd36b";
      ctx.fillRect(x - 60, floor + 72, 120 * Math.min(1, passed / 3), 6);
    }
    // the ticket leaps out of him and hangs before her
    if (phase === "spit") {
      const p = Math.min(1, passed / 1.1);
      ctx.save();
      ctx.translate(x + Math.sin(p * Math.PI) * 70, floor - 30 + (h * 0.4 - (floor - 30)) * p - Math.sin(p * Math.PI) * 60);
      ctx.rotate((1 - p) * 9 + Math.sin(now * 1.6) * 0.08);
      ctx.scale(0.35 + p * 0.65, 0.35 + p * 0.65);
      glow(ctx, 0, 0, 120, "rgba(255, 214, 130, 0.5)");
      ctx.fillStyle = "#d9c494";
      ctx.fillRect(-72, -34, 144, 68);
      ctx.fillStyle = "#3a2414";
      ctx.font = "800 20px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("KINO", 0, -12);
      ctx.fillStyle = "#120c1c";
      ctx.beginPath();
      ctx.ellipse(-4, 4, 56, 9, -0.06, 0, Math.PI * 2);
      ctx.fill();
      disc(ctx, 58, -28, 17, "#120c1c");
      ctx.fillStyle = "#3a2414";
      ctx.font = "800 11px system-ui, sans-serif";
      ctx.fillText("ряд 12 · места 7 и 8", 0, 27);
      ctx.restore();
    }
    if (phase === "tidy") {
      glow(ctx, x, floor + 34, 40 + Math.sin(now * 3) * 14, "rgba(255, 214, 130, 0.65)");
      disc(ctx, x, floor + 34, 3, "#fff3cc");
    }
    if (found) {
      const w_ = wiping.current;
      lantern(ctx, x, lanternY, now, w_.clean, faces);
      if (w_.ink) {
        ctx.globalAlpha = phase === "lantern" ? Math.max(0, 1 - passed) : 1;
        ctx.drawImage(w_.ink, 0, 0);
        ctx.globalAlpha = 1;
      }
      // the lights of the room blink once as it shows itself
      if (phase === "wipe" && passed < 0.9 && Math.floor(passed * 12) % 2) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
        ctx.fillRect(0, 0, W, h);
      }
    }
    motes(ctx, W, h, now, "255, 210, 140", 10);
  };

  const line =
    phase === "down" ? w.tap : phase === "boot" ? (live.current.cough ? w.cough : w.boot) : phase === "talk" ? w.talk[at].him : phase === "spit" ? w.spit : phase === "tidy" ? w.tidy : phase === "wipe" ? w.wipe : phase === "lantern" ? w.lantern : "";

  return (
    <div className="sg-wake" ref={box} onClick={wake} onPointerDown={wipe} onPointerMove={wipe} onPointerUp={() => (wiping.current.last = null)}>
      <Live size={size} label="Орешек в чернилах" draw={draw} />
      {line ? (
        <p className="sg-wake-say" key={line} role="status">
          {line}
        </p>
      ) : null}
      {phase === "talk" ? (
        <button key={at} type="button" className="sg-wake-me" onClick={reply}>
          {w.talk[at].me}
        </button>
      ) : null}
      {phase === "spit" ? (
        <button
          type="button"
          className="sg-wake-me"
          onClick={() => {
            sfxRustle();
            sfxChime();
            go("frame");
          }}
        >
          🖼️ {w.take}
        </button>
      ) : null}
      {phase === "frame" ? (
        <>
          <div className="sg-wake-frame">
            <EvidenceFace item={{ ...siege.clue, id: "endocarp", look: "ink", x: 0, y: 0, tilt: 0 }} />
            <p>{w.filled}</p>
          </div>
          <button type="button" className="sg-wake-me" onClick={() => go("tidy")}>
            {w.next}
          </button>
        </>
      ) : null}
      {phase === "tidy" ? (
        <button type="button" className="sg-wake-me" onClick={dig}>
          {w.tidyMe}
        </button>
      ) : null}
      {phase === "lantern" ? (
        <button type="button" className="sg-wake-me" onClick={onDone}>
          🏮 {w.keep}
        </button>
      ) : null}
    </div>
  );
}
