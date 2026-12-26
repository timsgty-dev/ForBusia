import { useEffect, useMemo, useRef, useState } from "react";
import { siege, siegeRules } from "../../config/questSiege";
import { isPhotoRef, readPhoto } from "../../lib/paperPhotos";
import { sfxChime } from "../../lib/sfx";
import { remember, useAmbience, utter } from "../../lib/siege/ambience";
import { freshActor, type Feel } from "../../lib/siege/feelings";
import { DEPTH_W, drawDepth } from "../../lib/siege/depth";
import { disc, glow, rnd } from "../../lib/siege/guardScene";
import { flare, heartbeat } from "../../lib/siege/sound";
import type { SiegeState } from "../../storage/questSiege";
import { Live, tallSize } from "./SiegeCanvas";

const AT = 0.46;
const FLY_MS = 900;

/** He does not know her. Her five windows, one by one, give him back his memory. */
export function SiegeMeet({ windows, onDone }: { windows: SiegeState["windows"]; onDone: () => void }) {
  const m = siege.meet;
  const size = useMemo(() => tallSize(DEPTH_W), []);
  // after a skip there may be nothing lit: then the titles stand in
  const mine = useMemo(
    () => (windows.length ? windows : siege.guard.memories.slice(0, siegeRules.windowsNeeded).map((x) => ({ id: x.id, words: x.title, photo: undefined }))),
    [windows],
  );
  const [given, setGiven] = useState<number[]>([]);
  /** 0 the windows, 1 her name, 2 his own, 3 home. */
  const [end, setEnd] = useState(0);
  const live = useRef({ fly: -1, from: 0, warm: 0.15, home: 0, actor: { ...freshActor(), onTurn: utter }, words: "", wordsAt: 0 });
  useAmbience("meet");
  const images = useRef(new Map<number, HTMLImageElement>());

  useEffect(() => {
    mine.forEach((w, i) => {
      if (!w.photo) return;
      const image = new Image();
      images.current.set(i, image);
      if (!isPhotoRef(w.photo)) image.src = w.photo;
      else void Promise.resolve(readPhoto(w.photo)).then((url) => url && (image.src = url));
    });
  }, [mine]);

  const all = given.length >= mine.length;

  useEffect(() => {
    if (!all) return;
    const ids = [
      window.setTimeout(() => {
        setEnd(1);
        flare();
      }, 4200),
      window.setTimeout(() => setEnd(2), 8400),
      window.setTimeout(() => {
        setEnd(3);
        live.current.home = performance.now();
        sfxChime();
      }, 12600),
      window.setTimeout(onDone, 17100),
    ];
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [all]);

  const give = (i: number) => {
    if (given.includes(i)) return;
    setGiven([...given, i]);
    Object.assign(live.current, { fly: i, from: performance.now() });
    remember(mine[i].id);
    heartbeat(0.4);
  };

  /** Where window `i` circles. */
  const orbit = (i: number, t: number) => {
    const a = t * 0.22 + (i / mine.length) * Math.PI * 2 - Math.PI / 2;
    return { x: DEPTH_W / 2 + Math.cos(a) * 128, y: size.h * AT + Math.sin(a) * 158 };
  };

  const card = (ctx: CanvasRenderingContext2D, i: number, x: number, y: number, scale: number) => {
    const memory = siege.guard.memories.find((x_) => x_.id === mine[i].id);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    glow(ctx, 0, 0, 56, "rgba(255, 196, 90, 0.5)");
    ctx.beginPath();
    ctx.moveTo(-25, 30);
    ctx.lineTo(-25, -8);
    ctx.arc(0, -8, 25, Math.PI, 0);
    ctx.lineTo(25, 30);
    ctx.closePath();
    ctx.fillStyle = "#96682c";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffd98a";
    ctx.stroke();
    ctx.clip();
    const image = images.current.get(i);
    if (image?.complete && image.naturalWidth) ctx.drawImage(image, -25, -33, 50, 63);
    else {
      ctx.font = "27px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#000";
      ctx.fillText(memory?.emoji ?? "✨", 0, 0);
    }
    ctx.restore();
  };

  const feel: Feel = end === 1 ? "love" : end ? "joy" : given.length ? m.backFeels[Math.min(given.length, m.backFeels.length) - 1] : "blank";

  const draw = (ctx: CanvasRenderingContext2D, now: number) => {
    const s = live.current;
    s.warm += (Math.min(1, 0.15 + given.length * 0.17) - s.warm) * 0.04;
    drawDepth(ctx, size.h, now, { warm: s.warm, eyes: 0.3 * (1 - given.length / mine.length), ink: 0, him: { actor: s.actor, feel, talking: performance.now() - s.wordsAt < 1900 }, at: AT });
    const centre = { x: DEPTH_W / 2, y: size.h * AT };
    mine.forEach((_, i) => {
      if (given.includes(i)) return;
      const at = orbit(i, now);
      card(ctx, i, at.x, at.y, 1 + Math.sin(now * 2.6 + i) * 0.05);
    });
    // the one she has just given him flies in
    const p = (performance.now() - s.from) / FLY_MS;
    if (s.fly >= 0 && p < 1) {
      const from = orbit(s.fly, now);
      const e = p * p;
      card(ctx, s.fly, from.x + (centre.x - from.x) * e, from.y + (centre.y - from.y) * e, 1 - e * 0.8);
    } else if (s.fly >= 0 && p < 2.4) {
      const q = (p - 1) / 1.4;
      ctx.strokeStyle = `rgba(255, 225, 150, ${1 - q})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(centre.x, centre.y, 40 + q * 220, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 26; i += 1) {
        const a = (i / 26) * Math.PI * 2;
        disc(ctx, centre.x + Math.cos(a) * (30 + q * 130), centre.y + Math.sin(a) * (30 + q * 130) - rnd(i) * q * 60, 3 * (1 - q), "#fff0c0");
      }
    }
    // the warmth runs over the whole screen and takes her home
    if (s.home) {
      const q = Math.min(1, (performance.now() - s.home) / 3800);
      ctx.fillStyle = `rgba(255, 244, 218, ${q * q})`;
      ctx.fillRect(0, 0, DEPTH_W, size.h);
    }
  };

  const last = given.length ? mine[given[given.length - 1]] : null;
  const words = end === 1 ? m.name : end === 2 ? m.self : end === 3 ? m.end : last ? `«${last.words}»… ${m.back[Math.min(given.length, m.back.length) - 1]}` : m.who;

  if (live.current.words !== words) Object.assign(live.current, { words, wordsAt: performance.now() });

  return (
    <div className="sg-full sg-deep">
      <Live film size={size} label="Орешек и пять окон" draw={draw} />
      <p className={`sg-deepsay is-him${end ? " is-name" : ""}`} key={words} role="status">
        {words}
      </p>
      {!all ? (
        <div className="sg-give">
          <p>{m.tap}</p>
          <div>
            {mine.map((w, i) =>
              given.includes(i) ? null : (
                <button key={w.id} type="button" onClick={() => give(i)}>
                  {siege.guard.memories.find((x) => x.id === w.id)?.emoji ?? "✨"} {w.words}
                </button>
              ),
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
