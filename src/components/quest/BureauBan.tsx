import { useState } from "react";
import { questBureau, type Decree } from "../../config/questBureau";
import { decreeWords } from "../../lib/questBureau";
import { sfxOops, sfxRip } from "../../lib/sfx";

const t = questBureau.ui;

type Word = { bare: string; hole: boolean };

/** What the Bureau answers to a word that holds. */
const wrongWord = (word: string, misses: number) => t.wrong[misses % t.wrong.length].replace("{word}", word);

/** A stamped paper as it looks; act — what a word carries when the lessons listen to it themselves. */
export function BanPaper({ decree, lifted, missed, act, onPress }: { decree: Decree; lifted: boolean; missed: string | null; act?: (word: Word) => object; onPress?: (word: Word) => void }) {
  return (
    <div className={`bu-ban${lifted ? " is-lifted" : ""}`}>
      <p className="bu-ban-text">
        {decreeWords(decree).map((word, i) =>
          lifted ? (
            <span key={i} className={word.hole ? "is-hole" : undefined}>
              {word.word}{" "}
            </span>
          ) : (
            <button key={i} type="button" onClick={() => onPress?.(word)} {...act?.(word)}>
              {word.word}
            </button>
          ),
        )}
      </p>
      {lifted ? <span className="bu-stamp">{t.lifted}</span> : null}
      <p className="bu-note" role="status">
        {lifted ? decree.won : missed}
      </p>
    </div>
  );
}

type BanProps = {
  decree: Decree;
  lifted: boolean;
  onLift: () => boolean;
  /** In the cabinet: two wrong words in a row, and it is shut for a while. */
  onMiss?: () => void;
};

/** One of its words brings it down. */
export function Ban({ decree, lifted, onLift, onMiss }: BanProps) {
  const [misses, setMisses] = useState(0);
  const [missed, setMissed] = useState<string | null>(null);

  const press = (word: Word) => {
    if (word.hole) {
      if (onLift()) sfxRip();
      return;
    }
    sfxOops();
    setMissed(wrongWord(word.bare, misses));
    setMisses(misses + 1);
    onMiss?.();
  };

  return <BanPaper decree={decree} lifted={lifted} missed={missed} onPress={press} />;
}
