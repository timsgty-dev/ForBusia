import { isUnderground } from "./questCoup";
import type { ChatContact } from "../config/questChat";
import { forwards } from "../config/questChains";
import { confronts, type Confront } from "../config/questConfront";
import {
  caseTexts,
  DELETED,
  dialogTexts,
  life,
  restored,
  STAFF_ID,
  staffSolo,
  staffTopics,
  weekCases,
  words,
} from "../config/questDialog";
import { moreDeleted, moreWords } from "../config/questMore";
import { gnomeContacts, REPORTER_ID } from "../config/questGnomes";
import type { Evidence } from "../config/questIdeas";
import { boss } from "../config/questHQ";
import { hours, openers, type Opener } from "../config/questOpeners";
import { pupils } from "../config/questPupils";
import { DRIVER_ID } from "../config/questTram";
import { ownWords } from "../config/questOwnWords";
import { ids, voices, type Alias, type ClueId, type Voice, type WordId } from "../config/questVoices";
import { combos, pairAsks, timPairs } from "../config/questWordPairs";
import { YADVIGA_ID } from "../config/questYadviga";
import { readChat, writeChat, type ChatMessage } from "../storage/questChat";
import { changeDialog, readDialog } from "../storage/questDialog";
import { readGnome } from "../storage/questGnomes";
import { readHQ, writeHQ } from "../storage/questHQ";
import { readPupil } from "../storage/questPupils";
import { asAdContact } from "./adContacts";
import { dark } from "./questBills";
import { addPoints } from "./gnomeTrust";
import { asksMore, understand, type Meaning } from "./herWords";
import { quirks } from "../config/questFriendship";
import { allClues, toggleLink } from "./questHQ";
import { litYesterday, readLanterns } from "./questLanterns";
import { isSulking } from "./questPupils";

const today = () => new Date().toDateString();

/** Which kind of contact he is. */
export function kindOf(id: string): "tim" | "driver" | "yadviga" | "gnome" | "pupil" {
  if (id === "tim") return "tim";
  if (id === DRIVER_ID) return "driver";
  if (id === YADVIGA_ID) return "yadviga";
  return id.startsWith("pupil-") ? "pupil" : "gnome";
}

const aliases = new Map<string, Alias>(Object.entries(ids).map(([alias, id]) => [id, alias as Alias]));
/** His way of speaking. */
export const voiceOf = (id: string): Voice => voices[aliases.get(id) ?? "tim"];

const pick = <T,>(list: T[], seed: number) => list[seed % list.length];

/** His lines appear in the chat at once and are marked as news. */
export function say(id: string, lines: string[], who?: string) {
  if (isUnderground(who ?? id)) return;
  const at = Date.now();
  const history = readChat(id);
  writeChat(id, [
    ...history,
    ...lines.map((text, i): ChatMessage => ({ id: `d-${at}-${history.length + i}`, from: "them", text, at: at + i, who })),
  ]);
  changeDialog((d) => void (d.unread[id] = true));
}

export const note = (id: string, line: string) =>
  changeDialog((d) => {
    const list = (d.dossier[id] ??= []);
    if (!list.includes(line)) list.push(line);
  });

const heard = (history: ChatMessage[], line: string) => history.some((m) => m.from === "them" && m.text === line);

/* ---------- evidence ---------- */

/** Clues a gnome has decoded, and those that were on the board before him. */
export function shownClues(): Evidence[] {
  const hq = readHQ();
  return allClues().filter((c) => hq.reports[c.id] || !hq.kept || hq.kept.includes(c.id));
}

/** Only those who hide something can be caught at their word. */
export const hidesSomething = (who: string) => ["tim", "driver", "yadviga"].includes(kindOf(who));

/** Today he will not hear of it any more. */
export const closedToday = (who: string, clueId: string) => {
  const c = readDialog().confront[`${who}|${clueId}`];
  return c?.result === "miss" && c.day === today();
};

/** Whether she may still try to catch him in this scene. */
export const canCatch = (check: string) => {
  if (!hidesSomething(check.split("|")[0])) return false;
  const done = readDialog().confront[check];
  return !done || done.result === "near" || (done.result !== "caught" && done.day !== today());
};

export const confrontOf = (who: string, clue: string): Confront | undefined =>
  confronts.find((c) => c.who === who && c.clue === clue);

export function clueReply(who: string, clue: Evidence, history: ChatMessage[]): string[] {
  const voice = voiceOf(who);
  if (readDialog().confront[`${who}|${clue.id}`]?.result === "caught") return [voice.caught ?? voice.seen];
  const scene = confrontOf(who, clue.title);
  // a scene with a slip is played again, so that she can try once more another day
  if (!scene?.slip && history.some((m) => m.from === "me" && m.clue === clue.id)) return [voice.seen];
  if (scene) return scene.reply;
  const lines = voice.clues[clue.id as ClueId] ?? [voice.seen];
  // the one who decoded it remembers that
  return voice.decoded && readHQ().reports[clue.id]?.by === who ? [voice.decoded, ...lines] : lines;
}

/** She taps a phrase of his answer. Returns her question and his lines, or only his. */
export function catchSlip(check: string, line: string): { ask?: string; reply: string[] } | null {
  const [who, clueId] = check.split("|");
  if (!canCatch(check)) return null;
  const clue = allClues().find((c) => c.id === clueId);
  if (!clue) return null;
  const scene = confrontOf(who, clue.title);
  const slip = scene?.slip;
  const hit = slip !== undefined && scene!.reply[slip.line] === line;
  // the first miss gets a hint, the second closes the subject till tomorrow
  const last = readDialog().confront[check];
  const second = !slip || (last?.result === "near" && last.day === today());
  changeDialog((d) => void (d.confront[check] = { result: hit ? "caught" : second ? "miss" : "near", day: today() }));
  if (!hit) return { reply: [slip ? (second ? slip.miss : slip.near) : voiceOf(who).miss!] };
  note(who, slip.dossier);
  // a thread on the board: it shows as soon as the clue hangs there
  toggleLink(clueId, "stranger", false);
  return { ask: slip.ask, reply: slip.caught };
}

/* ---------- forwarding ---------- */

/** What goes to the reporter goes to the paper, and he who said it finds out. Once a day. */
function blab(from: string) {
  const text = voiceOf(from).blabbed;
  const key = `blab|${from}`;
  if (!text || readDialog().life[key] === today()) return;
  changeDialog((d) => {
    d.life[key] = today();
    d.later.push({ at: Date.now() + 3_600_000, id: from, text });
  });
  if (kindOf(from) !== "gnome") return;
  // the paper costs some friendship, but never the last heart
  const { hearts, points = 0 } = readGnome(from);
  // one of them likes to be in the paper
  addPoints(from, quirks[from]?.double === "paper" ? 15 : hearts > 1 ? -15 : -Math.min(15, points), "paper");
}

/** How `to` takes the words of `from`; `history` is the chat they are sent to. */
export function forwardReply(
  from: string,
  fromName: string,
  to: string,
  line: string,
  history: ChatMessage[],
): { reply: string[]; match?: string } {
  if (kindOf(to) === "pupil" && isSulking(readPupil(to))) return { reply: [] };
  const voice = voiceOf(to);

  if (line.startsWith(DELETED)) {
    if (to !== REPORTER_ID) return { reply: [voice.blank] };
    const text = line.slice(1);
    note(from, `Стёр: «${text}»`);
    return { reply: restored.map((l) => l.replace("{text}", text)) };
  }

  const before = history.filter((m) => m.forwarded);
  if (before.some((m) => m.forwarded === fromName && m.text === line)) return { reply: [voice.again] };
  if (to === REPORTER_ID && from !== REPORTER_ID) blab(from);

  const chain = forwards.find((f) => f.from === from && f.to === to && f.line === line);
  if (chain) {
    const about = chain.about ?? from;
    if (chain.dossier) note(about, chain.dossier);
    if (chain.match) note(about, `🧩 ${chain.match}`);
    return { reply: chain.reply, match: chain.match };
  }

  // a word in the line that he has something to say about
  const word = words.find((w) => voice.topics?.[w.id] && w.find.test(line));
  const topic = word && voice.topics?.[word.id];
  if (topic && !heard(history, topic)) return { reply: [topic] };

  // what he thinks of the one who said it, and then whatever else
  const teller = aliases.get(from);
  const about = (teller && voice.about[teller]) ?? (kindOf(from) === "pupil" ? voice.about.pupil : undefined);
  if (about && !heard(history, about)) return { reply: [about] };
  return { reply: [voice.more.find((l) => !heard(history, l)) ?? pick(voice.more, before.length)] };
}

/* ---------- words ---------- */

/** The words that have come up in any chat or clue. */
export function knownWords(contacts: ChatContact[]): WordId[] {
  const said = [
    ...contacts.flatMap((c) =>
      readChat(c.id)
        .filter((m) => m.from === "them" && !m.text.startsWith(DELETED))
        .map((m) => m.text),
    ),
    ...shownClues().map((c) => `${c.title} ${c.text}`),
  ].join(" \n ");
  return words.filter((w) => w.find.test(said)).map((w) => w.id);
}

export function wordQuestion(who: string, a: WordId, b: WordId, history: ChatMessage[]): { ask: string; reply: string[] } {
  const order = words.map((w) => w.id as WordId);
  const [x, y] = [a, b].sort((p, q) => order.indexOf(p) - order.indexOf(q));
  const voice = voiceOf(who);
  const combo = combos.find((c) => c.words.includes(x) && c.words.includes(y));
  const ask = combo?.ask ?? pairAsks[`${x}+${y}`];
  if (history.some((m) => m.from === "me" && m.text === ask)) return { ask, reply: [voice.again] };

  const special = combo?.reply[who];
  if (special) {
    const line = combo.dossier?.[who];
    if (line) note(who, line);
    return { ask, reply: special };
  }
  if (who === "tim") return { ask, reply: timPairs[`${x}+${y}`] };
  return { ask, reply: [voice.words![x], voice.words![y]] };
}

/* ---------- her own words ---------- */

/** The line he has not used for the longest time, so that he never repeats himself in a row. */
export function leastUsed(lines: string[], history: ChatMessage[]): string {
  const said = history.map((m) => (m.from === "them" ? m.text : ""));
  return lines.reduce((best, line) => (said.lastIndexOf(line) < said.lastIndexOf(best) ? line : best));
}

/** What he thinks of somebody or something she has mentioned; null when he has already said it. */
export function mentioned(id: string, text: string, history: ChatMessage[]): string | null {
  const said = understand(text);
  const voice = voiceOf(id);
  const lines =
    said.kind === "person"
      ? said.who.filter((a) => ids[a] !== id).map((a) => voice.about[a] ?? (kindOf(ids[a]) === "pupil" ? voice.about.pupil : undefined))
      : said.kind === "word"
        ? [voice.topics?.[said.word], voice.words?.[said.word]]
        : [];
  return lines.find((l) => l !== undefined && !heard(history, l)) ?? null;
}

/** What he says to words of hers that are not one of the ready phrases. */
export function ownReply(id: string, text: string, history: ChatMessage[]): string {
  const said = understand(text);
  const voice = voiceOf(id);
  const own = ownWords[aliases.get(id)!]!;
  if (said.kind === "means") {
    const lines = meaningLines(id, said.what);
    const line = lines.length ? leastUsed(lines, history) : null;
    if (line) return history.filter((m) => m.from === "them").at(-1)?.text === line ? voice.again : line;
  }
  const line = mentioned(id, text, history);
  if (line) return line;
  const asks = said.kind === "other" ? said.asks : text.trim().endsWith("?");
  return leastUsed(asks ? [...own.ask, ...grumbles(id)] : [...own.say, ...grumbles(id)], history);
}

const grumbles = (id: string) => gnomeContacts.find((g) => g.id === id)?.grumbles ?? [];

/** «Почему?» about his last words; null when she asks about something else. */
export function moreReply(id: string, history: ChatMessage[], text: string): string[] | null {
  const last = [...history].reverse().find((m) => m.from === "them");
  if (!last || !asksMore(text)) return null;
  if (last.text.startsWith(DELETED)) return [moreDeleted];
  const opener = openers.find((o) => o.who === id && o.text.at(-1) === last.text);
  return [opener?.more ?? leastUsed(moreWords[aliases.get(id)!], history)];
}

/** Everything he has for one meaning of her words, the first line of the voice first. */
function meaningLines(id: string, what: Meaning): string[] {
  const own = ownWords[aliases.get(id)!]!;
  const first = (voiceOf(id).own as Partial<Record<Meaning, string>> | undefined)?.[what];
  const second = (own.second as Partial<Record<Meaning, string>>)[what];
  const rest = (own as Partial<Record<Meaning, string[]>>)[what] ?? [];
  return [first, second, ...rest].filter((l) => l !== undefined);
}

/** He has not understood her: such a line gives way to a goodbye. */
export const isFiller = (id: string, line: string) => {
  const own = ownWords[aliases.get(id) ?? "tim"];
  return [...(own?.ask ?? []), ...(own?.say ?? []), ...grumbles(id)].includes(line);
};

/* ---------- they write first ---------- */

/** The message of his that is waiting for one of the ready answers. */
export function openerOf(id: string, history: ChatMessage[]): Opener | null {
  const last = history.at(-1);
  if (!last || last.from !== "them") return null;
  // having explained himself, he still waits for the answer
  return openers.find((o) => o.who === id && (o.text.at(-1) === last.text || o.more === last.text)) ?? null;
}

export function openerAnswer(id: string, history: ChatMessage[], text: string): string[] | null {
  const answer = openerOf(id, history)?.answers.find((a) => a.say === text);
  if (!answer) return null;
  if (answer.dossier) note(id, answer.dossier);
  return answer.reply;
}

const idle = (id: string) => !readChat(id).some((m) => m.seen === false || m.owed?.length);

/** His openers that fit this hour. */
const due = (id: string, hour: number) => openers.filter((o) => o.who === id && hours[o.when](hour));

/** Whether he is at ease with her enough to write out of the blue. */
function speaks(id: string): boolean {
  if (kindOf(id) === "pupil") {
    const state = readPupil(id);
    return state.played && !isSulking(state);
  }
  if (kindOf(id) === "gnome") {
    const p = readGnome(id);
    return p.hearts > 0 && Boolean(p.warm);
  }
  // the driver and Yadviga only after they have given what they had
  return Boolean(asAdContact(id)?.clue.given ?? true);
}

/** An opener is not heard twice within three weeks. */
const REPEAT_AFTER = 21 * 86_400_000;

/** What he could open with now: a new one, else one long forgotten, else nothing. */
function toSay(id: string, hour: number, seed: number): Opener | null {
  const history = readChat(id);
  const backwards = [...history].reverse();
  const last = (o: Opener) => backwards.find((m) => m.from === "them" && m.text === o.text.at(-1))?.at;
  const list = due(id, hour);
  const fresh = list.filter((o) => last(o) === undefined);
  if (fresh.length) return pick(fresh, seed);
  const forgotten = list.filter((o) => Date.now() - last(o)! > REPEAT_AFTER);
  return forgotten.length ? pick(forgotten, seed) : null;
}

/** Once a day per key. */
function open(key: string, id: string, hour: number, seed: number) {
  if (readDialog().life[key] === today() || !idle(id)) return;
  const chosen = toSay(id, hour, seed);
  if (!chosen) return;
  changeDialog((d) => void (d.life[key] = today()));
  say(id, chosen.text);
}

/** Brings everything that has been written while she was away. */
export function deliverLife(contacts: ChatContact[]) {
  const now = new Date();
  const hour = now.getHours();
  const seed = Math.floor(now.getTime() / 86_400_000);
  const has = (id: string) => contacts.some((c) => c.id === id);
  const ready = (id: string) => has(id) && speaks(id) && due(id, hour).length > 0;

  for (const l of readDialog().later.filter((x) => x.at <= now.getTime() && has(x.id) && idle(x.id))) {
    changeDialog((d) => void (d.later = d.later.filter((x) => x.id !== l.id)));
    say(l.id, [l.text]);
  }

  for (const id of ["tim", YADVIGA_ID, DRIVER_ID]) {
    if (ready(id)) open(`open|${id}|${due(id, hour)[0].when}`, id, hour, seed);
  }
  // of the gnomes and of the pupils only one a day speaks up
  for (const [key, group] of [["open|gnome", gnomeContacts.map((g) => g.id)], ["open|pupil", pupils.map((p) => p.id)]] as const) {
    const eager = group.filter((id) => ready(id) && toSay(id, hour, seed));
    if (eager.length) open(key, pick(eager, seed), hour, seed);
  }

  const once = (key: string, id: string, text: string) => {
    if (readDialog().life[key] === today() || !has(id) || !idle(id)) return;
    changeDialog((d) => void (d.life[key] = today()));
    say(id, [text]);
  };
  const hq = readHQ();
  const worker = hq.staff[seed % (hq.staff.length || 1)];
  if (worker) {
    const l = readLanterns();
    if (dark(hq)) once("dark", worker.id, life.dark);
    else if (l.best > 0 && litYesterday(l) < 5) once("lanterns", worker.id, life.lanterns);
  }
  const report = Object.values(hq.reports).find((r) => !r.read && !r.pinned);
  if (report && report.by !== boss.id) once("report", report.by, life.report);
}

export const readContact = (id: string) => {
  if (readDialog().unread[id]) changeDialog((d) => void delete d.unread[id]);
};

/** What is written under his name right now. */
export function statusOf(contact: ChatContact): string {
  const hour = new Date().getHours();
  const night = hour >= 23 || hour < 7;
  if (contact.id === "tim") return night ? "был недавно" : "в сети";
  if (contact.id === YADVIGA_ID) return night ? "спит" : "на кухне";
  if (contact.id === DRIVER_ID) return "за рулём";
  if (kindOf(contact.id) === "gnome") {
    if (readHQ().jobs.some((j) => j.by === contact.id && j.until > Date.now())) return "разбирает улику";
    if (night) return "спит стоя";
  }
  return contact.status;
}

export const isOnline = (contact: ChatContact) => /в сети|на кухне|за рулём|разбирает/.test(statusOf(contact));

/* ---------- the common chat of the staff ---------- */

const allTopics = [...staffTopics, ...staffSolo];

export const staffMembers = () => {
  const hq = readHQ();
  const ids = hq.staff.map((w) => w.id).filter((id) => !isUnderground(id));
  if (ids.length && hq.boss) ids.push(boss.id);
  return ids;
};

export const speaker = (id: string) =>
  id === boss.id ? boss : gnomeContacts.find((g) => g.id === id);

/** A new quarrel once a day, while somebody works for her. Alone, he talks to the furniture. */
export function deliverStaffTalk() {
  const members = staffMembers();
  const n = members.length;
  if (!n || readDialog().staffDay === today()) return;
  const day = Math.floor(Date.now() / 86_400_000);
  const list = n > 1 ? staffTopics : staffSolo;
  const topic = list[day % list.length];
  // two of them at a time, not always the same two
  const first = day % n;
  const cast = n > 1 ? [members[first], members[(first + 1 + (day % (n - 1))) % n]] : [members[0]];
  changeDialog((d) => {
    d.staffDay = today();
    d.staffTopic = allTopics.indexOf(topic);
    d.staffCast = cast;
  });
  for (const [who, text] of topic.lines) say(STAFF_ID, [text], cast[who % cast.length]);
}

/** What she can say into the quarrel that is going on. */
export const staffOptions = () => {
  const n = readDialog().staffTopic;
  return n === undefined ? [] : allTopics[n].options;
};

export function answerStaff(option: number) {
  const chosen = staffOptions()[option];
  if (!chosen) return;
  const cast = readDialog().staffCast ?? staffMembers();
  const at = Date.now();
  writeChat(STAFF_ID, [...readChat(STAFF_ID), { id: `m-${at}`, from: "me", text: chosen.say, at, seen: true }]);
  for (const [who, text] of chosen.reply) say(STAFF_ID, [text], cast[who % cast.length]);
  if (chosen.side !== undefined) {
    const id = cast[chosen.side % cast.length];
    if (id !== boss.id) addPoints(id, 8, "staff");
  }
  changeDialog((d) => {
    d.staffTopic = undefined;
    delete d.unread[STAFF_ID];
  });
}

export const staffPreview = () => {
  const last = readChat(STAFF_ID).at(-1);
  return last ? last.text : dialogTexts.staffStatus;
};

/* ---------- the case of the week ---------- */

/** Who of the three plays which part: the liar must not always stand in the same place. */
const orders = [[0, 1, 2], [1, 0, 2], [0, 2, 1], [2, 1, 0], [2, 0, 1], [1, 2, 0]];
/** Each three weeks he stands once in every place, in an order that cannot be guessed. */
function castOf(n: number, liar: number): number[] {
  const three = Math.floor(n / 3);
  const place = orders[(three * three * 7 + three * 11) % 13 % 6][n % 3];
  const honest = [0, 1, 2].filter((part) => part !== liar);
  return [0, 1, 2].map((i) => (i === place ? liar : honest.shift()!));
}

const weekNow = () => Math.floor((Date.now() / 86_400_000 + 3) / 7);

/** Two in one window cannot say «я был один». */
const pairs = ["friend-pilczyce", "friend-borek"];
/** Болизуб says the same words with a hand on his cheek. */
const inVoice = (id: string, line: string) =>
  id === "friend-tarnogaj" ? line.replace(/[сзСЗ]/g, (c) => ({ с: "ш", з: "ж", С: "Ш", З: "Ж" })[c]!) : line;

/** This week's case with its three suspects; null until three gnomes would talk to her. */
export function weekCase(contacts: ChatContact[]) {
  const talks = (id: string) => readGnome(id).hearts > 0;
  const known = contacts.filter((c) => (c.id.startsWith("friend-") || c.id === REPORTER_ID) && !pairs.includes(c.id) && talks(c.id));
  if (known.length < 3) return null;
  const n = weekNow();
  let week = readDialog().week;
  // a suspect who has blocked her before being asked would stop the case for good
  if (week?.n !== n || week.suspects.some((id) => !week!.heard.includes(id) && !talks(id))) {
    const suspects = [0, 1, 2].map((i) => known[(n + i) % known.length].id);
    week = changeDialog((d) => void (d.week = { n, heard: [], suspects })).week!;
  }
  const file = weekCases[n % weekCases.length];
  const names = week.suspects.map((id) => gnomeContacts.find((g) => g.id === id)!.name);
  const parts = castOf(n, file.liar);
  const says = parts.map((p, i) => inVoice(week.suspects[i], file.says[p]).replace("{a}", names[parts.indexOf(0)]).replace("{b}", names[parts.indexOf(1)]));
  const proofs = [0, 1, 2].map((i) => file.proofs[(i + n) % 3]);
  return { ...week, file, names, says, liar: parts.indexOf(file.liar), proofs };
}

/** The phrase in a suspect's chat; null when there is nothing to ask him. */
export function caseAsk(contacts: ChatContact[], id: string) {
  const c = weekCase(contacts);
  const i = c?.suspects.indexOf(id) ?? -1;
  if (!c || i < 0 || c.verdict || c.heard.includes(id)) return null;
  return { text: `🔎 ${c.file.ask}`, reply: [c.says[i]] };
}

export const heardSuspect = (id: string) => changeDialog((d) => void d.week?.heard.push(id));

/** Where the case goes on from his chat: the next witness, or the verdict; null when he has nothing to do with it. */
export function caseNext(contacts: ChatContact[], id: string): { id?: string; text: string } | null {
  const c = weekCase(contacts);
  if (!c || c.verdict || !c.heard.includes(id)) return null;
  const next = c.suspects.findIndex((s) => !c.heard.includes(s));
  return next < 0 ? { text: caseTexts.toCase } : { id: c.suspects[next], text: caseTexts.toNext.replace("{name}", c.names[next]) };
}

export function accuse(contacts: ChatContact[], index: number, proof: string) {
  const c = weekCase(contacts);
  if (!c || c.verdict) return;
  const right = index === c.liar;
  const proved = proof === c.file.proofs[0];
  changeDialog((d) => void (d.week!.verdict = !right ? "wrong" : proved ? "right" : "half"));
  if (right) {
    const hq = readHQ();
    hq.money += proved ? caseTexts.reward : caseTexts.halfReward;
    writeHQ(hq);
    return;
  }
  const id = c.suspects[index];
  // he takes it to heart, but not the last one
  const { hearts, points = 0 } = readGnome(id);
  addPoints(id, hearts > 1 ? -20 : -Math.min(20, points), "accused");
  say(id, [voiceOf(id).accused ?? caseTexts.wrong]);
}
