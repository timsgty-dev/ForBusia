import type { CSSProperties } from "react";
import { questBureau } from "../../../config/questBureau";
import { raidTexts } from "../../../config/questRaids";
import { cityTexts, floatMeta, hasBalloons } from "../../../config/questCity";
import { questConfig } from "../../../config/quest";
import { gnomeTexts } from "../../../config/questGnomes";
import { markerMeta } from "../../../config/questMarkers";
import { hrefFor } from "../../../hooks/useRoute";
import { rideHref } from "../../../lib/rideHref";
import { districtStatus, isBureauOpen } from "../../../lib/questBureau";
import { formatLeft, pinEmoji, type PointStatus } from "../../../lib/questStatus";
import { OreshekHints } from "../Oreshek";
import { QuestPinIcon } from "../QuestPin";
import { GNOME_TOP, gnome, hiddenGnome } from "./art";

type Props = {
  status: PointStatus;
  /** Met by a photo and a game, not by a button «Выполнено». */
  isGnome: boolean;
  onMeet: () => void;
  onToggle: () => void;
  onClose: () => void;
};

/** The card of one place: what it is, whether to go there at all, and the way into its task. */
export function PlaceSheet({ status, isGnome, onMeet, onToggle, onClose }: Props) {
  const { point, kind, done, expired, msLeft } = status;
  const meta = markerMeta[done ? "archive" : kind];
  const locked = kind === "locked";
  /** His district is under the Bureau. */
  const grey = isGnome && point.district && isBureauOpen() ? districtStatus(point.id) : "free";
  const isHQ = point.opens === "questIdeas";
  const chat = point.contactId && !locked && (!isGnome || done);
  return (
    <div className="quest-sheet-backdrop" onClick={onClose}>
      <div className="quest-sheet ct-sheet" role="dialog" aria-modal="true" aria-labelledby="quest-sheet-title" onClick={(event) => event.stopPropagation()}>
        {point.hints && !locked && kind !== "archive" ? <OreshekHints key={point.id} hints={point.hints} /> : null}
        {isGnome && point.color ? (
          <svg className="ct-sheet-gnome" viewBox={`-16 ${-GNOME_TOP - 2} 32 ${GNOME_TOP + 7}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: done ? gnome(point.color) : hiddenGnome(meta.color) }} />
        ) : isHQ ? null : (
          <QuestPinIcon kind={kind} emoji={pinEmoji(point)} size={52} />
        )}
        {isHQ ? null : (
          <span className="quest-kind-chip" style={{ "--pin": done ? markerMeta.archive.color : meta.color } as CSSProperties}>
            {done ? "Сделано" : meta.label}
          </span>
        )}
        <h2 id="quest-sheet-title">{point.title}</h2>
        <p className={`ct-where${point.float ? " is-float" : ""}`}>
          <span aria-hidden="true">{!point.float ? "📍" : hasBalloons(point.float) ? "🎈" : point.float === "ride" ? "🚋" : point.note ? "📱" : "⛔"}</span>
          {point.note ?? (point.float ? floatMeta[point.float].note : cityTexts.real)}
        </p>
        {point.near ? <p className="ct-near">{cityTexts.near} {point.near}.</p> : null}
        <p>{locked && msLeft !== null ? `🔒 Откроется через ${formatLeft(msLeft)}` : point.task}</p>
        {kind === "urgent" && msLeft !== null ? <p className="quest-sheet-note is-urgent">⏰ Осталось {formatLeft(msLeft)}</p> : null}
        {expired ? <p className="quest-sheet-note">⌛ Срок вышел — задание в архиве</p> : null}

        {grey === "free" ? null : (
          <>
            <p className="quest-sheet-note">{raidTexts.status[grey]}</p>
            {grey === "later" ? null : (
              <a className="quest-task-go quest-sheet-go" href={hrefFor({ name: "questBureau", id: point.id })}>
                {questBureau.map.toDistrict}
              </a>
            )}
          </>
        )}
        {isGnome && !done ? (
          <button type="button" className="quest-sheet-done" onClick={onMeet}>
            {gnomeTexts.found}
          </button>
        ) : null}
        {chat ? (
          <a className="quest-sheet-chat" href={hrefFor({ name: "questChat", id: point.contactId! })}>
            {questConfig.chatLabel}
          </a>
        ) : null}
        {point.opens ? (
          <a className="quest-task-go quest-sheet-go" href={hrefFor(point.opens === "questBureau" ? { name: point.opens, id: point.opensId } : { name: point.opens })}>
            {point.opensLabel}
          </a>
        ) : isGnome || locked || expired || point.idle ? null : (
          <button type="button" className="quest-sheet-done" onClick={onToggle}>
            {done ? questConfig.undoLabel : questConfig.doneLabel}
          </button>
        )}
        {!point.float && !done && !locked ? (
          <div className="ct-sheet-way">
            <a href={rideHref(point)} target="_blank" rel="noreferrer">
              {cityTexts.ride}
            </a>
          </div>
        ) : null}
        <button type="button" className="quest-sheet-close" onClick={onClose}>
          {questConfig.closeLabel}
        </button>
      </div>
    </div>
  );
}
