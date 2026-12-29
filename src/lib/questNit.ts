import { knots, nitFinds, nitSteps, nitWhy, type Knot, type KnotId, type NitStepId } from "../config/questNit";
import { money } from "../config/questHQ";
import { gnomeFriends, type GnomeContact } from "../config/questGnomes";
import { hrefFor } from "../hooks/useRoute";
import { readQuestDone } from "../storage/quest";
import { readCafe } from "../storage/questCafe";
import { readCase } from "../storage/questCase";
import { readCinema } from "../storage/questCinema";
import { readCoup } from "../storage/questCoup";
import { readFilm } from "../storage/questFilm";
import { readMarket } from "../storage/questMarket";
import { readNotebook } from "../storage/questNotebook";
import { readPaper } from "../storage/questPaper";
import { readTram } from "../storage/questTram";
import { readYadviga } from "../storage/questYadviga";
import { isBureauWelcomeDue } from "./bureauWelcome";
import { archiveClues, candidates, hirePrice, syncHQ } from "./questHQ";
import { readLanterns } from "./questLanterns";
import { isMarketDone } from "./questMarket";

export type NitKnot = Knot & { id: KnotId };
export type NitStep = { id: string; icon: string; name: string; text: string; go: { text: string; href: string }; fresh?: boolean };
export type Nit = { knots: NitKnot[]; finds: { after: KnotId; icon: string; name: string; text: string }[]; why?: string; steps: NitStep[] };

/** A thing she meets for the first time; the other steps only go on with it. */
const NEW_THINGS = ["find", "hire", "bureau", "lanterns"];

/** The events she has already lived through. */
function lived(): NitKnot[] {
  const paper = readPaper();
  const happened: Record<KnotId, boolean> = {
    envelope: readCase().step === "done",
    market: isMarketDone(readMarket()),
    paper: paper.received && paper.filmSeen,
    cinema: readCinema().filmSeen || readCinema().pinned,
    cafe: readCafe().filmSeen || readCafe().pinned,
    coup: readCoup().pinned,
  };
  return (Object.keys(knots) as KnotId[]).filter((id) => happened[id]).map((id) => ({ id, ...knots[id] }));
}

const step = (id: NitStepId, href: string, gnome?: GnomeContact): Omit<NitStep, "fresh"> => {
  const { go, ...words } = nitSteps[id];
  return { id, ...words, text: words.text.replace("{name}", gnome?.name ?? ""), go: { text: go, href } };
};

function findStep() {
  const found = readQuestDone();
  return step("find", hrefFor({ name: "questMap", id: gnomeFriends.find(({ id }) => !found.includes(id))?.id }));
}

/** The way of a clue, one step at a time: a gnome, a friend, a worker, a report, the board. */
function clueStep(): Omit<NitStep, "fresh"> | null {
  const hq = syncHQ();
  const toHQ = hrefFor({ name: "questIdeas" });
  if (!hq.staff.length) {
    const [best] = candidates(hq);
    if (!best) return findStep();
    if (best.hearts < money.hireHearts) return step("befriend", hrefFor({ name: "questChat", id: best.gnome.id }), best.gnome);
    return step(hq.money < hirePrice(hq) ? "save" : "hire", toHQ, best.gnome);
  }
  const clues = archiveClues(hq);
  const reports = clues.filter((clue) => hq.reports[clue.id]);
  if (reports.some((clue) => !hq.reports[clue.id].read)) return step("report", toHQ);
  if (reports.length) return step("pin", toHQ);
  const working = (id: string) => hq.jobs.some((job) => job.clue === id);
  if (clues.some((clue) => !working(clue.id))) return step("give", toHQ);
  if (clues.length) return step("working", toHQ);
  // one works, and there is nobody else yet
  return gnomeFriends.filter(({ id }) => readQuestDone().includes(id)).length < 2 ? findStep() : null;
}

export function readNit(chapter: number): Nit {
  const { known } = readNotebook();
  const steps: Omit<NitStep, "fresh">[] = [];
  if (readMarket().told) {
    const clue = clueStep();
    if (clue) steps.push(clue);
    if (isBureauWelcomeDue()) steps.push(step("bureau", hrefFor({ name: "questMap" })));
    const lanterns = readLanterns();
    if (lanterns.lit.length < lanterns.ids.length) steps.push(step("lanterns", hrefFor({ name: "questIdeas" })));
  }
  return {
    knots: lived(),
    finds: [
      ...(readTram().pinned ? [nitFinds.tram] : []),
      ...(readYadviga().pinned ? [nitFinds.yadviga] : []),
      ...(readFilm().pinned ? [nitFinds.film] : []),
    ],
    why: nitWhy[chapter],
    steps: steps.map((s) => ({ ...s, fresh: NEW_THINGS.includes(s.id) && !known.includes(`nit:${s.id}`) })),
  };
}
