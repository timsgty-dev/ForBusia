import type { ReactNode } from "react";
import type { DateKind } from "../../../lib/authorDates";

/** Runs an action of the catalog by its id. */
export type Launch = (id: string) => void;
export type Attempt = (action: Promise<unknown>) => void;

export const heartsText = (count: number) => "♥".repeat(count) + "♡".repeat(5 - count);

const paths = {
  now: "M12 21s7-6.1 7-11.4A7 7 0 0 0 5 9.600C5 14.900 12 21 12 21ZM12 12.200a2.600 2.600 0 1 0 0-5.200 2.600 2.600 0 0 0 0 5.200Z",
  quest: "M12 6.500C10 5 7 4.500 3.500 4.500v13.500c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500Zm0 0V20",
  side: "m12 3.800 2.500 5.200 5.700.8-4.100 4 1 5.700-5.100-2.700-5.100 2.700 1-5.700-4.100-4 5.700-.8L12 3.800Z",
  bureau: "M4 8.500h16v10.500H4V8.500Zm5 0V5.500h6v3M4 13h6m4 0h6m-10-1.200h4v2.600h-4v-2.600Z",
  factions: "M5 21V4m0 .500h11l-2 4 2 4H5",
  movies: "M4 10h16v9.500H4V10Zm0 0L3.200 6.500 18.800 3l.8 3.500L4 10Zm4.600-4.700 2 3.200m3.200-4.400 2 3.200",
  films: "M4 5.500h16v13H4v-13Zm6 3.600v5.800l5-2.900-5-2.900Z",
  dates: "M4.500 6h15v13.500h-15V6Zm0 4.500h15M8.500 3.500V7m7-3.500V7",
  search: "M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13Zm4.800-1.700L20 20",
  undo: "M8.500 4.500 4 9l4.500 4.500M4.500 9H14a5.500 5.500 0 0 1 0 11h-3",
  close: "m6 6 12 12M18 6 6 18",
  back: "m14.500 5-7 7 7 7",
  next: "m9.500 5 7 7-7 7",
} as const;
export type IconName = keyof typeof paths;

export const Icon = ({ name }: { name: IconName }) => (
  <svg className="author-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
);

type StagesProps = {
  stages: { title: string; hearts?: number }[];
  /** Where she is now: an index, outside of the list when it is not here. */
  current: number | null;
  onPick: (index: number) => void;
};

/** The stages of one quest, one after another on a thread. */
export function Stages({ stages, current, onPick }: StagesProps) {
  return (
    <div className="author-stages">
      {stages.map(({ title, hearts }, i) => (
        <button
          key={title}
          type="button"
          className={current !== null && i < current ? "is-done" : undefined}
          aria-current={i === current ? "step" : undefined}
          onClick={() => onPick(i)}
        >
          <span>
            {title}
            {i === current ? <small>Ты здесь. Нажми, чтобы начать заново.</small> : null}
          </span>
          {hearts ? (
            <em role="img" aria-label={`Сердечек: ${hearts}`}>
              {heartsText(hearts)}
            </em>
          ) : null}
        </button>
      ))}
    </div>
  );
}

type FoldProps = {
  title: string;
  /** On the right: how many, how far. */
  side?: ReactNode;
  /** Folds of one group: only one of them is open. */
  group: string;
  open?: boolean;
  tone?: DateKind;
  children: ReactNode;
};

/** One row until it is opened. */
export function Fold({ title, side, group, open, tone, children }: FoldProps) {
  return (
    <details className="author-fold" name={`author-${group}`} open={open}>
      <summary>
        {tone ? <i className={`author-dot is-${tone}`} aria-hidden="true" /> : null}
        <b>{title}</b>
        <span className="author-aside">{side}</span>
        <Icon name="next" />
      </summary>
      {children}
    </details>
  );
}

type RowProps = {
  title: ReactNode;
  note?: ReactNode;
  tone?: DateKind;
  onClick: () => void;
};

/** A row that starts something. */
export function Row({ title, note, tone, onClick }: RowProps) {
  return (
    <button type="button" className="author-row" onClick={onClick}>
      {tone ? <i className={`author-dot is-${tone}`} aria-hidden="true" /> : null}
      <span>
        {title}
        {note ? <small>{note}</small> : null}
      </span>
    </button>
  );
}

export function Part({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="author-part">
      <h3>{title}</h3>
      {note ? <p className="author-hint">{note}</p> : null}
      {children}
    </section>
  );
}

type ChoiceProps<T> = {
  options: readonly (readonly [title: string, value: T])[];
  value: T | null;
  onPick: (value: T) => void;
};

export function Choice<T>({ options, value, onPick }: ChoiceProps<T>) {
  return (
    <div className="author-choice">
      {options.map(([title, one]) => (
        <button key={title} type="button" aria-pressed={one === value} onClick={() => onPick(one)}>
          {title}
        </button>
      ))}
    </div>
  );
}
