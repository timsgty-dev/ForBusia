import { useEffect, useRef } from "react";
import { appConfig } from "../../config/app";
import { chapterBannerTexts as t } from "../../config/chapterBanners";
import type { NewChapter } from "../../config/events";
import { questChapters } from "../../config/questChapters";
import { hrefFor } from "../../hooks/useRoute";
import { useTicker } from "../../hooks/useTicker";
import { daysUntil, daysWord, formatUntil, toDateKey } from "../../lib/eventDates";
import { isCafeOpen } from "../../lib/questCafe";
import { isCinemaOpen } from "../../lib/questCinema";
import { isCoupOpen } from "../../lib/questCoup";
import { isPaperOpen } from "../../lib/questPaper";
import { sfxSparkle } from "../../lib/sfx";
import { CupScene, PaintScene, PressScene, ReelScene } from "./ChapterScenes";
import "../../styles/events-chapter.css";

/** Only the day: the hour stays a surprise. */
const formatOpening = new Intl.DateTimeFormat("ru-RU", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: appConfig.timeZone,
});

/** The chapter that keeps this one shut though its hour has come; null when it is open. */
function unfinishedBefore(chapter: number): number | null {
  const open = [isPaperOpen, isCinemaOpen, isCafeOpen, isCoupOpen].slice(0, chapter - 1);
  const shut = open.findIndex((isOpen) => !isOpen());
  return shut < 0 ? null : shut + 1;
}

/**
 * A new chapter is coming: the picture, a painted-over name and the time left.
 * At the very minute it opens the paint comes off and the way in appears.
 */
export function ChapterBanner({ chapter, look, teaser, opensAtMs, preview }: NewChapter) {
  const nowMs = useTicker(1000);
  // by the calendar, as on the home screen
  const days = daysUntil(toDateKey(opensAtMs), toDateKey(nowMs));
  const opened = nowMs >= opensAtMs;
  const before = opened && !preview ? unfinishedBefore(chapter) : null;
  // the name is also a surprise of its own: not before she can really go in
  const named = opened && !before;

  const rang = useRef(false);
  useEffect(() => {
    if (!named || rang.current) return;
    rang.current = true;
    sfxSparkle(0.9);
  }, [named]);

  const { label, name } = questChapters[chapter];

  return (
    <article className={named ? "cb-banner is-opened" : "cb-banner"}>
      <div className="cb-stage" aria-hidden="true">
        {look === "press" ? <PressScene /> : look === "reel" ? <ReelScene number={opened ? null : days} /> : look === "cup" ? <CupScene /> : <PaintScene />}
      </div>
      <div className="cb-text">
        <p className="cb-label">{opened ? t.opened : t.soon}</p>
        <h2>{label}</h2>
        {/* until then the name is not on the page at all */}
        <p className="cb-name">
          {named ? <strong>«{name}»</strong> : <span className="cb-sr">{t.hiddenName}</span>}
          <i className="cb-paint" aria-hidden="true" />
        </p>
        <p className="cb-teaser">{teaser}</p>
        {opened ? (
          <>
            {before ? <p className="cb-when">{t.finishFirst.replace("{n}", String(before))}</p> : null}
            <a href={hrefFor({ name: before || chapter === 2 ? "quest" : "questTasks" })}>
              {before ? t.toCase : t.open}
            </a>
          </>
        ) : (
          <>
            <p className="cb-left">
              {days > 1 ? (
                <>
                  <strong>{days} {daysWord(days)}</strong> {t.left}
                </>
              ) : (
                <strong>{formatUntil(days)}</strong>
              )}
            </p>
            <p className="cb-when">{formatOpening.format(opensAtMs)}</p>
          </>
        )}
      </div>
    </article>
  );
}
