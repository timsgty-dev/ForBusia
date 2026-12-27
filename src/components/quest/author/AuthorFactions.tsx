import { useState, type CSSProperties } from "react";
import { factions, hasNow, isHere, moments, type Faction, type FactionId, type Has } from "../../../config/questFactions";
import { Story } from "../Factions";
import { Portrait } from "../Portrait";
import { Choice, Fold, Part } from "./parts";
import "../../../styles/quest-factions.css";

/**
 * «Фракции» for the author: the whole story, the story at any moment of hers,
 * and the list of what every moment opens.
 */

type View = "full" | "step" | "now" | "list";

const titleOf = (id: string) => moments.find((m) => m.id === id)?.title ?? id;

/** The moments a faction waits for, in the order of the story. */
function momentsOf(faction: Faction) {
  const used = new Set(
    [
      faction.openFrom,
      "found",
      ...faction.pages.flatMap((page) => [page.when, ...page.parts.flatMap((part) => (typeof part === "string" ? [] : [part.when]))]),
      ...faction.people.flatMap((person) => [person.when, person.until, person.unknownFrom]),
      ...faction.questions.flatMap((q) => [q.when, q.until]),
    ].filter(Boolean),
  );
  return moments.filter((m) => used.has(m.id));
}

/** What opens and what goes at one moment, in words. */
function changes(faction: Faction, at: string): string[] {
  return [
    ...(faction.openFrom === at && at !== "start" ? ["появляется сама фракция"] : []),
    ...faction.pages.flatMap((page) => [
      ...(page.when === at && at !== "start" ? [`глава «${page.title}»`] : []),
      ...page.parts.flatMap((part) => (typeof part !== "string" && part.when === at ? [`слова «${part.text}»`] : [])),
    ]),
    ...faction.people.flatMap((person) => [
      ...(person.when === at ? [`${person.name}: портрет`] : []),
      ...(person.unknownFrom === at ? [`${person.name}: силуэт`] : []),
      ...(person.until === at ? [`${person.name} уходит отсюда`] : []),
    ]),
    ...faction.questions.flatMap((q) => [
      ...(q.when === at && at !== "start" ? [`вопрос «${q.text}»`] : []),
      ...(q.until === at ? [`снимается вопрос «${q.text}»`] : []),
    ]),
  ];
}

export function AuthorFactions() {
  const [id, setId] = useState<FactionId>("gnomes");
  const [view, setView] = useState<View>("full");
  const [step, setStep] = useState(0);

  const faction = factions().find((f) => f.id === id)!;
  // a faction that is not there yet has no stages before its first
  const steps = momentsOf(faction).filter((m) => moments.indexOf(m) >= moments.findIndex((o) => o.id === faction.openFrom));
  const at = steps[Math.min(step, steps.length - 1)];
  // everything that stands before the chosen moment in the list has happened too
  const reached: Has = (moment) => moment === "start" || moments.findIndex((m) => m.id === moment) <= moments.indexOf(at);
  const has: Has = view === "step" ? reached : view === "now" ? hasNow : () => true;
  // the whole story names him as he is at the end
  const shown = factions(has).find((f) => f.id === id)!;
  const full = view === "full";

  const note = (moment: string) => (moment === "start" ? null : <mark className="af-when">{titleOf(moment)}</mark>);
  // the words that have just opened lose their marker before his eyes
  const fresh = (mark: string) => view === "step" && shown.pages.some((page) => page.parts.some((part, i) => `${page.id}-${i}` === mark && typeof part !== "string" && part.when === at.id));

  return (
    <>
      <h2>Фракции</h2>
      <Choice
        options={factions(() => true).map((f) => [f.id === "stranger" ? "Незнакомец" : f.title, f.id] as const)}
        value={id}
        onPick={(next) => {
          setId(next);
          setStep(0);
        }}
      />
      <Choice
        options={[
          ["Целиком", "full"],
          ["По этапам", "step"],
          ["Как сейчас", "now"],
          ["Когда что", "list"],
        ] as const}
        value={view}
        onPick={setView}
      />

      {view === "step" ? (
        <div className="af-step">
          <button type="button" disabled={step <= 0} aria-label="Раньше" onClick={() => setStep(step - 1)}>
            ‹
          </button>
          <select value={at.id} aria-label="Этап" onChange={(event) => setStep(steps.findIndex((m) => m.id === event.target.value))}>
            {steps.map((m, i) => (
              <option key={m.id} value={m.id}>
                {i + 1}. {m.title}
              </option>
            ))}
          </select>
          <button type="button" disabled={step >= steps.length - 1} aria-label="Дальше" onClick={() => setStep(step + 1)}>
            ›
          </button>
        </div>
      ) : null}

      {view === "list" ? (
        <div className="author-card">
          {steps.map((m) => {
            const list = changes(faction, m.id);
            return list.length ? (
              <Fold key={m.id} group="af" title={m.title} side={`${hasNow(m.id) ? "✓ " : ""}${list.length}`}>
                <ul className="af-list">
                  {list.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </Fold>
            ) : null;
          })}
        </div>
      ) : (
        <div className={`af-view is-${shown.id}`} style={{ "--fc": shown.color } as CSSProperties}>
          {shown.open || full ? (
            <>
              <article className="fc-story">
                <h3>{shown.story}</h3>
                {shown.pages.map((page) => (
                  <Story key={page.id} page={page} has={has} full={full} note={note} isNew={fresh} />
                ))}
              </article>
              <Part title="Кто здесь">
                <ul className="af-people">
                  {shown.people.map((person) => {
                    const here = full || isHere(person, has);
                    const shadow = !here && person.unknown && !has(person.when) && has(person.unknownFrom ?? "start");
                    if (!here && !shadow) return null;
                    return (
                      <li key={person.id} className={here ? undefined : "is-unknown"}>
                        <span className="fc-photo">
                          <Portrait art={person.art} />
                        </span>
                        <b>{person.name}</b>
                        {full && person.truth ? <span>{person.truth}</span> : null}
                        {person.when === "start" && !person.until ? null : (
                          <small>
                            {person.when === "start" ? "с начала" : titleOf(person.when)}
                            {person.until ? `; уходит, когда ${titleOf(person.until)}` : ""}
                          </small>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </Part>
            </>
          ) : (
            <p className="author-hint">Фракция ещё закрыта. Появится, когда {titleOf(shown.openFrom)}.</p>
          )}
        </div>
      )}
      <p className="author-hint">Только для тебя, её сохранения не меняются. Побочные квесты идут параллельно, поэтому порядок этапов у неё может чуть отличаться.</p>
    </>
  );
}
