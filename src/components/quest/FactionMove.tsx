import "../../styles/quest-factions.css";

/** Once, after «Гномы гадают»: the Reporter's card is torn off the gnomes and pinned to the boss. */
export function FactionMove({ onDone }: { onDone: () => void }) {
  return (
    <div className="fc-move" role="dialog" aria-label="Репортёр переходит к боссу">
      <div className="fc-move-stage">
        <div className="fc-move-box is-from">
          <span aria-hidden="true">🧙</span>Гномы
          <em>ушёл к боссу</em>
        </div>
        <div className="fc-move-card" aria-hidden="true">
          <i />
          <span>📰</span>Репортёр
        </div>
        <div className="fc-move-box is-to">
          <span aria-hidden="true">🕵️</span>Люди босса
        </div>
      </div>
      <p>Репортёр всё это время был не только гномом.</p>
      <button type="button" onClick={onDone}>
        Дальше
      </button>
    </div>
  );
}
