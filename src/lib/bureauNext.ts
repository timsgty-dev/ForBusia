import { questBureau, type Department } from "../config/questBureau";
import { questNed } from "../config/questNed";
import { readBureau, type BureauState } from "../storage/questBureau";
import { activeRaids, cannotGo, clockOf, dayNow, hasProblem, raidGnomes, raidsLeft, tripsLeft } from "./bureauRaids";
import { districtName } from "../components/quest/BureauRaid";
import { currentDepartment, departmentStage, districtStatus, freeOf, isMarketFree, isNedHere, nedWaits } from "./questBureau";
import { formatLeft } from "./questStatus";

/**
 * «Что делать сейчас и когда продолжить»: один ход на весь Бюро, для плашки и подсказки блокнота.
 * to — адрес внутри Бюро, куда за этим идти.
 */
export type NextMove = {
  kind: "problem" | "ned" | "pause" | "boss" | "wait" | "send" | "away" | "trip" | "tomorrow" | "nedAway";
  title: string;
  note: string;
  to?: string;
};

const t = questBureau.next;

/** The nearest day of the reception, today or later: «пятницу, 8 января». */
function receptionDay({ day }: Department): string {
  const first = Date.parse(`${day}T00:00:00Z`) / 86_400_000;
  const today = dayNow();
  const next = today <= first ? first : today + ((((first - today) % 7) + 7) % 7);
  const date = new Date(next * 86_400_000);
  return `${t.weekdays[date.getUTCDay()]}, ${new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" }).format(date)}`;
}

export function nextMove(state: BureauState = readBureau()): NextMove | null {
  if (!isMarketFree(state)) return null;
  const move = (kind: NextMove["kind"], to?: string, fill: Record<string, string | number> = {}, note: string = t[kind][1]): NextMove => {
    const put = (text: string) => text.replace(/\{(\w+)\}/g, (all, key) => String(fill[key] ?? all));
    return { kind, title: put(t[kind][0]), note: put(note), to };
  };

  const raids = activeRaids(state);
  const problem = raids.find(hasProblem);
  if (problem) return move("problem", problem.district, { name: districtName(problem.district) });
  const ned = nedWaits(state);
  if (ned && isNedHere()) return move("ned", "ned");

  const department = currentDepartment(state);
  if (!department) return ned ? move("nedAway", "ned", questNed.hours) : null;

  const { id, need = 0, districts = [], empty } = department;
  const stage = departmentStage(department, state);
  if (stage === "boss") {
    const pause = state.pauseTill - Date.now();
    if (pause > 0) return move("pause", id, { left: formatLeft(pause) });
    return move("boss", id, {}, empty ? t.bossEmpty : undefined);
  }
  if (stage === "wait") return move("wait", id, { day: receptionDay(department) }, empty ? t.waitEmpty : undefined);

  const fill = { free: freeOf(department), need };
  const statuses = districts.map((district) => districtStatus(district));
  const canSend = raidsLeft(state) && statuses.includes("open") && raidGnomes().some(({ id: gnome, found }) => found && !cannotGo(gnome, state));
  if (canSend) return move("send", id, fill);
  if (raids.length) {
    const first = [...raids].sort((a, b) => a.nextAt - b.nextAt)[0];
    return move("away", first.district, { time: clockOf(first.nextAt) });
  }
  if (tripsLeft(state) && statuses.some((status) => status === "open" || status === "far")) return move("trip", id, fill);
  return move("tomorrow", id, fill);
}
