import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { ChatContact } from "../../../config/questChat";
import { dialogTexts, caseTexts } from "../../../config/questDialog";
import { gnomeContacts } from "../../../config/questGnomes";
import { gnomeTrust } from "../../../config/questGnomeTalks";
import { perkOf } from "../../../config/questPerks";
import type { GnomeProgress } from "../../../storage/questGnomes";
import "../../../styles/quest-trust.css";
import { askTreat, tastes } from "../../../config/questGnomeDays";
import { useEscape } from "../../../hooks/useEscape";
import { hrefFor } from "../../../hooks/useRoute";
import { accuse, statusOf, weekCase } from "../../../lib/questDialog";
import { readChat } from "../../../storage/questChat";
import { readDialog } from "../../../storage/questDialog";
import { readGnome } from "../../../storage/questGnomes";
import { Figure, Head } from "./Figure";

/** Tab goes round inside the sheet and not to what lies under it. */
function keepInside(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== "Tab") return;
  const all = [...event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input")];
  const [first, last] = [all[0], all.at(-1)];
  if (event.shiftKey ? document.activeElement === first || document.activeElement === event.currentTarget : document.activeElement === last) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEscape(onClose);
  const box = useRef<HTMLDivElement>(null);
  // the keyboard and the screen reader go into the sheet, and back when it closes
  useEffect(() => {
    const before = document.activeElement;
    box.current?.focus();
    return () => {
      if (before instanceof HTMLElement) before.focus();
    };
  }, []);
  return (
    <div className="qc-veil" onClick={onClose}>
      <div ref={box} tabIndex={-1} className="qc-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} onKeyDown={keepInside}>
        <header>
          <strong>{title}</strong>
          <button type="button" aria-label="Закрыть" onClick={onClose}>✕</button>
        </header>
        {children}
      </div>
    </div>
  );
}

/** The two names too long for a cell get a place to break, a number stays with its sign. */
export const wrapName = (name: string) => name.replace("Железнодорожник", "Железно\u00adдорожник").replace("Радиоведущий", "Радио\u00adведущий").replace("№ ", "№\u00a0");

export function ForwardSheet({ text, contacts, onPick, onClose }: { text: string; contacts: ChatContact[]; onPick: (c: ChatContact) => void; onClose: () => void }) {
  return (
    <Sheet title={dialogTexts.forwardTo} onClose={onClose}>
      <blockquote className="qc-quote">{text}</blockquote>
      <div className="qc-people">
        {contacts.map((c) => (
          <button key={c.id} type="button" onClick={() => onPick(c)}>
            <Head who={c} size={54} />
            <b>{wrapName(c.name)}</b>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

/** How far the next heart is; how to get there she is not told. */
function Friendship({ progress, hearts }: { progress: GnomeProgress; hearts: number }) {
  return (
    <>
      {hearts < 5 ? <p className="qc-sub">До сердечка {100 - (progress.points ?? 0)}</p> : null}
    </>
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
        <Figure who={contact} />
        <h2>{contact.name}</h2>
        <p className="qc-sub">{statusOf(contact)}</p>
        <p className="qc-hearts">{"♥".repeat(hearts)}<span>{"♥".repeat(Math.max(0, 5 - hearts))}</span></p>
        {progress && perkOf[contact.id] && hearts > 0 ? <Friendship progress={progress} hearts={hearts} /> : null}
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

const intoView = (el: HTMLElement | null) => el?.scrollIntoView({ block: "nearest" });

export function CaseSheet({ contacts, onDone, onClose }: { contacts: ChatContact[]; onDone: () => void; onClose: () => void }) {
  const c = weekCase(contacts);
  /** Whom she accuses, before she has named the proof. */
  const [blamed, setBlamed] = useState<number | null>(null);
  const paid = { right: caseTexts.reward, half: caseTexts.halfReward };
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
                {person ? <Head who={person} size={50} /> : null}
                <div>
                  <b>{c.names[i]}</b>
                  <p>{c.heard.includes(id) ? `«${c.says[i]}»` : "Ещё не спрошен"}</p>
                  {!c.heard.includes(id) && !c.verdict && person ? (
                    <a href={hrefFor({ name: "questChat", id })}>Пойти спросить</a>
                  ) : null}
                  {c.heard.length === 3 && !c.verdict && person && (blamed === null || blamed === i) ? (
                    <button type="button" aria-expanded={blamed === i} onClick={() => setBlamed(blamed === i ? null : i)}>{caseTexts.choose}</button>
                  ) : null}
                </div>
              </article>
            );
          })}
          {blamed !== null && !c.verdict ? (
            <div className="ct-phrases" ref={intoView}>
              <b>{caseTexts.proof.replace("{name}", c.names[blamed])}</b>
              {c.proofs.map((proof) => (
                <button key={proof} type="button" onClick={() => { accuse(contacts, blamed, proof); onDone(); }}>{proof}</button>
              ))}
              <button type="button" className="ct-more" onClick={() => setBlamed(null)}>{caseTexts.back}</button>
            </div>
          ) : null}
          {c.verdict ? (
            <p className="qc-verdict" role="status">
              {c.verdict === "wrong" ? caseTexts.wrong : `${caseTexts[c.verdict].replace("{sum}", `${paid[c.verdict]} звяков`)}. ${c.file.solved}`}
            </p>
          ) : null}
        </div>
      )}
    </Sheet>
  );
}
