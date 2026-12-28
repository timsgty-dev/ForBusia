import { RebelMark } from "./RebelMark";
import { useState, type CSSProperties, type ReactNode } from "react";
import { factions, hasNow, isBossKnown, isHere, knownIds, type FactionId, type Has, type Page, type Person } from "../../config/questFactions";
import { readNotebook, writeNotebook } from "../../storage/questNotebook";
import { FactionMove } from "./FactionMove";
import type { NoteTask } from "./Notebook";
import { Portrait } from "./Portrait";
import "../../styles/quest-factions.css";

/** How many factions have something she has not seen yet. */
export function factionNews(): number {
  const met = readNotebook().met;
  return factions().filter((faction) => knownIds(faction).some((id) => !met.includes(id))).length;
}

/** Black marker: one strip a word, as long as the word; the word itself is not on the page. */
function Marker({ text }: { text: string }) {
  return (
    <span role="img" aria-label="замазано">
      {text.trim().split(" ").map((word, i, words) => (
        <span key={i}>
          <i className="fc-mark" style={{ width: `${word.length * 0.95}ch` }} />
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}

type StoryProps = {
  page: Page;
  has?: Has;
  isNew: (id: string) => boolean;
  /** For the author: every word is read, and each hidden one says when it opens. */
  full?: boolean;
  note?: (moment: string) => ReactNode;
};

export function Story({ page, has = hasNow, isNew, full, note }: StoryProps) {
  if (!full && !has(page.when)) {
    return (
      <section className="fc-page is-dark">
        <h4>
          <Marker text={page.title} />
        </h4>
        <p>
          <Marker text={page.parts.map((part) => (typeof part === "string" ? part : part.text)).join("")} />
          {note?.(page.when)}
        </p>
      </section>
    );
  }
  return (
    <section className="fc-page">
      <h4>
        {page.title}
        {full && page.when !== "start" ? note?.(page.when) : null}
      </h4>
      <p>
        {page.parts.map((part, i) => {
          if (typeof part === "string") return <span key={i}>{part}</span>;
          const open = has(part.when);
          return (
            <span key={i}>
              {!full && !open ? <Marker text={part.text} /> : <span className={`${isNew(`${page.id}-${i}`) ? "fc-opened" : "fc-open"}${part.when === "found" ? " is-late" : ""}`}>{part.text}</span>}
              {full || !open ? note?.(part.when) : null}
            </span>
          );
        })}
      </p>
    </section>
  );
}

type Props = {
  tasks: NoteTask[];
  /** An open task as the notebook draws it. */
  card: (task: NoteTask) => ReactNode;
  onSeen: () => void;
};

export function Factions({ tasks, card, onSeen }: Props) {
  const list = factions();
  const [picked, setPicked] = useState<FactionId>();
  /** What had been seen before this faction was opened: the rest is «новое». */
  const [met, setMet] = useState(() => readNotebook().met);
  const [moving, setMoving] = useState(false);
  /** The person whose file is pulled out. */
  const [looked, setLooked] = useState<Person>();

  const remember = (ids: string[]) => {
    const before = readNotebook().met;
    writeNotebook({ met: [...new Set([...before, ...ids])] });
    onSeen();
  };

  const faction = list.find(({ id }) => id === picked);
  const tasksOf = (ids: string[]) => tasks.filter((task) => ids.includes(task.id));

  const open = (id: FactionId) => {
    const next = list.find((f) => f.id === id)!;
    const before = readNotebook().met;
    setMet(before);
    setPicked(id);
    if ((id === "stranger" || id === "gnomes") && isBossKnown() && !before.includes("move:reporter")) setMoving(true);
    remember([...knownIds(next), ...tasksOf(next.tasks).filter((t) => t.done).map((t) => `stamp:${t.id}`)]);
  };

  if (!faction) {
    const seen = readNotebook().met;
    return (
      <>
        <h3>Фракции</h3>
        <p className="nb-sub">Кто есть кто и что ты уже раскрыла.</p>
        <ul className="fc-list">
          {list.map((item) => {
            const fresh = knownIds(item).some((id) => !seen.includes(id));
            const faces = item.people.filter((p) => isHere(p, hasNow)).slice(0, 3);
            return (
              <li key={item.id}>
                <button type="button" className={`fc-door is-${item.open ? item.id : "shut"}`} disabled={!item.open} onClick={() => open(item.id)}>
                  <span>
                    <strong>{item.open ? item.title : "???"}</strong>
                    <small>{item.open ? item.story : "Пока ничего не известно"}</small>
                  </span>
                  <span className="fc-faces" aria-hidden="true">
                    {item.open ? faces.map((p) => <Portrait key={p.id} art={p.art} />) : "🔒"}
                  </span>
                  {fresh ? <b className="fc-new">новое</b> : null}
                </button>
              </li>
            );
          })}
        </ul>
      </>
    );
  }

  const isNew = (id: string) => !met.includes(`${faction.id}:${id}`);
  const hidden = faction.pages.flatMap((page) => page.parts.flatMap((part) => (typeof part === "string" ? [] : [hasNow(page.when) && hasNow(part.when)])));
  const opened = hidden.filter(Boolean).length;
  const questions = faction.questions.filter((q) => hasNow(q.when) && !(q.until && hasNow(q.until)));
  const people = faction.people.filter(
    (p) => isHere(p, hasNow) || (p.unknown && !hasNow(p.when) && hasNow(p.unknownFrom ?? "start")),
  );
  const own = tasksOf(faction.tasks);

  return (
    <div className={`fc-file is-${faction.id}`} style={{ "--fc": faction.color } as CSSProperties}>
      <button type="button" className="fc-back" onClick={() => setPicked(undefined)}>
        ← Все фракции
      </button>

      <header className="fc-head">
        <span aria-hidden="true">{faction.emoji}</span>
        <h3>{faction.title}</h3>
        <p>
          Раскрыто {opened} из {hidden.length}
        </p>
        <meter min={0} max={hidden.length} value={opened} aria-label="Сколько раскрыто" />
      </header>

      <article className="fc-story">
        <h3>{faction.story}</h3>
        {faction.pages.map((page) => (
          <Story key={page.id} page={page} isNew={isNew} />
        ))}
        {questions.length ? (
          <ul className="fc-asks">
            {questions.map((q) => (
              <li key={q.id}>{q.text}</li>
            ))}
          </ul>
        ) : null}
      </article>

      <h4 className="fc-title">Кто здесь</h4>
      <ul className="fc-people">
        {people.map((person) => {
          const known = isHere(person, hasNow);
          const body = (
            <>
              <span className="fc-photo">
                <Portrait art={person.art} />
              </span>
              <strong>{known ? person.name : "???"}</strong>
              {known ? null : <small>{person.unknown}</small>}
              {known && person.tag ? <em>{person.tag}</em> : null}
              {known && isNew(person.id) ? <b className="fc-new">новое</b> : null}
            </>
          );
          return (
            <li key={person.id} className={known ? undefined : "is-unknown"}>
              {known ? (
                <button type="button" onClick={() => setLooked(person)}>
                  {body}
                </button>
              ) : (
                <div>{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      {own.length ? (
        <>
          <h4 className="fc-title">Задания</h4>
          <ul className="nb-cards">
            {own.filter((t) => !t.done).map(card)}
            {own
              .filter((t) => t.done)
              .map((task) => {
                const body = (
                  <>
                    <i aria-hidden="true">{task.emoji}</i>
                    <span>
                      <strong>{task.title}</strong>
                      <small>{task.text}</small>
                    </span>
                    <em className={`fc-stamp${met.includes(`stamp:${task.id}`) ? "" : " is-fresh"}`}>Выполнено</em>
                  </>
                );
                return (
                  <li key={task.id} className="fc-done">
                    {task.again ? <a href={task.go.href}>{body}</a> : <div>{body}</div>}
                  </li>
                );
              })}
          </ul>
        </>
      ) : null}

      {looked ? (
        <div className={`fc-look is-${faction.id}`} role="dialog" aria-label={looked.name} onClick={() => setLooked(undefined)}>
          <div>
            <span className="fc-photo">
              <Portrait art={looked.art} />
            </span>
            <h4>{looked.name}</h4>
            <p>{looked.text}</p>
            {looked.truth && hasNow("found") ? <p>{looked.truth}</p> : null}
            {looked.quote && hasNow(looked.quoteFrom ?? "start") ? <blockquote>«{looked.quote}»</blockquote> : null}
            <button type="button" autoFocus>
              Закрыть
            </button>
          </div>
        </div>
      ) : null}

      {moving ? (
        <FactionMove
          onDone={() => {
            setMoving(false);
            remember(["move:reporter"]);
          }}
        />
      ) : null}
      {faction.id === "gnomes" ? <RebelMark place="gnomes" /> : null}
    </div>
  );
}
