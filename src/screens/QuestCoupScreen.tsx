import { useCallback, useEffect, useRef, useState } from "react";
import { Card, Go } from "../components/quest/CafeSteps";
import { CoupEnd } from "../components/quest/CoupEnd";
import { MusicToggle } from "../components/quest/MusicToggle";
import { BossLetter, Council, Strike } from "../components/quest/Council";
import { ChalkSteps } from "../components/quest/ChalkSteps";
import { FakePress } from "../components/quest/FakePress";
import { LeafletHunt } from "../components/quest/LeafletHunt";
import { PaintWall } from "../components/quest/PaintWall";
import { PirateRadio } from "../components/quest/PirateRadio";
import { WantedWall } from "../components/quest/WantedWall";
import { PapaTalk } from "../components/quest/PapaTalk";
import { OrderScene } from "../components/quest/OrderScene";
import { preloadRiotFilm, RiotFilm } from "../components/quest/lazyFilms";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { coup as t, coupOrders, coupRules } from "../config/questCoup";
import { gnomeFriends } from "../config/questGnomes";
import { hrefFor, navigate } from "../hooks/useRoute";
import { hintTimes, hintWait, takeHint } from "../lib/coupHints";
import { gameDay, isCoupOpen, isNextDue } from "../lib/questCoup";
import { sfxRustle, sfxTap } from "../lib/sfx";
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

/** Refused at the candle: the envelope waits and she may open it any evening. */
function Envelope({ save }: { save: Save }) {
  const [opened, setOpened] = useState(false);
  if (opened) {
    return (
      <div className="cp-envelope">
        <b>✉️ {t.envelope.title}</b>
        <span>{t.envelope.letter}</span>
        <button type="button" className="cf-link" onClick={() => { sfxTap(); save({ ally: true }); }}>
          {t.envelope.keep}
        </button>
      </div>
    );
  }
  return (
    <div className="cp-envelope">
      <b>✉️ {t.envelope.title}</b>
      <span>{t.envelope.sealedNote}</span>
      <button
        type="button"
        className="cf-link"
        onClick={() => {
          sfxRustle();
          setOpened(true);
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
  }, [stage, order?.id, state.proofStep, state.councilStep]);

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

        {stage === "proof" && !quiet ? <FakePress state={state} save={save} /> : null}

        {stage === "council" ? <Council state={state} save={save} /> : null}

        {state.caught.length && stage !== "council" && stage !== "route" && stage !== "storm" && stage !== "end" ? (
          <WantedWall caught={state.caught} fresh={state.caughtOn === gameDay() ? state.caught[state.caught.length - 1] : undefined} />
        ) : null}

        {stage === "route" ? <BossLetter ally={Boolean(state.ally)} onGo={() => save({ routeRead: true })} /> : null}

        {stage === "storm" ? <Strike stand={state.stand ?? []} onEnd={() => save({ stormed: true })} /> : null}

        {stage === "end" ? <CoupEnd ally={Boolean(state.ally)} pinned={state.pinned} onPin={() => save({ pinned: true })} /> : null}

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

