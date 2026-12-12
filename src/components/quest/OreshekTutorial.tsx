import { useState } from "react";
import { questCase, type ShotId } from "../../config/questCase";
import { questMarket } from "../../config/questMarket";
import { navigate } from "../../hooks/useRoute";
import { isMarketDone, isMarketOpen } from "../../lib/questMarket";
import type { CaseStep } from "../../storage/questCase";
import { readMarket } from "../../storage/questMarket";
import { Frame, Message, type Answer } from "./Oreshek";

const t = questCase.tutorial;

type Props = {
  step: CaseStep;
  /** Something went wrong with the last photo. */
  error: string | null;
  onStep: (step: CaseStep) => void;
  onShoot: (shot: ShotId) => void;
};

/** Орешек on the board: shows her around and asks for the first photo. */
export function OreshekTutorial({ step, error, onStep, onShoot }: Props) {
  // after the tutorial he speaks up only when there is a new trail
  const [trail] = useState(() => {
    if (!isMarketOpen()) return null;
    return isMarketDone(readMarket()) ? "finished" : "lead";
  });
  const [open, setOpen] = useState(step !== "done" || trail === "lead");
  const go = (text: string, next: CaseStep): Answer => ({ text, onClick: () => onStep(next) });
  const shoot = (shot: ShotId): Answer => ({ text: t.shoot, onClick: () => onShoot(shot) });
  const toChat: Answer = {
    text: t.toChat,
    onClick: () => {
      onStep("done");
      navigate({ name: "questChats" });
    },
  };

  const steps: Record<CaseStep, { text: string; answers: Answer[] }> = {
    board: { text: t.board, answers: [go(t.boardNext, "hello")] },
    hello: { text: t.hello, answers: [go(t.helloNext, "envelope")] },
    envelope: { text: t.envelope, answers: [shoot("envelope")] },
    useful: { text: t.useful, answers: [go(t.usefulNext, "filed")] },
    filed: { text: t.filed, answers: [go(t.filedNext, "chat")] },
    chat: { text: t.chat, answers: [toChat] },
    done:
      trail === "lead"
        ? {
            text: questMarket.lead,
            answers: [
              { text: questMarket.leadAnswer, onClick: () => navigate({ name: "questMarket" }) },
            ],
          }
        : { text: trail === "finished" ? questMarket.finished : t.wait, answers: [] },
  };
  const { text, answers } = steps[step];

  const close = () => {
    setOpen(false);
    if (step === "chat") onStep("done");
  };

  return (
    <Frame
      className="is-map"
      badge={step === "done" && trail !== "lead" ? undefined : "!"}
      onPoke={() => (open ? close() : setOpen(true))}
      message={
        open ? (
          <Message key={step} answers={answers} onClose={close}>
            <p>{text}</p>
            {error ? <p className="nut-mood">{error}</p> : null}
          </Message>
        ) : null
      }
    />
  );
}
