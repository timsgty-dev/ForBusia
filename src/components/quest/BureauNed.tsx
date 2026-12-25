import { useState } from "react";
import { departments } from "../../config/questBureau";
import { nedGames, questNed as t } from "../../config/questNed";
import { raidDistricts } from "../../config/questRaids";
import { hrefFor } from "../../hooks/useRoute";
import { useTicker } from "../../hooks/useTicker";
import { activeRaids, cannotGo, hasProblem, raidGnomes, raidsLeft, tripsLeft } from "../../lib/bureauRaids";
import { currentDepartment, departmentStage, districtStatus, isMarketFree, isNedHere, nedWaits } from "../../lib/questBureau";
import { sfxOops, sfxSelect, sfxSuccess } from "../../lib/sfx";
import { readBureau, writeBureau, type BureauState } from "../../storage/questBureau";
import { districtName } from "./BureauRaid";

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
  if (stage === "boss") return { text: a.boss, to: department.id };
  if (stage === "wait") return { text: a.wait.replace("{hours}", department.hours), to: department.id };
  const grey = department.districts ?? [];
  if (raidsLeft(state)) {
    // where somebody she can send now fits well goes first
    const ready = raidGnomes().filter(({ id, found }) => found && !cannotGo(id, state));
    const open = grey.filter((id) => districtStatus(id) === "open");
    const best = open.find((id) => ready.some((gnome) => raidDistricts[id].fits.includes(gnome.id))) ?? open[0];
    if (best && ready.length) return { text: a.district.replace("{name}", districtName(best)).replace("{hint}", raidDistricts[best].hint), to: best };
    if (!ready.length && !raids.length) return { text: a.noGnomes, to: department.id };
  }
  if (raids.length) return { text: a.away, to: raids[0].district };
  return { text: tripsLeft(state) ? a.spent : a.rest, to: department.id };
}

/** «Пан Нед» on his bench: advice at any time, and a game after every beaten department. */
export function BureauNed() {
  const [state, setState] = useState(readBureau);
  useTicker(30_000);
  const here = isNedHere();
  const waits = nedWaits(state);
  const [playing, setPlaying] = useState<string | null>(null);
  const [after, setAfter] = useState<string[] | null>(null);
  const { text, to } = advice(state);

  return (
    <div className="bu-scene">
      <Bench here={here} />
      {after ? (
        <p className="bu-says">
          <b>{here ? t.title : t.noteBack}</b>
          {after.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </p>
      ) : playing ? (
        <Domino
          key={playing}
          game={nedGames[playing]}
          onWin={() => {
            writeBureau({ ned: [...readBureau().ned, playing] });
            setState(readBureau());
            const { after: lines, afterNote } = nedGames[playing];
            setAfter(here ? lines : [afterNote, ...lines.slice(1)]);
            setPlaying(null);
            sfxSuccess();
          }}
        />
      ) : (
        <>
          {here ? <p className="bu-tells">{t.meet}</p> : <p className="bu-tells">{t.gone}</p>}
          <p className="bu-says">
            <b>{here ? t.title : t.note}</b>
            {waits ? (here ? t.advice.game : t.advice.gameNote) : text}
          </p>
          {waits && nedGames[waits.id] ? (
            <button type="button" className="tr-button" onClick={() => setPlaying(waits.id)}>
              {t.game.title}
            </button>
          ) : to ? (
            <a className="tr-button" href={hrefFor({ name: "questBureau", id: to })}>
              {departments.some(({ id }) => id === to) ? t.toDepartment : t.toDistrict}
            </a>
          ) : null}
        </>
      )}
      <a className="tr-button is-quiet" href={hrefFor({ name: "questMap" })}>
        {t.game.leave}
      </a>
    </div>
  );
}

const PIPS: Record<number, [number, number][]> = {
  0: [],
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};

export const Bone = ({ a, b }: { a: number; b: number }) => (
  <svg viewBox="0 0 60 30" role="img" aria-label={`${a} и ${b}`}>
    <rect x="1" y="1" width="58" height="28" rx="5" />
    <path d="M30 5v20" />
    {[a, b].map((n, side) => PIPS[n].map(([x, y]) => <circle key={`${side}${x}${y}`} cx={8 + side * 30 + x * 7} cy={8 + y * 7} r="2.6" />))}
  </svg>
);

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

/** The bench by the river in the grey city; after five only the box and a note are left. */
export function Bench({ here }: { here: boolean }) {
  return (
    <svg className="bu-bench" viewBox="0 0 360 200" role="img" aria-label={here ? `${t.title}, ${t.place}` : t.place}>
      <rect width="360" height="200" fill={here ? "#b9bdc4" : "#5d626b"} />
      <g fill={here ? "#a3a8b0" : "#4d525a"}>
        <path d="M0 92V58h26V40l10-14 10 14v18h30V48h34v44zM214 92V54h22l13-18 13 18h26V44h12V22l6-14 6 14v22h12v14h36v34z" />
      </g>
      <rect y="92" width="360" height="34" fill={here ? "#8e98a5" : "#444b56"} />
      <path d="M20 102h46M96 114h60M214 104h52M296 116h40" stroke="#c4cbd3" strokeWidth="2" opacity=".6" />
      <path d="M0 126h360v74H0z" fill={here ? "#dfe1e4" : "#7d828a"} />
      <path d="M0 126h360v6H0z" fill="#6d7178" />
      <ellipse cx="180" cy="184" rx="118" ry="8" opacity=".18" />
      {/* the lamp */}
      {here ? null : <path d="M298 62h24l34 122h-92z" fill="#ffd27a" opacity=".16" />}
      <path d="M310 184V62" stroke="#4b4f56" strokeWidth="5" />
      <path d="M298 62h24l-5-18h-14z" fill={here ? "#d9dadb" : "#ffd27a"} stroke="#4b4f56" strokeWidth="3" />
      {/* the bench */}
      <path d="M78 116h204v9H78zM78 130h204v9H78z" fill="#7b5a41" />
      <path d="M72 152h216v10H72z" fill="#8d6a4d" />
      <path d="M88 116v68M272 116v68" stroke="#3f444c" strokeWidth="7" />
      {/* the box of dominoes */}
      <path d="M212 138h44v14h-44z" fill="#a5492f" />
      <path d="M212 138h44v4h-44z" fill="#7e3522" />
      <g fill="#f7f6f1" stroke="#2c2f34">
        <rect x="190" y="147" width="16" height="5" rx="1" />
      </g>
      {here ? (
        <g>
          {/* legs and shoes stand on the snow */}
          <path d="M136 150h24v32h-13v-20h-11zM164 150h20v32h-13v-22z" fill="#4a4e57" />
          <path d="M141 181h21q3 0 3 5h-24zM166 181h20q3 0 3 5h-23z" fill="#2c2f34" />
          {/* the jacket */}
          <path d="M126 154c-3-34 4-56 16-61h30c13 5 19 27 17 61z" fill="#6f7480" />
          <path d="M150 92l8 26 8-26z" fill="#eceae4" />
          <path d="M157 100l-3 6 4 14 4-14-3-6z" fill="#5a3f4c" />
          {/* one button is not like the others */}
          <circle cx="158" cy="128" r="2.6" fill="#a7abb3" />
          <circle cx="158" cy="138" r="2.6" fill="#e98a2b" />
          {/* the plaid */}
          <path d="M120 146q40-12 78 0l5 24q-44 9-88 0z" fill="#8c3f46" />
          <path d="M136 142l-4 30M158 140v34M180 142l4 30M118 156q42-10 82 0M116 165q44-9 86 0" stroke="#e8d8b4" strokeWidth="2" fill="none" opacity=".75" />
          {/* hands on it, one holds a bone */}
          <path d="M130 108q-12 22-2 38l14 2" fill="none" stroke="#646975" strokeWidth="12" strokeLinecap="round" />
          <path d="M184 108q12 20 3 36l-12 4" fill="none" stroke="#646975" strokeWidth="12" strokeLinecap="round" />
          <circle cx="144" cy="149" r="6" fill="#e8c3a4" />
          <circle cx="173" cy="149" r="6" fill="#e8c3a4" />
          <rect x="164" y="139" width="9" height="16" rx="2" fill="#f7f6f1" stroke="#2c2f34" transform="rotate(-14 168 147)" />
          {/* the head */}
          <path d="M150 84h16v11q-8 7-16 0z" fill="#d9b091" />
          <ellipse cx="158" cy="68" rx="17" ry="21" fill="#ecc9ab" />
          <path d="M140 66c-3-22 9-29 19-28 13 0 20 10 17 28-3-9-6-14-13-15-9 2-17 3-19 5-2 3-3 6-4 10z" fill="#eef0f2" />
          <ellipse cx="141" cy="70" rx="3" ry="5" fill="#e2b898" />
          <ellipse cx="175" cy="70" rx="3" ry="5" fill="#e2b898" />
          <path d="M147 64q4-3 8 0M161 64q4-3 8 0" stroke="#c7ccd2" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M148 69q3 2.4 6 0M162 69q3 2.4 6 0" stroke="#3a3f47" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M158 69q-4 8 1 8" stroke="#c99a78" strokeWidth="1.6" fill="none" />
          <path d="M149 79q9-5 18 0-9 3-18 0z" fill="#eef0f2" />
          <path d="M153 83q5 3 10 0" stroke="#a86a55" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
      ) : (
        <path d="M150 143l26-3 3 11-27 3z" fill="#fff3d2" stroke="#8b8f96" />
      )}
    </svg>
  );
}
