/* The whole chat without the browser: node scripts/check-chat.mjs */
import phrases from "./chat-words.json";

const store = new Map<string, string>();
const storage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};
Object.assign(globalThis, { window: { location: { hostname: "proba.localhost", search: "", hash: "" }, localStorage: storage }, localStorage: storage });
const RealDate = Date;
let shift = 0;
globalThis.Date = class extends RealDate {
  constructor(...a: unknown[]) {
    if (a.length) super(...(a as [number]));
    else super(RealDate.now() + shift);
  }
  static now() {
    return RealDate.now() + shift;
  }
} as DateConstructor;
const DAY = 86_400_000;

const D = await import("../src/lib/questDialog");
const { understand } = await import("../src/lib/herWords");
const { openContacts, gnomeReply } = await import("../src/lib/gnomeChat");
const { timReply } = await import("../src/lib/timChat");
const { goodbyeTo } = await import("../src/lib/chatPause");
const { allClues } = await import("../src/lib/questHQ");
const { neighbour, search } = await import("../src/lib/chatHouse");
const { gnomeContacts, gnomeFriends } = await import("../src/config/questGnomes");
const { gnomeTrust, rudeSteps } = await import("../src/config/questGnomeTalks");
const { pupils } = await import("../src/config/questPupils");
const { ownWords } = await import("../src/config/questOwnWords");
const { voices } = await import("../src/config/questVoices");
const { confronts } = await import("../src/config/questConfront");
const { forwards } = await import("../src/config/questChains");
const dialog = await import("../src/config/questDialog");
const { combos, pairAsks, timPairs } = await import("../src/config/questWordPairs");
const { openers } = await import("../src/config/questOpeners");
const { ownTalks } = await import("../src/config/questOwnTalks");
const tim = await import("../src/config/questTim");
const { readGnome, writeGnome } = await import("../src/storage/questGnomes");
const { readChat, writeChat } = await import("../src/storage/questChat");
const { readDialog, changeDialog } = await import("../src/storage/questDialog");
const { readHQ } = await import("../src/storage/questHQ");
type Message = import("../src/storage/questChat").ChatMessage;

let failed = 0;
const check = (name: string, ok: boolean, detail: unknown = "") => {
  if (!ok) failed += 1;
  console.log(`${ok ? "✓" : "✗"} ${name}`, detail);
};
const put = (name: string, v: unknown) => store.set(`kotik.quest.${name}`, JSON.stringify(v));

/** Everybody met, every clue on the board. */
function fill() {
  store.clear();
  const now = Date.now();
  store.set("kotik.quest.early.v1", "1");
  store.set("kotik.quest.pupils.early.v1", "1");
  put("case.v1", { step: "done", shots: {} });
  put("market.v1", { told: true, decoded: true, photos: { gnome: "data:," } });
  put("paper.v1", { received: true, filmSeen: true, pinned: true });
  for (const x of ["cinema", "cafe", "film"]) put(`${x}.v1`, { pinned: true });
  put("tram.v1", { line: 4, endedAt: now, given: true, pinned: true, read: true });
  put("yadviga.v1", { bakedAt: now, given: true, pinned: true, read: true });
  put("done.v1", gnomeFriends.map((g) => g.id));
  put("pupils.v1", Object.fromEntries(pupils.map((p) => [p.id, { found: true, played: true, hearts: 2, asked: [], news: false }])));
  put("hq.v1", {
    money: 500, tray: 0, staff: gnomeFriends.slice(0, 2).map((g, i) => ({ id: g.id, desk: i + 1, paidDay: new Date().toDateString(), since: now })), desks: [1, 2],
    streak: { day: "", count: 0 }, parts: [], jobs: [], reports: {}, board: { pos: {}, add: [], cut: [] },
    lanterns: { day: "", ids: [], lit: [], timers: {}, photos: [], streak: 0, best: 0, fullDay: "", gifts: [] },
    gifts: {}, meetings: [], town: { index: 0 }, decor: [], wishes: [], bills: [], toured: true,
  });
  for (const g of gnomeFriends) writeGnome(g.id, { hearts: 3, points: 50, warm: true, shown: 350 });
}
fill();
const contacts = openContacts();
const mine = (text: string, more: Partial<Message> = {}): Message => ({ id: `m${Math.random()}`, from: "me", text, at: Date.now(), seen: true, ...more });
const his = (text: string): Message => ({ id: `t${Math.random()}`, from: "them", text, at: Date.now() });
const reply = (id: string, text: string, history: Message[] = []) => {
  const g = gnomeContacts.find((x) => x.id === id);
  return id === "tim" ? timReply(history, text) : g ? gnomeReply(g, history, text) : [D.ownReply(id, text, history)];
};

/* her own words */
const wrong = (phrases as string[][]).filter(([text, ...ok]) => {
  const s = understand(text);
  return !ok.includes(s.kind === "means" ? s.what : s.kind === "other" ? "none" : s.kind);
});
check("понимает её слова", wrong.length <= 8, `${phrases.length - wrong.length}/${phrases.length}`);

const strange = ["а что ты видел вчера", "ты был на рынке?", "почему так тихо?", "ладно, сама разберусь", "сегодня была в центре", "зачем ты молчишь?", "а где ты был в среду?", "что на снимке?", "купила новые сапоги", "ну и дела", "странная история", "думаю об этом весь день"];
const poor = contacts.filter((c) => {
  const history: Message[] = [];
  const said = strange.map((text) => {
    const r = reply(c.id, text, history);
    history.push(mine(text), ...r.map(his));
    return r.join("|");
  });
  return new Set(said).size < strange.length || said.some((x) => !x);
});
check("12 незнакомых фраз подряд: ни одного повтора и ни одной пустоты", !poor.length, poor.map((c) => c.name));

/* evidence */
const clues = allClues();
const answers = new Map<string, string[]>();
let blank = 0;
for (const c of contacts) for (const clue of clues) {
  const r = D.clueReply(c.id, clue, []);
  if (!r.length || r.some((l) => !l)) blank += 1;
  answers.set(r.join("|"), [...(answers.get(r.join("|")) ?? []), c.name]);
}
check("на каждую улику у каждого свой ответ", !blank && [...answers.values()].every((x) => x.length === 1), `${contacts.length}×${clues.length}`);
const catchers = contacts.filter((c) => clues.some((clue) => D.canCatch(`${c.id}|${clue.id}`))).map((c) => c.name);
check("поймать можно только тех, кто что-то скрывает", catchers.length === 3, catchers);
const slips = confronts.filter((c) => c.slip);
const badSlips = slips.filter((c) => {
  const key = `${c.who}|${clues.find((x) => x.title === c.clue)?.id}`;
  const other = c.reply.find((_, i) => i !== c.slip!.line)!;
  const right = c.reply[c.slip!.line];
  fill();
  const near = D.catchSlip(key, other)?.reply[0] === c.slip!.near && D.canCatch(key);
  const hit = D.catchSlip(key, right)?.ask === c.slip!.ask && !D.canCatch(key);
  fill();
  D.catchSlip(key, other);
  const miss = D.catchSlip(key, other)?.reply[0] === c.slip!.miss && !D.canCatch(key);
  return !(near && hit && miss);
});
check("каждая оговорка: намёк, поимка, второй промах", !badSlips.length, `${slips.length} оговорок`);

/* forwarding */
fill();
const lost = forwards.filter((f) => {
  const r = D.forwardReply(f.from, "Имя", f.to, f.line, []);
  return r.reply.join() !== f.reply.join() || r.match !== f.match;
});
check("все цепочки пересылок отвечают своё", !lost.length, forwards.length);
const texts: string[] = [];
const walk = (v: unknown): void => {
  if (typeof v === "string") texts.push(v);
  else if (v && typeof v === "object" && !(v instanceof RegExp)) Object.values(v).forEach(walk);
};
[voices, ownWords, confronts, openers, combos, timPairs, forwards.map((f) => f.reply), pupils, tim, gnomeTrust, gnomeContacts].forEach(walk);
const { driver } = await import("../src/config/questTram");
const { yadviga } = await import("../src/config/questYadviga");
const { tastes, dayTalks } = await import("../src/config/questGnomeDays");
[driver, yadviga, tastes, dayTalks, ownTalks, rudeSteps].forEach(walk);
const sayable = new Set(texts);
const dead = forwards.filter((f) => !sayable.has(f.line) && !sayable.has(`⌫${f.line.replace(/^Там было: «(.*)»\.$/, "$1")}`));
check("каждую фразу из цепочек кто-то правда говорит", !dead.length, dead.map((f) => f.line));

/* words */
const ws = dialog.words.map((w) => w.id);
let asked = 0;
const badPairs: string[] = [];
for (const c of contacts) for (const [i, a] of ws.entries()) for (const b of ws.slice(i + 1)) {
  asked += 1;
  const q = D.wordQuestion(c.id, a, b, []);
  if (!q.ask || q.ask.includes("Что скажешь") || q.reply.length < 1 || q.reply.some((l) => !l)) badPairs.push(`${c.name}: ${a}+${b}`);
}
const asks = [...combos.map((c) => c.ask), ...Object.entries(pairAsks).filter(([k]) => !combos.some((c) => `${c.words[0]}+${c.words[1]}` === k)).map(([, v]) => v)];
check("у каждой пары слов живой вопрос и ответ", !badPairs.length && new Set(asks).size === asks.length, `${asked} вопросов, ${asks.length} разных`);

/* rudeness */
fill();
const bard = "friend-szczepin";
const calm = ["фу, как холодно", "ненавижу понедельники", "меня бесит погода", "я такая дура, забыла билет", "противный дождь", "какой-то дурак наступил мне на ногу"];
calm.forEach((t) => reply(bard, t));
check("погода и она сама не обижают гнома", readGnome(bard).hearts === 3 && readGnome(bard).points === 50);
reply(bard, "дурак");
check("первая грубость прощается", readGnome(bard).points === 50 && readGnome(bard).hearts === 3);
const fates: string[][] = [];
// two of them only enjoy it
const touchy = gnomeFriends.filter((g) => g.id !== "friend-pilczyce");
for (const g of touchy) for (let k = 0; k < 40; k++) {
  writeGnome(g.id, { hearts: 1, points: Math.floor(Math.random() * 100), rude: undefined });
  const r: string[] = [];
  while (readGnome(g.id).hearts > 0 && r.length < 9) r.push(reply(g.id, "ты дурак")[0]);
  fates.push([rudeSteps[g.id].warn, ...r, gnomeTrust[g.id].blocked]);
}
check("перед блокировкой всегда прямое предупреждение", fates.every(([warn, ...r]) => r.at(-2) === r.at(-1) && r.at(-3) === warn), `${fates.length} ссор`);

/* goodbyes */
const chat = (n: number, more: Partial<Message> = {}) => Array.from({ length: n }, (_, i) => mine(`фраза ${i}`, more));
check("уходит после десяти сообщений", !goodbyeTo("tim", chat(8), "ну вот") && Boolean(goodbyeTo("tim", chat(9), "ну вот")));
check("улики и вопросы его не утомляют", !goodbyeTo("tim", chat(30, { deed: true }), "ну вот"));
check("от грустной никто не уходит", contacts.every((c) => !goodbyeTo(c.id, [mine("мне так плохо"), ...chat(15)], "ладно") && !goodbyeTo(c.id, chat(15), "настроение ужасное")));

/* the case of the week */
const places: number[] = [];
let badCase = 0;
for (let k = 0; k < 52; k++) {
  shift = k * 7 * DAY;
  fill();
  const c = D.weekCase(contacts)!;
  places.push(c.liar);
  const plainly = (l: string) => l.replace(/\{[ab]\}/g, "").replace(/ш/g, "с").replace(/ж/g, "з").toLowerCase().slice(0, 12);
  if (plainly(c.says[c.liar]) !== plainly(c.file.says[c.file.liar]) || c.says.some((s) => /\{/.test(s)) || c.proofs.length !== 3) badCase += 1;
  c.suspects.forEach(D.heardSuspect);
  const money = readHQ().money;
  const proof = c.proofs.find((p) => (k % 2 ? p !== c.file.proofs[0] : p === c.file.proofs[0]))!;
  D.accuse(contacts, c.liar, proof);
  if (readHQ().money - money !== (k % 2 ? 30 : 60)) badCase += 1;
  fill();
  const again = D.weekCase(contacts)!;
  D.accuse(contacts, (again.liar + 1) % 3, again.proofs[0]);
  if (readHQ().money !== 500 || readDialog().week?.verdict !== "wrong") badCase += 1;
}
shift = 0;
const share = [0, 1, 2].map((p) => places.filter((x) => x === p).length);
const run = places.reduce((best, p, i) => Math.max(best, places.slice(i).findIndex((x) => x !== p)), 0);
check("врун на любом месте, 52 недели", !badCase && Math.min(...share) >= 13 && run <= 3, `${share.join("/")}, подряд не больше ${run}: ${places.slice(0, 13).join("")}`);

/* they write first */
fill();
const morning = new RealDate();
morning.setHours(9, 0, 0, 0);
const perDay: number[] = [];
let buried = 0;
let shown = 0;
const when = new Map<string, number[]>();
for (let d = 0; d < 60; d++) {
  let n = 0;
  for (const h of [0, 4, 10]) {
    shift = morning.getTime() - RealDate.now() + d * DAY + h * 3_600_000;
    const before = new Map(contacts.map((c) => [c.id, readChat(c.id).length]));
    openContacts();
    for (const c of contacts) {
      const fresh = readChat(c.id).slice(before.get(c.id));
      if (!fresh.length) continue;
      n += 1;
      const o = openers.find((x) => x.who === c.id && fresh.some((m) => m.text === x.text.at(-1)));
      if (!o) continue;
      shown += 1;
      if (!D.openerOf(c.id, readChat(c.id))) buried += 1;
      const key = o.text.at(-1)!;
      when.set(key, [...(when.get(key) ?? []), d]);
    }
  }
  perDay.push(n);
}
shift = 0;
const soon = [...when.values()].filter((days) => days.some((d, i) => i && d - days[i - 1] < 21)).length;
check("60 дней подряд кто-то пишет", Math.min(...perDay) >= 2, perDay.join(" "));
check("открытие не повторяется раньше трёх недель, кнопки ответа на месте", !soon && buried <= shown * 0.02, `показано ${shown}, под чужим сообщением ${buried}`);

/* «почему?», «в смысле?» */
const { asksMore } = await import("../src/lib/herWords");
const { moreWords } = await import("../src/config/questMore");
const { ids } = await import("../src/config/questVoices");
const whys = ["Почему?", "в смысле?", "В каком смысле", "а что случилось?", "расскажи подробнее", "то есть?", "зачем?", "Что это значит?", "о чём ты?", "ты о чем", "и что дальше?", "поясни", "что ты имеешь в виду?", "Ну расскажи!", "с чего ты взял?", "почему ты так думаешь?", "что?", "подробнее, пожалуйста", "а почему это?", "что было дальше?", "как это?", "Тим, объясни", "а можно подробнее?", "расскажи ещё", "не поняла, в смысле?", "и?"];
const notWhys = ["почему ты вчера не пришёл?", "зачем тебе печенье?", "что делаешь?", "расскажи про шляпу", "что нового?", "расскажи анекдот", "где ты был?", "что ел?", "как дела?", "почему ты взял банку?", "ты кто?", "что в банке?", "объясни про записку"];
check("узнаёт просьбу пояснить", whys.every(asksMore) && !notWhys.some(asksMore), [...whys.filter((w) => !asksMore(w)), ...notWhys.filter(asksMore)]);
const deaf: string[] = [];
for (const o of openers) for (const w of whys.slice(0, 5)) {
  const talk = o.text.map((text) => his(text));
  if (D.moreReply(o.who, talk, w)?.[0] !== o.more || D.openerOf(o.who, [...talk, his(o.more)]) !== o) deaf.push(o.text[0]);
}
check("на «почему?» у каждого первого сообщения своё пояснение, кнопки остаются", !deaf.length && new Set(openers.map((o) => o.more)).size === openers.length, deaf);
const again: string[] = [];
for (const [alias, id] of Object.entries(ids)) {
  const talk = [his("Просто реплика")];
  const heard = moreWords[alias as keyof typeof ids].map(() => { const r = D.moreReply(id, talk, "почему?")![0]; talk.push(his(r)); return r; });
  if (new Set(heard).size !== heard.length) again.push(id);
}
check("пять «почему?» подряд не дают повтора", !again.length, again);
const lines = [...openers.map((o) => o.more), ...Object.values(moreWords).flat()];
check("пояснения влезают", lines.every((l) => l.length <= 140) && new Set(lines).size === lines.length, lines.length);

/* the magpie: hints only after two days without a success, one scrap more each day */
{
  const P = await import("../src/lib/questMagpie");
  const R = await import("../src/lib/questRadio");
  const M = await import("../src/config/questMagpie");
  const { stories, news } = await import("../src/config/questRadio");
  const start = () => {
    fill();
    shift = 0;
    put("dialog.v1", { confront: {}, dossier: {}, unread: {}, life: {}, later: [], school: { house: true, done: [], off: true } });
  };
  const day = (n: number, talking = true) => {
    shift = n * DAY;
    const all = openContacts();
    P.visitMagpie(all);
    return P.visitMagpie(all, talking);
  };
  start();
  const levels = [0, 1, 2, 3, 4, 5, 6].map((n) => day(n).level);
  check("сорока: два дня молчит, потом по клочку в день", levels.join() === "0,0,1,2,3,4,4", levels);
  start();
  [0, 1].forEach((n) => day(n));
  const away = [9, 9].map((n) => day(n).level);
  check("сорока: пропущенные дни не в счёт", away.join() === "1,1", away);
  start();
  const idle = [0, 1, 2, 3, 4].map((n) => day(n, false).level);
  check("сорока: заглянула и ушла, это не неудача", idle.every((l) => l === 0), idle);

  // small talk is no success, a success sends the bird away for two days
  start();
  [0, 1, 2].forEach((n) => day(n));
  D.note("tim", "Просто строчка");
  const still = day(3).level;
  const helped = day(3).hint!;
  D.catchSlip(`tim|${allClues().find((x) => x.title === "Забытый билет")!.id}`, confronts.find((x) => x.who === "tim" && x.slip)!.reply[confronts.find((x) => x.who === "tim" && x.slip)!.slip!.line]);
  const flown = day(3);
  const later = [4, 5, 6].map((n) => day(n).level);
  check("сорока: болтовня не в счёт, после успеха улетает", still === 2 && Boolean(helped) && flown.level === 0 && flown.thanks && later.join() === "0,0,1", [still, flown, later]);

  // whoever follows her hints, does move on; every kind is met on the way
  const { asAdContact } = await import("../src/lib/adContacts");
  const { adReply } = await import("../src/lib/adTalk");
  start();
  // neither the driver nor Yadviga has given anything yet
  put("tram.v1", { line: 4, endedAt: Date.now(), read: true });
  put("yadviga.v1", { bakedAt: Date.now(), read: true });
  const met = new Set<string>();
  const dead: string[] = [];
  const texts: string[] = [];
  const byText = (who: string, text: string) => writeChat(who, [...readChat(who), mine(text)]);
  for (let n = 0; n < 60; n += 1) {
    shift = n * DAY;
    let all = openContacts();
    // once she shows everybody everything: the links between the stories begin with that
    if (n === 5) for (const c of all) for (const clue of allClues()) writeChat(c.id, [...readChat(c.id), ...D.clueReply(c.id, clue, readChat(c.id)).map(his)]);
    const tried = new Set<string>();
    for (let i = 0; i < 40; i += 1) {
      all = openContacts();
      const hint = P.possible(all).find((h) => !tried.has(h.id));
      if (!hint) break;
      tried.add(hint.id);
      met.add(hint.kind);
      texts.push(...hint.scraps);
      P.setMagpie(0);
      const [, a, b, x] = hint.id.split("|");
      const who = hint.who!;
      if (hint.kind === "take") R.takeNews(a);
      if (hint.kind === "tell" || hint.kind === "trade") {
        const lines = R.tell(who as never, hint.kind === "tell" ? b : Object.keys(R.readRadio().pocket).find((k) => hint.scraps[3].includes(news[k].text))!);
        lines.forEach((l) => writeChat(who, [...readChat(who), his(l)]));
      }
      if (hint.kind === "check") { const st = stories.find((q) => q.id === a)!; R.checkStory(a, st.blanks.map((q) => q.accept.find((k) => R.readRadio().pocket[k])!), st.who?.right); }
      if (hint.kind === "choose") R.choose(a, 0);
      if (hint.kind === "ask") D.heardSuspect(who);
      if (hint.kind === "accuse") { const w = D.weekCase(all)!; D.accuse(all, w.liar, w.file.proofs[0]); if (!hint.scraps[3].includes(w.names[w.liar]) || hint.scraps[1].includes(w.names[w.liar])) dead.push("не тот врёт"); }
      if (hint.kind === "slip") D.catchSlip(`${a}|${b}`, hint.scraps[3].split("лишнее: «")[1].slice(0, -1));
      if (hint.kind === "lead") {
        const ad = asAdContact(who)!;
        const r = adReply(ad.talk, readChat(who), hint.scraps[3].slice(1, -1))!;
        byText(who, hint.scraps[3].slice(1, -1));
        writeChat(who, [...readChat(who), ...r.reply.map(his)]);
        if (r.last) ad.mark({ given: true });
      }
      if (hint.kind === "erased") {
        const line = readChat(a).find((q) => q.id === hint.message)!.text;
        const from = all.find((q) => q.id === a)!.name;
        const r = D.forwardReply(a, from, "gnome-reporter", line, readChat("gnome-reporter"));
        writeChat("gnome-reporter", [...readChat("gnome-reporter"), mine(line, { forwarded: from }), ...r.reply.map(his)]);
        if (!r.reply.some((l) => l.includes(line.slice(1)))) dead.push(hint.id);
      }
      if (hint.kind === "forward" || hint.kind === "pass") {
        const line = readChat(a).find((q) => q.id === hint.message)!.text;
        const from = all.find((q) => q.id === a)!.name;
        const r = D.forwardReply(a, from, b, line, readChat(b));
        writeChat(b, [...readChat(b), mine(line, { forwarded: from }), ...r.reply.map(his)]);
        if (hint.kind === "forward" ? r.match !== x : !Object.values(readDialog().dossier).flat().includes(x)) dead.push(hint.id);
      }
      if (hint.kind === "words") { const r = D.wordQuestion(who, b as never, x as never, readChat(who)); byText(who, r.ask); r.reply.forEach((l) => writeChat(who, [...readChat(who), his(l)])); }
      // pocketed news of a rumour's kind or a trade that only tells the price would leave her where she was
      if (P.possible(openContacts()).some((h) => h.id === hint.id)) dead.push(`${hint.id}: осталась на месте`);
    }
  }
  shift = 0;
  check("сорока: каждый её совет двигает дело", !dead.length, dead.slice(0, 8));
  check("сорока: встречаются все виды подсказок", met.size === Object.keys(M.scraps).length, [...met]);
  check("сорока: в клочках нет дыр и ничего лишнего", texts.every((l) => l && !/[{}]|undefined|«»/.test(l)) && !/ореш|дружб|сердеч/i.test(texts.join() + JSON.stringify(M.magpieTexts)), texts.filter((l) => !l || /[{}]|undefined|«»/.test(l)).slice(0, 5));
  fill();
}

/* the peace after a quarrel */
const T = await import("../src/lib/gnomeTrust");
const { peace } = await import("../src/config/questGnomeTalks");
const stuck: string[] = [];
for (const g of gnomeFriends.filter((x) => x.fixedHearts === undefined)) {
  fill();
  shift = 0;
  writeGnome(g.id, { hearts: 0, rude: { day: new Date().toDateString(), times: 3 } as never });
  if (T.canMakeUp(readGnome(g.id))) stuck.push(`${g.id}: в тот же день`);
  shift = DAY;
  if (!T.canMakeUp(readGnome(g.id)) || T.makeUp(g.id) !== peace[g.id] || !peace[g.id] || readGnome(g.id).hearts !== 1) stuck.push(g.id);
}
shift = 0;
check("с обиженным гномом можно помириться на следующий день", !stuck.length, stuck);

/* two tabs and a full phone */
fill();
const { saveChat } = await import("../src/storage/questChat");
const seen0 = [his("раз")];
writeChat("tim", seen0);
const inOther: Message = { id: "other", from: "me", text: "из второй вкладки", at: Date.now() + 5 };
writeChat("tim", [...seen0, inOther]);
const { list: merged } = saveChat("tim", seen0, [...seen0, { id: "here", from: "me", text: "отсюда", at: Date.now() + 9 }]);
check("вторая вкладка не стирает сообщения", merged.map((m) => m.id).slice(1).join() === "other,here" && readChat("tim").length === 3);
const realSet = storage.setItem;
storage.setItem = () => { throw new Error("quota"); };
check("о полной памяти телефона известно", !saveChat("tim", merged, [...merged, his("не влезло")]).saved);
storage.setItem = realSet;

/* the lessons */
{
  const L = await import("../src/config/questSchool");
  const school = await import("../src/lib/chatSchool");
  [L.houseTour, L.lessons, L.school, L.quiz, L.memo, L.schoolTexts].forEach(walk);
  const said = [...L.houseTour.flatMap((s) => s.lines), ...L.lessons.flatMap((l) => l.steps.flatMap((s) => [...s.say, s.point ?? "", ...Object.values(s.miss ?? {})]))];
  check("обучение: коротко, и у каждого задания есть подсказка", said.every((s) => s.length <= 140) && L.lessons.every((l) => l.steps.every((s) => s.say.length <= 3 && (!s.do || s.point))), said.filter((s) => s.length > 140));
  const pairs = L.school.words.flatMap((a, i) => L.school.words.slice(i + 1).map((b) => `${a}+${b}`));
  check("обучение: любая пара слов с ответом", pairs.every((p) => L.school.pairs[p]));
  fill();
  put("dialog.v1", {});
  school.resetSchool();
  const first = school.tourDue() && school.offerSchool() && school.nextLesson() === "talk";
  school.setHouseShown();
  school.finishLesson("talk");
  const goesOn = !school.tourDue() && school.nextLesson() === "who";
  L.lessons.forEach((l) => school.finishLesson(l.id));
  school.finishLesson("quiz");
  check("обучение: продолжается с места и больше не предлагается", first && goesOn && !school.offerSchool(), readDialog().school);
  // who has begun before the portions sees everything, as she did
  school.resetSchool();
  put("dialog.v1", { school: { house: true, done: ["talk", "who"] } });
  const old = school.nextLesson() === "clue" && L.lessons.every((l) => !school.chatSchool.isLater(l.id)) && school.chatSchool.portionOf("clue") === null;
  L.lessons.forEach((l) => school.finishLesson(l.id));
  check("обучение, начатое раньше, остаётся открытым целиком", old && school.nextLesson() === "quiz", readDialog().school);
  school.resetSchool();

  /* the portions: nothing lost, nothing twice, never too much at once */
  const H = await import("../src/config/questHQSchool");
  const B = await import("../src/config/questBureauSchool");
  const { hqTour } = await import("../src/config/questHQTour");
  const sets = [
    { name: "чат", portions: L.chatPortions, lessons: L.lessons, tour: L.houseTour.length },
    { name: "штаб", portions: H.hqPortions, lessons: H.hqLessons, tour: hqTour.length },
    { name: "бюро", portions: B.bureauPortions, lessons: B.bureauLessons, tour: 0 },
  ];
  for (const { name, portions, lessons, tour } of sets) {
    const sizes = portions.map((p, i) => (i ? 0 : tour) + p.ids.reduce((n, id) => n + (lessons.find((l) => l.id === id)?.steps.length ?? 5), 0));
    const same = portions.flatMap((p) => p.ids).join() === [...new Set(portions.flatMap((p) => p.ids))].join();
    const whole = [...lessons.map((l) => l.id), "quiz"].every((id) => portions.some((p) => p.ids.includes(id)));
    check(`порции, ${name}: все уроки по разу и не больше 18 шагов (${sizes.join(", ")})`, same && whole && Math.max(...sizes) <= 18, sizes);
  }
}

/* the lessons of the headquarters */
{
  const L = await import("../src/config/questHQSchool");
  const { hqTour } = await import("../src/config/questHQTour");
  const { hqSchool, resetHQSchool } = await import("../src/lib/hqSchool");
  [hqTour, L.hqLessons, L.hqSchoolWorld, L.hqQuiz, L.hqMemo, L.hqSchoolTexts].forEach(walk);
  const said = L.hqLessons.flatMap((l) => l.steps.flatMap((s) => [...s.say, s.point ?? "", ...Object.values(s.miss ?? {})]));
  check("обучение штаба: коротко, и у каждого задания есть подсказка", said.every((s) => s.length <= 140) && L.hqLessons.every((l) => l.steps.every((s) => s.say.length <= 2 && (!s.do || s.point))), said.filter((s) => s.length > 140));
  check("обучение штаба: имени начальника нет", !JSON.stringify([hqTour, L]).includes("Банкир"));
  fill();
  resetHQSchool();
  const first = !readHQ().toured && hqSchool.next() === "lanterns";
  hqSchool.finish("lanterns");
  const goesOn = readHQ().school?.done.length === 1 && hqSchool.next() === "hire";
  L.hqLessons.forEach((l) => hqSchool.finish(l.id));
  hqSchool.finish("quiz");
  check("обучение штаба: продолжается с места и больше не предлагается", first && goesOn && !hqSchool.offer());
}

/* the search */
fill();
writeChat("tim", [his("Где твой ученический билет?"), his("⌫тайный билет")]);
const people = contacts.map((c) => neighbour(c, contacts));
const find = (q: string) => search(people, q).map((n) => n.contact.id);
check("поиск по роли, имени и словам", find("бабушка")[0] === "yadviga" && find("тим")[0] === "tim" && find("ученический билет").includes("tim") && !find("тайный").length && find("водит")[0] === "driver");

/* saves gone bad */
const bad: string[] = [];
for (const key of ["dialog.v1", "radio.v1", "chat.v1", "gnomes.v1"]) for (const value of ["[1,2", "null", "5", "[]", "{}", '{"unread":null,"life":null,"later":null,"confront":3,"dossier":null,"week":{}}', '{"pocket":null,"said":[],"opened":null}', '{"tim":5}', '{"tim":[null,{"id":1}]}', '{"friend-szczepin":null}']) {
  fill();
  store.set(`kotik.quest.${key}`, value);
  try {
    const list = openContacts();
    list.map((c) => neighbour(c, list));
    changeDialog((d) => void (d.unread.tim = true));
  } catch (e) {
    bad.push(`${key} ${value}: ${(e as Error).message}`);
  }
}
check("испорченное сохранение не роняет чат", !bad.length, bad);

/* the texts */
[dialog.weekCases, dialog.staffTopics, dialog.staffSolo, pairAsks, forwards].forEach(walk);
const unique = [...new Set(texts)];
const spoilers = unique.filter((l) => /орешек|орешк|орех|эндокарп|их двое|сообщник|взлома(ют|ли) приложение/i.test(l));
check("сюжет не выдан", !spoilers.length, spoilers);
check("без лишних пробелов и смеси алфавитов", !unique.filter((l) => /\S  \S| [,!?](?!\S*[)(])|,,|[а-яё][a-z]|[a-z][а-яё]/i.test(l)).length, unique.filter((l) => /\S  \S| [,!?](?!\S*[)(])|,,|[а-яё][a-z]|[a-z][а-яё]/i.test(l)));
check("кнопки ответов влезают", openers.every((o) => o.answers.every((a) => a.say.length <= 34)) && dialog.weekCases.every((w) => w.proofs.every((p) => p.length <= 34)));
const voiced = Object.values(ownWords).flatMap((o) => [...Object.values(o!.second), ...Object.entries(o!).filter(([k]) => k !== "second").flatMap(([, v]) => v as string[])]);
check("реплики на её слова не повторяются", new Set(voiced).size === voiced.length, voiced.length);

/* a long life */
fill();
for (const c of contacts) writeChat(c.id, Array.from({ length: 1500 }, (_, i) => ({ id: `b${i}`, from: i % 2 ? "me" : "them", text: `Сообщение ${i} про шляпу и трамвай`, at: Date.now() - (1500 - i) * 60_000, seen: true }) as Message));
let started = performance.now();
openContacts();
const opening = Math.round(performance.now() - started);
started = performance.now();
search(contacts.map((c) => neighbour(c, contacts)), "трамвай");
check("28 тысяч сообщений", opening < 600, `открыть ${opening} мс, найти ${Math.round(performance.now() - started)} мс`);

console.log(failed ? `\nНе прошло: ${failed}` : "\nВсё прошло");
process.exit(failed ? 1 : 0);
