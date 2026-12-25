import { useEffect, useRef, useState, type CSSProperties } from "react";
import { coins } from "../../config/questHQ";
import { markerMeta, type MarkerKind } from "../../config/questMarkers";
import type { Hints } from "../../lib/questNotebookHints";
import { DAILY_BONUS, DAILY_PAY, type Daily } from "../../lib/questDaily";
import type { Nit } from "../../lib/questNit";
import { formatLeft } from "../../lib/questStatus";
import { readNotebook, writeNotebook } from "../../storage/questNotebook";
import { NitPage } from "./NitPage";
import { NotebookScene } from "./NotebookScene";
import { OreshekHints } from "./Oreshek";
import "../../styles/quest-tasks.css";

export type NoteTask = {
  id: string;
  emoji: string;
  title: string;
  text: string;
  done: boolean;
  locked?: boolean;
  /** Done, but she can still come back to it. */
  again?: boolean;
  /** How much time is left: a candle burns beside the task. */
  msLeft?: number | null;
  go: { text: string; href: string };
  /** What Oreshek says when asked about it. */
  hints?: Hints;
  /** The colour of importance, see config/questMarkers. */
  mark: MarkerKind;
};

export type Sticker = { id: string; emoji: string; title: string; text: string; has: boolean };

type Props = {
  /** The main task of the moment; none when there is only waiting left. */
  current?: NoteTask;
  /** The first page: the story so far and one new thing at a time. */
  nit: Nit;
  /** The chapter going on: its picture and the path of its steps. */
  chapter: { index: number; title: string; steps: NoteTask[] };
  /** Everything still to do, the most important first. */
  groups: { title: string; note: string; tasks: NoteTask[] }[];
  /** All chapters of the case: without tasks while still closed. */
  contents: { label: string; name?: string; tasks: NoteTask[] }[];
  sideDone: NoteTask[];
  /** The gnomes have a page of their own. */
  gnomeTasks: NoteTask[];
  gnomes: Sticker[];
  daily: Daily[];
  onPay: (id: string) => void;
  finds: { title: string; items: Sticker[] }[];
};

const PAGES = ["Нить", "Ежедневно", "Дела", "Гномы", "Альбом"];
const PAGE_ICONS = ["🧵", "☀️", "🗂️", "🧙", "📖"];
const PLAN_SIZE = 3;
/** A candle is whole while this much time is left. */
const CANDLE_MS = 3 * 24 * 3_600_000;

function Candle({ msLeft }: { msLeft: number }) {
  const wax = 6 + 26 * Math.min(1, msLeft / CANDLE_MS);
  return (
    <span className="nb-candle" role="img" aria-label={`Осталось ${formatLeft(msLeft)}`}>
      <i />
      <b style={{ height: wax }} />
      <small>{formatLeft(msLeft)}</small>
    </span>
  );
}

function Line({ task, onRemove }: { task: NoteTask; onRemove?: () => void }) {
  const opens = task.done ? task.again : !task.locked;
  const body = (
    <>
      <i aria-hidden="true">{task.done ? "✓" : task.locked ? "🔒" : task.emoji}</i>
      <span>
        <strong>{task.title}</strong>
        <small>{task.text}</small>
      </span>
      {task.msLeft && !task.done ? <Candle msLeft={task.msLeft} /> : null}
    </>
  );
  return (
    <li
      className={`nb-line${task.done ? " is-done" : task.locked ? " is-locked" : ""}`}
      style={{ "--kind": markerMeta[task.locked ? "locked" : task.mark].color } as CSSProperties}
    >
      {opens ? <a href={task.go.href}>{body}</a> : <div>{body}</div>}
      {onRemove ? (
        <button type="button" className="nb-remove" aria-label={`Убрать из плана: ${task.title}`} onClick={onRemove}>
          ✕
        </button>
      ) : null}
    </li>
  );
}

/** The chapter as a path of stamps: what is passed, where she is, what is ahead. */
function Trail({ steps, here }: { steps: NoteTask[]; here?: string }) {
  const [picked, setPicked] = useState<string>();
  const shown = steps.find((step) => step.id === (picked ?? here)) ?? steps[steps.length - 1];
  const passed = steps.filter((step) => step.done).length;
  return (
    <div className="nb-trail">
      <p>
        <b>Путь главы</b>
        <span>
          пройдено {passed} из {steps.length}
        </span>
      </p>
      <ol>
        {steps.map((step) => (
          <li key={step.id} className={step.done ? "is-done" : step.id === here ? "is-here" : step.locked ? "is-locked" : undefined}>
            <button type="button" aria-label={step.title} aria-pressed={shown?.id === step.id} onClick={() => setPicked(step.id)}>
              {step.locked && !step.done ? "🔒" : step.emoji}
            </button>
          </li>
        ))}
      </ol>
      {shown ? (
        <p className="nb-trail-name" aria-live="polite">
          <b>{shown.title}</b> — {shown.done ? "пройдено" : shown.id === here ? "ты здесь" : shown.locked ? "пока закрыто" : "можно идти"}
        </p>
      ) : null}
    </div>
  );
}

type CardProps = { task: NoteTask; planned: boolean; full: boolean; onPlan: () => void; onAsk: () => void };

/** One open task with its buttons named in words. */
function Card({ task, planned, full, onPlan, onAsk }: CardProps) {
  return (
    <li
      className={`nb-card${task.locked ? " is-locked" : ""}`}
      style={{ "--kind": markerMeta[task.locked ? "locked" : task.mark].color } as CSSProperties}
    >
      <i aria-hidden="true">{task.locked ? "🔒" : task.emoji}</i>
      <div>
        <strong>{task.title}</strong>
        <small>{task.text}</small>
      </div>
      {task.msLeft ? <Candle msLeft={task.msLeft} /> : null}
      {task.locked ? null : (
        <p className="nb-buttons">
          <a href={task.go.href}>{task.go.text} →</a>
          <button type="button" aria-pressed={planned} disabled={!planned && full} onClick={onPlan}>
            {planned ? "📌 В плане" : "📎 В план"}
          </button>
          {task.hints ? (
            <button type="button" onClick={onAsk}>
              🌰 Подсказка
            </button>
          ) : null}
        </p>
      )}
    </li>
  );
}

export function Notebook({ current, nit, chapter, groups, contents, sideDone, gnomeTasks, gnomes, daily, onPay, finds }: Props) {
  const open = [...(current ? [current] : []), ...groups.flatMap((group) => group.tasks), ...gnomeTasks];
  const done = [...contents.flatMap((part) => part.tasks), ...sideDone].filter((task) => task.done);

  // taken once: the news and the lines to cross out stay while the notebook is open
  const [start] = useState(() => {
    const state = readNotebook();
    const active = open.filter((task) => !task.locked);
    return {
      plan: state.plan,
      news: state.begun ? active.filter((task) => !state.known.includes(task.id)) : [],
      toCross: state.begun ? done.filter((task) => !state.crossed.includes(task.id)) : [],
      known: [...new Set([...state.known, ...active.map((task) => task.id), ...nit.steps.map(({ id }) => `nit:${id}`)])],
      crossed: state.begun ? state.crossed : done.map((task) => task.id),
    };
  });
  const [plan, setPlan] = useState(start.plan);
  const [crossed, setCrossed] = useState(start.crossed);
  const [page, setPage] = useState(0);
  /** The task Oreshek is asked about. */
  const [asked, setAsked] = useState<string>();
  const book = useRef<HTMLDivElement>(null);
  /** The card pulled out of the deck. */
  const [drawn, setDrawn] = useState<string>();

  useEffect(() => {
    writeNotebook({ begun: true, known: start.known, crossed: start.crossed });
  }, [start]);

  const turn = (name: number) => {
    const el = book.current;
    const to = shown.indexOf(name);
    el?.scrollTo({ left: to * el.clientWidth, behavior: "smooth" });
    setPage(to);
  };
  const cross = (id: string) => {
    const next = [...crossed, id];
    setCrossed(next);
    writeNotebook({ crossed: next });
  };
  const toggle = (id: string) => {
    const next = plan.includes(id) ? plan.filter((x) => x !== id) : [...plan, id];
    setPlan(next);
    writeNotebook({ plan: next });
  };

  const all = [...open, ...done];
  const planned = plan.flatMap((id) => all.find((task) => task.id === id) ?? []);
  const about = open.find((task) => task.id === asked);
  const hints = about?.hints;
  const doable = open.filter((task) => !task.locked);
  const cases = doable.filter((task) => !gnomeTasks.some((g) => g.id === task.id));
  // the main task lives on the first page, so the «Дела» bookmark does not count it
  const listed = cases.filter((task) => task.id !== current?.id);
  // what is already done keeps its line in the plan, but not its place
  const taken = planned.filter((task) => !task.done).length;
  const full = taken >= PLAN_SIZE;
  // the outing is not a duty: it calls only when there are coins to take
  const waiting = daily.filter((d) => !d.paid && (!d.extra || d.have >= d.need)).length;
  const badges = [0, waiting, listed.length, 0, 0];
  // a page with nothing on it yet is not shown: she learns of it when it is needed
  const shown = PAGES.map((_, i) => i).filter((i) => (i === 1 ? daily.length : i === 3 ? gnomes.length : true));
  const at = shown[page] ?? 0;
  const urgent = doable
    .filter((task) => task.msLeft)
    .map((task) => ({ id: task.id, icon: task.emoji, name: task.title, text: task.text, go: task.go, left: formatLeft(task.msLeft!) }));
  const card = (task: NoteTask) => (
    <Card
      key={task.id}
      task={task}
      planned={plan.includes(task.id)}
      full={full}
      onPlan={() => toggle(task.id)}
      onAsk={() => setAsked(task.id)}
    />
  );
  const lucky = doable.find((task) => task.id === drawn);
  const draw = () => {
    const rest = doable.filter((task) => task.id !== drawn);
    setDrawn((rest[Math.floor(Math.random() * rest.length)] ?? doable[0])?.id);
  };

  return (
    <>
      <nav className="nb-tabs" aria-label="Закладки блокнота">
        {shown.map((i) => (
          <button key={PAGES[i]} type="button" aria-current={at === i ? "page" : undefined} onClick={() => turn(i)}>
            <i aria-hidden="true">{PAGE_ICONS[i]}</i>
            {PAGES[i]}
            {badges[i] ? <b>{badges[i]}</b> : null}
          </button>
        ))}
      </nav>

      <div
        className="nb-book"
        ref={book}
        onScroll={(event) =>
          setPage(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))
        }
      >
        <section className="nb-page" aria-label={PAGES[0]}>
          <NitPage nit={nit} current={current} urgent={urgent} onAsk={() => setAsked(current?.id)} />
        </section>

        {daily.length ? (
          <section className="nb-page" aria-label={PAGES[1]}>
            <h3>
              На сегодня
              <span>
                {daily.filter((d) => d.have >= d.need).length} из {daily.length}
              </span>
            </h3>
            <p className="nb-sub">
              Завтра всё начнётся заново. За каждое дело {coins(DAILY_PAY)} в кассу штаба, за все — ещё {DAILY_BONUS}.
            </p>
            {[...new Set(daily.map((item) => item.where))].map((where) => (
              <div key={where}>
                <h4 className="nb-where">{where}</h4>
                <ul className="nb-cards">
                  {daily.filter((item) => item.where === where).map((item) => {
                    const ready = item.have >= item.need;
                    return (
                      <li key={item.id} className={`nb-card nb-day${item.paid ? " is-paid" : ""}`}>
                        <i aria-hidden="true">{item.paid ? "✓" : item.emoji}</i>
                        <div>
                          <strong>{item.title}</strong>
                          <small>{item.text}</small>
                          <span className="nb-dots" role="img" aria-label={`Сделано ${item.have} из ${item.need}`}>
                            {Array.from({ length: item.need }, (_, i) => (
                              <b key={i} className={i < item.have ? "is-lit" : undefined} />
                            ))}
                          </span>
                        </div>
                        <p className="nb-buttons">
                          {item.paid ? (
                            <span>Звяки получены</span>
                          ) : ready ? (
                            <button type="button" className="nb-pay" onClick={() => onPay(item.id)}>
                              🪙 Забрать {coins(DAILY_PAY)}
                            </button>
                          ) : (
                            <a href={item.go.href}>{item.go.text} →</a>
                          )}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>
        ) : null}

        <section className="nb-page" aria-label={PAGES[2]}>
          {start.news.length ? (
            <p className="nb-sticky">
              <b>Пока тебя не было</b>
              {start.news.map((task) => task.title).join(" · ")}
            </p>
          ) : null}
          {start.toCross.length ? (
            <>
              <h3>Поставь штамп</h3>
              <p className="nb-sub">Это уже сделано. Нажми на строчку, и она уйдёт в прошлое.</p>
              <ul className="nb-cross">
                {start.toCross.map((task) => {
                  const struck = crossed.includes(task.id);
                  return (
                    <li key={task.id} className={struck ? "is-struck" : undefined}>
                      <button type="button" disabled={struck} onClick={() => cross(task.id)}>
                        <span>{task.title}</span>
                        <em aria-hidden="true">{struck ? "Сделано" : "Штамп"}</em>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : null}

          <h3>
            План на сегодня<span>{taken} из {PLAN_SIZE}</span>
          </h3>
          {planned.length ? (
            <ul className="nb-lines">
              {planned.map((task) => (
                <Line key={task.id} task={task} onRemove={() => toggle(task.id)} />
              ))}
            </ul>
          ) : (
            <p className="nb-note">{listed.length ? "Выбери ниже до трёх дел кнопкой «В план»." : "Пока тут пусто."}</p>
          )}

          {cases.length > 1 ? (
            <div className="nb-draw">
              {lucky ? (
                <div key={lucky.id} className="nb-lucky" style={{ "--kind": markerMeta[lucky.mark].color } as CSSProperties}>
                  <i aria-hidden="true">{lucky.emoji}</i>
                  <strong>{lucky.title}</strong>
                  <small>{lucky.text}</small>
                  <p className="nb-buttons">
                    <a href={lucky.go.href}>{lucky.go.text} →</a>
                    <button type="button" onClick={draw}>
                      🎲 Другое
                    </button>
                  </p>
                </div>
              ) : (
                <button type="button" className="nb-deck" onClick={draw}>
                  <i aria-hidden="true">🎴</i>
                  <span>
                    <strong>Не знаешь, с чего начать?</strong>
                    Вытяни дело из колоды
                  </span>
                </button>
              )}
            </div>
          ) : null}
          {groups.map((group) =>
            group.tasks.length ? (
              <div key={group.title}>
                <h3>{group.title}</h3>
                <p className="nb-sub">{group.note}</p>
                <ul className="nb-cards">
                  {group.tasks.map(card)}
                </ul>
              </div>
            ) : null,
          )}
          {groups.every((group) => !group.tasks.length) ? (
            <p className="nb-note">
              {current ? "Кроме главного дела, пока ничего. Оно на странице «Нить»." : "Здесь чисто. Новые дела появятся сами."}
            </p>
          ) : null}
        </section>

        {gnomes.length ? (
          <section className="nb-page" aria-label={PAGES[3]}>
              <h3>
                Охота на гномов
                <span>
                  {gnomes.filter((g) => g.has).length} из {gnomes.length}
                </span>
              </h3>
              <p className="nb-sub">Найди каждого в городе, а потом выполни его просьбу.</p>
              <ul className="nb-stickers">
                {gnomes.map((item) => (
                  <li key={item.id} className={item.has ? "is-had" : undefined}>
                    <span aria-hidden="true">{item.has ? item.emoji : "?"}</span>
                    <strong>{item.title}</strong>
                    <small>{item.text}</small>
                  </li>
                ))}
              </ul>
              {gnomeTasks.length ? (
                <>
                  <h3>Кого искать и кому помочь</h3>
                  <ul className="nb-cards">{gnomeTasks.map(card)}</ul>
                </>
              ) : null}
          </section>
        ) : null}

        <section className="nb-page" aria-label={PAGES[4]}>
          {finds.map((shelf) =>
            shelf.items.length ? (
              <div key={shelf.title}>
                <h3>
                  {shelf.title}
                  <span>
                    {shelf.items.filter((item) => item.has).length} из {shelf.items.length}
                  </span>
                </h3>
                <ul className="nb-stickers">
                  {shelf.items.map((item) => (
                    <li key={item.id} className={item.has ? "is-had" : undefined}>
                      <span aria-hidden="true">{item.has ? item.emoji : "?"}</span>
                      <strong>{item.title}</strong>
                      <small>{item.text}</small>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null,
          )}
          <div className="nb-hero">
            <NotebookScene chapter={chapter.index} />
            <span>{chapter.title}</span>
          </div>
          <Trail steps={chapter.steps} here={current?.id} />
          <h3>Оглавление дела</h3>
          {contents.map((part) => {
            const finished = part.tasks.filter((task) => task.done);
            return part.name ? (
              <details key={part.label} className="nb-chapter">
                <summary>
                  <small>{part.label}</small>
                  <strong>«{part.name}»</strong>
                  <span>
                    {finished.length} из {part.tasks.length}
                  </span>
                </summary>
                <ul className="nb-lines">
                  {finished.map((task) => (
                    <Line key={task.id} task={task} />
                  ))}
                </ul>
              </details>
            ) : (
              <p key={part.label} className="nb-chapter is-locked">
                <small>{part.label}</small>
                <strong>· · ·</strong>
                <span aria-hidden="true">🔒</span>
              </p>
            );
          })}
          {sideDone.length ? (
            <>
              <h3>Побочные дела</h3>
              <ul className="nb-lines">
                {sideDone.map((task) => (
                  <Line key={task.id} task={task} />
                ))}
              </ul>
            </>
          ) : null}
        </section>
      </div>

      {asked && hints ? (
        <div className="nb-nut">
          <OreshekHints key={asked} hints={hints} go={about?.go} onLeave={() => setAsked(undefined)} />
        </div>
      ) : null}
    </>
  );
}
