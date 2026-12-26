import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { CITY, drawCity, drawSeal, houseAt, SEAL, type CityScene, type CityWindow } from "../../lib/siege/art";
import { siege, siegeRules } from "../../config/questSiege";
import { cinematic } from "../../lib/siege/fx";
import { BEAT_S, CAT_W, drawCat, freshTouch } from "../../lib/siege/cat";
import { rumble, useAmbience, utter } from "../../lib/siege/ambience";
import { drawSea, freshSea, SEA_BOLT_S, SEA_W, stepSea, touches } from "../../lib/siege/sea";
import { greatWave, gurgle, heartbeat, lunge, splash, thunder } from "../../lib/siege/sound";
import { isPhotoRef, readPhoto } from "../../lib/paperPhotos";

/** A canvas that redraws itself every frame, sharp on any screen. */
export function Live({
  size,
  draw,
  label,
  onClick,
  film,
}: {
  size: { w: number; h: number };
  draw: (ctx: CanvasRenderingContext2D, t: number) => void;
  label: string;
  onClick?: (event: MouseEvent<HTMLCanvasElement>) => void;
  /** Glow, grain and dark edges over every frame. */
  film?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size.w * scale;
    canvas.height = size.h * scale;
    let frame = 0;
    const tick = (now: number) => {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawRef.current(ctx, now / 1000);
      if (film) cinematic(ctx, size.w, size.h, now / 1000);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [size, film]);

  return <canvas ref={ref} role="img" aria-label={label} onClick={onClick} />;
}

export function Seal({ opened = 0 }: { opened?: number }) {
  return (
    <div className="sg-sealbox">
      <Live size={SEAL} label="Печать" draw={(ctx, t) => drawSeal(ctx, opened, t)} />
    </div>
  );
}

/** A picture that is the whole phone: its height follows the screen. */
export const tallSize = (w: number) => ({ w, h: Math.max(480, Math.round((w * window.innerHeight) / Math.min(440, window.innerWidth))) });

/** A pointer place in the units of the picture. */
export function place(event: { clientX: number; clientY: number }, box: HTMLElement, size: { w: number; h: number }) {
  const rect = box.getBoundingClientRect();
  return { x: ((event.clientX - rect.left) / rect.width) * size.w, y: ((event.clientY - rect.top) / rect.height) * size.h };
}

/** How long each blood-red phrase stays, and the black after the last one. */
const BLOOD_S = 3;
const BLACK_S = 1.6;

/**
 * The cat in the ink, the whole screen of it. She can only touch him, and he only
 * talks back. From `opensAt` a few more touches turn him blood red and let her through.
 */
export function InkCat({ opensAt, said = 0, onSaid, onThrough }: { opensAt: number; said?: number; onSaid: (count: number) => void; onThrough: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const size = useMemo(() => tallSize(CAT_W), []);
  useAmbience("cat");
  const touch = useRef(freshTouch(performance.now() / 1000));
  /** His phrase of this moment, and the blood once it has begun. */
  const talk = useRef({ n: said, text: "", at: -100, late: 0, red: 0 });
  const calls = useRef({ onSaid, onThrough, opensAt });
  calls.current = { onSaid, onThrough, opensAt };

  useEffect(() => {
    let beating = 0;
    const timers: number[] = [];
    const later = (seconds: number, run: () => void) => timers.push(window.setTimeout(run, seconds * 1000));
    const beat = (every: number) => {
      window.clearInterval(beating);
      beating = window.setInterval(() => heartbeat(), every * 1000);
    };
    const say = (text: string) => {
      talk.current.text = text.replace("{time}", new Date().toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" }));
      talk.current.at = performance.now() / 1000;
    };

    const bleed = () => {
      const { blood } = siege.cat;
      talk.current.red = performance.now() / 1000;
      thunder();
      beat(BEAT_S - 0.8);
      blood.forEach((text, i) =>
        later(i * BLOOD_S, () => {
          say(text);
          touch.current.poke = performance.now() / 1000;
          lunge(0.45);
        }),
      );
      later(blood.length * BLOOD_S + BLACK_S, () => calls.current.onThrough());
    };

    const feel = (event: PointerEvent) => {
      if (!box.current) return;
      const at = performance.now() / 1000;
      const seen = touch.current;
      Object.assign(seen, place(event, box.current, size), { at });
      // one touch at a time; once it bleeds she can only watch
      if (event.type !== "pointerdown" || talk.current.red || at - seen.poke < 0.9) return;
      seen.poke = at;
      seen.count += 1;
      if (!beating) beat(BEAT_S);
      if (Date.now() >= calls.current.opensAt && (talk.current.late += 1) >= siegeRules.catTaps) {
        bleed();
        return;
      }
      lunge(0.3 + Math.min(seen.count, 8) * 0.04);
      say(siege.cat.words[talk.current.n % siege.cat.words.length]);
      talk.current.n += 1;
      calls.current.onSaid(talk.current.n);
    };

    window.addEventListener("pointermove", feel);
    window.addEventListener("pointerdown", feel);
    return () => {
      window.removeEventListener("pointermove", feel);
      window.removeEventListener("pointerdown", feel);
      window.clearInterval(beating);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [size]);

  return (
    <div className="sg-catbox" ref={box}>
      <Live
        film
        size={size}
        label="Кот в чернилах"
        draw={(ctx, t) => {
          const { text, at, red } = talk.current;
          const since = t - at;
          const blood = red ? Math.min(1, t - red) : 0;
          const black = red && t - red > siege.cat.blood.length * BLOOD_S;
          drawCat(ctx, size.h, touch.current, t, {
            taken: blood ? 1 : 0.25 + Math.min(1, touch.current.count / 12) * 0.5,
            blood,
            said: text && since < (red ? BLOOD_S : 3.5) ? { text, since, high: talk.current.n % 2 === 0 } : undefined,
          });
          if (black) {
            ctx.fillStyle = "#000";
            ctx.fillRect(0, 0, size.w, size.h);
          }
        }}
      />
    </div>
  );
}

/** Oreshek in the sea of ink: a finger on him keeps him up, and only then he talks. */
export function DrownSea({ onGone }: { onGone: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const size = useMemo(() => tallSize(SEA_W), []);
  const sea = useRef(freshSea());
  const [under, setUnder] = useState(false);
  useAmbience(under ? "under" : "sea");
  const last = useRef(0);
  const gone = useRef(onGone);
  gone.current = onGone;

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    sea.current.actor.onTurn = utter;
    let finger: number | null = null;
    const down = (event: PointerEvent) => {
      const at = place(event, element, size);
      if (!touches(sea.current, size.h, at.x, at.y)) return;
      finger = event.pointerId;
      element.setPointerCapture(event.pointerId);
      Object.assign(sea.current, { held: true, fx: at.x, fy: at.y, splashAt: sea.current.t });
      splash();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== finger) return;
      const at = place(event, element, size);
      Object.assign(sea.current, { fx: at.x, fy: at.y });
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== finger) return;
      finger = null;
      Object.assign(sea.current, { held: false, splashAt: sea.current.t });
      if (!sea.current.wave) gurgle();
    };
    element.addEventListener("pointerdown", down);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", up);
    element.addEventListener("pointercancel", up);
    return () => {
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", up);
      element.removeEventListener("pointercancel", up);
    };
  }, [size]);

  return (
    <div className="sg-catbox" ref={box} onContextMenu={(event) => event.preventDefault()}>
      <Live
        film
        size={size}
        label="Орешек тонет в чернилах. Держи его пальцем"
        draw={(ctx, t) => {
          const dt = last.current ? Math.min(0.1, t - last.current) : 0;
          last.current = t;
          const event = stepSea(sea.current, dt, siege.drown.lines);
          if (event === "wave") greatWave();
          // it closes over her ears
          if (sea.current.wave > 1.6 && !under) setUnder(true);
          // the thunder comes after its lightning
          const bolt = (at: number) => Math.floor((at - 0.9) / SEA_BOLT_S);
          if (!sea.current.wave && sea.current.t > 1 && bolt(sea.current.t) !== bolt(sea.current.t - dt)) rumble();
          if (event === "gone") gone.current();
          drawSea(ctx, size.h, sea.current, siege.drown.lines, siege.drown.call, siege.drown.feels);
        }}
      />
    </div>
  );
}

type Props = Omit<CityScene, "windows"> & {
  /** In the order they were lit. */
  windows: { emoji: string; photo?: string }[];
  onWindow?: (index: number) => void;
  /** Oreshek, on the embankment. */
  children?: ReactNode;
};

/** The order in which the houses light up: the city grows from the middle. */
const ORDER = [4, 5, 1, 3, 6, 0, 2];

export function City({ windows, onWindow, children, ...scene }: Props) {
  /** When each window was lit on this screen: the old ones are lit already. */
  const litAt = useRef<number[]>(windows.map(() => -10_000));
  while (litAt.current.length < windows.length) litAt.current.push(performance.now());

  const photos = windows.map((w) => w.photo ?? "").join("|");
  const images = useMemo(
    () =>
      photos.split("|").map((photo) => {
        if (!photo) return undefined;
        const image = new Image();
        // a stored photo comes a moment later, the window shows its emoji until then
        if (!isPhotoRef(photo)) image.src = photo;
        else void Promise.resolve(readPhoto(photo)).then((url) => url && (image.src = url));
        return image;
      }),
    [photos],
  );

  const houses: (CityWindow | null)[] = ORDER.map(() => null);
  windows.forEach((w, i) => {
    houses[ORDER[i]] = { emoji: w.emoji, image: images[i], litAt: litAt.current[i] };
  });

  return (
    <div className="sg-citybox">
      <Live
        size={CITY}
        label="Ночной Вроцлав"
        draw={(ctx, t) => drawCity(ctx, { ...scene, windows: houses }, t)}
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const house = houseAt(((event.clientX - box.left) / box.width) * CITY.w, ((event.clientY - box.top) / box.height) * CITY.h);
          const index = house === null ? -1 : ORDER.indexOf(house);
          if (index >= 0 && index < windows.length) onWindow?.(index);
        }}
      />
      {children}
    </div>
  );
}
