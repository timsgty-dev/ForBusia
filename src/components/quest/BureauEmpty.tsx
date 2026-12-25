import type { ReactNode } from "react";
import { questBureau, type Department, type Line } from "../../config/questBureau";
import { BureauPaper } from "./BureauSign";
import { BureauHall } from "./lazyFilms";

const t = questBureau.ui;

export const Said = ({ lines }: { lines: readonly Line[] }) => (
  <>
    {lines.map(({ who, text }) =>
      who ? (
        <p className="bu-says" key={text}>
          <b>{who}</b>
          <span>{text}</span>
        </p>
      ) : (
        <p className="bu-tells" key={text}>
          {text}
        </p>
      ),
    )}
  </>
);

type Props = { department: Department; empty: NonNullable<Department["empty"]>; sign?: string; onSign: (sign: string) => void; ned: ReactNode };

/** The fifth office when it is over. Before that she is there in the film and in BureauLookRound. */
export function EmptyOffice({ department, empty, sign, onSign, ned }: Props) {
  return (
    <div className="bu-scene">
      <div className="bu-picture bl-picture">
        <BureauHall />
      </div>
      {/* nothing is written on the plate, not even blacked out */}
      <p className="bu-plate">
        {t.head} <span className="bu-blank" />
      </p>
      <BureauPaper absent={empty.stamp} paper={empty.paper} signed sign={sign} onSign={onSign} />
      <Said lines={empty.after} />
      {ned}
      <p className="bu-tells">{department.where}</p>
    </div>
  );
}
