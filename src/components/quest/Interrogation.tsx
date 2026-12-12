import { useEffect, useState } from "react";
import { interrogation as t, type InterrogationScene } from "../../config/questMarket";
import { sfxLampOn, sfxTick } from "../../lib/sfx";
import type { MarketState } from "../../storage/questMarket";
import { InterrogationArt } from "./InterrogationArt";

type Exchange = { ask?: string; reply: string[] };
type Stage = "talk" | "last" | "friends";

type Props = {
  market: MarketState;
  onSave: (change: Partial<MarketState>) => void;
  onClose: () => void;
};

const LINE_MS = 1100;

/** The gnome under the lamp: he dodges every question, then names his friends. */
export function Interrogation({ market, onSave, onClose }: Props) {
  // a chosen place stays chosen if she leaves in the middle
  const [scene, setScene] = useState(market.scene);
  const [exchange, setExchange] = useState<Exchange>({
    reply: market.scene ? t.opening[market.scene] : [],
  });
  const [shown, setShown] = useState(1);
  const [stage, setStage] = useState<Stage>("talk");

  useEffect(() => {
    if (!scene || shown >= exchange.reply.length) return;
    const timer = window.setTimeout(() => {
      sfxTick();
      setShown(shown + 1);
    }, LINE_MS);
    return () => window.clearTimeout(timer);
  }, [scene, exchange, shown]);

  const say = (next: Exchange) => {
    setExchange(next);
    setShown(1);
  };

  const choose = (id: InterrogationScene) => {
    sfxLampOn();
    setScene(id);
    say({ reply: t.opening[id] });
    onSave({ scene: id });
  };

  if (!scene) {
    return (
      <div className="in-screen in-choose" role="dialog" aria-modal="true" aria-labelledby="in-title">
        <button type="button" className="in-close" aria-label="Закрыть" onClick={onClose}>
          ✕
        </button>
        <h2 id="in-title">{t.choose}</h2>
        {t.scenes.map((s) => (
          <button key={s.id} type="button" className="in-place" onClick={() => choose(s.id)}>
            <InterrogationArt scene={s.id} withGnome={false} />
            <span>
              <strong>{s.title}</strong>
              {s.text}
            </span>
          </button>
        ))}
      </div>
    );
  }

  const left = t.talk.filter(
    (line) => (!line.scene || line.scene === scene) && !market.asked.includes(line.id),
  );
  const tired = market.asked.length >= t.askBeforeEnd || left.length === 0;
  const finished = shown >= exchange.reply.length;

  let answers: { text: string; onClick: () => void }[];
  if (stage === "friends") {
    answers = [{ text: t.release, onClick: onClose }];
  } else if (stage === "last") {
    answers = [
      {
        text: t.friends.ask,
        onClick: () => {
          setStage("friends");
          say(t.friends);
          onSave({ told: true });
        },
      },
    ];
  } else if (tired) {
    answers = [
      {
        text: t.last.ask,
        onClick: () => {
          setStage("last");
          say(t.last);
        },
      },
    ];
  } else {
    answers = left.slice(0, 3).map((line) => ({
      text: line.ask,
      onClick: () => {
        say(line);
        onSave({ asked: [...market.asked, line.id] });
      },
    }));
  }

  return (
    <div className="in-screen" role="dialog" aria-modal="true" aria-label="Допрос">
      <InterrogationArt scene={scene} />
      {market.photos.gnome ? (
        <img className="in-photo" src={market.photos.gnome} alt="Твой снимок свидетеля" />
      ) : null}
      <button type="button" className="in-close" aria-label="Выйти из допроса" onClick={onClose}>
        ✕
      </button>
      <div className="in-talk">
        <div className="in-lines" aria-live="polite">
          {exchange.ask ? <p className="in-ask">{exchange.ask}</p> : null}
          <strong>{t.witness}</strong>
          {exchange.reply.slice(0, shown).map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <div className="in-answers">
          {answers.map(({ text, onClick }) => (
            <button key={text} type="button" disabled={!finished} onClick={onClick}>
              {text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
