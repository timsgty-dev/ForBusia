import { useCallback, useEffect, useRef, useState } from "react";
import { Card, Go } from "../components/quest/CafeSteps";
import { MusicToggle } from "../components/quest/MusicToggle";
import { ChalkSteps } from "../components/quest/ChalkSteps";
import { LeafletHunt } from "../components/quest/LeafletHunt";
import { PaintWall } from "../components/quest/PaintWall";
import { PirateRadio } from "../components/quest/PirateRadio";
import { WantedWall } from "../components/quest/WantedWall";
import { PapaTalk } from "../components/quest/PapaTalk";
import { OrderScene } from "../components/quest/OrderScene";
import { preloadRiotFilm, RiotFilm } from "../components/quest/lazyFilms";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { coup as t, coupOrders, coupProof, coupRules } from "../config/questCoup";
import { gnomeFriends } from "../config/questGnomes";
import { hrefFor, navigate } from "../hooks/useRoute";
import { hintTimes, hintWait, takeHint } from "../lib/coupHints";
import { gameDay, isCoupOpen, isCoupTime, isNextDue } from "../lib/questCoup";
import { sfxChime, sfxRustle, sfxTap } from "../lib/sfx";
import { readCoup, writeCoup, type CoupState } from "../storage/questCoup";
import { readQuestDone } from "../storage/quest";
import "../styles/quest-market.css";
import "../styles/quest-tram.css";
import "../styles/quest-cafe.css";
import "../styles/quest-coup.css";

type Save = (change: Partial<CoupState>) => void;
type Order = (typeof coupOrders)[number];

function stageOf(state: CoupState) {
  if (!state.riotSeen) return "riot";
  if (!state.met) return "candle";
  if (state.caught.length < coupOrders.length) return "orders";
  if (!state.proofDone) return "proof";
  if (!state.placed) return "council";
  if (!state.routeRead) return "route";
  if (!state.stormed) return "storm";
  return "end";
}

/** Frames of a film that is not drawn yet, one by one. */
function Frames({ heading, frames, last, onEnd }: { heading: string; frames: string[]; last: string; onEnd: () => void }) {
  const [at, setAt] = useState(0);
  return (
    <div className="cp-frames">
      <h2>{heading}</h2>
      <p key={at} aria-live="polite">{frames[at]}</p>
      <Go
        onClick={() => {
          sfxTap();
          if (at < frames.length - 1) setAt(at + 1);
          else onEnd();
        }}
      >
        {at < frames.length - 1 ? t.riot.next : last}
      </Go>
    </div>
  );
}

/** Refused at the candle: the envelope waits and she may open it any evening. */
function Envelope({ save }: { save: Save }) {
  return (
    <div className="cp-envelope">
      <b>✉️ {t.envelope.title}</b>
      <span>{t.envelope.sealedNote}</span>
      <button
        type="button"
        className="cf-link"
        onClick={() => {
          sfxRustle();
          save({ ally: true });
        }}
      >
        {t.envelope.open}
      </button>
    </div>
  );
}

function OrderCard({ order, ally, onCaught }: { order: Order; ally: boolean; onCaught: () => void }) {
  const [right, setRight] = useState(false);
  // she knows the ways of those she has met; of the others only with Papa's dossiers
  const met = readQuestDone();
  const found = useCallback(() => setRight(true), []);

  if (right) {
    return (
      <Card title={gnomeFriends.find((g) => g.id === order.gnome)?.title}>
        <p className="cp-stamp">{t.orders.wanted}</p>
        <p>«{order.caught}»</p>
        <Go onClick={onCaught}>{t.orders.next}</Go>
      </Card>
    );
  }
  const Game = { radio: PirateRadio, steps: ChalkSteps, paint: PaintWall, leaflet: LeafletHunt }[order.tool];
  return (
    <div className={`cp-order is-${order.tool}`}>
      <small>
        {t.orders.badge} {coupOrders.indexOf(order) + 1} из {coupOrders.length}
      </small>
      <h2>{order.title}</h2>
      <p className="cp-lead">{order.lead}</p>
      <Game answer={order.gnome} habit={(id) => (met.includes(id) || ally ? t.habits[id] : "")} onCaught={found} />
    </div>
  );
}

function Proof({ state, save }: { state: CoupState; save: Save }) {
  const [refused, setRefused] = useState<number>();
  const all = state.struck.length === coupProof.length;
  return (
    <>
      <div className="cp-paper">
        <h2>{t.proof.title}</h2>
        <p>{t.proof.lead}</p>
        {coupProof.map((note, i) => {
          const struck = state.struck.includes(i);
          const [head, tail] = note.lie.split(note.word);
          // the true line is not always the first
          const lines = [
            <button key="truth" type="button" disabled={struck} onClick={() => setRefused(i)}>
              {note.truth}
            </button>,
            <button
              key="lie"
              type="button"
              className={struck ? "is-struck" : ""}
              disabled={struck}
              onClick={() => {
                sfxRustle();
                setRefused(undefined);
                save({ struck: [...state.struck, i] });
              }}
            >
              {struck ? (
                <>
                  {head}
                  <em>{note.word}</em>
                  {tail}
                </>
              ) : (
                note.lie
              )}
            </button>,
          ];
          return (
            <article key={note.word}>
              {i % 2 ? lines.reverse() : lines}
              {refused === i ? <p className="cp-margin" role="status">{t.proof.reporter}</p> : null}
            </article>
          );
        })}
      </div>
      {all ? (
        <Card>
          <p>{t.proof.found}</p>
          <p className="cf-red">{coupProof.map((note) => note.word).join(" · ")}</p>
          <p>{t.proof.end}</p>
          <Go onClick={() => save({ proofDone: true })}>{t.proof.go}</Go>
        </Card>
      ) : null}
    </>
  );
}

/** The order is out but not found: the sign to look for, and the hints one by one. */
function Search({ order }: { order: Order }) {
  const [times, setTimes] = useState(() => hintTimes(order.id));
  const [, tick] = useState(0);
  const asked = times.length - 1;
  const more = asked < order.hints.length;
  const wait = more ? hintWait(times) : 0;
  const waiting = wait > 0;
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => window.clearInterval(timer);
  }, [waiting]);
  const left = Math.ceil(wait / 1000);
  return (
    <>
      <p>{t.orders.search}</p>
      {order.hints.slice(0, asked).map((hint) => (
        <p key={hint} className="os-hint">{hint}</p>
      ))}
      {more ? (
        <button type="button" className="os-btn" disabled={waiting} onClick={() => { sfxTap(); setTimes(takeHint(order.id)); }}>
          {waiting ? `${t.orders.hint} через ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : t.orders.hint}
        </button>
      ) : null}
    </>
  );
}

/** Chapter 5: the gnomes rise against the boss. */
export function QuestCoupScreen() {
  const [open] = useState(isCoupOpen);
  const [state, setState] = useState<CoupState>(readCoup);
  const [error, setError] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) navigate({ name: "questTasks" });
  }, [open]);

  const save: Save = (change) => {
    const kept = writeCoup(change);
    setError(!kept);
    setState((was) => ({ ...was, ...change }));
  };

  const stage = stageOf(state);
  useEffect(() => {
    if (open && stage === "riot") preloadRiotFilm();
  }, [open, stage]);
  const order = coupOrders.find((o) => !state.caught.includes(o.id));
  useEffect(() => {
    bodyRef.current?.scrollTo(0, 0);
  }, [stage, order?.id]);

  if (!open) return null;
  // the order is not found yet, or the next one waits for the morning: the whole screen is the cellar
  const due = isNextDue(coupRules.opensAt, state.caughtOn);
  const scene = stage === "orders" && order && !(due && state.found.includes(order.id)) ? order : null;
  // all four are caught and the newspaper is not due yet
  const quiet = stage === "proof" && !isNextDue(coupRules.proofAt, state.caughtOn);
  // only after a refusal: Papa's envelope with the dossiers, of use while the orders last
  const offer = stage === "orders" && !state.ally ? <Envelope save={save} /> : null;
  return (
    <section className="quest-page is-tram is-cafe is-coup" aria-labelledby="coup-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor({ name: "questTasks" })} aria-label="К задачам">
          ←
        </a>
        <h1 id="coup-title" className="tg-header-title">{t.title}</h1>
        <MusicToggle />
      </header>
      <div className="tr-body cf-body cp-body" ref={bodyRef}>
        {stage === "riot" ? <RiotFilm onDone={() => save({ riotSeen: true })} /> : null}
        {stage === "candle" ? <PapaTalk state={state} save={save} /> : null}

        {scene ? null : offer}

        {scene || quiet ? (
          <OrderScene done={state.caught.length} asleep={quiet || !due} title={scene ? `${t.orders.badge} ${coupOrders.indexOf(scene) + 1} из ${coupOrders.length}` : t.orders.allCaught}>
            {!scene ? <p>{t.orders.quiet}</p> : due ? <Search key={scene.id} order={scene} /> : <p>{t.orders.wait}</p>}
            {offer}
            {state.caught.length ? (
              // the scene fills the screen: without this she would not know the wall is under it
              <button type="button" className="os-wall" onClick={() => bodyRef.current?.querySelector(".wn")?.scrollIntoView({ behavior: "smooth" })}>
                📌 {t.wall.title}: {state.caught.length} из {coupOrders.length} ↓
              </button>
            ) : null}
          </OrderScene>
        ) : stage === "orders" && order ? (
          <OrderCard key={order.id} order={order} ally={Boolean(state.ally)} onCaught={() => save({ caught: [...state.caught, order.id], caughtOn: gameDay() })} />
        ) : null}

        {stage === "proof" && !quiet ? <Proof state={state} save={save} /> : null}

        {stage === "council" ? (
          <Card title={t.council.title}>
            {isCoupTime(coupRules.councilAt) ? (
              <>
                <p>{t.council.text}</p>
                <p className="cf-note">{t.council.sealed}</p>
                <Go onClick={() => save({ placed: true })}>{t.council.placed}</Go>
              </>
            ) : (
              <p>{t.council.wait}</p>
            )}
          </Card>
        ) : null}

        {state.caught.length && stage !== "storm" && stage !== "end" ? (
          <WantedWall caught={state.caught} fresh={state.caughtOn === gameDay() ? state.caught[state.caught.length - 1] : undefined} />
        ) : null}

        {stage === "route" ? <Route ally={Boolean(state.ally)} onGo={() => save({ routeRead: true })} /> : null}

        {stage === "storm" ? <Storm onEnd={() => save({ stormed: true })} /> : null}

        {stage === "end" ? (
          <div className="tr-actions cf-end">
            <div className="cp-coat" aria-hidden="true">🎩🧥</div>
            <p>{t.end.trophy}</p>
            <Card className="is-paper">
              {t.end.nut.map((line) => (
                <p key={line}>{line}</p>
              ))}
              <p className="cp-stamp">{t.end.stamp}</p>
            </Card>
            {state.pinned ? (
              <>
                <p className="cf-note">{t.end.pinned}</p>
                <a className="tr-button" href={hrefFor({ name: "quest" })}>{t.end.toBoard}</a>
              </>
            ) : (
              <Go
                onClick={() => {
                  sfxChime();
                  save({ pinned: true });
                }}
              >
                {t.end.pin}
              </Go>
            )}
          </div>
        ) : null}

        {error ? (
          <p className="tr-error" role="alert">
            В памяти телефона нет места, шаг не сохранился.
          </p>
        ) : null}
      </div>
      <QuestBottomBar active="questTasks" />
    </section>
  );
}

function Route({ ally, onGo }: { ally: boolean; onGo: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Card title={t.envelope.title} className="is-paper">
      {open ? (
        <>
          <p className="cf-red">{t.route.text}</p>
          <p>{ally ? t.route.after : t.route.alone}</p>
          <Go onClick={onGo}>{t.route.go}</Go>
        </>
      ) : (
        <>
          <p>{t.council.sealed}</p>
          <Go
            onClick={() => {
              sfxRustle();
              setOpen(true);
            }}
          >
            {t.council.open}
          </Go>
        </>
      )}
    </Card>
  );
}

function Storm({ onEnd }: { onEnd: () => void }) {
  const [pulled, setPulled] = useState(false);
  return pulled ? (
    <Frames key="after" heading={t.storm.heading} frames={t.storm.after} last={t.riot.next} onEnd={onEnd} />
  ) : (
    <Frames key="before" heading={t.storm.heading} frames={t.storm.before} last={t.storm.now} onEnd={() => setPulled(true)} />
  );
}
