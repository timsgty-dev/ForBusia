import { useEffect, useState } from "react";
import { appConfig } from "../../../config/app";
import { readRecent, type Action } from "../../../lib/authorCatalog";
import { moments, readSave, resetQuest, restoreSave, saveMoment, type Save } from "../../../lib/questMoments";
import { chapters, placeNow } from "./AuthorQuest";
import { Icon, Row, type Attempt, type Launch } from "./parts";

const STATUS_PAGE = "/docs/quest/status.html";
const MAP_PAGE = "/docs/quest/story.html";

const timeOf = (save: Save) =>
  new Intl.DateTimeFormat("ru", {
    timeZone: appConfig.timeZone,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(save.at);

type Props = { inPrologue: boolean; catalog: Action[]; undo?: Save; attempt: Attempt; launch: Launch };

/** The first page: where the quest is, one step on, the way back and what was run lately. */
export function AuthorNow({ inPrologue, catalog, undo, attempt, launch }: Props) {
  const [at] = useState(() => placeNow(inPrologue));
  const [own, setOwn] = useState<Save>();
  const [sure, setSure] = useState(false);
  const now = moments[at];
  const before = moments[at - 1];
  const after = moments[at + 1];
  const recent = readRecent().flatMap((id) => catalog.find((action) => action.id === id) ?? []);

  useEffect(() => {
    void readSave("own").then(setOwn, () => {});
  }, []);

  return (
    <>
      <section className="author-hero">
        <p>{now.chapter}</p>
        <h2>{now.title}</h2>
        <div className="author-road" role="img" aria-label={`Пройдено моментов: ${at + 1} из ${moments.length}`}>
          {chapters.map(({ title, start, stages }) => (
            <i key={title} style={{ flexGrow: stages.length }}>
              <b style={{ width: `${(Math.min(Math.max(at + 1 - start, 0), stages.length) / stages.length) * 100}%` }} />
            </i>
          ))}
        </div>
        <div className="author-steps">
          <button
            type="button"
            disabled={!before}
            aria-label={before ? `Назад: ${before.title}` : "Назад некуда"}
            title={before ? `Назад: ${before.title}` : undefined}
            onClick={() => launch(`main:${before.id}`)}
          >
            <Icon name="back" />
          </button>
          <button type="button" className="is-next" disabled={!after} onClick={() => launch(`main:${after.id}`)}>
            <span>
              {after ? "Дальше" : "Всё готовое пройдено"}
              {after ? <small>{after.chapter === now.chapter ? after.title : `${after.chapter}: ${after.title}`}</small> : null}
            </span>
            {after ? <Icon name="next" /> : null}
          </button>
        </div>
      </section>

      <section className="author-part">
        <h3>Сохранения</h3>
        <div className="author-card">
          {undo ? (
            <Row title="Отменить последний переход" note={`${undo.title}, ${timeOf(undo)}`} onClick={() => attempt(restoreSave("undo"))} />
          ) : null}
          {own ? <Row title="Вернуться к запомненному" note={`${own.title}, ${timeOf(own)}`} onClick={() => attempt(restoreSave("own"))} /> : null}
          <Row
            title="Запомнить этот момент"
            note={own ? "Заменит прошлый запомненный." : undefined}
            onClick={() => attempt(saveMoment("own").then(setOwn))}
          />
        </div>
      </section>

      {recent.length ? (
        <section className="author-part">
          <h3>Недавнее</h3>
          <div className="author-card">
            {recent.map(({ id, title, where, tone }) => (
              <Row key={id} title={title} note={where} tone={tone} onClick={() => launch(id)} />
            ))}
          </div>
        </section>
      ) : null}

      <div className="author-links">
        <a href={MAP_PAGE} target="_blank" rel="noreferrer">
          Карта истории ↗
        </a>
        <a href={STATUS_PAGE} target="_blank" rel="noreferrer">
          Где мы сейчас ↗
        </a>
        <button
          type="button"
          className="is-reset"
          onBlur={() => setSure(false)}
          onClick={() => (sure ? attempt(resetQuest()) : setSure(true))}
        >
          {sure ? "Точно? Сбросит и гномов" : "Начать всё сначала"}
        </button>
      </div>
    </>
  );
}
