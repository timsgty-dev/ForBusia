import { magpieTexts as T } from "../../../config/questMagpie";
import { hrefFor } from "../../../hooks/useRoute";
import { lookUp } from "../../../lib/chatHouse";
import type { Hint, Magpie } from "../../../lib/questMagpie";
import { Sheet } from "./ChatSheets";
import "../../../styles/quest-magpie.css";

/** The bird, standing on whatever is under her; `scrap` — with a piece of paper in her beak. */
export function MagpieBird({ scrap = false }: { scrap?: boolean }) {
  return (
    <svg className="mg-bird" viewBox="0 0 96 64" aria-hidden="true">
      <g className="mg-tail">
        <path d="M40 35L4 47Q1 50 5 52L44 43Z" fill="#17314a" />
        <path d="M38 38L9 48L42 42Z" fill="#2f7f86" />
      </g>
      <path d="M52 49V61M60 48V61M48 61H56M57 61H65" stroke="#2a2328" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M36 38Q38 24 54 20L72 24Q74 42 60 50Q44 54 36 38Z" fill="#1b1a22" />
      <path d="M46 46Q58 48 68 34Q72 44 62 50Q53 54 46 46Z" fill="#fffaf0" />
      <path className="mg-wing" d="M37 38Q42 27 57 28Q59 37 49 41Q42 43 37 38Z" fill="#fffaf0" />
      <path d="M37 38Q44 34 54 36Q51 42 45 42Q40 42 37 38Z" fill="#24557c" />
      <g className="mg-head">
        <circle cx="68" cy="18" r="11" fill="#1b1a22" />
        <path d="M77 14L92 19L77 23Z" fill="#3b343c" />
        <circle cx="71" cy="15" r="2.6" fill="#fff" />
        <circle cx="71.7" cy="15" r="1.4" fill="#1b1a22" />
        {scrap ? <path d="M84 19L95 16L94 25L96 34L88 32L82 35L84 27Z" fill="#fff6e3" stroke="#c9a873" strokeWidth="1" /> : null}
      </g>
    </svg>
  );
}

/** Her place on the line over the house. */
export function MagpieSign({ magpie, onOpen }: { magpie: Magpie; onOpen: () => void }) {
  if (magpie.hint) {
    return (
      <button type="button" className="mg-sign" onClick={onOpen}>
        <MagpieBird scrap />
        <span>
          <b>{T.sign[magpie.level - 1]}</b>
          <small>{T.count.replace("{n}", String(magpie.level))}</small>
        </span>
      </button>
    );
  }
  return magpie.thanks ? <p className="mg-thanks">{T.thanks}</p> : null;
}

type SheetProps = { magpie: Magpie & { hint: Hint }; onPocket: () => void; onCase: () => void; onClose: () => void };

/** The note, put together from as many scraps as the bird has brought. */
export function MagpieSheet({ magpie: { hint, level }, onPocket, onCase, onClose }: SheetProps) {
  const go =
    level < 2 ? null : hint.sheet ? (
      <button type="button" className="qc-main" onClick={hint.sheet === "pocket" ? onPocket : onCase}>
        {hint.sheet === "pocket" ? T.pocket : T.case}
      </button>
    ) : (
      <a className="qc-main mg-go" href={hrefFor({ name: "questChat", id: hint.who! })} onClick={() => level === hint.scraps.length && hint.message && lookUp(hint.who!, hint.message)}>
        {T.go}
      </a>
    );
  return (
    <Sheet title={T.title} onClose={onClose}>
      <p className="qr-intro">{T.intro[level - 1]}</p>
      <ol className="mg-note">
        {hint.scraps.map((text, i) => (
          <li key={T.labels[i]} className={i < level ? (i === level - 1 ? "is-new" : undefined) : "is-missing"}>
            <b>{T.labels[i]}</b>
            <span>{i < level ? text : T.missing}</span>
          </li>
        ))}
      </ol>
      {level < hint.scraps.length ? <p className="qc-sub">{T.next}</p> : null}
      {go}
      <button type="button" className="ct-more" onClick={onClose}>{T.close}</button>
    </Sheet>
  );
}
