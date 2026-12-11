import { useEffect, useRef } from "react";
import {
  SPRITE_H,
  SPRITE_W,
  drawOreshek,
  restPose,
  type Pose,
} from "./oreshekArt";

export type OreshekMood = "idle" | "talking" | "offended";

type Props = {
  mood: OreshekMood;
  /** Walks along the nearest .nut strip, stopping to do his things. */
  roam?: boolean;
  /** Grows with every poke: he is pleased (and will not admit it). */
  pokes: number;
};

type Act = {
  ms: number;
  /** p — progress 0…1, s — seconds since the start. */
  pose: (p: number, s: number) => Partial<Pose>;
};

const hump = (p: number, from: number, to: number) =>
  p <= from || p >= to ? 0 : Math.sin(((p - from) / (to - from)) * Math.PI);

/** Things he does when nobody needs him. */
const idleActs: Act[] = [
  {
    // looks around
    ms: 3200,
    pose: (p) => ({ turn: p < 0.4 ? -0.5 : p < 0.82 ? 0.5 : 0, lookY: p > 0.55 && p < 0.75 ? -1 : 0 }),
  },
  {
    // waves
    ms: 2200,
    pose: (p, s) => ({
      armR: p < 0.1 || p > 0.9 ? 0.5 : 0.95 + Math.sin(s * 15) * 0.2,
      eyes: "happy",
      mouth: "smile",
      sway: Math.sin(s * 8) * 0.08,
    }),
  },
  {
    // two hops
    ms: 1300,
    pose: (p) => {
      const jump = Math.abs(Math.sin(p * Math.PI * 2));
      return {
        lift: jump * 7,
        stretch: jump > 0.25 ? 2 : -4,
        armL: jump * 0.6,
        armR: jump * 0.6,
        mouth: "smile",
        sway: (0.5 - jump) * 0.3,
      };
    },
  },
  {
    // yawns
    ms: 2800,
    pose: (p) => ({
      stretch: hump(p, 0.1, 0.8) * 3,
      eyes: p < 0.12 ? "half" : p < 0.78 ? "closed" : "half",
      mouth: p > 0.2 && p < 0.72 ? "yawn" : "none",
      armL: hump(p, 0.15, 0.8) * 0.9,
      armR: hump(p, 0.2, 0.8) * 0.5,
    }),
  },
  {
    // dozes off and wakes up with a start
    ms: 8500,
    pose: (p, s) =>
      p < 0.1
        ? { eyes: "half" }
        : p < 0.92
          ? { eyes: "closed", stretch: -1.5 + Math.sin(s * 1.8) * 1.5, sway: 0.18, effect: { kind: "zzz", t: s / 2.4 } }
          : { lift: hump(p, 0.92, 0.98) * 5, stretch: 2, armL: 0.6, armR: 0.6, mouth: "open" },
  },
  {
    // sneezes
    ms: 2000,
    pose: (p, s) =>
      p < 0.5
        ? { eyes: "half", mouth: "open", stretch: p * 7, sway: -p * 0.4 }
        : p < 0.68
          ? { eyes: "closed", mouth: "yawn", stretch: -5, sway: 0.6, effect: { kind: "drop", t: (p - 0.5) * 4 } }
          : { eyes: p < 0.8 ? "closed" : "open", mouth: "pout", sway: Math.sin(s * 22) * (1 - p) * 0.8 },
  },
  {
    // scratches his sprout
    ms: 2000,
    pose: (_p, s) => ({
      armL: 1.25 + Math.sin(s * 20) * 0.1,
      sway: Math.sin(s * 20) * 0.16,
      eyes: "closed",
      mouth: "smile",
      turn: 0.12,
    }),
  },
  {
    // hums a tune
    ms: 4200,
    pose: (_p, s) => ({
      turn: Math.sin(s * 3.6) * 0.3,
      sway: Math.sin(s * 3.6 - 0.6) * 0.28,
      stretch: Math.abs(Math.sin(s * 3.6)) * 2 - 1,
      footL: Math.sin(s * 3.6) > 0.5 ? 2 : 0,
      footR: Math.sin(s * 3.6) < -0.5 ? 2 : 0,
      eyes: "happy",
      mouth: "open",
      effect: { kind: "note", t: s / 1.4 },
    }),
  },
  {
    // a full turn around, just because
    ms: 1700,
    pose: (p, s) => ({
      turn: Math.min(1, p * 1.25) * Math.PI * 2,
      footL: Math.sin(s * 18) > 0 ? 2 : 0,
      footR: Math.sin(s * 18) < 0 ? 2 : 0,
      sway: -0.22,
      mouth: "smile",
    }),
  },
];

/** Offended: with his back to you, sometimes checks if you are still there. */
const peekAct: Act = {
  ms: 2300,
  pose: (p) => ({ turn: p > 0.15 && p < 0.8 ? Math.PI * 0.42 : Math.PI, eyes: "cross" }),
};

const pleasedAct: Act = {
  ms: 1500,
  pose: (p) => ({
    lift: hump(p, 0, 0.35) * 5,
    stretch: p < 0.35 ? 2 : p < 0.5 ? -3 : 0,
    eyes: "happy",
    mouth: "smile",
    sway: Math.sin(p * 18) * 0.15,
    effect: { kind: "heart", t: Math.min(0.99, p) },
  }),
};

const FRAME_MS = 1000 / 16;
const WALK_SPEED = 30; // px per second
const TALK_S = 1.6;

const between = (a: number, b: number) => a + Math.random() * (b - a);

export function OreshekSprite({ mood, roam = false, pokes }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const moodRef = useRef(mood);
  const moodSince = useRef(performance.now());
  const pokesRef = useRef(pokes);

  useEffect(() => {
    moodRef.current = mood;
    moodSince.current = performance.now();
  }, [mood]);

  useEffect(() => {
    pokesRef.current = pokes;
  }, [pokes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const figure = canvas.parentElement;
    const strip = roam ? canvas.closest<HTMLElement>(".nut") : null;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      drawOreshek(ctx, { ...restPose, turn: mood === "offended" ? Math.PI : 0 });
      return;
    }

    let act: Act | null = null;
    let actStart = 0;
    let nextAct = performance.now() + between(1200, 3000);
    let nextBlink = performance.now() + between(800, 2500);
    let lastAct: Act | null = null;
    let seenPokes = pokesRef.current;
    let turn = 0;
    let x = between(0, 120);
    let target: number | null = null;
    let last = performance.now();
    let frame = 0;
    let gaze: { x: number; y: number; at: number } | null = null;

    const start = (next: Act, now: number) => {
      act = next;
      actStart = now;
    };

    const onPointer = (event: PointerEvent) => {
      gaze = { x: event.clientX, y: event.clientY, at: performance.now() };
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < FRAME_MS) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const s = now / 1000;
      const currentMood = moodRef.current;
      const offended = currentMood === "offended";

      if (pokesRef.current !== seenPokes) {
        seenPokes = pokesRef.current;
        if (!offended) start(pleasedAct, now);
      }
      if (act && now - actStart >= act.ms) {
        act = null;
        nextAct = now + between(1800, 4500);
      }
      // a change of mood interrupts whatever he was doing
      if (act && act !== pleasedAct && (offended ? act !== peekAct : currentMood === "talking")) {
        act = null;
      }

      const pose: Pose = {
        ...restPose,
        // breathing
        stretch: Math.sin(s * 2.6) * 1.1,
        sway: Math.sin(s * 1.7) * 0.07,
      };
      let turnTo = offended ? Math.PI : 0;

      if (!act && target === null && currentMood !== "talking" && now > nextAct) {
        if (offended) {
          start(peekAct, now);
        } else if (strip && Math.random() < 0.6) {
          target = between(0, Math.max(0, strip.clientWidth - canvas.clientWidth));
        } else {
          const choice = idleActs.filter((a) => a !== lastAct);
          lastAct = choice[Math.floor(Math.random() * choice.length)];
          start(lastAct, now);
        }
      }

      // walking
      if (strip && figure) {
        x = Math.min(x, Math.max(0, strip.clientWidth - canvas.clientWidth));
        if (target !== null && currentMood === "idle" && !act) {
          const left = target - x;
          const step = WALK_SPEED * dt;
          if (Math.abs(left) <= step) {
            x = target;
            target = null;
            nextAct = now + between(700, 2500);
          } else {
            x += Math.sign(left) * step;
            turnTo = Math.sign(left) * 0.75;
            const phase = Math.sin(s * 11);
            pose.footL = Math.max(0, phase) * 3;
            pose.footR = Math.max(0, -phase) * 3;
            pose.lift = Math.abs(phase) > 0.8 ? 1 : 0;
            pose.armL = 0.12 + phase * 0.14;
            pose.armR = 0.12 - phase * 0.14;
            pose.sway = -Math.sign(left) * 0.16 + phase * 0.08;
          }
        } else if (currentMood !== "idle") {
          target = null;
        }
        figure.style.transform = `translateX(${Math.round(x)}px)`;
      }

      if (currentMood === "talking" && !act) {
        const talked = (now - moodSince.current) / 1000;
        if (talked < TALK_S) {
          pose.mouth = Math.sin(talked * 24) > 0 ? "open" : "none";
          pose.armR = 0.25 + Math.sin(talked * 9) * 0.2;
          pose.stretch += Math.sin(talked * 12);
        }
      } else if (!act && target === null && gaze && now - gaze.at < 2500) {
        // follows the finger or the mouse with his eyes
        const box = canvas.getBoundingClientRect();
        const dx = gaze.x - (box.left + box.width / 2);
        const dy = gaze.y - (box.top + box.height / 2);
        if (!offended) {
          turnTo = Math.max(-0.5, Math.min(0.5, dx / 260));
          pose.lookY = dy < -90 ? -1 : dy > 90 ? 1 : 0;
        }
      }

      if (act) {
        const ms = now - actStart;
        const extra = act.pose(Math.min(1, ms / act.ms), ms / 1000);
        Object.assign(pose, extra);
        turnTo = extra.turn ?? turnTo;
      }

      if (now > nextBlink) {
        if (pose.eyes === "open" || pose.eyes === "cross") pose.eyes = "closed";
        // sometimes blinks twice
        if (now > nextBlink + 130) nextBlink = now + (Math.random() < 0.2 ? 160 : between(1800, 5200));
      }

      turn += (turnTo - turn) * 0.34;
      if (!act && !offended && turn > Math.PI) turn -= Math.PI * 2;
      pose.turn = turn;
      drawOreshek(ctx, pose);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
    };
    // the loop reads mood and pokes from refs and must survive their changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roam]);

  return (
    <canvas
      ref={canvasRef}
      className="nut-sprite"
      width={SPRITE_W}
      height={SPRITE_H}
      aria-hidden="true"
    />
  );
}
