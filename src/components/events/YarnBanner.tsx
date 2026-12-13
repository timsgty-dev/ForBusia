import { useEffect, useRef, useState } from "react";
import { eventsConfig } from "../../config/events";
import type { ShownEvent } from "../../config/events";
import { hrefFor } from "../../hooks/useRoute";
import { sfxCount, sfxSparkle, sfxTick } from "../../lib/sfx";
import { readYarnPlayed, writeYarnPlayed } from "../../storage/events";
import { CityMap, HUB, MAP, pins, type Point } from "./YarnMap";
import { useMysteryPortal } from "./useMysteryPortal";
import "../../styles/events-yarn.css";

/** The ball runs in from outside, to the middle and back, then all the way round. */
const ROUTE = [0, HUB, 1, 2, HUB, 3, 4, HUB, 5, 6, HUB, 0, 1, 2, 3, 4, 5, 6, 0];
const START: Point = { x: -26, y: 60 };
const REST: Point = { x: 28, y: 222 };
const stops: Point[] = [START, ...ROUTE.map((pin) => pins[pin]), REST];
const LEGS = stops.length - 1;

/** On the first visit she sends the ball this many times, then it runs away. */
const PUSHES = 4;
/** After the last leg the thin threads of the web grow for this long, s. */
const WEB_S = 2.2;

/** Thin threads between the radii, like in a real web. */
const rings = [0.27, 0.5, 0.74].flatMap((part, ring) =>
  Array.from({ length: HUB }, (_, i) => {
    const hub = pins[HUB];
    const on = (pin: Point): Point => ({
      x: hub.x + (pin.x - hub.x) * part,
      y: hub.y + (pin.y - hub.y) * part,
    });
    const [a, b] = [on(pins[i]), on(pins[(i + 1) % HUB])];
    // sags towards the middle
    const x = ((a.x + b.x) / 2) * 0.84 + hub.x * 0.16;
    const y = ((a.y + b.y) / 2) * 0.84 + hub.y * 0.16;
    return { d: `M${a.x} ${a.y}Q${x} ${y} ${b.x} ${b.y}`, delay: ring * 0.45 + i * 0.07 };
  }),
);

const legSeconds = (leg: number, guided: boolean) => {
  if (leg === 0) return 1;
  if (guided && leg <= PUSHES) return 0.75;
  return Math.max(0.27, 0.56 - leg * 0.022);
};

/** The control point of a line that bends sideways by `bend`. */
function bent(a: Point, b: Point, bend: number): Point {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return {
    x: (a.x + b.x) / 2 - ((b.y - a.y) / length) * bend,
    y: (a.y + b.y) / 2 + ((b.x - a.x) / length) * bend,
  };
}

function threadPath(a: Point, b: Point, bend: number): string {
  const c = bent(a, b, bend);
  return `M${a.x} ${a.y}Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

type Show = {
  /** The leg being rolled now; LEGS when all are done. */
  leg: number;
  /** How far along it, 0–1. */
  part: number;
  /** Seconds since the start, and when each leg was finished. */
  time: number;
  done: number[];
  /** How far the ball has turned, radians. */
  turn: number;
};

const beginning: Show = { leg: 0, part: 0, time: 0, done: [], turn: 0 };
const finished: Show = { leg: LEGS, part: 0, time: 100, done: Array(LEGS).fill(0), turn: 40 };

/** Where the ball is: it rolls in a gentle arc, not straight. */
function ballAt({ leg, part }: Show): Point {
  if (leg >= LEGS) return REST;
  const [a, b] = [stops[leg], stops[leg + 1]];
  const k = part < 0.5 ? 2 * part * part : 1 - 2 * (1 - part) ** 2;
  const c = bent(a, b, leg % 2 ? 22 : -22);
  const mix = (from: number, over: number, to: number) =>
    (1 - k) ** 2 * from + 2 * k * (1 - k) * over + k * k * to;
  return { x: mix(a.x, c.x, b.x), y: mix(a.y, c.y, b.y) };
}

/** At the first pins the guided ball stands until she has pushed it on. */
const stands = (s: Show, guided: boolean, pushed: number) =>
  guided && s.part === 0 && s.leg >= 1 && s.leg <= PUSHES && pushed < s.leg;

/** Plays the ball; `guided` means that she sends it herself. */
function useYarn() {
  const [guided, setGuided] = useState(() => !readYarnPlayed());
  const [show, setShow] = useState<Show>(() =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ? finished : beginning,
  );
  const [pushed, setPushed] = useState(0);
  const [run, setRun] = useState(0);
  const live = useRef(show);
  const pushedRef = useRef(0);

  useEffect(() => {
    if (live.current === finished) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const s = { ...live.current, time: live.current.time + dt };
      if (s.leg < LEGS && !stands(s, guided, pushedRef.current)) {
        const before = ballAt(s);
        s.part += dt / legSeconds(s.leg, guided);
        if (s.part >= 1) {
          s.part = 0;
          s.done = [...s.done, s.time];
          s.leg += 1;
          if (s.leg === LEGS) {
            sfxSparkle(0.2);
            writeYarnPlayed();
          } else if (guided && s.leg <= PUSHES + 1) sfxCount(s.leg - 1);
          else sfxTick();
        }
        const after = ballAt(s);
        // it turns as much as it rolls; the radius is 13
        const rolled = Math.hypot(after.x - before.x, after.y - before.y) / 13;
        s.turn += after.x < before.x ? -rolled : rolled;
      }
      live.current = s;
      setShow(s);
      const over = s.leg === LEGS && s.time - s.done[LEGS - 1] > WEB_S;
      if (!over) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [guided, run]);

  const push = () => {
    const { leg } = live.current;
    if (leg > PUSHES) return;
    pushedRef.current = leg;
    setPushed(leg);
  };
  const replay = () => {
    live.current = beginning;
    pushedRef.current = 0;
    setPushed(0);
    setShow(beginning);
    setGuided(true);
    setRun((n) => n + 1);
  };
  return { show, waiting: stands(show, guided, pushed), push, replay };
}

/**
 * «Что-то особенное» as the main event: a night map of Wrocław, where a ball of
 * red yarn rolls from pin to pin until the whole city is in its web.
 */
export function YarnBanner({ event }: { event: ShownEvent }) {
  const { show, waiting, push, replay } = useYarn();
  const { cardRef, open, portal } = useMysteryPortal<HTMLElement>();
  const ball = ballAt(show);
  const complete = show.leg >= LEGS;
  const caught = (pin: number) => ROUTE.slice(0, show.leg).includes(pin);
  const lit = pins.map((_, i) => (caught(i) ? i : "")).join("");
  const target = waiting ? ROUTE[show.leg] : null;

  return (
    <article ref={cardRef} className={complete ? "ym-banner is-complete" : "ym-banner"}>
      <div className="ym-stage">
        <svg viewBox={`0 0 ${MAP.width} ${MAP.height}`} aria-hidden="true">
          <defs>
            <radialGradient id="ym-night" cx=".46" cy=".46" r=".75">
              <stop offset="0" stopColor="#303a7d" />
              <stop offset=".6" stopColor="#1d2257" />
              <stop offset="1" stopColor="#12143a" />
            </radialGradient>
            <radialGradient id="ym-yarn" cx=".36" cy=".3" r=".8">
              <stop offset="0" stopColor="#ff6b70" />
              <stop offset=".55" stopColor="#d81e33" />
              <stop offset="1" stopColor="#8d0c22" />
            </radialGradient>
          </defs>
          <CityMap lit={lit} />

          {complete
            ? rings.map(({ d, delay }) => (
                <path key={d} d={d} pathLength="1" className="ym-web" style={{ animationDelay: `${delay}s` }} />
              ))
            : null}

          <g className="ym-threads">
            {stops.slice(0, -1).map((from, i) => {
              if (i > show.leg || (i === show.leg && show.part === 0)) return null;
              if (i === show.leg) {
                return <path key={i} d={threadPath(from, ball, 14 * (1 - show.part))} />;
              }
              // a caught thread trembles like a string
              const since = show.time - show.done[i];
              const shake = since < 1.2 ? 9 * Math.exp(-4.5 * since) * Math.cos(26 * since) : 0;
              // the last lap goes beside the threads that are there already
              return <path key={i} d={threadPath(from, stops[i + 1], shake + (i > 11 ? 4 : 0))} />;
            })}
          </g>

          {pins.map((pin, i) => (
            <g key={pin.place} transform={`translate(${pin.x} ${pin.y})`}>
              {target === i ? <circle r="11" className="ym-target" /> : null}
              <g className={caught(i) ? "ym-pin is-caught" : "ym-pin"}>
                <path d="M0 13V-8" className="needle" />
                <circle cy="-12" r="6.500" className="head" />
                <circle cx="-2" cy="-14" r="1.800" fill="#fff" opacity=".85" />
              </g>
              {caught(i) ? <circle r="2.600" fill="#ff4a55" /> : null}
            </g>
          ))}

          <g transform={`translate(${ball.x.toFixed(1)} ${ball.y.toFixed(1)})`}>
            <ellipse cy="14" rx="12" ry="3.500" fill="#05061a" opacity=".5" />
            <g className={waiting ? "ym-ball is-waiting" : "ym-ball"}>
              <g transform={`rotate(${((show.turn * 180) / Math.PI).toFixed(1)})`}>
                <circle r="13" fill="url(#ym-yarn)" />
                <path
                  d="M-12 -4Q0 -12 11 -6M-13 1Q0 -7 13 0M-12 6Q0 0 12 6M-5 -12Q6 0 3 13M1 -13Q12 0 8 10M-10 -8Q-2 2 -5 12"
                  className="ym-strands"
                />
              </g>
            </g>
          </g>
        </svg>
        {complete ? (
          <button type="button" className="ym-again" aria-label="Запустить клубок ещё раз" onClick={replay} />
        ) : (
          <button type="button" className="ym-push" aria-label="Толкнуть клубок" onClick={push} />
        )}
        {waiting ? (
          <span key={show.leg} className="ym-hint">
            {show.leg === 1 ? eventsConfig.yarnPush : eventsConfig.yarnMore}
          </span>
        ) : null}
      </div>

      <div className="ym-text">
        <p>{eventsConfig.soon}</p>
        <h2>{event.title}</h2>
        {event.note ? <p>{event.note}</p> : null}
        <a href={hrefFor({ name: "mystery" })} onClick={open}>
          {eventsConfig.mysteryOpen}
        </a>
      </div>
      {portal}
    </article>
  );
}
