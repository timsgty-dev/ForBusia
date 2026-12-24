/*
 * Автопроверка пробы «Сарафанное радио»: npm run check:radio
 * Ищет то, что не должен искать человек: тупики, пары без ответа, повторы, запретные слова.
 */
const store = new Map<string, string>();
(globalThis as any).window = {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  },
};
const RealDate = Date;
let shift = 0;
(globalThis as any).Date = class extends RealDate {
  constructor(...a: any[]) {
    if (a.length) super(...(a as [any]));
    else super(RealDate.now() + shift);
  }
  static now() {
    return RealDate.now() + shift;
  }
};

import { news, questions, radioPeople, stories, type RadioPerson } from "../src/config/questRadio";
import { nextSteps } from "../src/lib/radioGuide";
import { chatContacts } from "../src/config/questChat";
import { gnomeContacts } from "../src/config/questGnomes";
import * as radio from "../src/lib/questRadio";

let failed = 0;
const check = (title: string, problems: string[]) => {
  if (problems.length) failed++;
  console.log(problems.length ? `✗ ${title}: ${problems.slice(0, 5).join("; ")}` : `✓ ${title}`);
};

const cards = Object.entries(news);
// the driver and Yadviga come in with their ads (lib/adContacts.ts)
const real = new Set(["driver", "yadviga", ...[...chatContacts, ...gnomeContacts].map((c) => c.id)]);
check("у каждого участника есть настоящий чат", radioPeople.filter((p) => !real.has(p)));
const peopleOf = (story: string) => stories.find((s) => s.id === story)!.people;
check(
  "на каждую новость у каждого в её истории есть ответ",
  cards.flatMap(([id, c]) => peopleOf(c.story).filter((p) => p !== c.from && !c.react[p]).map((p) => `${id} → ${p}`)),
);

const lines = [
  ...cards.flatMap(([, c]) => [c.text, c.secret, c.price?.tease, c.price?.hand, ...Object.values(c.react).flatMap((r) => r!.reply)]),
  ...Object.values(questions).flatMap((list) => list!.flatMap((q) => [q.ask, q.nudge, ...q.reply])),
  ...stories.flatMap((s) => [
    s.title,
    s.intro,
    s.choice.ask,
    ...(s.solved?.lines ?? []),
    ...s.choice.options.flatMap((o) => [o.pick, ...o.now.flatMap((n) => n.lines), ...(o.later?.lines ?? [])]),
  ]),
].filter((l): l is string => Boolean(l));
check("реплики не повторяются", lines.filter((l, i) => lines.indexOf(l) !== i));
check("нет слов, выдающих развязку", lines.filter((l) => /орех|орешек|их двое|вдвоём|эндокарп/i.test(l)));
check("реплики не длиннее 140 знаков", lines.filter((l) => l.length > 140));
check(
  "все ссылки ведут на новости своей истории",
  [
    ...Object.entries(questions).flatMap(([who, list]) => list!.flatMap((q) => [...q.accept, ...q.gives].map((id) => [id, radio.storyOf(who)?.id]))),
    ...stories.flatMap((s) => s.blanks.flatMap((b) => b.accept.map((id) => [id, s.id]))),
    ...cards.flatMap(([, c]) => (c.price ? [[c.price.after, c.story]] : [])),
  ]
    .filter(([id, story]) => news[id!]?.story !== story)
    .map(([id]) => id!),
);
check("в каждой истории есть из чего выбирать", stories.filter((s) => s.choice.options.length < 2 || (s.who && !s.who.options.includes(s.who.right))).map((s) => s.id));

const isGnome = (p: string) => !["tim", "driver", "yadviga"].includes(p);
let seed = 1;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const anyOf = <T,>(list: T[]) => list[Math.floor(rnd() * list.length)];
const reset = () => {
  store.clear();
  shift = 0;
};
const nextDay = () => (shift += 86_400_000);
const deliver = (present: readonly string[]) => radio.deliverRadio(present.map((id) => ({ id })) as any);
const takeSaid = (lines: string[]) => lines.forEach((line) => {
  const got = cards.find(([, c]) => c.text === line);
  if (got) radio.takeNews(got[0]);
});
/** Every story that can begin is solved and decided, and nobody present waits for more. */
const finished = (present: readonly string[]) => {
  const s = radio.readRadio();
  return (
    stories.filter((st) => st.people.some((p) => isGnome(p) && present.includes(p))).every((st) => s.choices[st.id]) &&
    present.every((p) => (s.done[p]?.n ?? 0) >= (questions[p as RadioPerson]?.length ?? 0))
  );
};

// the hints of the stand, followed one by one
reset();
let days = 0;
let presses = 0;
while (!finished(radioPeople) && days < 60) {
  deliver(radioPeople);
  const step = nextSteps()[0];
  if (step.kind === "take") radio.takeNews(step.card);
  // on screen his answer lands in the chat, and that is where the new card is taken from
  else if (step.kind === "tell") takeSaid(radio.tell(step.who, step.card));
  else if (step.kind === "check") radio.checkStory(step.story, step.picks, step.who);
  else if (step.kind === "choose") radio.choose(step.story, anyOf([0, 1, 2]));
  else (nextDay(), days++);
  presses++;
}
check(`по подсказкам «Что нажать» всё проходится (дней: ${days + 1}, действий: ${presses})`, finished(radioPeople) ? [] : ["застряла на " + JSON.stringify(nextSteps()[0])]);

/** A random play: any card to anyone, any answer, any decision. */
const stuck: string[] = [];
const RUNS = 600;
for (let run = 0; run < RUNS; run++) {
  reset();
  seed = run * 7 + 1;
  // the first run has everyone, the rest have the gnomes she happened to find
  const present = run === 0 ? radioPeople : radioPeople.filter((p) => !isGnome(p) || rnd() < 0.55);
  let day = 0;
  for (; day < 300 && !finished(present); day++, nextDay()) {
    deliver(present);
    for (const id of Object.keys(radio.readRadio().said)) if (news[id]) radio.takeNews(id);
    for (const who of [...present].sort(() => rnd() - 0.5) as RadioPerson[]) {
      const s = radio.readRadio();
      const pool = Object.keys(s.pocket).filter((c) => news[c].from !== who && !news[c].secret && !radio.cannotTell(who, c, s));
      if (pool.length) takeSaid(radio.tell(who, anyOf(pool)));
    }
    for (const story of stories) {
      const s = radio.readRadio();
      const picks = story.blanks.map((b) => b.accept.find((c) => s.pocket[c]) ?? "");
      if (s.opened[story.id] && !s.checks[story.id]?.solved && picks.every(Boolean)) radio.checkStory(story.id, picks, story.who?.right ?? "");
      if (radio.readRadio().checks[story.id]?.solved) radio.choose(story.id, anyOf(story.choice.options.map((_, i) => i)));
    }
  }
  if (!finished(present)) stuck.push(present.filter(isGnome).join("+") || "никого");
}
check(`${RUNS} прохождений наугад, с разными найденными гномами, без тупиков`, stuck);

console.log(failed ? `\nПоломок: ${failed}` : "\nВсё в порядке.");
(globalThis as any).process.exit(failed ? 1 : 0);
