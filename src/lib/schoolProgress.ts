import { readCase } from "../storage/questCase";
import type { SchoolProgress } from "../storage/questDialog";

/** How far she has got in one set of lessons; each tab keeps it in its own place. */
export function schoolProgress<Id extends string>(ids: Id[], load: () => SchoolProgress | undefined, save: (next?: SchoolProgress) => void) {
  // kept for this visit too: with a full phone the lessons would otherwise start again and again
  let now: SchoolProgress | null = null;
  const read = (): SchoolProgress => now ?? load() ?? { done: [] };
  const write = (change: Partial<SchoolProgress>) => {
    now = { ...read(), ...change };
    save(now);
  };
  /** The prologue has its own guide; till it is over there is nothing to teach. */
  const open = () => readCase().step === "done";
  /** The first lesson she has not had yet; the quiz comes last. */
  const next = (): Id | "quiz" | null => {
    const { done } = read();
    return ids.find((id) => !done.includes(id)) ?? (done.includes("quiz") ? null : "quiz");
  };
  return {
    read,
    write,
    open,
    next,
    finish: (id: string) => {
      const { done } = read();
      if (!done.includes(id)) write({ done: [...done, id] });
    },
    refuse: () => write({ off: true }),
    /** Whether to offer the lessons in a line on the screen. */
    offer: () => open() && !read().off && next() !== null,
    reset: () => {
      now = null;
      save();
    },
  };
}

export type Progress = ReturnType<typeof schoolProgress>;
