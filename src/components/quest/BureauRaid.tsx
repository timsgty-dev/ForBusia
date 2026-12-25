import { useRef, useState, type ComponentProps, type ReactNode } from "react";
import { cityLands, shortDistricts } from "../../config/questCity";
import { gnomeFriends } from "../../config/questGnomes";
import { dossierTexts as d } from "../../config/questDossier";
import { gnomeTraits, raidDistricts, raidEvents, raidRules, raidTexts as t, tripPrompts, type RaidEvent, type RaidOption } from "../../config/questRaids";
import { hrefFor } from "../../hooks/useRoute";
import { useTicker } from "../../hooks/useTicker";
import { canRedo, extraRaid, redo } from "../../lib/bureauBones";
import {
  activeRaids, addPhoto, cannotGo, choose, clockOf, forgetRaid, hasProblem, matchOf, raidGnomes, raidScore, raidsLeft, scoreParts, startRaid, startTrip, tripsLeft,
} from "../../lib/bureauRaids";
import { districtStatus, holderOf, roadsTo } from "../../lib/questBureau";
import { formatLeft } from "../../lib/questStatus";
import { sfxOops, sfxRustle, sfxSelect, sfxSuccess } from "../../lib/sfx";
import { readTrip } from "../../storage/bureauTrip";
import { readBureau, type BureauState, type Raid } from "../../storage/questBureau";
import { RaidArt } from "./BureauRaidArt";
import { GNOME_TOP, gnome as gnomeArt } from "./city/art";
import { PhotoInput } from "./PhotoInput";

export const districtName = (id: string) =>
  cityLands[id]?.name ?? shortDistricts[id] ?? gnomeFriends.find((gnome) => gnome.id === id)?.district ?? id;

const gnomeOf = (id: string) => gnomeFriends.find((gnome) => gnome.id === id)!;
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

export const Hearts = ({ n }: { n: number }) => (
  <span className="bu-hearts" role="img" aria-label={`Сердечек: ${n}`}>
    {"♥".repeat(n) + "♡".repeat(5 - n)}
  </span>
);

/** What each of them carries, so that his character is seen before it is read. Drawn at his right hand. */
const gnomeProps: Record<string, ReactNode> = {
  // a lute, a compass, a scarf, a "no" sign, a shield, a clock
  "friend-szczepin": <><path d="M13-9l5-13" stroke="#5a3a22" strokeWidth="2" /><ellipse cx="12" cy="-6" rx="4.6" ry="5.4" fill="#c9833f" stroke="#5a3a22" /><circle cx="12.4" cy="-7" r="1.4" fill="#5a3a22" /></>,
  "friend-nadodrze": <><circle cx="13" cy="-8" r="6" fill="#fff" stroke="#8a6a2c" strokeWidth="2" /><path d="M13-12.5l1.8 4.5h-3.6z" fill="#b3202c" /><path d="M13-3.5l1.8-4.5h-3.6z" fill="#4b4f56" /></>,
  "friend-pilczyce": <path d="M12-11l8-5v11l-8-3z" fill="#b3202c" stroke="#5c1219" strokeLinejoin="round" />,
  "friend-popowice": <><path d="M13 0v-14" stroke="#5a3a22" strokeWidth="2" /><circle cx="13" cy="-14" r="5.5" fill="#b3202c" /><path d="M9.8-14h6.4" stroke="#fff" strokeWidth="2" /></>,
  "friend-grunwald": <><path d="M7.500-13h11v6q0 5-5.500 7-5.500-2-5.500-7z" fill="#7f93b0" stroke="#3a3e46" /><path d="M13-13V0M7.500-7.500h11" stroke="#fff" strokeWidth="1.600" /></>,
  "friend-swidnickie": <><circle cx="13" cy="-8" r="6" fill="#fff" stroke="#3a3e46" strokeWidth="2" /><path d="M13-11.500V-8h3" fill="none" stroke="#3a3e46" strokeWidth="1.500" /></>,
  "friend-borek": <path d="M8-12l13-6-5 13-2.500-4.500z" fill="#fff" stroke="#4b4f56" strokeLinejoin="round" />,
  "friend-gajowice": <><path d="M7-5h13" stroke="#3a3e46" strokeWidth="2" /><path d="M6-10h3V0H6zM18-10h3V0h-3z" fill="#3a3e46" /></>,
  "friend-krzyki": <><path d="M15-12v-7" stroke="#3a3e46" strokeWidth="1.600" /><path d="M9-12h8V0H9z" fill="#4b4f56" /><path d="M11-9.500h4M11-7h4" stroke="#ffd27a" strokeWidth="1.400" /></>,
  "friend-tarnogaj": <path d="M8-12q2.500-2 5 0 2.500-2 5 0 1.500 5-1 11-1.500 1.500-2-1.500-2-5-4 0-.500 3-2 1.500-2.500-6-1-11z" fill="#fff" stroke="#6b7079" />,
  "friend-zalesie": <><path d="M8-10h11v3h-4a4.500 4.500 0 1 1-7-1z" fill="#e0a52e" stroke="#6b4a10" /><circle cx="11.500" cy="-5" r="1.500" fill="#6b4a10" /></>,
  "friend-biskupin": <><path d="M9 0l6-13" stroke="#8a5a2c" strokeWidth="2" /><path d="M13.500-12l4 1.800 1.500-8z" fill="#d9508a" /></>,
};
const pairs = ["friend-pilczyce", "friend-borek"];

/** How a gnome is drawn: his colour, what he carries, and whether there are two of them. */
export type Look = { color: string; prop?: ReactNode; pair?: boolean };
const lookOf = (id: string): Look => ({ color: gnomeOf(id).color, prop: gnomeProps[id], pair: pairs.includes(id) });

const Portrait = ({ color, prop, pair }: Look) => {
  const body = { __html: gnomeArt(color) };
  return (
    <svg className="bu-gnome" viewBox={`-19 ${-GNOME_TOP - 1} 42 ${GNOME_TOP + 6}`} aria-hidden="true">
      {pair ? <g transform="translate(-9 -1) scale(.82)" dangerouslySetInnerHTML={body} /> : null}
      <g dangerouslySetInnerHTML={body} />
      {prop}
    </svg>
  );
};

type Props = { district: string; onSaved: (done: boolean) => void };

/** One grey district: what is known about it, the gnome on his way there, and her own trip. */
export function BureauRaid({ district, onSaved }: Props) {
  const [state, setState] = useState(readBureau);
  useTicker(1000);
  /** The result of her last choice is read before anything else. */
  const [reading, setReading] = useState(false);
  const [tripWon, setTripWon] = useState(false);

  const act = (done: boolean) => {
    onSaved(done);
    if (done) setState(readBureau());
    return done;
  };

  const raid = state.raids.find((one) => one.district === district);
  const status = districtStatus(district);
  const info = raidDistricts[district];
  // a failure waits until she has read it; a district freed in another way needs no report
  const reports = raid && !raid.told && (raid.won === undefined || reading || (raid.won ? status === "free" : status !== "free"));
  const warm = status === "free" && !(reports && reading);

  let body;
  if (reports) {
    body = (
      <OnWay
        raid={raid}
        reading={reading}
        onPick={(pick) => {
          if (!act(choose(district, pick))) return;
          sfxSelect();
          setReading(true);
        }}
        onNext={() => {
          if (raid.won !== undefined) (raid.won ? sfxSuccess : sfxOops)();
          setReading(false);
        }}
        onAgain={() => act(forgetRaid(district))}
        onRedo={
          canRedo(district, state)
            ? () => {
                if (!act(redo(district))) return;
                sfxRustle();
                setReading(false);
              }
            : undefined
        }
      />
    );
  } else if (status === "free") {
    body = (
      <>
        {tripWon ? <p className="bu-tells">{t.trip.won}</p> : null}
        <p className="bu-win">{info?.back ?? t.status.free}</p>
      </>
    );
  } else if (!info || (status !== "open" && status !== "far")) {
    body = <p className="bu-tells">{t.status[status]}</p>;
  } else {
    body = (
      <>
        <p className="bu-tells">{info.facts}</p>
        <div className="bu-rule">
          <NoSign />
          <p>
            <small>{t.rule}</small>
            {info.rule}
          </p>
        </div>
        <Ways
          district={district}
          state={state}
          isOpen={status === "open"}
          onSend={(gnome) => {
            if (act(startRaid(district, gnome))) sfxRustle();
          }}
          onExtra={() => {
            if (act(extraRaid())) sfxSuccess();
          }}
          onWon={() => {
            sfxSuccess();
            setTripWon(true);
            setState(readBureau());
          }}
        />
      </>
    );
  }

  return (
    <div className={`bu-scene${warm ? " is-warm" : ""}`}>
      {info ? (
        <div className="bu-picture">
          <RaidArt id={district} free={warm} />
          <span className="bu-tag">{warm ? t.status.free : t.held}</span>
        </div>
      ) : null}
      {body}
      {warm ? (
        <a className="tr-button" href={hrefFor({ name: "questBureau", id: holderOf(district)?.id })}>
          {t.toOffice}
        </a>
      ) : null}
      <nav className="bu-links">
        {warm ? null : <a href={hrefFor({ name: "questBureau", id: holderOf(district)?.id })}>{t.toOffice}</a>}
        <a href={hrefFor({ name: "questMap" })}>{t.toMap}</a>
      </nav>
    </div>
  );
}

export const NoSign = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true">
    <circle cx="20" cy="20" r="18" fill="#b3202c" />
    <path d="M9 20h22" stroke="#fff" strokeWidth="7" />
  </svg>
);

/** How well it goes, with the mark she needs, and what it is made of. */
function Scale({ raid }: { raid: Raid }) {
  return <ScaleBar score={raidScore(raid)} parts={scoreParts(raid)} />;
}

export function ScaleBar({ score, parts: { base, match, home, hearts, picks } }: { score: number; parts: ReturnType<typeof scoreParts> }) {
  const { enough } = raidRules;
  const parts: [string, number][] = [[t.parts.base, base], [t.parts.hearts, hearts], [t.parts.match, match], [t.parts.home, home]];
  return (
    <div className={`bu-scale${score >= enough ? " is-enough" : ""}`}>
      <p>
        <span>{t.scale}</span>
        <b>{score}</b>
      </p>
      <div className="bu-scale-bar" role="meter" aria-label={t.scale} aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}>
        <i style={{ width: `${score}%` }} />
        <em style={{ left: `${enough}%` }} />
      </div>
      <small style={{ left: `${enough}%` }}>{t.scaleNote.replace("{n}", String(enough))}</small>
      <ul>
        {[...parts.filter(([, n]) => n), ...picks.map((n, i): [string, number] => [t.parts.pick.replace("{n}", String(i + 1)), n])].map(([name, n]) => (
          <li key={name} className={n < 0 ? "is-minus" : undefined}>
            <b>{signed(n)}</b> {name}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The two hours as a road: where he is, and where he will need her. */
function Road({ raid }: { raid: Raid }) {
  const { picks, nextAt, gnome, won } = raid;
  const walked = 1 - Math.min(1, Math.max(0, (nextAt - Date.now()) / raidRules.hourMs));
  return <RoadView look={lookOf(gnome)} solved={picks.length} part={won !== undefined ? 2 : picks.length + walked} />;
}

/** solved — problems behind him, part — how far he has gone, 0–2. */
export function RoadView({ look: { color, pair }, solved, part }: { look: Look; solved: number; part: number }) {
  const x = 26 + part * 148;
  // he waits a step before the mark, not on it
  const his = Math.max(26, x - 25);
  const walker = { __html: gnomeArt(color) };
  return (
    <svg className="bu-road" viewBox="0 0 348 74" role="img" aria-label={t.roadLabel}>
      <path d="M0 60q90-9 174 0t174 0v14H0z" fill="#dfe1e4" />
      <path d="M26 58H322" stroke="#8b8f96" strokeWidth="4" strokeDasharray="2 9" strokeLinecap="round" />
      <path d={`M26 58H${x}`} stroke="#e98a2b" strokeWidth="5" strokeLinecap="round" />
      {[1, 2].map((n) => (
        <g key={n} transform={`translate(${26 + n * 148} 58)`}>
          <circle r="11" fill={solved >= n ? "#e98a2b" : "#f7f6f1"} stroke="#4b4f56" strokeWidth="3" />
          {solved >= n ? <path d="M-5 0l4 4 6-8" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" /> : <text y="5">?</text>}
        </g>
      ))}
      {pair ? <g transform={`translate(${his - 13} 56) scale(1.15)`} dangerouslySetInnerHTML={walker} /> : null}
      <g transform={`translate(${his} 57) scale(1.35)`} dangerouslySetInnerHTML={walker} />
    </svg>
  );
}

/** What came of her answer. */
export function Answer({ event, option, points }: { event: RaidEvent; option: RaidOption; points: number }) {
  const kind = option.score > 0 ? "good" : option.score < 0 ? "wrong" : "plain";
  return (
    <div className={`bu-letter is-${kind}`} role="status">
      <p>{event.text}</p>
      <strong>{option.text}</strong>
      <p>{option.result}</p>
      <b className="bu-delta">
        {signed(points)} <span>{t.delta[kind]}</span>
      </b>
    </div>
  );
}

/** A problem on the way; order — the right answer must not always stand in the same place. */
export function Problem({ event, second, order, act, onPick }: { event: RaidEvent; second: boolean; order: number[]; act?: (pick: number) => object; onPick?: (pick: number) => void }) {
  return (
    <div className="bu-letter">
      <h3>{second ? t.second : t.first}</h3>
      <p>{event.text}</p>
      <div className="bu-options">
        {order.map((i) => (
          <button key={i} type="button" onClick={() => onPick?.(i)} {...act?.(i)}>
            {event.options[i].text}
          </button>
        ))}
      </div>
    </div>
  );
}

type OnWayProps = { raid: Raid; reading: boolean; onPick: (pick: number) => void; onNext: () => void; onAgain: () => void; onRedo?: () => void };

/** Two hours in real time, with a problem after each of them. */
function OnWay({ raid, reading, onPick, onNext, onAgain, onRedo }: OnWayProps) {
  const { district, gnome: id, picks, events } = raid;
  const step = reading ? picks.length - 1 : picks.length;
  const event = raidEvents[events[step]];
  const chosen = reading ? event.options[picks[step]] : undefined;
  const order = [0, 1, 2].map((i) => (i + events[step] * 2 + step) % 3);

  if (!reading && raid.won !== undefined)
    return (
      <div className="bu-raid" role="status">
        <h3>{raid.won ? t.won : t.lost}</h3>
        <Scale raid={raid} />
        <p className={raid.won ? "bu-win" : "bu-tells"}>{raid.won ? raidDistricts[district].back : matchOf(district, id) === "bad" ? t.lostBad : t.lostNote}</p>
        {raid.won || !onRedo ? null : (
          <button type="button" className="tr-button" onClick={onRedo}>
            {d.redo}
          </button>
        )}
        {raid.won ? null : (
          <button type="button" className={`tr-button${onRedo ? " is-quiet" : ""}`} onClick={onAgain}>
            {t.again}
          </button>
        )}
      </div>
    );
  return (
    <div className="bu-raid">
      <p className="bu-who">
        <strong>{t.onWay.replace("{who}", gnomeOf(id).title)}</strong>
        <small>
          {t.why[matchOf(district, id)]}
          {id === district ? ` ${t.why.home}` : ""}
        </small>
      </p>
      <Road raid={raid} />
      {chosen ? (
        <Answer event={event} option={chosen} points={scoreParts(raid).picks[step]} />
      ) : hasProblem(raid) ? (
        <Problem event={event} second={step > 0} order={order} onPick={onPick} />
      ) : (
        <div className="bu-letter">
          <h3>{(step ? t.secondIn : t.firstIn).replace("{time}", clockOf(raid.nextAt))}</h3>
          <p>{t.canClose.replace("{left}", formatLeft(raid.nextAt - Date.now()))}</p>
        </div>
      )}
      {chosen ? (
        <button type="button" className="tr-button" onClick={onNext}>
          {t.next}
        </button>
      ) : null}
      {chosen && chosen.score < 0 && onRedo ? (
        <button type="button" className="tr-button is-quiet" onClick={onRedo}>
          {d.redo}
        </button>
      ) : null}
      <Scale raid={raid} />
    </div>
  );
}

type WaysProps = { district: string; state: BureauState; isOpen: boolean; onSend: (gnome: string) => void; onExtra: () => void; onWon: () => void };

/** The two ways to free it, one at a time. */
function Ways({ district, state, isOpen, onSend, onExtra, onWon }: WaysProps) {
  const [own, setOwn] = useState(() => !isOpen || (!raidsLeft(state) && !state.bones) || readTrip()?.district === district);
  return (
    <>
      <div className="bu-tabs" role="group" aria-label={t.howFree}>
        <button type="button" aria-pressed={!own} onClick={() => setOwn(false)}>
          {t.send}
        </button>
        <button type="button" aria-pressed={own} onClick={() => setOwn(true)}>
          {t.trip.title}
        </button>
      </div>
      {own ? <TripPart district={district} state={state} onWon={onWon} /> : <Send district={district} state={state} isOpen={isOpen} onSend={onSend} onExtra={onExtra} />}
    </>
  );
}

/** A gnome she can choose. */
export function GnomeCard({ title, look, trait, hearts, note, ...button }: ComponentProps<"button"> & { title: string; look: Look; trait: string; hearts: number; note?: string | null }) {
  return (
    <button type="button" {...button}>
      <strong>{title}</strong>
      <Portrait {...look} />
      <span>
        <b>{trait}</b>
        <Hearts n={hearts} />
        {note ? <i>{note}</i> : null}
      </span>
    </button>
  );
}

/** The chosen one against the rule of the place, and the button that sends him. */
export function Dock({ trait, rule, ...button }: ComponentProps<"button"> & { trait: { name: string; about: string }; rule: string }) {
  return (
    <div className="bu-dock" role="status">
      <p>
        <b>{trait.name}.</b> {trait.about}
      </p>
      <small>
        {t.rule}: {rule}
      </small>
      <button type="button" className="tr-button" {...button}>
        {t.go}
      </button>
    </div>
  );
}

function Send({ district, state, isOpen, onSend, onExtra }: Omit<WaysProps, "onWon">) {
  const [picked, setPicked] = useState<string | null>(null);
  const gnomes = raidGnomes();
  const left = raidsLeft(state);
  const missing = gnomes.filter(({ found }) => !found);
  if (!isOpen) return <p className="bu-tells">{t.far}</p>;
  if (!left)
    return (
      <section className="bu-part">
        <p className="bu-tells">{t.none}</p>
        {state.bones ? (
          <button type="button" className="tr-button" onClick={onExtra}>
            {d.extra}
          </button>
        ) : null}
      </section>
    );
  const ready = gnomes.filter(({ found }) => found).map((gnome) => ({ ...gnome, why: cannotGo(gnome.id, state) }));
  // those who can go stand first
  ready.sort((a, b) => Number(Boolean(a.why)) - Number(Boolean(b.why)));

  return (
    <section className="bu-part">
      <p className="tr-note">
        {t.roads.replace("{names}", roadsTo(district).map(districtName).join(", "))} {t.sendNote} <b>{t.left.replace("{n}", String(left)).replace("{all}", String(raidRules.perDay))}.</b>
      </p>
      {ready.some(({ why }) => !why) ? null : <p className="bu-tells">{t.nobody}</p>}
      <div className="bu-gnomes">
        {ready.map(({ id, title, hearts, why }) => (
          <GnomeCard key={id} title={title} look={lookOf(id)} trait={gnomeTraits[id].name} hearts={hearts} note={why ?? (id === district ? t.home : null)} aria-pressed={picked === id} disabled={why !== null} onClick={() => setPicked(id)} />
        ))}
      </div>
      {missing.length ? (
        <details className="bu-missing">
          <summary>{t.notFoundNote.replace("{n}", String(missing.length))}</summary>
          <div className="bu-gnomes">
            {missing.map(({ id, title }) => (
              <a key={id} href={hrefFor({ name: "questMap", id })}>
                <strong>{title}</strong>
                <span>
                  <b>{gnomeTraits[id].name}</b>
                  <i>{t.find}</i>
                </span>
              </a>
            ))}
          </div>
        </details>
      ) : null}
      {picked ? (
        <Dock trait={gnomeTraits[picked]} rule={raidDistricts[district].rule} onClick={() => onSend(picked)} />
      ) : null}
    </section>
  );
}

/** What to photograph; the next ones stay a secret. */
export const Shots = ({ prompts, done }: { prompts: readonly string[]; done: number }) => (
  <ol className="bu-shots">
    {prompts.map((prompt, i) => (
      <li key={prompt} className={i < done ? "is-done" : i === done ? "is-now" : undefined}>
        {capital(i <= done ? prompt : t.trip.secret)}
      </li>
    ))}
  </ol>
);

/** She goes there herself: three photos in three different places of the district. */
function TripPart({ district, state, onWon }: { district: string; state: BureauState; onWon: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [trip, setTrip] = useState(readTrip);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const x = t.trip;
  const mine = trip?.district === district ? trip : null;
  if (!tripsLeft(state)) return <p className="bu-tells">{x.used}</p>;

  const run = async (action: () => Promise<string | null>) => {
    setBusy(true);
    setError(null);
    const problem = await action();
    setBusy(false);
    setError(problem);
    setTrip(readTrip());
    if (problem) sfxOops();
  };
  const start = () => run(() => startTrip(district));
  const shoot = () =>
    run(async () => {
      const result = await addPhoto(district);
      if ("error" in result) return result.error;
      if (result.won) onWon();
      else sfxRustle();
      return null;
    });

  return (
    <section className="bu-part">
      {mine ? (
        <>
          {mine.spots.length ? <p className="bu-tells">{x.taken[mine.spots.length - 1]}</p> : null}
          <Shots prompts={mine.prompts.map((prompt) => tripPrompts[prompt])} done={mine.spots.length} />
          {mine.spots.length ? <p className="tr-note">{x.steps[2]}.</p> : null}
        </>
      ) : (
        <>
          <p className="bu-tells">
            {x.how} {x.note}
          </p>
          <ol className="bu-shots">
            {x.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="tr-note">
            {x.place} {trip ? x.other.replace("{name}", districtName(trip.district)) : ""}
          </p>
        </>
      )}
      <p role="alert" className="bu-error">
        {error}
      </p>
      <button type="button" className="tr-button" disabled={busy} onClick={() => (mine ? inputRef.current?.click() : void start())}>
        {busy ? x.checking : mine ? x.button : x.start}
      </button>
      <PhotoInput inputRef={inputRef} onPick={() => void shoot()} camera />
    </section>
  );
}

/** For a list: what goes on in a district now. */
export function districtLine(id: string, state: BureauState): { status: keyof typeof t.short; text: string } {
  const raid = activeRaids(state).find((one) => one.district === id);
  if (raid && hasProblem(raid)) return { status: "problem", text: t.short.problem };
  const status = districtStatus(id);
  if (raid) return { status, text: t.short.raid.replace("{time}", clockOf(raid.nextAt)) };
  if (status !== "free" && state.raids.some((one) => one.district === id && one.won === false && !one.told)) return { status: "lost", text: t.short.lost };
  return { status, text: t.short[status] };
}
