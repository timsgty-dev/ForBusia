import { hrefFor } from "../../hooks/useRoute";
import { useTicker } from "../../hooks/useTicker";
import { nextMove } from "../../lib/bureauNext";

/** One strip on the pages of the Bureau. `here` — the page she is on: no link to itself. */
export function BureauNext({ here }: { here?: string }) {
  useTicker(1000);
  const next = nextMove();
  if (!next) return null;
  const inside = (
    <>
      <strong>{next.title}</strong>
      <small>{next.note}</small>
    </>
  );
  return next.to && next.to !== here ? (
    <a className="bu-next" href={hrefFor({ name: "questBureau", id: next.to })}>
      {inside}
    </a>
  ) : (
    <p className="bu-next">{inside}</p>
  );
}
