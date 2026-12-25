import { useEffect, useState } from "react";
import { bureauCourse } from "../components/quest/BureauLessons";
import { BureauFilm } from "../components/quest/lazyFilms";
import { School } from "../components/quest/school/School";
import { bureauLessons } from "../config/questBureauSchool";
import { hrefFor } from "../hooks/useRoute";
import { bureauSchool, isWelcomeSeen, markWelcomeSeen } from "../lib/bureauWelcome";
import { holdQuestMusic } from "../lib/questMusic";
import { readMarket } from "../storage/questMarket";

/** Replaces this screen: «back» must not lead into the film or the lessons again. */
const leave = (to: "questBureau" | "quest") => window.location.replace(hrefFor({ name: to }));

/**
 * Meeting the Bureau, once, on «Карта» (when: lib/bureauWelcome.ts): the film, then the lessons,
 * then the paper on the Market. A skipped film goes straight to the lessons, a page closed during it starts it again next time; lessons
 * closed halfway go on from the Bureau's own screen. `lesson` — only that one, for the author's menu.
 */
export function QuestBureauWelcomeScreen({ lesson }: { lesson?: string }) {
  const [open] = useState(() => readMarket().told);
  const single = bureauLessons.some(({ id }) => id === lesson);
  const [step, setStep] = useState<"film" | "lessons">(() => (!single && !isWelcomeSeen() ? "film" : "lessons"));
  const [start] = useState(() => (single ? lesson! : (bureauSchool.next() ?? bureauLessons[0].id)));

  useEffect(() => {
    if (!open) leave("quest");
    else if (step === "lessons" && !single) markWelcomeSeen();
  }, [open, step, single]);
  // the film has its own sound
  useEffect(() => (step === "lessons" ? holdQuestMusic() : undefined), [step]);

  if (!open) return null;
  if (step === "film") return <BureauFilm onFinish={() => setStep("lessons")} onClose={() => setStep("lessons")} />;
  return (
    <section className="quest-page is-bureau">
      <School course={bureauCourse} start={start} single={single} onClose={() => leave("questBureau")} />
    </section>
  );
}
