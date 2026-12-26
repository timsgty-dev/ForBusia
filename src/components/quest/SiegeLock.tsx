import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { questCinema } from "../../config/questCinema";
import { siege } from "../../config/questSiege";
import { sfxChime, sfxPsst } from "../../lib/sfx";
import { useAmbience } from "../../lib/siege/ambience";
import { DEPTH_W, drawDepth, drawLock } from "../../lib/siege/depth";
import { flare, glass, lunge } from "../../lib/siege/sound";
import { Live, tallSize } from "./SiegeCanvas";

const clean = (text: string) => text.trim().toLowerCase().replace(/ё/g, "е").replace(/[«»"'.!]/g, "");

/** Кароль's lock: the word is what the one behind it all loves. */
export function SiegeLock({ onDone }: { onDone: () => void }) {
  const l = siege.lock;
  const password = questCinema.favorite;
  // until the author has chosen the film, any answer opens the lock
  const unset = password === "…";
  const size = useMemo(() => tallSize(DEPTH_W), []);
  const [answer, setAnswer] = useState("");
  const [misses, setMisses] = useState(0);
  const [open, setOpen] = useState(false);
  const live = useRef({ hurt: 0, won: 0 });
  useAmbience("lock");

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(onDone, 3400);
    return () => window.clearTimeout(id);
  }, [open]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!answer.trim() || open) return;
    if (unset || clean(answer) === clean(password)) {
      live.current.won = performance.now();
      setOpen(true);
      sfxChime();
      glass();
      flare();
    } else {
      live.current.hurt = performance.now();
      setMisses(misses + 1);
      sfxPsst();
      lunge(0.3);
    }
  };

  const draw = (ctx: CanvasRenderingContext2D, now: number) => {
    const s = live.current;
    const hurt = s.hurt ? Math.max(0, 1 - (performance.now() - s.hurt) / 700) : 0;
    const won = s.won ? Math.min(1, (performance.now() - s.won) / 900) : 0;
    drawDepth(ctx, size.h, now, { warm: 0.3 + won * 0.7, eyes: (0.6 + hurt * 0.4) * (1 - won), ink: hurt * 0.25, at: 0.23 });
    drawLock(ctx, DEPTH_W / 2, size.h * 0.22, now, hurt, won);
    if (s.won) {
      const out = Math.max(0, (performance.now() - s.won - 1800) / 1500);
      ctx.fillStyle = `rgba(255, 244, 214, ${Math.min(1, out)})`;
      ctx.fillRect(0, 0, DEPTH_W, size.h);
    }
  };

  const step = misses ? (misses - 1) % l.tries : -1;
  const hint = step >= 0 ? l.wrong[step].replace("{first}", password[0].toUpperCase()) : "";

  return (
    <div className="sg-full sg-deep">
      <Live film size={size} label="Последний замок" draw={draw} />
      {open ? null : (
        <div className="sg-dossier">
          <h2>{l.title}</h2>
          <p>{l.text}</p>
          <ul>
            {l.clues.map((clue, i) => (
              <li key={i} className={misses > 1 && clue.key ? "is-lit" : undefined} style={{ animationDelay: `${0.2 + i * 0.18}s`, rotate: `${i % 2 ? 1.4 : -1.6}deg` }}>
                <span aria-hidden="true">{clue.emoji}</span>
                {clue.text}
              </li>
            ))}
          </ul>
          <form onSubmit={submit}>
            <input value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder={l.label} aria-label={l.label} autoComplete="off" maxLength={60} />
            <button type="submit">{l.open}</button>
          </form>
          {hint ? (
            <p className="sg-hint" key={misses} role="status">
              {hint}
            </p>
          ) : null}
          {import.meta.env.DEV && unset ? <p className="sg-hint">Только у тебя: фильм ещё не выбран, подойдёт любое слово.</p> : null}
        </div>
      )}
    </div>
  );
}
