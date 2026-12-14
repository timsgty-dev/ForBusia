import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { oreshekVisits } from "../../config/oreshekVisits";
import {
  sfxBubble,
  sfxFlop,
  sfxLaugh,
  sfxLocked,
  sfxOops,
  sfxPsst,
  sfxShake,
  sfxSnicker,
  sfxSteps,
  whenSoundReady,
} from "../../lib/sfx";
import { markVisitSeen, readSeenVisits } from "../../storage/oreshekVisits";
import {
  SPRITE_H,
  SPRITE_W,
  drawOreshek,
  restPose,
  type Pose,
} from "../quest/oreshekArt";
import "../../styles/oreshek-visit.css";

const { runDay, prankDay, prank } = oreshekVisits;

/** Where his face hits the snow, as a part of the screen width. */
const HOLE_AT = 0.4;
/** On screen he is drawn 1.5 times bigger than the sprite. */
const ACTOR_W = SPRITE_W * 1.5;
/** From his feet to his face when he lies in the snow. */
const FACE_REACH = 52;

type Scene = "run" | "prank";
type Step = "enter" | "psst" | "howto" | "laugh" | "leave";

/** Where he is and what he looks like at one moment. */
type Frame = { x: number; rot: number; lift: number; pose: Partial<Pose> };

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * clamp01(t);
const easeIn = (t: number) => clamp01(t) ** 2;
const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 2;

/** Legs, arms and bounce of a run; `dir` −1 to the left, 1 to the right. */
function running(s: number, dir: number, speed = 22): Partial<Pose> & { lift: number } {
  const phase = Math.sin(s * speed);
  return {
    turn: dir * 0.75,
    footL: Math.max(0, phase) * 3,
    footR: Math.max(0, -phase) * 3,
    armL: 0.3 + phase * 0.3,
    armR: 0.3 - phase * 0.3,
    sway: -dir * 0.3 + phase * 0.1,
    stretch: Math.abs(phase) * 2 - 1,
    lift: Math.abs(phase) * 3,
  };
}

/* The run of day 18, second by second. */
const RUN = {
  start: 0.3,
  trip: 1.8,
  fall: 1.95,
  land: 2.2,
  rise: 3.2,
  up: 3.6,
  shook: 4.4,
  huff: 4.9,
  gone: 6.1,
};

function runFrame(t: number, w: number, s: number): Frame {
  const fallX = w * HOLE_AT + FACE_REACH;
  if (t < RUN.trip) {
    const p = running(s, -1);
    return { x: lerp(w + 60, fallX, (t - RUN.start) / (RUN.trip - RUN.start)), rot: 0, lift: p.lift, pose: { ...p, mouth: "smile" } };
  }
  if (t < RUN.fall) {
    // a foot catches: leans forward, eyes wide
    const k = (t - RUN.trip) / (RUN.fall - RUN.trip);
    return { x: fallX - 4 * k, rot: -22 * k, lift: 2, pose: { turn: -0.75, mouth: "open", armL: 1, armR: 1, footR: 3 } };
  }
  if (t < RUN.land) {
    const k = easeIn((t - RUN.fall) / (RUN.land - RUN.fall));
    return { x: fallX - 4, rot: lerp(-22, -86, k), lift: 6 * (1 - k), pose: { turn: -0.75, mouth: "open", eyes: "closed", armL: 1.2, armR: 1.2 } };
  }
  if (t < RUN.rise) {
    // face down in the snow, legs kicking
    const kick = Math.sin(s * 16);
    return { x: fallX - 4, rot: -86, lift: 0, pose: { turn: -0.75, eyes: "cross", mouth: "pout", footL: Math.max(0, kick) * 3, footR: Math.max(0, -kick) * 3, armL: 0.9, armR: 0.9 } };
  }
  if (t < RUN.up) {
    const k = easeOut((t - RUN.rise) / (RUN.up - RUN.rise));
    return { x: fallX - 4, rot: lerp(-86, 0, k), lift: Math.sin(k * Math.PI) * 6, pose: { turn: -0.75 * (1 - k), eyes: "cross", mouth: "pout" } };
  }
  if (t < RUN.shook) {
    // shakes the snow off, facing you
    return { x: fallX - 4, rot: Math.sin(s * 40) * 6, lift: 0, pose: { turn: 0, eyes: "closed", mouth: "pout", sway: Math.sin(s * 40) * 0.6, stretch: Math.sin(s * 30) * 2, armL: 0.5, armR: 0.5 } };
  }
  if (t < RUN.huff) {
    // a touchy little look back at the hole
    return { x: fallX - 4, rot: 0, lift: 0, pose: { turn: -0.4, lookY: 1, eyes: "cross", mouth: "pout", stretch: 1 } };
  }
  const p = running(s, -1, 26);
  return { x: lerp(fallX - 4, -70, (t - RUN.huff) / (RUN.gone - RUN.huff)), rot: 0, lift: p.lift, pose: p };
}

function scheduleRunSounds() {
  const span = RUN.trip - RUN.start;
  sfxSteps(span, 0.11, 0.8, 0, RUN.start);
  sfxOops(RUN.trip);
  sfxFlop(RUN.land);
  sfxShake(RUN.up);
  sfxSteps(RUN.gone - RUN.huff, 0.1, 0, -0.8, RUN.huff);
}

/* The prank of day 19. */
const ENTER_S = 2;
const LAUGH_S = 2.8;
const LEAVE_S = 1.2;

function prankFrame(step: Step, t: number, w: number, s: number, snickerAge: number): Frame {
  const standX = w * 0.8;
  if (step === "enter") {
    const p = running(s, -1, 12);
    if (t < ENTER_S) {
      return { x: lerp(w + 60, standX, easeOut(t / ENTER_S)), rot: 0, lift: p.lift * 0.5, pose: { ...p, sway: 0.2 } };
    }
    return { x: standX, rot: 0, lift: 0, pose: { turn: 0 } };
  }
  if (step === "psst") {
    // looks at you, hand at his mouth
    return { x: standX, rot: 0, lift: 0, pose: { turn: 0, armL: 1.1, mouth: "open", sway: Math.sin(s * 3) * 0.1 } };
  }
  if (step === "howto") {
    // tries very hard not to laugh
    const holding = snickerAge < 0.35;
    return {
      x: standX + (holding ? Math.sin(s * 60) * 1.5 : 0),
      rot: 0,
      lift: 0,
      pose: { turn: 0, eyes: holding ? "happy" : "half", mouth: holding ? "smile" : "pout", stretch: holding ? 2 : Math.sin(s * 3) * 0.6, armL: 0.6, armR: 0.6 },
    };
  }
  if (step === "laugh") {
    const bounce = Math.abs(Math.sin(s * 13));
    return { x: standX, rot: Math.sin(s * 9) * 5, lift: bounce * 6, pose: { turn: 0, eyes: "happy", mouth: "open", armL: 0.9, armR: 0.9, stretch: bounce * 3 - 1, sway: Math.sin(s * 13) * 0.4 } };
  }
  const p = running(s, 1, 26);
  return { x: lerp(standX, w + 80, t / LEAVE_S), rot: 0, lift: p.lift, pose: { ...p, eyes: "happy", mouth: "smile" } };
}

/**
 * Орешек on the home snow after survey days 18 and 19 (once each).
 * Lives inside .hm-surface, on the edge of the snowdrift.
 */
export function OreshekVisit({
  answered,
  locked,
  replay,
}: {
  answered: Set<number>;
  /** The prank is about the locked «Начать»: with the button open it is skipped. */
  locked: boolean;
  /** For the author's menu: plays this scene and does not remember it. */
  replay?: Scene;
}) {
  const [scene, setScene] = useState<Scene | null>(() => {
    if (replay) return replay;
    const seen = readSeenVisits();
    if (answered.has(runDay) && !seen.has(runDay)) return "run";
    if (locked && answered.has(prankDay) && !seen.has(prankDay)) return "prank";
    return null;
  });
  const [hole, setHole] = useState(() => !replay && readSeenVisits().has(runDay));
  // snow thrown up: where (CSS left) and a key to restart it
  const [puff, setPuff] = useState<{ n: number; left: string } | null>(null);
  const [step, setStep] = useState<Step>("enter");
  const [taps, setTaps] = useState(0);
  const [catcher, setCatcher] = useState<CSSProperties | null>(null);

  const layerRef = useRef<HTMLDivElement>(null);
  const actorRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepRef = useRef<{ step: Step; at: number }>({ step: "enter", at: 0 });
  const snickerRef = useRef(-10);
  // StrictMode runs effects twice in dev: the sounds must be scheduled once
  const soundsFor = useRef<Scene | null>(null);

  const hearSecret = () => {
    if (stepRef.current.step !== "psst") return;
    sfxBubble();
    goTo("howto");
  };

  const goTo = (next: Step) => {
    stepRef.current = { step: next, at: performance.now() };
    setStep(next);
  };

  // the animation loop
  useEffect(() => {
    if (!scene) return;
    const canvas = canvasRef.current;
    const g = canvas?.getContext("2d");
    const layer = layerRef.current;
    if (!g || !layer) return;
    let frame = 0;
    let begin = 0;
    const fired = { land: false, shake: false };
    let ended = false;

    const finish = (day: number) => {
      if (ended) return;
      ended = true;
      if (!replay) markVisitSeen(day);
      setScene(null);
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const w = layer.clientWidth;
      const s = now / 1000;
      let f: Frame;
      if (scene === "run") {
        const t = (now - begin) / 1000;
        f = runFrame(t, w, s);
        if (t >= RUN.land && !fired.land) {
          fired.land = true;
          setHole(true);
          setPuff({ n: 1, left: `${HOLE_AT * 100}%` });
        }
        if (t >= RUN.up && !fired.shake) {
          fired.shake = true;
          setPuff({ n: 2, left: `calc(${HOLE_AT * 100}% + ${FACE_REACH - 4}px)` });
        }
        if (t >= RUN.gone) finish(runDay);
      } else {
        const { step: current, at } = stepRef.current;
        const t = (now - at) / 1000;
        f = prankFrame(current, t, w, s, (now - snickerRef.current) / 1000);
        if (current === "enter" && t >= ENTER_S + 0.4) {
          goTo("psst");
          sfxPsst();
          window.setTimeout(sfxBubble, 650);
        }
        if (current === "laugh" && t >= LAUGH_S) {
          goTo("leave");
          sfxSteps(LEAVE_S, 0.09, 0.6, 1);
        }
        if (current === "leave" && t >= LEAVE_S) finish(prankDay);
      }
      if (actorRef.current) {
        actorRef.current.style.visibility = "visible";
        actorRef.current.style.transform = `translateX(${Math.round(f.x - ACTOR_W / 2)}px)`;
      }
      if (bodyRef.current) {
        bodyRef.current.style.transform = `translateY(${-f.lift}px) rotate(${f.rot}deg)`;
      }
      drawOreshek(g, { ...restPose, ...f.pose });
    };

    const cancel = whenSoundReady(() => {
      begin = performance.now();
      stepRef.current = { step: "enter", at: begin };
      if (soundsFor.current !== scene) {
        soundsFor.current = scene;
        if (scene === "run") scheduleRunSounds();
        else sfxSteps(ENTER_S, 0.16, 0.8, 0.5);
      }
      frame = requestAnimationFrame(tick);
    });
    return () => {
      cancel();
      cancelAnimationFrame(frame);
    };
  }, [scene, replay]);

  // during the prank, an invisible pad lies over the locked «Начать»
  useLayoutEffect(() => {
    if (!locked || scene !== "prank" || step !== "howto") {
      setCatcher(null);
      return;
    }
    const place = () => {
      const surface = layerRef.current?.closest(".hm-surface");
      const button = surface?.querySelector(".hm-start");
      if (!surface || !button) return;
      const a = surface.getBoundingClientRect();
      const b = button.getBoundingClientRect();
      setCatcher({ top: b.top - a.top, left: b.left - a.left, width: b.width, height: b.height });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [locked, scene, step]);

  const pokeLocked = () => {
    const button = layerRef.current
      ?.closest(".hm-surface")
      ?.querySelector<HTMLElement>(".hm-start");
    if (button) {
      button.classList.remove("is-nudged");
      // restart the shake
      void button.offsetWidth;
      button.classList.add("is-nudged");
    }
    sfxLocked();
    const next = taps + 1;
    setTaps(next);
    if (next >= 3 && next % 2 === 1) {
      snickerRef.current = performance.now();
      window.setTimeout(sfxSnicker, 120);
    }
    if (next === Math.ceil(prank.taps / 2)) sfxBubble();
    if (next >= prank.taps) {
      goTo("laugh");
      sfxBubble();
      window.setTimeout(sfxLaugh, 150);
    }
  };

  const bubble =
    scene !== "prank"
      ? null
      : step === "psst"
        ? prank.psst
        : step === "howto"
          ? taps >= Math.ceil(prank.taps / 2)
            ? prank.more
            : prank.howTo
          : step === "laugh"
            ? prank.joke
            : null;

  if (!scene && !hole) return null;

  return (
    <>
      <div ref={layerRef} className="ov-layer">
        {hole ? (
          <span className="ov-hole" style={{ left: `${HOLE_AT * 100}%` }} aria-hidden="true" />
        ) : null}
        {scene ? (
          <div ref={actorRef} className="ov-actor" style={{ width: ACTOR_W }}>
            {bubble ? (
              <button
                key={bubble}
                type="button"
                className={`ov-bubble${step === "psst" ? " is-tappable" : ""}`}
                onClick={hearSecret}
              >
                {bubble}
                {step === "psst" ? <small>{prank.tapMe}</small> : null}
              </button>
            ) : null}
            {/* he says «tap me», so he can be tapped too */}
            <div
              ref={bodyRef}
              className={`ov-body${step === "psst" ? " is-tappable" : ""}`}
              aria-hidden="true"
              onClick={hearSecret}
            >
              <canvas ref={canvasRef} width={SPRITE_W} height={SPRITE_H} />
            </div>
          </div>
        ) : null}
        {scene && puff ? (
          <span key={puff.n} className="ov-puff" style={{ left: puff.left }} aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <i key={i} />
            ))}
          </span>
        ) : null}
      </div>
      {catcher ? (
        <button
          type="button"
          className="ov-catcher"
          style={catcher}
          aria-label="Начать"
          onClick={pokeLocked}
        />
      ) : null}
    </>
  );
}
