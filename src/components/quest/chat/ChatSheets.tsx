import { useState, type ReactNode } from "react";
import type { ChatContact } from "../../../config/questChat";
import { dialogTexts, caseTexts } from "../../../config/questDialog";
import { gnomeContacts } from "../../../config/questGnomes";
import { gnomeTrust } from "../../../config/questGnomeTalks";
import type { WordId } from "../../../config/questVoices";
import { askTreat, tastes } from "../../../config/questGnomeDays";
import { closedToday, knownWords, shownClues, statusOf, weekCase, accuse } from "../../../lib/questDialog";
import { readChat } from "../../../storage/questChat";
import { readDialog } from "../../../storage/questDialog";
import { readGnome } from "../../../storage/questGnomes";
import { ChatAvatar } from "../ChatAvatar";
import { EvidenceFace } from "../Evidence";

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="qc-veil" onClick={onClose}>
      <div className="qc-sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header>
          <strong>{title}</strong>
          <button type="button" aria-label="Закрыть" onClick={onClose}>✕</button>
        </header>
        {children}
      </div>
    </div>
  );
}

/** The evidence she has; tapping one puts it on the table. */
export function ClipSheet({ who, onPick, onClose }: { who: string; onPick: (id: string) => void; onClose: () => void }) {
  const clues = shownClues();
  return (
    <Sheet title={dialogTexts.clip} onClose={onClose}>
      {clues.length ? (
        <div className="qc-clues">
          {clues.map((clue) => {
            const closed = closedToday(who, clue.id);
            return (
              <button key={clue.id} type="button" disabled={closed} onClick={() => onPick(clue.id)}>
                <span className="qc-evidence"><EvidenceFace item={clue} /></span>
                <b>{clue.title}</b>
                {closed ? <small>{dialogTexts.tomorrow}</small> : null}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="qc-empty">{dialogTexts.noClues}</p>
      )}
    </Sheet>
  );
}

/** Two words make a question. */
export function WordSheet({ contacts, onAsk, onClose }: { contacts: ChatContact[]; onAsk: (a: WordId, b: WordId) => void; onClose: () => void }) {
  const [all] = useState(() => knownWords(contacts));
  const [chosen, setChosen] = useState<WordId[]>([]);
  return (
    <Sheet title={dialogTexts.words} onClose={onClose}>
      {all.length < 2 ? (
        <p className="qc-empty">{dialogTexts.noWords}</p>
      ) : (
        <>
          <p className="qc-sub">{dialogTexts.wordsHint}</p>
          <div className="qc-words">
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
          <button type="button" className="qc-main" disabled={chosen.length < 2} onClick={() => onAsk(chosen[0], chosen[1])}>
            {dialogTexts.ask}
            {chosen.length ? `: ${chosen.join(" + ")}` : ""}
          </button>
        </>
      )}
    </Sheet>
  );
}

/** The two names too long for a cell get a place to break. */
const wrapName = (name: string) => name.replace("Железнодорожник", "Железно\u00adдорожник").replace("Радиоведущий", "Радио\u00adведущий");

export function ForwardSheet({ text, contacts, onPick, onClose }: { text: string; contacts: ChatContact[]; onPick: (c: ChatContact) => void; onClose: () => void }) {
  return (
    <Sheet title={dialogTexts.forwardTo} onClose={onClose}>
      <blockquote className="qc-quote">{text}</blockquote>
      <div className="qc-people">
        {contacts.map((c) => (
          <button key={c.id} type="button" onClick={() => onPick(c)}>
            <ChatAvatar contact={c} size={44} />
            <b>{wrapName(c.name)}</b>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

/** What she knows about him. */
export function DossierSheet({ contact, hearts, onClose }: { contact: ChatContact; hearts: number; onClose: () => void }) {
  const history = readChat(contact.id);
  const found = readDialog().dossier[contact.id] ?? [];
  const isGnome = gnomeContacts.some((g) => g.id === contact.id);
  const taste = isGnome ? tastes[contact.id] : undefined;
  const heard = (line: string) => history.some((m) => m.from === "them" && m.text === line);
  const progress = isGnome ? readGnome(contact.id) : undefined;
  const keepsake = progress?.gift || progress?.friend ? gnomeTrust[contact.id].keepsake : undefined;
  const manners = { work: "деловые ответы", joke: "шутки", care: "заботу" };
  const likes = (m: "work" | "joke" | "care") => (taste && heard(taste.says[m]) ? manners[m] : "ещё не выяснено");
  return (
    <Sheet title={dialogTexts.dossier} onClose={onClose}>
      <div className="qc-dossier">
        <ChatAvatar contact={contact} size={84} />
        <h2>{contact.name}</h2>
        <p className="qc-sub">{statusOf(contact)}</p>
        <p className="qc-hearts">{"♥".repeat(hearts)}<span>{"♥".repeat(Math.max(0, 5 - hearts))}</span></p>
        {isGnome ? <p className="qc-sub">{dialogTexts.friendship}</p> : null}
        {taste ? (
          <dl>
            <div><dt>Любит</dt><dd>{likes(taste.loves)}</dd></div>
            <div><dt>Не терпит</dt><dd>{likes(taste.hates)}</dd></div>
            <div><dt>Хочет</dt><dd>{history.some((m) => m.text === askTreat) ? taste.treat : "не спрашивала"}</dd></div>
          </dl>
        ) : null}
        <h3>Что удалось узнать</h3>
        {found.length ? <ul>{found.map((l) => <li key={l}>{l}</li>)}</ul> : <p className="qc-sub">{dialogTexts.dossierEmpty}</p>}
        {keepsake ? <p>{keepsake.emoji} На память: {keepsake.title}</p> : null}
        <p className="qc-sub">Сообщений в переписке: {history.length}</p>
      </div>
    </Sheet>
  );
}

export function CaseSheet({ contacts, onDone, onClose }: { contacts: ChatContact[]; onDone: () => void; onClose: () => void }) {
  const c = weekCase(contacts);
  return (
    <Sheet title={dialogTexts.caseTitle} onClose={onClose}>
      {!c ? (
        <p className="qc-empty">{caseTexts.need}</p>
      ) : (
        <div className="qc-case">
          <h2>{c.file.title}</h2>
          <p>{c.file.intro}</p>
          <p className="qc-sub">{caseTexts.heard.replace("{n}", String(c.heard.length))}</p>
          {c.suspects.map((id, i) => {
            const person = contacts.find((p) => p.id === id);
            return (
              <article key={id}>
                <b>{c.names[i]}</b>
                <p>{c.heard.includes(id) ? `«${c.says[i]}»` : `Ещё не спрошен. Спроси в чате: «${c.file.ask}»`}</p>
                {c.heard.length === 3 && !c.verdict && person ? (
                  <button type="button" onClick={() => { accuse(contacts, i); onDone(); }}>{caseTexts.choose.replace("?", "")}: этот</button>
                ) : null}
              </article>
            );
          })}
          {c.verdict ? (
            <p className="qc-verdict">
              {c.verdict === "right" ? `${caseTexts.right.replace("{sum}", `${caseTexts.reward} звяков`)}. ${c.file.solved}` : caseTexts.wrong}
            </p>
          ) : null}
        </div>
      )}
    </Sheet>
  );
}
