import { useEffect, useRef, useState } from "react";
import { eventsConfig } from "../../config/events";
import type { ShownEvent } from "../../config/events";
import { daysUntil, formatLongDate, formatUntil } from "../../lib/eventDates";
import { sfxLidPop, sfxSparkle } from "../../lib/sfx";
import { answeredSurveyDays } from "../../storage/surveyLocal";
import "../../styles/events-gift.css";

type Props = { event: ShownEvent; todayKey: string };

/**
 * A lighter banner than the New Year one. While the surprise is locked it
 * shows a wrapped box that only hints at something; once the survey day is
 * answered, a box of chocolates opens on it.
 */
export function GiftBanner({ event, todayKey }: Props) {
  const when = event.date
    ? formatUntil(daysUntil(event.date, todayKey))
    : eventsConfig.soon;

  return (
    <article className={`gf-banner${event.locked ? " is-locked" : " is-open"}`}>
      <span className="gf-label">{eventsConfig.nextLabel}</span>
      {event.locked ? <MysteryBox /> : <ChocolateBox />}
      <h2 className="gf-title">{event.title}</h2>
      <p className="gf-when">
        {when}
        {event.date ? ` · ${formatLongDate(event.date)}` : ""}
      </p>
      {event.locked && event.surprise ? (
        <Progress total={event.surprise.surveyDay} />
      ) : null}
      {event.note ? <p className="gf-note">{event.note}</p> : null}
    </article>
  );
}

function Progress({ total }: { total: number }) {
  const answered = answeredSurveyDays();
  let done = 0;
  for (let day = 1; day <= total; day += 1) if (answered.has(day)) done += 1;
  return (
    <div className="gf-progress">
      <div className="gf-dots" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < done ? "is-done" : undefined} />
        ))}
      </div>
      <span>
        Ответов в анкете: <strong>{done}</strong> из {total}
      </span>
    </div>
  );
}

function MysteryBox() {
  return (
    <div className="gf-stage" aria-hidden="true">
      <span className="gf-glow" />
      <svg className="gf-mystery" viewBox="0 0 200 180">
        <ellipse cx="100" cy="168" rx="62" ry="7" fill="rgba(80,40,90,.14)" />
        <g className="gf-wobble">
          <rect x="40" y="78" width="120" height="86" rx="10" fill="#c9a7f2" />
          <rect x="40" y="78" width="120" height="86" rx="10" fill="url(#gf-dots)" />
          <rect x="34" y="62" width="132" height="26" rx="8" fill="#b48ae8" />
          <rect x="91" y="62" width="18" height="102" fill="#ffd166" />
          <path d="M98 60C82 34 56 34 58 48s22 14 40 12Z" fill="#ffc23d" />
          <path d="M102 60C118 34 144 34 142 48s-22 14-40 12Z" fill="#ffc23d" />
          <circle cx="100" cy="60" r="8" fill="#ffdb82" />
          <circle cx="100" cy="120" r="21" fill="white" />
          <text x="100" y="135" textAnchor="middle" className="gf-question">
            ?
          </text>
        </g>
        <defs>
          <pattern id="gf-dots" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="2" fill="rgba(255,255,255,.45)" />
            <circle cx="12" cy="12" r="2" fill="rgba(255,255,255,.3)" />
          </pattern>
        </defs>
      </svg>
      {[0, 1, 2].map((i) => (
        <span key={i} className={`gf-spark is-${i}`}>
          ✦
        </span>
      ))}
    </div>
  );
}

/** Wrapper colours of an assorted chocolate box. */
const chocolates = [
  { x: 52, fill: "#d9a62e", band: "#8a5a10" },
  { x: 76, fill: "#2f5fa8", band: "#e9d6a6" },
  { x: 100, fill: "#5a3220", band: "#d9a62e" },
  { x: 124, fill: "#2f7d4a", band: "#e9d6a6" },
  { x: 148, fill: "#8b2b3a", band: "#d9a62e" },
];

function ChocolateBox() {
  // a tap replays the opening
  const [take, setTake] = useState(0);
  // timed to events-gift.css: the lid flies at 0.55s, chocolates from 0.95s
  const played = useRef(-1);
  useEffect(() => {
    if (played.current === take) return;
    played.current = take;
    sfxLidPop(0.6);
    sfxSparkle(1);
  }, [take]);
  return (
    <button
      type="button"
      className="gf-stage gf-replay"
      aria-label="Открыть коробку ещё раз"
      onClick={() => setTake((n) => n + 1)}
    >
      <span className="gf-glow is-warm" />
      <svg key={take} className="gf-box" viewBox="0 0 200 190" aria-hidden="true">
        <ellipse cx="100" cy="180" rx="74" ry="7" fill="rgba(110,20,30,.16)" />
        {/* chocolates sit behind the front of the box and rise when it opens */}
        {chocolates.map((c, i) => (
          <g
            key={c.x}
            className="gf-choc"
            style={{ animationDelay: `${0.95 + i * 0.09}s` }}
          >
            <rect x={c.x - 10} y="84" width="20" height="40" rx="5" fill={c.fill} />
            <rect x={c.x - 10} y="96" width="20" height="7" fill={c.band} />
            <rect x={c.x - 6} y="88" width="4" height="30" rx="2" fill="rgba(255,255,255,.22)" />
          </g>
        ))}
        <g className="gf-body">
          <rect x="30" y="104" width="140" height="70" rx="8" fill="#b3122e" />
          <rect x="30" y="104" width="140" height="10" fill="#8f0c23" />
          <rect x="38" y="164" width="124" height="3" rx="1.5" fill="#d9a62e" />
          <text x="100" y="148" textAnchor="middle" className="gf-merci">
            merci
          </text>
        </g>
        <g className="gf-lid">
          <rect x="24" y="82" width="152" height="34" rx="8" fill="#c8173a" />
          <rect x="24" y="108" width="152" height="8" rx="3" fill="#9c0f2a" />
          <rect x="24" y="92" width="152" height="4" fill="#d9a62e" />
          <path d="M92 82l-6-12h28l-6 12Z" fill="#d9a62e" />
          <circle cx="100" cy="76" r="6" fill="#f1c45a" />
        </g>
      </svg>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={`${take}-${i}`} className={`gf-heart is-${i}`}>
          ♥
        </span>
      ))}
    </button>
  );
}
