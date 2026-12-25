import { forwards } from "../config/questChains";
import type { ChatContact } from "../config/questChat";
import { confronts } from "../config/questConfront";
import { DELETED } from "../config/questDialog";
import { scraps, type MagpieKind } from "../config/questMagpie";
import { news, stories } from "../config/questRadio";
import type { LessonId } from "../config/questSchool";
import type { WordId } from "../config/questVoices";
import { combos } from "../config/questWordPairs";
import { REPORTER_ID } from "../config/questGnomes";
import { readChat } from "../storage/questChat";
import { readDialog } from "../storage/questDialog";
import { readGnome } from "../storage/questGnomes";
import { readMagpie, writeMagpie } from "../storage/questMagpie";
import { readPupil } from "../storage/questPupils";
import { adContacts } from "./adContacts";
import { adHearts } from "./adTalk";
import { chatSchool, tourDue } from "./chatSchool";
import { canCatch, caseAsk, kindOf, knownWords, shownClues, weekCase } from "./questDialog";
import { isSulking } from "./questPupils";
import { cannotTell, isRadio, openQuestion, readRadio } from "./questRadio";

/** One thing that can be done right now, told in four scraps. */
export type Hint = {
  id: string;
  kind: MagpieKind;
  /** In whose talk; without it the thing is done on the house itself. */
  who?: string;
  tab?: "say" | "clue" | "words" | "news";
  sheet?: "pocket" | "case";
  /** The message it all begins with. */
  message?: string;
  scraps: string[];
};

/** How many scraps there are: 0 — the bird is away. */
export type Magpie = { level: number; hint: Hint | null; thanks: boolean };

const SCRAPS = 4;
/** So many days in a row have to fail before the first scrap. */
const PATIENCE = 2;
const today = () => new Date().toDateString();

/** A hint must not lean on what she has not been taught yet. */
const lessonOf: Partial<Record<MagpieKind, LessonId>> = { tell: "news", trade: "news", check: "news", choose: "news", ask: "case", accuse: "case", slip: "clue", forward: "forward", pass: "forward", erased: "forward", words: "words" };

const tell = (kind: MagpieKind, words: Record<string, string>) =>
  scraps[kind].map((line) => line.replace(/\{(\w+)\}/g, (_, key: string) => words[key] ?? ""));

/** Everything that would move something today, the most telling first. */
export function possible(contacts: ChatContact[]): Hint[] {
  const hears = (c: ChatContact) =>
    kindOf(c.id) === "gnome" ? readGnome(c.id).hearts > 0 : kindOf(c.id) !== "pupil" || (readPupil(c.id).played && !isSulking(readPupil(c.id)));
  const open = contacts.filter(hears);
  const nameOf = (id: string) => contacts.find((c) => c.id === id)?.name ?? "";
  const list: Hint[] = [];
  const add = (kind: MagpieKind, key: string, words: Record<string, string>, more: Partial<Hint>) =>
    list.push({ id: `${kind}|${key}`, kind, scraps: tell(kind, words), ...more });
  const s = readRadio();
  const started = stories.filter((st) => s.opened[st.id]);

  for (const st of started) if (s.checks[st.id]?.solved && !s.choices[st.id]) add("choose", st.id, { story: st.title }, { sheet: "pocket" });

  for (const { contact, talk, clue } of adContacts()) {
    if (clue.given || !contacts.some((c) => c.id === contact.id)) continue;
    // a heart for every question answered, and one before the first
    const next = talk.talk.find((step) => !readChat(contact.id).some((m) => m.from === "me" && m.text === step.ask));
    if (next) add("lead", `${contact.id}|${next.ask}`, { who: contact.name, text: next.ask }, { who: contact.id, tab: "say" });
  }

  for (const c of contacts) {
    if (!isRadio(c.id)) continue;
    const history = readChat(c.id);
    for (const [card, item] of Object.entries(news)) {
      const message = item.from === c.id && !s.pocket[card] ? history.find((m) => m.from === "them" && m.text === item.text) : undefined;
      if (message) add("take", card, { who: c.name, text: item.text }, { who: c.id, message: message.id });
    }
  }

  const week = weekCase(contacts);
  for (const c of open) {
    const ask = week && caseAsk(contacts, c.id);
    if (ask) add("ask", `${week.n}|${c.id}`, { who: c.name, text: ask.text.replace("🔎 ", "") }, { who: c.id, tab: "say" });
  }

  const wanted = new Set<string>();
  for (const c of open) {
    const q = isRadio(c.id) ? openQuestion(c.id, s) : null;
    if (!q || !isRadio(c.id)) continue;
    const who = c.id;
    const card = q.accept.find((x) => s.pocket[x] && !news[x].secret && !cannotTell(who, x, s));
    if (card) add("tell", `${who}|${card}`, { who: c.name, text: news[card].text }, { who, tab: "news" });
    else q.accept.forEach((x) => s.pocket[x] || wanted.add(x));
  }
  for (const st of started) if (!s.checks[st.id]?.solved) for (const b of st.blanks) if (!b.accept.some((x) => s.pocket[x])) b.accept.forEach((x) => wanted.add(x));
  for (const card of wanted) {
    const { from, price } = news[card];
    if (!price || s.said[card] || !(s.said[`tease:${card}`] || s.pocket[price.after]) || !open.some((c) => c.id === from)) continue;
    const any = Object.keys(s.pocket).find((x) => news[x] && news[x].from !== from && !news[x].secret && !cannotTell(from, x, s));
    if (any) add("trade", `${from}|${card}`, { who: nameOf(from), text: news[any].text }, { who: from, tab: "news" });
  }

  for (const st of started) {
    const check = s.checks[st.id];
    if (check?.solved || check?.day === today()) continue;
    const right = st.blanks.map((b) => b.accept.find((x) => s.pocket[x]));
    if (!right.every((x) => x !== undefined)) continue;
    // one line of the answer, another one after every failed day
    const at = readMagpie().stuck % right.length;
    add("check", st.id, { story: st.title, before: st.blanks[at].before, text: news[right[at]!].text }, { sheet: "pocket" });
  }

  if (week && !week.verdict && week.heard.length === week.suspects.length) {
    add("accuse", String(week.n), { who: week.names[week.liar], honest: week.names[(week.liar + 1) % week.names.length] }, { sheet: "case" });
  }

  const clues = shownClues();
  for (const scene of confronts) {
    const clue = scene.slip && clues.find((c) => c.title === scene.clue);
    if (!clue || !open.some((c) => c.id === scene.who) || !canCatch(`${scene.who}|${clue.id}`)) continue;
    add("slip", `${scene.who}|${clue.id}`, { who: nameOf(scene.who), clue: clue.title, text: scene.reply[scene.slip!.line] }, { who: scene.who, tab: "clue" });
  }

  const reporter = open.find((c) => c.id === REPORTER_ID);
  const asked = new Set(reporter ? readChat(REPORTER_ID).filter((m) => m.forwarded).map((m) => `${m.forwarded}|${m.text}`) : []);
  for (const c of reporter ? contacts : []) {
    const message = readChat(c.id).find((m) => m.from === "them" && m.text.startsWith(DELETED) && !asked.has(`${c.name}|${m.text}`));
    if (message) add("erased", `${c.id}|${message.text}`, { who: c.name, to: reporter!.name }, { who: c.id, message: message.id });
  }

  const { dossier } = readDialog();
  for (const f of forwards) {
    if (!(f.match || f.dossier) || !open.some((c) => c.id === f.to)) continue;
    // he has already told her that
    if (!f.match && dossier[f.about ?? f.from]?.includes(f.dossier!)) continue;
    const from = contacts.find((c) => c.id === f.from);
    const message = from && readChat(f.from).find((m) => m.from === "them" && m.text === f.line);
    if (!message || readChat(f.to).some((m) => m.forwarded === from.name && m.text === f.line)) continue;
    add(f.match ? "forward" : "pass", `${f.from}|${f.to}|${f.match ?? f.dossier}`, { who: from.name, to: nameOf(f.to), text: f.line }, { who: f.from, message: message.id });
  }

  const known = knownWords(contacts);
  for (const combo of combos) {
    const [a, b] = combo.words;
    if (!known.includes(a as WordId) || !known.includes(b as WordId)) continue;
    for (const who of Object.keys(combo.dossier ?? {})) {
      if (!open.some((c) => c.id === who) || readChat(who).some((m) => m.from === "me" && m.text === combo.ask)) continue;
      add("words", `${who}|${a}|${b}`, { who: nameOf(who), a, b }, { who, tab: "words" });
    }
  }
  return list.filter(({ kind }) => !lessonOf[kind] || !chatSchool.isLater(lessonOf[kind]));
}

/** What counts as a success; small talk, hearsay and friendship do not. */
function achieved(): Record<string, number> {
  const radio = readRadio();
  const { confront, dossier, week } = readDialog();
  const lines = Object.values(dossier).flat();
  const answers = new Set([...combos.flatMap((c) => Object.values(c.dossier ?? {})), ...forwards.flatMap((f) => f.dossier ?? [])]);
  const count = (list: unknown[]) => list.filter(Boolean).length;
  return {
    pocket: count(Object.values(radio.pocket).map((how) => how === "heard")),
    answers: Object.values(radio.done).reduce((sum, { n }) => sum + n, 0),
    solved: count(Object.values(radio.checks).map((c) => c.solved)),
    choices: Object.keys(radio.choices).length,
    caught: count(Object.values(confront).map((c) => c.result === "caught")),
    matches: count(lines.map((l) => l.startsWith("🧩"))),
    words: count(lines.map((l) => answers.has(l))),
    erased: count(lines.map((l) => l.startsWith("Стёр: "))),
    leads: adContacts().reduce((sum, { talk, clue, contact }) => sum + adHearts(talk, readChat(contact.id)) + Number(clue.given), 0),
    week: week?.n ?? 0,
    asked: (week?.heard.length ?? 0) + (week?.verdict ? 1 : 0),
  };
}

const levelOf = (stuck: number) => Math.min(SCRAPS, Math.max(0, stuck - PATIENCE + 1));

/** She has come into the chat; `talking` — into a talk itself. Tells whether the bird is there, and with what. */
export function visitMagpie(contacts: ChatContact[], talking = false): Magpie {
  // while the house is being shown to her nothing counts
  if (tourDue()) return { level: 0, hint: null, thanks: false };
  const s = readMagpie();
  const score = achieved();
  const first = !s.day;
  const rose = !first && Object.entries(score).some(([key, n]) => key !== "week" && n > (key === "asked" && score.week !== s.score.week ? 0 : (s.score[key] ?? n)));
  if (rose) {
    if (levelOf(s.stuck) && s.about) s.thanks = today();
    Object.assign(s, { stuck: 0, moved: true, about: "" });
  }
  if (s.day !== today()) {
    if (s.tried && !s.moved) s.stuck += 1;
    Object.assign(s, { day: today(), tried: false, moved: false });
  }
  s.score = score;
  const list = possible(contacts);
  if (talking && list.length) s.tried = true;
  const level = levelOf(s.stuck);
  const hint = level ? (list.find(({ id }) => id === s.about) ?? list[0] ?? null) : null;
  if (hint) s.about = hint.id;
  writeMagpie(s);
  return { level: hint ? level : 0, hint, thanks: s.thanks === today() };
}

/** For the author's menu and the checks: as if so many scraps were due today. */
export function setMagpie(level: number) {
  writeMagpie({ ...readMagpie(), day: today(), tried: false, moved: false, stuck: level ? level + PATIENCE - 1 : 0, score: achieved(), about: "", thanks: "" });
}
