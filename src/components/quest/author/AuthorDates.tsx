import { useState } from "react";
import { appConfig } from "../../../config/app";
import { dayText } from "../../../lib/authorCatalog";
import { isClockMoved, realNow } from "../../../lib/authorClock";
import { authorDates, kindOf, type AuthorDate, type DateKind } from "../../../lib/authorDates";
import type { Launch } from "./parts";

export const format = (at: number, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("ru", { timeZone: appConfig.timeZone, ...options }).format(at);

export const hourOf = (at: number) => format(at, { hour: "2-digit", minute: "2-digit" });

/** 2027-01-04, by the clock of Wrocław. */
const dayKey = (at: number) => new Intl.DateTimeFormat("sv", { timeZone: appConfig.timeZone }).format(at);

/** The dates that can be visited, and the last of them that has come. */
export function visited(dates: AuthorDate[]) {
  const open = dates.filter((date) => date.hash);
  const now = Date.now();
  const index = isClockMoved() ? open.filter((date) => date.at <= now).length - 1 : -1;
  return { open, index };
}

function leftText(from: string, to: string) {
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
  if (days <= 0) return "сегодня";
  if (days === 1) return "завтра";
  const form = new Intl.PluralRules("ru").select(days);
  return `через ${days} ${form === "one" ? "день" : form === "few" ? "дня" : "дней"}`;
}

/** A day with several things in it takes the colour of the first of these. */
const kinds: { kind: DateKind; name: string }[] = [
  { kind: "limited", name: "есть срок" },
  { kind: "main", name: "главное" },
  { kind: "side", name: "дополнительное" },
  { kind: "other", name: "вне квеста" },
];
const kindsOf = (dates: AuthorDate[]) => kinds.filter(({ kind }) => dates.some((date) => kindOf(date) === kind));

type MonthProps = {
  /** 2027-01 */
  month: string;
  dates: AuthorDate[];
  day: string | null;
  onDay: (day: string | null) => void;
};

/** One month as on the wall: a coloured day leaves only its own events in the list. */
function MonthGrid({ month, dates, day, onDay }: MonthProps) {
  const [year, number] = month.split("-").map(Number);
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  // Monday comes first
  const skip = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7;
  const now = dayKey(Date.now());

  return (
    <div className="author-month">
      {["пн", "вт", "ср", "чт", "пт", "сб", "вс"].map((name) => (
        <small key={name} aria-hidden="true">
          {name}
        </small>
      ))}
      {Array.from({ length }, (_, i) => {
        const key = `${month}-${String(i + 1).padStart(2, "0")}`;
        const here = dates.filter((date) => dayKey(date.at) === key);
        const style = i === 0 ? { gridColumnStart: skip + 1 } : undefined;
        const current = key === now ? "date" : undefined;
        if (!here.length) {
          return (
            <span key={key} style={style} aria-current={current}>
              {i + 1}
            </span>
          );
        }
        return (
          <button
            key={key}
            type="button"
            style={style}
            className={`is-${kindsOf(here)[0].kind}${here.every((date) => !date.hash) ? " is-plan" : ""}`}
            aria-current={current}
            aria-pressed={day === key}
            aria-label={`${dayText(here[0].at)}: ${here.map(({ title }) => title).join(", ")}`}
            onClick={() => onDay(day === key ? null : key)}
          >
            {i + 1}
          </button>
        );
      })}
    </div>
  );
}

/** The calendar; pressing an event wakes the app up on its day. */
export function AuthorDates({ launch }: { launch: Launch }) {
  const [dates] = useState(authorDates);
  const { open, index } = visited(dates);
  const current = open[index];
  const months = [...new Set(dates.map((date) => dayKey(date.at).slice(0, 7)))];
  const [month, setMonth] = useState(() => {
    const now = dayKey(Date.now()).slice(0, 7);
    return months.includes(now) ? now : months[0];
  });
  const [day, setDay] = useState<string | null>(null);
  const today = dayKey(realNow());

  if (!month) {
    return (
      <>
        <h2>Даты</h2>
        <p className="author-hint">Впереди больше нет ни одной даты.</p>
      </>
    );
  }
  const inMonth = dates.filter((date) => dayKey(date.at).startsWith(month));
  const shown = day ? inMonth.filter((date) => dayKey(date.at) === day) : inMonth;

  return (
    <>
      <h2>Даты</h2>
      <div className="author-choice">
        {months.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === month}
            onClick={() => {
              setMonth(key);
              setDay(null);
            }}
          >
            {format(Date.parse(`${key}-15`), { month: "long" })}
          </button>
        ))}
      </div>
      <div className="author-card author-calendar">
        <MonthGrid month={month} dates={inMonth} day={day} onDay={setDay} />
        <p className="author-legend">
          {kindsOf(inMonth).map(({ kind, name }) => (
            <span key={kind}>
              <i className={`author-dot is-${kind}`} aria-hidden="true" />
              {name}
            </span>
          ))}
        </p>
      </div>
      {day ? (
        <button type="button" className="author-plain" onClick={() => setDay(null)}>
          Показать весь месяц
        </button>
      ) : (
        <p className="author-hint">Нажми на событие, чтобы попасть в его день. Нажми на число, чтобы прочитать подробности.</p>
      )}

      <div className="author-card">
        {shown.map((date) => {
          const key = dayKey(date.at);
          const body = (
            <>
              <span className={`author-when is-${kindOf(date)}`}>
                <b>{format(date.at, { day: "numeric" })}</b>
                {format(date.at, { weekday: "short" })}
              </span>
              <span>
                {date.title}
                <small>
                  {leftText(today, key)}
                  {date.wholeDay ? null : `, ${hourOf(date.at)}`}
                  {date.draft ? ", дата предварительная" : null}
                </small>
                {day && date.note ? <small>{date.note}</small> : null}
              </span>
            </>
          );
          return date.hash ? (
            <button
              key={date.id}
              type="button"
              className="author-date"
              aria-current={date === current ? "date" : undefined}
              onClick={() => launch(`date:${date.id}`)}
            >
              {body}
            </button>
          ) : (
            <div key={date.id} className="author-date is-plan">
              {body}
            </div>
          );
        })}
      </div>
      {shown.some((date) => !date.hash) ? (
        <p className="author-hint">Пунктиром обведено то, что есть только в сюжете: открывать там пока нечего.</p>
      ) : null}
    </>
  );
}
