import { useState } from "react";
import type { Evidence } from "../../config/questIdeas";
import { clueReadings, questTalk as t, versions, type VersionId } from "../../config/questTalk";
import { conclusions } from "../../lib/questTalk";
import { sfxBubble, sfxChime, sfxRustle, sfxSelect, sfxTap, sfxThud } from "../../lib/sfx";
import type { TalkState } from "../../storage/questTalk";
import { Go } from "./CafeSteps";
import { EvidenceFace } from "./Evidence";
import { OreshekSprite } from "./OreshekSprite";
import { ShadowPlay } from "./ShadowPlay";

/** Орешек on the table, with his words beside him. */
export function NutSays({ text }: { text: string }) {
  const [pokes, setPokes] = useState(0);
  return (
    <div className="tk-nut">
      <button type="button" className="tk-nut-figure" aria-label="Орешек" onClick={() => setPokes(pokes + 1)}>
        {/* new words: he starts talking again */}
        <OreshekSprite key={text} mood="talking" pokes={pokes} />
      </button>
      <div role="status">
        <p className="tk-says" key={text}>
          {text}
        </p>
      </div>
    </div>
  );
}

/* ---------- the clues, one by one ---------- */

type TableProps = {
  clues: Evidence[];
  talk: TalkState;
  onRead: (id: string, reading: number) => void;
  onDone: () => void;
};

export function Table({ clues, talk, onRead, onDone }: TableProps) {
  // what was read before stays read: she goes on from the first new clue
  const [at, setAt] = useState(() => {
    const next = clues.findIndex(({ id }) => talk.readings[id] === undefined);
    return next === -1 ? clues.length - 1 : next;
  });
  // never empty: the talk opens with the empty frame on the board
  const clue = clues[at];
  const options = clueReadings[clue.id];
  const chosen: number | undefined = talk.readings[clue.id];
  const isLast = at === clues.length - 1;

  return (
    <div className="tk-table">
      <p className="tk-count">{t.table.count.replace("{n}", String(at + 1)).replace("{total}", String(clues.length))}</p>
      <h2>{clue.title}</h2>
      <div className="tk-clue" key={clue.id}>
        <EvidenceFace item={clue} />
      </div>
      <NutSays text={chosen === undefined ? t.table.ask : options[chosen].nut} />
      <div className="tk-options">
        {options.map(({ text }, i) => (
          <button
            key={text}
            type="button"
            aria-pressed={chosen === i}
            onClick={() => {
              sfxBubble();
              onRead(clue.id, i);
            }}
          >
            {text}
          </button>
        ))}
      </div>
      <Go
        disabled={chosen === undefined}
        onClick={() => {
          sfxRustle();
          if (isLast) onDone();
          else setAt(at + 1);
        }}
      >
        {isLast ? t.table.last : t.table.next}
      </Go>
    </div>
  );
}

/* ---------- the theatre of versions: every play is shown once ---------- */

type TheatreProps = { seen: VersionId[]; onSeen: (id: VersionId) => void; onDone: () => void };

export function Theatre({ seen, onSeen, onDone }: TheatreProps) {
  const [playing, setPlaying] = useState<VersionId | null>(null);
  const [ended, setEnded] = useState(false);

  if (playing) {
    const end = () => {
      onSeen(playing);
      setEnded(true);
    };
    return (
      <div className="tk-theatre">
        <h2>{versions.find(({ id }) => id === playing)!.title}</h2>
        <ShadowPlay id={playing} onEnd={end} />
        <Go
          quiet={!ended}
          onClick={() => {
            if (!ended) onSeen(playing);
            setEnded(false);
            setPlaying(null);
          }}
        >
          {ended ? t.theatre.back : t.theatre.skip}
        </Go>
      </div>
    );
  }

  const all = versions.every(({ id }) => seen.includes(id));
  return (
    <div className="tk-theatre">
      <h2>{t.theatre.title}</h2>
      <NutSays text={t.theatre.text} />
      <ol className="tk-bill">
        {versions.map(({ id, title }) => (
          <li key={id}>
            <button
              type="button"
              disabled={seen.includes(id)}
              onClick={() => {
                sfxTap();
                setPlaying(id);
              }}
            >
              <b>{title}</b>
              <span>{seen.includes(id) ? t.theatre.seen : "▶"}</span>
            </button>
          </li>
        ))}
      </ol>
      {all ? (
        <Go
          onClick={() => {
            sfxSelect();
            onDone();
          }}
        >
          {t.theatre.go}
        </Go>
      ) : null}
    </div>
  );
}

/* ---------- the bet ---------- */

type BetProps = { bet?: VersionId; onSeal: (id: VersionId) => boolean; onDone: () => void };

export function Bet({ bet, onSeal, onDone }: BetProps) {
  const [picked, setPicked] = useState<VersionId | null>(null);

  if (bet) {
    return (
      <div className="tk-bet">
        <h2>{t.bet.title}</h2>
        <div className="tk-envelope" aria-hidden="true">
          {/* sealed on an earlier visit: the slip is inside already */}
          {picked ? <span className="tk-slip">{versions.find(({ id }) => id === bet)?.title}</span> : null}
          <i className={picked ? "is-closing" : undefined} />
          <b className={picked ? "is-stamping" : undefined}>?</b>
        </div>
        <NutSays text={t.bet.sealed} />
        <Go onClick={onDone}>{t.bet.go}</Go>
      </div>
    );
  }
  return (
    <div className="tk-bet">
      <h2>{t.bet.title}</h2>
      <p>{t.bet.text}</p>
      <div className="tk-slips">
        {versions.map(({ id, title }) => (
          <button
            key={id}
            type="button"
            aria-pressed={picked === id}
            onClick={() => {
              sfxTap();
              setPicked(id);
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <Go
        disabled={!picked}
        onClick={() => {
          if (!picked || !onSeal(picked)) return;
          // together with the slip, the flap and the seal in quest-talk.css
          sfxRustle(0.3);
          sfxThud(1.7);
          sfxChime(1.9);
        }}
      >
        {t.bet.seal}
      </Go>
    </div>
  );
}

/* ---------- the report ---------- */

/** The bet, sealed before the hack: the seal falls, the flap lifts and the slip comes out. */
export function Envelope({ bet, opened, onOpen }: { bet: VersionId; opened?: boolean; onOpen: () => boolean }) {
  const [fresh, setFresh] = useState(false);
  return (
    <div className="tk-bet">
      <h2>{t.bet.title}</h2>
      <div className={`tk-envelope ${opened ? "is-open" : ""} ${fresh ? "is-fresh" : ""}`} aria-hidden="true">
        {opened ? <span className="tk-slip">{versions.find(({ id }) => id === bet)?.title}</span> : null}
        <i />
        <b>?</b>
      </div>
      {opened ? (
        <NutSays text={bet === t.bet.answer ? t.bet.hit : t.bet.miss} />
      ) : (
        <Go
          onClick={() => {
            if (onOpen()) setFresh(true);
          }}
        >
          {t.bet.open}
        </Go>
      )}
    </div>
  );
}

export function Report({ talk }: { talk: TalkState }) {
  const r = t.report;
  return (
    <article className="tk-report">
      <h2>{r.title}</h2>
      <dl>
        <dt>{r.name}</dt>
        <dd className="is-blank">—</dd>
        <dt>{r.traits}</dt>
        <dd>
          <ul>
            {conclusions(talk).map(({ id, text }) => (
              <li key={id}>{text}</li>
            ))}
          </ul>
        </dd>
        <dt>{r.why}</dt>
        <dd>{r.inside}</dd>
        <dt>{r.by}</dt>
        <dd>{r.byWho}</dd>
      </dl>
      <span className="tk-seal" aria-hidden="true">
        ?
      </span>
    </article>
  );
}
