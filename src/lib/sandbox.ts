import { gnomeFriends } from "../config/questGnomes";
import { pupils } from "../config/questPupils";

/*
 * For the author: a ready progress with every clue and everybody in the chat, so that a
 * reply is checked in two taps. Only on the dev server and only on proba.localhost,
 * whose storage is separate from the one he plays with.
 */
export function fillSandbox() {
  if (window.location.hostname !== "proba.localhost") return;
  // the hints of the trial stay on the stand after a reload, too
  void import("./radioGuide").then((m) => m.mountGuide());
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
  // the address loses the mark, so a reload keeps what has been done since
  window.history.replaceState(null, "", "/#/quest/chat");
}
