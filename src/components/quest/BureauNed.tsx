import { useCallback, useEffect, useRef, useState } from "react";
import { departments } from "../../config/questBureau";
import { nedGames, nedTable, questNed as t } from "../../config/questNed";
import { nedTales } from "../../config/questNedTales";
import { raidDistricts } from "../../config/questRaids";
import { dossiers, dossierTexts as d } from "../../config/questDossier";
import { hrefFor } from "../../hooks/useRoute";
import { useTicker } from "../../hooks/useTicker";
import { canSit, knownPages, rewardBone, satToday, sit, type Gift } from "../../lib/bureauBones";
import { activeRaids, cannotGo, dayNow, hasProblem, raidGnomes, raidsLeft, tripsLeft } from "../../lib/bureauRaids";
import { currentDepartment, departmentStage, districtStatus, isBeforeNed, isMarketFree, isNedHere, nedWaits, questionWaits } from "../../lib/questBureau";
import { isQuestMusicOn } from "../../lib/questMusic";
import { sfxClock, sfxOops, sfxRustle, sfxSelect, sfxSuccess, startRiver, whenSoundReady } from "../../lib/sfx";
import { readBureau, writeBureau, type BureauState } from "../../storage/questBureau";
import { Bone } from "./Bone";
import { Dossier, Pocket } from "./BureauDossier";
import { districtName } from "./BureauRaid";
import { Bench, type NedMood } from "./NedFigure";
import { NedTable } from "./NedTable";

/** The author's menu asks to see him leave. */
export const NED_LEAVES = "kotik.quest.nedLeaves";
const LEAVING_MS = 7000;

/** What to do next, and where: the first thing that matters now. */
function advice(state: BureauState): { text: string; to?: string } {
  const a = t.advice;
  if (!isMarketFree(state)) return { text: a.market };
  const raids = activeRaids(state);
  const problem = raids.find(hasProblem);
  if (problem) return { text: a.problem.replace("{name}", districtName(problem.district)), to: problem.district };
  const department = currentDepartment(state);
  if (!department) return { text: a.done };
  const stage = departmentStage(department, state);
  if (department.empty) return { text: stage === "boss" ? a.empty : department.empty.wait.replace("{hours}", department.hours), to: department.id };
  if (stage === "boss") return { text: a.boss, to: department.id };
  if (stage === "wait") return { text: a.wait.replace("{hours}", department.hours), to: department.id };
  const grey = department.districts ?? [];
  if (raidsLeft(state)) {
    // where somebody she can send now fits well goes first
    const ready = raidGnomes().filter(({ id, found }) => found && !cannotGo(id, state));
    const open = grey.filter((id) => districtStatus(id) === "open");
    const best = open.find((id) => ready.some((gnome) => raidDistricts[id].fits.includes(gnome.id))) ?? open[0];
    if (best && ready.length) return { text: a.district.replace("{name}", districtName(best)).replace("{hint}", raidDistricts[best].hint), to: best };
    if (!ready.length && !raids.length) {
      // nobody found yet, or everybody is resting, offended or at work
      const busy = tripsLeft(state) ? a.busy : a.busySpent;
      return { text: raidGnomes().some(({ found }) => found) ? busy : a.noGnomes, to: department.id };
    }
  }
  if (raids.length) return { text: a.away, to: raids[0].district };
  return { text: !raidsLeft(state) && tripsLeft(state) ? a.spent : a.rest, to: department.id };
}

/** «Пан Нед» on his bench: advice, a visit a day, the game that waits and his puzzles. */
export function BureauNed() {
  const [state, setState] = useState(readBureau);
  useTicker(2000);
  const here = isNedHere();
  const waits = nedWaits(state);
  const [view, setView] = useState<"bench" | "table" | "puzzle" | "after">("bench");
  const [after, setAfter] = useState<string[]>([]);
  const [gift, setGift] = useState<Gift | null>(null);
  const [mood, setMood] = useState<NedMood>("calm");
  const [leaving, setLeaving] = useState(false);
  const wasHere = useRef(here);
  const { text, to } = advice(state);
  const department = currentDepartment(state);

  // five strikes while she is here: he gets up in front of her
  useEffect(() => {
    const asked = sessionStorage.getItem(NED_LEAVES);
    if (!asked && !(wasHere.current && !here)) {
      wasHere.current = here;
      return;
    }
    sessionStorage.removeItem(NED_LEAVES);
    wasHere.current = here;
    setView("bench");
    setLeaving(true);
    sfxClock(5);
  }, [here]);
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setLeaving(false), LEAVING_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  // the river; the music button silences it too
  useEffect(() => {
    let stop: () => void = () => {};
    const cancel = whenSoundReady(() => {
      if (isQuestMusicOn()) stop = startRiver();
    });
    return () => {
      cancel();
      stop();
    };
  }, []);

  const refresh = () => setState(readBureau());
  const back = useCallback(() => {
    setView("bench");
    setMood("calm");
    setState(readBureau());
  }, []);
  const takeSeat = () => {
    const given = sit();
    if (!given) return;
    (given.bone ? sfxSuccess : sfxRustle)();
    setGift(given);
    setMood("glad");
    refresh();
  };

  const present = here && !leaving;
  const game = state.table.aside >= 0 && !state.table.over;
  const main = !gift && canSit(state);
  const question = questionWaits(state);
  const pages = department ? knownPages(department, state) : [];
  const freshPage = gift?.page && department ? (state.pages[department.id] ?? 0) - 1 : undefined;
  const heard = Math.min(state.tales, nedTales.length);

  return (
    <div className="bu-scene">
      <div className="bu-stage">
        <Bench here={present} leaving={leaving} mood={mood} board={game} />
      </div>
      {leaving ? (
        <p className="bu-says" role="status">
          <b>{t.title}</b>
          {t.leaving}
        </p>
      ) : view === "after" ? (
        <>
          <p className="bu-says">
            <b>{here ? t.title : t.noteBack}</b>
            {after.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </p>
          <button type="button" className="tr-button" onClick={back}>
            {t.game.next}
          </button>
        </>
      ) : view === "table" && here ? (
        <NedTable stake={question} onMood={setMood} onBack={back} />
      ) : view === "puzzle" && waits ? (
        <Domino
          key={waits.id}
          game={nedGames[waits.id]}
          onWin={() => {
            writeBureau({ ned: [...readBureau().ned, waits.id] });
            const bone = rewardBone();
            refresh();
            const { after: lines, afterNote } = nedGames[waits.id];
            setAfter([...(here ? lines : [afterNote, ...lines.slice(1)]), ...(bone ? [here ? d.reward : d.rewardNote] : [])]);
            setView("after");
            setMood("glad");
            sfxSuccess();
          }}
        />
      ) : (
        <>
          {here ? null : <p className="bu-tells">{isBeforeNed() ? t.early : t.gone}</p>}
          <p className="bu-says">
            <b>{here ? t.title : t.note}</b>
            {here ? <span>{t.greetings[dayNow() % t.greetings.length]}</span> : null}
            <span>{waits ? (here ? t.advice.game : t.advice.gameNote) : question ? (here ? t.question.invite : t.question.note) : text}</span>
          </p>
          {gift ? (
            <div className="bu-says" role="status">
              <b>{t.title}</b>
              <span>{gift.bone ? d.got : d.full}</span>
              <span>{gift.tale}</span>
              {gift.page ? (
                <span>
                  {d.page} <em>«{dossiers[department!.id].pages[freshPage!]}»</em>
                </span>
              ) : null}
            </div>
          ) : canSit(state) ? (
            <div className="bu-gift">
              <button type="button" className="tr-button" onClick={takeSeat}>
                {d.sit}
              </button>
              <p className="tr-note">{d.sitNote}</p>
            </div>
          ) : here && satToday(state) ? (
            <p className="tr-note">{d.sat}</p>
          ) : null}
          {here ? (
            <button type="button" className={`tr-button${main && !question ? " is-quiet" : ""}`} onClick={() => setView("table")}>
              {question ? t.question.open : game && state.table.line.length ? nedTable.again : nedTable.open}
            </button>
          ) : null}
          {waits && nedGames[waits.id] ? (
            <button type="button" className="tr-button is-quiet" onClick={() => setView("puzzle")}>
              {t.game.title}
            </button>
          ) : to ? (
            <a className="tr-button is-quiet" href={hrefFor({ name: "questBureau", id: to })}>
              {departments.some(({ id }) => id === to) ? t.toDepartment : t.toDistrict}
            </a>
          ) : null}
          <Pocket n={state.bones} fresh={gift?.bone} />
          {department ? <Dossier key={`${department.id}${freshPage ?? ""}`} department={department} known={pages} fresh={freshPage} /> : null}
          {t.question.asks[state.asked] ? (
            <details className="bu-tales">
              <summary>{t.question.kept}</summary>
              <ul>
                <li>«{t.question.asks[state.asked].ask}»</li>
                <li>{t.question.asks[state.asked].answer}</li>
              </ul>
            </details>
          ) : null}
          {heard ? (
            <details className="bu-tales">
              <summary>
                {d.tales}: {heard}
              </summary>
              <ul>
                {nedTales.slice(0, heard).reverse().map((tale) => (
                  <li key={tale}>{tale}</li>
                ))}
              </ul>
            </details>
          ) : null}
        </>
      )}
      <a className="tr-button is-quiet" href={hrefFor({ name: "questMap" })}>
        {t.game.leave}
      </a>
    </div>
  );
}

function Domino({ game, onWin }: { game: (typeof nedGames)[string]; onWin: () => void }) {
  /** Indexes of the bones on the table, in order. */
  const [line, setLine] = useState<number[]>([]);
  const [missed, setMissed] = useState(false);
  const chain: [number, number][] = [game.start];
  for (const i of line) {
    const end = chain[chain.length - 1][1];
    const [a, b] = game.tiles[i];
    chain.push(a === end ? [a, b] : [b, a]);
  }
  const end = chain[chain.length - 1][1];
  const hand = game.tiles.map((bone, i) => ({ bone, i })).filter(({ i }) => !line.includes(i));
  const stuck = hand.length > 0 && !hand.some(({ bone }) => bone.includes(end));

  return (
    <>
      <h2>{t.game.title}</h2>
      <p className="tr-note">{t.game.note}</p>
      <div className="bu-bones is-line">
        {chain.map(([a, b], i) => (
          <Bone key={i} a={a} b={b} />
        ))}
      </div>
      <p className="bu-tells" role="status">
        {stuck ? t.game.stuck : missed ? t.game.wrong.replace("{n}", String(end)) : null}
      </p>
      <div className="bu-bones">
        {hand.map(({ bone, i }) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              if (!bone.includes(end)) {
                sfxOops();
                setMissed(true);
                return;
              }
              sfxSelect();
              setMissed(false);
              setLine([...line, i]);
              if (hand.length === 1) onWin();
            }}
          >
            <Bone a={bone[0]} b={bone[1]} />
          </button>
        ))}
      </div>
      <button type="button" className="tr-button is-quiet" disabled={!line.length} onClick={() => setLine(line.slice(0, -1))}>
        {t.game.undo}
      </button>
    </>
  );
}
