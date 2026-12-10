import { useState, useSyncExternalStore } from "react";
import { eventsConfig } from "../../config/events";
import type { PlannedEvent } from "../../config/events";
import { daysUntil, formatLongDate, formatUntil } from "../../lib/eventDates";
import {
  isMusicPlaying,
  subscribeMusic,
  toggleMusic,
} from "../../lib/musicPlayer";
import { NewYearScene, balls } from "./NewYearScene";
import "../../styles/events-newyear.css";

const START_BALLS = 8;
const BALLS_PER_TAP = 3;

const bulbColors = ["#ffd45e", "#ff6b6b", "#8fdcff", "#ff9fc0", "#b8f2a6"];
/** Bulbs on three swags of wire, 340 wide. */
const bulbs = [0, 1, 2].flatMap((swag) =>
  [0.16, 0.39, 0.62, 0.85].map((t) => ({
    x: (swag + t) * (340 / 3),
    y: 6 + 4 * 17 * t * (1 - t),
  })),
);

type Props = { event: PlannedEvent; todayKey: string };

export function NewYearBanner({ event, todayKey }: Props) {
  const [hung, setHung] = useState(START_BALLS);
  const playing = useSyncExternalStore(subscribeMusic, isMusicPlaying);
  const complete = hung >= balls.length;
  const when = event.date
    ? formatUntil(daysUntil(event.date, todayKey))
    : eventsConfig.soon;
  const details = [event.time, event.place].filter(Boolean).join(" · ");

  return (
    <article className="ny-banner">
      <div className="ny-room">
        <svg className="ny-garland" viewBox="0 0 340 40" aria-hidden="true">
          <path
            d="M0 6Q56.7 40 113.3 6Q170 40 226.7 6Q283.3 40 340 6"
            fill="none"
            stroke="#2d0c17"
            strokeWidth="1.8"
          />
          {bulbs.map((bulb, i) => (
            <g
              key={i}
              className="ny-twinkle"
              style={{ animationDelay: `${(i * 0.47) % 2.4}s` }}
              fill={bulbColors[i % bulbColors.length]}
            >
              <circle cx={bulb.x} cy={bulb.y + 6} r="9" opacity="0.22" />
              <ellipse cx={bulb.x} cy={bulb.y + 6} rx="3.6" ry="5" />
            </g>
          ))}
        </svg>

        <div className="ny-text">
          <h2>{event.title}</h2>
          {event.date ? (
            <p className="ny-date">{formatLongDate(event.date)}</p>
          ) : null}
          {details ? <p className="ny-date">{details}</p> : null}
          <p className="ny-when">{when}</p>
        </div>

        <div className="ny-scene">
          <NewYearScene hung={hung} complete={complete} playing={playing} />
          {hung === START_BALLS ? (
            <span className="ny-hint">Нажми на ёлку</span>
          ) : null}
          <button
            type="button"
            className="ny-tree-btn"
            aria-label="Повесить шары на ёлку"
            disabled={complete}
            onClick={() =>
              setHung((n) => Math.min(balls.length, n + BALLS_PER_TAP))
            }
          />
          <button
            type="button"
            className="ny-music-btn"
            aria-label="Музыка"
            aria-pressed={playing}
            onClick={toggleMusic}
          />
        </div>
      </div>

      {event.plan?.length ? (
        <ul className="ny-plan">
          {event.plan.map((item) => (
            <li key={item.text}>
              <span aria-hidden="true">{item.emoji}</span>
              {item.text}
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}
