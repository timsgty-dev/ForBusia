import { authorFilms, type AuthorAnimation } from "../../../lib/authorAnimations";
import { Row } from "./parts";

type Props = { lastPlayed?: string; onPlay: (film: AuthorAnimation) => void };

/** All the films by date. From the chosen one they go on by themselves, like one long film. */
export function AuthorMovies({ lastPlayed, onPlay }: Props) {
  return (
    <>
      <h2>Фильмы</h2>
      <p className="author-hint">Нажми на любой: после него сам включится следующий, и так до конца. Прогресс не меняется.</p>
      <div className="author-card">
        {authorFilms.map((film, i) => (
          <Row
            key={film.id}
            tone={film.side ? "side" : "main"}
            title={`${i + 1}. ${film.title.replace(/^(Фильм|Сцена) (?=«)/, "").replace(" целиком", "")}`}
            note={film.id === lastPlayed ? "Ты остановился здесь." : film.chapter.replace("Доп. задание ", "")}
            onClick={() => onPlay(film)}
          />
        ))}
      </div>
    </>
  );
}
