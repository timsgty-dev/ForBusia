import {
  ads,
  adsTitle,
  editorPen as pen,
  filmFix,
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
import { editPaper, proofread } from "../../lib/paperEdits";
import { marketPlaces } from "../../config/questMarket";
import { readMarket } from "../../storage/questMarket";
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

/** Her own text under his pen: crossed out with his word above, or one word circled. */
function Proofread({ text }: { text: string }) {
  const pieces = proofread(text);
  if (pieces.every((piece) => typeof piece === "string")) return <Corrected text={text} />;
  return (
    <>
      {pieces.map((piece, i) =>
        typeof piece === "string" ? (
          piece
        ) : piece.wrong ? (
          <span key={i} className={`np-fix${piece.right ? "" : " is-out"}`} data-right={piece.right}>
            <s>{piece.wrong}</s>
          </span>
        ) : (
          <span key={i} className="np-insert">
            {piece.right}
          </span>
        ),
      )}
    </>
  );
}

/** On the page of the city: one of her photos from the square, and he says it is his. */
function HisPhoto() {
  const { photos } = readMarket();
  const place = ["ratusz", "fredro", "houses", "gnome"]
    .map((id) => marketPlaces.find((p) => p.id === id)!)
    .find((p) => photos[p.id]);
  if (!place) return null;
  return (
    <section className="np-rubric np-his">
      <span className="np-figure">
        <span className="np-photo">
          <img src={photos[place.id]} alt="" draggable={false} />
        </span>
        <small>{pen.photoCaption.replace("{place}", place.title)}</small>
      </span>
      <em className="np-red">{pen.photoRemark}</em>
    </section>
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
          {remark ? <Proofread text={item.text} /> : item.text}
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
  const edits = corrected ? editPaper(paper) : null;

  const pages = sheets.map((page, number) => {
    const isFront = number === 0;
    const isLast = page.id === "last";
    const stories = paper.stories.filter((story) => story.page === page.id);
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
              remark={edits ? (edits.remarks[rubric.id] ?? rubric.remark) : undefined}
              onClick={onEdit ? () => onEdit({ kind: "rubric", id: rubric.id }) : undefined}
            />
          ))}

        {stories.map((story) => (
          <Article
            key={story.id}
            item={story}
            label={story.date}
            remark={edits?.remarks[story.id]}
            onClick={onEdit ? () => onEdit({ kind: "story", id: story.id }) : undefined}
          />
        ))}

        {edits && isFront && edits.best ? (
          <aside className="np-best">
            <span className="np-red">{pen.bestTitle}</span>
            <blockquote>«{edits.best}»</blockquote>
            <span className="np-red np-best-sign">{pen.bestSign}</span>
          </aside>
        ) : null}

        {edits && page.id === "city" ? <HisPhoto /> : null}

        {edits && page.id === "chronicle" ? <p className="np-red np-gap">{edits.gap}</p> : null}

        {!page.rubrics.length && !page.notes.length && !stories.length && !(edits && page.id === "chronicle") ? (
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

        {isFront && edits?.fixed ? <p className="np-red np-proof">{pen.fixNote}</p> : null}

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
                <p>
                  {edits && note.title === filmFix.note && note.text.startsWith(filmFix.wrong) ? (
                    <>
                      <span className="np-fix" data-right={filmFix.right}>
                        <s>{filmFix.wrong}</s>
                      </span>
                      {note.text.slice(filmFix.wrong.length)}
                    </>
                  ) : (
                    note.text
                  )}
                </p>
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
