import { useState } from "react";
import { wishes, wishTiers, type TierId } from "../../../config/questWishes";
import { sfxRustle, sfxSuccess } from "../../../lib/sfx";
import { PaperLantern } from "./WishSky";
import { Ticket } from "./Ticket";
import "../../../styles/quest-wishes.css";

type Props = { wish: (typeof wishes)[number]; bought: number; onKept: () => void; onClose: () => void };

/** The caught lantern lands on the sill; she unfolds the note, and it turns into a ticket. */
export function WishNote({ wish, bought, onKept, onClose }: Props) {
  const [stage, setStage] = useState<"landed" | "open" | "ticket">("landed");
  const tier: TierId = wish.tier;
  if (stage === "ticket") return <Ticket wish={wish} bought={bought} onKept={onKept} onClose={onClose} />;
  return (
    <div className={`wl-note is-${stage}`} role="alertdialog" aria-modal="true" aria-label="Записка из фонарика">
      <p className="wl-kicker">{wishTiers.find((x) => x.id === tier)!.title}</p>
      <div className="wl-arrive">
        <svg viewBox="-60 -60 120 116" aria-hidden="true">
          <PaperLantern tier={tier} />
        </svg>
      </div>
      {stage === "open" ? (
        <>
          <div className="wl-paper">
            <span aria-hidden="true">{wish.emoji}</span>
            <h3>{wish.title}</h3>
            <p>{wish.text}</p>
            <em>Это правда. Я исполню. Т.</em>
          </div>
          {Array.from({ length: 18 }, (_, i) => (
            <i key={i} className="wl-spark" style={{ "--a": `${i * 20}deg`, "--d": `${110 + (i % 3) * 45}px` } as React.CSSProperties} />
          ))}
          <button type="button" className="hq-main" onClick={() => setStage("ticket")}>
            Забрать билет
          </button>
        </>
      ) : (
        <>
          <p>Фонарик у тебя на подоконнике. Внутри записка.</p>
          <button
            type="button"
            className="hq-main"
            onClick={() => {
              sfxRustle();
              sfxSuccess();
              setStage("open");
            }}
          >
            Развернуть записку
          </button>
        </>
      )}
    </div>
  );
}
