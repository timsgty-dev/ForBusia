import type { CSSProperties } from "react";
import { GiftBanner } from "../components/events/GiftBanner";
import { NewYearBanner } from "../components/events/NewYearBanner";
import { eventKinds, eventsConfig } from "../config/events";
import type { EventKind, PlannedEvent } from "../config/events";
import { hrefFor } from "../hooks/useRoute";
import { useTicker } from "../hooks/useTicker";
import {
  dayNumber,
  daysUntil,
  daysWord,
  formatLongDate,
  formatMonthShort,
  formatUntil,
  toDateKey,
} from "../lib/eventDates";
import { upcomingEvents } from "../lib/upcomingEvents";
import "../styles/events.css";

const kindStyle = (kind: EventKind) =>
  ({ "--ev-tint": kind.tint, "--ev-accent": kind.accent }) as CSSProperties;

/** «18:00 · Hala Stulecia», skipping what is not filled in. */
const details = (event: PlannedEvent) =>
  [event.time, event.place].filter(Boolean).join(" · ");

type ItemProps = { event: PlannedEvent; todayKey: string };

/** Read-only banner with upcoming events; the list lives in config/events.ts. */
export function EventsScreen() {
  const todayKey = toDateKey(useTicker(30_000));
  const [next, ...later] = upcomingEvents(todayKey);
  const isNewYear = next?.banner === "newYear";

  return (
    <section
      className={`screen ev-screen${isNewYear ? " is-new-year" : ""}`}
      aria-labelledby="ev-title"
    >
      {isNewYear ? <div className="ny-backdrop" aria-hidden="true" /> : null}
      <header className="ev-header">
        <a className="ev-back" href={hrefFor({ name: "home" })} aria-label="Назад">
          ←
        </a>
        <h1 id="ev-title">{eventsConfig.title}</h1>
      </header>

      {next && isNewYear ? (
        <NewYearBanner event={next} todayKey={todayKey} />
      ) : next?.banner === "gift" ? (
        <GiftBanner event={next} todayKey={todayKey} />
      ) : next ? (
        <Banner event={next} todayKey={todayKey} />
      ) : (
        <div className="ev-empty">
          <h2>{eventsConfig.emptyTitle}</h2>
          <p>{eventsConfig.emptyText}</p>
        </div>
      )}

      {later.length > 0 ? (
        <section className="ev-later">
          <h2>{eventsConfig.laterLabel}</h2>
          <ul className="ev-list">
            {later.map((event) => (
              <LaterEvent
                key={`${event.date ?? ""}-${event.title}`}
                event={event}
                todayKey={todayKey}
              />
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  );
}

function Banner({ event, todayKey }: ItemProps) {
  const kind = eventKinds[event.kind];
  const days = event.date ? daysUntil(event.date, todayKey) : null;
  return (
    <article className="ev-next" style={kindStyle(kind)}>
      <span className="ev-next-label">{eventsConfig.nextLabel}</span>
      <span className="ev-next-emoji" aria-hidden="true">
        {kind.emoji}
      </span>
      <p className="ev-next-count">
        {days !== null && days > 2 ? (
          <>
            <strong>{days}</strong> {daysWord(days)}
          </>
        ) : (
          <strong className="is-word">
            {days === null ? eventsConfig.soon : formatUntil(days)}
          </strong>
        )}
      </p>
      <h2 className="ev-next-title">{event.title}</h2>
      <p className="ev-next-date">
        {event.date ? formatLongDate(event.date) : eventsConfig.noDate}
      </p>
      {details(event) ? <p className="ev-next-date">{details(event)}</p> : null}
      {event.note ? <p className="ev-next-note">{event.note}</p> : null}
    </article>
  );
}

function LaterEvent({ event, todayKey }: ItemProps) {
  const kind = eventKinds[event.kind];
  return (
    <li className="ev-card" style={kindStyle(kind)}>
      <span className="ev-day">
        {event.date ? (
          <>
            <strong>{dayNumber(event.date)}</strong>
            <small>{formatMonthShort(event.date)}</small>
          </>
        ) : (
          <strong>?</strong>
        )}
      </span>
      <div className="ev-card-text">
        <strong>{event.title}</strong>
        <span>
          {event.date
            ? formatUntil(daysUntil(event.date, todayKey))
            : eventsConfig.soon}
        </span>
        {details(event) ? <span>{details(event)}</span> : null}
        {event.note ? <span>{event.note}</span> : null}
      </div>
      <span className="ev-card-emoji" aria-hidden="true">
        {kind.emoji}
      </span>
    </li>
  );
}
