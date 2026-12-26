import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { gnomeContacts } from "../../config/questGnomes";
import { siege, siegeRules } from "../../config/questSiege";
import { isPhotoRef, keepPhoto, readPhoto } from "../../lib/paperPhotos";
import { forget, gnomeSteps, remember, rumble, useAmbience, utter } from "../../lib/siege/ambience";
import { drawGuard, freshGuard, GUARD_BOLT_S, GUARD_W, onHim, stepGuard, strike, turnTo, type Guard } from "../../lib/siege/guard";
import { flare, heartbeat, lunge, rip, scream, splash, thunder } from "../../lib/siege/sound";
import { sfxChime } from "../../lib/sfx";
import { shrinkPhoto } from "../../lib/shrinkPhoto";
import { readGnome } from "../../storage/questGnomes";
import type { SiegeState } from "../../storage/questSiege";
import { PhotoInput } from "./PhotoInput";
import { Live, place, tallSize } from "./SiegeCanvas";

/** After a window is lit the shield holds by itself this long. */
const GRACE_MS = 2000;
type Props = {
  windows: SiegeState["windows"];
  /** False when the phone has no room left. */
  onLight: (window: SiegeState["windows"][number]) => boolean;
  /** The flash has taken the whole screen. */
  onWhite: () => void;
};

/** Her three best friends among the gnomes; the reporter does not come. */
const rescuers = () =>
  gnomeContacts
    .filter((gnome) => gnome.fixedHearts === undefined)
    .sort((a, b) => readGnome(b.id).hearts - readGnome(a.id).hearts)
    .slice(0, 3);

/** Oreshek and the ink hands: her finger shields him, then their memories do. */
export function SiegeGuard({ windows, onLight, onWhite }: Props) {
  const t = siege.guard;
  const [gnomes] = useState(rescuers);
  const size = useMemo(() => tallSize(GUARD_W), []);
  const box = useRef<HTMLDivElement>(null);
  const guard = useRef<Guard>(freshGuard(windows.length ? "tabs" : "slide"));
  const [phase, setPhase] = useState(guard.current.phase);
  useAmbience(phase === "gnomes" ? "lanterns" : phase === "white" ? "white" : "hands");
  const [talk, setTalk] = useState(0);
  /** Which cry of pain, or none; how far the rescue has come; memories already gone. */
  const [cry, setCry] = useState<number | null>(null);
  const [help, setHelp] = useState(0);
  const [torn, setTorn] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [words, setWords] = useState("");
  const [photo, setPhoto] = useState<string>();
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const full = windows.length >= siegeRules.windowsNeeded;

  /** What the drawing needs from the screen, fresh every frame. */
  const live = useRef({ picked, talk, graceUntil: 0, last: 0, spoken: 0, windows: windows.length, cries: 0, cryUntil: 0, help: 0 });
  live.current.picked = picked;
  live.current.talk = talk;
  live.current.windows = windows.length;
  const images = useRef(new Map<string, HTMLImageElement>());

  const imageOf = (source?: string) => {
    if (!source) return undefined;
    let image = images.current.get(source);
    if (!image) {
      image = new Image();
      images.current.set(source, image);
      const loaded = image;
      if (!isPhotoRef(source)) loaded.src = source;
      else void Promise.resolve(readPhoto(source)).then((url) => url && (loaded.src = url));
    }
    return image;
  };

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    guard.current.actor.onTurn = utter;
    let finger: number | null = null;
    const down = (event: PointerEvent) => {
      // the tabs and the card are not the picture
      if ((event.target as HTMLElement).tagName !== "CANVAS") return;
      const g = guard.current;
      if (g.phase === "slide" || g.phase === "gnomes" || g.phase === "white") return;
      const at = place(event, element, size);
      if (g.phase !== "hands" && onHim(size.h, at.x, at.y)) {
        finger = event.pointerId;
        element.setPointerCapture(event.pointerId);
        Object.assign(g, { held: true, fx: at.x, fy: at.y });
        heartbeat(0.25);
        sfxChime();
      } else if (strike(g, size.h, at.x, at.y)) splash();
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== finger) return;
      finger = null;
      guard.current.held = false;
      if (guard.current.phase === "talk") lunge(0.18);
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
    const g = guard.current;
    const l = live.current;
    const dt = l.last ? Math.min(0.1, now - l.last) : 0;
    l.last = now;
    const full = l.windows >= siegeRules.windowsNeeded;
    // five memories hold the shield until the last of them is torn off
    const kept = full && (g.phase === "tabs" || g.phase === "tear") && g.torn < l.windows;
    const open = g.phase !== "slide" && g.phase !== "hands";
    const shield = open && g.phase !== "gnomes" && (g.held || Boolean(l.picked) || kept || Date.now() < l.graceUntil);
    for (const event of stepGuard(g, dt, shield, l.windows)) {
      if (event === "hurt") {
        scream();
        l.cryUntil = Date.now() + 1400;
        setCry(l.cries++ % t.hurt.length);
      }
      if (event === "white") onWhite();
      if (event === "grip") {
        rip();
        forget();
        setTorn(g.torn);
      }
    }
    if (l.cryUntil && !g.hurting && Date.now() > l.cryUntil) {
      l.cryUntil = 0;
      setCry(null);
    }
    // the thunder comes after its lightning
    const bolt = (at: number) => Math.floor((at - 0.8) / GUARD_BOLT_S);
    if (g.phase !== "gnomes" && g.t > 1 && bolt(g.t) !== bolt(g.t - dt)) rumble();
    if (g.phase === "slide" || g.phase === "hands") g.feel = "terror";
    if (g.phase === "ask") g.feel = "plead";
    g.talking = g.phase === "talk" && g.held && l.spoken < t.talk[l.talk].text.length / 15;
    if (g.phase === "ask" && g.held) {
      turnTo(g, "talk");
      thunder();
    }
    // he talks on only while the finger is on him
    if (g.phase === "talk") {
      if (g.held) l.spoken += dt;
      const said = t.talk[l.talk];
      g.feel = g.held ? said.feel : "plead";
      if (l.spoken > said.seconds) {
        l.spoken = 0;
        if (l.talk + 1 < t.talk.length) setTalk(l.talk + 1);
        else turnTo(g, "tabs");
      }
    }
    if (g.phase === "tabs") g.feel = l.windows ? t.litFeels[Math.min(l.windows, t.litFeels.length) - 1] : "sorrow";
    if (g.phase === "tear") g.feel = t.tearFeels[Math.max(0, Math.min(t.tearFeels.length, g.torn) - 1)];
    if (g.phase === "lost") g.feel = l.help === 1 ? "plead" : "sob";
    if (g.phase === "gnomes" || g.phase === "lost") {
      // he asks, a calm voice answers, and they are here
      const next = l.help === 0 && g.clung > 2 ? 1 : l.help === 1 && g.age > 0 && g.clung > 6 ? 2 : g.phase === "gnomes" && l.help === 2 && g.age > 4 ? 3 : l.help;
      if (next !== l.help) {
        l.help = next;
        setHelp(next);
        if (next === 2) {
          turnTo(g, "gnomes");
          heartbeat(0.2);
          gnomeSteps();
        }
        if (next === 3) flare();
      }
      if (g.phase === "gnomes") g.feel = l.help >= 3 ? "joy" : g.age < 1.6 ? "curious" : "hope";
    }
    if (g.phase !== phase) setPhase(g.phase);
    drawGuard(
      ctx,
      size.h,
      g,
      windows.map((w) => ({ emoji: t.memories.find((m) => m.id === w.id)?.emoji ?? "✨", image: imageOf(w.photo) })),
      gnomes.map((gnome) => gnome.color),
    );
  };

  const light = (event: FormEvent) => {
    event.preventDefault();
    if (!picked || !words.trim()) return;
    if (!onLight({ id: picked, words: words.trim(), photo })) return;
    sfxChime();
    remember(picked);
    live.current.graceUntil = Date.now() + GRACE_MS;
    setPicked(null);
    setWords("");
    setPhoto(undefined);
  };

  const take = async (file: File) => {
    setBusy(true);
    try {
      setPhoto(await keepPhoto(await shrinkPhoto(file, 700)));
    } finally {
      setBusy(false);
    }
  };

  const named = (text: string, i: number) => text.replace("{name}", gnomes[i]?.name ?? "Гном");
  const line =
    phase === "slide" || phase === "white"
      ? ""
      : help === 2
        ? named(t.voice, 0)
        : help === 3
          ? named(t.together, 1)
          : cry !== null
            ? t.hurt[cry]
            : help === 1
              ? t.what
              : phase === "tear" || phase === "lost"
                ? t.tear[Math.max(0, Math.min(t.tear.length, torn) - 1)]
                : phase === "hands"
                  ? t.fight
                : phase === "ask"
                  ? t.scared
                  : phase === "talk"
                    ? t.talk[talk].text
                    : windows.length
                      ? t.lit[Math.min(windows.length, t.lit.length) - 1]
                      : t.ask;
  const tone = help >= 2 ? " is-calm" : cry !== null ? " is-pain" : phase === "talk" ? ` is-${t.talk[talk].mood}` : "";
  const free = t.memories.filter((memory) => !windows.some((w) => w.id === memory.id));
  const chosen = t.memories.find((m) => m.id === picked);

  return (
    <div className="sg-guard" ref={box} onContextMenu={(event) => event.preventDefault()}>
      <Live film size={size} label="Орешек и чернильные руки" draw={draw} />
      <p className={`sg-voice${line ? tone : ""}`} key={line} role="status">
        {line}
      </p>
      {phase === "tabs" && !full ? (
        <p className="sg-count">
          {windows.length}/{siegeRules.windowsNeeded}
        </p>
      ) : null}

      {phase === "tabs" && !full && !chosen ? (
        <div className="sg-chips sg-tabs" role="group" aria-label={t.pick}>
          {free.map((memory) => (
            <button key={memory.id} type="button" onClick={() => setPicked(memory.id)}>
              {memory.emoji} {memory.title}
            </button>
          ))}
        </div>
      ) : null}

      {chosen ? (
        <form className="sg-form sg-card" onSubmit={light}>
          <button type="button" className="sg-close" aria-label="Закрыть" onClick={() => setPicked(null)}>
            ✕
          </button>
          <h2>
            {chosen.emoji} {chosen.title}
          </h2>
          <input value={words} onChange={(event) => setWords(event.target.value)} placeholder={t.words} aria-label={t.words} maxLength={80} />
          <button type="button" className="sg-quiet" disabled={busy} onClick={() => inputRef.current?.click()}>
            {photo ? "📷 ✓" : t.photo}
          </button>
          <button type="submit" className="sg-go" disabled={!words.trim() || busy}>
            {t.light}
          </button>
        </form>
      ) : null}
      <PhotoInput inputRef={inputRef} onPick={take} />
    </div>
  );
}
