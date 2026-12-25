import type { CSSProperties } from "react";
import { dialogTexts, STAFF_ID } from "../../../config/questDialog";
import { hrefFor } from "../../../hooks/useRoute";
import type { Neighbour } from "../../../lib/chatHouse";
import { kindOf, speaker, staffMembers } from "../../../lib/questDialog";
import { hasNews } from "../../../lib/gnomeTrust";
import { magpieTexts } from "../../../config/questMagpie";
import { MagpieBird } from "./Magpie";
import { wrapName } from "./ChatSheets";
import { Figure, FigureArt } from "./Figure";

const tint = (color: string) => ({ "--c": color }) as CSSProperties;

/** What his window says without words, for those who cannot see it. */
const spoken = (n: Neighbour, bird: boolean) =>
  [n.contact.name, bird && magpieTexts.here, n.isNew && "новое сообщение", n.wants && "хочет что-то узнать", n.suspect && "свидетель по делу недели", n.shut === "blocked" ? "не разговаривает" : n.shut ? "отошёл" : n.status]
    .filter(Boolean)
    .join(", ");

export function Marks({ of: n }: { of: Neighbour }) {
  return (
    <span className="ch-marks" aria-hidden="true">
      {n.isNew ? <i className="is-new">!</i> : null}
      {n.wants ? <i className="is-wants">?</i> : null}
      {n.suspect ? <i className="is-suspect">🔎</i> : null}
    </span>
  );
}

const Perch = () => <i className="ch-perch"><MagpieBird /></i>;

function Window({ of: n, bird }: { of: Neighbour; bird: boolean }) {
  const { contact } = n;
  const look = n.shut === "blocked" ? "is-shut" : n.shut === "away" ? "is-away" : n.asleep ? "is-asleep" : "is-lit";
  return (
    <a
      className={`ch-win ${look}${n.isNew ? " has-news" : ""}`}
      style={tint(contact.color)}
      href={hrefFor({ name: "questChat", id: contact.id })}
      aria-label={spoken(n, bird)}
    >
      {bird ? <Perch /> : null}
      <span className="ch-glass">
        <Figure who={contact} talk={n.isNew} />
        <i className="ch-curtain" />
        {n.asleep && !n.shut ? <em>z z</em> : null}
      </span>
      <span className="ch-sill" />
      <b className="ch-plate">{wrapName(contact.name)}</b>
      <Marks of={n} />
    </a>
  );
}

/** Nobody lives here yet. */
const Empty = () => (
  <span className="ch-win is-empty" aria-hidden="true">
    <span className="ch-glass" />
    <span className="ch-sill" />
  </span>
);

/** The staff argue under the roof. */
function Attic() {
  const members = staffMembers();
  const news = hasNews(STAFF_ID);
  const window = (
    <>
      <span className="ch-glass">
        {members.slice(0, 4).map((id) => {
          const who = speaker(id);
          return who ? <Figure key={id} who={who} talk={news} /> : null;
        })}
      </span>
      {members.length ? <b className="ch-plate">{dialogTexts.staffName}</b> : null}
      {news ? <span className="ch-marks"><i className="is-new">!</i></span> : null}
    </>
  );
  return (
    <div className="ch-roof">
      <svg viewBox="0 0 360 130" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 130L36 34H324L360 130Z" fill="#4c2f3a" />
        <path d="M8 108H352M16 86H344M24 66H336M32 48H328" stroke="#6a4350" strokeWidth="3" strokeDasharray="14 5" />
        <path d="M28 38Q46 26 70 33T120 31T180 32T240 30T296 32T332 38L326 46Q300 38 270 45T200 42T130 45T70 42T34 46Z" fill="#fdf6ea" />
      </svg>
      <i className="ch-chimney" aria-hidden="true"><s /><s /><s /></i>
      {members.length ? (
        <a className="ch-attic" href={hrefFor({ name: "questChat", id: STAFF_ID })} aria-label={`${dialogTexts.staffName}, ${dialogTexts.staffStatus}${news ? ", новое сообщение" : ""}`}>
          {window}
        </a>
      ) : (
        <span className="ch-attic is-empty" aria-hidden="true">{window}</span>
      )}
    </div>
  );
}

/** The driver does not live in the house: his tram stands at the door. */
function Tram({ of: n, bird }: { of: Neighbour; bird: boolean }) {
  return (
    <a className={`ch-tram${n.isNew ? " has-news" : ""}`} href={hrefFor({ name: "questChat", id: n.contact.id })} aria-label={spoken(n, bird)}>
      {bird ? <Perch /> : null}
      <svg viewBox="0 0 300 112" aria-hidden="true">
        <path d="M150 22L132 6H172" fill="none" stroke="#1c2733" strokeWidth="3" />
        <rect x="6" y="20" width="288" height="76" rx="16" fill="#c23b35" />
        <path d="M6 66H294V82Q294 96 280 96H20Q6 96 6 82Z" fill="#f4e6c8" />
        <rect x="6" y="63" width="288" height="4" fill="#8c2320" />
        <g fill="#ffdf97">
          <rect x="82" y="30" width="44" height="28" rx="4" />
          <rect x="134" y="30" width="44" height="28" rx="4" />
          <rect x="186" y="30" width="44" height="28" rx="4" />
          <rect x="240" y="30" width="42" height="62" rx="4" />
        </g>
        <path d="M261 30V92" stroke="#c23b35" strokeWidth="3" />
        <svg x="16" y="26" width="58" height="36" viewBox="-29 -72 58 36">
          <rect x="-29" y="-72" width="58" height="40" rx="5" fill="#ffe9b4" />
          <FigureArt who={n.contact} talk={n.isNew} />
        </svg>
        <circle cx="16" cy="78" r="5" fill="#fff3b8" className="ch-lamp" />
        <g fill="#1c2733">
          <circle cx="66" cy="98" r="11" />
          <circle cx="94" cy="98" r="11" />
          <circle cx="206" cy="98" r="11" />
          <circle cx="234" cy="98" r="11" />
        </g>
      </svg>
      <b className="ch-plate">{wrapName(n.contact.name)}</b>
      <Marks of={n} />
    </a>
  );
}

/** Everyone she writes to, at home: a lit window is somebody to talk to. */
export function House({ neighbours, bird }: { neighbours: Neighbour[]; bird?: string }) {
  const tram = neighbours.find((n) => kindOf(n.contact.id) === "driver");
  const inside = neighbours.filter((n) => n !== tram);
  // whole floors, and never a hut
  const places = Math.max(6, Math.ceil(inside.length / 3) * 3);
  return (
    <div className="ch-house">
      <Attic />
      <ul className="ch-wall">
        {inside.map((n) => (
          <li key={n.contact.id}><Window of={n} bird={n.contact.id === bird} /></li>
        ))}
        {Array.from({ length: places - inside.length }, (_, i) => (
          <li key={i}><Empty /></li>
        ))}
      </ul>
      <div className="ch-ground" aria-hidden="true">
        <i className="ch-bush" />
        <i className="ch-door" />
        <i className="ch-bush" />
      </div>
      <div className="ch-street">{tram ? <Tram of={tram} bird={tram.contact.id === bird} /> : null}</div>
    </div>
  );
}
