import { readCase } from "../storage/questCase";
import type { SchoolProgress } from "../storage/questDialog";

/** A few lessons given together, and what she can do after them. */
export type Portion = { ids: string[]; after: string[] };

type Pace = {
  portions: Portion[];
  /** Whether the portion is needed already: what it teaches is on her screen. */
  ready: (index: number, passed: (index: number) => boolean) => boolean;
  /** Before this the whole course waits; without it, only for the end of the prologue. */
  open?: () => boolean;
};

/** How far she has got in one set of lessons; each tab keeps it in its own place. */
export function schoolProgress<Id extends string>(ids: Id[], load: () => SchoolProgress | undefined, save: (next?: SchoolProgress) => void, pace: Pace) {
  const { portions } = pace;
  // kept for this visit too: with a full phone the lessons would otherwise start again and again
  let now: SchoolProgress | null = null;
  const read = (): SchoolProgress => now ?? load() ?? { done: [] };
  const write = (change: Partial<SchoolProgress>) => {
    now = { ...read(), ...change };
    save(now);
  };
  /** The prologue has its own guide; till it is over there is nothing to teach. */
  const open = () => readCase().step === "done" && (pace.open?.() ?? true);
  // who began before the portions keeps everything open, as it was
  const paced = () => read().paced === true;
  const handled = (id: string) => read().done.includes(id) || (read().skipped ?? []).includes(id);
  const passed = (index: number) => portions[index].ids.every(handled);
  const indexOf = (id: string) => portions.findIndex((p) => p.ids.includes(id));
  /** The first lesson she has not had yet; the quiz comes last. */
  const next = (): Id | "quiz" | null => {
    const { done } = read();
    if (!paced()) return ids.find((id) => !done.includes(id)) ?? (done.includes("quiz") ? null : "quiz");
    const portion = portions.find((_, i) => !passed(i) && pace.ready(i, passed));
    return (portion?.ids.find((id) => !handled(id)) as Id | undefined) ?? null;
  };
  return {
    read,
    write,
    open,
    next,
    paced,
    /** From the first meeting on, the lessons come in portions. */
    begin: () => write({ paced: true }),
    portionOf: (id: string): Portion | null => (paced() ? (portions[indexOf(id)] ?? null) : null),
    /** Not taught and not needed yet: the memo keeps it apart. */
    isLater: (id: string) => paced() && !handled(id) && !pace.ready(indexOf(id), passed),
    finish: (id: string) => {
      const { done } = read();
      if (!done.includes(id)) write({ done: [...done, id] });
    },
    /** «No» to a portion is not «no» to the next ones. */
    refuse: () => {
      const id = next();
      if (!paced() || !id) return write({ off: true });
      write({ skipped: [...(read().skipped ?? []), ...portions[indexOf(id)].ids.filter((x) => !handled(x))] });
    },
    /** Whether to offer the lessons in a line on the screen. */
    offer: () => open() && !read().off && next() !== null,
    reset: () => {
      now = null;
      save();
    },
  };
}

export type Progress = ReturnType<typeof schoolProgress>;
