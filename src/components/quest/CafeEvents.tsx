import { useEffect, useState } from "react";
import { questCafe as t, type CafeEventId } from "../../config/questCafe";
import { useWakeLock } from "../../hooks/useWakeLock";
import { sfxBubble, sfxChime, sfxSelect, sfxTap, sfxThud } from "../../lib/sfx";
import type { Score } from "../../storage/questCafe";
import { Card, Go, useCountdown } from "./CafeSteps";

type Props = {
  /** The event is over, with what each has won in it. */
  onDone: (won?: Score) => void;
};

type EventProps = Props & { id: CafeEventId; onShoot: () => void; busy: boolean };

/** What the phone asks for during the stakeout: a glance at it, then eyes on the room. */
export function CafeEvent({ id, onDone, onShoot, busy }: EventProps) {
  switch (id) {
    case "door":
      return <Door title={t.door.title} onDone={onDone} />;
    case "rematch":
      return <Door title={t.door.again} onDone={onDone} />;
    case "memory":
      return <Memory onDone={onDone} />;
    case "life":
      return <Life onDone={onDone} />;
    case "alarm":
      return <Alarm onDone={onDone} />;
    case "sketch":
      return <Sketch onShoot={onShoot} busy={busy} />;
  }
}

function ScoreLine({ score }: { score: Score }) {
  return (
    <p className="cf-big">
      {score.her} : {score.tim}
    </p>
  );
}

/* ---------- who comes in next ---------- */

/** For every trait: its left or right side, null — not chosen yet. */
type Picks = (0 | 1 | null)[];

const NO_PICKS: Picks = t.door.traits.map(() => null);

function Traits({ picks, onPick }: { picks: Picks; onPick: (picks: Picks) => void }) {
  return (
    <div className="cf-traits">
      {t.door.traits.map((pair, row) => (
        <div key={pair[0]}>
          {([0, 1] as const).map((side) => (
            <button
              key={side}
              type="button"
              aria-pressed={picks[row] === side}
              onClick={() => {
                sfxTap();
                onPick(picks.map((old, i) => (i === row ? side : old)));
              }}
            >
              {pair[side]}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

function Door({ title, onDone }: Props & { title: string }) {
  const d = t.door;
  const [step, setStep] = useState<"her" | "tim" | "truth" | "end">("her");
  const [bets, setBets] = useState<Picks[]>([]);
  const [picks, setPicks] = useState<Picks>(NO_PICKS);
  const ready = picks.every((pick) => pick !== null);

  if (step === "end") {
    const [her, tim] = bets.map((bet) => bet.filter((pick, i) => pick === picks[i]).length);
    return (
      <Card title={title}>
        <ScoreLine score={{ her, tim }} />
        <p>{her > tim ? d.her : her < tim ? d.tim : d.draw}</p>
        <p className="cf-note">{d.end}</p>
        <Go onClick={() => onDone({ her, tim })}>{t.watch.back}</Go>
      </Card>
    );
  }

  const isTruth = step === "truth";
  const next = () => {
    if (isTruth) {
      sfxChime();
      setStep("end");
      return;
    }
    sfxSelect();
    setBets([...bets, picks]);
    setPicks(NO_PICKS);
    setStep(step === "her" ? "tim" : "truth");
  };
  return (
    <Card title={isTruth ? d.wait : title}>
      {step === "her" ? <p>{d.text}</p> : null}
      {isTruth ? (
        <p>{d.waitText}</p>
      ) : (
        <p className="cf-who">{step === "her" ? t.players.her : t.pass}</p>
      )}
      <Traits picks={picks} onPick={setPicks} />
      <Go disabled={!ready} onClick={next}>
        {isTruth ? d.truth : d.bet}
      </Go>
    </Card>
  );
}

/* ---------- the memory of a detective ---------- */

function Memory({ onDone }: Props) {
  const m = t.memory;
  const [player, setPlayer] = useState<"her" | "tim" | null>("her");
  /** null — the eyes are not closed yet. */
  const [index, setIndex] = useState<number | null>(null);
  const [score, setScore] = useState<Score>({ her: 0, tim: 0 });

  if (!player) {
    return (
      <Card title={m.title}>
        <ScoreLine score={score} />
        <p>{m.result.replace("{her}", String(score.her)).replace("{tim}", String(score.tim))}</p>
        <p className="cf-note">{m.end}</p>
        <Go onClick={() => onDone(score)}>{t.watch.back}</Go>
      </Card>
    );
  }
  if (index === null) {
    return (
      <Card title={m.title}>
        <p>{player === "her" ? m.ruleHer : m.ruleTim}</p>
        <p className="cf-who">{player === "her" ? t.pass : t.passBack}</p>
        <Go onClick={() => setIndex(0)}>{m.start}</Go>
      </Card>
    );
  }
  const questions = m.questions[player];
  const answer = (isRight: boolean) => {
    if (isRight) {
      sfxBubble();
      setScore({ ...score, [player]: score[player] + 1 });
    } else sfxTap();
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      return;
    }
    setPlayer(player === "her" ? "tim" : null);
    setIndex(null);
  };
  return (
    <Card title={`${index + 1} из ${questions.length}`}>
      <p className="cf-question">{questions[index]}</p>
      <div className="cf-two">
        <Go onClick={() => answer(true)}>{m.right}</Go>
        <Go quiet onClick={() => answer(false)}>
          {m.wrong}
        </Go>
      </div>
    </Card>
  );
}

/* ---------- the secret life of a visitor ---------- */

function Life({ onDone }: Props) {
  const l = t.life;
  const [step, setStep] = useState<"pick" | "think" | "same" | "differ">("pick");
  const left = useCountdown(l.seconds, step === "think");
  useWakeLock(step === "think");

  if (step === "pick") {
    return (
      <Card title={l.title}>
        <p>{l.text}</p>
        <Go onClick={() => setStep("think")}>{l.start}</Go>
      </Card>
    );
  }
  if (step === "think") {
    return (
      <Card title={l.title}>
        <ul className="cf-prompts">
          {l.prompts.map((prompt) => (
            <li key={prompt}>{prompt}</li>
          ))}
        </ul>
        {left ? (
          <p className="cf-big" role="timer">
            {left}
          </p>
        ) : (
          <>
            <p>{l.compare}</p>
            <div className="cf-two">
              <Go onClick={() => setStep("same")}>{l.same}</Go>
              <Go quiet onClick={() => setStep("differ")}>
                {l.differ}
              </Go>
            </div>
          </>
        )}
      </Card>
    );
  }
  return (
    <Card title={l.title}>
      <p>{step === "same" ? l.sameEnd : l.differEnd}</p>
      <Go onClick={() => onDone()}>{t.watch.back}</Go>
    </Card>
  );
}

/* ---------- the false alarm ---------- */

/** «Не оборачивайся» stays this long before the countdown. */
const WARNING_MS = 2600;

function Alarm({ onDone }: Props) {
  const a = t.alarm;
  const [looking, setLooking] = useState(false);
  const left = useCountdown(a.seconds, looking);
  const over = left === 0;

  useEffect(() => {
    sfxThud();
    const id = window.setTimeout(() => setLooking(true), WARNING_MS);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div className={`cf-alarm${over ? " is-over" : ""}`} role="dialog" aria-modal="true" aria-label={a.title}>
      <p role="status">{over ? a.end : looking ? a.door : a.title}</p>
      {looking && !over ? <b>{left}</b> : null}
      {over ? (
        <Go quiet onClick={() => onDone()}>
          {t.watch.back}
        </Go>
      ) : null}
    </div>
  );
}

/* ---------- the portrait without a face ---------- */

function Sketch({ onShoot, busy }: { onShoot: () => void; busy: boolean }) {
  const s = t.sketch;
  const [drawing, setDrawing] = useState(false);
  const left = useCountdown(s.seconds, drawing);
  const over = left === 0;
  useWakeLock(drawing && !over);
  useEffect(() => {
    if (over) sfxChime();
  }, [over]);

  if (!drawing) {
    return (
      <Card title={s.title}>
        <p>{s.text}</p>
        <Go onClick={() => setDrawing(true)}>{s.start}</Go>
      </Card>
    );
  }
  return (
    <Card title={s.title}>
      {over ? (
        <>
          <p>{s.over}</p>
          <Go disabled={busy} onClick={onShoot}>
            {s.shoot}
          </Go>
        </>
      ) : (
        <p className="cf-big" role="timer">
          {left}
        </p>
      )}
    </Card>
  );
}
