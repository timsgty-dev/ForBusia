import { Fragment, useState } from "react";
import { questNit as t } from "../../config/questNit";
import type { Nit } from "../../lib/questNit";
import type { NoteTask } from "./Notebook";
import "../../styles/quest-nit.css";

type Side = { id: string; icon: string; name: string; text: string; go: { text: string; href: string }; left?: string; fresh?: boolean };

type Props = {
  nit: Nit;
  current?: NoteTask;
  /** What burns: it goes before the other things. */
  urgent: Side[];
  onAsk: () => void;
};

const SIDE_SIZE = 3;

/** The case at one glance: the goal, what to do now and why, what has happened. */
export function NitPage({ nit, current, urgent, onAsk }: Props) {
  const last = nit.knots.length - 1;
  const [open, setOpen] = useState(last);
  // a find made before its event waits at the end of the thread
  const findsAfter = (i: number) =>
    nit.finds.filter(({ after }) => {
      const at = nit.knots.findIndex(({ id }) => id === after);
      return (at < 0 ? last : at) === i;
    });
  const side: Side[] = [...urgent, ...nit.steps].slice(0, SIDE_SIZE);
  return (
    <>
      <p className="nit-goal">
        {t.goalLabel}: <b>{t.goal.toLowerCase()}</b>
      </p>

      <div className={`nit-now${current ? "" : " is-quiet"}`}>
        <p className="nb-label">{t.now}</p>
        <h2>{current?.title ?? t.wait.title}</h2>
        <p>{current?.text ?? t.wait.text}</p>
        {current && nit.why ? (
          <p className="nit-why">
            <b>Зачем:</b> {nit.why}
          </p>
        ) : null}
        {current ? (
          <a className="nb-go" href={current.go.href}>
            {current.go.text} →
          </a>
        ) : null}
        {current?.hints ? (
          <button type="button" className="nit-ask" onClick={onAsk}>
            🌰 Не знаю как
          </button>
        ) : null}
      </div>

      {nit.knots.length ? (
        <>
          <h3>{t.past}</h3>
          <ol className="nit-thread">
            {nit.knots.map((knot, i) => (
              <Fragment key={knot.id}>
                <li className={i === open ? "is-open" : undefined}>
                  <button type="button" aria-expanded={i === open} onClick={() => setOpen(i === open ? -1 : i)}>
                    <i aria-hidden="true">{knot.icon}</i>
                    <span>
                      <b>{knot.name}.</b> {i === open ? knot.full : knot.short}
                    </span>
                  </button>
                </li>
                {findsAfter(i).map((find) => (
                  <li key={find.name} className="nit-find">
                    <i aria-hidden="true">{find.icon}</i>
                    <span>
                      <b>{find.name}.</b> {find.text}
                    </span>
                  </li>
                ))}
              </Fragment>
            ))}
            <li className="nit-more">
              <i aria-hidden="true">…</i>
              <span>{t.more}</span>
            </li>
          </ol>
        </>
      ) : (
        <p className="nb-note">{t.start}</p>
      )}

      {side.length ? (
        <>
          <h3>
            {t.side}
            <span>{t.sideNote}</span>
          </h3>
          <ul className="nit-side">
            {side.map((item) => (
              <li key={item.id}>
                <a href={item.go.href} aria-label={`${item.name}. ${item.text} ${item.go.text}`}>
                  <i aria-hidden="true">{item.icon}</i>
                  <span>
                    <b>{item.name}</b>
                    {item.fresh ? <em>{t.fresh}</em> : null}
                    {item.left ? <em className="is-hot">{item.left}</em> : null}
                    <small>{item.text}</small>
                  </span>
                  <u aria-hidden="true">→</u>
                </a>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}
