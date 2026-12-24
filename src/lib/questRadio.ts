import { news, questions, radioPeople, radioTexts, stories, type Question, type RadioPerson, type Story } from "../config/questRadio";
import type { ChatContact } from "../config/questChat";
import { readGnome } from "../storage/questGnomes";
import { readJsonRadio, writeRadio, type RadioState } from "../storage/questRadio";
import { addPoints, POINTS } from "./gnomeTrust";
import { note, say } from "./questDialog";

/** A secret told: he is hurt, but the last heart stays. */
const POINTS_SECRET = 40;
/** A choice that goes against him costs less than a secret. */
const POINTS_AGAINST = 20;
/** A card whose teller she has not found comes by hearsay. */
const RUMOR_DAYS = 3;

const today = () => new Date().toDateString();
const daysSince = (day: string) => Math.round((Date.parse(today()) - Date.parse(day)) / 86_400_000);

export const isRadio = (id: string): id is RadioPerson => (radioPeople as readonly string[]).includes(id);
export const storyOf = (who: string): Story | undefined => stories.find((s) => (s.people as string[]).includes(who));

export const readRadio = readJsonRadio;

function change(edit: (s: RadioState) => void): RadioState {
  const state = structuredClone(readRadio());
  edit(state);
  writeRadio(state);
  return state;
}

export const cardOfText = (text: string) => Object.keys(news).find((id) => news[id].text === text);

export const takeNews = (id: string) => change((s) => void (s.pocket[id] ??= "heard"));

/** What the gnome wants to know now; the next one comes a day after the last answer. */
export function openQuestion(who: string, s = readRadio()): Question | null {
  const story = storyOf(who);
  if (!isRadio(who) || !story || !s.opened[story.id]) return null;
  const list = questions[who];
  const done = s.done[who];
  if (!list || (done && done.day === today())) return null;
  return list[done?.n ?? 0] ?? null;
}

/** A gnome's points only: the others have no hearts. */
const reward = (who: string, points: number, source?: "news" | "secret") => (who.startsWith("friend-") ? addPoints(who, points, source) : []);

/** Takes points away without breaking the last heart. */
function hurt(who: string, points: number, source?: "secret") {
  if (!who.startsWith("friend-")) return;
  const { hearts, points: have = 0 } = readGnome(who);
  // the spread of a named source could take more than he has
  if (hearts > 1) addPoints(who, -points, source);
  else addPoints(who, -Math.min(points, have));
}

/** Stories begin one a day; the pioneers speak first; what nobody can tell her arrives by itself. */
export function deliverRadio(contacts: ChatContact[]) {
  const present = new Set(contacts.map((c) => c.id));
  const before = readRadio();
  if (!Object.values(before.opened).includes(today())) {
    // the singer's story is told by the gnomes: Tim, the driver and Yadviga alone do not start it
    const next = stories.find((s) => !before.opened[s.id] && s.people.some((id) => !["tim", "driver", "yadviga"].includes(id) && present.has(id)));
    if (next) change((s) => void (s.opened[next.id] = today()));
  }
  const open = (story: string) => Boolean(readRadio().opened[story]);

  for (const [id, card] of Object.entries(news)) {
    if (!card.starter || !open(card.story) || !present.has(card.from) || readRadio().said[id]) continue;
    change((s) => void (s.said[id] = true));
    say(card.from, [card.text]);
  }

  // who has something to swap says so once
  for (const [id, card] of Object.entries(news)) {
    const s = readRadio();
    if (!card.price || !open(card.story) || s.said[id] || s.said["tease:" + id] || !present.has(card.from)) continue;
    // nothing to wait for if the card it follows can never come
    if (!s.pocket[card.price.after] && present.has(news[card.price.after].from)) continue;
    change((x) => void (x.said["tease:" + id] = true));
    say(card.from, [card.price.tease]);
  }

  // what follows from her decision comes the next day
  for (const story of stories) {
    const s = readRadio();
    const choice = s.choices[story.id];
    const later = choice && story.choice.options[choice.pick]?.later;
    if (!later || s.said["later:" + story.id] || choice.day === today()) continue;
    change((x) => void (x.said["later:" + story.id] = true));
    say(later.from, later.lines);
  }

  const s = readRadio();
  const needed = new Set<string>();
  for (const id of radioPeople) if (present.has(id)) openQuestion(id, s)?.accept.forEach((c) => needed.add(c));
  for (const story of stories) if (s.opened[story.id]) story.blanks.forEach((b) => needed.add(b.accept[0]));
  for (const card of needed) {
    if (s.pocket[card] || present.has(news[card].from)) continue;
    const since = s.waiting[card];
    if (!since) change((x) => void (x.waiting[card] = today()));
    else if (daysSince(since) >= RUMOR_DAYS) change((x) => void (x.pocket[card] = "rumor"));
  }
}

/** Why she cannot tell him this card now; null when she can. */
export function cannotTell(who: string, card: string, s = readRadio()): string | null {
  // an empty card asks only about the day's limit
  if (card && storyOf(who)?.id !== news[card].story) return radioTexts.otherStory;
  if (s.heard[`${who}|${card}`]) return radioTexts.told;
  if (s.told[who] === today()) return radioTexts.tomorrow;
  return null;
}

/** She tells him a card. The answer is saved at once; new cards come as its last lines. */
export function tell(who: RadioPerson, card: string): string[] {
  const item = news[card];
  const before = readRadio();
  const q = openQuestion(who, before);
  const answers = q?.accept.includes(card);
  const react = item.react[who];
  // whoever trades pays for any news with what he has
  const paid = Object.entries(news).find(
    ([id, c]) => c.from === who && c.price && (before.said["tease:" + id] || before.pocket[c.price.after]) && !before.pocket[id] && !before.said[id],
  );
  // brought before he asked: it does not burn, she can bring it again
  const early = !answers && questions[who]?.slice(before.done[who]?.n ?? 0).some((x) => x.accept.includes(card));
  const misses = (before.misses[who] ?? 0) + 1;
  change((s) => {
    s.told[who] = today();
    if (!early) s.heard[`${who}|${card}`] = true;
    if (answers) {
      s.done[who] = { n: (s.done[who]?.n ?? 0) + 1, day: today() };
      delete s.misses[who];
    } else if (q && !early) s.misses[who] = misses;
    if (paid) s.said[paid[0]] = true;
  });
  // told to anyone but its owner, a secret comes back to him
  if (item.secret && item.from !== who && !before.said["hurt:" + card]) {
    change((s) => void (s.said["hurt:" + card] = true));
    hurt(item.from, POINTS_SECRET, "secret");
    say(item.from, [item.secret]);
  }
  if (!answers && react?.dossier) note(who, react.dossier);
  const lines = answers
    ? [...q!.reply, ...q!.gives.map((id) => news[id].text), ...reward(who, POINTS.news, "news")]
    : [...(react?.reply ?? []), ...(q && !early && misses === 2 ? [q.nudge] : [])];
  return paid ? [...lines, paid[1].price!.hand, paid[1].text] : lines;
}

/** Her version of a story: the number of wrong answers; 0 — solved; null — already checked today. */
export function checkStory(id: string, picks: string[], who = ""): number | null {
  const story = stories.find((s) => s.id === id)!;
  const check = readRadio().checks[id];
  if (check?.day === today() || check?.solved) return null;
  const wrong = story.blanks.filter((b, i) => !b.accept.includes(picks[i])).length + (story.who && who !== story.who.right ? 1 : 0);
  change((x) => void (x.checks[id] = { day: today(), wrong, solved: wrong === 0 }));
  if (wrong === 0) {
    note(...story.dossier);
    if (story.solved) say(story.solved.from, story.solved.lines);
  }
  return wrong;
}

/** Her decision: it is made once. */
export function choose(id: string, pick: number) {
  const story = stories.find((s) => s.id === id)!;
  const ending = story.choice.options[pick];
  const s = readRadio();
  if (!ending || !s.checks[id]?.solved || s.choices[id]) return;
  change((x) => void (x.choices[id] = { pick, day: today() }));
  note(...ending.dossier);
  ending.now.forEach((line) => say(line.from, line.lines));
  ending.likes?.forEach((who) => {
    const extra = reward(who, POINTS.news, "news");
    if (extra.length) say(who, extra);
  });
  if (ending.hurts) hurt(ending.hurts, POINTS_AGAINST);
}
