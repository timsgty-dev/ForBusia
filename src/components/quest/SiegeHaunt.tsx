import { useEffect, useMemo, useRef, useState } from "react";
import { siege } from "../../config/questSiege";
import { sfxChime, sfxPsst, sfxTap } from "../../lib/sfx";
import { useAmbience } from "../../lib/siege/ambience";
import { corners, drawDoors, freshDoors, inside, moonDark, type Box } from "../../lib/siege/doors";
import { motes } from "../../lib/siege/fx";
import { claw, disc, glow, rnd } from "../../lib/siege/guardScene";
import { cracks } from "../../lib/siege/inside";
import { flare, glass, heartbeat, lunge, staticBurst, tick } from "../../lib/siege/sound";
import { HomeScreen } from "../../screens/HomeScreen";
import { HomeCard } from "../home/HomeCard";
import { Live, tallSize } from "./SiegeCanvas";

const W = 360;
/** How long each door wants her finger. */
const MOON_S = 2.5;
const DOOR_S = 2.8;

/** What lies over the dead home screen: the eyes in its sky, ink, tearing. */
function rot(ctx: CanvasRenderingContext2D, height: number, t: number, hit: number, calm: boolean) {
  ctx.clearRect(0, 0, W, height);
  // the sky looks back
  const open = t % 6 < 0.18 ? 0.1 : Math.min(1, Math.max(0, t - 2.5) / 2);
  for (const side of [-1, 1]) {
    const x = W / 2 + side * 66;
    const y = height * 0.32;
    if (open > 0.02) {
      glow(ctx, x, y, 58, `rgba(255, 20, 50, ${0.35 * open})`);
      ctx.beginPath();
      ctx.moveTo(x - 36, y - side * 10);
      ctx.quadraticCurveTo(x, y - 24 * open, x + 36, y + side * 10);
      ctx.quadraticCurveTo(x, y + 15 * open, x - 36, y - side * 10);
      ctx.fillStyle = "#ff2440";
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + Math.sin(t * 0.8) * 11, y - 3, 3.5, 12 * open, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#1a0004";
      ctx.fill();
    }
  }
  // ink creeping down from the top
  ctx.fillStyle = "#050208";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let x = 0; x <= W; x += 6) {
    const drip = rnd(Math.floor(x / 24)) ** 3 * Math.min(1, t / 14) * 110 * Math.max(0, Math.sin(((x % 24) / 24) * Math.PI)) ** 3;
    ctx.lineTo(x, 8 + Math.sin(x * 0.07 + t) * 5 + drip);
  }
  ctx.lineTo(W, 0);
  ctx.fill();
  // the break he left is still in the glass
  ctx.save();
  ctx.globalAlpha = (calm ? 0.08 : 0.22) + (hit ? 0.55 : 0);
  cracks(ctx, height, 1);
  ctx.restore();
  // fog lies on the town
  for (let i = 0; i < 5; i += 1) {
    ctx.save();
    ctx.translate(((t * (8 + i * 5) + i * 149) % (W + 280)) - 140, height * (0.56 + i * 0.03));
    ctx.scale(3.4, 0.7);
    glow(ctx, 0, 0, 48, "rgba(170, 40, 70, 0.26)");
    ctx.restore();
  }
  // and slowly, from the sides, the hands come into her own screen
  const near = Math.min(1, Math.max(0, t - 6) / 12) * (calm ? 0.45 : 1);
  if (near > 0) {
    for (const [side, y, seed] of [[-1, 0.5, 2], [1, 0.66, 5], [-1, 0.86, 7]] as const) {
      const edge = W / 2 + side * (W / 2 + 46);
      claw(ctx, t, { palm: { x: edge - side * near * (78 + Math.sin(t * 0.7 + seed) * 10), y: height * y }, from: { x: edge + side * 210, y: height * y + 60 }, seed, grip: (Math.sin(t * 0.9 + seed) + 1) / 2, struck: false, eyed: seed === 5 });
    }
  }
  motes(ctx, W, height, t, "255, 70, 90", 10);
  // dead lines, and now and then the picture tears
  ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
  for (let y = 0; y < height; y += 4) ctx.fillRect(0, y, W, 1.4);
  if (t % 3.7 < 0.14 || hit > 0) {
    for (let i = 0; i < 9; i += 1) {
      const y = rnd(Math.floor(t * 20) + i) * height;
      ctx.fillStyle = i % 2 ? "rgba(255, 40, 80, 0.35)" : "rgba(60, 255, 220, 0.22)";
      ctx.fillRect((rnd(i + Math.floor(t * 30)) - 0.5) * 120, y, W, 3 + rnd(i) * 14);
    }
  }
  for (let i = 0; i < 26; i += 1) {
    disc(ctx, rnd(i + 3) * W, height - ((t * (10 + (i % 5) * 6) + rnd(i) * height) % height), 1.2, "rgba(255, 90, 90, 0.6)");
  }
}

type Props = {
  /** The word is broken already: the doors are next. */
  broken: boolean;
  onBreak: () => void;
  onOpen: () => void;
};

/**
 * The home screen after the restart: the same, and dead. No button works. Five
 * taps on «перезагружено» break it, and behind are Даник's hidden doors.
 */
export function SiegeHaunt({ broken, onBreak, onOpen }: Props) {
  const size = useMemo(() => tallSize(W), []);
  const t = siege.haunt;
  const d = siege.doors;
  const box = useRef<HTMLDivElement>(null);
  const scene = useRef(freshDoors());
  const born = useRef(0);
  const last = useRef(0);
  const hit = useRef(0);
  /** Her finger in picture units while it is down. */
  const finger = useRef<{ x: number; y: number } | null>(null);
  const done = useRef(false);
  useAmbience("dead");
  const [jolt, setJolt] = useState(0);
  const [step, setStep] = useState(0);
  const [line, setLine] = useState("");
  const [knocked, setKnocked] = useState(broken);
  if (knocked && scene.current.knocks < d.knocks) {
    scene.current.knocks = d.knocks;
    if (!scene.current.since) scene.current.since = broken ? 9 : 0.001;
  }

  useEffect(() => {
    staticBurst();
  }, []);

  const call = useRef({ onBreak, onOpen });
  call.current = { onBreak, onOpen };

  /** Where things of the real screen are, in picture units; the picture covers it. */
  const measure = () => {
    const element = box.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const scale = Math.max(rect.width / size.w, rect.height / size.h);
    const left = rect.left + (rect.width - size.w * scale) / 2;
    const top = rect.top + (rect.height - size.h * scale) / 2;
    const of = (selector: string): Box => {
      const found = element.querySelector(selector)?.getBoundingClientRect();
      return found ? { x: (found.left - left) / scale, y: (found.top - top) / scale, w: found.width / scale, h: found.height / scale } : { x: 0, y: 0, w: 0, h: 0 };
    };
    const s = scene.current;
    s.word = of(".hm-head p");
    s.moon = of(".hm-disc");
    s.cat = of(".hm-cat");
    const town = of(".hm-town");
    s.door = { x: town.x + town.w * 0.1, y: town.y + town.h - 92, w: 44, h: 76 };
    return { scale, left, top };
  };

  const point = (event: { clientX: number; clientY: number }) => {
    const m = measure();
    return m ? { x: (event.clientX - m.left) / m.scale, y: (event.clientY - m.top) / m.scale } : { x: 0, y: 0 };
  };

  const advance = (s: ReturnType<typeof freshDoors>) => {
    const opened = s.step;
    s.step += 1;
    s.hold = 0;
    s.idle = 0;
    setStep(s.step);
    setLine(d.opened[opened]);
    sfxChime();
    glass();
    hit.current = Date.now() + 260;
  };

  const touchCorner = (x: number, y: number) => {
    const s = scene.current;
    if (s.step !== 1 || !s.since) return;
    const found = corners(s.cat).findIndex((c) => Math.hypot(x - c.x, y - c.y) < 34);
    if (found < 0 || found < s.corners) return;
    if (found === s.corners) {
      s.corners += 1;
      sfxTap();
      if (s.corners === 4) advance(s);
    } else if (s.corners) {
      s.corners = 0;
      sfxPsst();
    }
  };

  const draw = (ctx: CanvasRenderingContext2D, now: number) => {
    born.current ||= now;
    const dt = last.current ? Math.min(0.1, now - last.current) : 0;
    last.current = now;
    const s = scene.current;
    measure();
    if (s.since) {
      const before = s.since;
      s.since += dt;
      if (before < 2.2 && s.since >= 2.2) setLine(d.heard);
      if (before < 2.2 && s.since >= 2.2) call.current.onBreak();
      s.idle += dt;
      if (s.step < 3 && s.idle > 6 && s.idle - dt <= 6) setLine(d.hints[s.step]);
    }
    const at = finger.current;
    const on = at && s.since > 2 && ((s.step === 0 && inside(s.moon, at.x, at.y, 6)) || (s.step === 2 && inside(s.door, at.x, at.y, 26)));
    if (on) {
      const before = s.hold;
      s.hold = Math.min(1, s.hold + dt / (s.step === 0 ? MOON_S : DOOR_S));
      if (Math.floor(before * 7) !== Math.floor(s.hold * 7)) heartbeat(0.25 + s.hold * 0.3);
      if (s.hold >= 1) advance(s);
    } else s.hold = Math.max(0, s.hold - dt * 0.8);
    if (s.step === 3 && !done.current && s.idle > 1.6) {
      done.current = true;
      flare();
      call.current.onOpen();
    }
    rot(ctx, size.h, now - born.current, hit.current > Date.now() ? 1 : 0, s.since > 0);
    drawDoors(ctx, s, now);
    const orb = box.current?.querySelector<HTMLElement>(".hm-disc");
    if (orb) orb.style.filter = `brightness(${1 - moonDark(s) * 0.92})`;
    // through the open door the light takes the whole screen
    if (s.step === 3) {
      ctx.fillStyle = `rgba(255, 240, 205, ${Math.min(1, s.idle / 1.6)})`;
      ctx.fillRect(0, 0, W, size.h);
    }
  };

  return (
    <div
      className={`sg-haunt${knocked ? " is-broken" : ""}${step > 1 ? " is-away" : ""}`}
      ref={box}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture?.(event.pointerId);
        const at = point(event);
        finger.current = at;
        const s = scene.current;
        if (!s.since) {
          if (inside(s.word, at.x, at.y, 16)) {
            s.knocks += 1;
            tick();
            heartbeat(0.3 + s.knocks * 0.08);
            hit.current = Date.now() + 140;
            if (s.knocks >= d.knocks) {
              s.since = 0.001;
              setKnocked(true);
              glass();
            }
            return;
          }
          // everything else is dead
          hit.current = Date.now() + 320;
          setJolt((n) => n + 1);
          lunge(0.2);
          return;
        }
        touchCorner(at.x, at.y);
      }}
      onPointerMove={(event) => {
        if (!finger.current) return;
        const at = point(event);
        finger.current = at;
        touchCorner(at.x, at.y);
      }}
      onPointerUp={() => (finger.current = null)}
      onPointerCancel={() => (finger.current = null)}
    >
      <div className={`sg-haunt-home${jolt ? (jolt % 2 ? " is-jolt" : " is-jolt-too") : ""}`} inert>
        <HomeScreen
          dead
          isOpen
          countdown=""
          nowMs={Date.now()}
          onStart={() => {}}
          eventCard={
            <>
              {t.cards.map((card) => (
                <HomeCard key={card.title} href="#/quest/pechat" tone="upgrade" onClick={() => {}} badge={<span>{card.emoji}</span>} title={card.title} text={card.text} />
              ))}
            </>
          }
        />
      </div>
      <Live film size={size} label="Приложение после перезагрузки" draw={draw} />
      {line ? (
        <p className="sg-whisper" key={line} role="status">
          {line}
        </p>
      ) : null}
    </div>
  );
}
