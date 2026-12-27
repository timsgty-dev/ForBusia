import { useEffect, useState, type CSSProperties } from "react";
import { questChapters } from "../../config/questChapters";
import { siege } from "../../config/questSiege";
import { isBetWaiting } from "../../lib/questTalk";
import { sfxPsst, sfxTap } from "../../lib/sfx";
import { heartbeat, staticBurst } from "../../lib/siege/sound";
import { readTalk, writeTalk } from "../../storage/questTalk";
import { Envelope, NutSays } from "./TalkSteps";
import "../../styles/quest-talk.css";

/** How long she looks at the lantern on the shelf before anything else happens. */
const QUIET_MS = 3000;

type Phase = "quiet" | "bet" | "vow" | "card";

/** The last card: the end of his oath stays in the dark, comes back wrong and falls apart; then the name. */
function Card({ onDone }: { onDone: () => void }) {
  const { label, name } = questChapters[4];
  const word = siege.end.echo;

  useEffect(() => {
    const later = (ms: number, sound: () => void) => window.setTimeout(sound, ms);
    const ids = [later(1900, sfxPsst), later(3500, sfxPsst), later(5300, staticBurst), later(7600, () => heartbeat(0.3)), later(9400, () => heartbeat(0.14))];
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, []);

  return (
    <div className="sg-card">
      <div className="sg-card-echo" aria-hidden="true">
        {[0, 1, 2, 3].map((line) => (
          <p key={line}>
            {[...word].map((letter, i) => (
              <span key={i} style={{ "--i": i, "--fall": `${((i * 37 + line * 23) % 11) - 5}` } as CSSProperties}>
                {letter}
              </span>
            ))}
          </p>
        ))}
      </div>
      <div className="sg-card-name">
        <h2>{name}</h2>
        <p>
          {label} · {siege.end.over.toLowerCase()}
        </p>
      </div>
      <button type="button" className="sg-card-go" onClick={onDone}>
        {siege.end.back}
      </button>
    </div>
  );
}

/** The end of chapter 4: a quiet moment, the sealed bet if she made one, his oath and the title. */
export function SiegeEnd({ onDone }: { onDone: () => void }) {
  const e = siege.end;
  const [phase, setPhase] = useState<Phase>("quiet");
  // the bet is a side task: without it the end goes straight to the oath
  const [bet] = useState(() => (isBetWaiting() ? readTalk().bet : undefined));
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (phase !== "quiet") return;
    const id = window.setTimeout(() => setPhase(bet ? "bet" : "vow"), QUIET_MS);
    return () => window.clearTimeout(id);
  }, [phase, bet]);

  const next = (to: Phase) => {
    sfxTap();
    setPhase(to);
  };

  return (
    <div className={`sg-end is-${phase}`}>
      {phase === "bet" && bet ? (
        <>
          <Envelope
            bet={bet}
            opened={opened}
            onOpen={() => {
              const saved = writeTalk({ opened: true });
              setOpened(saved);
              return saved;
            }}
          />
          {opened ? (
            <button type="button" className="sg-end-go" onClick={() => next("vow")}>
              {e.next}
            </button>
          ) : null}
        </>
      ) : null}
      {phase === "vow" ? (
        <>
          <NutSays text={e.vow} />
          <button
            type="button"
            className="sg-end-go"
            onClick={() => {
              sfxTap();
              setPhase("card");
            }}
          >
            {e.next}
          </button>
        </>
      ) : null}
      {phase === "card" ? <Card onDone={onDone} /> : null}
    </div>
  );
}
