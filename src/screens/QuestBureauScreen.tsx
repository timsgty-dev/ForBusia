import { useEffect, useRef, useState } from "react";
import { Ban } from "../components/quest/BureauBan";
import { bureauCourse } from "../components/quest/BureauLessons";
import { BureauMap } from "../components/quest/BureauMap";
import { BureauNed } from "../components/quest/BureauNed";
import { BureauRaid, districtLine, districtName } from "../components/quest/BureauRaid";
import { RaidArt } from "../components/quest/BureauRaidArt";
import { CabinetScene, MarketScene, OfficeScene } from "../components/quest/BureauScenes";
import { BureauPaper, Hidden } from "../components/quest/BureauSign";
import { Sheet } from "../components/quest/chat/ChatSheets";
import { Memo, School, SchoolStrip, type HelpState } from "../components/quest/school/School";
import { bureauSchoolTexts } from "../config/questBureauSchool";
import { bureauSchool } from "../lib/bureauWelcome";
import { MusicToggle } from "../components/quest/MusicToggle";
import { QuestBottomBar } from "../components/quest/QuestBottomBar";
import { departments, hiddenName, questBureau, type Decree, type Department, type Line } from "../config/questBureau";
import { questNed } from "../config/questNed";
import { raidDistricts } from "../config/questRaids";
import { cityNeighbours } from "../data/cityNeighbours";
import { hrefFor, navigate } from "../hooks/useRoute";
import { useTicker } from "../hooks/useTicker";
import { raidsLeft, tripsLeft } from "../lib/bureauRaids";
import { departmentStage, departmentStatus, freeDistricts, freeOf, holderOf, isBureauOpen, isMarketFree, liftedDecrees, nedWaits, signOff, startBureau, type DepartmentStage } from "../lib/questBureau";
import { formatLeft } from "../lib/questStatus";
import { sfxRustle, sfxSuccess } from "../lib/sfx";
import { readBureau, writeBureau, type BureauState } from "../storage/questBureau";
import "../styles/quest-market.css";
import "../styles/quest-tram.css";
import "../styles/quest-bureau.css";

const t = questBureau.ui;

function Lines({ lines }: { lines: readonly Line[] }) {
  return lines.map(({ who, text }) => (
    <p key={text} className={who ? "bu-says" : "bu-tells"}>
      {who ? <b>{who === hiddenName ? <Hidden /> : who}</b> : null}
      {text}
    </p>
  ));
}

/** «Бюро Скуки»: the paper on the Market, then the five offices. `id` — an office, a grey district or pan Ned. */
export function QuestBureauScreen({ id }: { id?: string }) {
  const [open] = useState(() => {
    startBureau();
    return isBureauOpen();
  });
  const [state, setState] = useState(readBureau);
  /** The Market was closed when she came: the scene stays until its last button. */
  const [onMarket, setOnMarket] = useState(() => !isMarketFree(state));
  const [error, setError] = useState(false);
  const [help, setHelp] = useState<HelpState>(null);

  useEffect(() => {
    if (!open) navigate({ name: "questTasks" });
  }, [open]);
  if (!open) return null;

  const lift = (decree: Decree) => {
    const saved = writeBureau({ lifted: [...state.lifted, decree.id] });
    setError(!saved);
    if (saved) setState(readBureau());
    return saved;
  };
  const sign = (department: Department, drawing: string) => {
    const saved = signOff(department, drawing);
    setError(!saved);
    if (!saved) return;
    sfxSuccess();
    setState(readBureau());
  };
  const isLifted = (decree: Decree) => state.lifted.includes(decree.id);
  const isNed = id === "ned";
  const department = onMarket ? undefined : departments.find((d) => d.id === id);
  // the same address leads to an office or to a grey district
  const district = !onMarket && id && id in cityNeighbours ? id : undefined;
  const back = isNed ? undefined : department || (district && !holderOf(district)) ? { id: undefined } : district ? { id: holderOf(district)?.id } : undefined;

  return (
    <section className="quest-page is-tram is-bureau" aria-labelledby="bureau-title">
      <header className="tg-header">
        <a className="tg-icon-btn" href={hrefFor(back ? { name: "questBureau", id: back.id } : { name: "questMap" })} aria-label={back ? t.back : t.toMap}>
          ←
        </a>
        <h1 id="bureau-title" className="tg-header-title">
          {isNed ? questNed.title : onMarket ? questBureau.firstTitle : (district ? districtName(district) : (department?.title ?? questBureau.title))}
        </h1>
        <button type="button" className="tg-icon-btn" aria-label={bureauSchoolTexts.memoTitle} onClick={() => setHelp({ memo: true })}>
          ?
        </button>
        <MusicToggle />
      </header>

      {isNed || district ? null : (
        <div className="qc bu-strip">
          <SchoolStrip course={bureauCourse} key={String(help)} onStart={() => setHelp({ lesson: bureauSchool.next() ?? "ban" })} />
        </div>
      )}

      <div className="tr-body">
        {error ? <p role="alert">{questBureau.storageError}</p> : null}
        {isNed ? (
          <BureauNed />
        ) : onMarket ? (
          <div className={`bu-scene${isLifted(questBureau.start.decree) ? " is-warm" : ""}`}>
            <div className="bu-picture">
              <MarketScene free={isLifted(questBureau.start.decree)} />
            </div>
            <Scene {...questBureau.start} lifted={isLifted(questBureau.start.decree)} onLift={() => lift(questBureau.start.decree)} />
            {isLifted(questBureau.start.decree) ? (
              <button
                type="button"
                className="tr-button"
                onClick={() => {
                  sfxRustle();
                  setOnMarket(false);
                }}
              >
                {t.toOffices}
              </button>
            ) : null}
          </div>
        ) : district ? (
          <BureauRaid key={district} district={district} onSaved={(done) => setError(!done)} />
        ) : department ? (
          <Office key={department.id} department={department} state={state} onLift={lift} onSign={(drawing) => sign(department, drawing)} onChange={() => setState(readBureau())} />
        ) : (
          <>
            <div className="bu-scene">
              <h2>{t.offices}</h2>
              <p className="bu-tells">{t.officesNote}</p>
              <ul className="bu-doors">
                {departments.map((d) => (
                  <li key={d.id}>
                    <a className={`is-${departmentStage(d, state)}`} href={hrefFor({ name: "questBureau", id: d.id })}>
                      <OfficeScene lit={freeOf(d)} total={d.districts?.length ?? 10} mood={d.mood} />
                      <strong>{d.title}</strong>
                      <small>{departmentStatus(d, state)}</small>
                    </a>
                  </li>
                ))}
              </ul>
              <a className="tr-button is-quiet" href={hrefFor({ name: "questBureau", id: "ned" })}>
                {questNed.title}. {questNed.place}
              </a>
              <Lines lines={questBureau.start.after.slice(-1)} />
            </div>
            <Souvenirs />
            <div className="bu-scene">
              <h2>{t.album}</h2>
              <ul className="bu-album">
                {liftedDecrees(state).map(({ id: key, text, trophy }) => (
                  <li key={key}>
                    <s>{text}</s>
                    {trophy}
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
      <QuestBottomBar active="questTasks" />
      {help?.lesson ? <School course={bureauCourse} start={help.lesson} single={help.single} onClose={() => setHelp(null)} /> : null}
      {help?.memo ? (
        <div className="qc bu-help">
          <Sheet title={bureauSchoolTexts.memoTitle} onClose={() => setHelp(null)}>
            <Memo course={bureauCourse} onChange={setHelp} />
          </Sheet>
        </div>
      ) : null}
    </section>
  );
}

/** Every district she has given back leaves a picture here. */
function Souvenirs() {
  const free = freeDistricts() ?? [];
  const ids = departments.flatMap(({ boss, districts = [] }) => (boss ? districts : []));
  return (
    <div className="bu-scene">
      <h2>{t.souvenirs}</h2>
      {ids.some((id) => free.includes(id)) ? null : <p className="tr-note">{t.souvenirsNote}</p>}
      <ul className="bu-souvenirs">
        {ids.map((id) => {
          const back = free.includes(id);
          return (
            <li key={id} className={back ? undefined : "is-grey"}>
              <RaidArt id={id} free={back} />
              <strong>{districtName(id)}</strong>
              <small>{back ? raidDistricts[id].back : t.notYet}</small>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

type SceneProps = { before: readonly Line[]; decree: Decree; after: readonly Line[]; lifted: boolean; onLift: () => boolean };

function Scene({ before, decree, after, lifted, onLift }: SceneProps) {
  return (
    <>
      <Lines lines={before} />
      {lifted ? null : <p className="tr-note">{t.howTo}</p>}
      <Ban decree={decree} lifted={lifted} onLift={onLift} />
      {lifted ? <Lines lines={after} /> : null}
    </>
  );
}

type OfficeProps = {
  department: Department;
  state: BureauState;
  onLift: (decree: Decree) => boolean;
  onSign: (sign: string) => void;
  onChange: () => void;
};

const bansOf = ({ decrees, boss }: Department) => (boss ? [...decrees, boss.decree] : decrees);

/** The whole way to the end of a department, and where she is on it. */
function Steps({ department, state, stage }: { department: Department; state: BureauState; stage: DepartmentStage }) {
  const { need = 0, hours } = department;
  const bans = bansOf(department);
  const free = freeOf(department);
  const down = bans.every(({ id }) => state.lifted.includes(id));
  const now = stage === "gone" ? 4 : down ? 3 : bans.some(({ id }) => state.lifted.includes(id)) ? 2 : stage === "boss" || stage === "wait" ? 1 : 0;
  const fill = (text: string) =>
    text.replace("{need}", String(need)).replace("{free}", String(Math.min(free, need))).replace("{hours}", hours).replace("{n}", String(bans.length));
  return (
    <ol className="bu-steps" aria-label={t.stepsTitle}>
      {Object.values(t.steps).map(([title, note], n) => (
        <li key={title} className={n < now ? "is-done" : n === now ? "is-now" : undefined} aria-current={n === now ? "step" : undefined}>
          <strong>{fill(title)}</strong>
          <small>{fill(note)}</small>
          {n === 0 && now === 0 ? (
            <span className="bu-pips" aria-hidden="true">
              {Array.from({ length: need }, (_, k) => (
                <i key={k} className={k < free ? "is-on" : undefined} />
              ))}
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function Office({ department, state, onLift, onSign, onChange }: OfficeProps) {
  useTicker(10_000);
  const { where, districts = [], boss, mood } = department;
  const stage: DepartmentStage = departmentStage(department, state);
  const [inside, setInside] = useState(false);
  // once she is in, midnight does not throw her out
  if (boss && inside && ["boss", "wait", "gone"].includes(stage))
    return <Cabinet department={department} boss={boss} state={state} signed={stage === "gone"} onLift={onLift} onSign={onSign} onChange={onChange} />;

  const free = freeOf(department);
  const lines = districts.map((id) => ({ id, ...districtLine(id, state) }));
  const urgent = lines.filter(({ status }) => ["problem", "lost", "raid"].includes(status)).sort((a, b) => Number(b.status === "problem") - Number(a.status === "problem"));
  const open = lines.filter(({ status }) => status === "open");
  const list = (title: string | null, items: typeof lines) =>
    items.length ? (
      <section className="bu-group">
        {title ? <h3>{title}</h3> : null}
        <ul className="bu-districts">
          {items.map(({ id, status, text }) => (
            <li key={id}>
              <a className={`is-${status}`} href={hrefFor({ name: "questBureau", id })}>
                <strong>{districtName(id)}</strong>
                {title ? null : <small>{text}</small>}
              </a>
            </li>
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <div className={`bu-scene${stage === "gone" ? " is-warm" : ""}`}>
      <div className="bu-picture">
        <OfficeScene lit={free} total={districts.length || 10} mood={mood} />
        <span className="bu-tag">{where}</span>
      </div>
      {boss && stage !== "locked" ? (
        <>
          <p className="bu-plate">
            {t.head} <Hidden />
          </p>
          <Steps department={department} state={state} stage={stage} />
          {stage === "boss" || stage === "gone" ? (
            <button type="button" className={`tr-button${stage === "gone" ? " is-quiet" : ""}`} onClick={() => setInside(true)}>
              {stage === "gone" ? t.reread : t.enter}
            </button>
          ) : null}
          {list(null, urgent)}
          <BureauMap department={department} state={state} />
          {stage === "gone" ? null : (
            <>
              <p className="bu-today">
                <span>{t.today}</span>
                <b>{raidsLeft(state)}</b> {t.todayRaids}
                <b>{tripsLeft(state)}</b> {t.todayTrips}
              </p>
              <p className="tr-note">{open.length ? t.districtsNote.replace("{names}", open.map(({ id }) => districtName(id)).join(", ")) : urgent.some(({ status }) => status !== "lost") ? t.noRoad : null}</p>
              {list(t.groups.open, open)}
              {list(t.groups.far, lines.filter(({ status }) => status === "far"))}
            </>
          )}
        </>
      ) : (
        <p className="bu-tells">{departmentStatus(department, state)}</p>
      )}
      <nav className="bu-links">
        <a href={hrefFor({ name: "questBureau" })}>{t.back}</a>
        <a href={hrefFor({ name: "questMap" })}>{t.toMap}</a>
      </nav>
    </div>
  );
}

type CabinetProps = Omit<OfficeProps, "department"> & { department: Department; boss: NonNullable<Department["boss"]>; signed: boolean };

/** The bans one after another, the last one is the head's own; then both sign the paper. */
function Cabinet({ department, boss, state, signed, onLift, onSign, onChange }: CabinetProps) {
  useTicker(1000);
  const bans = bansOf(department);
  const isLifted = ({ id }: Decree) => state.lifted.includes(id);
  const found = signed ? -1 : bans.findIndex((ban) => !isLifted(ban));
  const current = found < 0 ? bans.length : found;
  const pause = state.pauseTill - Date.now();
  // the door, a lifted ban, the signature: each new scene is seen from its picture
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    top.current?.scrollIntoView({ block: "end" });
  }, [current, signed]);

  const miss = () => {
    const strikes = readBureau().strikes + 1;
    writeBureau(strikes < t.wrong.length ? { strikes } : { strikes: 0, pauseTill: Date.now() + t.pauseMinutes * 60_000 });
    onChange();
  };

  return (
    <div className={`bu-scene${signed ? " is-warm" : ""}`}>
      <div className="bu-picture" ref={top}>
        <CabinetScene lifted={current} total={bans.length} signed={signed} />
      </div>
      <p className="bu-plate">
        {t.head} <Hidden />
      </p>
      {current === 0 ? <Lines lines={boss.before} /> : null}
      {/* the one she has just brought down; the others hang torn in the picture */}
      {current > 0 && !signed ? <Ban key={bans[current - 1].id} decree={bans[current - 1]} lifted onLift={() => true} /> : null}
      {current < bans.length ? (
        pause > 0 ? (
          <p className="bu-says" role="status">
            {t.pause.replace("{left}", formatLeft(pause))}
          </p>
        ) : (
          <>
            {current === bans.length - 1 ? <Lines lines={boss.beforeLast} /> : null}
            <h3>{t.banOf.replace("{n}", String(current + 1)).replace("{all}", String(bans.length))}</h3>
            <p className="tr-note">{t.howToCabinet.replace("{n}", String(t.pauseMinutes))}</p>
            <Ban
              key={bans[current].id}
              decree={bans[current]}
              lifted={false}
              onLift={() => {
                writeBureau({ strikes: 0 });
                return onLift(bans[current]);
              }}
              onMiss={miss}
            />
          </>
        )
      ) : (
        <>
          {signed ? null : <Lines lines={boss.beforeSign} />}
          <BureauPaper paper={boss.paper} signed={signed} sign={state.signs[department.id]} onSign={onSign} />
          {signed ? (
            <>
              <Lines lines={boss.after} />
              {nedWaits(state) ? (
                <>
                  <p className="bu-tells">{questBureau.task.ned}</p>
                  <a className="tr-button" href={hrefFor({ name: "questBureau", id: "ned" })}>
                    {questBureau.task.nedGo}
                  </a>
                </>
              ) : null}
              <a className="tr-button is-quiet" href={hrefFor({ name: "questMap" })}>
                {t.toMap}
              </a>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
