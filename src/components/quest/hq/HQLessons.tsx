import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { hqLessons, hqMemo, hqQuiz, hqSchoolTexts as T, hqSchoolWorld as W } from "../../../config/questHQSchool";
import { coins, coinWord } from "../../../config/questHQ";
import type { Evidence } from "../../../config/questIdeas";
import { lanternTexts } from "../../../config/questLanterns";
import { hqSchool } from "../../../lib/hqSchool";
import { dayAfter } from "../../../lib/questBills";
import { sfxLampOn, sfxOops, sfxRustle, sfxSuccess, sfxTick } from "../../../lib/sfx";
import { freshHQ, type HQState } from "../../../storage/questHQ";
import { Guide, type Course } from "../school/School";
import { Embankment } from "./Embankment";
import { HoldButton } from "./HoldButton";
import { Room, type Spot } from "./Room";
import { Portrait } from "./Sheet";
import { NightView, PaperLantern, SKY } from "./WishSky";
import "../../../styles/quest-ideas.css";
import "../../../styles/quest-hq.css";
import "../../../styles/quest-lanterns.css";
import "../../../styles/quest-wishes.css";

/*
 * The lessons of the headquarters. The room, the embankment and the sky are the real ones,
 * fed with a practice state; the sheets repeat the real ones. Nothing is saved.
 * Every button carries data-do; a step waits for one of them, the others are explained.
 */

type View = "room" | "hire" | "desk" | "locked" | "boss" | "archive" | "clue" | "office" | "board" | "lanterns" | "wishes";
type Card = "carrot" | "hare" | "snowman";
type Tier = keyof typeof W.tiers;
type Scene = {
  view: View;
  hired: boolean;
  job: "clue" | "town" | null;
  report: "new" | "read" | null;
  pinned: boolean;
  /** The town folder lies on top of the archive only in its own lesson. */
  town: "new" | "working" | "report" | "waiting" | "outcome" | null;
  choice: number;
  tab: "cash" | "treats" | "shop";
  money: number;
  tray: number;
  owed: boolean;
  bill: boolean;
  guest: boolean;
  fed: boolean;
  plant: boolean;
  lit: boolean;
  at: [number, number];
  tying: boolean;
  first: Card | null;
  tied: Card | null;
  tier: Tier | null;
  wish: "landed" | "open" | "ticket" | null;
};

const plain: Scene = {
  view: "room", hired: true, job: null, report: null, pinned: false, town: null, choice: 0, tab: "cash", money: 40, tray: 0,
  owed: false, bill: false, guest: false, fed: false, plant: false, lit: false, at: [50, 66], tying: false, first: null, tied: null, tier: null, wish: null,
};

/** Every lesson starts from its own place, so any of them can be taken alone. */
const scenes: Record<string, Partial<Scene>> = {
  lanterns: { hired: false },
  hire: { hired: false },
  board: { pinned: true },
  town: { view: "archive", pinned: true, town: "new" },
  money: { tray: 12, owed: true, bill: true },
  treats: { view: "office" },
  wishes: { money: 90 },
};

/** The practice prices: small round numbers, nothing like the real ones. */
const COST = { lantern: 5, hire: 10, wage: 5, bill: 10, treat: 5, plant: 10, small: 30, big: 60, reward: 10 };
const ID = "school-trainee";

const card = (id: string, x: number, y: number, tilt: number): Evidence => ({
  id, x, y, tilt, look: id === "stranger" ? "unknown" : "note", title: "", caption: "", stamp: "", facts: [], text: "", note: "", nut: "", trait: "",
});

/** The state the real room draws. */
function hqOf(s: Scene): HQState {
  const today = new Date().toDateString();
  return {
    ...freshHQ(),
    money: s.money,
    tray: s.tray,
    staff: s.hired ? [{ id: ID, desk: 2, paidDay: today, since: 0 }] : [],
    jobs: s.job ? [{ clue: s.job, by: ID, until: Infinity }] : [],
    bills: s.bill ? [{ amount: COST.bill, due: dayAfter(2) }] : [],
    decor: s.plant ? ["plant"] : [],
  };
}

const Carrot = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <rect width="100" height="100" fill="#dfeaf2" />
    <path d="M0 74Q30 62 58 72T100 68V100H0Z" fill="#fff" />
    <g transform="rotate(24 50 52)">
      <path d="M24 40Q36 30 50 34Q56 40 53 46Q59 50 53 56Q56 63 48 68Q34 70 24 62Q17 51 24 40Z" fill="#e8772e" />
      <path d="M50 34Q56 40 53 46Q59 50 53 56Q56 63 48 68Q45 60 47 52Q45 42 50 34Z" fill="#f6a765" />
      <path d="M30 42q5 3 9 1M26 53q6 3 10 0M32 62q5 1 8-1" fill="none" stroke="#b9551a" strokeWidth="2" strokeLinecap="round" />
      <path d="M22 45Q6 38 4 28M20 51Q4 52-2 48M22 57Q8 66 2 66" fill="none" stroke="#4f8a4c" strokeWidth="4" strokeLinecap="round" />
    </g>
    <g fill="#e8772e"><circle cx="78" cy="78" r="2.4" /><circle cx="70" cy="84" r="1.8" /><circle cx="85" cy="85" r="1.6" /></g>
  </svg>
);

const Hare = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <rect width="100" height="100" fill="#35506a" />
    <path d="M0 84Q50 72 100 84V100H0Z" fill="#dfeaf2" />
    <path d="M36 44Q26 12 36 8Q47 14 46 42ZM64 44Q76 20 70 8Q56 12 54 42Z" fill="#f4f1ec" />
    <path d="M38 38Q33 18 37 14Q42 20 42 38ZM61 38Q69 22 67 14Q59 20 57 38Z" fill="#eab3b0" />
    <path d="M24 92Q26 72 50 72Q74 72 76 92Z" fill="#e6e1d8" />
    <ellipse cx="50" cy="58" rx="24" ry="21" fill="#f4f1ec" />
    <circle cx="41" cy="53" r="3.4" fill="#2c2119" /><circle cx="60" cy="53" r="3.4" fill="#2c2119" />
    <path d="M36 45l9 2M65 44l-9 3" stroke="#a8a093" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M47 60h6l-3 4Z" fill="#d9807e" />
    <path d="M46 67h8v8q-4 2-8 0ZM50 67v8" fill="#fff" stroke="#a8a093" strokeWidth="1.2" />
    <path d="M30 62l-14-3M30 66l-14 3M70 62l14-3M70 66l14 3" stroke="#cfc8ba" strokeWidth="1.4" />
    <circle cx="64" cy="70" r="2.2" fill="#e8772e" />
  </svg>
);

/** The victim: the coals are where they should be, the nose is not. At the end he gets a new one. */
const Snowman = ({ whole }: { whole?: boolean }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <rect width="100" height="100" fill="#5a7f9c" />
    <path d="M0 86Q50 76 100 86V100H0Z" fill="#dfeaf2" />
    <circle cx="50" cy="82" r="26" fill="#f6fafc" />
    <circle cx="50" cy="45" r="19" fill="#fff" />
    <path d="M31 57Q50 66 69 57L71 64Q50 74 29 64Z" fill="#b23a4a" /><path d="M62 63l8 18 8-4-7-16Z" fill="#94303e" />
    <path d="M32 31L64 24L62 8L38 13Z" fill="#2f3b42" /><path d="M26 34L72 24" stroke="#2f3b42" strokeWidth="5" strokeLinecap="round" />
    <circle cx="43" cy="42" r="2.8" fill="#1d2428" /><circle cx="58" cy="42" r="2.8" fill="#1d2428" />
    {whole ? <path d="M49 46L72 51L49 52Z" fill="#e8772e" stroke="#b9551a" strokeLinejoin="round" /> : <circle cx="50.5" cy="48" r="3" fill="none" stroke="#9fb6c4" strokeWidth="1.6" strokeDasharray="2 2" />}
    <path d={whole ? "M42 54Q50 61 59 54" : "M43 57Q50 52 58 57"} fill="none" stroke="#1d2428" strokeWidth="2" strokeLinecap="round" />
    <path d="M25 78L8 62M12 66l-6 1M75 78L93 64M89 67l1-7" stroke="#6d4426" strokeWidth="3" strokeLinecap="round" />
    <circle cx="50" cy="78" r="2.4" fill="#1d2428" /><circle cx="50" cy="90" r="2.4" fill="#1d2428" />
  </svg>
);

const faces: Record<Card, [string, React.ComponentType]> = {
  carrot: [W.clue, Carrot],
  hare: [W.suspects.hare, Hare],
  snowman: [W.suspects.snowman, Snowman],
};
const PLACES: Record<Exclude<Card, "carrot">, [number, number]> = { hare: [24, 14], snowman: [74, 18] };

/** A sheet as in the headquarters, without its own way of closing. */
function Paper({ title, sub, tone, art, act, children }: { title: string; sub?: string; tone: string; art?: React.ReactNode; act: (key: string) => object; children: React.ReactNode }) {
  return (
    <div className="hq-backdrop">
      <div className="hq-sheet" role="group" aria-label={title}>
        <header className={`is-${tone}`}>
          {art}
          <div>
            <h2>{title}</h2>
            {sub ? <p>{sub}</p> : null}
          </div>
          <button type="button" aria-label="Закрыть" {...act("close")}>✕</button>
        </header>
        <div className="hq-sheet-body">{children}</div>
      </div>
    </div>
  );
}

function Practice({ id, onDone }: { id: string; onDone: () => void }) {
  const lesson = hqLessons.find((l) => l.id === id)!;
  const [at, setAt] = useState(0);
  const [scene, setScene] = useState<Scene>(() => ({ ...plain, ...scenes[id] }));
  /** What has just come of her choice: said above the next task. */
  const [said, setSaid] = useState<string | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const [slow, setSlow] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [ring, setRing] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const phone = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; from: [number, number]; moved: boolean } | null>(null);

  const step = lesson.steps[at];
  const wanted = [step.do ?? []].flat();
  const fits = (key: string, one: string) => key === one || key.startsWith(`${one}:`);
  const shown = !step.blind || misses > 1;
  /** «drag» is done to the carrot, so the carrot is lit. */
  const target = wanted[0] === "drag" ? "card:carrot" : wanted[0];
  const act = (key: string) => ({ "data-do": key, "data-lit": target && shown && fits(key, target) ? "" : undefined });

  const change = (part: Partial<Scene>) => setScene((s) => ({ ...s, ...part }));
  const next = (word: string | null = null) => {
    setSaid(word);
    setAlert(null);
    setMisses(0);
    setSlow(false);
    if (at === lesson.steps.length - 1) onDone();
    else setAt(at + 1);
  };

  // she has been looking for long: the way out gets offered by itself
  useEffect(() => {
    if (!step.do) return;
    const timer = window.setTimeout(() => setSlow(true), 14_000);
    return () => window.clearTimeout(timer);
  }, [step]);

  // things drawn in the room and in the sky cannot have an outline of their own: a ring stands over them
  useLayoutEffect(() => {
    const box = phone.current!;
    const measure = () => {
      const el = target && shown ? [...box.querySelectorAll<SVGElement>("svg [data-do]")].find((e) => fits(e.dataset.do!, target)) : null;
      const [a, b] = [el?.getBoundingClientRect(), box.getBoundingClientRect()];
      setRing(a ? { x: a.left - b.left - 4, y: a.top - b.top - 4, w: a.width + 8, h: a.height + 8 } : null);
    };
    measure();
    box.querySelector("[data-lit]")?.scrollIntoView({ block: "nearest" });
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, [scene, at, target, shown, alert]);

  /** What each button does when its time has come. */
  const run = (key: string) => {
    const [what, arg] = key.split(":");
    let word: string | null = null;
    switch (what) {
      case "room": {
        const views: Record<string, View> = { desk: scene.hired ? "desk" : "hire" };
        change({ view: views[arg] ?? (arg as View) });
        break;
      }
      case "hold":
        setPulling(false);
        if (scene.view === "wishes") change({ wish: "landed", money: scene.money - COST[scene.tier ?? "small"] });
        else {
          sfxLampOn();
          change({ lit: true, money: scene.money + COST.lantern });
        }
        break;
      case "hire":
        sfxSuccess();
        change({ hired: true, view: "room", money: scene.money - COST.hire });
        break;
      case "folder":
        change({ view: "clue", report: scene.report && "read" });
        break;
      case "give":
        change({ job: "clue" });
        break;
      case "pin":
        sfxRustle();
        change({ pinned: true, view: "board" });
        break;
      case "drag":
        // «Нажми за меня»: the card moves by itself
        if (scene.at[0] === plain.at[0] && scene.at[1] === plain.at[1]) change({ at: [38, 58] });
        break;
      case "thread":
        change({ tying: true });
        break;
      case "card":
        if (arg === "carrot") change({ first: "carrot" });
        else {
          sfxRustle();
          word = W.tied[arg as "hare" | "snowman"];
          change({ tied: arg as Card, first: null, tying: false });
        }
        break;
      case "town":
        change({ town: "working", job: "town" });
        break;
      case "judge":
        sfxRustle();
        change({ town: "waiting", choice: Number(arg) });
        break;
      case "reward":
        sfxSuccess();
        return next();
      case "collect":
        change({ money: scene.money + scene.tray, tray: 0 });
        break;
      case "wages":
        change({ money: scene.money - COST.wage, owed: false });
        break;
      case "bill":
        sfxRustle();
        change({ money: scene.money - COST.bill, bill: false });
        break;
      case "tab":
        change({ tab: arg as Scene["tab"] });
        break;
      case "guest":
        change({ guest: true });
        break;
      case "treat":
        word = W.yum;
        change({ fed: true, guest: false, money: scene.money - COST.treat });
        break;
      case "buy":
        sfxSuccess();
        change({ plant: true, view: "room", money: scene.money - COST.plant });
        break;
      case "tier":
        change({ tier: arg as Tier });
        break;
      case "unfold":
        sfxRustle();
        sfxSuccess();
        change({ wish: "open" });
        break;
      case "ticket":
        change({ wish: "ticket" });
        break;
    }
    next(word);
  };

  /** What «Дальше» changes in the practice room. */
  const goOn = () => {
    sfxTick();
    if (step.go === "report") change({ job: null, report: "new", view: "room" });
    if (step.go === "found") change({ job: null, town: "report" });
    if (step.go === "tomorrow") change({ town: "outcome" });
    if (step.go === "room") change({ view: "room" });
    next();
  };

  const press = (key: string) => {
    if (wanted.some((one) => fits(key, one))) {
      sfxTick();
      return run(key);
    }
    setMisses((n) => n + 1);
    sfxOops();
    setAlert(step.miss?.[key] ?? `${T.notHere} ${step.do ? step.point : `Нажми «${T.next}» наверху.`}`);
  };

  const click = (event: MouseEvent) => {
    const el = (event.target as Element).closest<HTMLElement>("[data-do]");
    // the room answers through onOpen, by touch and by keyboard alike
    if (!el || el.closest(".hq-room")) return;
    const key = el.dataset.do!;
    if (key === "hold") {
      // the keyboard cannot hold, the button itself takes care of that; a short touch was not enough
      if (event.detail === 0) return;
      setMisses((n) => n + 1);
      sfxOops();
      return setAlert(wanted[0] === "hold" ? step.miss!.hold : `${T.notHere} ${step.point ?? ""}`);
    }
    if (key === "card:carrot") {
      const moved = drag.current?.moved;
      drag.current = null;
      if (moved) return;
      if (event.detail === 0 && wanted[0] === "drag") return run("drag");
    }
    press(key);
  };

  const open = (spot: Spot) => press(`room:${typeof spot === "object" ? (spot.desk === 2 ? "desk" : "locked") : spot}`);

  /** Not found: he presses it himself, and she sees what comes of it. */
  const help = () => {
    if (wanted[0] === "drag" || wanted[0] === "hold") return run(wanted[0]);
    const el = [...phone.current!.querySelectorAll<HTMLElement | SVGElement>("[data-do]")].find((e) => fits(e.dataset.do!, wanted[0]));
    if (el) run(el.dataset.do!);
  };

  /* the carrot can be carried about the board at any moment */
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, from: scene.at, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    const box = e.currentTarget.parentElement!.getBoundingClientRect();
    if (!d || (e.pointerType === "mouse" && !e.buttons)) return;
    const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
    if (!d.moved && Math.hypot(dx, dy) < 8) return;
    d.moved = true;
    const keep = (v: number, max: number) => Math.min(max, Math.max(10, v));
    change({ at: [keep(d.from[0] + (dx / box.width) * 100, 90), keep(d.from[1] + (dy / box.height) * 100, 76)] });
  };
  const up = () => {
    if (drag.current?.moved && wanted[0] === "drag") run("drag");
  };

  const { view } = scene;
  const worker = <Portrait color={W.trainee.color} emoji={W.trainee.emoji} mood={scene.job ? "work" : undefined} />;
  const waiting = (id === "archive" && !scene.pinned && !scene.job ? 1 : 0) + (scene.town === "new" ? 1 : 0);
  const folderNote = scene.job === "clue" ? "расшифровывают" : scene.report === "new" ? "новый доклад!" : scene.report ? "доклад готов" : "не расшифрована";
  const placeOf = (c: Card) => (c === "carrot" ? scene.at : PLACES[c]);
  const cards: Card[] = ["hare", "snowman", "carrot"];

  return (
    <>
      <Guide head={`${lesson.icon} ${lesson.title}`} text={said ? [said, ...step.say] : step.say} alert={alert}>
        {!step.do ? (
          <button type="button" className="sc-next" onClick={goOn}>{T.next}</button>
        ) : misses > 1 || slow ? (
          <button type="button" className="sc-help" onClick={help}>{T.help}</button>
        ) : null}
        <button type="button" className="sc-skip" onClick={onDone}>{T.skip}</button>
      </Guide>

      <div ref={phone} className="sc-phone sc-hq" onClick={click}>
        {view === "board" ? (
          <div className="board-frame">
            <div className={`board is-free${scene.tying ? " is-tying" : ""}`}>
              {cards.map((c) => {
                const [title, Face] = faces[c];
                const [x, y] = placeOf(c);
                return (
                  <button
                    key={c}
                    type="button"
                    className={`board-card${scene.first === c ? " is-chosen" : ""}`}
                    style={{ left: `${x}%`, top: `${y}%`, "--tilt": c === "hare" ? "-4deg" : c === "snowman" ? "3deg" : "-2deg" } as CSSProperties}
                    {...act(`card:${c}`)}
                    {...(c === "carrot" ? { onPointerDown: down, onPointerMove: move, onPointerUp: up } : {})}
                  >
                    <span className="ev-photo"><Face /><b>{title}</b></span>
                  </button>
                );
              })}
              <svg className="board-strings" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                {scene.tied ? <path className="string" d={`M${scene.at}Q${(scene.at[0] + placeOf(scene.tied)[0]) / 2} ${(scene.at[1] + placeOf(scene.tied)[1]) / 2 + 6} ${placeOf(scene.tied)}`} /> : null}
              </svg>
              {cards.map((c) => <span key={c} className="board-pin" style={{ left: `${placeOf(c)[0]}%`, top: `${placeOf(c)[1]}%` }} aria-hidden="true" />)}
              <button type="button" className="hq-thread" aria-pressed={scene.tying} {...act("thread")}>
                🧵 {scene.tying ? (scene.first ? "Теперь вторую" : "Нажми на две улики") : "Нить"}
              </button>
            </div>
          </div>
        ) : (
          <div className="hq-stage">
            <Room
              hq={hqOf(scene)}
              pinned={scene.pinned ? [card("carrot", 50, 66, -3)] : []}
              stranger={card("stranger", 50, 30, 0)}
              meeting={false}
              onOpen={open}
              demo={{ gnome: W.trainee, waiting }}
            />
            <span className="hq-cash">{coins(scene.money)}</span>
            <button type="button" className="hq-lanterns" {...act("room:lanterns")}>
              Фонари
              {[0, 1, 2, 3, 4].map((i) => <i key={i} className={i < 4 || scene.lit ? "is-on" : undefined} />)}
            </button>
          </div>
        )}

        {view === "hire" ? (
          <Paper title="Наём в штаб" sub={`Свободный стол · в кассе ${coins(scene.money)}`} tone="wood" act={act}>
            <article className="hq-card">
              {worker}
              <div><b>{W.trainee.name}</b><small>{W.ready}</small></div>
              <button type="button" className="hq-buy" {...act("hire")}>Нанять</button>
            </article>
            <article className="hq-card" {...act("nohire")}>
              <Portrait color={W.stranger.color} emoji={W.stranger.emoji} />
              <div><b>{W.stranger.name}</b><small>{W.notReady}</small></div>
              <span className="hq-chip">рано</span>
            </article>
          </Paper>
        ) : null}

        {view === "desk" ? (
          <Paper title={W.trainee.name} sub="Работник штаба" tone="wood" art={worker} act={act}>
            <div className="hq-status"><b>Свободен</b><span>{W.idle}</span></div>
            <div className="hq-stats">
              <span><b>{coins(COST.wage)}</b>берёт в день</span>
              <span><b>{coins(COST.lantern + 2)}</b>приносит в день</span>
            </div>
          </Paper>
        ) : null}

        {view === "locked" ? (
          <Paper title="Стол под чехлом" tone="wood" act={act}>
            <p className="hq-empty"><span aria-hidden="true">🔒</span>{W.locked}</p>
          </Paper>
        ) : null}
        {view === "boss" ? (
          <Paper title="Стол начальника" sub="Начальника пока нет" tone="boss" act={act}>
            <p className="hq-empty"><span aria-hidden="true">❓</span>{W.bossEmpty}</p>
          </Paper>
        ) : null}

        {view === "archive" ? (
          <Paper title="Архив дел" tone="cabinet" act={act}>
            {scene.town ? (
              <article className="hq-town">
                <p className="hq-town-head"><b>{W.town.title}</b><small>просит {W.town.from}</small></p>
                {scene.town === "new" || scene.town === "working" ? <p>«{W.town.ask}»</p> : null}
                {scene.town === "new" ? (
                  <div className="hq-card">{worker}<div><b>{W.trainee.name}</b><small>свободен</small></div><button type="button" className="hq-buy" {...act("town")}>Поручить</button></div>
                ) : null}
                {scene.town === "working" ? <p className="hq-note">{W.trainee.name} разбирается.</p> : null}
                {scene.town === "report" ? (
                  <>
                    <p className="hq-report-by">Доклад: {W.trainee.name}</p>
                    <p>{W.town.found}</p>
                    <p><b>Что решаем?</b></p>
                    {W.town.choices.map(([option], i) => <button key={option} type="button" className="hq-row" {...act(`judge:${i}`)}><b>{option}</b></button>)}
                  </>
                ) : null}
                {scene.town === "waiting" ? <p className="hq-note"><span className="hq-stamp">решено</span> {W.town.choices[scene.choice][0]}.</p> : null}
                {scene.town === "outcome" ? (
                  <>
                    <p className="hq-town-outcome">{W.town.choices[scene.choice][1]}</p>
                    <button type="button" className="hq-main" {...act("reward")}>Забрать {coins(COST.reward)}</button>
                  </>
                ) : null}
              </article>
            ) : null}
            <h3>Улики</h3>
            {scene.pinned ? <p className="hq-note">Новых улик нет.</p> : (
              <button type="button" className="hq-folder" {...act("folder")}>
                <b>{W.clue}</b><small className={scene.report ? "is-ready" : undefined}>{folderNote}</small>
              </button>
            )}
          </Paper>
        ) : null}

        {view === "clue" ? (
          <Paper title={W.clue} sub={folderNote} tone="cabinet" act={act}>
            <div className="sc-carrot"><Carrot /><p>{W.clueNote}</p></div>
            {scene.report ? (
              <>
                <div className="hq-report">
                  <p className="hq-report-by">Доклад: {W.trainee.name}</p>
                  <p><i>{W.report.intro}</i></p>
                  <ul>{W.report.found.map((line) => <li key={line}>{line}</li>)}</ul>
                  <p><i>{W.report.outro}</i></p>
                </div>
                <button type="button" className="hq-main" {...act("pin")}>📌 Прицепить на доску</button>
              </>
            ) : scene.job ? <p className="hq-note">{W.trainee.name} работает.</p> : (
              <>
                <p className="hq-note">Кому поручить?</p>
                <article className="hq-card">{worker}<div><b>{W.trainee.name}</b><small>свободен</small></div><button type="button" className="hq-buy" {...act("give")}>Поручить</button></article>
              </>
            )}
          </Paper>
        ) : null}

        {view === "office" ? (
          <Paper title="Бухгалтерия" sub="Касса учебного штаба" tone="glass" act={act}>
            <div className="hq-balance"><b>{scene.money}</b><span>{coinWord(scene.money)} в кассе</span></div>
            <div className="hq-tabs">
              {([["cash", "🪙", "Касса"], ["treats", "🍪", "Угощения"], ["shop", "🛋️", "Уют"]] as const).map(([tab, icon, title]) => (
                <button key={tab} type="button" aria-pressed={scene.tab === tab} {...act(`tab:${tab}`)}><span aria-hidden="true">{icon}</span>{title}</button>
              ))}
            </div>
            {scene.tab === "cash" ? (
              <>
                {scene.bill ? (
                  <article className="hq-bill">
                    <span aria-hidden="true">{W.bill.emoji}</span>
                    <div><b>{W.bill.title} · {coins(COST.bill)}</b><small>{W.bill.text}</small><em>скоро срок</em></div>
                    <button type="button" className="hq-buy" {...act("bill")}>Оплатить</button>
                  </article>
                ) : null}
                <article className="hq-card">
                  <span className="hq-icon" aria-hidden="true">💰</span>
                  <div><b>Заработано гномами</b><small>{scene.tray ? `${coins(scene.tray)} в копилке` : "пока пусто"}</small></div>
                  <button type="button" className="hq-buy" {...act("collect")}>Забрать</button>
                </article>
                <h3>Ведомость</h3>
                <ul className="hq-ledger"><li><span>{W.trainee.name}</span><b className={scene.owed ? "is-due" : "is-ok"}>{scene.owed ? `ждёт ${COST.wage}` : "✓"}</b></li></ul>
                <button type="button" className="hq-main" {...act("wages")}>{scene.owed ? `Выдать зарплату · ${coins(COST.wage)}` : "Всё выплачено"}</button>
              </>
            ) : null}
            {scene.tab === "treats" ? (
              <>
                <div className="hq-faces">
                  <button type="button" aria-pressed={scene.guest} {...act("guest")}>{worker}<b>{W.trainee.name}</b><small>{scene.fed ? "сыт" : "голоден"}</small></button>
                </div>
                <h3>{scene.guest ? `Чем угостить: ${W.trainee.name}` : scene.fed ? "Сегодня все сыты" : "Сначала выбери гнома"}</h3>
                <div className="hq-treats">
                  {W.treats.map(([treat, icon, title]) => <button key={treat} type="button" {...act(`treat:${treat}`)}><span aria-hidden="true">{icon}</span>{title}<small>{coins(COST.treat)}</small></button>)}
                </div>
              </>
            ) : null}
            {scene.tab === "shop" ? (
              <div className="hq-shop">
                <button type="button" {...act("buy")}>
                  <span aria-hidden="true">{W.plant.emoji}</span><b>{W.plant.title}</b><small>{W.plant.text}</small><i className="hq-bonus">{W.plant.bonus}</i><em>{coins(COST.plant)}</em>
                </button>
              </div>
            ) : null}
          </Paper>
        ) : null}

        {view === "lanterns" ? (
          <div className="ln">
            <header>
              <h2>{lanternTexts.title}</h2>
              <span className={`ln-streak${scene.lit ? " is-on" : ""}`}>🔥 {scene.lit ? 1 : 0}</span>
              <button type="button" aria-label="Закрыть" {...act("close")}>✕</button>
            </header>
            <div className="ln-body">
              <Embankment
                full={scene.lit}
                posts={[["#b2553f", "🎵"], ["#3b6fa0", "⚓"], ["#5d8a4a", "🍲"], ["#8a5aa8", "📻"], [W.trainee.color, W.trainee.emoji]].map(([color, emoji], i) => ({ color, emoji, lit: i < 4 || scene.lit }))}
              />
              <article className={`ln-card${scene.lit ? " is-lit" : ""}`}>
                <span className="ln-icon" aria-hidden="true">{W.task.emoji}</span>
                <div><b>{W.task.title}</b><small><em style={{ color: W.trainee.color }}>{W.trainee.name}.</em> {scene.lit ? W.lit : W.task.ask}</small></div>
                {scene.lit ? null : <div className="ln-actions" {...act("hold")}><HoldButton onDone={() => press("hold")}>Сделано · держи</HoldButton></div>}
              </article>
            </div>
          </div>
        ) : null}

        {view === "wishes" ? (
          <div className="wl">
            <header>
              <h2>Окно желаний</h2>
              <span>{coins(scene.money)}</span>
              <button type="button" aria-label="Закрыть" {...act("close")}>✕</button>
            </header>
            <div className="wl-body">
              <div className="wl-window">
                <NightView>
                  {(Object.keys(W.tiers) as Tier[]).map((tier) => {
                    const chosen = scene.tier === tier;
                    const falls = chosen && pulling;
                    return (
                      <g
                        key={tier}
                        className={`wl-fly${chosen ? " is-chosen" : ""}${falls ? " is-pulled" : ""}`}
                        style={{ transform: `translate(${falls ? 195 : SKY[tier].x}px, ${falls ? 320 : SKY[tier].y}px)` }}
                        role="button"
                        tabIndex={0}
                        aria-pressed={chosen}
                        aria-label={W.tiers[tier]}
                        data-do={`tier:${tier}`}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(`tier:${tier}`); } }}
                      >
                        <g className="wl-bob">
                          <g transform={`scale(${SKY[tier].s * 1.15})`}><PaperLantern tier={tier} /></g>
                          <g transform={`translate(0 ${70 * SKY[tier].s})`}>
                            <rect x="-32" y="-10" width="64" height="17" rx="8" className="wl-tag" />
                            <text y="2" textAnchor="middle" className="wl-price">{COST[tier]} зв.</text>
                          </g>
                        </g>
                      </g>
                    );
                  })}
                </NightView>
              </div>
              {scene.tier ? (
                <section className="wl-panel">
                  <h3>{W.tiers[scene.tier]}</h3>
                  <div {...act("hold")}><HoldButton onHold={setPulling} onDone={() => press("hold")}>Тянуть за нитку · держи</HoldButton></div>
                </section>
              ) : null}
            </div>
            {scene.wish === "ticket" ? (
              <div className="hq-ticket">
                <div className="hq-ticket-paper">
                  <p>Учебный билет</p>
                  <span aria-hidden="true">{W.wish.emoji}</span>
                  <h3>{W.wish.title}</h3>
                  <small>{W.wish.text}</small>
                  <hr />
                  <p className="hq-ticket-sign">{W.signed}</p>
                  <i className="hq-ticket-shine" aria-hidden="true" />
                </div>
              </div>
            ) : scene.wish ? (
              <div className={`wl-note is-${scene.wish}`}>
                <div className="wl-arrive"><svg viewBox="-60 -60 120 116" aria-hidden="true"><PaperLantern tier={scene.tier ?? "small"} /></svg></div>
                {scene.wish === "open" ? (
                  <>
                    <div className="wl-paper"><span aria-hidden="true">{W.wish.emoji}</span><h3>{W.wish.title}</h3><p>{W.wish.text}</p></div>
                    <button type="button" className="hq-main" {...act("ticket")}>Забрать билет</button>
                  </>
                ) : <button type="button" className="hq-main" {...act("unfold")}>Развернуть записку</button>}
              </div>
            ) : null}
          </div>
        ) : null}

        {ring ? <i className="sc-ring" aria-hidden="true" style={{ left: ring.x, top: ring.y, width: ring.w, height: ring.h }} /> : null}
      </div>
    </>
  );
}

export const hqCourse: Course = {
  lessons: hqLessons,
  quiz: hqQuiz,
  memo: hqMemo,
  texts: T,
  color: "#5a7f9c",
  progress: hqSchool,
  Practice,
  mascot: <div className="sc-snowman"><Snowman whole /></div>,
};
