import { useState } from "react";
import { groups, type Action } from "../../../lib/authorCatalog";
import { Row, type Launch } from "./parts";

const SHORT = 5;

/** What was found, by the sections of the menu; Enter in the field runs the first one. */
export function AuthorSearch({ found, launch }: { found: Action[]; launch: Launch }) {
  const [whole, setWhole] = useState<string>();
  if (!found.length) {
    return <p className="author-hint">Ничего не нашлось. Попробуй одно слово: имя, место или число.</p>;
  }
  return (
    <>
      {byGroup(found).map(({ id, title, items }) => (
        <section key={id} className="author-part">
          <h3>{title}</h3>
          <div className="author-card">
            {(whole === id ? items : items.slice(0, SHORT)).map((action) => (
              <Row key={action.id} title={action.title} note={action.where} tone={action.tone} onClick={() => launch(action.id)} />
            ))}
            {items.length > SHORT && whole !== id ? (
              <button type="button" className="author-row is-more" onClick={() => setWhole(id)}>
                Показать ещё {items.length - SHORT}
              </button>
            ) : null}
          </div>
        </section>
      ))}
    </>
  );
}

const byGroup = (found: Action[]) =>
  groups
    .map((group) => ({ ...group, items: found.filter((action) => action.group === group.id) }))
    .filter(({ items }) => items.length);

/** The one on top of the list. */
export const firstFound = (found: Action[]): Action | undefined => byGroup(found)[0]?.items[0];
