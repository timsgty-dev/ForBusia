import { useEffect, useState } from "react";
import { questCase, type ShotId } from "../../config/questCase";
import { chapterTitle } from "../../config/questChapters";
import { questMarket } from "../../config/questMarket";
import { questCafe } from "../../config/questCafe";
import { questCinema } from "../../config/questCinema";
import { questPaper } from "../../config/questPaper";
import { questTram } from "../../config/questTram";
import { questYadviga } from "../../config/questYadviga";
import { navigate } from "../../hooks/useRoute";
import { useTicker } from "../../hooks/useTicker";
import { isMarketDone, isMarketOpen } from "../../lib/questMarket";
import { chapterCall, isCafeOpen } from "../../lib/questCafe";
import { isCinemaOpen } from "../../lib/questCinema";
import { filmCall } from "../../lib/questFilm";
import { talkCall } from "../../lib/questTalk";
import { isPaperOpen } from "../../lib/questPaper";
import { isTramMissed } from "../../lib/questTram";
import type { CaseStep } from "../../storage/questCase";
import { readMarket } from "../../storage/questMarket";
import { readPaper } from "../../storage/questPaper";
import { readTram } from "../../storage/questTram";
import { readYadviga } from "../../storage/questYadviga";
import { Frame, Message, type Answer } from "./Oreshek";

const t = questCase.tutorial;

type Props = {
  step: CaseStep;
  /** Something went wrong with the last photo. */
  error: string | null;
  onStep: (step: CaseStep) => void;
  onShoot: (shot: ShotId) => void;
};

/** chapter: the trail belongs to this chapter, its name is shown above the words. */
type Trail = { text: string; answer?: Answer; quiet?: boolean; chapter?: number };

/** A new trail opens by itself; a quiet reminder waits for a poke. */
function paperTrail(): Trail {
  const { started, sent, filmSeen, received, pinned } = readPaper();
  const go = (text: string): Answer => ({ text, onClick: () => navigate({ name: "questPaper" }) });
  if (pinned) {
    const go = (text: string, name: "questTram" | "questYadviga" | "questFilm" | "questTalk"): Answer => ({
      text,
      onClick: () => navigate({ name }),
    });
    // those with a last day come first
    const tram = readTram();
    if (!tram.endedAt && !isTramMissed(tram)) {
      return { text: questTram.nut, answer: go(questTram.nutAnswer, "questTram"), quiet: true };
    }
    const talk = talkCall();
    if (talk) return { text: talk.text, answer: go(talk.answer, "questTalk"), quiet: talk.quiet };
    const film = filmCall();
    if (film) return { text: film.text, answer: go(film.answer, "questFilm"), quiet: film.quiet };
    if (!readYadviga().bakedAt) {
      return { text: questYadviga.nut, answer: go(questYadviga.nutAnswer, "questYadviga"), quiet: true };
    }
    // cafeCall is silent by now: the chapter is either shut or done
    if (isCafeOpen()) return { text: questCafe.nut.finished };
    return { text: isCinemaOpen() ? questCinema.nut.finished : questPaper.finished };
  }
  if (sent && !filmSeen) return { text: questPaper.peekNut, answer: go(questPaper.peekAnswer) };
  if (received) return { text: questPaper.back, answer: go(questPaper.backAnswer) };
  if (sent) return { text: questPaper.waiting, quiet: true };
  if (started) {
    return { text: questPaper.unfinished, answer: go(questPaper.unfinishedAnswer), quiet: true };
  }
  return { text: questPaper.lead, answer: go(questPaper.leadAnswer), chapter: 2 };
}

/** What he says after the tutorial; with an answer it is a new trail. */
function currentTrail(): Trail {
  // a new chapter comes before everything left over from the old ones
  const call = chapterCall();
  if (call) {
    return {
      text: call.text,
      answer: { text: call.answer, onClick: () => navigate(call.route) },
      chapter: call.chapter,
    };
  }
  if (isPaperOpen()) return paperTrail();
  if (!isMarketOpen()) return { text: t.wait };
  if (isMarketDone(readMarket())) return { text: questMarket.finished };
  return {
    text: questMarket.lead,
    answer: { text: questMarket.leadAnswer, onClick: () => navigate({ name: "questMarket" }) },
    chapter: 1,
  };
}

/** Орешек on the board: shows her around and asks for the first photo. */
export function OreshekTutorial({ step, error, onStep, onShoot }: Props) {
  // after the tutorial he speaks up only when there is a new trail
  const [trail, setTrail] = useState(currentTrail);
  const [open, setOpen] = useState(step !== "done" || Boolean(trail.answer && !trail.quiet));
  const [paperOpen, setPaperOpen] = useState(isPaperOpen);
  const [cinemaOpen, setCinemaOpen] = useState(isCinemaOpen);
  const [cafeOpen, setCafeOpen] = useState(isCafeOpen);
  const nowMs = useTicker(15_000);
  useEffect(() => {
    // the letter, or the next chapter, has come while she was looking at the board
    const paperCame = !paperOpen && isPaperOpen();
    const cinemaCame = !cinemaOpen && isCinemaOpen();
    const cafeCame = !cafeOpen && isCafeOpen();
    if (!paperCame && !cinemaCame && !cafeCame) return;
    setPaperOpen(isPaperOpen());
    setCinemaOpen(isCinemaOpen());
    setCafeOpen(isCafeOpen());
    setTrail(currentTrail());
    setOpen(true);
  }, [nowMs, paperOpen, cinemaOpen, cafeOpen]);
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
    done: { text: trail.text, answers: trail.answer ? [trail.answer] : [] },
  };
  const { text, answers } = steps[step];

  const close = () => {
    setOpen(false);
    if (step === "chat") onStep("done");
  };

  return (
    <Frame
      className="is-map"
      badge={step === "done" && (!trail.answer || trail.quiet) ? undefined : "!"}
      onPoke={() => (open ? close() : setOpen(true))}
      message={
        open ? (
          <Message key={step} answers={answers} onClose={close}>
            {step === "done" && trail.chapter !== undefined ? (
              <p className="nut-chapter">{chapterTitle(trail.chapter)}</p>
            ) : null}
            <p>{text}</p>
            {error ? <p className="nut-mood">{error}</p> : null}
          </Message>
        ) : null
      }
    />
  );
}
