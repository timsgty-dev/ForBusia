import { questYadviga, swaps, type SwapId } from "../../config/questYadviga";
import { sfxRustle } from "../../lib/sfx";

const t = questYadviga.recipe;

type Props = { swap?: SwapId; onSwap: (id: SwapId) => void; onStart: () => void };

/** Yadviga's recipe: one line is blotted out, they choose what to put in its place. */
export function CookieRecipe({ swap, onSwap, onStart }: Props) {
  const chosen = swaps.find(({ id }) => id === swap);
  return (
    <>
      <article className="yk-recipe">
        <h2>{t.title}</h2>
        <p>{t.note}</p>
        <ul>
          {t.ingredients.map(([name, amount]) => (
            <li key={name}>
              <span>{name}</span>
              <b>{amount}</b>
            </li>
          ))}
          <li className="is-stolen">
            <span>
              <svg viewBox="0 0 120 24" role="img" aria-label="Закрашено">
                <path
                  d="M4 8c16-7 30 2 46-3s34-4 48 0 18 2 18 7-8 8-22 7-28 4-44 2-30 3-42-1S-4 11 4 8z"
                  fill="#1d1a2b"
                />
                <circle cx="112" cy="21" r="2.500" fill="#1d1a2b" />
              </svg>
              <em>{t.stolen}</em>
            </span>
            <b>{t.stolenAmount}</b>
          </li>
        </ul>
        {chosen ? (
          <p key={chosen.id} className="yk-instead">
            + {chosen.line}
          </p>
        ) : null}
      </article>

      <fieldset className="yk-swaps">
        <legend>{t.ask}</legend>
        {swaps.map(({ id, emoji, title }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === swap}
            onClick={() => {
              sfxRustle();
              onSwap(id);
            }}
          >
            <i aria-hidden="true">{emoji}</i>
            {title}
          </button>
        ))}
      </fieldset>
      <button type="button" className="tr-button" disabled={!chosen} onClick={onStart}>
        {chosen ? t.start : t.choose}
      </button>
    </>
  );
}
