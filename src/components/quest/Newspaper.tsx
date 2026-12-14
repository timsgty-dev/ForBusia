import {
  ads,
  adsTitle,
  filmRemark,
  issue,
  marginNote,
  questPaper as t,
  rubrics,
  type RubricId,
} from "../../config/questPaper";
import { questTram } from "../../config/questTram";
import { questYadviga } from "../../config/questYadviga";
import { hrefFor } from "../../hooks/useRoute";
import { isTramMissed } from "../../lib/questTram";
import { readTram } from "../../storage/questTram";
import { readYadviga } from "../../storage/questYadviga";
import { usePaperPhoto } from "../../lib/paperPhotos";
import { paperPages } from "../../lib/questPaper";
import type { PaperItem, PaperState } from "../../storage/questPaper";
import { PageFlip } from "./PageFlip";

/** What a tap in the draft asks to edit. */
export type Target =
  | { kind: "rubric"; id: RubricId }
  | { kind: "story"; id: string }
  | { kind: "newStory"; page: string }
  | { kind: "page"; id?: string };

type Props = {
  paper: PaperState;
  index?: number;
  onIndex?: (index: number) => void;
  /** The draft: everything of theirs can be edited. */
  onEdit?: (target: Target) => void;
  /** It is back from the editor: red corrections, his notes and the ads. */
  corrected?: boolean;
  /** Only the first page, flat: the sheet on the editor's desk. */
  single?: boolean;
};

/** Her own text with the longest word circled in red, as if he had picked on it. */
function Corrected({ text }: { text: string }) {
  const words = text.split(/(\s+)/);
  const longest = words.reduce((best, word, i) => (word.length > words[best].length ? i : best), 0);
  return (
    <>
      {words.slice(0, longest).join("")}
      <span className="np-circled">{words[longest]}</span>
      {words.slice(longest + 1).join("")}
    </>
  );
}

type ArticleProps = {
  item: PaperItem;
  /** The line above: a rubric name or the date of an event. */
  label?: string;
  /** Stands in for the photo in the draft. */
  emoji?: string;
  remark?: string;
  onClick?: () => void;
};

/** One of their articles: headline, photo and words. */
function Article({ item, label, emoji, remark, onClick }: ArticleProps) {
  const photo = usePaperPhoto(item.photo);
  const isEmpty = !item.text && !item.photo && !item.headline;
  const length = item.text?.length ?? 0;
  const content = (
    <>
      {label ? <span className="np-rubric-name">{label}</span> : null}
      {item.headline ? <strong>{item.headline}</strong> : null}
      {item.photo ? (
        <span className="np-figure">
          <span className="np-photo">
            {photo ? <img src={photo} alt="" draggable={false} /> : null}
          </span>
          <small>{issue.photoCredit}</small>
        </span>
      ) : emoji && onClick ? (
        <span className="np-slot" aria-hidden="true">
          {emoji}
        </span>
      ) : null}
      {item.text ? (
        // very long columns would mean scrolling back up
        <span className={`np-text${length > 160 && length < 600 ? " is-columns" : ""}`}>
          {remark ? <Corrected text={item.text} /> : item.text}
        </span>
      ) : null}
      {isEmpty && onClick ? <span className="np-empty">{t.empty}</span> : null}
      {remark ? <em className="np-red">{remark}</em> : null}
    </>
  );
  return onClick ? (
    <button type="button" className="np-rubric" onClick={onClick}>
      {content}
    </button>
  ) : (
    <section className="np-rubric">{content}</section>
  );
}

/** Under the ad of the trams: the way to the ticket. */
function TramAd() {
  const tram = readTram();
  if (isTramMissed(tram)) return <span className="np-ad-gone">{questTram.gone}</span>;
  return (
    <a className="np-ad-go" href={hrefFor({ name: "questTram" })}>
      {tram.line ? questTram.fromPaperAgain : questTram.fromPaper}
    </a>
  );
}

/** The newspaper: the template she fills in, and the finished issue. */
export function Newspaper({
  paper,
  index = 0,
  onIndex,
  onEdit,
  corrected = false,
  single = false,
}: Props) {
  const sheets = paperPages(paper, Boolean(onEdit));

  const pages = sheets.map((page, number) => {
    const isFront = number === 0;
    const isLast = page.id === "last";
    const stories = paper.stories.filter((story) => story.page === page.id);
    const remarkFor = (id: string) =>
      issue.storyRemarks[
        paper.stories.findIndex((story) => story.id === id) % issue.storyRemarks.length
      ];
    const node = (
      <article className={`np-page${corrected ? " is-corrected" : ""}`} lang="ru">
        {isFront ? (
          <header className="np-head">
            <p className="np-ears">
              <span>{issue.earLeft}</span>
              <span>{issue.slogan}</span>
              <span>{issue.earRight}</span>
            </p>
            <h2>{t.name}</h2>
            <p className="np-date">
              <span>{issue.city}</span>
              {t.subtitle.map((part) => (
                <span key={part}>{part}</span>
              ))}
            </p>
          </header>
        ) : (
          <header className="np-running">
            <span>{t.name}</span>
            <h2>{page.title}</h2>
            <span>{number + 1}</span>
          </header>
        )}

        {page.own && onEdit ? (
          <button
            type="button"
            className="np-page-edit"
            onClick={() => onEdit({ kind: "page", id: page.id })}
          >
            {t.editPage}
          </button>
        ) : null}

        {rubrics
          .filter((rubric) => page.rubrics.includes(rubric.id))
          .map((rubric) => (
            <Article
              key={rubric.id}
              item={paper.items[rubric.id] ?? {}}
              label={rubric.title}
              emoji={rubric.photo ? rubric.emoji : undefined}
              remark={corrected ? rubric.remark : undefined}
              onClick={onEdit ? () => onEdit({ kind: "rubric", id: rubric.id }) : undefined}
            />
          ))}

        {stories.map((story) => (
          <Article
            key={story.id}
            item={story}
            label={story.date}
            remark={corrected ? remarkFor(story.id) : undefined}
            onClick={onEdit ? () => onEdit({ kind: "story", id: story.id }) : undefined}
          />
        ))}

        {!page.rubrics.length && !page.notes.length && !stories.length ? (
          <p className="np-blank">{t.emptyPage}</p>
        ) : null}

        {onEdit && !isLast ? (
          <button
            type="button"
            className="np-add"
            onClick={() => onEdit({ kind: "newStory", page: page.id })}
          >
            {t.addStory}
          </button>
        ) : null}

        {isFront ? (
          <section className="np-inside">
            <h3>{issue.inside}</h3>
            {sheets.slice(1, -1).map((other, i) => (
              <button key={other.id} type="button" onClick={() => onIndex?.(i + 1)}>
                <span>{other.title}</span>
                <i />
                <span>{i + 2}</span>
              </button>
            ))}
          </section>
        ) : null}

        {page.notes.length ? (
          <div className={`np-notes${page.rubrics.length || stories.length ? "" : " is-main"}`}>
            {page.notes.map((note) => (
              <section key={note.title}>
                <h3>{note.title}</h3>
                <p>{note.text}</p>
              </section>
            ))}
          </div>
        ) : null}

        {corrected && page.id === "culture" ? (
          <p className="np-red np-film">{filmRemark}</p>
        ) : null}

        {isLast ? (
          <>
            {corrected ? <p className="np-red np-margin">{marginNote}</p> : null}
            <section className="np-ads" aria-label={adsTitle}>
              <h3>{adsTitle}</h3>
              {corrected ? (
                ads.map((ad) => (
                  <div key={ad.id}>
                    <span aria-hidden="true">{ad.emoji}</span>
                    <strong>{ad.title}</strong>
                    <p>{ad.text}</p>
                    <small>{ad.sign}</small>
                    {ad.id === "tram" ? <TramAd /> : null}
                    {ad.id === "yadviga" ? (
                      <a className="np-ad-go" href={hrefFor({ name: "questYadviga" })}>
                        {readYadviga().looked ? questYadviga.fromPaperAgain : questYadviga.fromPaper}
                      </a>
                    ) : null}
                  </div>
                ))
              ) : (
                <p className="np-ads-empty">{issue.adsEmpty}</p>
              )}
            </section>
            <p className="np-imprint">{issue.imprint}</p>
          </>
        ) : null}
      </article>
    );
    return { key: page.id, node };
  });

  if (single) return pages[0].node;
  return (
    <PageFlip
      pages={pages}
      index={Math.min(index, pages.length - 1)}
      onIndex={(next) => onIndex?.(next)}
      onAddPage={onEdit ? () => onEdit({ kind: "page" }) : undefined}
    />
  );
}
