import { useEffect, useRef, useState } from "react";
import { questBureau, type Department } from "../../config/questBureau";
import { bones as pocket, dossiers, dossierTexts as t } from "../../config/questDossier";
import { Hidden } from "./BureauSign";
import "../../styles/quest-bureau-ned.css";

const Domino = () => (
  <svg viewBox="0 0 30 58">
    <rect x="1.5" y="1.5" width="27" height="55" rx="5" fill="#fdfcf7" stroke="#2c2f34" strokeWidth="2" />
    <path d="M6 29h18" stroke="#9a9ea6" strokeWidth="2" />
    <g fill="#2c2f34">
      <circle cx="8" cy="9" r="2.8" /><circle cx="15" cy="15" r="2.8" /><circle cx="22" cy="21" r="2.8" />
      <circle cx="8" cy="37" r="2.8" /><circle cx="22" cy="49" r="2.8" />
    </g>
  </svg>
);

/** The patch pocket of her coat with room for two bones. `fresh` — the last one has just dropped in. */
export function Pocket({ n, fresh }: { n: number; fresh?: boolean }) {
  return (
    <div className="bu-pocket">
      <div className="bu-pocket-bag" role="img" aria-label={t.pocketCount.replace("{n}", String(n)).replace("{max}", String(pocket.max))}>
        {Array.from({ length: pocket.max }, (_, i) => (
          <span key={i} className={i < n ? (fresh && i === n - 1 ? "is-in is-fresh" : "is-in") : undefined}>
            {i < n ? <Domino /> : null}
          </span>
        ))}
        <i />
      </div>
      <p>
        <strong>{t.pocket}</strong>
        <small>{t.pocketNote}</small>
      </p>
    </div>
  );
}

export function Card({ n, text, fresh }: { n: number; text: string | null; fresh?: boolean }) {
  return (
    <li className={text ? (fresh ? "is-fresh" : undefined) : "is-empty"}>
      <b>№ {n + 1}</b>
      {text ?? t.empty}
    </li>
  );
}

/** The folder on the head of a department. `known` — which pages she has; `fresh` — the number of the new one. */
export function Dossier({ department, known, fresh }: { department: Department; known: boolean[]; fresh?: number }) {
  const [open, setOpen] = useState(false);
  const data = dossiers[department.id];
  if (!data) return null;
  const all = data.pages.length;
  const have = known.filter(Boolean).length;
  return (
    <details className="bu-folder" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        <strong>
          {t.folder}: {department.title}
        </strong>
        <small>{t.count.replace("{n}", String(have)).replace("{all}", String(all))}</small>
        <span className="bu-folder-pips" aria-hidden="true">
          {data.pages.map((_, i) => (
            <i key={i} className={known[i] ? "is-on" : undefined} />
          ))}
        </span>
      </summary>
      <div className="bu-folder-inside">
        <p className="bu-folder-who">
          {department.she ? t.headShe : t.head} <Hidden />
        </p>
        <ol>
          {data.pages.map((text, i) => (
            <Card key={i} n={i} text={known[i] ? text : null} fresh={i === fresh} />
          ))}
        </ol>
        <p className="bu-folder-note">{t.note}</p>
      </div>
    </details>
  );
}

type CourtProps = {
  department: Department;
  /** The ban she has caught him with. */
  ban: string;
  /** Excuses already broken. */
  done: number;
  onRight: () => void;
  onWrong: () => void;
};

/** The head does not give in: three excuses, and a page of the dossier against each. */
export function Court({ department, ban, done, onRight, onWrong }: CourtProps) {
  const { pages, excuses } = dossiers[department.id];
  const excuse = excuses[done];
  const [missed, setMissed] = useState<number | null>(null);
  // dealt anew at every visit and without numbers: the place of the right page says nothing
  const [hand] = useState(() => pages.map((_, i) => i).sort(() => Math.random() - 0.5));
  // pages that have already done their work leave the table
  const used = excuses.slice(0, done).map(({ page }) => page);
  // the next excuse is read from its beginning
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (done) top.current?.scrollIntoView({ block: "start" });
  }, [done]);
  return (
    <div className="bu-court" ref={top}>
      <h3>{t.court.replace("{title}", department.title)}</h3>
      <div className="bu-accused">
        <p>{ban}</p>
        <div className="bu-seals" role="img" aria-label={t.courtStep.replace("{n}", String(done + 1)).replace("{all}", String(excuses.length))}>
          {excuses.map((_, i) => (
            <i key={i} className={i < done ? "is-broken" : i === done ? "is-now" : undefined} />
          ))}
        </div>
      </div>
      {done ? <p className="bu-tells">{excuses[done - 1].crack}</p> : null}
      <p key={excuse.says} className="bu-says bu-excuse">
        <b>
          <Hidden />
        </b>
        {excuse.says}
      </p>
      <p className="tr-note">{t.courtHow.replace("{n}", String(questBureau.ui.pauseMinutes))}</p>
      <p className="bu-error" role="alert">
        {missed === null ? null : t.wrong}
      </p>
      <ul className="bu-hand">
        {hand.map((i) =>
          used.includes(i) ? null : (
            <li key={i}>
              <button
                type="button"
                className={missed === i ? "is-missed" : undefined}
                onClick={() => {
                  if (i === excuse.page) {
                    setMissed(null);
                    onRight();
                  } else {
                    setMissed(i);
                    onWrong();
                  }
                }}
              >
                {pages[i]}
              </button>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
