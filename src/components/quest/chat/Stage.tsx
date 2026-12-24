import type { ReactNode } from "react";
import { hrefFor } from "../../../hooks/useRoute";
import type { ChatContact } from "../../../config/questChat";
import { wrapName } from "./ChatSheets";
import { Head } from "./Figure";

type Props = {
  /** Whoever is in the room. */
  figure: ReactNode;
  name: string;
  /** Hearts, his state, what is on his mind. */
  children: ReactNode;
  /** Opens what she knows about him. */
  onDossier?: () => void;
  dossierLabel?: string;
  /** The next one who has written to her. */
  next?: ChatContact;
  /** Opens the memo. */
  onHelp?: () => void;
};

/** The top of a talk: his own room, with him in it. */
export function Stage({ figure, name, children, onDossier, dossierLabel, next, onHelp }: Props) {
  return (
    <header className="cs-stage">
      <span className="cs-window" aria-hidden="true" />
      <span className="cs-lamp" aria-hidden="true" />
      <span className="cs-figure">{figure}</span>
      <span className="cs-table" aria-hidden="true" />
      <a className="cs-back" href={hrefFor({ name: "questChats" })} aria-label="К чатам">←</a>
      {onHelp ? <button type="button" className="cs-help" aria-label="Как тут всё устроено" onClick={onHelp}><b>?</b></button> : null}
      <div className="cs-about">
        <h1>{wrapName(name)}</h1>
        {children}
      </div>
      <div className="cs-side">
        {onDossier ? <button type="button" onClick={onDossier}>{dossierLabel}</button> : null}
        {next ? (
          <a href={hrefFor({ name: "questChat", id: next.id })} aria-label={`Ещё написал: ${next.name}`}>
            <Head who={next} size={28} />→
          </a>
        ) : null}
      </div>
    </header>
  );
}
