import { departments, questBureau } from "../config/questBureau";
import { stories } from "../config/questRadio";
import { gnomeFriends } from "../config/questGnomes";
import { boss } from "../config/questHQ";
import { rubrics } from "../config/questPaper";
import { pupils } from "../config/questPupils";

/*
 * For the author: a ready progress with every clue and everybody in the chat, so that a
 * reply is checked in two taps. Only on the dev server and only on proba.localhost,
 * whose storage is separate from the one he plays with.
 */
export function fillSandbox() {
  if (window.location.hostname !== "proba.localhost") return;
  const asked = new URLSearchParams(window.location.search).get("pokaz");
  const tour = asked === "ned" || asked === "kabinet" ? asked : null;
  // the hints of the trial stay on the stand after a reload, too
  if (!tour) void import("./radioGuide").then((m) => m.mountGuide());
  if (!new URLSearchParams(window.location.search).has("proba")) return;
  const now = Date.now();
  const today = new Date().toDateString();
  const set = (name: string, value: unknown) => window.localStorage.setItem(`kotik.quest.${name}`, JSON.stringify(value));
  // the marks on «Разговоры» live here too, so only the quest is wiped
  for (const key of Object.keys(window.localStorage)) if (key.startsWith("kotik.quest.")) window.localStorage.removeItem(key);
  // a fresh stand starts today
  window.localStorage.removeItem("kotik.author.clock.v1");
  window.localStorage.setItem("kotik.quest.early.v1", "1");
  window.localStorage.setItem("kotik.quest.pupils.early.v1", "1");
  set("case.v1", { step: "done", shots: {} });
  set("market.v1", { told: true, decoded: true, photos: { gnome: "data:," } });
  set("paper.v1", { received: true, filmSeen: true, pinned: true });
  set("cinema.v1", { pinned: true });
  set("cafe.v1", { pinned: true });
  set("film.v1", { pinned: true });
  set("tram.v1", { line: 4, endedAt: now, given: true, pinned: true, read: true });
  set("yadviga.v1", { bakedAt: now, given: true, pinned: true, read: true });
  set("done.v1", gnomeFriends.map((g) => g.id));
  set("pupils.v1", Object.fromEntries(pupils.map((p) => [p.id, { found: true, played: true, hearts: 2, asked: [], news: false }])));
  set("hq.v1", {
    money: 500,
    kept: ["snapshot", "paper", "napkin", "empty", "tram", "yadviga", "script"],
    tray: 0,
    staff: gnomeFriends.slice(0, 2).map((g, i) => ({ id: g.id, desk: i + 1, paidDay: today, since: now })),
    desks: [1, 2],
    streak: { day: "", count: 0 },
    parts: [],
    jobs: [],
    reports: {},
    board: { pos: {}, add: [], cut: [] },
    lanterns: { day: "", ids: [], lit: [], timers: {}, photos: [], streak: 0, best: 0, fullDay: "", gifts: [] },
    gifts: {},
    meetings: [],
    town: { index: 0 },
    decor: [],
    wishes: [],
    bills: [],
    toured: true,
    school: { done: [], off: true },
  });
  // the stand is for checking the talks: the lessons are started from the author's menu or by «?»
  set("dialog.v1", { confront: {}, dossier: {}, unread: {}, life: {}, later: [], school: { house: true, done: [], off: true }, tried: { clue: true, words: true } });
  const notebook = new URLSearchParams(window.location.search).get("proba") === "blocknot";
  if (notebook) halfway(set, today);
  // the address loses the mark, so a reload keeps what has been done since
  if (tour === "kabinet") reception(set);
  window.history.replaceState(null, "", tour ? `/#/quest/buro/${tour === "ned" ? "ned" : departments[0].id}` : notebook ? "/#/quest/tasks" : "/#/quest/chat");
  if (!tour) return;
  // the cabinet is watched on the first day of its reception
  if (tour === "kabinet") window.localStorage.setItem("kotik.author.clock.v1", String(Date.parse(`${departments[0].day}T12:00:00+01:00`) - now));
  // noon in Wrocław, so that pan Ned is on his bench whenever the show is watched
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Europe/Warsaw" }).format(new Date()));
  if (tour === "ned" && (hour < 9 || hour > 15)) window.localStorage.setItem("kotik.author.clock.v1", String((12 - hour) * 3_600_000));
  void import("./demoTour").then((m) => m.mountTour(tour));
}

/** The first department ready for its head: everything free, the dossier full, one bone. */
function reception(set: (name: string, value: unknown) => void) {
  const { id, decrees, districts } = departments[0];
  set("bureau.v1", { started: true, lifted: [questBureau.start.decree, ...decrees].map((d) => d.id), won: districts, bones: 1, pages: { [id]: 5 } });
}

/** ?proba=blocknot: the middle of chapter 3 with side tasks open, so that every page of the notebook has something. */
function halfway(set: (name: string, value: unknown) => void, today: string) {
  const found = gnomeFriends.slice(0, 4).map((g) => g.id);
  window.localStorage.setItem("kotik.quest.cinema.early.v1", "1");
  window.localStorage.removeItem("kotik.quest.film.v1");
  window.localStorage.removeItem("kotik.quest.cafe.v1");
  set("paper.v1", { started: true, sent: true, received: true, filmSeen: true, pinned: true });
  set("cinema.v1", { seats: { row: 5, a: 6, b: 7 }, snack: "hugs", tickets: "data:,", shotAt: Date.now() });
  set("tram.v1", { line: 4, agreed: true });
  set("yadviga.v1", { looked: true, swap: "chocolate", baking: true, step: 2 });
  set("done.v1", found);
  set("gnomes.v1", Object.fromEntries(found.map((id, i) => [id, { hearts: 2, warm: i < 2, talkDay: i < 1 ? today : undefined, errand: "data:,", photo: "data:,", answered: true }])));
  set("pupils.v1", Object.fromEntries(pupils.map((p, i) => [p.id, i ? { found: true } : { found: true, played: true, hearts: 2 }])));
  const staff = found.slice(2).map((id, desk) => ({ id, desk, paidDay: new Date(Date.now() - 86_400_000).toDateString(), since: Date.now() - 86_400_000 }));
  set("hq.v1", { bossQuest: true, toured: true, school: { done: [], off: true }, staff, tray: 6 });
  set("bureau-welcome.v1", { shown: true });
  set("bureau.v1", { started: true, lifted: [questBureau.start.decree.id] });
  set("radio.v1", { opened: Object.fromEntries(stories.map((story) => [story.id, today])) });
  // two tasks are news, two are still to be crossed out, two are in the plan of the day
  const old = ["cinema-review", "cinema-scene", "cinema-study", "cinema-pin", boss.id, "film", ...gnomeFriends.map((g) => g.id), ...pupils.map((p) => p.id)];
  const crossed = ["envelope", "gnome", "ask", "fredro", "ratusz", "houses", "decode", "letter", "send", "pin", ...rubrics.map((r) => `rubric-${r.id}`), ...found, pupils[0].id];
  set("notebook.v1", { begun: true, known: old, crossed, day: today, plan: ["ad-tram", "cinema-review"] });
}
