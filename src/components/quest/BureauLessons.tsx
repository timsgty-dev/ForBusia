import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { departments, questBureau } from "../../config/questBureau";
import { bureauLessons, bureauMemo, bureauQuiz, bureauSchoolTexts as T, bureauWorld as W } from "../../config/questBureauSchool";
import { questNed } from "../../config/questNed";
import { raidRules as r, raidTexts, tripRules } from "../../config/questRaids";
import { useTicker } from "../../hooks/useTicker";
import { clockOf } from "../../lib/bureauRaids";
import { bureauSchool } from "../../lib/bureauWelcome";
import { isNedHere } from "../../lib/questBureau";
import { formatLeft } from "../../lib/questStatus";
import { sfxOops, sfxRip, sfxRustle, sfxSelect, sfxSuccess, sfxTick } from "../../lib/sfx";
import { BanPaper } from "./BureauBan";
import { DistrictsMap } from "./BureauMap";
import { Bench, Bone } from "./BureauNed";
import { Answer, Dock, GnomeCard, NoSign, Problem, RoadView, ScaleBar, Shots, type Look } from "./BureauRaid";
import { RaidArt } from "./BureauRaidArt";
import { CabinetScene, OfficeScene } from "./BureauScenes";
import { BureauPaper, Hidden } from "./BureauSign";
import { Guide, type Course, type Host } from "./school/School";
import "../../styles/quest-tram.css";
import "../../styles/quest-bureau.css";
import "../../styles/quest-bureau-school.css";

/*
 * The lessons of «Бюро Скуки»: the real papers, map, road and bench, fed with a practice department.
 * Nothing is saved, neither the camera nor the place is asked for. Every button carries data-do;
 * a step waits for one of them, the others are explained.
 */

const t = questBureau.ui;
const x = raidTexts.trip;
type GnomeId = keyof typeof W.gnomes;

type Scene = {
  view: "pond" | "map" | "district" | "way" | "trip" | "door" | "cabinet" | "offices" | "bench";
  /** The ban on the wall is down; in the cabinet — how many of them. */
  lifted: number;
  missed: string | null;
  opened: boolean;
  /** The second half of a district page: whom to send. */
  choosing: boolean;
  gnome: GnomeId | null;
  picks: number[];
  /** A problem has come; reading — what came of her answer. */
  problem: boolean;
  reading: boolean;
  started: boolean;
  walked: boolean;
  shots: number;
  error: string | null;
  today: boolean;
  /** Which ban of the cabinet hangs before her. */
  ban: number;
  sign: string | null;
  bone: boolean;
};

const plain: Scene = {
  view: "pond", lifted: 0, missed: null, opened: false, choosing: false, gnome: null, picks: [], problem: false, reading: false,
  started: false, walked: false, shots: 0, error: null, today: false, ban: 0, sign: null, bone: false,
};

/** Every lesson starts from its own place, so any of them can be taken alone. */
const scenes: Record<string, Partial<Scene>> = {
  map: { view: "map" },
  gnome: { view: "district" },
  raid: { view: "way", gnome: "pled" },
  trip: { view: "trip" },
  cabinet: { view: "door" },
  ned: { view: "offices" },
};

const looks: Record<GnomeId, Look> = {
  // his slippers, a stopwatch, an umbrella
  pled: { color: W.gnomes.pled.color, prop: <><path d="M9-1q-2-4 1-5h5l2-3q6 0 6 6 0 2-2 2z" fill="#b3202c" /><path d="M10-6h5l2-3q-6-1-7 3z" fill="#5c1219" /><circle cx="19" cy="-9.5" r="1.8" fill="#f7f6f1" /><path d="M8.500-1h15v1.500h-15z" fill="#2c2f34" /></> },
  intern: { color: W.gnomes.intern.color, prop: <><path d="M11.500-16h3v3h-3z" fill="#4b4f56" /><circle cx="13" cy="-7" r="6" fill="#fff" stroke="#4b4f56" strokeWidth="2" /><path d="M13-7l2.500-3.500" stroke="#b3202c" strokeWidth="1.600" strokeLinecap="round" /></> },
  grump: { color: W.gnomes.grump.color, prop: <><path d="M14-15V0q0 2.500-2.500 2" stroke="#3a3e46" strokeWidth="1.800" fill="none" /><path d="M5-13q9-13 18 0-2.200-2-4.500 0-2.200-2-4.500 0-2.200-2-4.500 0-2.300-2-4.500 0z" fill="#4b4f56" /></> },
};

const checked = (word: string) => W.checked.replace("{word}", word);
const pointsOf = (score: number): number => (score > 0 ? r.good : score < 0 ? r.wrong : 0);

/** The scale of the practice raid, by the rules of the real one. */
function scaleOf({ gnome, picks }: Scene) {
  const { hearts, match } = W.gnomes[gnome ?? "pled"];
  const parts = {
    base: r.base,
    hearts: hearts * r.heart,
    match: { fits: r.fits, bad: r.bad, plain: 0 }[match],
    home: 0,
    picks: picks.map((pick, i) => pointsOf(W.events[i].options[pick].score)),
  };
  return { parts, score: Math.min(100, Math.max(0, parts.base + parts.hearts + parts.match + parts.picks.reduce((sum, n) => sum + n, 0))) };
}

/* ---------- pictures ---------- */

/** Pan Ned close by: the same man as on the bench. */
function NedPortrait() {
  const id = useId();
  return (
    <svg className="bs-ned" viewBox="0 0 72 84">
      <defs>
        <clipPath id={id}><rect width="72" height="84" rx="8" /></clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <path d="M0 0h72v84H0z" fill="#b9bdc4" />
        <path d="M0 52V38h8v-9l5-8 5 8v9h9v-7h10v7h12V26l4-9 4 9v12h15v14z" fill="#a3a8b0" />
        <path d="M0 51h72v12H0z" fill="#8e98a5" />
        <path d="M6 55h13M50 57h16" stroke="#c4cbd3" strokeWidth="1.500" />
        <path d="M0 62h72v5H0z" fill="#7b5a41" /><path d="M0 70h72v5H0z" fill="#8d6a4d" />
        {/* the jacket, the shirt, the tie; one button is not like the others */}
        <path d="M5 84c0-15 8-22 21-25h20c13 3 21 10 21 25z" fill="#6f7480" />
        <path d="M5 84c0-9 3-15 8-19l3 19zM67 84c0-9-3-15-8-19l-3 19z" fill="#5f646f" />
        <path d="M27 58l9 22 9-22z" fill="#eceae4" />
        <path d="M35 63h3l1.500 4-1 13-2 4-2.500-4-.500-13z" fill="#5a3f4c" />
        <path d="M27 57l-6 5 6 8 2-3 5 14zM45 57l6 5-6 8-2-3-5 14z" fill="#80858f" />
        <circle cx="30" cy="80" r="2.200" fill="#e98a2b" />
        <path d="M30 50h12v9q-6 6-12 0z" fill="#d9b091" />
        {/* the head */}
        <ellipse cx="19.500" cy="37" rx="3" ry="5" fill="#e2b898" /><ellipse cx="52.500" cy="37" rx="3" ry="5" fill="#e2b898" />
        <path d="M20 33C20 18 28 13 36 13s16 5 16 20c0 13-7 23-16 23S20 46 20 33z" fill="#ecc9ab" />
        <path d="M46 16c5 4 6 10 6 17 0 13-7 23-16 23 9-5 13-18 10-40z" fill="#dfb795" opacity=".7" />
        <path d="M18 33C14 12 26 5 37 6c13 0 20 9 17 27-2-7-4-12-9-14-9 1-17 0-21 4-3 3-4 6-6 10z" fill="#eef0f2" />
        <path d="M24 17q8-7 18-5M21 25q3-6 8-7M50 21q-2-5-7-8" fill="none" stroke="#cdd2d8" strokeWidth="1.500" strokeLinecap="round" />
        <path d="M29 24.500q7-2 14 0M31 27.500q5-1.300 10 0" fill="none" stroke="#d3a685" strokeWidth="1" strokeLinecap="round" />
        <path d="M24 32q4.500-4 9-.500M39 31.500q4.500-3.500 9 .500" fill="none" stroke="#c7ccd2" strokeWidth="3" strokeLinecap="round" />
        <g className="bs-eyes">
          <path d="M25.500 37q3.500-2.600 7 0-3.500 2-7 0zM39.500 37q3.500-2.600 7 0-3.500 2-7 0z" fill="#fff" />
          <circle cx="29.200" cy="36.800" r="1.600" fill="#3f5a6b" /><circle cx="43.200" cy="36.800" r="1.600" fill="#3f5a6b" />
          <path d="M25 37q4-3.200 8 0M39 37q4-3.200 8 0" fill="none" stroke="#5a463b" strokeWidth="1.300" strokeLinecap="round" />
        </g>
        <path d="M26 41q3 1.600 6 0M40 41q3 1.600 6 0M23 38l-2.500-1.500M23.500 40.500l-2 .500M49 38l2.500-1.500M48.500 40.500l2 .500" fill="none" stroke="#c99a78" strokeWidth="1" strokeLinecap="round" />
        <path d="M36 35q-4.500 8 .500 8.500" fill="none" stroke="#c08e6c" strokeWidth="1.500" strokeLinecap="round" />
        <ellipse cx="25.500" cy="44" rx="3" ry="2" fill="#e2a587" opacity=".6" /><ellipse cx="46.500" cy="44" rx="3" ry="2" fill="#e2a587" opacity=".6" />
        <path d="M31 50q5 3.500 10 0" fill="none" stroke="#a86a55" strokeWidth="1.800" strokeLinecap="round" />
        <path d="M36 45q-5-2.500-10 3 5 2.500 10-.500 5 3 10 .500-5-5.500-10-3z" fill="#eef0f2" />
        <path d="M29 48q3-1 6-1.500M43 48q-3-1-6-1.500" fill="none" stroke="#cdd2d8" strokeWidth="1" />
      </g>
    </svg>
  );
}

/** After five: his paper on the empty bench, under a bone, so that the wind does not take it. */
const NedNote = () => (
  <svg className="bs-ned" viewBox="0 0 72 84">
    <rect width="72" height="84" rx="8" fill="#5d626b" />
    <path d="M0 22h72v9H0zM0 36h72v9H0z" fill="#6b4e39" /><path d="M0 52h72v24H0z" fill="#7b5a41" /><path d="M0 63h72" stroke="#684a35" strokeWidth="1.500" />
    <path d="M60 0L30 84H72V0z" fill="#ffd27a" opacity=".16" />
    <g transform="rotate(-6 36 44)">
      <path d="M13 17h46l1 48-7 7H13z" opacity=".25" transform="translate(2 3)" />
      <path d="M13 17h47v48l-7 7H13z" fill="#fff3d2" /><path d="M60 65h-7v7z" fill="#d8c08c" />
      <path d="M19 27q3-4 6 0t6 0 6-1 7 1M19 35q4-3 7 0t7 0 8-1 6 1 6-1M19 43q3-3 6 0t6 0 7 0M19 51q4-3 8 0t6-1 6 1" fill="none" stroke="#3f5a8a" strokeWidth="1.600" strokeLinecap="round" />
    </g>
    <g transform="rotate(14 48 62)">
      <rect x="33" y="55" width="30" height="15" rx="3" fill="#2c2f34" transform="translate(1 2)" opacity=".4" />
      <rect x="33" y="55" width="30" height="15" rx="3" fill="#fdfcf7" stroke="#2c2f34" />
      <path d="M48 57v11" stroke="#9a9ea6" />
      <g fill="#2c2f34"><circle cx="37" cy="59" r="1.400" /><circle cx="44" cy="66" r="1.400" /><circle cx="52" cy="59" r="1.400" /><circle cx="55.500" cy="62.500" r="1.400" /><circle cx="59" cy="66" r="1.400" /></g>
    </g>
  </svg>
);

const host = (): Host => (isNedHere() ? { name: T.ned, art: <NedPortrait /> } : { name: T.note, art: <NedNote /> });

const LastBench = () => <div className="bs-bench"><Bench here={isNedHere()} /></div>;

/** The head of the practice department: a coat rack. On the window sill stands his cactus. */
const Rack = ({ glad }: { glad: boolean }) => (
  <>
    <g transform="translate(168 106)">
      <path d="M-7-12h14L5 0H-5z" fill={glad ? "#a5492f" : "#5d626b"} /><path d="M-8-14H8v4H-8z" fill={glad ? "#c4603f" : "#6d727b"} />
      <path d="M-5-14v-14q0-6 5-6t5 6v14z" fill={glad ? "#4f8a5b" : "#6f7f74"} />
      <path d="M-5-20h-3q-3 0-3-3v-4M5-23h3q3 0 3-3v-3" fill="none" stroke={glad ? "#4f8a5b" : "#6f7f74"} strokeWidth="4" strokeLinecap="round" />
      <path d="M-2-29v3M2-25v3M-2-20v3M2-31v1" stroke="#dfe1e4" strokeWidth="1.200" />
      <circle cy="-35" r="3.600" fill="#e98a2b" /><circle cy="-35" r="1.400" fill="#ffd27a" />
    </g>
    <g transform={glad ? "translate(300 180)" : "translate(238 182)"}>
      <ellipse rx="30" ry="4" opacity=".25" />
      <path d="M0-4L-20 0M0-4L20 0M0-4V2" stroke="#4a3426" strokeWidth="5" strokeLinecap="round" />
      <path d="M0-2V-112" stroke="#5f4431" strokeWidth="6" strokeLinecap="round" />
      <path d="M0-100L-19-111M0-100L19-111" stroke="#5f4431" strokeWidth="4.500" strokeLinecap="round" />
      <circle cx="-19" cy="-111" r="3" fill="#7b5a41" /><circle cx="19" cy="-111" r="3" fill="#7b5a41" />
      {/* the coat on it */}
      <path d="M-7-95Q-20-92-22-80L-27-22Q0-14 27-22L22-80Q20-92 7-95L0-89z" fill="#565b64" />
      <path d="M-22-80q-7 22-6 42l9 1q0-22 4-36zM22-80q7 22 6 42l-9 1q0-22-4-36z" fill="#4a4f58" />
      <path d="M-7-95L0-72 7-95 0-89z" fill="#f7f6f1" /><path d="M0-72v54" stroke="#3f444c" strokeWidth="1.600" />
      <path d="M-7-95l-6 6 9 13 4 6zM7-95l6 6-9 13-4 6z" fill="#6d727b" />
      <path d="M5-60h0M5-48h0M5-36h0" stroke="#c9ccd1" strokeWidth="3.600" strokeLinecap="round" />
      <path d="M-19-66h13v6h-13z" fill="#17191d" />
      {glad ? <path d="M-10-94q10 7 20 0l2 7q-6 4-9 4l2 22h-8l-1-22q-5-1-8-4z" fill="#e98a2b" /> : null}
      {/* the bowler: he has taken it off at the end */}
      <g transform={glad ? "translate(24 -108) rotate(26)" : "translate(0 -110)"}>
        <path d="M-12 0C-13-20 13-20 12 0z" fill="#2c2f34" /><path d="M-12-4h24v4h-24z" fill="#6d7178" /><path d="M-18-2q3 3 18 3t18-3q-1 6-18 6T-18-2z" fill="#2c2f34" />
      </g>
    </g>
  </>
);

/** What she has «photographed»: a striped scarf on a lamp, a puddle like a cloud, a cat in a window. */
const photos = [
  <><path d="M0 0h90v80H0z" fill="#b9cbd6" /><path d="M0 62q45-8 90 0v18H0z" fill="#f1ede4" /><path d="M45 74V18" stroke="#4b4f56" strokeWidth="6" /><path d="M35 18h20l-4-12H39z" fill="#ffd27a" stroke="#4b4f56" strokeWidth="2.500" />
    <path d="M34 32h23v9H34zM48 38h9v26h-9z" fill="#fff3d9" /><path d="M36 32h4v9h-4zM44 32h4v9h-4zM52 32h4v6h-4zM48 43h9v4h-9zM48 51h9v4h-9zM48 59h9v4h-9z" fill="#b3202c" /></>,
  <><path d="M0 0h90v80H0z" fill="#a99f92" /><path d="M0 20h90M0 44h90M0 68h90M22 0v20M62 0v20M42 20v24M80 20v24M14 44v24M66 44v24" stroke="#93897d" strokeWidth="2" /><path d="M18 56q-10-1-9-10 1-8 10-8 1-13 14-14 9 0 13 7 6-4 13 0 5 3 5 8 12-1 13 8 0 9-11 9z" fill="#7fb0c8" stroke="#6b98ad" strokeWidth="2" /><path d="M24 34q3-5 9-5M54 36q4-2 7 1" stroke="#e8f5fa" strokeWidth="2.500" fill="none" strokeLinecap="round" /></>,
  <><path d="M0 0h90v80H0z" fill="#e0955a" /><path d="M20 10h50v52H20z" fill="#fff3d9" /><path d="M25 15h40v43H25z" fill="#5a4a63" /><path d="M33 58q-2-20 9-23l-3-13 8 6h5l8-6-2 14q9 4 7 22z" fill="#2c2f34" /><path d="M45 34h0M54 34h0" stroke="#ffd27a" strokeWidth="4.500" strokeLinecap="round" /><path d="M48 39h3l-1.500 2z" fill="#e79a7c" /><path d="M16 60h58v6H16z" fill="#fff3d9" /><path d="M65 15v43q-8-18-10-43z" fill="#b3202c" /></>,
];

const Photos = ({ n }: { n: number }) => (
  <div className="bs-photos" aria-hidden="true">
    {photos.map((art, i) => <span key={i} className={i < n ? "is-on" : undefined}>{i < n ? <svg viewBox="0 0 90 80">{art}</svg> : i + 1}</span>)}
  </div>
);

/* ---------- a lesson ---------- */

function Practice({ id, onDone }: { id: string; onDone: () => void }) {
  const lesson = bureauLessons.find((l) => l.id === id)!;
  const [at, setAt] = useState(0);
  const [scene, setScene] = useState<Scene>(() => ({ ...plain, ...scenes[id] }));
  const [said, setSaid] = useState<string | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const [slow, setSlow] = useState(false);
  const [ring, setRing] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const body = useRef<HTMLDivElement>(null);
  // at five he leaves, even in the middle of a lesson
  useTicker(10_000);

  const step = lesson.steps[at];
  const wanted: string[] = [step.do ?? []].flat();
  /** Any of the answers will do: none of them is lit. */
  const lit = wanted.length === 1 && (!step.blind || misses > 1) ? wanted[0] : null;
  const act = (key: string) => ({ "data-do": key, "data-lit": key === lit ? "" : undefined });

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
    const timer = window.setTimeout(() => setSlow(true), 20_000);
    return () => window.clearTimeout(timer);
  }, [step]);

  // every step is seen from its top, unless the thing to press lies lower
  useLayoutEffect(() => {
    body.current!.scrollTop = 0;
    body.current!.querySelector("[data-lit], .bs-look")?.scrollIntoView({ block: "nearest" });
  }, [at]);

  // a district on the map cannot have an outline of its own: a ring stands over it
  useLayoutEffect(() => {
    const box = body.current!;
    const measure = () => {
      const a = box.querySelector("svg [data-lit]")?.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      setRing(a ? { x: a.left - b.left + box.scrollLeft - 4, y: a.top - b.top + box.scrollTop - 4, w: a.width + 8, h: a.height + 8 } : null);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, [at, lit]);

  /** What each button does when its time has come. */
  const run = (key: string, drawing?: string) => {
    const [what, arg] = key.split(":");
    let word: string | null = null;
    switch (what) {
      case "hole":
        sfxRip();
        change({ lifted: scene.lifted + 1, missed: null });
        break;
      case "word":
        sfxOops();
        change({ missed: checked(arg) });
        break;
      case "gnome":
        change({ gnome: arg as GnomeId });
        break;
      case "send":
        sfxRustle();
        change({ view: "way", gnome: "pled" });
        break;
      case "pick":
        sfxSelect();
        change({ picks: [...scene.picks, Number(arg)], reading: true });
        break;
      case "read":
        change({ reading: false, problem: false });
        if (scene.picks.length === W.events.length) {
          const won = scaleOf(scene).score >= r.enough;
          (won ? sfxSuccess : sfxOops)();
          word = W.outcome[won ? "won" : "lost"];
        }
        break;
      case "start":
        change({ started: true });
        break;
      case "shoot":
        if (scene.shots === 1 && !scene.walked) {
          sfxOops();
          change({ error: x.near.replace("{n}", String(tripRules.apart)) });
        } else {
          (scene.shots === W.trip.prompts.length - 1 ? sfxSuccess : sfxRustle)();
          change({ shots: scene.shots + 1, error: null });
        }
        break;
      case "enter":
        change({ view: "cabinet" });
        break;
      case "sign":
        sfxSuccess();
        change({ sign: drawing ?? W.cabinet.sign });
        break;
      case "bench":
        change({ view: "bench" });
        break;
      case "bone":
        sfxSuccess();
        change({ bone: true });
        break;
    }
    next(word);
  };

  /** What «Дальше» changes. */
  const goOn = () => {
    sfxTick();
    if (step.go === "opened") change({ opened: true });
    if (step.go === "choose") change({ choosing: true });
    if (step.go === "hour") change({ problem: true });
    if (step.go === "walk") change({ walked: true, error: null });
    if (step.go === "day") change({ today: true });
    if (step.go === "second") change({ ban: 1 });
    next();
  };

  const press = (key: string) => {
    if (wanted.includes(key)) {
      sfxTick();
      return run(key);
    }
    const [what, arg] = key.split(":");
    const own = step.miss?.[key];
    let why = own ?? `${T.notHere} ${step.do ? step.point : `Нажми «${T.next}» наверху.`}`;
    if (what === "word" && wanted[0] === "hole") {
      why = misses ? step.point! : id === "cabinet" && scene.ban === 0 ? W.heldTwice : W.held;
      change({ missed: checked(arg) });
    }
    if (what === "area" && !own && step.do) why = W.far;
    // a gnome can be looked at before she decides
    if (what === "gnome" && wanted[0]?.startsWith("gnome")) change({ gnome: arg as GnomeId });
    setMisses((n) => n + 1);
    sfxOops();
    setAlert(why);
  };

  const click = (event: MouseEvent) => {
    const el = (event.target as Element).closest<HTMLElement>("[data-do]");
    if (el) press(el.dataset.do!);
  };

  const { view } = scene;
  const wordAct = (word: { bare: string; hole: boolean }) => act(word.hole ? "hole" : `word:${word.bare}`);
  const { score, parts } = scaleOf(scene);
  const finished = scene.picks.length === W.events.length && !scene.reading;
  const won = finished && score >= r.enough;
  const number = scene.reading ? scene.picks.length - 1 : scene.picks.length;
  const { decrees } = W.cabinet;
  const warm = (view === "pond" && scene.lifted > 0) || (view === "way" && won) || (view === "trip" && scene.shots === W.trip.prompts.length) || scene.sign !== null;
  const name = isNedHere() ? T.ned : questNed.note;

  return (
    <>
      <Guide host={host()} head={lesson.title} text={said ? [said, ...step.say] : step.say} alert={alert}>
        {!step.do ? (
          <button type="button" className="sc-next" onClick={goOn}>{T.next}</button>
        ) : misses > 1 || slow ? (
          <button type="button" className="sc-help" onClick={() => run(wanted[0])}>{T.help}</button>
        ) : null}
        <button type="button" className="sc-skip" onClick={onDone}>{T.skip}</button>
      </Guide>

      <div className="sc-phone bs-phone" onClick={click}>
        <div ref={body} className="tr-body">
          <div className={`bu-scene${warm ? " is-warm" : ""}`}>
            {view === "pond" ? (
              <>
                <div className="bu-picture"><RaidArt id="school-pond" free={warm} /></div>
                <BanPaper decree={W.pond} lifted={warm} missed={scene.missed} act={wordAct} />
              </>
            ) : null}

            {view === "map" ? (
              <DistrictsMap
                frame={W.frame}
                office={W.office}
                areas={W.areas.map((area) => ({
                  ...area,
                  status:
                    area.id === "pond" || (area.id === "tapkino" && scene.opened) ? "free"
                    : area.id === W.office ? "office"
                    : area.id === "tapkino" || (scene.opened && ["kiselnoe", "nudovo"].includes(area.id)) ? "open"
                    : "far",
                }))}
                act={(area) => act(`area:${area}`)}
              />
            ) : null}

            {view === "district" ? (
              <>
                {scene.choosing ? null : (
                  <div className="bu-picture">
                    <RaidArt id="school-tapkino" free={false} />
                    <span className="bu-tag">{W.district.name}</span>
                  </div>
                )}
                {scene.choosing ? null : <p className="bu-tells">{W.district.facts}</p>}
                <div className="bu-rule">
                  <NoSign />
                  <p><small>{raidTexts.rule}</small>{W.district.rule}</p>
                </div>
                {scene.choosing ? (
                  <div className="bu-gnomes">
                    {(Object.keys(W.gnomes) as GnomeId[]).sort((a, b) => W.gnomes[b].hearts - W.gnomes[a].hearts).map((gnome) => {
                      const { title, trait, hearts } = W.gnomes[gnome];
                      return <GnomeCard key={gnome} title={title} look={looks[gnome]} trait={trait.name} hearts={hearts} aria-pressed={scene.gnome === gnome} {...act(`gnome:${gnome}`)} />;
                    })}
                  </div>
                ) : null}
                {scene.gnome ? <Dock trait={W.gnomes[scene.gnome].trait} rule={W.district.rule} {...act("send")} /> : null}
              </>
            ) : null}

            {view === "way" ? (
              <div className="bu-raid">
                {finished ? (
                  <>
                    {won ? <div className="bu-picture"><RaidArt id="school-tapkino" free /></div> : null}
                    <h3>{won ? raidTexts.won : raidTexts.lost}</h3>
                    {won ? <p className="bu-win">{W.district.back}</p> : <p className="bu-tells">{raidTexts.lostNote}</p>}
                  </>
                ) : (
                  <>
                    <p className="bu-who">
                      <strong>{raidTexts.onWay.replace("{who}", W.gnomes.pled.title)}</strong>
                      <small>{raidTexts.why.fits}</small>
                    </p>
                    <RoadView look={looks.pled} solved={scene.picks.length} part={scene.reading ? scene.picks.length : scene.picks.length + (scene.problem ? 1 : 0.35)} />
                    {scene.reading ? (
                      <>
                        <Answer event={W.events[number]} option={W.events[number].options[scene.picks[number]]} points={parts.picks[number]} />
                        <button type="button" className="tr-button" {...act("read")}>{raidTexts.next}</button>
                      </>
                    ) : scene.problem ? (
                      <Problem event={W.events[number]} second={number > 0} order={[...W.orders[number]]} act={(pick) => act(`pick:${pick}`)} />
                    ) : (
                      <div className="bu-letter">
                        <h3>{(number ? raidTexts.secondIn : raidTexts.firstIn).replace("{time}", clockOf(Date.now() + r.hourMs))}</h3>
                        <p>{raidTexts.canClose.replace("{left}", formatLeft(r.hourMs))}</p>
                      </div>
                    )}
                  </>
                )}
                <ScaleBar score={score} parts={parts} />
              </div>
            ) : null}

            {view === "trip" ? (
              <>
                {warm ? <p className="bu-win">{W.trip.won}</p> : <h2>Зевалово</h2>}
                {scene.started ? (
                  <>
                    <Photos n={scene.shots} />
                    <Shots prompts={W.trip.prompts} done={scene.shots} />
                  </>
                ) : (
                  <>
                    <p className="bu-tells">{W.trip.how}</p>
                    <ol className="bu-shots">{x.steps.map((line) => <li key={line}>{line}</li>)}</ol>
                  </>
                )}
                {scene.error ? <p className="bu-error">{scene.error}</p> : null}
                {warm ? null : scene.started ? (
                  <button type="button" className="tr-button" {...act("shoot")}>{x.button}</button>
                ) : (
                  <button type="button" className="tr-button" {...act("start")}>{x.start}</button>
                )}
              </>
            ) : null}

            {view === "door" ? (
              <>
                <div className="bu-picture">
                  <OfficeScene lit={departments[0].need ?? 6} total={10} mood="grey" />
                  <span className="bu-tag">{W.cabinet.title}</span>
                </div>
                <p className="bu-plate">{t.head} <Hidden /></p>
                <p className="bu-tells">{scene.today ? t.ready : t.wait.replace("{hours}", W.cabinet.hours)}</p>
                {scene.today ? <button type="button" className="tr-button" {...act("enter")}>{t.enter}</button> : null}
              </>
            ) : null}

            {view === "cabinet" ? (
              <>
                <div className="bu-picture">
                  <CabinetScene lifted={scene.lifted} total={decrees.length} signed={scene.sign !== null} head={<Rack glad={scene.sign !== null} />} />
                </div>
                {scene.lifted === decrees.length ? null : (
                  <>
                    <h3>{t.banOf.replace("{n}", String(scene.ban + 1)).replace("{all}", String(decrees.length))}</h3>
                    <BanPaper decree={decrees[scene.ban]} lifted={scene.lifted > scene.ban} missed={scene.missed} act={wordAct} />
                  </>
                )}
                {scene.lifted === decrees.length ? (
                  <>
                    {scene.sign === null ? <p className="bu-tells">{decrees[1].won}</p> : W.cabinet.after.map(({ who, text }) => (
                      <p key={text} className={who ? "bu-says" : "bu-tells"}>{who ? <b><Hidden /></b> : null}{text}</p>
                    ))}
                    <div data-lit={lit === "sign" ? "" : undefined} className={scene.sign === null ? "bs-look" : undefined}>
                      <BureauPaper paper={[...W.cabinet.paper]} signed={scene.sign !== null} sign={scene.sign ?? undefined} onSign={(drawing) => run("sign", drawing)} />
                    </div>
                  </>
                ) : null}
              </>
            ) : null}

            {view === "offices" ? (
              <>
                <h2>{questBureau.title}</h2>
                <div className="bu-picture">
                  <OfficeScene lit={10} total={10} mood="grey" />
                  <span className="bu-tag">{W.cabinet.title}</span>
                </div>
                <p className="bu-tells">{t.gone}</p>
                <button type="button" className="tr-button is-quiet" {...act("bench")}>{questNed.title}. {questNed.place}</button>
              </>
            ) : null}

            {view === "bench" ? (
              <>
                <Bench here={isNedHere()} />
                {wanted[0] === "bone:0" || scene.bone ? (
                  <>
                    <div className="bu-bones is-line">
                      <Bone a={W.bones.line[0]} b={W.bones.line[1]} />
                      {scene.bone ? <Bone a={W.bones.hand[0][0]} b={W.bones.hand[0][1]} /> : null}
                    </div>
                    <div className="bu-bones">
                      {/* turned over in her hand: which side fits, she has to see */}
                      {W.bones.hand.map(([a, b], i) => (scene.bone && !i ? null : <button key={i} type="button" {...act(`bone:${i}`)}><Bone a={b} b={a} /></button>)).reverse()}
                    </div>
                  </>
                ) : (
                  <p className="bu-says"><b>{name}</b>{questNed.advice.rest}</p>
                )}
              </>
            ) : null}
          </div>
          {ring ? <i className="sc-ring" aria-hidden="true" style={{ left: ring.x, top: ring.y, width: ring.w, height: ring.h }} /> : null}
        </div>
      </div>
    </>
  );
}

export const bureauCourse: Course = {
  lessons: bureauLessons,
  quiz: bureauQuiz,
  memo: bureauMemo,
  texts: T,
  color: "#5b6069",
  progress: bureauSchool,
  Practice,
  mascot: <LastBench />,
  host,
  look: "is-tram is-bureau is-bureau-school",
};
