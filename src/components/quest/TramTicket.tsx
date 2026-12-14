import { questTram, type TramLine } from "../../config/questTram";
import { stopsText } from "../../lib/questTram";

const t = questTram.ticket;

type Props = {
  line: TramLine;
  stops: number;
  punched: boolean;
  /** It is the 24th and this number goes home early. */
  early: boolean;
};

/** The paper ticket; the photo of the tram leaves holes in it. */
export function TramTicket({ line, stops, punched, early }: Props) {
  return (
    <div className={`tr-ticket${punched ? " is-punched" : ""}`}>
      <p className="tr-ticket-top">
        <span>{t.carrier}</span>
        <span>{t.seats}</span>
      </p>
      <div className="tr-ticket-main">
        <p>
          {t.line}
          <b>{line.n}</b>
        </p>
        <p>
          <span>{line.ends[0]}</span>
          <span>{line.ends[1]}</span>
        </p>
      </div>
      <p className="tr-ticket-ride">
        {t.ride} <b>{stopsText(stops)}</b>
      </p>
      <p className="tr-ticket-small">{early ? t.eve : t.anyWay}</p>
      <p className="tr-ticket-kind">{t.kind}</p>
      {punched ? (
        <span className="tr-holes" role="img" aria-label={t.punched}>
          <i />
          <i />
          <i />
        </span>
      ) : null}
    </div>
  );
}
