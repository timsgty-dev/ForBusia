import { authorAnimations, type AuthorAnimation } from "../../../lib/authorAnimations";
import { Fold, Row, type Launch } from "./parts";

/** The animations by chapter, in order. */
const groups = authorAnimations.reduce<{ chapter: string; side: boolean; items: AuthorAnimation[] }[]>((all, animation) => {
  const last = all[all.length - 1];
  if (last?.chapter === animation.chapter) last.items.push(animation);
  else all.push({ chapter: animation.chapter, side: Boolean(animation.side), items: [animation] });
  return all;
}, []);

/** Every animation, in the order she sees them; the chapter of the last one shown is open. */
export function AuthorFilms({ lastPlayed, launch }: { lastPlayed?: string; launch: Launch }) {
  return (
    <>
      <h2>Анимации</h2>
      <p className="author-hint">Прогресс не меняется. Во время показа слева кнопки: назад, ещё раз, дальше и меню.</p>
      <div className="author-card">
        {groups.map(({ chapter, side, items }) => (
          <Fold
            key={chapter}
            group="films"
            title={chapter.replace("Доп. задание ", "")}
            tone={side ? "side" : "main"}
            side={items.length}
            open={items.some(({ id }) => id === lastPlayed)}
          >
            <div className="author-films">
              {items.map(({ id, title, note }) => (
                <Row
                  key={id}
                  title={title}
                  note={id === lastPlayed ? `Только что смотрел. ${note ?? ""}` : note}
                  onClick={() => launch(`film:${id}`)}
                />
              ))}
            </div>
          </Fold>
        ))}
      </div>
    </>
  );
}
