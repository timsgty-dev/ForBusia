import { useEffect, useState } from "react";
import { nedTable as t, questNed } from "../../config/questNed";
import { rewardBone } from "../../lib/bureauBones";
import { dayNow } from "../../lib/bureauRaids";
import { canPlay, deal, deck, draw, endsOf, move, movesOn, pass, sidesFor, type Side, type Table } from "../../lib/nedTable";
import { sfxBone, sfxOops, sfxSuccess } from "../../lib/sfx";
import { readBureau, writeBureau } from "../../storage/questBureau";
import { Bone } from "./Bone";
import type { NedMood } from "./NedFigure";

/** A new deal keeps what she has already used of today. */
const dealt = (was: Table, stake: boolean): Table => ({ ...deal(), day: was.day, moves: was.moves, stake });

const moodOf = ({ over, said }: Table): NedMood => (over === "you" ? "sad" : over === "him" || said === "youPassed" ? "glad" : said === "drew" || said === "passed" ? "think" : "calm");

/** The game on the bench: it lies there from visit to visit. `stake` — it is played for a question. */
export function NedTable({ stake, onMood, onBack }: { stake: boolean; onMood: (mood: NedMood) => void; onBack: () => void }) {
  const [state, setState] = useState(readBureau);
  const [asking, setAsking] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const table = state.table;
  const q = questNed.question;
  // the answer stays on the table till she gets up
  const [answered, setAnswered] = useState<number | null>(null);
  // the game for a question is dealt anew, whatever lay on the bench
  const fresh = table.aside < 0 || (stake && !table.stake);

  useEffect(() => {
    if (!fresh) return;
    writeBureau({ table: dealt(readBureau().table, stake) });
    setState(readBureau());
  }, [fresh, stake]);
  useEffect(() => onMood(moodOf(table)), [table, onMood]);
  if (fresh) return null;

  const left = stake ? Infinity : Math.max(0, t.turnsPerDay - movesOn(table, dayNow()));
  const ends = endsOf(table);
  const stuck = !table.over && !canPlay(table, table.you);
  const [mine, his] = state.score;

  /** Saves the table; the end of a game is counted once, here. */
  const keep = (next: Table) => {
    const ended = next.over && !table.over;
    const score = ended ? [mine + (next.over === "you" ? 1 : 0), his + (next.over === "him" ? 1 : 0)] : state.score;
    writeBureau({ table: next, score });
    if (ended && next.over === "you") {
      if (!stake) setWon(rewardBone());
      sfxSuccess();
    }
    setState(readBureau());
    setAsking(null);
  };
  const put = (tile: number, side: Side) => {
    // moves for a question are counted on no day
    const next = move(table, tile, side, stake ? 0 : dayNow());
    if (!next) return;
    sfxBone();
    keep(next);
  };
  const tap = (tile: number) => {
    const sides = sidesFor(table, tile);
    if (!sides.length) return sfxOops();
    if (sides.length === 1) return put(tile, sides[0]);
    setAsking(tile);
  };

  const staked = stake && table.over ? [{ you: q.won, him: q.lost, draw: q.draw }[table.over]] : null;
  const lines = answered !== null ? [q.asks[answered].answer] : staked ? staked : table.over ? t.over[table.over] : table.said ? t.says[table.said] : [table.moves || table.line.length ? t.held : t.start];

  return (
    <div className="bu-table">
      <p className="bu-says" role="status">
        <b>{t.title}</b>
        {lines[table.line.length % lines.length]}
        {won && table.over === "you" ? <span>{t.bone}</span> : null}
        {answered !== null ? <span>{q.after}</span> : null}
      </p>
      <div className="bu-table-top">
        <span>{t.score.replace("{you}", String(mine)).replace("{him}", String(his))}</span>
        <span>{t.pool.replace("{n}", String(table.pool.length))}</span>
      </div>
      <div className="bu-his" role="img" aria-label={t.his.replace("{n}", String(table.his.length))}>
        {table.his.map((tile) => (
          <i key={tile} />
        ))}
        {/* the one he holds back */}
        <i className="is-held" />
      </div>
      <div className="bu-bones is-line">
        {table.line.map(([a, b]) => (
          <Bone key={`${a}-${b}`} a={a} b={b} />
        ))}
      </div>
      {ends && !table.over ? <p className="tr-note">{t.ends.replace("{left}", String(ends[0])).replace("{right}", String(ends[1]))}</p> : null}
      {asking !== null ? (
        <div className="bu-sides">
          <span>{t.where}</span>
          <button type="button" className="tr-button" onClick={() => put(asking, "left")}>
            {t.left}: {ends?.[0]}
          </button>
          <button type="button" className="tr-button" onClick={() => put(asking, "right")}>
            {t.right}: {ends?.[1]}
          </button>
        </div>
      ) : null}
      <div className={`bu-bones bu-yours${left && !table.over ? "" : " is-rest"}`}>
        {table.you.map((tile) => (
          <button key={tile} type="button" disabled={!left || Boolean(table.over)} className={sidesFor(table, tile).length ? "is-fit" : undefined} onClick={() => tap(tile)}>
            <Bone a={deck[tile][0]} b={deck[tile][1]} />
          </button>
        ))}
      </div>
      {stake && table.over === "you" && answered === null ? (
        <div className="bu-gift">
          {q.asks.map(({ ask }, i) => (
            <button
              key={ask}
              type="button"
              className="tr-button"
              onClick={() => {
                if (!writeBureau({ asked: i })) return;
                sfxSuccess();
                setAnswered(i);
                setState(readBureau());
              }}
            >
              {ask}
            </button>
          ))}
        </div>
      ) : answered !== null ? null : table.over ? (
        <button
          type="button"
          className="tr-button"
          onClick={() => {
            setWon(false);
            keep(dealt(table, stake));
          }}
        >
          {t.next}
        </button>
      ) : !left ? (
        <p className="bu-tells">{t.tomorrow}</p>
      ) : stuck ? (
        <button type="button" className="tr-button" onClick={() => keep(table.pool.length ? draw(table) : pass(table))}>
          {table.pool.length ? t.draw : t.pass}
        </button>
      ) : stake ? null : (
        <p className="tr-note">{t.turnsLeft.replace("{n}", String(left))}</p>
      )}
      <button type="button" className="tr-button is-quiet" onClick={onBack}>
        {t.back}
      </button>
    </div>
  );
}
