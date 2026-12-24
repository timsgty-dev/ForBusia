import { useState } from "react";
import type { ChatContact } from "../../../config/questChat";
import { dialogTexts } from "../../../config/questDialog";
import { news, radioTexts, type RadioPerson } from "../../../config/questRadio";
import type { WordId } from "../../../config/questVoices";
import { closedToday, knownWords, shownClues } from "../../../lib/questDialog";
import { cannotTell, storyOf, readRadio } from "../../../lib/questRadio";
import { EvidenceFace } from "../Evidence";
import { Head } from "./Figure";
import "../../../styles/quest-radio.css";

/* What lies on her desk under the talk: one tray for each thing she can do. */

/** The evidence she has; tapping one puts it on the table. */
export function ClueTray({ who, busy, onPick }: { who: string; busy: boolean; onPick: (id: string) => void }) {
  const clues = shownClues();
  if (!clues.length) return <p className="qc-empty">{dialogTexts.noClues}</p>;
  return (
    <div className="ct-clues">
      {clues.map((clue) => {
        const closed = closedToday(who, clue.id);
        return (
          <button key={clue.id} type="button" disabled={busy || closed} onClick={() => onPick(clue.id)}>
            <span className="qc-evidence"><EvidenceFace item={clue} /></span>
            <b>{closed ? dialogTexts.tomorrow : clue.title}</b>
          </button>
        );
      })}
    </div>
  );
}

/** Two words make a question. */
export function WordTray({ contacts, busy, onAsk }: { contacts: ChatContact[]; busy: boolean; onAsk: (a: WordId, b: WordId) => void }) {
  const [all] = useState(() => knownWords(contacts));
  const [chosen, setChosen] = useState<WordId[]>([]);
  if (all.length < 2) return <p className="qc-empty">{dialogTexts.noWords}</p>;
  return (
    <div className="ct-words">
      <div className="ct-pair">
        <span className={chosen[0] ? "is-full" : undefined}>{chosen[0] ?? "слово"}</span>
        <i aria-hidden="true">+</i>
        <span className={chosen[1] ? "is-full" : undefined}>{chosen[1] ?? "слово"}</span>
        <button type="button" className="qc-main" disabled={busy || chosen.length < 2} onClick={() => onAsk(chosen[0], chosen[1])}>
          {dialogTexts.ask}
        </button>
      </div>
      <div className="ct-tiles">
        {all.map((word) => (
          <button
            key={word}
            type="button"
            aria-pressed={chosen.includes(word)}
            onClick={() => setChosen((c) => (c.includes(word) ? c.filter((w) => w !== word) : [...c, word].slice(-2)))}
          >
            {word}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The news she can tell him. */
export function NewsTray({ who, contacts, busy, onTell, onPocket }: { who: RadioPerson; contacts: ChatContact[]; busy: boolean; onTell: (card: string) => void; onPocket: () => void }) {
  const state = readRadio();
  const story = storyOf(who);
  const cards = Object.keys(state.pocket).filter((c) => news[c]?.story === story?.id && news[c].from !== who);
  // the day's limit is said once, not on every card
  const later = cannotTell(who, "", state);
  return (
    <>
      {story ? <p className="qc-sub">{story.title}</p> : null}
      {later ? <p className="qc-sub">{later}</p> : null}
      {cards.length ? (
        <ul className="qr-cards">
          {cards.map((c) => {
            const no = cannotTell(who, c, state);
            const from = contacts.find((p) => p.id === news[c].from);
            return (
              <li key={c}>
                <button type="button" disabled={busy || Boolean(no)} onClick={() => onTell(c)}>
                  {from ? <Head who={from} size={34} /> : null}
                  <span>
                    {news[c].text}
                    <small>
                      {[no && no !== later && no, news[c].secret && radioTexts.secret, state.pocket[c] === "rumor" && radioTexts.rumor]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="qc-empty">{radioTexts.empty}</p>
      )}
      <button type="button" className="ct-more" onClick={onPocket}>Открыть карман</button>
    </>
  );
}
