import type { CSSProperties } from "react";
import { ChapterBanner } from "../components/events/ChapterBanner";
import { GiftBanner } from "../components/events/GiftBanner";
import { NewYearBanner } from "../components/events/NewYearBanner";
import { RinkBanner } from "../components/events/RinkBanner";
import { YarnBanner } from "../components/events/YarnBanner";
import { useMysteryPortal } from "../components/events/useMysteryPortal";
import { eventKinds, eventsConfig } from "../config/events";
import type { EventKind, PlannedEvent, ShownEvent } from "../config/events";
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

/**
 * Read-only banner with upcoming events; the list lives in config/events.ts.
 * `only` is for the author's menu: this banner, whatever the day is.
 */
export function EventsScreen({ only }: { only?: ShownEvent }) {
  const nowMs = useTicker(30_000);
  const todayKey = only?.date ?? toDateKey(nowMs);
  const [next, ...later] = only ? [only] : upcomingEvents(nowMs);
  const isNewYear = next?.banner === "newYear";
  const isYarn = next?.banner === "yarn";
  const chapter = next?.newChapter;
  const look = isNewYear
    ? " is-new-year"
    : isYarn
      ? " is-yarn"
      : chapter
        ? ` is-chapter is-${chapter.look}`
        : "";

  return (
    <section
      className={`screen ev-screen${look}`}
      aria-labelledby="ev-title"
    >
      {isNewYear ? <div className="ny-backdrop" aria-hidden="true" /> : null}
      {isYarn ? <div className="ym-backdrop" aria-hidden="true" /> : null}
      {chapter ? <div className="cb-backdrop" aria-hidden="true" /> : null}
      <header className="ev-header">
        <a className="ev-back" href={hrefFor({ name: "home" })} aria-label="Назад">
          ←
        </a>
        <h1 id="ev-title">{eventsConfig.title}</h1>
      </header>

      {chapter ? (
        <ChapterBanner key={chapter.chapter} {...chapter} />
      ) : next && isNewYear ? (
        <NewYearBanner event={next} todayKey={todayKey} />
      ) : next?.banner === "gift" ? (
        <GiftBanner event={next} todayKey={todayKey} />
      ) : next && isYarn ? (
        <YarnBanner event={next} />
      ) : next?.banner === "rink" ? (
        <RinkBanner event={next} todayKey={todayKey} />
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

/** Stars of the mystery card: left %, top %, size px, delay s. */
const stars = [
  [8, 22, 2, 0], [21, 70, 1.5, 1.4], [33, 18, 1.5, 2.3], [47, 78, 2, 0.7],
  [58, 30, 1.5, 1.9], [69, 64, 2.5, 0.3], [79, 16, 1.5, 2.8], [90, 52, 2, 1.1],
];

/** A night-sky card that tells almost nothing: only that something is coming. */
function MysteryEvent({ event }: { event: PlannedEvent }) {
  const { cardRef, open, portal } = useMysteryPortal<HTMLLIElement>();

  return (
    <li ref={cardRef} className="ev-card is-mystery">
      <a
        className="ev-card-link"
        href={hrefFor({ name: "mystery" })}
        aria-label={event.title}
        onClick={open}
      />
      {portal}
      {/* the sky clips itself, so the card never gets wider than it is */}
      <span className="ev-sky" aria-hidden="true">
        <span className="ev-aurora" />
        {stars.map(([left, top, size, delay], i) => (
          <i
            key={i}
            className="ev-star"
            style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${delay}s` }}
          />
        ))}
      </span>
      <span className="ev-day ev-orb" aria-hidden="true">
        <span className="ev-orb-swirl" />
        <strong>?</strong>
      </span>
      <div className="ev-card-text">
        <strong>{event.title}</strong>
        <span>{eventsConfig.soon}</span>
        {event.note ? <span>{event.note}</span> : null}
      </div>
      <span className="ev-card-emoji ev-glint" aria-hidden="true">
        ✦
      </span>
    </li>
  );
}

function LaterEvent({ event, todayKey }: ItemProps) {
  const kind = eventKinds[event.kind];
  if (event.look === "mystery") return <MysteryEvent event={event} />;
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
