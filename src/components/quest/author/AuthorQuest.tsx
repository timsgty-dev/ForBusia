import { useState } from "react";
import { dayText } from "../../../lib/authorCatalog";
import { storyDates } from "../../../lib/authorDates";
import { currentMoment, moments } from "../../../lib/questMoments";
import { Fold, Stages, type Launch } from "./parts";

export const chapters = [...new Set(moments.map(({ chapter }) => chapter))].map((title) => ({
  title,
  start: moments.findIndex((moment) => moment.chapter === title),
  stages: moments.filter((moment) => moment.chapter === title),
}));

/** The board is behind the prologue, so the first moment counts only while it plays. */
export const placeNow = (inPrologue: boolean) => (inPrologue ? 0 : Math.max(currentMoment(), 1));

/** The main quest by chapter; the chapter she is in is open. */
export function AuthorQuest({ inPrologue, launch }: { inPrologue: boolean; launch: Launch }) {
  const [at] = useState(() => placeNow(inPrologue));
  const plans = storyDates();
  return (
    <>
      <h2>Основной квест</h2>
      <div className="author-card">
        {chapters.map(({ title, start, stages }) => {
          const reached = at + 1 - start;
          const isHere = reached > 0 && reached <= stages.length;
          return (
            <Fold
              key={title}
              group="chapters"
              title={title}
              open={isHere}
              side={isHere ? "ты здесь" : reached > 0 ? "✓" : null}
            >
              <Stages stages={stages} current={at - start} onPick={(i) => launch(`main:${stages[i].id}`)} />
            </Fold>
          );
        })}
      </div>
      <p className="author-hint">
        Гномов эти переходы не трогают. Только если вернуться в главу 1 или раньше, они начнутся сначала.
      </p>
      <div className="author-card">
        <Fold group="plans" title="Пока только в сюжете" side={plans.length}>
          <ul className="author-plans">
            {plans.map((date) => (
              <li key={date.id}>
                {date.title}
                <small>
                  {dayText(date.at)}
                  {date.draft ? ", дата предварительная" : null}
                </small>
              </li>
            ))}
          </ul>
        </Fold>
      </div>
    </>
  );
}
