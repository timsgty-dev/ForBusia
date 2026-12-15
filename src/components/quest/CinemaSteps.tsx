import { useState, type CSSProperties } from "react";
import { creditsFilm, napkinEvidence, questCinema as t } from "../../config/questCinema";
import { sfxChime, sfxBubble, sfxSelect, sfxSparkle, sfxTap } from "../../lib/sfx";
import type { CinemaState } from "../../storage/questCinema";
import { EvidenceFace } from "./Evidence";

export type Seats = NonNullable<CinemaState["seats"]>;

export const seatsText = (text: string, seats: Seats) =>
  text.replace("{row}", String(seats.row)).replace("{a}", String(seats.a)).replace("{b}", String(seats.b));

export const starsText = (stars = 0) => "★".repeat(stars) + "☆".repeat(5 - stars);

/** The aisle in the middle of every row comes after this seat. */
const AISLE_AFTER = 5;

const isTaken = (row: number, seat: number) =>
  t.seats.taken.some(([r, s]) => r === row && s === seat);

/** The hall from above: she taps two free seats side by side. */
export function SeatPicker({ onPick }: { onPick: (seats: Seats) => void }) {
  const [picked, setPicked] = useState<[number, number][]>([]);
  const [warn, setWarn] = useState(false);
  const pair = picked.length === 2 ? picked : null;
  // the aisle runs after this seat: across it they are not side by side
  const near =
    pair &&
    pair[0][0] === pair[1][0] &&
    Math.abs(pair[0][1] - pair[1][1]) === 1 &&
    Math.min(pair[0][1], pair[1][1]) !== AISLE_AFTER;

  const tap = (row: number, seat: number) => {
    if (isTaken(row, seat)) return;
    sfxTap();
    setWarn(false);
    setPicked((now) => {
      if (now.some(([r, s]) => r === row && s === seat)) return now.filter(([r, s]) => r !== row || s !== seat);
      const next: [number, number][] = [...now, [row, seat]];
      return next.slice(-2);
    });
  };

  const confirm = () => {
    if (!pair || !near) {
      setWarn(true);
      return;
    }
    sfxSelect();
    const [a, b] = [pair[0][1], pair[1][1]].sort((x, y) => x - y);
    onPick({ row: pair[0][0], a, b });
  };

  return (
    <div className="cn-card">
      <h2>{t.seats.title}</h2>
      <p>{t.seats.text}</p>
      <div className="cn-hallmap">
        <span className="cn-hallmap-screen">{t.seats.screen}</span>
        {Array.from({ length: t.seats.rows }, (_, r) => (
          <div key={r} className="cn-row">
            <small>{r + 1}</small>
            {Array.from({ length: t.seats.perRow }, (_, s) => {
              const row = r + 1;
              const seat = s + 1;
              const taken = isTaken(row, seat);
              const mine = picked.some(([pr, ps]) => pr === row && ps === seat);
              return (
                <button
                  key={s}
                  type="button"
                  className={`cn-seat${taken ? " is-taken" : ""}${mine ? " is-mine" : ""}${seat === AISLE_AFTER ? " is-aisle" : ""}`}
                  disabled={taken}
                  aria-pressed={mine}
                  aria-label={`Ряд ${row}, место ${seat}${taken ? ", занято" : ""}`}
                  onClick={() => tap(row, seat)}
                />
              );
            })}
            <small>{r + 1}</small>
          </div>
        ))}
      </div>
      <p className="cn-hint" role="status">
        {warn
          ? pair ? t.seats.notNear : t.seats.pickTwo
          : near && pair
            ? seatsText(t.seats.chosen, { row: pair[0][0], a: Math.min(pair[0][1], pair[1][1]), b: Math.max(pair[0][1], pair[1][1]) })
            : t.seats.pickTwo}
      </p>
      <button type="button" className="tr-button" disabled={!pair} onClick={confirm}>
        {t.seats.confirm}
      </button>
    </div>
  );
}

/** What they take into the hall. */
export function SnackPick({ onPick }: { onPick: (id: string) => void }) {
  return (
    <div className="cn-card">
      <h2>{t.snack.title}</h2>
      <p>{t.snack.text}</p>
      <div className="cn-snacks">
        {t.snack.options.map((option) => (
          <button
            key={option.id}
            type="button"
            className="cn-snack"
            onClick={() => {
              sfxBubble();
              onPick(option.id);
            }}
          >
            <span aria-hidden="true">{option.emoji}</span>
            {option.title}
          </button>
        ))}
      </div>
    </div>
  );
}

export type Review = { stars: number; verdicts: string[]; best: string };

/** Her review, before the scene after the credits: it goes into the credits. */
export function ReviewForm({ onSend }: { onSend: (review: Review) => void }) {
  const [stars, setStars] = useState(0);
  const [verdicts, setVerdicts] = useState<string[]>([]);
  const [best, setBest] = useState("");
  const [warn, setWarn] = useState(false);
  const [stamped, setStamped] = useState(false);
  const r = t.review;

  const toggle = (verdict: string) => {
    sfxTap();
    setVerdicts((now) =>
      now.includes(verdict) ? now.filter((one) => one !== verdict) : [...now, verdict].slice(-2),
    );
  };

  const send = () => {
    if (!stars) {
      setWarn(true);
      return;
    }
    setStamped(true);
    sfxChime();
    window.setTimeout(() => onSend({ stars, verdicts, best: best.trim() }), 1100);
  };

  return (
    <div className={`cn-card cn-review${stamped ? " is-stamped" : ""}`}>
      <h2>{r.title}</h2>
      <p>{r.text}</p>
      <div className="cn-stars" role="radiogroup" aria-label="Звёзды">
        {r.stars.map((label, i) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={stars === i + 1}
            aria-label={`${i + 1}: ${label}`}
            className={i < stars ? "is-on" : undefined}
            style={{ "--i": i } as CSSProperties}
            onClick={() => {
              setStars(i + 1);
              setWarn(false);
              if (i === 4) sfxSparkle();
              else sfxSelect();
            }}
          >
            ★
          </button>
        ))}
      </div>
      <p className="cn-hint" role="status">
        {warn ? r.needStars : stars ? r.stars[stars - 1] : " "}
      </p>
      <h3>{r.verdictsTitle}</h3>
      <div className="cn-chips">
        {r.verdicts.map((verdict) => (
          <button
            key={verdict}
            type="button"
            aria-pressed={verdicts.includes(verdict)}
            onClick={() => toggle(verdict)}
          >
            {verdict}
          </button>
        ))}
      </div>
      <label className="cn-best">
        <h3>{r.bestTitle}</h3>
        <input
          value={best}
          maxLength={80}
          placeholder={r.bestHint}
          onChange={(event) => setBest(event.target.value)}
        />
      </label>
      <button type="button" className="tr-button" disabled={stamped} onClick={send}>
        {r.send}
      </button>
      {stamped ? <span className="cn-stamp">{r.accepted}</span> : null}
    </div>
  );
}

const napkin = { ...napkinEvidence, id: "napkin", look: "napkin" as const };

/** The napkin after the film: the cup is moved off, then she taps what is on it. */
export function NapkinStudy({
  found,
  cupMoved,
  stars,
  onCup,
  onFind,
  onDone,
}: {
  found: string[];
  cupMoved: boolean;
  stars: number;
  onCup: () => void;
  onFind: (id: string) => void;
  onDone: () => void;
}) {
  const s = t.study;
  const [said, setSaid] = useState<string | null>(null);
  const spot = s.spots.find(({ id }) => id === said);
  const say = (text: string) =>
    text.replaceAll("{cafe}", t.cafe).replace("{stars}", starsText(stars));

  return (
    <div className="cn-card cn-study">
      <h2>{s.title}</h2>
      <p>{s.text}</p>
      <div className={`cn-napkin is-study${cupMoved ? " is-free" : ""}`}>
        <EvidenceFace item={napkin} />
        {cupMoved
          ? s.spots.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className={`cn-spot is-${id}${found.includes(id) ? " is-found" : ""}`}
                aria-label={label}
                onClick={() => {
                  if (!found.includes(id)) sfxSparkle();
                  else sfxTap();
                  setSaid(id);
                  onFind(id);
                }}
              />
            ))
          : null}
        <button
          type="button"
          className="cn-cup"
          aria-label={s.cup}
          disabled={cupMoved}
          onClick={() => {
            sfxSelect();
            onCup();
          }}
        />
      </div>
      {spot ? (
        <p className="cn-said" key={spot.id}>
          <b>{spot.label}.</b> {say(spot.say)}
        </p>
      ) : null}
      <p className="cn-hint">
        {cupMoved
          ? s.found.replace("{n}", String(found.length)).replace("{all}", String(s.spots.length))
          : s.cup}
      </p>
      {found.length >= s.spots.length ? (
        <button type="button" className="tr-button" onClick={onDone}>
          {s.done}
        </button>
      ) : null}
    </div>
  );
}

/** For the credits: her stars and words, what they ate. */
export function creditsOf(cinema: CinemaState): string[] {
  const snack = t.snack.options.find(({ id }) => id === cinema.snack)?.credit ?? "";
  return creditsFilm.credits
    .map((line) =>
      line
        .replace("{stars}", cinema.stars ? starsText(cinema.stars) : "")
        .replace("{verdicts}", (cinema.verdicts ?? []).join(" · "))
        .replace("{best}", cinema.best ? `«${cinema.best}»` : "")
        .replace("{snack}", snack),
    )
    // an empty answer leaves no hole in the credits
    .filter((line, i) => line !== "" || creditsFilm.credits[i] === "");
}
