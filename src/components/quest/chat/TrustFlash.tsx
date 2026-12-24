import { useEscape } from "../../../hooks/useEscape";
import { rewardOf } from "../../../lib/gnomePerks";
import { Portrait } from "../hq/Sheet";
import "../../../styles/quest-hq.css";
import "../../../styles/quest-trust.css";

/** The points she has just earned or lost, floating under the header. */
export function TrustChip({ change, onDone }: { change: number; onDone: () => void }) {
  return (
    <p className={`qt-chip${change < 0 ? " is-down" : ""}`} role="status" onAnimationEnd={onDone}>
      {change > 0 ? `+${change}` : `−${-change}`} к дружбе
    </p>
  );
}

type SceneProps = { id: string; name: string; color: string; emoji: string; hearts: number; onClose: () => void };

/** A new heart: the gnome jumps and the heart he gave fills up. */
export function HeartScene({ id, name, color, emoji, hearts, onClose }: SceneProps) {
  useEscape(onClose);
  return (
    <div className="qt-scene" role="dialog" aria-modal="true" aria-label={`Новое сердечко: ${name}`} onClick={onClose}>
      <div className="qt-glow" />
      <div className="qt-burst" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ "--i": i } as React.CSSProperties}>♥</i>)}
      </div>
      <div className="qt-gnome"><Portrait color={color} emoji={emoji} /></div>
      <p className="qt-hearts" aria-label={`${hearts} из 5 сердечек`}>
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i} className={i === hearts - 1 ? "is-new" : i < hearts ? "is-full" : undefined}>♥</span>
        ))}
      </p>
      <h2>{name}</h2>
      {rewardOf(id, hearts) ? <p className="qt-reward">Теперь: {rewardOf(id, hearts)}</p> : null}
      <button type="button" autoFocus>Дальше</button>
    </div>
  );
}
