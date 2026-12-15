// The editor's red pen over their newspaper. There is no one reading it really: the
// corrections come from rules over her own words, dates and photos. The words he
// writes are in src/config/questPaper.ts (editorPen).
import { editorPen as pen, issue, rubrics, type RubricId } from "../config/questPaper";
import type { PaperItem, PaperState } from "../storage/questPaper";

/** A piece of her text: as she wrote it, or crossed out with his word above. */
export type Piece = string | { wrong: string; right: string };

type Found = { at: number; length: number; right: string };

const MAX_FIXES = 3;

const keepCase = (word: string, right: string) =>
  word[0] === word[0].toUpperCase() ? right[0].toUpperCase() + right.slice(1) : right;

/** The proofreader's corrections in one text, at most three, in their order. */
export function proofread(text: string): Piece[] {
  const found: Found[] = [];
  // е instead of ё
  const yo = new RegExp(`(?<![\\p{L}])(${Object.keys(pen.yo).join("|")})(?![\\p{L}])`, "giu");
  for (const m of text.matchAll(yo)) {
    found.push({ at: m.index!, length: m[0].length, right: keepCase(m[0], pen.yo[m[0].toLowerCase()]) });
  }
  // three dots, a row of ! or ?
  for (const m of text.matchAll(/\.{3}/g)) found.push({ at: m.index!, length: 3, right: "…" });
  for (const m of text.matchAll(/([!?])\1+/g)) found.push({ at: m.index!, length: m[0].length, right: m[1] });
  // straight quotes
  for (const m of text.matchAll(/"([^"\n]{1,60})"/g)) found.push({ at: m.index!, length: m[0].length, right: `«${m[1]}»` });
  // the same word twice in a row
  for (const m of text.matchAll(/(?<![\p{L}])(\p{L}{2,})(\s+)\1(?![\p{L}])/giu)) {
    found.push({ at: m.index! + m[1].length + m[2].length, length: m[1].length, right: "" });
  }
  // a small letter at the start, no full stop at the end
  const first = text.search(/\p{L}/u);
  if (first >= 0 && /\p{Ll}/u.test(text[first])) found.push({ at: first, length: 1, right: text[first].toUpperCase() });
  const end = text.trimEnd();
  if (end && !/[.!?…»)"]$/u.test(end) && !/\p{Extended_Pictographic}$/u.test(end)) {
    found.push({ at: end.length, length: 0, right: "." });
  }

  found.sort((a, b) => a.at - b.at);
  const chosen: Found[] = [];
  for (const f of found) {
    const last = chosen[chosen.length - 1];
    if (last && f.at < last.at + last.length) continue;
    chosen.push(f);
  }
  // when there are many, the end of the text keeps its full stop: it is the funniest
  const picked = chosen.length > MAX_FIXES ? [...chosen.slice(0, MAX_FIXES - 1), chosen[chosen.length - 1]] : chosen;
  const pieces: Piece[] = [];
  let from = 0;
  for (const f of picked) {
    if (f.at > from) pieces.push(text.slice(from, f.at));
    pieces.push({ wrong: text.slice(f.at, f.at + f.length), right: f.right });
    from = f.at + f.length;
  }
  if (from < text.length) pieces.push(text.slice(from));
  return pieces;
}

/** His word in the margin about one text: what it is about, else how long, else the photo. */
function reaction(item: PaperItem, used: Set<string>, fallback: string): string {
  const text = ` ${(item.text ?? "").toLowerCase()} `;
  const has = (word: string) => new RegExp(`(?<![\p{L}])${word}`, "u").test(text);
  const fresh = (lines: readonly string[]) => lines.find((line) => !used.has(line));
  for (const theme of pen.themes) {
    if (theme.words.some(has)) {
      const line = fresh(theme.say);
      if (line) return line;
    }
  }
  const length = item.text?.trim().length ?? 0;
  const byShape =
    length && length < 70 ? fresh(pen.short) : length > 450 ? fresh(pen.long) : !item.photo && length ? fresh(pen.noPhoto) : undefined;
  if (byShape) return byShape;
  return used.has(fallback) ? (fresh(issue.storyRemarks) ?? fallback) : fallback;
}

/** The best line of the issue: one of her sentences, framed on the front page. */
function bestLine(paper: PaperState): string | undefined {
  const texts = [paper.items.main?.text, ...rubrics.map((r) => paper.items[r.id]?.text), ...paper.stories.map((s) => s.text)];
  let best: string | undefined;
  let score = -Infinity;
  for (const text of texts) {
    if (!text) continue;
    for (const raw of text.split(/(?<=[.!?…])\s+|\n+/)) {
      const line = raw.trim();
      if (line.length < 18 || line.length > 140) continue;
      const lower = line.toLowerCase();
      const warm = pen.warmWords.filter((word) => lower.includes(word)).length;
      const s = warm * 3 + (line.length > 30 && line.length < 100 ? 2 : 0) - Math.abs(line.length - 65) / 40;
      if (s > score) {
        score = s;
        best = line;
      }
    }
  }
  return best;
}

const MONTHS = [
  ["январ", "январь"], ["феврал", "февраль"], ["март", "март"], ["апрел", "апрель"],
  ["ма[йяе]", "май"], ["июн", "июнь"], ["июл", "июль"], ["август", "август"],
  ["сентябр", "сентябрь"], ["октябр", "октябрь"], ["ноябр", "ноябрь"], ["декабр", "декабрь"],
] as const;

/** The month of one date as they wrote it: «март», «14 февраля», «05.07»; −1 if none. */
function monthOf(date: string): number {
  const lower = date.toLowerCase();
  const named = MONTHS.findIndex(([stem]) => new RegExp(`(?<![\\p{L}])${stem}`, "u").test(lower));
  if (named >= 0) return named;
  const digits = lower.match(/\b\d{1,2}[./](\d{1,2})\b/);
  const n = digits ? Number(digits[1]) : 0;
  return n >= 1 && n <= 12 ? n - 1 : -1;
}

/** Which month is missing from their chronicle. */
function gap(paper: PaperState): string {
  const months = new Set(paper.stories.map((s) => monthOf(s.date ?? "")).filter((m) => m >= 0));
  if (months.size === 0) return pen.noDates;
  if (months.size >= 11) return pen.fullYear;
  const sorted = [...months].sort((a, b) => a - b);
  // the empty month in the middle of what they remember, else the nearest after it
  const lo = sorted[0];
  const hi = sorted[sorted.length - 1];
  const empty = Array.from({ length: 12 }, (_, m) => m).filter((m) => !months.has(m));
  const inside = empty.filter((m) => m > lo && m < hi);
  const middle = (lo + hi) / 2;
  const pool = inside.length ? inside : empty;
  const month = pool.reduce((a, b) => (Math.abs(b - middle) < Math.abs(a - middle) ? b : a));
  return pen.gap.replace("{month}", MONTHS[month][1]);
}

export type PaperEdits = {
  /** The margin line for each rubric and each event. */
  remarks: Partial<Record<RubricId, string>> & Record<string, string>;
  best?: string;
  gap: string;
  /** He found something to correct in her texts. */
  fixed: boolean;
};

/** Everything he writes over their newspaper, worked out once. */
export function editPaper(paper: PaperState): PaperEdits {
  const used = new Set<string>();
  const remarks: Record<string, string> = {};
  for (const rubric of rubrics) {
    const item = paper.items[rubric.id];
    if (!item) continue;
    remarks[rubric.id] = reaction(item, used, rubric.remark);
    used.add(remarks[rubric.id]);
  }
  paper.stories.forEach((story, i) => {
    remarks[story.id] = reaction(story, used, issue.storyRemarks[i % issue.storyRemarks.length]);
    used.add(remarks[story.id]);
  });
  const texts = [...rubrics.map((r) => paper.items[r.id]?.text), ...paper.stories.map((s) => s.text)];
  const fixed = texts.some((text) => text && proofread(text).some((piece) => typeof piece !== "string"));
  return { remarks, best: bestLine(paper), gap: gap(paper), fixed };
}
